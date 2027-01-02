# Document Ingest (dsh-ingest)

`dsh-ingest` is a **unified PDF/image document probing, local OCR bridging, and egress-governed ingestion seam** for Digital Staff Hub (DSH), registered under Cordis ID `perrylink-doc-ingest` and Cordis service `perrylinkDocIngest`. It probes documents before they reach the LLM, routes local parsers and local OCR CLIs first, caches full text by SHA-256, and blocks unapproved cloud egress.

## Key Capabilities

- **Local-First, Zero Silent Egress**: Defaults to `allowCloudEgress: false`, detecting text-layer PDFs vs. scanned documents and routing through local parsers or local OCR CLIs (RapidOCR, Tesseract, MinerU).
- **Fail-Closed Cloud OCR/VLM Approval**: Even when `allowCloudEgress: true` is configured, every cloud call requires Fail-Closed `ctx.approval` showing file name, page count, target domain, and `dsh-mask` pre-redaction status.
- **Bounded 8 KB Summary & Content-Addressed Cache**: Caches full extracted text under `$DSH_HOME/dsh-ingest/cache/<sha256>/` while returning at most `maxSummaryBytes` (`8192` bytes) to the model, capped at `maxPages` (`500` pages) per job.
- **Path Safety & Image Manifest**: Enforces `realpath` boundary guards and exports embedded image manifests via `doc_extract_images`.

## Ideal For

- Local OCR preprocessing for scanned contracts, invoices, research PDFs, and document archives.
- Compliance-sensitive workspaces enforcing explicit approval before any document leaves the local machine.

## Quick Install

```bash
dsh plugin --profile <name> add dsh-ingest
```

Start with `doc_probe`, `doc_list_providers`, `doc_ingest`, and `doc_extract_images` in local-first mode.
