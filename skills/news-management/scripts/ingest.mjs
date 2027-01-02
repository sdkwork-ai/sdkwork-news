#!/usr/bin/env node
import { createHash } from 'node:crypto'
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SKILL_USER,
  SESSION_LEVEL_STATUSES,
  object,
  optionalBoolean,
  optionalInteger,
  optionalText,
  readInputObject,
  requiredText,
  success,
} from './lib/domain.mjs'
import { invokeEditorial } from './lib/editorial-flow.mjs'

const ALLOWED = ['items', 'defaultCategoryId', 'defaultAuthorName', 'defaultTags', 'dedupe', 'checkDuplicates']
const ITEM_FIELDS = ['title', 'slug', 'summary', 'body', 'markdown', 'authorName', 'priority', 'tags', 'categoryId', 'sourceUrl', 'publishedAt']

function validateItem(raw, index, defaults) {
  if (!object(raw)) throw new InputError('news.invalid_item', `items[${index}] must be an object.`, { index })
  for (const key of Object.keys(raw)) {
    if (!ITEM_FIELDS.includes(key)) throw new InputError('news.unknown_field', `Unknown item field: ${key}`, { field: `items[${index}].${key}` })
  }
  const title = requiredText(raw, 'title', 'news.title_required')
  const content = optionalText(raw, 'body') ?? optionalText(raw, 'markdown') ?? optionalText(raw, 'summary')
  if (content === undefined) throw new InputError('news.content_required', `items[${index}] needs body, markdown, or summary.`, { index })
  const sourceUrl = optionalText(raw, 'sourceUrl')
  let body = content
  if (sourceUrl !== undefined) {
    let parsed
    try { parsed = new URL(sourceUrl) } catch { throw new InputError('news.invalid_url', `items[${index}].sourceUrl must be an http or https URL.`, { index }) }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new InputError('news.invalid_url', `items[${index}].sourceUrl must be an http or https URL.`, { index })
    if (!body.includes(parsed.href)) body = `${body.trim()}\n\nSource: ${parsed.href}`
  }
  const publishedAt = optionalText(raw, 'publishedAt')
  if (publishedAt !== undefined) {
    const timestamp = Date.parse(publishedAt)
    if (Number.isNaN(timestamp)) throw new InputError('news.invalid_date_time', `items[${index}].publishedAt must be an ISO date-time string.`, { index })
    if (!body.includes(`Published: ${publishedAt}`)) body = `${body.trim()}\n\nPublished: ${publishedAt}`
  }
  const summary = optionalText(raw, 'summary') ?? content.replace(/\s+/gu, ' ').slice(0, 280).trim()
  const categoryId = optionalText(raw, 'categoryId') ?? defaults.categoryId
  const authorName = optionalText(raw, 'authorName') ?? defaults.authorName
  const slug = optionalText(raw, 'slug')
  const priority = optionalInteger(raw, 'priority')
  const tags = raw.tags === undefined ? defaults.tags : raw.tags
  if (tags !== undefined && (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))) {
    throw new InputError('news.invalid_field', `items[${index}].tags must be an array of strings.`, { index })
  }
  const keyBasis = sourceUrl !== undefined ? sourceUrl : `${title}\n${publishedAt ?? ''}`
  const key = createHash('sha256').update(keyBasis, 'utf8').digest('hex').slice(0, 32)
  return {
    index,
    key,
    title,
    body,
    summary,
    ...(slug === undefined ? {} : { slug }),
    ...(categoryId === undefined ? {} : { categoryId }),
    ...(authorName === undefined ? {} : { authorName }),
    ...(priority === undefined ? {} : { priority }),
    ...(tags === undefined ? {} : { tags: tags.map((tag) => tag.trim()).filter((tag) => tag !== '') }),
    ...(publishedAt === undefined ? {} : { publishedAt }),
  }
}

