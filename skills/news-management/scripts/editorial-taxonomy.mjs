#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SKILL_USER,
  object,
  optionalEnum,
  pageOptions,
  readInputObject,
  requiredText,
  success,
} from './lib/domain.mjs'
import { invokeEditorial, rejectUnknownFields, requireConfirm, requireBodyObject } from './lib/editorial-flow.mjs'

const RESOURCES = new Set(['categories', 'sources', 'authors', 'channels', 'topics'])
const ACTIONS = new Set(['list', 'create', 'update', 'delete'])
const ALLOWED = ['resource', 'action', 'id', 'body', 'cursor', 'pageSize', 'confirm']
const PATH_IDS = { categories: 'categoryId', sources: 'sourceId', authors: 'authorId', channels: 'channelId', topics: 'topicId' }
const CREATE_OPERATIONS = {
  categories: 'categories.create', sources: 'sources.create', authors: 'authors.create', channels: 'channels.create', topics: 'topics.create',
}
const UPDATE_OPERATIONS = {
  categories: 'categories.update', sources: 'sources.update', authors: 'authors.update', channels: 'channels.update', topics: 'topics.update',
}
const DELETE_OPERATIONS = {
  categories: 'categories.delete', sources: 'sources.delete', authors: 'authors.delete', channels: 'channels.delete', topics: 'topics.delete',
}
const LIST_OPERATIONS = {
  categories: 'categories.management.list', sources: 'sources.management.list', authors: 'authors.management.list', channels: 'channels.management.list', topics: 'topics.management.list',
}
const BODY_FIELDS = {
  categories: ['slug', 'title', 'description', 'priority', 'enabled'],
  sources: ['slug', 'title', 'sourceType', 'trustTier', 'status', 'locale', 'region', 'homepageUrl'],
  authors: ['slug', 'displayName', 'bio', 'status', 'sourceId', 'userId'],
  channels: ['slug', 'title', 'description', 'type', 'status', 'priority'],
  topics: ['slug', 'title', 'description', 'status', 'priority'],
}
const REQUIRED_CREATE = { categories: 'title', sources: 'title', authors: 'displayName', channels: 'title', topics: 'title' }
const CHANNEL_TYPES = ['editorial', 'algorithmic', 'topic', 'following', 'hot']
const ACTIVE_STATUSES = ['active', 'inactive', 'archived']

function normalizeBody(resource, value, { create }) {
  if (!object(value)) throw new InputError('news.body_required', 'body must be an object.', { field: 'body' })
  rejectUnknownFields(value, BODY_FIELDS[resource], 'body')
  const body = { ...value }
  for (const key of Object.keys(body)) {
    const field = body[key]
    if (['priority'].includes(key)) {
      if (!Number.isInteger(field)) throw new InputError('news.invalid_field', `body.${key} must be an integer.`, { field: `body.${key}` })
    } else if (key === 'enabled') {
      if (typeof field !== 'boolean') throw new InputError('news.invalid_field', 'body.enabled must be a boolean.', { field: 'body.enabled' })
    } else if (['type', 'status', 'sourceType', 'trustTier'].includes(key)) {
      if (typeof field !== 'string') throw new InputError('news.invalid_field', `body.${key} must be a string.`, { field: `body.${key}` })
    } else if (key === 'homepageUrl') {
      let parsed
      try { parsed = new URL(field) } catch { throw new InputError('news.invalid_url', 'body.homepageUrl must be an http or https URL.', { field: 'body.homepageUrl' }) }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new InputError('news.invalid_url', 'body.homepageUrl must be an http or https URL.', { field: 'body.homepageUrl' })
    } else if (typeof field !== 'string') {
      throw new InputError('news.invalid_field', `body.${key} must be a string.`, { field: `body.${key}` })
    }
  }
  if (resource === 'channels' && body.type !== undefined && !CHANNEL_TYPES.includes(body.type)) {
    throw new InputError('news.invalid_field', `body.type must be one of: ${CHANNEL_TYPES.join(', ')}`, { field: 'body.type' })
  }
  if ((resource === 'channels' || resource === 'topics') && body.status !== undefined && !ACTIVE_STATUSES.includes(body.status)) {
    throw new InputError('news.invalid_field', `body.status must be one of: ${ACTIVE_STATUSES.join(', ')}`, { field: 'body.status' })
  }
  if (create) {
    const required = REQUIRED_CREATE[resource]
    if (body[required] === undefined || String(body[required]).trim() === '') {
      throw new InputError('news.required_field', `body.${required} is required to create a ${resource} entry.`, { field: `body.${required}` })
    }
  } else if (Object.keys(body).length === 0) {
    throw new InputError('news.body_empty', 'body must contain at least one supported field.', { field: 'body' })
  }
  return body
}

function buildRequest(resource, action, input) {
  const pathId = PATH_IDS[resource]
  const id = () => requiredText(input, 'id', 'news.id_required')
  if (action === 'list') {
    const operationId = LIST_OPERATIONS[resource]
    return { operationId, input: resource === 'categories' ? {} : { query: pageOptions(input) } }
  }
  if (action === 'create') {
    return { operationId: CREATE_OPERATIONS[resource], input: { body: normalizeBody(resource, requireBodyObject(input, 'body'), { create: true }) } }
  }
  if (action === 'update') {
    return { operationId: UPDATE_OPERATIONS[resource], input: { path: { [pathId]: id() }, body: normalizeBody(resource, requireBodyObject(input, 'body'), { create: false }) } }
  }
  if (action === 'delete') return { operationId: DELETE_OPERATIONS[resource], input: { path: { [pathId]: id() } } }
  throw new InputError('news.invalid_action', `action must be one of: ${[...ACTIONS].join(', ')}`, { field: 'action' })
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages newsroom taxonomy: categories, sources, authors, channels, and topics (list/create/update/delete). Reads one JSON object on stdin. Delete requires confirm: true.\n')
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
    const resource = optionalEnum(input, 'resource', [...RESOURCES]) ?? 'categories'
    const action = optionalEnum(input, 'action', [...ACTIONS]) ?? 'list'
    const request = buildRequest(resource, action, input)
    if (action === 'delete') requireConfirm(input, request.operationId)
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
    emitResponse(localError('failed', 'news.editorial_taxonomy_failed', 'The news editorial taxonomy script could not complete.'))
  }
}

main().catch(() => {})
