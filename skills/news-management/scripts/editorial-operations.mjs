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

const RESOURCES = new Set(['feedCandidates', 'interests', 'searchSuggestions', 'searchEvents', 'searchProjections', 'experiments', 'trendingMetrics', 'notificationSubscriptions'])
const ALLOWED = [
  'resource', 'action', 'id', 'userId', 'streamKey', 'q', 'locale', 'targetType', 'targetId', 'channel',
  'cursor', 'pageSize', 'body', 'confirm',
]
const SUGGESTION_TYPES = ['hot', 'history', 'topic', 'source', 'correction']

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

function requiredInt(body, key) {
  const value = optionalInteger(body, key)
  if (value === undefined) throw new InputError('news.required_field', `body.${key} is required.`, { field: `body.${key}` })
  return value
}

function validateFeedCandidateBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['userId', 'streamKey', 'itemId', 'score', 'reasonCode', 'traceId', 'generatedAt', 'expiresAt'], 'body')
  const userId = stringField(value, 'userId')
  const traceId = stringField(value, 'traceId')
  const generatedAtRaw = requiredString(value, 'generatedAt')
  isoDateTime(generatedAtRaw, 'body.generatedAt', 'news.invalid_date_time', { requireZone: true })
  const expiresAtRaw = stringField(value, 'expiresAt')
  if (expiresAtRaw !== undefined) isoDateTime(expiresAtRaw, 'body.expiresAt', 'news.invalid_date_time', { requireZone: true })
  return {
    streamKey: requiredString(value, 'streamKey'),
    itemId: requiredString(value, 'itemId'),
    score: requiredInt(value, 'score'),
    reasonCode: requiredString(value, 'reasonCode'),
    generatedAt: generatedAtRaw,
    ...(userId === undefined ? {} : { userId }),
    ...(traceId === undefined ? {} : { traceId }),
    ...(expiresAtRaw === undefined ? {} : { expiresAt: expiresAtRaw }),
  }
}

function validateSuggestionBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['normalizedQuery', 'displayQuery', 'suggestionType', 'rank', 'score', 'locale', 'computedAt'], 'body')
  const suggestionType = optionalEnum(value, 'suggestionType', SUGGESTION_TYPES)
  if (suggestionType === undefined) throw new InputError('news.required_field', 'body.suggestionType is required.', { field: 'body.suggestionType' })
  const locale = stringField(value, 'locale')
  const computedAt = requiredString(value, 'computedAt')
  isoDateTime(computedAt, 'body.computedAt', 'news.invalid_date_time', { requireZone: true })
  return {
    normalizedQuery: requiredString(value, 'normalizedQuery'),
    displayQuery: requiredString(value, 'displayQuery'),
    suggestionType,
    rank: requiredInt(value, 'rank'),
    score: requiredInt(value, 'score'),
    computedAt,
    ...(locale === undefined ? {} : { locale }),
  }
}

