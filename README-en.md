# dsh-ingest

[简体中文](README.md) · [English](README-en.md)

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

English | [简体中文](README-zh.md)

**Unified document ingestion and OCR provider seam for DeepSeek Harness — probes PDFs/images, delegates local text-layer and OCR CLIs, caches results on disk, and enforces Fail-Closed egress approval before any cloud OCR/VLM call.**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

## Overview

`dsh-ingest` (service `perrylinkDocIngest`) provides a unified document-probing and OCR routing layer for DeepSeek Harness. It inspects PDFs and images for page counts, encryption, and scanned pages, prioritizes zero-egress local text-layer parsers or locally installed OCR CLIs (RapidOCR, Tesseract, MinerU), caches full outputs under `$DSH_HOME/dsh-ingest/cache/<sha256>/`, and returns a bounded `<=8 KB` summary and index path to the model.

## Quick Start

Install the plugin and add its profile patch (`cordis.patch.yml`):

```bash
dsh plugin --profile <name> add dsh-ingest
```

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

Run `doc_list_providers` to check local OCR backends, `doc_probe` to inspect a file, `doc_ingest` to parse a page range into the local cache, and `doc_extract_images` to export an embedded image manifest — for example, ask in chat: *"Run `doc_list_providers` and `doc_probe` on `./sample.pdf` to check whether it has a text layer."*

> **Scanned-PDF note**: Text-layer PDFs parse locally with zero extra setup; scanned PDFs require a locally installed OCR CLI (RapidOCR, Tesseract, or MinerU) unless you explicitly set `allowCloudEgress: true` and approve egress.

## Core Capabilities

- **Document probing (`doc_probe`)**: Reports PDF/image page count, encryption state, scanned-page detection, and the recommended provider before ingestion.
- **Local-first ingestion & caching (`doc_ingest`)**: Parses text-layer tables locally or bridges local OCR CLIs (RapidOCR / Tesseract / MinerU), caching full extracted text under `$DSH_HOME/dsh-ingest/cache/<sha256>/` while capping model-facing summaries at `<=8 KB`.
- **Fail-Closed cloud egress gate**: Defaults to `allowCloudEgress: false`; invoking any non-local OCR/VLM provider triggers Fail-Closed `ctx.approval` displaying file name, page count, destination domain, and whether `dsh-mask` pre-redaction was applied.
- **Path-traversal & Windows-safe guards**: Normalizes every input path with `fs.realpath` and verifies containment within `inputRoots` with Windows drive-letter case handling.

## How It Works

`doc_probe` inspects file headers and page layers to classify documents as text-layer or scanned without sending data off-machine. `doc_ingest` routes the requested page range to the selected local parser or CLI (or requests explicit `ctx.approval` if a cloud provider is opted into), writes complete structured outputs to `$DSH_HOME/dsh-ingest/cache/<sha256>/`, and returns a compact index plus `<= maxSummaryBytes` summary.

## Commands, Tools & UI

| Tool | Purpose | Key Output |
|---|---|---|
| `doc_probe` | Inspect PDF/image page count, encryption, scan state, and provider fit | Structured probe report + recommended provider |
| `doc_ingest` | Parse a page range and cache full output locally | Cache index path + bounded `<=8 KB` summary |
| `doc_list_providers` | List local and cloud OCR/VLM providers | Provider availability + egress domains |
| `doc_extract_images` | Export embedded document illustrations to local cache | Image manifest + local cache paths |

## Configuration

Configurable options include `enabled` (`true`), `allowCloudEgress` (`false`), `maxPages` (`500`), and `maxSummaryBytes` (`8192`). See [docs/configuration.md](docs/configuration.md) for the complete schema.

## Security Boundaries, Permissions & Known Limitations

- **Zero bundled heavy runtimes**: Ships zero runtime dependencies and no `postinstall` scripts; does not bundle ONNX or Python runtimes.
- **Fail-Closed cloud egress**: `allowCloudEgress` defaults to `false`; cloud calls require explicit `ctx.approval` showing file name, page count, target domain, and `dsh-mask` status.
- **Realpath confinement**: All file paths are canonicalized via `fs.realpath` against configured `inputRoots`.
- **Page & summary ceilings**: Single ingestion jobs are bounded by `maxPages` (`500`) and model-facing summaries by `maxSummaryBytes` (`8192`).

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Peer dependencies**: `@deepseek-ai/cordis ^4.2.1`, `@deepseek-ai/dsh-tools >=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`
- **Runtime dependencies**: None (zero dependencies)

## Extensions & Advanced Usage

- **Pair with `dsh-mask`**: Pre-redact sensitive PII before approving any optional cloud VLM/OCR provider call.
- **Service seam (`perrylinkDocIngest`)**: Downstream domain plugins can consume `perrylinkDocIngest` directly instead of bundling separate PDF parsers.

## FAQ

**Does `dsh-ingest` install Python or ONNX models during `npm install`?**
No. It has zero runtime dependencies and zero `postinstall` scripts, bridging local OCR CLIs (RapidOCR, Tesseract, MinerU) you already have installed.

**Will my PDFs ever be uploaded to a cloud OCR service silently?**
No. `allowCloudEgress` defaults to `false`, and even when enabled, every non-local call requires Fail-Closed `ctx.approval` showing the target domain and page count.

**Where is the full extracted text stored?**
Full outputs are cached locally under `$DSH_HOME/dsh-ingest/cache/<sha256>/`, while the model receives only a bounded `<=8 KB` summary and index path.

## Ecosystem & Interoperability

`dsh-ingest` (`perrylink-doc-ingest`) is a Wave 1 platform foundation alongside `dsh-keyseam` and `dsh-browserbox`, providing the shared `perrylinkDocIngest` service across the PerryLink family. Browse the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run check
```

Licensed under the [Apache-2.0](LICENSE) license.

<!-- automd:footer -->
<!-- /automd:footer -->
