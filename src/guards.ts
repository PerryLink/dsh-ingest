import { realpath } from 'node:fs/promises'
import path from 'node:path'
import { DocIngestError, type ApprovalGate, type DocumentIngestProvider } from './contracts.js'

export const MAX_SUMMARY_BYTES = 8 * 1024

export async function assertSafeInputPath(filePath: string, inputRoots: readonly string[]): Promise<string> {
  const resolved = await realpath(path.resolve(filePath)).catch(() => {
    throw new DocIngestError('E_DOC_FILE_NOT_FOUND', `File not found or unreadable: ${filePath}`)
  })
  if (inputRoots.length === 0) return resolved

  const canonicalRoots = await Promise.all(
    inputRoots.map((root) => realpath(path.resolve(root)).catch(() => path.resolve(root))),
  )
  const normResolved = process.platform === 'win32' ? resolved.toLowerCase() : resolved
  const inside = canonicalRoots.some((root) => {
    const normRoot = process.platform === 'win32' ? root.toLowerCase() : root
    return normResolved === normRoot || normResolved.startsWith(`${normRoot}${path.sep}`)
  })
  if (!inside) {
    throw new DocIngestError('E_DOC_PATH_TRAVERSAL', `Path escapes allowed inputRoots: ${resolved}`)
  }
  return resolved
}

export async function enforceCloudEgressGate(params: {
  provider: DocumentIngestProvider
  allowCloudEgress: boolean
  fileName: string
  pages: number
  preMasked: boolean
  approval?: ApprovalGate
}): Promise<void> {
  if (params.provider.isLocal) return
  if (!params.allowCloudEgress) {
    throw new DocIngestError(
      'E_DOC_CLOUD_EGRESS_DENIED',
      `Provider "${params.provider.id}" requires cloud egress (${params.provider.egressDomains.join(', ')}), which is disabled by default.`,
    )
  }
  if (!params.approval) {
    throw new DocIngestError(
      'E_DOC_APPROVAL_REQUIRED',
      `Fail-closed: ctx.approval is required before sending "${params.fileName}" to external provider "${params.provider.id}".`,
    )
  }
  const decision = await params.approval.request({
    action: 'doc_ingest:cloud_egress',
    summary: `Send "${params.fileName}" (${params.pages} page(s)) to ${params.provider.egressDomains.join(', ')}`,
    details: {
      fileName: params.fileName,
      pages: params.pages,
      egressDomains: [...params.provider.egressDomains],
      preMasked: params.preMasked,
    },
  })
  if (!decision.approved) {
    throw new DocIngestError(
      'E_DOC_APPROVAL_REJECTED',
      decision.reason || 'Cloud OCR/VLM egress was rejected by user approval gate.',
    )
  }
}

export function clampSummaryToBudget(summary: string, maxBytes: number = MAX_SUMMARY_BYTES): string {
  if (Buffer.byteLength(summary, 'utf8') <= maxBytes) return summary
  const suffix = '\n...[truncated to <=8 KB budget; read cached files on disk]'
  const target = Math.max(128, maxBytes - Buffer.byteLength(suffix, 'utf8'))
  return Buffer.from(summary, 'utf8').subarray(0, target).toString('utf8') + suffix
}