function buildRequest(resource, action, input) {
  const id = () => requiredText(input, 'id', 'news.id_required')
  const options = pageOptions(input)
  const listQuery = () => {
    if (resource === 'feedCandidates') {
      const streamKey = optionalText(input, 'streamKey')
      const userId = optionalText(input, 'userId')
      return { ...options, ...(streamKey === undefined ? {} : { streamKey }), ...(userId === undefined ? {} : { userId }) }
    }
    if (resource === 'interests') {
      const userId = optionalText(input, 'userId')
      const targetType = optionalText(input, 'targetType')
      return { ...options, ...(userId === undefined ? {} : { userId }), ...(targetType === undefined ? {} : { targetType }) }
    }
    if (resource === 'searchSuggestions') {
      const q = optionalText(input, 'q')
      const locale = optionalText(input, 'locale')
      return { ...options, ...(q === undefined ? {} : { q }), ...(locale === undefined ? {} : { locale }) }
    }
    if (resource === 'searchEvents') {
      const q = optionalText(input, 'q')
      const userId = optionalText(input, 'userId')
      return { ...options, ...(q === undefined ? {} : { q }), ...(userId === undefined ? {} : { userId }) }
    }
    if (resource === 'notificationSubscriptions') {
      const userId = optionalText(input, 'userId')
      const targetType = optionalText(input, 'targetType')
      const targetId = optionalText(input, 'targetId')
      const channel = optionalText(input, 'channel')
      return {
        ...options,
        ...(userId === undefined ? {} : { userId }),
        ...(targetType === undefined ? {} : { targetType }),
        ...(targetId === undefined ? {} : { targetId }),
        ...(channel === undefined ? {} : { channel }),
      }
    }
    return options
  }
  if (action === 'list') {
    const operationId = {
      feedCandidates: 'feed.candidates.list', interests: 'interests.management.list', searchSuggestions: 'search.suggestions.management.list',
      searchEvents: 'search.events.list', experiments: 'experiments.management.list', trendingMetrics: 'trending.metrics.list',
      notificationSubscriptions: 'notification.subscriptions.management.list',
    }[resource]
    return { operationId, input: { query: listQuery() } }
  }
  if (resource === 'feedCandidates') {
    if (action === 'upsert') return { operationId: 'feed.candidates.update', input: { body: validateFeedCandidateBody(requireBodyObject(input, 'body')) } }
    if (action === 'delete') return { operationId: 'feed.candidates.delete', input: { path: { candidateId: id() } } }
  }
  if (resource === 'interests') {
    if (action === 'rebuild') return { operationId: 'interests.rebuild', input: { body: input.body === undefined ? {} : requireBodyObject(input, 'body') } }
    if (action === 'delete') return { operationId: 'interests.delete', input: { path: { interestId: id() } } }
  }
  if (resource === 'searchSuggestions') {
    if (action === 'upsert') return { operationId: 'search.suggestions.update', input: { body: validateSuggestionBody(requireBodyObject(input, 'body')) } }
    if (action === 'delete') return { operationId: 'search.suggestions.delete', input: { path: { suggestionId: id() } } }
  }
  if (resource === 'searchProjections' && action === 'rebuild') return { operationId: 'search.projections.rebuild', input: {} }
  if (resource === 'experiments') {
    if (action === 'create') return { operationId: 'experiments.create', input: { body: requireBodyObject(input, 'body') } }
    if (action === 'update') return { operationId: 'experiments.update', input: { path: { experimentId: id() }, body: requireBodyObject(input, 'body') } }
    if (action === 'archive') return { operationId: 'experiments.archive', input: { path: { experimentId: id() } } }
  }
  if (resource === 'trendingMetrics' && action === 'upsert') return { operationId: 'trending.metrics.update', input: { body: requireBodyObject(input, 'body') } }
  if (resource === 'notificationSubscriptions' && action === 'delete') return { operationId: 'notification.subscriptions.delete', input: { path: { subscriptionId: id() } } }
  throw new InputError('news.invalid_action', `${resource} does not support action ${action}`, { field: 'action' })
}

const CONFIRM_OPERATIONS = new Set([
  'feed.candidates.delete', 'interests.delete', 'interests.rebuild', 'search.suggestions.delete',
  'search.projections.rebuild', 'experiments.archive', 'notification.subscriptions.delete',
])

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages newsroom growth and discovery operations: feed candidates, interests, search suggestions/events/projections, experiments, trending metrics, and notification subscriptions. Reads one JSON object on stdin. Destructive/rebuild actions require confirm: true.\n')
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
    const resource = optionalEnum(input, 'resource', [...RESOURCES]) ?? 'feedCandidates'
    const action = optionalEnum(input, 'action', ['list', 'upsert', 'delete', 'rebuild', 'create', 'update', 'archive']) ?? 'list'
    const request = buildRequest(resource, action, input)
    if (CONFIRM_OPERATIONS.has(request.operationId)) requireConfirm(input, request.operationId)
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
    emitResponse(localError('failed', 'news.editorial_operations_failed', 'The news editorial operations script could not complete.'))
  }
}

main().catch(() => {})
