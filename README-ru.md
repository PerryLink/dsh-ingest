<div align="center">

# dsh-ingest

**Единый слой приёма документов и OCR для DSH: локальный приоритет, Fail-Closed одобрение облака и кэш сводки 8 КБ**

> Создан для Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Сервис `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · **Русский**

</div>

## Ключевые особенности

- **Локальный приоритет, без скрытой отправки**: по умолчанию `allowCloudEgress: false`; отличает текстовые PDF от сканов и направляет их в локальные парсеры или локальные OCR CLI (RapidOCR, Tesseract, MinerU).
- **Fail-Closed одобрение облачного OCR/VLM**: даже при `allowCloudEgress: true` каждый внешний вызов требует `ctx.approval` с именем файла, числом страниц, доменом назначения и статусом предварительного маскирования `dsh-mask`.
- **Сводка до 8 КБ и кэш SHA-256**: полный текст сохраняется в `$DSH_HOME/dsh-ingest/cache/<sha256>/`, а модель получает лишь сводку `<= maxSummaryBytes` (`8192` байт) и путь к индексу.
- **Защита путей и манифест изображений**: встроенная проверка `realpath` и экспорт списка встроенных изображений через `doc_extract_images`.

## Быстрый старт

Установите плагин в ваш профиль DSH:

```bash
dsh plugin --profile <name> add dsh-ingest
```

Проверьте документ через `doc_probe`, посмотрите провайдеров в `doc_list_providers` и запустите извлечение через `doc_ingest`.

## Инструменты

| Инструмент | Назначение |
| --- | --- |
| `doc_probe` | Проверяет число страниц, шифрование, наличие скана и рекомендуемый провайдер. |
| `doc_ingest` | Извлекает диапазон страниц локальным парсером или OCR CLI, кэширует полный текст и возвращает сводку `<= maxSummaryBytes`. |
| `doc_list_providers` | Выводит список доступных локальных и облачных OCR/VLM провайдеров с доменами выхода. |
| `doc_extract_images` | Экспортирует манифест встроенных изображений в локальный кэш. |

## Конфигурация

| Ключ | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Включает или отключает плагин `dsh-ingest`. |
| `allowCloudEgress` | `boolean` | `false` | Разрешает вызов облачных VLM/OCR провайдеров (требует Fail-Closed `ctx.approval` на каждый вызов). |
| `maxPages` | `number` | `500` | Максимальное число страниц за один запуск обработки. |
| `maxSummaryBytes` | `number` | `8192` | Предел размера сводки для модели в байтах; полный текст кэшируется в `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

Подробности см. в [docs/configuration.md](docs/configuration.md).

## Экосистема и границы безопасности

- **Сервис Cordis**: публикует `perrylinkDocIngest` для зависимых плагинов и отображает статус `dsh-mask` перед любым облачным вызовом.
- **Никакой скрытой передачи**: по умолчанию офлайн; при отказе или недоступности подтверждения передача немедленно прерывается.

## Разработка и лицензия

```bash
pnpm run check
```

Запускает проверку типов, сборку, тесты, проверки `G1–G8` и синхронизацию 11 файлов README. См. [docs/MARKET-en.md](docs/MARKET-en.md) и [LICENSE](LICENSE).
