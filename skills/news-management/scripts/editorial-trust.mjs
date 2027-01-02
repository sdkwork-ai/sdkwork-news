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

const RESOURCES = new Set(['moderationCases', 'commentModeration', 'reports', 'sourceTrust', 'itemTrust', 'factChecks', 'corrections'])
const ALLOWED = [
  'resource', 'action', 'id', 'itemId', 'sourceId', 'credibilityStatus', 'trustTier', 'verdict', 'status',
  'correctionType', 'body', 'confirm', 'cursor', 'pageSize',
]
const FACT_CHECK_VERDICTS = ['true', 'mostly_true', 'mixed', 'mostly_false', 'false', 'unverified']
const CORRECTION_TYPES = ['correction', 'clarification', 'retraction', 'update']
const TRUST_TIERS = ['verified', 'standard', 'watch', 'restricted']
const CREDIBILITY_STATUSES = ['verified', 'unverified', 'disputed', 'restricted']
const RISK_LEVELS = ['low', 'medium', 'high', 'unknown']

function text(body, key) {
  if (body[key] === undefined) return undefined
  if (typeof body[key] !== 'string') throw new InputError('news.invalid_field', `body.${key} must be a string.`, { field: `body.${key}` })
  return body[key].trim()
}

function int(body, key, { min, max } = {}) {
  if (body[key] === undefined) return undefined
  if (!Number.isInteger(body[key]) || (min !== undefined && body[key] < min) || (max !== undefined && body[key] > max)) {
    throw new InputError('news.invalid_field', `body.${key} must be an integer within its allowed range.`, { field: `body.${key}` })
  }
  return body[key]
}

function url(body, key) {
  if (body[key] === undefined) return undefined
  let parsed
  try { parsed = new URL(body[key]) } catch { throw new InputError('news.invalid_url', `body.${key} must be an http or https URL.`, { field: `body.${key}` }) }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new InputError('news.invalid_url', `body.${key} must be an http or https URL.`, { field: `body.${key}` })
  return parsed.href
}

function requireText(body, key) {
  const value = text(body, key)
  if (value === undefined || value === '') throw new InputError('news.required_field', `body.${key} is required.`, { field: `body.${key}` })
  return value
}

function validateFactCheckBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['itemId', 'claim', 'verdict', 'summary', 'evidenceUrl', 'reviewerUserId'], 'body')
  const body = { claim: requireText(value, 'claim'), verdict: optionalEnum(value, 'verdict', FACT_CHECK_VERDICTS), summary: requireText(value, 'summary') }
  if (body.verdict === undefined) throw new InputError('news.required_field', 'body.verdict is required.', { field: 'body.verdict' })
  const itemId = text(value, 'itemId')
  const evidenceUrl = url(value, 'evidenceUrl')
  const reviewerUserId = text(value, 'reviewerUserId')
  return { ...body, ...(itemId === undefined ? {} : { itemId }), ...(evidenceUrl === undefined ? {} : { evidenceUrl }), ...(reviewerUserId === undefined ? {} : { reviewerUserId }) }
}

function validateCorrectionBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['itemId', 'correctionType', 'title', 'body', 'actorUserId'], 'body')
  const correctionType = optionalEnum(value, 'correctionType', CORRECTION_TYPES)
  if (correctionType === undefined) throw new InputError('news.required_field', 'body.correctionType is required.', { field: 'body.correctionType' })
  const actorUserId = text(value, 'actorUserId')
  return {
    itemId: requireText(value, 'itemId'),
    correctionType,
    title: requireText(value, 'title'),
    body: requireText(value, 'body'),
    ...(actorUserId === undefined ? {} : { actorUserId }),
  }
}

function validateSourceTrustBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['sourceId', 'trustScore', 'trustTier', 'credibilityStatus', 'factCheckRating', 'correctionCount', 'reviewerUserId', 'notes', 'reviewedAt'], 'body')
  const trustTier = optionalEnum(value, 'trustTier', TRUST_TIERS)
  const credibilityStatus = optionalEnum(value, 'credibilityStatus', CREDIBILITY_STATUSES)
  if (trustTier === undefined) throw new InputError('news.required_field', 'body.trustTier is required.', { field: 'body.trustTier' })
  if (credibilityStatus === undefined) throw new InputError('news.required_field', 'body.credibilityStatus is required.', { field: 'body.credibilityStatus' })
  const trustScore = int(value, 'trustScore', { min: 0, max: 100 })
  const correctionCount = int(value, 'correctionCount', { min: 0 })
  if (trustScore === undefined) throw new InputError('news.required_field', 'body.trustScore is required.', { field: 'body.trustScore' })
  if (correctionCount === undefined) throw new InputError('news.required_field', 'body.correctionCount is required.', { field: 'body.correctionCount' })
  const reviewedAt = requiredText(value, 'reviewedAt', 'news.required_field')
  isoDateTime(reviewedAt, 'body.reviewedAt', 'news.invalid_date_time', { requireZone: true })
  return {
    sourceId: requireText(value, 'sourceId'),
    trustScore,
    trustTier,
    credibilityStatus,
    correctionCount,
    reviewedAt,
    ...(text(value, 'factCheckRating') === undefined ? {} : { factCheckRating: text(value, 'factCheckRating') }),
    ...(text(value, 'reviewerUserId') === undefined ? {} : { reviewerUserId: text(value, 'reviewerUserId') }),
    ...(text(value, 'notes') === undefined ? {} : { notes: text(value, 'notes') }),
  }
}

