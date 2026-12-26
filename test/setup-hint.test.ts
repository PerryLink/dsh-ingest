import test from 'node:test'
import assert from 'node:assert/strict'
import { createTools } from '../lib/index.js'

test('doc_list_providers returns structured setupHint when no provider is available', async () => {
  const stubRegistry = {
    listProviders: async () => [{ id: 'local-ocr', isLocal: true, available: false }],
  }
  const tools = createTools(stubRegistry as never)
  const listTool = tools.find((t) => t.name === 'doc_list_providers') as any
  assert.ok(listTool, 'doc_list_providers should be created')

  const result = await listTool.execute({})
  assert.equal(result.setupHint?.code, 'E_INGEST_NO_PROVIDER_READY')
  assert.match(result.setupHint?.nextAction ?? '', /OCR|PDF/)
})
