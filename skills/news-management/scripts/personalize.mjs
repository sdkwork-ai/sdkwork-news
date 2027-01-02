#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import { invokeCapability } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SDK,
  NEWS_SKILL_USER,
  optionalEnum,
  optionalNumber,
  optionalText,
  pageOptions,
  readInputObject,
  requiredText,
  success,
  withUserGuidance,
} from './lib/domain.mjs'

const MODES = new Set(['favorites', 'follows', 'interests', 'notifications', 'history'])
const ACTIONS = new Set(['list', 'add', 'remove', 'upsert', 'delete'])
const ALLOWED = [
  'mode', 'action', 'cursor', 'pageSize', 'itemId', 'followId', 'subscriptionId', 'targetType',
  'targetId', 'affinityScore', 'confidence', 'source', 'channel', 'frequency', 'quietStart',
  'quietEnd', 'locale', 'userId',
]
const FOLLOW_TARGETS = ['source', 'author', 'topic', 'channel']
const INTEREST_TARGETS = ['source', 'author', 'topic', 'channel', 'tag']
const NOTIFICATION_TARGETS = ['source', 'author', 'topic', 'channel', 'tag']
const NOTIFICATION_CHANNELS = ['push', 'email', 'in_app', 'sms']
const NOTIFICATION_FREQUENCIES = ['breaking', 'daily', 'weekly', 'silent']
const INTEREST_SOURCES = ['explicit', 'behavior', 'editorial', 'imported']

function requiredNumber(input, key, code) {
  const value = optionalNumber(input, key)
  if (value === undefined) throw new InputError(code, `${key} is required.`, { field: key })
  return value
}

function buildRequest(mode, action, input) {
  const options = pageOptions(input)
  if (mode === 'favorites') {
    if (action === 'list') return { operationId: 'favorites.list', input: { query: options } }
    const itemId = requiredText(input, 'itemId', 'news.item_id_required')
    if (action === 'add') return { operationId: 'favorites.create', input: { path: { itemId } } }
    if (action === 'remove') return { operationId: 'favorites.delete', input: { path: { itemId } } }
  }
  if (mode === 'follows') {
    if (action === 'list') return { operationId: 'follows.list', input: { query: options } }
    if (action === 'add') {
      return {
        operationId: 'follows.create',
        input: {
          body: {
            targetType: optionalEnum(input, 'targetType', FOLLOW_TARGETS) ?? (() => { throw new InputError('news.target_type_required', 'targetType is required for follows add.', { field: 'targetType' }) })(),
            targetId: requiredText(input, 'targetId', 'news.target_id_required'),
          },
        },
      }
    }
    if (action === 'remove') return { operationId: 'follows.delete', input: { path: { followId: requiredText(input, 'followId', 'news.follow_id_required') } } }
  }
  if (mode === 'interests') {
    if (action === 'list') return { operationId: 'interests.list', input: { query: options } }
    if (action === 'upsert') {
      return {
        operationId: 'interests.update',
        input: {
          body: {
            targetType: optionalEnum(input, 'targetType', INTEREST_TARGETS) ?? (() => { throw new InputError('news.target_type_required', 'targetType is required for interests upsert.', { field: 'targetType' }) })(),
            targetId: requiredText(input, 'targetId', 'news.target_id_required'),
            affinityScore: requiredNumber(input, 'affinityScore', 'news.affinity_score_required'),
            confidence: requiredNumber(input, 'confidence', 'news.confidence_required'),
            source: optionalEnum(input, 'source', INTEREST_SOURCES) ?? (() => { throw new InputError('news.source_required', 'source is required for interests upsert.', { field: 'source' }) })(),
          },
        },
      }
    }
  }
  if (mode === 'notifications') {
    if (action === 'list') {
      const userId = optionalText(input, 'userId')
      const targetType = optionalText(input, 'targetType')
      const targetId = optionalText(input, 'targetId')
      const channel = optionalText(input, 'channel')
      return {
        operationId: 'notification.subscriptions.list',
        input: {
          query: {
            ...options,
            ...(userId === undefined ? {} : { userId }),
            ...(targetType === undefined ? {} : { targetType }),
            ...(targetId === undefined ? {} : { targetId }),
            ...(channel === undefined ? {} : { channel }),
          },
        },
      }
    }
    if (action === 'upsert') {
      const quietStart = optionalText(input, 'quietStart')
      const quietEnd = optionalText(input, 'quietEnd')
      const locale = optionalText(input, 'locale')
      return {
        operationId: 'notification.subscriptions.update',
        input: {
          body: {
            targetType: optionalEnum(input, 'targetType', NOTIFICATION_TARGETS) ?? (() => { throw new InputError('news.target_type_required', 'targetType is required for notifications upsert.', { field: 'targetType' }) })(),
            targetId: requiredText(input, 'targetId', 'news.target_id_required'),
            channel: optionalEnum(input, 'channel', NOTIFICATION_CHANNELS) ?? (() => { throw new InputError('news.channel_required', 'channel is required for notifications upsert.', { field: 'channel' }) })(),
            frequency: optionalEnum(input, 'frequency', NOTIFICATION_FREQUENCIES) ?? (() => { throw new InputError('news.frequency_required', 'frequency is required for notifications upsert.', { field: 'frequency' }) })(),
            ...(quietStart === undefined ? {} : { quietStart }),
            ...(quietEnd === undefined ? {} : { quietEnd }),
            ...(locale === undefined ? {} : { locale }),
          },
        },
      }
    }
    if (action === 'delete') return { operationId: 'notification.subscriptions.delete', input: { path: { subscriptionId: requiredText(input, 'subscriptionId', 'news.subscription_id_required') } } }
  }
  if (mode === 'history' && action === 'list') return { operationId: 'history.list', input: { query: options } }
  throw new InputError('news.invalid_action', `${mode} does not support action ${action}`, { field: 'action' })
}

const PAGE_OPERATIONS = new Set(['favorites.list', 'follows.list', 'interests.list', 'notification.subscriptions.list', 'history.list'])

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages news favorites, follows, interests, notification subscriptions, and reading history. Reads one JSON object on stdin.\n')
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
    const mode = optionalEnum(input, 'mode', [...MODES]) ?? 'favorites'
    const action = optionalEnum(input, 'action', [...ACTIONS]) ?? 'list'
    const request = buildRequest(mode, action, input)
    const response = await invokeCapability({ sdk: NEWS_SDK, operationId: request.operationId, input: request.input })
    if (response.status !== 'ok') {
      emitResponse(withUserGuidance(response))
      return
    }
    const data = response.result
    if (PAGE_OPERATIONS.has(request.operationId)) {
      if (data === null || typeof data !== 'object' || !Array.isArray(data.items)) {
        emitResponse(localError('failed', 'news.invalid_page_response', 'The service returned an invalid list response.'))
        return
      }
    }
    emitResponse(success({ skillUser: NEWS_SKILL_USER, mode, action, operationId: request.operationId, data }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.personalize_failed', 'The news personalization script could not complete.'))
  }
}

main().catch(() => {})
