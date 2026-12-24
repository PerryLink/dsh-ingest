import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { DocIngestRegistry } from '../lib/core.js'
import { apply } from '../lib/index.js'
import type { DocumentIngestProvider } from '../lib/contracts.js'

test('text-layer PDF probes accurately and routes to local-text-layer with <=8KB summary', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-ingest-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const pdfPath = path.join(dir, 'sample.pdf')
  const longText = 'Revenue 2026 Q4 Report '.repeat(600)
  await writeFile(pdfPath, `%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n(${longText}) Tj\n%%EOF`, 'latin1')

  const registry = new DocIngestRegistry({ inputRoots: [dir], cacheDir: path.join(dir, 'cache') })
  const probed = await registry.probe(pdfPath)
  assert.equal(probed.format, 'pdf')
  assert.equal(probed.isScanned, false)
  assert.equal(probed.recommendedProvider, 'local-text-layer')

  const ingested = await registry.ingest({ filePath: pdfPath })
  assert.equal(ingested.providerId, 'local-text-layer')
  assert.ok(Buffer.byteLength(ingested.summary, 'utf8') <= 8192)
})

test('cloud VLM/OCR provider is blocked without explicit allowCloudEgress + ctx.approval', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-doc-cloud-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const filePath = path.join(dir, 'scan.png')
  await writeFile(filePath, Buffer.from([0x89, 0x50, 0x4e, 0x47]))

  const registry = new DocIngestRegistry({ inputRoots: [dir], cacheDir: path.join(dir, 'cache') })
  const cloudProvider: DocumentIngestProvider = {
    id: 'cloud-vlm',
    isLocal: false,
    egressDomains: ['ocr.cloud.example'],
    async isAvailable() { return { ok: true } },
    async ingest() { return { sha256: 'abc', pages: [], outputDir: path.join(dir, 'cache', 'abc') } },
  }
  registry.registerProvider(cloudProvider)

  await assert.rejects(
    () => registry.ingest({ filePath, preferredProvider: 'cloud-vlm' }),
    /E_DOC_CLOUD_EGRESS_DENIED/,
  )

  await assert.rejects(
    () => registry.ingest({ filePath, preferredProvider: 'cloud-vlm', allowCloudEgress: true }),
    /E_DOC_APPROVAL_REQUIRED/,
  )
})

test('realpath blocks path traversal outside configured inputRoots (Windows-safe)', async (t) => {
  const allowedDir = await mkdtemp(path.join(os.tmpdir(), 'dsh-doc-allowed-'))
  const outsideDir = await mkdtemp(path.join(os.tmpdir(), 'dsh-doc-outside-'))
  t.after(async () => {
    await rm(allowedDir, { recursive: true, force: true })
    await rm(outsideDir, { recursive: true, force: true })
  })

  const secretFile = path.join(outsideDir, 'secret.txt')
  await writeFile(secretFile, 'confidential', 'utf8')

  const registry = new DocIngestRegistry({ inputRoots: [allowedDir] })
  await assert.rejects(() => registry.probe(secretFile), /E_DOC_PATH_TRAVERSAL/)
})

test('apply registers exactly 4 tools', async () => {
  const registered: Array<{ name: string }> = []
  await apply({ get: () => undefined, tools: { register: (t: { name: string }) => registered.push(t) } } as never)
  assert.deepEqual(
    registered.map((t) => t.name),
    ['doc_probe', 'doc_ingest', 'doc_list_providers', 'doc_extract_images'],
  )
})
