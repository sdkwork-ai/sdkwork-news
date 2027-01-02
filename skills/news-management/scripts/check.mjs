#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  DEFAULT_NEWS_SPACE_NAME,
  InputError,
  NEWS_BACKEND_SDK,
  NEWS_SDK,
  NEWS_SKILL_USER,
  optionalBoolean,
  optionalText,
  readInputObject,
  success,
  withUserGuidance,
} from './lib/domain.mjs'
import { invokeCapability } from './lib/capability-bridge.mjs'
import { listNewsSpaces, selectNewsSpace } from './lib/knowledge.mjs'

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Preflights the content-operator skill user for SDKWork News, optional editorial backend access, and optional knowledge-base access. Reads one JSON object on stdin.\n')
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
    const input = readInputObject(raw, ['includeEditorial', 'includeKnowledgeBase', 'spaceName'])
    const includeEditorial = optionalBoolean(input, 'includeEditorial') ?? false
    const includeKnowledgeBase = optionalBoolean(input, 'includeKnowledgeBase') ?? false
    const spaceName = optionalText(input, 'spaceName') ?? DEFAULT_NEWS_SPACE_NAME
    const news = await invokeCapability({
      sdk: NEWS_SDK,
      operationId: 'overview.retrieve',
      input: {},
    })
    if (news.status !== 'ok') {
      emitResponse(withUserGuidance(news))
      return
    }
    const result = {
      skillUser: NEWS_SKILL_USER,
      news: { ready: true },
    }
    if (includeEditorial) {
      const editorial = await invokeCapability({
        sdk: NEWS_BACKEND_SDK,
        surface: 'backend',
        operationId: 'items.management.list',
        input: { query: {} },
      })
      if (editorial.status !== 'ok') {
        emitResponse(withUserGuidance(editorial))
        return
      }
      result.editorial = { ready: true }
    }
    if (includeKnowledgeBase) {
      const listed = await listNewsSpaces()
      if (listed.response !== undefined) {
        emitResponse(listed.response)
        return
      }
      result.knowledgeBase = {
        ready: true,
        spacesFound: listed.items.length,
        newsSpace: selectNewsSpace(listed.items, spaceName) ?? null,
      }
    }
    emitResponse(success(result))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.preflight_failed', 'The news preflight script could not complete.'))
  }
}

main().catch(() => {})