function normalizeItems(input) {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new InputError('news.items_required', 'items must be a non-empty array.')
  }
  if (input.items.length > 200) throw new InputError('news.too_many_items', 'items must contain at most 200 entries.')
  const defaults = {
    ...(optionalText(input, 'defaultCategoryId') === undefined ? {} : { categoryId: optionalText(input, 'defaultCategoryId') }),
    ...(optionalText(input, 'defaultAuthorName') === undefined ? {} : { authorName: optionalText(input, 'defaultAuthorName') }),
    ...(input.defaultTags === undefined ? {} : { tags: input.defaultTags }),
  }
  if (defaults.tags !== undefined && (!Array.isArray(defaults.tags) || defaults.tags.some((tag) => typeof tag !== 'string'))) {
    throw new InputError('news.invalid_field', 'defaultTags must be an array of strings.', { field: 'defaultTags' })
  }
  let items = input.items.map((raw, index) => validateItem(raw, index, defaults))
  const dedupe = optionalBoolean(input, 'dedupe') ?? true
  let duplicatesSkipped = 0
  if (dedupe) {
    const seen = new Set()
    items = items.filter((item) => {
      if (seen.has(item.key)) { duplicatesSkipped += 1; return false }
      seen.add(item.key)
      return true
    })
  }
  return { items, duplicatesSkipped }
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Creates SDKWork News newsroom drafts from externally collected news items. Uses @sdkwork/news-backend-sdk on surface backend (no publish; review and publish separately with editorial-item.mjs). Checks existing titles by default (checkDuplicates: true). Reads one JSON object on stdin.\n')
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
    const { items, duplicatesSkipped } = normalizeItems(input)
    const checkDuplicates = optionalBoolean(input, 'checkDuplicates') ?? true
    const results = []
    let skippedExisting = 0
    for (const item of items) {
      if (checkDuplicates) {
        const existing = await invokeEditorial({ operationId: 'items.management.list', input: { query: { q: item.title } } })
        if (existing.status !== 'ok') {
          emitResponse({ ...existing, error: { ...existing.error, details: { ...(existing.error.details ?? {}), created: results.filter((entry) => entry.status === 'draft').length, results } } })
          return
        }
        const existingItems = object(existing.result) && Array.isArray(existing.result.items) ? existing.result.items : []
        const match = existingItems.find((entry) => {
          if (!object(entry) || typeof entry.title !== 'string' || entry.title.trim().toLowerCase() !== item.title.toLowerCase()) return false
          if (item.publishedAt === undefined) return true
          return typeof entry.publishedAt !== 'string' || entry.publishedAt === item.publishedAt
        })
        if (match !== undefined) {
          skippedExisting += 1
          results.push({
            index: item.index,
            title: item.title,
            status: 'duplicate',
            ...(typeof match.id === 'string' ? { itemId: match.id } : {}),
            ...(typeof match.slug === 'string' ? { slug: match.slug } : {}),
            ...(typeof match.status === 'string' ? { itemStatus: match.status } : {}),
          })
          continue
        }
      }
      const response = await invokeEditorial({
        operationId: 'items.create',
        input: {
          body: {
            title: item.title,
            summary: item.summary,
            body: item.body,
            ...(item.slug === undefined ? {} : { slug: item.slug }),
            ...(item.categoryId === undefined ? {} : { categoryId: item.categoryId }),
            ...(item.authorName === undefined ? {} : { authorName: item.authorName }),
            ...(item.priority === undefined ? {} : { priority: item.priority }),
            ...(item.tags === undefined ? {} : { tags: item.tags }),
          },
        },
      })
      if (response.status !== 'ok') {
        results.push({ index: item.index, title: item.title, status: 'failed', outcome: response.status, error: response.error })
        if (SESSION_LEVEL_STATUSES.has(response.status)) {
          emitResponse({ ...response, error: { ...response.error, details: { ...(response.error.details ?? {}), created: results.filter((entry) => entry.status === 'draft').length, results } } })
          return
        }
        continue
      }
      const data = response.result
      results.push({
        index: item.index,
        title: item.title,
        status: 'draft',
        ...(object(data) && typeof data.id === 'string' ? { itemId: data.id } : {}),
        ...(object(data) && typeof data.slug === 'string' ? { slug: data.slug } : {}),
        ...(object(data) && typeof data.status === 'string' ? { itemStatus: data.status } : {}),
      })
    }
    emitResponse(success({
      skillUser: NEWS_SKILL_USER,
      operationId: 'items.create',
      created: results.filter((entry) => entry.status === 'draft').length,
      failed: results.filter((entry) => entry.status === 'failed').length,
      duplicatesSkipped,
      skippedExisting,
      results,
    }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.ingest_failed', 'The news ingest script could not complete.'))
  }
}

main().catch(() => {})
