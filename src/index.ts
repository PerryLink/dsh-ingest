import { defineTool as baseDefineTool, type InferArgs, type ParameterSchemaSpec, type ToolDefinition, type ValueSchemaSpec } from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_DOC_INGEST_CONFIG,
  type ApprovalGate,
  type DocIngestConfig,
} from './contracts.js'
import { DocIngestRegistry } from './core.js'
import { clampSummaryToBudget } from './guards.js'
import { toStructuredSetupHint } from './internal/setup-hint.js'

export * from './contracts.js'
export * from './core.js'
export * from './guards.js'

type TextBlock = { type: 'text'; text: string }

function defineTool<S extends ParameterSchemaSpec, R>(options: {
  name: string
  description: string
  parameters: S
  output: { schema: ValueSchemaSpec; render: (args: InferArgs<S>, value: any) => TextBlock[] }
  isConcurrencySafe?: (args: InferArgs<S>) => boolean
  execute: (args: InferArgs<S>, exec?: any) => Promise<R>
}): ToolDefinition {
  return baseDefineTool(options as never)
}

export const name = 'dsh-ingest'
export const inject = ['tools'] as const

export interface DocIngestContext extends Context {
  approval?: ApprovalGate
}

const text = (value: string) => [{ type: 'text' as const, text: clampSummaryToBudget(value) }]

const SETUP_HINT_SCHEMA: ValueSchemaSpec = {
  type: 'object',
  additionalProperties: false,
  properties: {
    code: { type: 'string' },
    summary: { type: 'string' },
    nextAction: { type: 'string' },
    yamlSnippet: { type: 'string' },
    docUrl: { type: 'string' },
  },
}

export function createTools(registry: DocIngestRegistry, approval?: ApprovalGate) {
  const docProbe = defineTool({
    name: 'doc_probe',
    description: 'Probe a PDF or image locally to detect page count, encryption, scanned status, and recommended OCR/text provider.',
    parameters: {
      filePath: { type: 'string', required: true },
    },
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          filePath: { type: 'string' },
          sha256: { type: 'string' },
          format: { type: 'string' },
          pages: { type: 'number' },
          encrypted: { type: 'boolean' },
          isScanned: { type: 'boolean' },
          recommendedProvider: { type: 'string' },
        },
      },
      render: (_args, value: { format: string; pages: number; isScanned: boolean; recommendedProvider: string }) =>
        text(`format=${value.format}, pages=${value.pages}, scanned=${value.isScanned}, provider=${value.recommendedProvider}`),
    },
    async execute(args) {
      return registry.probe(args.filePath)
    },
  })

  const docIngest = defineTool({
    name: 'doc_ingest',
    description: 'Ingest a document by page range into cached Markdown + table JSON. Defaults to local-only; cloud VLM/OCR requires explicit approval. Returns <=8 KB summary.',
    parameters: {
      filePath: { type: 'string', required: true },
      pageRange: { type: 'array', items: { type: 'number' } },
      preferredProvider: { type: 'string' },
      allowCloudEgress: { type: 'boolean' },
      preMasked: { type: 'boolean' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          sha256: { type: 'string' },
          providerId: { type: 'string' },
          pageCount: { type: 'number' },
          outputDir: { type: 'string' },
          indexPath: { type: 'string' },
          summary: { type: 'string' },
        },
      },
      render: (_args, value: { summary: string }) => text(value.summary),
    },
    async execute(args) {
      const range = Array.isArray(args.pageRange) && args.pageRange.length === 2
        ? [args.pageRange[0], args.pageRange[1]] as [number, number]
        : undefined
      const res = await registry.ingest(
        {
          filePath: args.filePath,
          pageRange: range,
          preferredProvider: args.preferredProvider,
          allowCloudEgress: args.allowCloudEgress,
          preMasked: args.preMasked,
        },
        approval,
      )
      return {
        sha256: res.sha256,
        providerId: res.providerId,
        pageCount: res.pages.length,
        outputDir: res.outputDir,
        indexPath: res.indexPath,
        summary: res.summary,
      }
    },
  })

  const docListProviders = defineTool({
    name: 'doc_list_providers',
    description: 'List registered local and cloud document ingestion providers along with availability and egress domains.',
    parameters: {},
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          providers: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                id: { type: 'string' },
                isLocal: { type: 'boolean' },
                egressDomains: { type: 'array', items: { type: 'string' } },
                available: { type: 'boolean' },
                reason: { type: 'string' },
              },
            },
          },
          setupHint: SETUP_HINT_SCHEMA,
        },
      },
      render: (_args, value: { providers: Array<{ id: string; isLocal: boolean; available: boolean }>; setupHint?: { summary: string; nextAction: string } }) => {
        const base = value.providers.map((p) => `${p.id} (${p.isLocal ? 'local' : 'cloud'}, ${p.available ? 'ready' : 'unavailable'})`).join('; ')
        if (value.setupHint) {
          return text(`${base ? `${base} | ` : ''}${value.setupHint.summary} | ${value.setupHint.nextAction}`)
        }
        return text(base)
      },
    },
    async execute() {
      const providers = await registry.listProviders()
      if (!providers.some((p) => p.available)) {
        return {
          providers,
          setupHint: toStructuredSetupHint({
            code: 'E_INGEST_NO_PROVIDER_READY',
            summary: '当前没有可用的本地或云端文档解析引擎',
            nextAction: '纯文本 PDF 可直接使用内置本地解析；若需扫描件 OCR，请启用本地 OCR 或在显式授权后配置云端 VLM 提供商',
          }),
        }
      }
      return { providers }
    },
  })

  const docExtractImages = defineTool({
    name: 'doc_extract_images',
    description: 'Slice and export document page figures into local cache directory with manifest metadata.',
    parameters: {
      filePath: { type: 'string', required: true },
      pages: { type: 'array', items: { type: 'number' } },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          sha256: { type: 'string' },
          outputDir: { type: 'string' },
          manifestPath: { type: 'string' },
          extractedCount: { type: 'number' },
        },
      },
      render: (_args, value: { outputDir: string; extractedCount: number }) =>
        text(`Extracted ${value.extractedCount} image(s) -> ${value.outputDir}`),
    },
    async execute(args) {
      return registry.extractImages(args.filePath, args.pages)
    },
  })

  return [docProbe, docIngest, docListProviders, docExtractImages]
}

export async function apply(
  ctx: DocIngestContext,
  rawConfig: Partial<DocIngestConfig> = {},
): Promise<void> {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted) return
  const config: DocIngestConfig = { ...DEFAULT_DOC_INGEST_CONFIG, ...rawConfig }
  const registry = new DocIngestRegistry(config)
  if (!config.enabled) return

  ctx.provide?.('perrylinkDocIngest', registry)
  const registerAll = (): (() => void) => {
    const disposers: Array<() => void> = []
    for (const tool of createTools(registry, ctx.get('approval'))) {
      const dispose = ctx.tools.register(tool)
      if (typeof dispose === 'function') disposers.push(dispose)
    }
    return () => {
      for (const dispose of disposers.reverse()) dispose()
    }
  }
  if (typeof ctx.effect === 'function') {
    ctx.effect(registerAll, 'dsh-ingest: tools')
  } else {
    registerAll()
  }
}
