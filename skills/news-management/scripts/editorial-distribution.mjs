#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SKILL_USER,
  object,
  optionalEnum,
  optionalInteger,
  optionalText,
  pageOptions,
  readInputObject,
  requiredText,
  success,
} from './lib/domain.mjs'
import { isoDateTime, invokeEditorial, rejectUnknownFields, requireConfirm, requireBodyObject } from './lib/editorial-flow.mjs'

const RESOURCES = new Set(['alerts', 'digests', 'liveEvents', 'liveUpdates', 'liveItems'])
const ALLOWED = [
  'resource', 'action', 'id', 'eventId', 'updateId', 'itemId', 'severity', 'targetType', 'targetId',
  'digestType', 'locale', 'eventType', 'region', 'status', 'cursor', 'pageSize', 'body', 'confirm',
]
const ALERT_SEVERITIES = ['breaking', 'important', 'watch']
const AUDIENCE_TYPES = ['all', 'subscribers', 'targeted']
const TARGET_TYPES = ['source', 'author', 'topic', 'channel', 'tag']
const DIGEST_TYPES = ['daily', 'weekly', 'topic', 'editorial']
const LIVE_EVENT_TYPES = ['developing_story', 'election', 'sports', 'market', 'weather', 'emergency']
const LIVE_UPDATE_TYPES = ['text', 'image', 'video', 'quote', 'fact_check', 'correction']
const LIVE_ITEM_RELATIONS = ['source_article', 'background', 'analysis', 'timeline_context', 'related']

function stringField(body, key) {
  if (body[key] === undefined) return undefined
  if (typeof body[key] !== 'string') throw new InputError('news.invalid_field', `body.${key} must be a string.`, { field: `body.${key}` })
  return body[key].trim()
}

function requiredString(body, key) {
  const value = stringField(body, key)
  if (value === undefined || value === '') throw new InputError('news.required_field', `body.${key} is required.`, { field: `body.${key}` })
  return value
}

function optionalDate(body, key) {
  const value = stringField(body, key)
  if (value === undefined) return undefined
  return isoDateTime(value, `body.${key}`, 'news.invalid_date_time', { requireZone: true }).value
}

function requiredInt(body, key, opts = {}) {
  const value = optionalInteger(body, key, opts)
  if (value === undefined) throw new InputError('news.required_field', `body.${key} is required.`, { field: `body.${key}` })
  return value
}

function validateAlertBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['itemId', 'title', 'summary', 'severity', 'audienceType', 'targetType', 'targetId', 'priority', 'scheduledAt', 'expiresAt'], 'body')
  const severity = optionalEnum(value, 'severity', ALERT_SEVERITIES)
  const audienceType = optionalEnum(value, 'audienceType', AUDIENCE_TYPES)
  if (severity === undefined) throw new InputError('news.required_field', 'body.severity is required.', { field: 'body.severity' })
  if (audienceType === undefined) throw new InputError('news.required_field', 'body.audienceType is required.', { field: 'body.audienceType' })
  const body = {
    title: requiredString(value, 'title'),
    summary: requiredString(value, 'summary'),
    severity,
    audienceType,
    priority: requiredInt(value, 'priority'),
  }
  const itemId = stringField(value, 'itemId')
  const targetType = optionalEnum(value, 'targetType', TARGET_TYPES)
  const targetId = stringField(value, 'targetId')
  const scheduledAt = optionalDate(value, 'scheduledAt')
  const expiresAt = optionalDate(value, 'expiresAt')
  if (audienceType === 'targeted' && (targetType === undefined || targetId === undefined)) {
    throw new InputError('news.required_field', 'targetType and targetId are required for a targeted alert.', { field: 'body.targetId' })
  }
  return {
    ...body,
    ...(itemId === undefined ? {} : { itemId }),
    ...(targetType === undefined ? {} : { targetType }),
    ...(targetId === undefined ? {} : { targetId }),
    ...(scheduledAt === undefined ? {} : { scheduledAt }),
    ...(expiresAt === undefined ? {} : { expiresAt }),
  }
}

function validateDigestBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['digestKey', 'title', 'summary', 'digestType', 'audienceType', 'locale', 'publishedAt'], 'body')
  const digestType = optionalEnum(value, 'digestType', DIGEST_TYPES)
  if (digestType === undefined) throw new InputError('news.required_field', 'body.digestType is required.', { field: 'body.digestType' })
  const audienceType = optionalEnum(value, 'audienceType', AUDIENCE_TYPES)
  const summary = stringField(value, 'summary')
  const locale = stringField(value, 'locale')
  const publishedAt = optionalDate(value, 'publishedAt')
  return {
    digestKey: requiredString(value, 'digestKey'),
    title: requiredString(value, 'title'),
    digestType,
    ...(summary === undefined ? {} : { summary }),
    ...(audienceType === undefined ? {} : { audienceType }),
    ...(locale === undefined ? {} : { locale }),
    ...(publishedAt === undefined ? {} : { publishedAt }),
  }
}

function validateDigestItemBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['itemId', 'rank', 'section', 'reason'], 'body')
  const section = stringField(value, 'section')
  const reason = stringField(value, 'reason')
  return {
    itemId: requiredString(value, 'itemId'),
    rank: requiredInt(value, 'rank'),
    ...(section === undefined ? {} : { section }),
    ...(reason === undefined ? {} : { reason }),
  }
}

function validateLiveEventBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['slug', 'title', 'summary', 'eventType', 'priority', 'region', 'locale', 'startedAt'], 'body')
  const eventType = optionalEnum(value, 'eventType', LIVE_EVENT_TYPES)
  if (eventType === undefined) throw new InputError('news.required_field', 'body.eventType is required.', { field: 'body.eventType' })
  const region = stringField(value, 'region')
  const locale = stringField(value, 'locale')
  const startedAt = optionalDate(value, 'startedAt')
  return {
    slug: requiredString(value, 'slug'),
    title: requiredString(value, 'title'),
    summary: requiredString(value, 'summary'),
    eventType,
    priority: requiredInt(value, 'priority'),
    ...(region === undefined ? {} : { region }),
    ...(locale === undefined ? {} : { locale }),
    ...(startedAt === undefined ? {} : { startedAt }),
  }
}

function validateLiveUpdateBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['title', 'body', 'updateType', 'importance', 'sourceId', 'authorId', 'itemId'], 'body')
  const updateType = optionalEnum(value, 'updateType', LIVE_UPDATE_TYPES)
  if (updateType === undefined) throw new InputError('news.required_field', 'body.updateType is required.', { field: 'body.updateType' })
  const title = stringField(value, 'title')
  const sourceId = stringField(value, 'sourceId')
  const authorId = stringField(value, 'authorId')
  const itemId = stringField(value, 'itemId')
  return {
    body: requiredString(value, 'body'),
    updateType,
    importance: requiredInt(value, 'importance', { min: 0 }),
    ...(title === undefined ? {} : { title }),
    ...(sourceId === undefined ? {} : { sourceId }),
    ...(authorId === undefined ? {} : { authorId }),
    ...(itemId === undefined ? {} : { itemId }),
  }
}

function validateLiveItemBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['itemId', 'relationType', 'rank', 'note'], 'body')
  const relationType = optionalEnum(value, 'relationType', LIVE_ITEM_RELATIONS)
  if (relationType === undefined) throw new InputError('news.required_field', 'body.relationType is required.', { field: 'body.relationType' })
  const note = stringField(value, 'note')
  return {
    itemId: requiredString(value, 'itemId'),
    relationType,
    rank: requiredInt(value, 'rank'),
    ...(note === undefined ? {} : { note }),
  }
}

