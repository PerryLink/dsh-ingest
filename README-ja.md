<div align="center">

# dsh-ingest

**DSH 向け統一ドキュメント取り込み＆OCR レイヤー：ローカル OCR 優先、Fail-Closed クラウド送信承認、8KB 要約キャッシュ**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 対応 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · サービス名 `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 主な特徴

- **ローカル優先・無断外送信ゼロ**：既定 `allowCloudEgress: false` でテキスト層 PDF とスキャン画像を判別し、ローカルパーサーや RapidOCR / Tesseract / MinerU などのローカル OCR CLI を優先利用します。
- **クラウド OCR/VLM 送信の Fail-Closed 承認**：`allowCloudEgress: true` でも、ファイル名・ページ数・送信先ドメイン・`dsh-mask` 事前マスキング状態を表示する `ctx.approval` が毎回必須です。
- **8 KB 要約＋SHA-256 キャッシュ**：抽出全文を `$DSH_HOME/dsh-ingest/cache/<sha256>/` に保存し、モデルへは `maxSummaryBytes`（既定 `8192` バイト）以内の要約とインデックスパスのみ返します。
- **パス境界保護＆画像マニフェスト**：`realpath` ガードを内蔵し、`doc_extract_images` で埋め込み画像一覧を出力します。

## クイックスタート

DSH プロファイルにプラグインを追加します：

```bash
dsh plugin --profile <name> add dsh-ingest
```

`doc_probe` でファイルを調査し、`doc_list_providers` でエンジンを確認したうえで、`doc_ingest` で取り込みを実行します。

## 組み込みツール

| ツール | 役割 |
| --- | --- |
| `doc_probe` | PDF/画像のページ数、暗号化状態、スキャン判定、推奨プロバイダーを検査。 |
| `doc_ingest` | ローカル解析またはローカル OCR CLI で指定ページを抽出し、全文キャッシュと `<= maxSummaryBytes` の要約を返却。 |
| `doc_list_providers` | 利用可能なローカル／クラウド OCR・VLM プロバイダーと送信先ドメインを一覧表示。 |
| `doc_extract_images` | 文書内の埋め込み画像マニフェストをローカルキャッシュへ出力。 |

## 設定

| キー | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-ingest` プラグインの有効／無効を切り替えます。 |
| `allowCloudEgress` | `boolean` | `false` | クラウド VLM/OCR の呼び出しを許可するか指定します（有効時も都度 Fail-Closed 承認必須）。 |
| `maxPages` | `number` | `500` | 1 回の取り込みジョブで処理できる最大ページ数。 |
| `maxSummaryBytes` | `number` | `8192` | モデル向け要約の最大バイト数（全文は `$DSH_HOME/dsh-ingest/cache/<sha256>/` に保存）。 |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## エコシステムとセキュリティ境界

- **Cordis サービス提供**：`perrylinkDocIngest` サービスを公開して後続プラグインから再利用でき、クラウド送信前に `dsh-mask` 事前マスキング状態を提示します。
- **無断データ送信の遮断**：既定は完全ローカル動作であり、承認不可・拒否時は即座に送信を中断します。

## 開発とライセンス

```bash
pnpm run check
```

型チェック、ビルド、テスト、`G1–G8` ゲート、11 言語 README 同期チェックを実行します。[docs/MARKET-en.md](docs/MARKET-en.md) と [LICENSE](LICENSE) を参照してください。
