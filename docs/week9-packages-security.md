# 9주차 GitHub Packages 및 의존성 보안 자동화

## 1. 한 일

- FIT 비교 로직을 npm 패키지(`@parkjonghwan517/fit-core`)로 만들어 GitHub Packages에 배포하고, 1.0.0에서 1.0.1로 버전을 올렸다. (PR #37, #48)
- FastAPI로 만든 FIT API를 Docker 이미지로 빌드해 GHCR에 자동으로 푸시하고, 로컬에서 실행해 확인했다. (PR #38)
- Dependabot 정책(스케줄, 그룹, 자동 머지 조건)을 설정했다. (PR #39, #49)
- npm audit와 pip-audit 결과를 리포트로 만들고 이슈에 자동으로 올리게 했다. (이슈 #40)

실행 기록은 `https://github.com/ParkJongHwan517/donga_oss/actions/runs/<실행 ID>`로 볼 수 있다.

## 2. npm 패키지

위치는 `packages/fit-core/`이다. `describeDiff`, `compareGarments`, `summarizeFit`을 JavaScript로 옮겼다.

배포는 `.github/workflows/publish-npm.yml`이 한다. main에 `packages/fit-core/` 변경이 병합되면 테스트(Jest)를 먼저 돌리고, `package.json`의 버전이 이미 배포됐는지 `npm view`로 확인한다. 아직 없는 버전일 때만 `GITHUB_TOKEN`으로 `npm publish`를 하고, 이미 있으면 건너뛴다. 그래서 버전을 올린 PR이 병합될 때만 새 버전이 나간다.

| 버전 | PR | 내용 | 배포 실행 |
|---|---|---|---|
| 1.0.0 | #37 | 첫 배포 | 46399410675 |
| 1.0.1 | #48 | 숫자가 아닌 값이 들어오면 NaN 때문에 "많이 작음"을 돌려주던 버그 수정 | 46401123702 |

1.0.1은 버그 수정이라 `npm version patch --no-git-tag-version`으로 patch 버전을 올렸다. 두 실행 모두 로그에 `is not published yet` 다음에 `npm publish`가 찍혀 있다.

설치할 때는 `.npmrc`에 `@parkjonghwan517:registry=https://npm.pkg.github.com`을 넣고 `npm install @parkjonghwan517/fit-core`를 하면 된다. GitHub Packages는 공개 패키지라도 `read:packages` 권한이 있는 토큰이 필요하다.

## 3. Docker 이미지

FastAPI로 `GET /health`(헬스체크), `POST /compare`(실측 비교) API를 만들었다(`app/main.py`). `/docs`에서 API 문서도 볼 수 있다.

Dockerfile은 `python:3.12-slim`을 쓰고, API에 필요한 의존성만 설치한다(`requirements-api.txt`). root가 아닌 사용자로 실행하고, `HEALTHCHECK`로 30초마다 `/health`를 확인한다.

`.github/workflows/docker.yml`은 이미지를 빌드한 다음 컨테이너를 실제로 띄워 `/health`와 `/compare`를 호출해 본다. 이 검증을 통과하면 main에서만 GHCR에 푸시한다. 태그는 `latest`, 앱 버전(0.2.0), 커밋 SHA다. PR에서는 빌드와 검증만 하고 푸시는 하지 않는다. main 푸시 실행은 46400070628이다.

### 로컬 실행 검증

2026-11-30에 Windows 11 + Docker Desktop 4.100.1에서 CI가 올린 이미지를 그대로 받아 실행했다.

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

## 4. Dependabot 정책

설정 파일은 `.github/dependabot.yml`이다. npm(`/packages/fit-core`), pip(`/`), docker(`/`), github-actions(`/`) 네 가지를 매주 월요일 09:00(Asia/Seoul)에 확인한다.

npm과 pip는 minor, patch 업데이트를 하나의 PR로 묶고, major는 따로 받는다. GitHub Actions는 전부 하나로 묶는다. 커밋 메시지는 Conventional Commits에 맞춰 `chore(deps)`, 개발 의존성은 `chore(deps-dev)`, Actions는 `ci(deps)`로 했다.

자동 머지 조건은 `.github/workflows/dependabot-auto-merge.yml`에 있다. `dependabot/fetch-metadata`로 업데이트 종류를 읽어서, patch 업데이트와 개발 의존성의 minor 업데이트만 `gh pr merge --auto --squash`로 자동 머지한다. 나머지(major, 런타임 의존성 minor, 종류를 알 수 없는 것)는 자동 머지하지 않고 `needs-review` 라벨을 붙인다. 저장소 설정에서 Allow auto-merge를 켜 두었다.

### 첫 실행 결과

설정하자마자 Dependabot이 PR 7개를 만들었고, 7개 모두 `needs-review`로 분류됐다.

| PR | 업데이트 | update-type | dependency-type |
|---|---|---|---|
| #41 | jest 29.7.0 → 30.5.2 | semver-major | direct:development |
| #42 | httpx `>=0.27` → `>=0.29.0` | 없음 | direct:production |
| #43 | build `>=1.2` → `>=1.6.1` | 없음 | direct:development |
| #44 | uvicorn `>=0.30` → `>=0.54.0` | 없음 | direct:production |
| #45 | GitHub Actions 10개 | semver-major | direct:production |
| #46 | pytest `>=8` → `>=9.2.0` | 없음 | direct:development |
| #47 | ruff `>=0.6` → `>=0.17.6` | 없음 | direct:development |

pip의 `>=` 범위 변경은 정확한 버전 업데이트가 아니라서 update-type이 비어 있다. 종류를 모르는 업데이트는 자동으로 합치지 않는 게 안전하다고 봤다.

첫 실행에서 문제가 세 가지 있어서 PR #49로 고쳤다. 자동 머지 워크플로우가 체크아웃 없이 gh를 써서 어느 저장소인지 몰라 라벨을 못 만들었던 것을 `GH_REPO`로 고쳤고, npm/pip 그룹에 `patterns`가 빠져 묶이지 않던 것을 고쳤고, 설정에 적은 라벨들이 저장소에 없어서 붙지 않던 것을 라벨을 만들어 해결했다. 고친 뒤 기존 PR들을 `@dependabot rebase`로 다시 돌려서 정책대로 분류되는 것을 확인했다.

## 5. 보안 스캔 자동화

`.github/workflows/security-scan.yml`이 `packages/fit-core`에 npm audit를, `requirements.txt`와 `requirements-api.txt`에 pip-audit를 돌린다. `SNYK_TOKEN` 시크릿이 있으면 Snyk도 같이 돌게 해 두었다.

결과는 마크다운 리포트로 합쳐서 실행 요약, `security-report` 아티팩트(30일 보관), "보안 스캔 리포트" 이슈(라벨 `security-report`)에 남긴다. 이슈가 없으면 새로 만들고, 있으면 본문을 최신 리포트로 바꾸고 날짜별 결과를 댓글로 단다. 매주 월요일 09:00, 의존성 파일이 바뀐 main 푸시, 수동 실행 때 돈다.

| 실행 | npm audit | pip-audit | 이슈 |
|---|---|---|---|
| 46400107137 (PR #39 병합) | 0건 | 0건 (36개 패키지) | #40 생성 |
| 46401123563 (PR #48 병합) | 0건 | 0건 | #40 갱신 |

## 6. 한계

- Snyk는 계정 토큰이 필요해서 선택 단계로만 넣었고 실제로 돌리지는 않았다. npm audit와 pip-audit로 구현했다.
- 브랜치 보호에 필수 체크를 지정하지 않았기 때문에, 자동 머지는 CI 결과를 기다리지 않고 조건만 보고 병합한다. 아직 조건을 만족한 업데이트는 없었다.
- Dependabot PR 7개는 needs-review 상태로 남아 있다.
