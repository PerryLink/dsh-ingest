# dsh-ingest 截图分镜与采集计划（Screenshot Storyboard）

> 状态：待真实采集（未生成 1440×900 实拍图前，严禁在 11 语 README 中嵌入占位 `<img>`）。
> 采集落盘目录：`C:\dshcap\dsh-ingest\`（脱敏复核后再拷贝至 `docs/assets/` 并统一回填 11 语 README）。

## 统一视觉规范

- 画布尺寸：`1440×900` PNG，与 DSH 0.4.x 官方控制台主题一致。
- 脱敏要求：严禁出现真实合同、身份证件或内部报表扫描件；统一使用公开合成样例 PDF。

## 分镜清单

| 编号 | 目标文件名 | 场景与画面焦点 | 预期传达卖点 |
| --- | --- | --- | --- |
| Shot 1 | `ingest-probe-providers.png` | `doc_probe` + `doc_list_providers` 视图，展示扫描件检测结果、推荐本机 OCR 引擎（RapidOCR/Tesseract/MinerU）与云端出境关闭状态 | 展示本地优先路由与多后端统一管理 |
| Shot 2 | `ingest-egress-approval.png` | 开启云端 VLM/OCR 时触发的 Fail-Closed `ctx.approval` 卡片（文件名、页数、目标域名、`dsh-mask` 预脱敏状态） | 展示数据出境强审批与隐私边界 |
