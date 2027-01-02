<div align="center">

# dsh-ingest

**Einheitliche PDF/OCR-Dokumentenerfassung für DSH: Local-First-OCR, Fail-Closed-Cloud-Freigabe und 8-KB-Zusammenfassungscache**

> Entwickelt für Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Dienst `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

</div>

## Highlights

- **Local-First, kein stiller Datenabfluss**: Standardmäßig `allowCloudEgress: false`; erkennt Text-PDFs gegenüber Scans und nutzt lokale Parser sowie lokale OCR-CLIs (RapidOCR, Tesseract, MinerU).
- **Fail-Closed-Freigabe für Cloud-OCR/VLM**: Selbst bei `allowCloudEgress: true` erfordert jeder Cloud-Aufruf eine Fail-Closed `ctx.approval` mit Dateiname, Seitenzahl, Zieldomain und `dsh-mask`-Vorabschwärzungsstatus.
- **8-KB-Zusammenfassung & SHA-256-Cache**: Der vollständige Text wird unter `$DSH_HOME/dsh-ingest/cache/<sha256>/` zwischengespeichert; das Modell erhält maximal `maxSummaryBytes` (`8192` Bytes) und den Indexpfad.
- **Pfadsicherheit & Bildmanifest**: Erzwingt `realpath`-Grenzen und exportiert eingebettete Bildmanifeste über `doc_extract_images`.

## Schnellstart

Installiere das Plugin in deinem DSH-Profil:

```bash
dsh plugin --profile <name> add dsh-ingest
```

Prüfe Dateien mit `doc_probe`, zeige Engines mit `doc_list_providers` an und starte die Extraktion mit `doc_ingest`.

## Enthaltene Werkzeuge

| Werkzeug | Zweck |
| --- | --- |
| `doc_probe` | Prüft Seitenanzahl, Verschlüsselung, Scan-Erkennung und empfohlenen Provider. |
| `doc_ingest` | Extrahiert Seitenbereiche per lokalem Parser oder OCR-CLI, speichert Volltext im Cache und liefert eine `<= maxSummaryBytes`-Zusammenfassung. |
| `doc_list_providers` | Listet verfügbare lokale und Cloud-OCR/VLM-Provider samt Egress-Domains auf. |
| `doc_extract_images` | Exportiert ein Manifest eingebetteter Bilder in den lokalen Cache. |

## Konfiguration

| Schlüssel | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Aktiviert oder deaktiviert das Plugin `dsh-ingest`. |
| `allowCloudEgress` | `boolean` | `false` | Erlaubt Cloud-VLM/OCR-Aufrufe (erfordert weiterhin pro Aufruf Fail-Closed `ctx.approval`). |
| `maxPages` | `number` | `500` | Maximale Seitenzahl pro Erfassungsauftrag. |
| `maxSummaryBytes` | `number` | `8192` | Maximales Byte-Budget der Modell-Zusammenfassung; Volltext unter `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

Siehe [docs/configuration.md](docs/configuration.md) für Details.

## Ökosystem & Sicherheitsgrenze

- **Cordis-Dienstbereitstellung**: Stellt `perrylinkDocIngest` für nachgelagerte Plugins bereit und zeigt vor jedem Cloud-Aufruf den `dsh-mask`-Status an.
- **Kein stiller Abfluss**: Standardmäßig offline; bei fehlender oder abgelehnter Freigabe wird die Übertragung sofort abgebrochen.

## Entwicklung & Lizenz

```bash
pnpm run check
```

Führt Typprüfung, Build, Tests, `G1–G8`-Gates und die Synchronisationsprüfung aller 11 README-Dateien aus. Siehe [docs/MARKET-en.md](docs/MARKET-en.md) und [LICENSE](LICENSE).
