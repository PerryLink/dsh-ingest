<div align="center">

# dsh-ingest

**DSH 통합 문서 수집 및 OCR 레이어: 로컬 OCR 우선, Fail-Closed 클라우드 전송 승인, 8KB 요약 캐시**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` 지원 · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · 서비스 `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## 주요 특징

- **로컬 우선·무단 외부 전송 제로**: 기본 `allowCloudEgress: false`로 텍스트 PDF와 스캔본을 판별하고 로컬 파서 및 RapidOCR / Tesseract / MinerU 등 로컬 OCR CLI를 우선 라우팅합니다.
- **클라우드 OCR/VLM Fail-Closed 승인**: `allowCloudEgress: true`로 설정해도 매 호출마다 파일명·페이지 수·대상 도메인·`dsh-mask` 사전 마스킹 상태를 보여주는 `ctx.approval`이 필수입니다.
- **8 KB 요약 + SHA-256 캐시**: 전체 추출 텍스트는 `$DSH_HOME/dsh-ingest/cache/<sha256>/`에 저장하고 모델에는 `maxSummaryBytes`(기본 `8192`바이트) 이하 요약과 인덱스 경로만 반환합니다.
- **경로 보안 및 이미지 매니페스트**: `realpath` 경계 검사를 적용하고 `doc_extract_images`로 내장 이미지 목록을 내보냅니다.

## 빠른 시작

DSH 프로필에 플러그인을 설치합니다:

```bash
dsh plugin --profile <name> add dsh-ingest
```

`doc_probe`로 문서를 검사하고 `doc_list_providers`로 엔진을 확인한 뒤 `doc_ingest`로 안전하게 수집하세요.

## 내장 도구

| 도구 | 설명 |
| --- | --- |
| `doc_probe` | PDF/이미지 페이지 수, 암호화 여부, 스캔 판별 및 권장 프로바이더 조회. |
| `doc_ingest` | 로컬 파서 또는 로컬 OCR CLI로 페이지 범위를 추출하고 전체 캐시 및 `<= maxSummaryBytes` 요약 반환. |
| `doc_list_providers` | 사용 가능한 로컬/클라우드 OCR·VLM 프로바이더와 외부 도메인 목록 조회. |
| `doc_extract_images` | 문서 내장 이미지 매니페스트를 로컬 캐시 디렉터리로 내보내기. |

## 설정

| 키 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-ingest` 플러그인 활성화 여부입니다. |
| `allowCloudEgress` | `boolean` | `false` | 클라우드 VLM/OCR 프로바이더 호출 허용 여부(허용 시에도 매 호출 Fail-Closed 승인 필수). |
| `maxPages` | `number` | `500` | 단일 수집 작업에서 처리할 최대 페이지 수입니다. |
| `maxSummaryBytes` | `number` | `8192` | 모델에 반환할 요약의 최대 바이트 한도(전체 텍스트는 `$DSH_HOME/dsh-ingest/cache/<sha256>/`에 캐시). |

자세한 옵션은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 생태계 연동 및 보안 경계

- **Cordis 서비스 제공**: `perrylinkDocIngest` 서비스를 노출해 하위 플러그인이 재사용할 수 있으며 클라우드 호출 전 `dsh-mask` 사전 마스킹 상태를 표시합니다.
- **무단 유출 차단**: 기본 오프라인 동작이며 승인이 거부되거나 불가하면 즉시 전송을 중단합니다.

## 개발 및 라이선스

```bash
pnpm run check
```

타입 검사, 빌드, 단위 테스트, `G1–G8` 게이트 및 11개 언어 README 동기화 검사를 실행합니다. [docs/MARKET-en.md](docs/MARKET-en.md)와 [LICENSE](LICENSE)를 참고하세요.
