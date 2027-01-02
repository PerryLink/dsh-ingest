# 文档摄取与 OCR 统一层（dsh-ingest）

`dsh-ingest` 是 Digital Staff Hub（DSH）生态的**统一文档探测、本地 OCR 桥接与受控云端出境底座**（Cordis ID `perrylink-doc-ingest`，服务名 `perrylinkDocIngest`）。它在文档进入大模型之前先完成格式与扫描件探测、优先调用本地解析器或本机 OCR 引擎，并将全文落盘缓存，避免扫描件撑爆上下文或静默外传敏感文档。

## 核心能力

- **本地优先零外联**：默认 `allowCloudEgress: false`，自动识别文本型 PDF 与扫描件，优先委派本地解析器及 RapidOCR / Tesseract / MinerU 等本机 OCR CLI。
- **云端 OCR/VLM 出境强审批**：即使显式开启 `allowCloudEgress: true`，每次云端出境仍强制走 Fail-Closed `ctx.approval`，完整展示文件名、页数、目标域名与 `dsh-mask` 预脱敏状态。
- **8 KB 摘要 + 全文内容寻址缓存**：完整抽取文本缓存于 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，仅向模型返回不超过 `maxSummaryBytes`（默认 `8192` 字节）的摘要与索引路径，单任务上限 `maxPages`（默认 `500` 页）。
- **路径安全与图像清单提取**：内置 `realpath` 路径防越界检查，并通过 `doc_extract_images` 导出文档内嵌图片清单。

## 适用场景

- 财务票据、合同扫描件、科研 PDF 与图片资料在入库或分析前的本地 OCR 预处理。
- 需要严格区分本地解析与云端视觉模型出境边界的合规工作区。

## 快速安装

```bash
dsh plugin --profile <name> add dsh-ingest
```

安装后即可使用 `doc_probe`、`doc_ingest`、`doc_list_providers` 与 `doc_extract_images` 完成文档探测与受控摄取。
