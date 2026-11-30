# 9주차: GitHub Packages 및 의존성 보안 자동화

| 과제 항목 | 결과 | 근거 |
|---|---|---|
| npm 패키지를 GitHub Packages에 배포 | `@parkjonghwan517/fit-core` 배포 | PR #37, 실행 `46399410675` |
| 버전 업데이트 1.0.0 → 1.0.1 | 버그 수정과 함께 1.0.1 자동 배포 | PR #48, 실행 `46401123702` |
| Docker 이미지 자동 빌드/푸시 | `ghcr.io/parkjonghwan517/fit-api` | PR #38, 실행 `46400070628` |
| Docker 이미지 로컬 실행 검증 | 로컬에서 pull 후 실행, `/health`·`/compare` 응답, 컨테이너 `healthy` | 아래 2.3 |
| Dependabot 정책 (스케줄/그룹/자동머지 조건) | 4개 생태계, 주간 스케줄, minor/patch 그룹, 자동 머지 조건 | `.github/dependabot.yml`, PR #39, #49 |
| npm audit/Snyk 보안 스캔 결과를 이슈/리포트로 자동화 | 주간 스캔 → 리포트(아티팩트, 실행 요약) + 이슈 자동 갱신 | 이슈 #40, `.github/workflows/security-scan.yml` |

실행 링크는 `https://github.com/ParkJongHwan517/donga_oss/actions/runs/<실행 ID>` 형식입니다.

---

## 1. npm 패키지: `@parkjonghwan517/fit-core`

FIT의 비교 로직(`describeDiff`, `compareGarments`, `summarizeFit`)을 JavaScript 패키지로 만들었습니다. 위치는 `packages/fit-core/`입니다.

### 1.1 배포 자동화 (`.github/workflows/publish-npm.yml`)
1. `main`에 `packages/fit-core/` 변경이 병합되면 실행합니다.
2. `npm ci` → `npm test`(Jest)를 통과해야 다음 단계로 갑니다.
3. `package.json`의 버전이 이미 배포됐는지 `npm view`로 확인합니다.
4. 아직 없는 버전이면 `GITHUB_TOKEN`으로 GitHub Packages에 `npm publish`, 있으면 건너뜁니다.

버전을 올리지 않은 변경은 다시 배포되지 않고, 버전을 올린 PR이 병합될 때만 새 버전이 나갑니다.

### 1.2 버전 이력
| 버전 | PR | 내용 | 배포 실행 |
|---|---|---|---|
| 1.0.0 | #37 | 최초 배포 | `46399410675` (`is not published yet` → `npm publish`) |
| 1.0.1 | #48 | 숫자가 아닌 실측값이 들어오면 `NaN` 때문에 "많이 작음"을 잘못 돌려주던 버그를 `TypeError`로 처리. 테스트 5개 추가 | `46401123702` (`1.0.1 is not published yet` → `npm publish`) |

버전은 `npm version patch --no-git-tag-version`으로 올렸습니다. 버그 수정이라 Semantic Versioning의 patch에 해당합니다.

### 1.3 설치 방법
```
# .npmrc
@parkjonghwan517:registry=https://npm.pkg.github.com
```
```bash
npm install @parkjonghwan517/fit-core
```
GitHub Packages는 공개 패키지도 `read:packages` 권한이 있는 토큰 인증이 필요합니다.

---

## 2. Docker 이미지: `ghcr.io/parkjonghwan517/fit-api`

FastAPI로 FIT API를 만들고(`app/main.py`) 컨테이너 이미지로 패키징했습니다.

| 엔드포인트 | 설명 |
|---|---|
| `GET /health` | 헬스체크 `{"status":"ok","version":...}` |
| `POST /compare` | 기준 옷과 상품 실측 비교 |
| `GET /docs` | API 문서 (FastAPI 자동 생성) |

