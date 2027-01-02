#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import { invokeCapability } from './lib/capability-bridge.mjs'
import {
  DEFAULT_NEWS_SPACE_NAME,
  InputError,
  NEWS_SDK,
  NEWS_SKILL_USER,
  SESSION_LEVEL_STATUSES,
  normalizeNewsItem,
  optionalBoolean,
  optionalEnum,
  optionalHttpUrl,
  optionalInteger,
  optionalText,
  pollOptions,
  readInputObject,
  requiredText,
  success,
  withUserGuidance,
} from './lib/domain.mjs'
import {
  articleIdempotencyKey,
  ensureNewsSpace,
  writeArticle,
} from './lib/knowledge.mjs'

const ALLOWED = [
  'source', 'query', 'queries', 'categoryId', 'status', 'items', 'limit', 'hydrate', 'persist',
  'spaceName', 'description', 'scope', 'visibility', 'poll', 'dedupe', 'publishedAfter', 'publishedBefore',
]
const SCOPES = ['personal', 'team', 'public', 'enterprise']
const VISIBILITIES = ['private', 'space', 'organization', 'public']
const EXTERNAL_FIELDS = ['title', 'markdown', 'body', 'summary', 'sourceUrl', 'publishedAt', 'idempotencyKey', 'visibility']
const MAX_PAGES = 20

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeExternalItems(input) {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new InputError('news.items_required', 'items must be a non-empty array for source external.')
  }
  if (input.items.length > 200) throw new InputError('news.too_many_items', 'items must contain at most 200 entries.')
  const defaultVisibility = optionalEnum(input, 'visibility', VISIBILITIES)
  return input.items.map((raw, index) => {
    if (!object(raw)) throw new InputError('news.invalid_item', `items[${index}] must be an object.`, { index })
    for (const key of Object.keys(raw)) {
      if (!EXTERNAL_FIELDS.includes(key)) throw new InputError('news.unknown_field', `Unknown item field: ${key}`, { field: `items[${index}].${key}` })
    }
    const title = requiredText(raw, 'title', 'news.title_required')
    const markdown = optionalText(raw, 'markdown') ?? optionalText(raw, 'body') ?? optionalText(raw, 'summary')
    if (markdown === undefined) {
      throw new InputError('news.content_required', `items[${index}] needs markdown, body, or summary.`, { index })
    }
    const sourceUrl = optionalHttpUrl(raw, 'sourceUrl')
    const publishedAt = optionalText(raw, 'publishedAt')
    if (publishedAt !== undefined && Number.isNaN(Date.parse(publishedAt))) {
      throw new InputError('news.invalid_date_time', `items[${index}].publishedAt must be an ISO date-time string.`, { index })
    }
    const visibility = optionalEnum(raw, 'visibility', VISIBILITIES) ?? defaultVisibility
    const explicitKey = optionalText(raw, 'idempotencyKey')
    if (explicitKey !== undefined && explicitKey.length > 128) {
      throw new InputError('news.invalid_idempotency_key', 'idempotencyKey must be at most 128 characters.', { index })
    }
    return {
      index,
      title,
      markdown: markdown.startsWith('# ') ? markdown : `# ${title}\n\n${markdown}`,
      ...(sourceUrl === undefined ? {} : { sourceUrl }),
      ...(publishedAt === undefined ? {} : { publishedAt }),
      ...(explicitKey === undefined ? {} : { idempotencyKey: explicitKey }),
      ...(visibility === undefined ? {} : { visibility }),
    }
  })
}

