<div align="center">

# dsh-ingest

**Couche unifiée d'ingestion de documents et d'OCR pour DSH : priorité locale, approbation Fail-Closed vers le cloud et cache de résumé 8 Ko**

> Conçu pour Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Service `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Points forts

- **Priorité locale, zéro sortie silencieuse** : `allowCloudEgress: false` par défaut ; distingue les PDF texte des scans et privilégie les parseurs locaux ainsi que les CLI OCR locaux (RapidOCR, Tesseract, MinerU).
- **Approbation Fail-Closed pour OCR/VLM cloud** : même avec `allowCloudEgress: true`, chaque appel externe exige `ctx.approval` Fail-Closed affichant nom de fichier, pages, domaine cible et état de pré-masquage `dsh-mask`.
- **Résumé borné 8 Ko et cache SHA-256** : le texte complet est stocké sous `$DSH_HOME/dsh-ingest/cache/<sha256>/`, ne renvoyant au modèle qu'un résumé `<= maxSummaryBytes` (`8192` octets) et le chemin d'index.
- **Sécurité des chemins et manifeste d'images** : applique des gardes `realpath` et exporte les manifestes d'images intégrées via `doc_extract_images`.

## Démarrage rapide

Installez le plugin dans votre profil DSH :

```bash
dsh plugin --profile <name> add dsh-ingest
```

Inspectez les fichiers avec `doc_probe`, listez les moteurs avec `doc_list_providers` et lancez l'extraction via `doc_ingest`.

## Outils fournis

| Outil | Rôle |
| --- | --- |
| `doc_probe` | Inspecte le nombre de pages, le chiffrement, la détection de scan et le fournisseur recommandé. |
| `doc_ingest` | Extrait une plage de pages via parseur local ou CLI OCR local, met en cache le texte et renvoie un résumé `<= maxSummaryBytes`. |
| `doc_list_providers` | Liste les fournisseurs OCR/VLM locaux et cloud ainsi que leurs domaines de sortie. |
| `doc_extract_images` | Exporte le manifeste des images intégrées dans le répertoire de cache local. |

## Configuration

| Clé | Type | Valeur par défaut | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Active ou désactive le plugin `dsh-ingest`. |
| `allowCloudEgress` | `boolean` | `false` | Autorise l'appel aux fournisseurs VLM/OCR cloud (exige toujours `ctx.approval` Fail-Closed par appel). |
| `maxPages` | `number` | `500` | Nombre maximal de pages traitées en une seule tâche d'ingestion. |
| `maxSummaryBytes` | `number` | `8192` | Plafond en octets du résumé renvoyé au modèle ; texte complet en cache sous `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

Voir [docs/configuration.md](docs/configuration.md) pour tous les paramètres.

## Écosystème et frontière de sécurité

- **Service Cordis** : expose `perrylinkDocIngest` aux plugins documentaires et affiche l'état de pré-masquage `dsh-mask` avant tout envoi cloud.
- **Zéro fuite silencieuse** : hors ligne par défaut ; tout refus ou échec d'approbation interrompt immédiatement la transmission.

## Développement et licence

```bash
pnpm run check
```

Exécute la vérification des types, le build, les tests, les portes `G1–G8` et la synchronisation des 11 README. Voir [docs/MARKET-en.md](docs/MARKET-en.md) et [LICENSE](LICENSE).
