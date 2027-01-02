#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import { invokeCapability } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SDK,
  NEWS_SKILL_USER,
  optionalEnum,
  optionalInteger,
  optionalText,
  pageOptions,
  readInputObject,
  requiredText,
  success,
  withUserGuidance,
} from './lib/domain.mjs'

const MODES = new Set(['comments', 'reaction', 'report', 'feedback', 'event'])
const ALLOWED = [
  'mode', 'action', 'itemId', 'targetType', 'targetId', 'reason', 'body', 'parentId',
  'reactionType', 'feedbackType', 'channelId', 'eventType', 'dwellMs', 'traceId', 'occurredAt',
  'cursor', 'pageSize', 'confirm',
]
const REACTION_TYPES = ['like', 'dislike', 'laugh', 'sad', 'angry', 'wow']
const REPORT_TARGETS = ['item', 'comment', 'media', 'source']
const FEEDBACK_TARGETS = ['item', 'source', 'author', 'topic', 'channel']
const FEEDBACK_TYPES = ['not_interested', 'block_source', 'less_like_this', 'more_like_this', 'quality']
const EVENT_TYPES = ['impression', 'click', 'dwell', 'complete', 'dismiss', 'share']
const CONFIRM_OPERATIONS = new Set(['comments.create', 'reactions.update', 'reports.create', 'feedback.create'])

function buildRequest(mode, action, input) {
  if (mode === 'comments') {
    const itemId = requiredText(input, 'itemId', 'news.item_id_required')
    if (action === 'list') return { operationId: 'comments.list', input: { path: { itemId }, query: pageOptions(input) } }
    if (action === 'create') {
      const parentId = optionalText(input, 'parentId')
      return {
        operationId: 'comments.create',
        input: { path: { itemId }, body: { body: requiredText(input, 'body', 'news.comment_body_required'), ...(parentId === undefined ? {} : { parentId }) } },
      }
    }
  }
  if (mode === 'reaction') {
    const reactionType = optionalEnum(input, 'reactionType', REACTION_TYPES)
    if (reactionType === undefined) throw new InputError('news.reaction_type_required', 'reactionType is required.', { field: 'reactionType' })
    return {
      operationId: 'reactions.update',
      input: { path: { itemId: requiredText(input, 'itemId', 'news.item_id_required') }, body: { reactionType } },
    }
  }
  if (mode === 'report') {
    return {
      operationId: 'reports.create',
      input: {
        body: {
          targetType: optionalEnum(input, 'targetType', REPORT_TARGETS) ?? (() => { throw new InputError('news.target_type_required', 'targetType is required for report.', { field: 'targetType' }) })(),
          targetId: requiredText(input, 'targetId', 'news.target_id_required'),
          reason: requiredText(input, 'reason', 'news.report_reason_required'),
        },
      },
    }
  }
  if (mode === 'feedback') {
    const reason = optionalText(input, 'reason')
    return {
      operationId: 'feedback.create',
      input: {
        body: {
          targetType: optionalEnum(input, 'targetType', FEEDBACK_TARGETS) ?? (() => { throw new InputError('news.target_type_required', 'targetType is required for feedback.', { field: 'targetType' }) })(),
          targetId: requiredText(input, 'targetId', 'news.target_id_required'),
          feedbackType: optionalEnum(input, 'feedbackType', FEEDBACK_TYPES) ?? (() => { throw new InputError('news.feedback_type_required', 'feedbackType is required.', { field: 'feedbackType' }) })(),
          ...(reason === undefined ? {} : { reason }),
        },
      },
    }
  }
  if (mode === 'event') {
    const occurredAt = requiredText(input, 'occurredAt', 'news.occurred_at_required')
    if (Number.isNaN(Date.parse(occurredAt))) throw new InputError('news.invalid_occurred_at', 'occurredAt must be an ISO date-time string.', { field: 'occurredAt' })
    const channelId = optionalText(input, 'channelId')
    const dwellMs = optionalInteger(input, 'dwellMs', { min: 0 })
    const traceId = optionalText(input, 'traceId')
    return {
      operationId: 'events.create',
      input: {
        body: {
          itemId: requiredText(input, 'itemId', 'news.item_id_required'),
          eventType: optionalEnum(input, 'eventType', EVENT_TYPES) ?? (() => { throw new InputError('news.event_type_required', 'eventType is required.', { field: 'eventType' }) })(),
          occurredAt,
          ...(channelId === undefined ? {} : { channelId }),
          ...(dwellMs === undefined ? {} : { dwellMs }),
          ...(traceId === undefined ? {} : { traceId }),
        },
      },
    }
  }
  throw new InputError('news.invalid_mode', `mode must be one of: ${[...MODES].join(', ')}`, { field: 'mode' })
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages news comments, reactions, reports, feedback, and recommendation events. Comments/reactions/reports/feedback require confirm: true. Reads one JSON object on stdin.\n')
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
    const mode = optionalEnum(input, 'mode', [...MODES]) ?? 'comments'
    const action = optionalEnum(input, 'action', ['list', 'create']) ?? (mode === 'comments' ? 'list' : 'create')
    const request = buildRequest(mode, action, input)
    if (CONFIRM_OPERATIONS.has(request.operationId) && input.confirm !== true) {
      throw new InputError('news.confirmation_required', `Engagement operation ${request.operationId} requires confirm: true after explicit user confirmation.`, { operationId: request.operationId })
    }
    const response = await invokeCapability({ sdk: NEWS_SDK, operationId: request.operationId, input: request.input })
    if (response.status !== 'ok') {
      emitResponse(withUserGuidance(response))
      return
    }
    if (request.operationId === 'comments.list') {
      const data = response.result
      if (data === null || typeof data !== 'object' || !Array.isArray(data.items)) {
        emitResponse(localError('failed', 'news.invalid_page_response', 'The service returned an invalid list response.'))
        return
      }
    }
    emitResponse(success({ skillUser: NEWS_SKILL_USER, mode, action, operationId: request.operationId, data: response.result }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.engage_failed', 'The news engagement script could not complete.'))
  }
}

main().catch(() => {})