function newsItemArticle(item, index) {
  const title = typeof item.title === 'string' && item.title.trim() !== '' ? item.title.trim() : undefined
  if (title === undefined) return undefined
  const body = typeof item.body === 'string' && item.body.trim() !== '' ? item.body.trim() : undefined
  const summary = typeof item.summary === 'string' && item.summary.trim() !== '' ? item.summary.trim() : undefined
  const content = body ?? summary
  const lines = [`# ${title}`]
  if (summary !== undefined && body !== undefined && summary !== body) lines.push('', `> ${summary}`)
  if (content !== undefined) lines.push('', content)
  if (typeof item.authorName === 'string' && item.authorName.trim() !== '') lines.push('', `Author: ${item.authorName.trim()}`)
  if (typeof item.publishedAt === 'string' && item.publishedAt.trim() !== '') lines.push('', `Published: ${item.publishedAt.trim()}`)
  if (Array.isArray(item.tags) && item.tags.length > 0) lines.push('', `Tags: ${item.tags.join(', ')}`)
  return {
    index,
    title,
    markdown: lines.join('\n'),
    ...(typeof item.publishedAt === 'string' ? { publishedAt: item.publishedAt } : {}),
    ...(typeof item.id === 'string' ? { newsItemId: item.id } : {}),
  }
}

function withKeys(articles) {
  return articles.map((article) => {
    const key = articleIdempotencyKey(article)
    if (key.length > 128) throw new InputError('news.invalid_idempotency_key', 'idempotencyKey must be at most 128 characters.')
    return { ...article, idempotencyKey: key }
  })
}

function normalizeQueries(input) {
  const queries = []
  const query = optionalText(input, 'query')
  if (query !== undefined) queries.push(query)
  const extra = input.queries
  if (extra !== undefined) {
    if (!Array.isArray(extra) || extra.length === 0 || extra.length > 10) {
      throw new InputError('news.invalid_queries', 'queries must be an array of 1 to 10 non-empty strings.', { field: 'queries' })
    }
    for (const [index, value] of extra.entries()) {
      if (typeof value !== 'string' || value.trim() === '') {
        throw new InputError('news.invalid_queries', `queries[${index}] must be a non-empty string.`, { field: `queries[${index}]` })
      }
      const candidate = value.trim()
      if (!queries.includes(candidate)) queries.push(candidate)
    }
  }
  return queries
}

function optionalDateFilter(input, key) {
  const value = optionalText(input, key)
  if (value === undefined) return undefined
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) throw new InputError('news.invalid_date_time', `${key} must be an ISO date-time string.`, { field: key })
  return { value, timestamp }
}