### 2.1 Dockerfile
- `python:3.12-slim` 기반, API에 필요한 의존성만 설치(`requirements-api.txt`)
- root가 아닌 사용자(`appuser`)로 실행
- `HEALTHCHECK`로 30초마다 `/health` 확인

### 2.2 빌드/검증/푸시 자동화 (`.github/workflows/docker.yml`)
1. 이미지를 빌드해 러너의 Docker에 올립니다.
2. **컨테이너를 실제로 띄워** `/health`와 `/compare`를 호출해 검증합니다.
3. 검증을 통과하면 `main`에서만 GHCR에 푸시합니다. 태그: `latest`, 앱 버전(`0.2.0`), 커밋 SHA
4. PR에서는 1~2만 실행하고 푸시하지 않습니다.

### 2.3 로컬 실행 검증 (2026-11-30, Windows 11 + Docker Desktop 4.100.1)
CI가 GHCR에 올린 이미지를 그대로 받아 로컬에서 실행했습니다.

```
$ docker pull ghcr.io/parkjonghwan517/fit-api:latest
Digest: sha256:b9ea55a8235d1bb2c55eb8eabc2ba72afde16f10eb00c612e32934e6e1e85e23

$ docker run -d --name fit-api-local -p 8000:8000 ghcr.io/parkjonghwan517/fit-api:latest

$ curl http://localhost:8000/health
{"status":"ok","version":"0.2.0"}

$ curl -X POST http://localhost:8000/compare -H 'Content-Type: application/json' \
    -d '{"reference":{"허리":38,"총장":105,"허벅지":30},"product":{"허리":38.5,"총장":101,"허벅지":31.5}}'
{"items":{"허벅지":{"diff_cm":1.5,"summary":"조금 큼"},"총장":{"diff_cm":-4.0,"summary":"많이 작음"},"허리":{"diff_cm":0.5,"summary":"거의 비슷함"}},"summary":"총장 많이 작음, 허벅지 조금 큼"}

$ docker ps --filter name=fit-api-local
fit-api-local  Up 36 seconds (healthy)  0.0.0.0:8000->8000/tcp
```

---

## 3. Dependabot 정책

### 3.1 설정 (`.github/dependabot.yml`)
| 생태계 | 위치 | 스케줄 | 그룹 | 커밋 접두사 |
|---|---|---|---|---|
| npm | `/packages/fit-core` | 매주 월 09:00 (Asia/Seoul) | minor/patch를 `npm-minor-patch` 하나로 | `chore(deps)`, 개발 의존성은 `chore(deps-dev)` |
| pip | `/` | 매주 월 09:00 | minor/patch를 `pip-minor-patch` 하나로 | `chore(deps)` |
| docker | `/` (Dockerfile) | 매주 월 09:00 | - | `chore(deps)` |
| github-actions | `/` | 매주 월 09:00 | 전부 `actions` 하나로 | `ci(deps)` |

major 업데이트는 그룹에 넣지 않고 개별 PR로 받습니다. 커밋 접두사를 Conventional Commits에 맞췄습니다.

### 3.2 자동 머지 조건 (`.github/workflows/dependabot-auto-merge.yml`)
| 조건 | 처리 |
|---|---|
| patch 업데이트 (`version-update:semver-patch`) | 자동 머지 (squash) |
| 개발 의존성의 minor 업데이트 (`semver-minor` + `direct:development`) | 자동 머지 (squash) |
| 그 외 (major, 런타임 의존성 minor, 판별 불가) | 자동 머지하지 않고 `needs-review` 라벨 |

`dependabot/fetch-metadata`로 업데이트 종류를 읽고, 조건을 만족하면 `gh pr merge --auto --squash`로 자동 머지를 켭니다. 저장소 설정 **Allow auto-merge**를 켜 두었습니다.

### 3.3 첫 실행 결과
설정 직후 Dependabot이 PR 7개를 만들었고, 정책대로 분류됐습니다.

