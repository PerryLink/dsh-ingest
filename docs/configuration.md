# Configuration — dsh-ingest (`perrylink-doc-ingest`)

This document describes the configuration schema and registered tools for `dsh-ingest` (Cordis Row ID: `perrylink-doc-ingest`).

## Profile Configuration (`cordis.patch.yml`)

```yaml
- insert:
    - id: perrylink-doc-ingest
      name: 'dsh-ingest'
      config:
        enabled: true
        allowCloudEgress: false
        maxPages: 500
        maxSummaryBytes: 8192
```

## Parameters

| Key | Type | Default | Description |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Enable or disable the document ingestion and OCR seam plugin. |
| `allowCloudEgress` | `boolean` | `false` | Controls whether non-local cloud VLM/OCR providers may be invoked. Even when enabled, every cloud egress call requires Fail-Closed `ctx.approval` showing file name, page count, target domain, and `dsh-mask` pre-redaction status. |
| `maxPages` | `number` | `500` | Maximum number of pages processed in a single ingestion job. |
| `maxSummaryBytes` | `number` | `8192` | Maximum byte budget for the model-facing summary; full extracted content is cached under `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

## Registered Tools

| Tool | Purpose |
|---|---|
| `doc_probe` | Inspect PDF/image page count, encryption status, scan detection, and recommended provider. |
| `doc_ingest` | Parse a page range via local text-layer parser or local OCR CLI (RapidOCR / Tesseract / MinerU), cache results, and return a `<= maxSummaryBytes` summary and index path. |
| `doc_list_providers` | List available local and cloud OCR/VLM providers along with egress domains. |
| `doc_extract_images` | Export an embedded image manifest from a document into the local cache directory. |
