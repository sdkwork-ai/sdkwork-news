#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  InputError,
  optionalEnum,
  optionalText,
  pollOptions,
  readInputObject,
  requiredText,
} from './lib/domain.mjs'
import { finishIngestion } from './lib/knowledge.mjs'

const VISIBILITIES = ['private', 'space', 'organization', 'public']

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Resumes one still-running knowledge-base news ingestion by ingestId and confirms its document. Reads one JSON object on stdin; never creates another ingestion.\n')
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
    const input = readInputObject(raw, ['ingestId', 'spaceId', 'title', 'idempotencyKey', 'visibility', 'poll'])
    const ingestId = requiredText(input, 'ingestId', 'news.ingest_id_required')
    const spaceId = requiredText(input, 'spaceId', 'news.space_id_required')
    const title = requiredText(input, 'title', 'news.title_required')
    const idempotencyKey = optionalText(input, 'idempotencyKey')
    const visibility = optionalEnum(input, 'visibility', VISIBILITIES)
    const poll = pollOptions(input)
    const settled = await finishIngestion({ ingestId, spaceId, title, visibility, poll })
    if (settled.status === 'ok') {
      if (idempotencyKey !== undefined) settled.result.idempotencyKey = idempotencyKey
    } else if (idempotencyKey !== undefined) {
      settled.error = { ...settled.error, details: { ...(settled.error.details ?? {}), idempotencyKey } }
    }
    emitResponse(settled)
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.resume_failed', 'The news resume script could not complete.'))
  }
}

main().catch(() => {})