| PR | 업데이트 | update-type | dependency-type | 결과 |
|---|---|---|---|---|
| #41 | jest 29.7.0 → 30.5.2 | semver-major | direct:development | needs-review |
| #42 | httpx `>=0.27` → `>=0.29.0` | (없음) | direct:production | needs-review |
| #43 | build `>=1.2` → `>=1.6.1` | (없음) | direct:development | needs-review |
| #44 | uvicorn `>=0.30` → `>=0.54.0` | (없음) | direct:production | needs-review |
| #45 | GitHub Actions 10개 묶음 | semver-major | direct:production | needs-review |
| #46 | pytest `>=8` → `>=9.2.0` | (없음) | direct:development | needs-review |
| #47 | ruff `>=0.6` → `>=0.17.6` | (없음) | direct:development | needs-review |

pip의 `>=` 범위 변경은 정확한 버전 업데이트가 아니어서 `update-type`이 비어 있습니다. 판별할 수 없는 업데이트는 자동 머지하지 않는 쪽이 안전하므로 수동 검토로 분류됩니다.

### 3.4 첫 실행에서 고친 점 (PR #49)
| 문제 | 수정 |
|---|---|
| 자동 머지 워크플로우가 체크아웃 없이 `gh`를 써서 대상 저장소를 몰라 라벨 생성에 실패 | `GH_REPO` 환경 변수로 저장소 지정 |
| npm/pip 그룹에 `patterns`가 없어 minor/patch가 묶이지 않음 | `patterns: ["*"]` 추가 |
| 설정에 적은 라벨이 저장소에 없어 PR에 라벨이 붙지 않음 | `dependencies`, `javascript`, `python`, `docker`, `github-actions`, `needs-review` 라벨 생성 |

수정 후 기존 PR을 `@dependabot rebase`로 다시 처리해 7개 모두 정책대로 분류된 것을 확인했습니다.

---

## 4. 보안 스캔 자동화 (`.github/workflows/security-scan.yml`)

### 4.1 동작
| 단계 | 도구 | 대상 |
|---|---|---|
| JS 의존성 | `npm audit --json` | `packages/fit-core` |
| Python 의존성 | `pip-audit` | `requirements.txt`, `requirements-api.txt` |
| 선택 | `snyk test` | `SNYK_TOKEN` 시크릿이 있을 때만 실행 |

결과를 마크다운 리포트로 합쳐 세 곳에 남깁니다.
1. 실행 요약 (Actions 화면)
2. 아티팩트 `security-report` (리포트 + 원본 JSON, 30일 보관)
3. 이슈 **"보안 스캔 리포트"**(라벨 `security-report`): 없으면 만들고, 있으면 본문을 최신 리포트로 바꾸고 날짜별 결과를 댓글로 남깁니다.

실행 시점: 매주 월요일 09:00(KST), 의존성 파일이 바뀐 `main` 푸시, 수동 실행

### 4.2 결과
| 실행 | npm audit | pip-audit | 이슈 |
|---|---|---|---|
| `46400107137` (PR #39 병합) | 0건 | 0건 (36개 패키지) | #40 생성 |
| `46401123563` (PR #48 병합) | 0건 | 0건 | #40 갱신 |

---

## 5. 한계
- **Snyk**는 계정 토큰이 필요해서 선택 단계로만 넣었고 실행하지 않았습니다. 과제의 "npm audit/Snyk" 중 npm audit(와 pip-audit)으로 구현했습니다.
- **필수 상태 체크**를 브랜치 보호에 지정하지 않아서, 자동 머지는 CI 결과를 기다리지 않고 조건만 보고 병합합니다. 지금까지 조건을 만족한 업데이트는 없었습니다.
- Dependabot이 만든 PR 7개는 모두 `needs-review` 상태로 남아 있습니다. 정책상 사람이 검토해야 하는 업데이트입니다.