async function gatherNews(input, limit, hydrate) {
  const queries = normalizeQueries(input)
  const categoryId = optionalText(input, 'categoryId')
  const status = optionalText(input, 'status')
  const collected = []
  const seen = new Set()
  let operationId
  let pages = 0
  const addItems = (items) => {
    for (const item of items) {
      const key = `${typeof item.id === 'string' ? item.id : item.slug ?? item.title}|${item.publishedAt ?? ''}`
      if (seen.has(key)) continue
      seen.add(key)
      collected.push(item)
      if (collected.length >= limit) break
    }
  }
  const fetchPage = async (queryText, cursor) => {
    const pageSize = Math.min(Math.max(limit - collected.length, 1), 200)
    const base = {
      pageSize,
      ...(cursor === undefined ? {} : { cursor }),
      ...(queryText === undefined
        ? {
            ...(categoryId === undefined ? {} : { categoryId }),
            ...(status === undefined ? {} : { status }),
          }
        : { q: queryText }),
    }
    const op = queryText === undefined ? 'items.list' : 'search.list'
    const response = await invokeCapability({ sdk: NEWS_SDK, operationId: op, input: { query: base } })
    if (response.status !== 'ok') return { response: withUserGuidance(response) }
    const data = response.result
    if (!object(data) || !Array.isArray(data.items)) {
      return { response: localError('failed', 'news.invalid_search_response', 'The news list response was invalid.') }
    }
    const items = op === 'search.list'
      ? data.items.map((entry) => normalizeNewsItem(entry?.item)).filter(Boolean)
      : data.items.map(normalizeNewsItem).filter(Boolean)
    return { items, pageInfo: data.pageInfo, operationId: op }
  }
  if (queries.length === 0) {
    let cursor
    while (collected.length < limit && pages < MAX_PAGES) {
      const page = await fetchPage(undefined, cursor)
      if (page.response !== undefined) return page
      operationId = page.operationId
      pages += 1
      addItems(page.items)
      if (collected.length >= limit) break
      if (!page.pageInfo?.hasMore) break
      const next = page.pageInfo.nextCursor
      if (typeof next !== 'string' || next === '' || next === cursor) {
        return { response: localError('failed', 'news.invalid_search_response', 'The news list cursor was invalid.') }
      }
      cursor = next
    }
  } else {
    for (const query of queries) {
      let cursor
      let queryPages = 0
      while (collected.length < limit && pages < MAX_PAGES && queryPages < 10) {
        const page = await fetchPage(query, cursor)
        if (page.response !== undefined) return page
        operationId = page.operationId
        pages += 1
        queryPages += 1
        addItems(page.items)
        if (collected.length >= limit) break
        if (!page.pageInfo?.hasMore) break
        const next = page.pageInfo.nextCursor
        if (typeof next !== 'string' || next === '' || next === cursor) {
          return { response: localError('failed', 'news.invalid_search_response', 'The news search cursor was invalid.') }
        }
        cursor = next
      }
      if (collected.length >= limit) break
    }
  }
  let items = collected
  if (hydrate) {
    const hydrated = []
    for (const item of items) {
      if (typeof item.id !== 'string' || typeof item.body === 'string') {
        hydrated.push(item)
        continue
      }
      const detail = await invokeCapability({ sdk: NEWS_SDK, operationId: 'items.retrieve', input: { path: { itemId: item.id } } })
      if (detail.status !== 'ok') return { response: withUserGuidance(detail) }
      hydrated.push(normalizeNewsItem(detail.result) ?? item)
    }
    items = hydrated
  }
  return { items, operationId }
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Collects SDKWork News items or externally gathered news (single query or queries array, cursor pagination, date filters, deduplication), then optionally persists every selected article into the knowledge-base news space. persist is none or knowledge-base. Reads one JSON object on stdin.\n')
    return
  }
  let raw
  try {
    raw = await readJsonInput()
  } catch {
    emitResponse(localError('invalid-input', 'protocol.invalid_json', 'Standard input must be one JSON object.'))
    return
  }
  try {
    const input = readInputObject(raw, ALLOWED)
    const source = optionalEnum(input, 'source', ['news', 'external']) ?? (input.items === undefined ? 'news' : 'external')
    const persist = optionalEnum(input, 'persist', ['none', 'knowledge-base']) ?? 'none'
    const limit = optionalInteger(input, 'limit', { min: 1, max: 200 }) ?? 10
    const hydrate = optionalBoolean(input, 'hydrate') ?? false
    const dedupe = optionalBoolean(input, 'dedupe') ?? true
    if (source === 'news' && input.items !== undefined) throw new InputError('news.invalid_field', 'items is only allowed for source external.', { field: 'items' })
    if (source === 'external' && input.items === undefined) throw new InputError('news.items_required', 'items is required for source external.', { field: 'items' })
    if (source === 'external' && input.queries !== undefined) throw new InputError('news.invalid_field', 'queries is only allowed for source news.', { field: 'queries' })
    const spaceName = optionalText(input, 'spaceName') ?? DEFAULT_NEWS_SPACE_NAME
    const description = optionalText(input, 'description')
    const scope = optionalEnum(input, 'scope', SCOPES)
    const poll = pollOptions(input)
    const publishedAfter = optionalDateFilter(input, 'publishedAfter')
    const publishedBefore = optionalDateFilter(input, 'publishedBefore')
    if (publishedAfter !== undefined && publishedBefore !== undefined && publishedAfter.timestamp > publishedBefore.timestamp) {
      throw new InputError('news.invalid_date_range', 'publishedAfter must not be later than publishedBefore.')
    }
    let articles
    let operationId
    if (source === 'external') {
      articles = normalizeExternalItems(input)
    } else {
      const gathered = await gatherNews(input, limit, hydrate)
      if (gathered.response !== undefined) {
        emitResponse(gathered.response)
        return
      }
      operationId = gathered.operationId
      articles = gathered.items.map((item, index) => newsItemArticle(item, index)).filter(Boolean)
    }
    articles = withKeys(articles)
    let filteredOut = 0
    if (publishedAfter !== undefined || publishedBefore !== undefined) {
      articles = articles.filter((article) => {
        const timestamp = typeof article.publishedAt === 'string' ? Date.parse(article.publishedAt) : Number.NaN
        if (Number.isNaN(timestamp)) { filteredOut += 1; return false }
        if (publishedAfter !== undefined && timestamp < publishedAfter.timestamp) { filteredOut += 1; return false }
        if (publishedBefore !== undefined && timestamp > publishedBefore.timestamp) { filteredOut += 1; return false }
        return true
      })
    }
    let duplicatesSkipped = 0
    if (dedupe) {
      const seen = new Set()
      articles = articles.filter((article) => {
        if (seen.has(article.idempotencyKey)) { duplicatesSkipped += 1; return false }
        seen.add(article.idempotencyKey)
        return true
      })
    } else if (persist === 'knowledge-base') {
      const seen = new Map()
      for (const article of articles) {
        if (seen.has(article.idempotencyKey)) {
          emitResponse(localError('invalid-input', 'news.duplicate_idempotency_key', 'Two items resolve to the same idempotency key.', false, { index: article.index, idempotencyKey: article.idempotencyKey }))
          return
        }
        seen.set(article.idempotencyKey, article.index)
      }
    }
    articles = articles.slice(0, limit)
    if (persist === 'none') {
      emitResponse(success({
        skillUser: NEWS_SKILL_USER, source, persist,
        ...(operationId === undefined ? {} : { operationId }),
        items: articles,
        duplicatesSkipped,
        filteredOut,
      }))
      return
    }
    if (articles.length === 0) {
      emitResponse(localError('not-found', 'news.no_items', 'No news items were selected to save.'))
      return
    }
    const ensured = await ensureNewsSpace({ spaceName, description, scope })
    if (ensured.response !== undefined) {
      emitResponse(ensured.response)
      return
    }
    const space = { ...ensured.space, created: ensured.created }
    const results = []
    for (const article of articles) {
      const outcome = await writeArticle({
        spaceId: space.spaceId,
        title: article.title,
        markdown: article.markdown,
        ...(article.sourceUrl === undefined ? {} : { sourceUrl: article.sourceUrl }),
        idempotencyKey: article.idempotencyKey,
        ...(article.visibility === undefined ? {} : { visibility: article.visibility }),
        poll,
      })
      if (outcome.status === 'ok') {
        results.push({ index: article.index, title: article.title, status: 'saved', ingestId: outcome.result.ingestId, document: outcome.result.document, idempotencyKey: article.idempotencyKey })
        continue
      }
      results.push({ index: article.index, title: article.title, status: 'failed', outcome: outcome.status, error: outcome.error, idempotencyKey: article.idempotencyKey })
      if (SESSION_LEVEL_STATUSES.has(outcome.status)) {
        emitResponse({
          ...outcome,
          error: {
            ...outcome.error,
            details: { ...(outcome.error.details ?? {}), space, saved: results.filter((entry) => entry.status === 'saved').length, results },
          },
        })
        return
      }
    }
    emitResponse(success({
      skillUser: NEWS_SKILL_USER,
      source,
      persist,
      ...(operationId === undefined ? {} : { operationId }),
      items: articles,
      duplicatesSkipped,
      filteredOut,
      space,
      saved: results.filter((entry) => entry.status === 'saved').length,
      failed: results.filter((entry) => entry.status === 'failed').length,
      results,
    }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.collect_failed', 'The news collection script could not complete.'))
  }
}

main().catch(() => {})
