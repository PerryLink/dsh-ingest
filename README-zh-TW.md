<div align="center">

# dsh-ingest

**DSH 文件攝取與 OCR 統一層：PDF/影像探測、本地 OCR 優先零外聯、雲端出境強審批與 8KB 摘要快取**

> 適用於 Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · 服務名 `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 核心亮點

- **本地優先零靜默外聯**：預設 `allowCloudEgress: false`，自動辨識文字型 PDF 與掃描件，優先委派本地解析器及 RapidOCR / Tesseract / MinerU 等本機 OCR CLI。
- **雲端 OCR/VLM 出境強審批**：即使啟用 `allowCloudEgress: true`，每次雲端呼叫仍須經 Fail-Closed `ctx.approval`，顯示檔名、頁數、目標網域與 `dsh-mask` 預脫敏狀態。
- **8 KB 摘要 + SHA-256 落盤快取**：全文快取於 `$DSH_HOME/dsh-ingest/cache/<sha256>/`，僅向模型回傳不超過 `maxSummaryBytes`（預設 `8192` 位元組）之摘要與索引路徑。
- **路徑安全與影像清單匯出**：內建 `realpath` 防越界守衛，並透過 `doc_extract_images` 匯出內嵌影像清單。

## 快速開始

於目標 DSH Profile 安裝外掛：

```bash
dsh plugin --profile <name> add dsh-ingest
```

安裝後可先以 `doc_probe` 探測檔案、以 `doc_list_providers` 檢視引擎，再呼叫 `doc_ingest` 進行受控攝取。

## 內建工具

| 工具名 | 說明 |
| --- | --- |
| `doc_probe` | 探測 PDF/影像頁數、加密狀態、掃描件判定與建議引擎。 |
| `doc_ingest` | 依頁碼範圍執行本地解析或本機 OCR CLI，快取全文並回傳 `<= maxSummaryBytes` 摘要與索引路徑。 |
| `doc_list_providers` | 列出可用的本地與雲端 OCR/VLM 引擎及其出境網域。 |
| `doc_extract_images` | 將文件內嵌影像清單匯出至本地快取目錄。 |

## 配置說明

| 鍵 | 型別 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | 是否啟用 `dsh-ingest` 外掛。 |
| `allowCloudEgress` | `boolean` | `false` | 是否允許呼叫雲端 VLM/OCR 引擎（啟用後仍須逐次 Fail-Closed 審批）。 |
| `maxPages` | `number` | `500` | 單次攝取任務允許處理的最大頁數上限。 |
| `maxSummaryBytes` | `number` | `8192` | 回傳給模型的摘要最大位元組數，全文快取於 `$DSH_HOME/dsh-ingest/cache/<sha256>/`。 |

完整配置請參閱 [docs/configuration.md](docs/configuration.md)。

## 生態協同與安全邊界

- **Cordis 服務匯出**：註冊 `perrylinkDocIngest` 服務供下游文件外掛複用，並於雲端呼叫前呈現 `dsh-mask` 預脫敏狀態。
- **零靜默資料出境**：預設離線，若審批不可用或遭拒則嚴格依 Fail-Closed 中止傳輸。

## 開發校驗與授權條款

```bash
pnpm run check
```

依序執行型別檢查、建置、單元測試、`G1–G8` 門禁與 11 語 README 同步校驗。市場簡介見 [docs/MARKET-zh.md](docs/MARKET-zh.md)，授權條款見 [LICENSE](LICENSE)。
