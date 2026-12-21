# dsh-ingest（文档摄取与 OCR 统一 Provider 层）

> **npm 包名**：`dsh-ingest` · **Cordis Row ID**：`perrylink-doc-ingest` · **Wave 1 (P0 底座)**

## 能力边界
- **做什么**：统一探测 PDF/图片是否为扫描件、页数与加密状态，优先本地零外联解析文本层或桥接本机已安装的 OCR CLI（RapidOCR / Tesseract / MinerU），并将结果缓存落盘，仅返回 `<=8 KB` 摘要与索引路径。
- **不做什么**：绝不捆绑百兆级 ONNX/Python 运行时或 `postinstall` 脚本（G4）；未经用户显式审批绝不向任何云端 VLM/OCR 发送文档。

## 安全模型（G1–G8）
- **Fail-Closed 云端出境门禁（G5）**：`allowCloudEgress` 默认为 `false`；调用任何非本地 Provider 前强制触发 `ctx.approval`，展示文件名、页数、目标域名及是否已由 `dsh-mask` 预脱敏。
- **路径穿越防护（G7）**：所有输入路径均经 `fs.realpath` 规范化并校验位于 `inputRoots` 内，兼容 Windows 盘符大小写。
- **上下文预算（G8）**：结果落盘 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，模型侧摘要严格裁剪 `<=8 KB`。

## 工具清单（4 个）
| 工具名 | 作用 |
| :--- | :--- |
| `doc_probe` | 探测 PDF/图片页数、加密状态、是否扫描件及推荐 Provider |
| `doc_ingest` | 按页范围解析文档并缓存落盘，返回 `<=8 KB` 摘要与索引路径 |
| `doc_list_providers` | 列出本地与云端 Provider 可用性与数据出境域名 |
| `doc_extract_images` | 导出文档插图清单至本地缓存目录 |

## 快速开始
```yaml
- insert:
    - id: perrylink-doc-ingest
      name: 'dsh-ingest'
      config:
        enabled: true
        allowCloudEgress: false
        maxPages: 500
```
运行校验：`pnpm run check`
