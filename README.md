<div align="center">

# dsh-ingest

**DSH 文档摄取与 OCR 统一层：PDF/图片探测、本地 OCR 优先零外联、云端出境强审批与 8KB 摘要缓存**

> 适用于 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · 服务名 `perrylinkDocIngest`

**简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心亮点

- **本地优先零静默外联**：默认 `allowCloudEgress: false`，自动区分文本型 PDF 与扫描件，优先委派本地文本层解析器及 RapidOCR / Tesseract / MinerU 等本机 OCR CLI。
- **云端 OCR/VLM 出境强审批**：即便显式启用 `allowCloudEgress: true`，每次云端调用仍强制触发 Fail-Closed `ctx.approval`，展示文件名、页数、目标域名与 `dsh-mask` 预脱敏状态。
- **8 KB 摘要 + SHA-256 落盘缓存**：抽取全文写入 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，仅向模型返回不超过 `maxSummaryBytes`（默认 `8192` 字节）的摘要与索引路径，避免上下文爆炸。
- **路径边界与图片清单导出**：内置 `realpath` 路径防越界校验，支持通过 `doc_extract_images` 导出文档内嵌图片清单。

## 快速开始

在目标 DSH Profile 中安装插件：

```bash
dsh plugin --profile <name> add dsh-ingest
```

安装后即可通过 `doc_probe` 探测 PDF/图片特征，调用 `doc_list_providers` 查看可用本地与云端引擎，再以 `doc_ingest` 完成受控摄取。

## 内置工具

| 工具名 | 说明 |
| --- | --- |
| `doc_probe` | 探测 PDF/图片页数、加密状态、扫描件判定及推荐引擎。 |
| `doc_ingest` | 按页码范围调用本地解析器或本机 OCR CLI，缓存全文并返回 `<= maxSummaryBytes` 摘要与索引路径。 |
| `doc_list_providers` | 列出可用的本地与云端 OCR/VLM 引擎及其出境域名。 |
| `doc_extract_images` | 将文档内嵌图片清单导出至本地缓存目录。 |

## 配置说明

| 键 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | 是否启用 `dsh-ingest` 插件。 |
| `allowCloudEgress` | `boolean` | `false` | 是否允许调用非本地云端 VLM/OCR 引擎（开启后仍需逐次 Fail-Closed 审批）。 |
| `maxPages` | `number` | `500` | 单次摄取任务允许处理的最大页数上限。 |
| `maxSummaryBytes` | `number` | `8192` | 返回给模型的摘要最大字节数，全文缓存于 `$DSH_HOME/dsh-ingest/cache/<sha256>/`。 |

完整配置说明见 [docs/configuration.md](docs/configuration.md)。

## 生态协同与安全边界

- **Cordis 服务导出**：注册 `perrylinkDocIngest` 服务供下游文档与表格解析插件复用，并与 `dsh-mask` 协同展示预脱敏状态。
- **零静默数据出境**：默认完全离线，开启云端后若审批不可用或被拒则严格 Fail-Closed 阻断传输。

## 开发校验与许可证

```bash
pnpm run check
```

串联执行类型检查、构建、单元测试、`G1–G8` 门禁与 11 语 README 同步校验。市场页见 [docs/MARKET-zh.md](docs/MARKET-zh.md)，许可协议见 [LICENSE](LICENSE)。
