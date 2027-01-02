<div align="center">

# dsh-ingest

**Camada unificada de ingestão de documentos e OCR para DSH: roteamento local primeiro, aprovação Fail-Closed na nuvem e cache de resumo de 8 KB**

> Desenvolvido para Digital Staff Hub (DSH) `0.3.x / 0.4.x` · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · Serviço `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## Destaques

- **Local primeiro, zero saída silenciosa**: `allowCloudEgress: false` por padrão; diferencia PDFs com camada de texto de digitalizações e prioriza parsers locais e CLIs de OCR locais (RapidOCR, Tesseract, MinerU).
- **Aprovação Fail-Closed para OCR/VLM em nuvem**: mesmo com `allowCloudEgress: true`, cada chamada externa exige `ctx.approval` Fail-Closed com nome do arquivo, páginas, domínio de destino e status de pré-mascaramento `dsh-mask`.
- **Resumo limitado a 8 KB e cache SHA-256**: o texto completo fica em `$DSH_HOME/dsh-ingest/cache/<sha256>/`, devolvendo ao modelo apenas resumo `<= maxSummaryBytes` (`8192` bytes) e o caminho do índice.
- **Proteção de caminhos e manifesto de imagens**: aplica guardas `realpath` e exporta manifestos de imagens incorporadas via `doc_extract_images`.

## Início rápido

Instale o plugin no seu perfil DSH:

```bash
dsh plugin --profile <name> add dsh-ingest
```

Analise arquivos com `doc_probe`, liste provedores com `doc_list_providers` e execute a extração limitada com `doc_ingest`.

## Ferramentas incluídas

| Ferramenta | Finalidade |
| --- | --- |
| `doc_probe` | Inspeciona páginas de PDF/imagem, criptografia, detecção de digitalização e provedor recomendado. |
| `doc_ingest` | Extrai intervalo de páginas via parser local ou CLI OCR local, armazena em cache e retorna resumo `<= maxSummaryBytes`. |
| `doc_list_providers` | Lista provedores OCR/VLM locais e em nuvem com seus domínios de saída. |
| `doc_extract_images` | Exporta manifesto de imagens incorporadas para o diretório de cache local. |

## Configuração

| Chave | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Ativa ou desativa o plugin `dsh-ingest`. |
| `allowCloudEgress` | `boolean` | `false` | Permite invocar provedores VLM/OCR em nuvem (mantém exigência de `ctx.approval` Fail-Closed por chamada). |
| `maxPages` | `number` | `500` | Número máximo de páginas processadas em uma única tarefa de ingestão. |
| `maxSummaryBytes` | `number` | `8192` | Limite em bytes do resumo devolvido ao modelo; texto completo salvo em `$DSH_HOME/dsh-ingest/cache/<sha256>/`. |

Consulte [docs/configuration.md](docs/configuration.md) para detalhes completos.

## Ecossistema e fronteira de segurança

- **Serviço Cordis**: expõe `perrylinkDocIngest` para plugins de documentos e mostra o status de pré-mascaramento `dsh-mask` antes de qualquer saída.
- **Zero envio silencioso**: offline por padrão; qualquer recusa ou indisponibilidade de aprovação aborta o envio.

## Desenvolvimento e licença

```bash
pnpm run check
```

Executa checagem de tipos, build, testes, portões `G1–G8` e sincronização dos 11 README. Veja [docs/MARKET-en.md](docs/MARKET-en.md) e [LICENSE](LICENSE).
