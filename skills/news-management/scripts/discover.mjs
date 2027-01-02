#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import { invokeCapability } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SDK,
  NEWS_SKILL_USER,
  normalizeNewsItem,
  normalizeSearchResult,
  optionalEnum,
  optionalInteger,
  optionalText,
  pageOptions,
  readInputObject,
  requiredText,
  success,
  validateItem,
  validatePage,
  withUserGuidance,
} from './lib/domain.mjs'

const MODES = new Set([
  'search', 'suggestions', 'list', 'trending', 'feed', 'channel', 'topic', 'related',
  'overview', 'categories', 'channels', 'topics', 'digests', 'alerts', 'factChecks',
  'corrections', 'liveEvents', 'liveEvent', 'liveUpdates', 'trust', 'item', 'itemBySlug',
])
const ALLOWED = [
  'mode', 'q', 'categoryId', 'status', 'channelId', 'topicId', 'itemId', 'slug', 'eventId',
  'cursor', 'pageSize', 'limit', 'severity', 'targetType', 'targetId', 'digestType', 'locale',
  'eventType', 'region', 'verdict', 'correctionType', 'traceId',
]

function page(input) {
  const options = pageOptions(input)
  const traceId = optionalText(input, 'traceId')
  return { ...options, ...(traceId === undefined ? {} : { traceId }) }
}

function buildRequest(mode, input) {
  const options = pageOptions(input)
  const traceId = optionalText(input, 'traceId')
  const query = () => ({ ...options, ...(traceId === undefined ? {} : { traceId }) })
  switch (mode) {
    case 'search': {
      const q = optionalText(input, 'q')
      return { operationId: 'search.list', input: { query: { ...options, ...(q === undefined ? {} : { q }) } } }
    }
    case 'suggestions': {
      const q = optionalText(input, 'q')
      const locale = optionalText(input, 'locale')
      return { operationId: 'search.suggestions.list', input: { query: { ...options, ...(q === undefined ? {} : { q }), ...(locale === undefined ? {} : { locale }) } } }
    }
    case 'list': {
      const categoryId = optionalText(input, 'categoryId')
      const q = optionalText(input, 'q')
      const status = optionalText(input, 'status')
      return { operationId: 'items.list', input: { query: { ...options, ...(categoryId === undefined ? {} : { categoryId }), ...(q === undefined ? {} : { q }), ...(status === undefined ? {} : { status }) } } }
    }
    case 'trending':
      return { operationId: 'trending.list', input: { query: options } }
    case 'feed':
      return { operationId: 'feed.personalized.list', input: { query: page(input) } }
    case 'channel':
      return { operationId: 'channels.feed.list', input: { path: { channelId: requiredText(input, 'channelId', 'news.channel_id_required') }, query: page(input) } }
    case 'topic':
      return { operationId: 'topics.items.list', input: { path: { topicId: requiredText(input, 'topicId', 'news.topic_id_required') }, query: page(input) } }
    case 'related':
      return { operationId: 'items.related.list', input: { path: { itemId: requiredText(input, 'itemId', 'news.item_id_required') }, query: options } }
    case 'overview':
      return { operationId: 'overview.retrieve', input: {} }
    case 'categories':
      return { operationId: 'categories.list', input: {} }
    case 'channels':
      return { operationId: 'channels.list', input: { query: options } }
    case 'topics':
      return { operationId: 'topics.list', input: { query: options } }
    case 'digests': {
      const digestType = optionalText(input, 'digestType')
      const locale = optionalText(input, 'locale')
      return { operationId: 'digests.list', input: { query: { ...options, ...(digestType === undefined ? {} : { digestType }), ...(locale === undefined ? {} : { locale }) } } }
    }
    case 'alerts': {
      const severity = optionalText(input, 'severity')
      const targetType = optionalText(input, 'targetType')
      const targetId = optionalText(input, 'targetId')
      return { operationId: 'alerts.breaking.list', input: { query: { ...options, ...(severity === undefined ? {} : { severity }), ...(targetType === undefined ? {} : { targetType }), ...(targetId === undefined ? {} : { targetId }) } } }
    }
    case 'factChecks': {
      const itemId = optionalText(input, 'itemId')
      const verdict = optionalText(input, 'verdict')
      const status = optionalText(input, 'status')
      return { operationId: 'factChecks.list', input: { query: { ...options, ...(itemId === undefined ? {} : { itemId }), ...(verdict === undefined ? {} : { verdict }), ...(status === undefined ? {} : { status }) } } }
    }
    case 'corrections': {
      const itemId = optionalText(input, 'itemId')
      const correctionType = optionalText(input, 'correctionType')
      const status = optionalText(input, 'status')
      return { operationId: 'corrections.list', input: { query: { ...options, ...(itemId === undefined ? {} : { itemId }), ...(correctionType === undefined ? {} : { correctionType }), ...(status === undefined ? {} : { status }) } } }
    }
    case 'liveEvents': {
      const eventType = optionalText(input, 'eventType')
      const region = optionalText(input, 'region')
      const locale = optionalText(input, 'locale')
      const status = optionalText(input, 'status')
      return { operationId: 'live.events.list', input: { query: { ...options, ...(eventType === undefined ? {} : { eventType }), ...(region === undefined ? {} : { region }), ...(locale === undefined ? {} : { locale }), ...(status === undefined ? {} : { status }) } } }
    }
    case 'liveEvent':
      return { operationId: 'live.events.retrieve', input: { path: { eventId: requiredText(input, 'eventId', 'news.event_id_required') } } }
    case 'liveUpdates':
      return { operationId: 'live.updates.list', input: { path: { eventId: requiredText(input, 'eventId', 'news.event_id_required') }, query: options } }
    case 'trust':
      return { operationId: 'trust.item.retrieve', input: { path: { itemId: requiredText(input, 'itemId', 'news.item_id_required') } } }
    case 'item':
      return { operationId: 'items.retrieve', input: { path: { itemId: requiredText(input, 'itemId', 'news.item_id_required') } } }
    case 'itemBySlug':
      return { operationId: 'items.bySlug.retrieve', input: { path: { slug: requiredText(input, 'slug', 'news.slug_required') } } }
    default:
      throw new InputError('news.invalid_mode', `mode must be one of: ${[...MODES].join(', ')}`, { field: 'mode' })
  }
}