function validateItemTrustBody(value) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, ['trustScore', 'sourceTrustScore', 'factCheckVerdict', 'correctionCount', 'riskLevel', 'computedAt'], 'body')
  const trustScore = int(value, 'trustScore', { min: 0, max: 100 })
  const correctionCount = int(value, 'correctionCount', { min: 0 })
  const sourceTrustScore = int(value, 'sourceTrustScore', { min: 0, max: 100 })
  const riskLevel = optionalEnum(value, 'riskLevel', RISK_LEVELS)
  const factCheckVerdict = optionalEnum(value, 'factCheckVerdict', FACT_CHECK_VERDICTS)
  if (trustScore === undefined) throw new InputError('news.required_field', 'body.trustScore is required.', { field: 'body.trustScore' })
  if (correctionCount === undefined) throw new InputError('news.required_field', 'body.correctionCount is required.', { field: 'body.correctionCount' })
  if (riskLevel === undefined) throw new InputError('news.required_field', 'body.riskLevel is required.', { field: 'body.riskLevel' })
  const computedAt = requiredText(value, 'computedAt', 'news.required_field')
  isoDateTime(computedAt, 'body.computedAt', 'news.invalid_date_time', { requireZone: true })
  return {
    trustScore,
    correctionCount,
    riskLevel,
    computedAt,
    ...(sourceTrustScore === undefined ? {} : { sourceTrustScore }),
    ...(factCheckVerdict === undefined ? {} : { factCheckVerdict }),
  }
}

function buildRequest(resource, action, input) {
  const id = () => requiredText(input, 'id', 'news.id_required')
  const listQuery = () => {
    const options = pageOptions(input)
    if (resource === 'sourceTrust') {
      const sourceId = optionalText(input, 'sourceId')
      const credibilityStatus = optionalText(input, 'credibilityStatus')
      const trustTier = optionalText(input, 'trustTier')
      return { ...options, ...(sourceId === undefined ? {} : { sourceId }), ...(credibilityStatus === undefined ? {} : { credibilityStatus }), ...(trustTier === undefined ? {} : { trustTier }) }
    }
    if (resource === 'factChecks') {
      const itemId = optionalText(input, 'itemId')
      const verdict = optionalText(input, 'verdict')
      const status = optionalText(input, 'status')
      return { ...options, ...(itemId === undefined ? {} : { itemId }), ...(verdict === undefined ? {} : { verdict }), ...(status === undefined ? {} : { status }) }
    }
    if (resource === 'corrections') {
      const itemId = optionalText(input, 'itemId')
      const correctionType = optionalText(input, 'correctionType')
      const status = optionalText(input, 'status')
      return { ...options, ...(itemId === undefined ? {} : { itemId }), ...(correctionType === undefined ? {} : { correctionType }), ...(status === undefined ? {} : { status }) }
    }
    return options
  }
  if (action === 'list') {
    const operationId = {
      moderationCases: 'moderation.cases.list', commentModeration: 'comments.moderation.list', reports: 'reports.management.list',
      sourceTrust: 'trust.sources.management.list', factChecks: 'factChecks.management.list', corrections: 'corrections.management.list',
    }[resource]
    return { operationId, input: { query: listQuery() } }
  }
  if (resource === 'moderationCases') {
    if (action === 'retrieve') return { operationId: 'moderation.cases.retrieve', input: { path: { caseId: id() } } }
    if (action === 'update') return { operationId: 'moderation.cases.update', input: { path: { caseId: id() }, body: requireBodyObject(input, 'body') } }
  }
  if (resource === 'commentModeration' && action === 'update') return { operationId: 'comments.moderation.update', input: { path: { commentId: id() }, body: requireBodyObject(input, 'body') } }
  if (resource === 'reports' && action === 'update') return { operationId: 'reports.update', input: { path: { reportId: id() }, body: requireBodyObject(input, 'body') } }
  if (resource === 'sourceTrust' && action === 'upsert') return { operationId: 'trust.sources.update', input: { body: validateSourceTrustBody(requireBodyObject(input, 'body')) } }
  if (resource === 'itemTrust') {
    const itemId = requiredText(input, 'itemId', 'news.item_id_required')
    if (action === 'retrieve') return { operationId: 'trust.items.retrieve', input: { path: { itemId } } }
    if (action === 'upsert') return { operationId: 'trust.items.update', input: { path: { itemId }, body: validateItemTrustBody(requireBodyObject(input, 'body')) } }
  }
  if (resource === 'factChecks') {
    if (action === 'create') return { operationId: 'factChecks.create', input: { body: validateFactCheckBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'factChecks.publish', input: { path: { factCheckId: id() } } }
    if (action === 'archive') return { operationId: 'factChecks.archive', input: { path: { factCheckId: id() } } }
  }
  if (resource === 'corrections') {
    if (action === 'create') return { operationId: 'corrections.create', input: { body: validateCorrectionBody(requireBodyObject(input, 'body')) } }
    if (action === 'publish') return { operationId: 'corrections.publish', input: { path: { correctionId: id() } } }
    if (action === 'archive') return { operationId: 'corrections.archive', input: { path: { correctionId: id() } } }
  }
  throw new InputError('news.invalid_action', `${resource} does not support action ${action}`, { field: 'action' })
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages newsroom trust and moderation: moderation cases, comment moderation, reports, source/item trust, fact checks, and corrections. Reads one JSON object on stdin. All non-read actions require confirm: true.\n')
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
    const resource = optionalEnum(input, 'resource', [...RESOURCES]) ?? 'factChecks'
    const action = optionalEnum(input, 'action', ['list', 'retrieve', 'update', 'upsert', 'create', 'publish', 'archive']) ?? 'list'
    const request = buildRequest(resource, action, input)
    if (action !== 'list' && action !== 'retrieve') requireConfirm(input, request.operationId)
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
    emitResponse(localError('failed', 'news.editorial_trust_failed', 'The news editorial trust script could not complete.'))
  }
}

main().catch(() => {})
