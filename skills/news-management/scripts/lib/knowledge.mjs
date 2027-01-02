import { createHash } from 'node:crypto'

import { invokeCapability, localError } from './capability-bridge.mjs'
import {
  DEFAULT_NEWS_SPACE_NAME,
  KB_SDK,
  NEWS_CATEGORY,
  errorWithContext,
  object,
  success,
  withUserGuidance,
} from './domain.mjs'

function compareIds(left, right) {
  if (/^\d+$/u.test(left) && /^\d+$/u.test(right)) {
    const difference = BigInt(left) - BigInt(right)
    if (difference !== 0n) return difference > 0n ? 1 : -1
  }
  return left.localeCompare(right)
}

function usableSpace(item) {
  return object(item)
    && typeof item.id === 'string'
    && item.id.trim() !== ''
    && item.status !== 'archived'
    && item.status !== 'deleted'
}

export async function listNewsSpaces() {
  const items = []
  let cursor
  for (let page = 0; page < 100; page += 1) {
    const response = await invokeCapability({
      sdk: KB_SDK,
      operationId: 'spaces.list',
      input: {
        query: {
          category: NEWS_CATEGORY,
          pageSize: 200,
          ...(cursor === undefined ? {} : { cursor }),
        },
      },
    })
    if (response.status !== 'ok') return { response: withUserGuidance(response) }
    const result = response.result
    if (!object(result) || !Array.isArray(result.items)) {
      return { response: localError('failed', 'news.invalid_spaces_response', 'The space-list response was invalid.') }
    }
    items.push(...result.items.filter(usableSpace))
    if (!result.pageInfo?.hasMore) return { items }
    const next = result.pageInfo.nextCursor
    if (typeof next !== 'string' || next === '' || next === cursor) {
      return { response: localError('failed', 'news.invalid_spaces_response', 'The space-list cursor was invalid.') }
    }
    cursor = next
  }
  return { response: localError('failed', 'news.spaces_limit', 'There are more knowledge spaces than this script can safely list.') }
}

export function selectNewsSpace(items, requestedName = DEFAULT_NEWS_SPACE_NAME) {
  const usable = items.filter(usableSpace)
  const named = usable.find((item) => item.name === requestedName)
  const match = named ?? usable.slice().sort((left, right) => compareIds(right.id, left.id))[0]
  if (match === undefined) return undefined
  return {
    spaceId: match.id.trim(),
    spaceName: typeof match.name === 'string' && match.name.trim() !== '' ? match.name : requestedName,
    category: NEWS_CATEGORY,
    resolvedBy: named === undefined ? 'category' : 'name',
    ...(typeof match.scope === 'string' ? { scope: match.scope } : {}),
  }
}

export async function ensureNewsSpace({ spaceName = DEFAULT_NEWS_SPACE_NAME, description, scope } = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const listed = await listNewsSpaces()
    if (listed.response !== undefined) return { response: listed.response }
    const selected = selectNewsSpace(listed.items, spaceName)
    if (selected !== undefined) return { space: selected, created: false }
    if (attempt > 0) break
    const created = await invokeCapability({
      sdk: KB_SDK,
      operationId: 'spaces.create',
      input: {
        body: {
          name: spaceName,
          category: NEWS_CATEGORY,
          ...(description === undefined ? {} : { description }),
          ...(scope === undefined ? {} : { scope }),
        },
      },
    })
    if (created.status === 'ok') {
      const spaceId = created.result?.id
      if (typeof spaceId !== 'string' || spaceId.trim() === '') {
        return { response: localError('failed', 'news.invalid_space_response', 'The space-create response did not include a space id.') }
      }
      return {
        created: true,
        space: {
          spaceId: spaceId.trim(),
          spaceName: typeof created.result.name === 'string' && created.result.name.trim() !== '' ? created.result.name : spaceName,
          category: NEWS_CATEGORY,
          resolvedBy: 'created',
          ...(typeof created.result.scope === 'string' ? { scope: created.result.scope } : {}),
        },
      }
    }
    if (created.status === 'conflict') continue
    return { response: withUserGuidance(created) }
  }
  return {
    response: localError(
      'conflict',
      'news.space_create_race',
      'The news space could not be created or discovered after a concurrent change. Retry once.',
      true,
    ),
  }
}

async function findDocument(spaceId, title) {
  let winner
  let cursor
  for (let page = 0; page < 100; page += 1) {
    const response = await invokeCapability({
      sdk: KB_SDK,
      operationId: 'documents.list',
      input: { query: { spaceId, pageSize: 200, ...(cursor === undefined ? {} : { cursor }) } },
    })
    if (response.status !== 'ok') return { response: withUserGuidance(errorWithContext(response, { spaceId })) }
    const result = response.result
    if (!object(result) || !Array.isArray(result.items)) {
      return { response: localError('failed', 'news.invalid_documents_response', 'The document-list response was invalid.') }
    }
    for (const document of result.items) {
      if (document?.title?.trim() === title && (winner === undefined || compareIds(document.id, winner.id) > 0)) winner = document
    }
    if (!result.pageInfo?.hasMore) return { document: winner }
    const next = result.pageInfo.nextCursor
    if (typeof next !== 'string' || next === '' || next === cursor) {
      return { response: localError('failed', 'news.invalid_documents_response', 'The document-list cursor was invalid.') }
    }
    cursor = next
  }
  return { response: localError('failed', 'news.documents_limit', 'There are more documents than this script can safely inspect.') }
}

