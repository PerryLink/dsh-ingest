# dsh-ingest

[简体中文](README.md) · [English](README-en.md)

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)


**面向 DeepSeek Harness 的文档摄取与 OCR 统一 Provider 底座：本地探测 PDF/图片、桥接本机 OCR CLI、落盘缓存全文，并对所有云端 OCR/VLM 出境强制执行 Fail-Closed 审批。**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 零运行时依赖
<!-- /automd:compat -->


### 装完后第一句试试

> 运行 `doc_list_providers` 查看可用本地 OCR 引擎，并用 `doc_probe` 检查 `./sample.pdf` 是否包含文本层。

## 简介

`dsh-ingest`（服务名：`perrylinkDocIngest`）为 DeepSeek Harness 提供统一的文档探测与 OCR 路由层。插件优先在本地零外联探测 PDF/图片页数、加密状态与扫描属性，调用本地文本层解析或本机已安装的 OCR CLI（RapidOCR / Tesseract / MinerU），将完整结果缓存至 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，并向模型仅返回 `<=8 KB` 的精简摘要与索引路径。

## 快速上手

安装插件并在 Profile 中引入 `cordis.patch.yml`：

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

先用 `doc_list_providers` 查看可用本地引擎，用 `doc_probe` 探测文档属性，再用 `doc_ingest` 按页范围解析并缓存结果，或用 `doc_extract_images` 导出插图清单（例如直接发送：“运行 `doc_list_providers` 并用 `doc_probe` 检查 `./sample.pdf` 是否有文本层”）。

> **扫描件提示**：含文本层的 PDF 开箱即可本地解析；纯扫描件需本机已安装 RapidOCR、Tesseract 或 MinerU，除非显式开启 `allowCloudEgress: true` 并人工审批云端出境。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **文档属性探测（`doc_probe`）**：识别 PDF/图片页数、是否加密、是否为扫描件并给出推荐 Provider。
- **本地优先摄取与落盘缓存（`doc_ingest`）**：优先本地解析文本层表格或桥接本机 OCR CLI（RapidOCR / Tesseract / MinerU），全文写入 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，模型侧摘要严格裁剪至 `<=8 KB`。
- **Fail-Closed 云端出境门禁**：`allowCloudEgress` 默认为 `false`；调用任何云端 VLM/OCR 前强制弹出 `ctx.approval`，展示文件名、页数、目标域名及 `dsh-mask` 预脱敏状态。
- **路径穿越与 Windows 兼容防护**：全部输入路径经 `fs.realpath` 规范化并校验位于 `inputRoots` 内，兼容 Windows 盘符大小写。

## 工作原理

`doc_probe` 在本地分析文件结构以区分文本型与扫描型文档；`doc_ingest` 按页范围调度本地解析器或 OCR CLI（若显式开启云端 Provider 则先过 `ctx.approval`），将完整结构化结果写入 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，仅把索引路径与 `<= maxSummaryBytes` 摘要返回给上下文。

## 命令、工具与界面

| 工具 | 用途 | 核心输出 |
|---|---|---|
| `doc_probe` | 探测 PDF/图片页数、加密状态、扫描属性与推荐引擎 | 结构化探测报告 + 推荐 Provider |
| `doc_ingest` | 按页范围解析文档并缓存全文至本地 | 缓存索引路径 + `<=8 KB` 摘要 |
| `doc_list_providers` | 列出本地与云端 OCR/VLM Provider | 可用状态 + 数据出境域名 |
| `doc_extract_images` | 导出文档插图清单至本地缓存目录 | 插图清单与本地路径 |

## 配置

支持 `enabled`（`true`）、`allowCloudEgress`（`false`）、`maxPages`（`500`）与 `maxSummaryBytes`（`8192`）。完整配置说明见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **零重型捆绑**：无运行时依赖、无 `postinstall` 脚本，不捆绑百兆级 ONNX 或 Python 运行时。
- **云端出境默认关闭**：`allowCloudEgress` 默认为 `false`，开启后每次云端调用仍须经 Fail-Closed `ctx.approval` 展示文件名、页数、目标域名及脱敏状态。
- **路径隔离**：所有输入路径均通过 `fs.realpath` 约束在 `inputRoots` 范围内。
- **页数与上下文预算**：单次摄取上限 `maxPages`（`500`），模型摘要上限 `maxSummaryBytes`（`8192`）。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **对等依赖**：`@deepseek-ai/cordis ^4.2.1`、`@deepseek-ai/dsh-tools >=0.4.0-rc.1 <0.5.0-0`
- **运行时依赖**：无（零依赖）

## 扩展与进阶

- **搭配 `dsh-mask`**：如需启用云端 OCR/VLM，可先经 `dsh-mask` 预脱敏敏感字段再审批出境。
- **共享服务层（`perrylinkDocIngest`）**：下游行业插件可直接消费 `perrylinkDocIngest` 服务，避免重复打包 PDF 解析依赖。

## FAQ

**安装 `dsh-ingest` 会自动下载 Python 或 ONNX 模型吗？**
不会。插件零依赖、无 `postinstall`，直接桥接本机已安装的 RapidOCR、Tesseract 或 MinerU CLI。

**文档会在未经同意的情况下上传到云端 OCR 吗？**
不会。`allowCloudEgress` 默认为 `false`；即使开启，每次云端调用也必须通过 Fail-Closed `ctx.approval` 明确确认。

**完整解析结果保存在哪里？**
落盘在 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，模型仅接收 `<=8 KB` 摘要与索引路径。

## 生态与互操作

`dsh-ingest`（`perrylink-doc-ingest`）与 `dsh-keyseam`、`dsh-browserbox` 共同构成 PerryLink Wave 1 平台底座，为全家桶提供 `perrylinkDocIngest` 统一文档摄取服务。完整插件家族见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->