function buildRequest(resource, action, input) {
  const id = () => requiredText(input, 'id', 'news.id_required')
  const options = pageOptions(input)
  if (resource === 'alerts') {
    if (action === 'list') {
      const severity = optionalText(input, 'severity')
      const targetType = optionalText(input, 'targetType')
      const targetId = optionalText(input, 'targetId')
      return { operationId: 'alerts.breaking.management.list', input: { query: { ...options, ...(severity === undefined ? {} : { severity }), ...(targetType === undefined ? {} : { targetType }), ...(targetId === undefined ? {} : { targetId }) } } }
    }
    if (action === 'create') return { operationId: 'alerts.breaking.create', input: { body: validateAlertBody(requireBodyObject(input, 'body')) } }
    if (action === 'update') return { operationId: 'alerts.breaking.update', input: { path: { alertId: id() }, body: validateAlertBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'alerts.breaking.publish', input: { path: { alertId: id() } } }
    if (action === 'cancel') return { operationId: 'alerts.breaking.cancel', input: { path: { alertId: id() } } }
  }
  if (resource === 'digests') {
    if (action === 'list') {
      const digestType = optionalText(input, 'digestType')
      const locale = optionalText(input, 'locale')
      return { operationId: 'digests.management.list', input: { query: { ...options, ...(digestType === undefined ? {} : { digestType }), ...(locale === undefined ? {} : { locale }) } } }
    }
    if (action === 'create') return { operationId: 'digests.create', input: { body: validateDigestBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'digests.publish', input: { path: { digestId: id() } } }
    if (action === 'attach-item') return { operationId: 'digests.items.create', input: { path: { digestId: id() }, body: validateDigestItemBody(requireBodyObject(input, 'body')) } }
  }
  if (resource === 'liveEvents') {
    if (action === 'list') {
      const eventType = optionalText(input, 'eventType')
      const region = optionalText(input, 'region')
      const locale = optionalText(input, 'locale')
      const status = optionalText(input, 'status')
      return { operationId: 'live.events.management.list', input: { query: { ...options, ...(eventType === undefined ? {} : { eventType }), ...(region === undefined ? {} : { region }), ...(locale === undefined ? {} : { locale }), ...(status === undefined ? {} : { status }) } } }
    }
    if (action === 'create') return { operationId: 'live.events.create', input: { body: validateLiveEventBody(requireBodyObject(input, 'body')) } }
    if (action === 'update') return { operationId: 'live.events.update', input: { path: { eventId: id() }, body: validateLiveEventBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'live.events.publish', input: { path: { eventId: id() } } }
    if (action === 'close') return { operationId: 'live.events.close', input: { path: { eventId: id() } } }
  }
  if (resource === 'liveUpdates') {
    const eventId = requiredText(input, 'eventId', 'news.event_id_required')
    if (action === 'create') return { operationId: 'live.updates.create', input: { path: { eventId }, body: validateLiveUpdateBody(requireBodyObject(input, 'body')) } }
    if (action === 'update') return { operationId: 'live.updates.update', input: { path: { eventId, updateId: requiredText(input, 'updateId', 'news.update_id_required') }, body: validateLiveUpdateBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'live.updates.publish', input: { path: { eventId, updateId: requiredText(input, 'updateId', 'news.update_id_required') } } }
  }
  if (resource === 'liveItems' && action === 'attach') return { operationId: 'live.items.create', input: { path: { eventId: requiredText(input, 'eventId', 'news.event_id_required') }, body: validateLiveItemBody(requireBodyObject(input, 'body')) } }
  throw new InputError('news.invalid_action', `${resource} does not support action ${action}`, { field: 'action' })
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages newsroom distribution: breaking alerts, digests, live events/updates/items. Reads one JSON object on stdin. Publishing/cancelling/closing requires confirm: true.\n')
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
    const resource = optionalEnum(input, 'resource', [...RESOURCES]) ?? 'alerts'
    const action = optionalEnum(input, 'action', ['list', 'create', 'update', 'publish', 'cancel', 'close', 'attach-item', 'attach']) ?? 'list'
    const request = buildRequest(resource, action, input)
    if (['alerts.breaking.publish', 'alerts.breaking.cancel', 'digests.publish', 'live.events.publish', 'live.events.close', 'live.updates.publish'].includes(request.operationId)) {
      requireConfirm(input, request.operationId)
    }
    const response = await invokeEditorial(request)
    if (response.status !== 'ok') {
      emitResponse(response)
      return
    }
    emitResponse(success({ skillUser: NEWS_SKILL_USER, resource, action, operationId: request.operationId, data: response.result }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.editorial_distribution_failed', 'The news editorial distribution script could not complete.'))
  }
}

main().catch(() => {})