const TYPED_ITEM_MODES = new Set(['list', 'trending', 'topic', 'related'])
const FEED_ITEM_MODES = new Set(['feed', 'channel'])
const SEARCH_RESULT_MODES = new Set(['search'])
const PAGE_MODES = new Set([
  'search', 'suggestions', 'list', 'trending', 'feed', 'channel', 'topic', 'related',
  'categories', 'channels', 'topics', 'digests', 'alerts', 'factChecks', 'corrections',
  'liveEvents', 'liveUpdates',
])

function normalizeData(mode, data) {
  if (SEARCH_RESULT_MODES.has(mode) && Array.isArray(data.items)) {
    return { ...data, items: data.items.map(normalizeSearchResult).filter(Boolean) }
  }
  if (TYPED_ITEM_MODES.has(mode) && Array.isArray(data.items)) {
    return { ...data, items: data.items.map(normalizeNewsItem).filter(Boolean) }
  }
  if (FEED_ITEM_MODES.has(mode) && Array.isArray(data.items)) {
    return {
      ...data,
      items: data.items.map((entry) => ({
        ...(entry && typeof entry === 'object' ? {
          ...(typeof entry.channelId === 'string' ? { channelId: entry.channelId } : {}),
          ...(Number.isFinite(entry.rank) ? { rank: entry.rank } : {}),
          ...(typeof entry.reason === 'string' ? { reason: entry.reason } : {}),
          ...(typeof entry.traceId === 'string' ? { traceId: entry.traceId } : {}),
        } : {}),
        item: normalizeNewsItem(entry?.item),
      })).filter((entry) => entry.item !== undefined),
    }
  }
  return data
}

const PAGED_MODES = new Set([...PAGE_MODES].filter((mode) => mode !== 'categories'))

async function fetchMode(mode, input, limit) {
  const single = async () => {
    const request = buildRequest(mode, input)
    const response = await invokeCapability({ sdk: NEWS_SDK, operationId: request.operationId, input: request.input })
    if (response.status !== 'ok') return { response: withUserGuidance(response) }
    let data = response.result
    if (PAGE_MODES.has(mode)) {
      const validated = validatePage(data)
      if (validated.response !== undefined) return { response: validated.response }
      data = validated.result
    } else {
      const validated = validateItem(data)
      if (validated.response !== undefined) return { response: validated.response }
      data = validated.result
    }
    data = normalizeData(mode, data)
    if (limit !== undefined && Array.isArray(data.items)) data = { ...data, items: data.items.slice(0, limit) }
    return { operationId: request.operationId, data }
  }
  if (limit === undefined || !PAGED_MODES.has(mode)) return single()
  const pageSize = Math.min(limit, 200)
  const items = []
  let cursor = optionalText(input, 'cursor')
  let last
  let operationId
  for (let page = 0; page < 20; page += 1) {
    const request = buildRequest(mode, { ...input, cursor, pageSize })
    operationId = request.operationId
    const response = await invokeCapability({ sdk: NEWS_SDK, operationId: request.operationId, input: request.input })
    if (response.status !== 'ok') return { response: withUserGuidance(response) }
    const validated = validatePage(response.result)
    if (validated.response !== undefined) return { response: validated.response }
    const data = normalizeData(mode, validated.result)
    last = data
    items.push(...(Array.isArray(data.items) ? data.items : []))
    if (items.length >= limit) break
    if (!data.pageInfo?.hasMore) break
    const next = data.pageInfo.nextCursor
    if (typeof next !== 'string' || next === '' || next === cursor) {
      return { response: localError('failed', 'news.invalid_page_response', 'The list cursor was invalid.') }
    }
    cursor = next
  }
  return { operationId, data: { ...(last ?? {}), items: items.slice(0, limit) } }
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Discovers and reads SDKWork News content (search, list, trending, feed, channel, topic, related, overview, categories, channels, topics, digests, alerts, fact checks, corrections, live, trust, item, itemBySlug, suggestions). Reads one JSON object on stdin.\n')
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
    const mode = optionalEnum(input, 'mode', [...MODES]) ?? 'search'
    const limit = optionalInteger(input, 'limit', { min: 1, max: 50 })
    const fetched = await fetchMode(mode, input, limit)
    if (fetched.response !== undefined) {
      emitResponse(fetched.response)
      return
    }
    emitResponse(success({ skillUser: NEWS_SKILL_USER, mode, operationId: fetched.operationId, data: fetched.data }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.discover_failed', 'The news discovery script could not complete.'))
  }
}

main().catch(() => {})
