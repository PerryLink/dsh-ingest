<div align="center">

# dsh-ingest

**Capa unificada de ingesta de documentos y OCR para DSH: enrutamiento local primero, aprobación Fail-Closed para la nube y caché de resumen de 8 KB**

> Diseñado para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Servicio `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Aspectos destacados

- **Local primero, cero salida silenciosa**: `allowCloudEgress: false` por defecto; distingue PDF con capa de texto frente a escaneos y prioriza analizadores locales y CLI de OCR local (RapidOCR, Tesseract, MinerU).
- **Aprobación Fail-Closed en OCR/VLM en la nube**: incluso con `allowCloudEgress: true`, cada llamada externa exige `ctx.approval` Fail-Closed mostrando nombre de archivo, páginas, dominio de destino y estado de pre-redacción `dsh-mask`.
- **Resumen acotado de 8 KB y caché SHA-256**: el texto completo se almacena en `$DSH_HOME/dsh-ingest/cache/<sha256>/`, devolviendo al modelo solo un resumen `<= maxSummaryBytes` (`8192` bytes) y la ruta del índice.
- **Seguridad de rutas y manifiesto de imágenes**: aplica validación `realpath` y exporta manifiestos de imágenes incrustadas con `doc_extract_images`.

## Inicio rápido

Instala el plugin en tu perfil de DSH:

```bash
dsh plugin --profile <name> add dsh-ingest
```

Inspecciona archivos con `doc_probe`, consulta motores con `doc_list_providers` y ejecuta extracciones acotadas mediante `doc_ingest`.

## Herramientas integradas

| Herramienta | Función |
| --- | --- |
| `doc_probe` | Inspecciona número de páginas, cifrado, detección de escaneo y proveedor recomendado. |
| `doc_ingest` | Extrae un rango de páginas con analizador local o CLI OCR local, guarda en caché y devuelve un resumen `<= maxSummaryBytes`. |
| `doc_list_providers` | Lista proveedores locales y en la nube junto con sus dominios de salida. |
| `doc_extract_images` | Exporta un manifiesto de imágenes incrustadas al directorio de caché local. |

## Configuración

| Clave | Tipo | Valor predeterminado | Descripción |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Habilita o deshabilita el plugin `dsh-ingest`. |
| `allowCloudEgress` | `boolean` | `false` | Permite invocar proveedores VLM/OCR en la nube (sigue exigiendo `ctx.approval` Fail-Closed por llamada). |
| `maxPages` | `number` | `500` | Número máximo de páginas procesadas en un solo trabajo de ingesta. |
| `maxSummaryBytes` | `number` | `8192` | Límite en bytes del resumen devuelto al modelo; el texto completo se guarda en `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Ecosistema y frontera de seguridad

- **Servicio Cordis**: registra `perrylinkDocIngest` para plugins de documentos y muestra el estado de pre-redacción `dsh-mask` antes de salir a la nube.
- **Cero salida no autorizada**: sin conexión por defecto; cualquier rechazo o fallo de aprobación cancela la transmisión.

## Desarrollo y licencia

```bash
pnpm run check
```

Ejecuta verificación de tipos, compilación, pruebas, puertas `G1–G8` y sincronización de los 11 README. Ver [docs/MARKET-en.md](docs/MARKET-en.md) y [LICENSE](LICENSE).