export async function finishIngestion({ ingestId, spaceId, title, visibility, poll }) {
  const deadline = Date.now() + poll.timeoutSeconds * 1000
  while (true) {
    const response = await invokeCapability({
      sdk: KB_SDK,
      operationId: 'ingests.retrieve',
      input: { path: { ingestId } },
    })
    if (response.status !== 'ok') return withUserGuidance(errorWithContext(response, { ingestId, spaceId, title }))
    const job = response.result
    if (!object(job) || job.id !== ingestId || typeof job.state !== 'string') {
      return errorWithContext(localError('failed', 'news.invalid_ingest_record', 'The ingestion record was invalid.'), { ingestId, spaceId, title })
    }
    if (job.state === 'failed' || job.state === 'cancelled') {
      return errorWithContext(
        localError('failed', `news.ingest_${job.state}`, `The knowledge ingestion ended with state ${job.state}.`, false, { state: job.state }),
        { ingestId, spaceId, title },
      )
    }
    if (job.state === 'succeeded') {
      const found = await findDocument(spaceId, title)
      if (found.response !== undefined) return errorWithContext(found.response, { ingestId, spaceId, title })
      if (found.document === undefined) {
        return errorWithContext(
          localError('failed', 'news.document_not_found', 'The ingestion succeeded but no document with the written title was found in the news space.', false, { title }),
          { ingestId, spaceId, title },
        )
      }
      let document = found.document
      if (visibility !== undefined) {
        const updated = await invokeCapability({
          sdk: KB_SDK,
          operationId: 'documents.update',
          input: { path: { documentId: document.id }, body: { spaceId, title, visibility } },
        })
        if (updated.status !== 'ok') return withUserGuidance(errorWithContext(updated, { ingestId, spaceId, title, documentId: document.id }))
        document = updated.result
      }
      return success({
        ingestId,
        spaceId,
        title,
        state: 'succeeded',
        document: {
          id: document.id,
          spaceId: document.spaceId,
          title: document.title,
          ...(document.visibility === undefined ? {} : { visibility: document.visibility }),
          ...(document.contentState === undefined ? {} : { contentState: document.contentState }),
          ...(document.indexState === undefined ? {} : { indexState: document.indexState }),
        },
      })
    }
    if (job.state !== 'queued' && job.state !== 'running') {
      return errorWithContext(localError('failed', 'news.invalid_ingest_state', 'The ingestion returned an unknown state.'), { ingestId, spaceId, title })
    }
    if (Date.now() >= deadline) {
      return errorWithContext(
        localError('unavailable', 'news.ingest_still_running', 'The ingestion is still running. Resume the same ingestId instead of starting another write.', true, { state: job.state }),
        { ingestId, spaceId, title },
      )
    }
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, Math.min(poll.intervalSeconds * 1000, deadline - Date.now()))))
  }
}

export function articleIdempotencyKey(article) {
  if (typeof article.idempotencyKey === 'string' && article.idempotencyKey.trim() !== '') return article.idempotencyKey.trim()
  const basis = typeof article.sourceUrl === 'string' && article.sourceUrl.trim() !== ''
    ? article.sourceUrl.trim()
    : `${article.title}\n${typeof article.publishedAt === 'string' ? article.publishedAt.trim() : ''}`
  return `news-${createHash('sha256').update(basis, 'utf8').digest('hex').slice(0, 32)}`
}

export async function writeArticle({ spaceId, title, markdown, sourceUrl, idempotencyKey, visibility, poll }) {
  const created = await invokeCapability({
    sdk: KB_SDK,
    operationId: 'ingests.create',
    input: {
      body: {
        spaceId,
        title,
        payloadMarkdown: markdown,
        idempotencyKey,
        ...(sourceUrl === undefined ? {} : { sourceUrl }),
      },
    },
  })
  if (created.status !== 'ok') {
    const guided = withUserGuidance(created)
    return { ...guided, error: { ...guided.error, details: { ...(guided.error.details ?? {}), idempotencyKey } } }
  }
  const ingestId = created.result?.id
  if (typeof ingestId !== 'string' || ingestId.trim() === '') {
    return localError('failed', 'news.invalid_ingest_response', 'The ingestion create response did not include an ingest id.')
  }
  const settled = await finishIngestion({ ingestId: ingestId.trim(), spaceId, title, visibility, poll })
  if (settled.status === 'ok') {
    settled.result.idempotencyKey = idempotencyKey
  } else {
    settled.error = { ...settled.error, details: { ...(settled.error.details ?? {}), idempotencyKey } }
  }
  return settled
}
