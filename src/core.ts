import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  DEFAULT_DOC_INGEST_CONFIG,
  DocIngestError,
  type ApprovalGate,
  type DocIngestConfig,
  type DocProbeResult,
  type DocumentIngestProvider,
  type IngestPageArtifact,
  type IngestRequest,
  type IngestResult,
} from './contracts.js'
import { assertSafeInputPath, clampSummaryToBudget, enforceCloudEgressGate } from './guards.js'

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff', '.bmp'])

function sha256Buffer(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex')
}

export class LocalTextLayerProvider implements DocumentIngestProvider {
  readonly id = 'local-text-layer'
  readonly isLocal = true
  readonly egressDomains: readonly string[] = []
  readonly #cacheBaseDir: string

  constructor(cacheBaseDir: string) {
    this.#cacheBaseDir = cacheBaseDir
  }

  async isAvailable(): Promise<{ ok: boolean; reason?: string }> {
    return { ok: true, reason: 'Built-in pure-JS local text-layer parser (zero egress)' }
  }

  async ingest(req: IngestRequest) {
    const raw = await readFile(req.filePath)
    const digest = sha256Buffer(raw)
    const outputDir = path.join(this.#cacheBaseDir, digest)
    await mkdir(outputDir, { recursive: true })

    const text = raw.toString('latin1')
    const isPdf = raw.subarray(0, 5).toString('ascii') === '%PDF-'
    const extracted = isPdf ? extractBasicPdfText(text) : raw.toString('utf8')
    const rawPages = extracted.split('\f').filter((p) => p.trim().length > 0)
    const allPages = rawPages.length > 0 ? rawPages : ['']

    const start = req.pageRange ? Math.max(1, req.pageRange[0]) : 1
    const end = req.pageRange ? Math.min(allPages.length, req.pageRange[1]) : allPages.length
    const pages: IngestPageArtifact[] = []
    for (let p = start; p <= end; p++) {
      const md = allPages[p - 1] ?? ''
      pages.push({
        page: p,
        markdown: md,
        tables: [],
        origin: 'text-layer',
        needsManualReview: md.trim().length < 20,
      })
    }
    return { sha256: digest, pages, outputDir }
  }
}

export class LocalOcrCliProvider implements DocumentIngestProvider {
  readonly id: string
  readonly isLocal = true
  readonly egressDomains: readonly string[] = []
  readonly #binaryName: string

  constructor(id: string, binaryName: string) {
    this.id = id
    this.#binaryName = binaryName
  }

  async isAvailable(): Promise<{ ok: boolean; reason?: string }> {
    const envOverride = process.env[`DSH_OCR_${this.id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_BIN`]
    return {
      ok: Boolean(envOverride),
      reason: envOverride
        ? `Local OCR CLI configured at ${envOverride}`
        : `External local CLI "${this.#binaryName}" not configured (zero bundled binaries per G4)`,
    }
  }

  async ingest(_req: IngestRequest): Promise<{ sha256: string; pages: IngestPageArtifact[]; outputDir: string }> {
    throw new DocIngestError(
      'E_DOC_PROVIDER_UNAVAILABLE',
      `Local OCR CLI "${this.#binaryName}" must be installed on host before invocation.`,
    )
  }
}

function extractBasicPdfText(latin1Content: string): string {
  const chunks: string[] = []
  const regex = /\(([^()]*)\)\s*Tj/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(latin1Content)) !== null) {
    chunks.push(match[1].replace(/\\([()\\])/g, '$1'))
  }
  return chunks.join(' ')
}

export class DocIngestRegistry {
  readonly #providers = new Map<string, DocumentIngestProvider>()
  readonly #config: DocIngestConfig
  readonly #cacheBaseDir: string

