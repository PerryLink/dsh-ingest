<div align="center">

# dsh-ingest

**Unified PDF/OCR document ingestion seam for DSH: local-first OCR routing, Fail-Closed cloud egress approval, and 8 KB cached summaries**

> Built for Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Service `perrylinkDocIngest`

[简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Highlights

- **Local-First, Zero Silent Egress**: Defaults to `allowCloudEgress: false`, distinguishing text-layer PDFs from scans and routing to local parsers or local OCR CLIs (RapidOCR, Tesseract, MinerU).
- **Fail-Closed Cloud OCR/VLM Approval**: Even when `allowCloudEgress: true`, every cloud call requires Fail-Closed `ctx.approval` displaying file name, page count, target domain, and `dsh-mask` pre-redaction status.
- **8 KB Bounded Summary & SHA-256 Cache**: Stores full extracted text under `$DSH_HOME/dsh-ingest/cache/<sha256>/` while returning at most `maxSummaryBytes` (`8192` bytes) and an index path to the model.
- **Path Safety & Image Manifest**: Enforces `realpath` boundary guards and exports embedded image manifests via `doc_extract_images`.

## Quick Start

Install the plugin into your DSH profile:

```bash
dsh plugin --profile <name> add dsh-ingest
```

Probe files with `doc_probe`, inspect engines with `doc_list_providers`, and run bounded extraction via `doc_ingest`.

## Built-in Tools

| Tool | Purpose |
| --- | --- |
| `doc_probe` | Inspect PDF/image page count, encryption status, scan detection, and recommended provider. |
| `doc_ingest` | Parse a page range via local parser or local OCR CLI, cache full output, and return a `<= maxSummaryBytes` summary and index path. |
| `doc_list_providers` | List available local and cloud OCR/VLM providers along with egress domains. |
| `doc_extract_images` | Export an embedded image manifest into the local cache directory. |

## Configuration

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Enable or disable the `dsh-ingest` plugin. |
| `allowCloudEgress` | `boolean` | `false` | Allows invoking cloud VLM/OCR providers (still requires per-call Fail-Closed `ctx.approval`). |
| `maxPages` | `number` | `500` | Maximum number of pages processed in a single ingestion job. |
| `maxSummaryBytes` | `number` | `8192` | Maximum byte budget for model-facing summaries; full text is cached under `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

See [docs/configuration.md](docs/configuration.md) for full details.

## Ecosystem & Security Boundary

- **Cordis Service Provision**: Exposes `perrylinkDocIngest` for downstream document/table plugins and surfaces `dsh-mask` pre-redaction status before any cloud call.
- **Zero Silent Egress**: Offline by default; any missing or denied cloud approval immediately aborts transmission Fail-Closed.

## Development & License

```bash
pnpm run check
```

Runs typecheck, build, unit tests, `G1–G8` gates, and 11-language README sync checks. See [docs/MARKET-en.md](docs/MARKET-en.md) and [LICENSE](LICENSE).
