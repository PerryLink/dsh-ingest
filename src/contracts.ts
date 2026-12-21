export interface IngestRequest {
  filePath: string
  pageRange?: [number, number]
  preferredProvider?: string
  allowCloudEgress?: boolean
  preMasked?: boolean
}

export interface IngestPageArtifact {
  page: number
  markdown: string
  tables: Array<{ rows: string[][]; confidence?: number }>
  origin: 'text-layer' | 'local-ocr' | 'cloud-vlm'
  needsManualReview: boolean
}

export interface IngestResult {
  sha256: string
  providerId: string
  pages: IngestPageArtifact[]
  outputDir: string
  summary: string
  indexPath: string
}

export interface DocProbeResult {
  filePath: string
  sha256: string
  format: 'pdf' | 'image' | 'text' | 'unknown'
  pages: number
  encrypted: boolean
  isScanned: boolean
  recommendedProvider: string
}

export interface DocumentIngestProvider {
  readonly id: string
  readonly isLocal: boolean
  readonly egressDomains: readonly string[]
  isAvailable(): Promise<{ ok: boolean; reason?: string }>
  ingest(req: IngestRequest): Promise<{
    sha256: string
    pages: IngestPageArtifact[]
    outputDir: string
  }>
}

export interface ApprovalGate {
  request(params: {
    action: string
    summary: string
    details: Record<string, unknown>
  }): Promise<{ approved: boolean; reason?: string }>
}

export interface DocIngestConfig {
  enabled: boolean
  allowCloudEgress: boolean
  maxPages: number
  maxSummaryBytes: number
  inputRoots: string[]
  cacheDir?: string
}

export const DEFAULT_DOC_INGEST_CONFIG: DocIngestConfig = {
  enabled: true,
  allowCloudEgress: false,
  maxPages: 500,
  maxSummaryBytes: 8192,
  inputRoots: [],
}

export class DocIngestError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(`${code}: ${message}`)
    this.name = 'DocIngestError'
    this.code = code
  }
}