  constructor(config: Partial<DocIngestConfig> = {}) {
    this.#config = { ...DEFAULT_DOC_INGEST_CONFIG, ...config }
    const dshHome = process.env.DSH_HOME?.trim() || process.cwd()
    this.#cacheBaseDir = this.#config.cacheDir ?? path.join(dshHome, 'dsh-ingest', 'cache')
    this.registerProvider(new LocalTextLayerProvider(this.#cacheBaseDir))
    this.registerProvider(new LocalOcrCliProvider('local-rapidocr', 'rapidocr'))
    this.registerProvider(new LocalOcrCliProvider('local-tesseract', 'tesseract'))
  }

  registerProvider(provider: DocumentIngestProvider): void {
    this.#providers.set(provider.id, provider)
  }

  async listProviders() {
    const out: Array<{ id: string; isLocal: boolean; egressDomains: readonly string[]; available: boolean; reason?: string }> = []
    for (const provider of this.#providers.values()) {
      const status = await provider.isAvailable()
      out.push({
        id: provider.id,
        isLocal: provider.isLocal,
        egressDomains: provider.egressDomains,
        available: status.ok,
        reason: status.reason,
      })
    }
    return out
  }

  async probe(filePath: string): Promise<DocProbeResult> {
    const safePath = await assertSafeInputPath(filePath, this.#config.inputRoots)
    const buf = await readFile(safePath)
    const digest = sha256Buffer(buf)
    const ext = path.extname(safePath).toLowerCase()

    if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
      const latin1 = buf.toString('latin1')
      const encrypted = /\/Encrypt\b/.test(latin1)
      const pageMatches = latin1.match(/\/Type\s*\/Page\b/g)
      const pages = Math.max(1, pageMatches?.length ?? 1)
      const extractedText = extractBasicPdfText(latin1)
      const isScanned = extractedText.trim().length < 20
      return {
        filePath: safePath,
        sha256: digest,
        format: 'pdf',
        pages,
        encrypted,
        isScanned,
        recommendedProvider: isScanned ? 'local-rapidocr' : 'local-text-layer',
      }
    }

    if (IMAGE_EXTS.has(ext)) {
      return {
        filePath: safePath,
        sha256: digest,
        format: 'image',
        pages: 1,
        encrypted: false,
        isScanned: true,
        recommendedProvider: 'local-rapidocr',
      }
    }

    return {
      filePath: safePath,
      sha256: digest,
      format: ext === '.txt' || ext === '.md' ? 'text' : 'unknown',
      pages: 1,
      encrypted: false,
      isScanned: false,
      recommendedProvider: 'local-text-layer',
    }
  }

  async ingest(req: IngestRequest, approval?: ApprovalGate): Promise<IngestResult> {
    const safePath = await assertSafeInputPath(req.filePath, this.#config.inputRoots)
    const probeInfo = await this.probe(safePath)
    if (probeInfo.pages > this.#config.maxPages) {
      throw new DocIngestError('E_DOC_PAGE_LIMIT', `Page count ${probeInfo.pages} exceeds maxPages (${this.#config.maxPages})`)
    }

    const providerId = req.preferredProvider ?? probeInfo.recommendedProvider
    const provider = this.#providers.get(providerId)
    if (!provider) {
      throw new DocIngestError('E_DOC_PROVIDER_NOT_FOUND', `Unknown provider: ${providerId}`)
    }

    const allowCloud = req.allowCloudEgress ?? this.#config.allowCloudEgress
    await enforceCloudEgressGate({
      provider,
      allowCloudEgress: allowCloud,
      fileName: path.basename(safePath),
      pages: probeInfo.pages,
      preMasked: Boolean(req.preMasked),
      approval,
    })

    const result = await provider.ingest({ ...req, filePath: safePath })
    await mkdir(result.outputDir, { recursive: true })
    const indexPath = path.join(result.outputDir, 'index.json')
    const indexPayload = {
      sha256: result.sha256,
      providerId: provider.id,
      pages: result.pages.map((p) => ({
        page: p.page,
        chars: p.markdown.length,
        tables: p.tables.length,
        origin: p.origin,
        needsManualReview: p.needsManualReview,
      })),
    }
    await writeFile(indexPath, JSON.stringify(indexPayload, null, 2), { encoding: 'utf8', mode: 0o600 })
    for (const page of result.pages) {
      await writeFile(path.join(result.outputDir, `page-${page.page}.md`), page.markdown, { encoding: 'utf8', mode: 0o600 })
    }

    const rawSummary = [
      `Document sha256=${result.sha256.slice(0, 12)} provider=${provider.id} pages=${result.pages.length}`,
      `Cache index: ${indexPath}`,
      ...result.pages.map((p) => `[Page ${p.page}] ${p.markdown.slice(0, 240)}`),
    ].join('\n')

    return {
      sha256: result.sha256,
      providerId: provider.id,
      pages: result.pages,
      outputDir: result.outputDir,
      indexPath,
      summary: clampSummaryToBudget(rawSummary, this.#config.maxSummaryBytes),
    }
  }

  async extractImages(filePath: string, pages?: number[]) {
    const safePath = await assertSafeInputPath(filePath, this.#config.inputRoots)
    const buf = await readFile(safePath)
    const digest = sha256Buffer(buf)
    const outDir = path.join(this.#cacheBaseDir, digest, 'images')
    await mkdir(outDir, { recursive: true, mode: 0o700 })
    const manifestPath = path.join(outDir, 'manifest.json')
    const manifest = { source: path.basename(safePath), sha256: digest, requestedPages: pages ?? 'all', images: [] as string[] }
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2), { encoding: 'utf8', mode: 0o600 })
    return { sha256: digest, outputDir: outDir, manifestPath, extractedCount: 0 }
  }
}
