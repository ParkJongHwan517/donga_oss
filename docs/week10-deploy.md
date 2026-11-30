# 10주차 멀티 플랫폼 배포 자동화

## 1. 한 일

- 웹 화면을 GitHub Pages에 자동 배포하고, Vercel로 PR마다 미리보기 배포를 만들었다.
- FIT API(FastAPI)를 Vercel 서버리스 함수로 배포했다. main에 병합하면 자동으로 운영에 반영된다.
- 배포가 끝날 때마다, 그리고 매시간 웹 화면과 API를 검사하는 헬스체크를 붙였다. 운영이 실패하면 이슈가 자동으로 열린다.
- 9주차에 만든 Docker 이미지 빌드를 바탕으로 Docker 배포 파이프라인 전략을 설계했다.

플랫폼을 고른 이유는 [ADR-0003](adr/0003-deploy-to-vercel-serverless.md)에 정리했다.

라이브 주소는 다음과 같다.

- 웹 화면 (GitHub Pages): https://parkjonghwan517.github.io/donga_oss/
- 웹 화면과 API (Vercel): https://donga-oss.vercel.app
- API 헬스체크: https://donga-oss.vercel.app/api/health

## 2. 배포 구조

```
PR 생성 ──> Vercel 미리보기 배포 (웹 + API) ──> deploy-health.yml이 미리보기 주소 검사
                                                   └─ 결과가 PR 체크에 표시됨
main 병합 ┬─> pages.yml ──> GitHub Pages (웹 운영)
          ├─> Vercel 운영 배포 (웹 + API) ──> deploy-health.yml이 운영 주소 검사
          └─> docker.yml ──> GHCR 이미지 (fit-api:latest, 버전, sha)
매시간 ───> deploy-health.yml ──> 운영 주소 검사 ──> 실패하면 deploy-health 이슈
```

플랫폼은 세 곳이다. GitHub Pages는 웹 운영, Vercel은 PR 미리보기와 서버리스 API, GHCR은 Docker 이미지 저장소다.

## 3. 프런트엔드 자동 배포와 PR 미리보기

GitHub Pages 배포는 11주차에 만든 `pages.yml`이 한다. `web/`이나 `packages/*/src`가 바뀐 채로 main에 병합되면 `node web/build.mjs`로 빌드해서 올린다.

Vercel은 저장소와 연결해 두면 PR을 열거나 커밋을 추가할 때마다 미리보기 배포를 만들고, PR에 미리보기 주소를 댓글로 남긴다. 빌드 설정은 `vercel.json`에 넣어서 대시보드에서 따로 고칠 게 없다.

```json
"buildCommand": "node web/build.mjs",
"outputDirectory": "web/dist"
```

GitHub Pages는 PR 미리보기를 기본으로 지원하지 않아서 미리보기는 Vercel로 했다. 운영 주소를 Vercel로 옮기지 않은 건 Canary 헬스체크(`web/flags.json`의 `healthUrl`)와 문서 링크가 Pages 주소를 쓰고 있어서다.

## 4. API 서버리스 배포

`api/index.py`가 Vercel 함수 진입점이다. `vercel.json`의 rewrites로 `/api/*` 요청이 모두 이 함수로 오고, `app/main.py`의 FastAPI 앱을 `/api` 아래에 붙여서 그대로 쓴다. 그래서 Docker 이미지와 Vercel이 같은 코드를 돌린다.

| 경로 | 내용 |
|---|---|
| `GET /api/health` | `{"status": "ok", "version": "0.2.0"}` |
| `POST /api/compare` | 기준 옷과 상품 실측 비교 |

Vercel은 Python 의존성을 `requirements.txt`가 아니라 `pyproject.toml`에서 uv로 설치한다. 처음 배포했을 때 fastapi가 설치되지 않아서 `/api/health`가 500(`FUNCTION_INVOCATION_FAILED`)을 냈다. `fit-compare` 패키지 의존성에 fastapi를 넣으면 비교 로직만 쓰려는 사람도 fastapi를 받게 되기 때문에, `pyproject.toml`에 `api` 의존성 그룹을 따로 만들고 uv 기본 그룹(`[tool.uv] default-groups`)으로 지정해서 해결했다.

진입점이 `/api` 아래에서 동작하는지는 `tests/test_api.py`의 `test_vercel_entry_serves_api_under_prefix`로 확인한다.

## 5. 헬스체크와 모니터링

`deploy-health.yml`이 `scripts/deploy_health.py`를 실행해서 세 가지를 본다.

1. 웹 화면 `/`가 200이고 FIT 문구가 있는지
2. `/api/health`가 200이고 `status`가 `ok`인지
3. `/api/compare`에 예시 실측을 보냈을 때 요약이 `총장 많이 작음, 허벅지 조금 큼`으로 나오는지

응답 시간도 같이 기록하고 3초를 넘으면 느림으로 표시한다. 서버리스는 처음 호출할 때 느릴 수 있어서 실패하면 5초 간격으로 세 번까지 다시 시도한다. 결과 표는 Actions 실행 요약에 남는다.

검사는 세 경우에 돈다.

- Vercel 배포가 끝났을 때: Vercel은 배포가 끝나면 커밋에 `Vercel` 상태(status)를 남긴다. 이 이벤트를 받아서 main이면 운영 주소, 다른 브랜치면 그 브랜치의 미리보기 주소(`donga-oss-git-<브랜치>-projects-9132.vercel.app`)를 검사한다. 결과는 그 커밋에 `deploy-health` 상태로 다시 남겨서 PR 체크 목록에 보인다.
- 매시간 17분: 운영 주소(저장소 Variables의 `VERCEL_PROD_URL`)를 검사한다.
- 수동 실행: 주소를 직접 넣어서 검사할 수 있다.

운영 주소 검사가 실패하면 `deploy-health` 라벨 이슈를 연다. 이미 열린 이슈가 있으면 댓글을 추가하고, 다시 통과하면 자동으로 닫는다. 실패 원인은 Vercel 대시보드의 Logs에서 보고, 급하면 이전 배포로 Instant Rollback한다.

검사 스크립트는 가짜 응답으로 단위 테스트를 했다(`tests/test_deploy_health.py`). 정상, cold start 후 재시도 성공, 계속 실패, 응답 내용이 틀린 경우를 확인한다.

## 6. Docker 배포 파이프라인 전략 (설계)

이미 돌아가는 부분은 `docker.yml`이다. PR에서는 이미지를 빌드하고 컨테이너를 실제로 띄워서 `/health`와 `/compare`를 확인만 하고, main에 병합되면 GHCR(`ghcr.io/parkjonghwan517/fit-api`)에 푸시한다. 이미지는 `python:3.12-slim` 기반이고 root가 아닌 사용자로 실행하며, Dockerfile에 HEALTHCHECK가 들어 있다.

컨테이너 플랫폼에 배포하게 되면 아래 순서로 한다.

1. 빌드와 검증: 지금처럼 PR에서 이미지를 빌드하고 컨테이너 검증을 통과해야 병합할 수 있다.
2. 태그: main 병합마다 `latest`, 앱 버전(`0.2.0`), 커밋 sha(`sha-xxxxxxx`) 세 개를 붙인다. 배포에는 항상 sha 태그를 쓴다. `latest`는 내용이 바뀌기 때문에 어떤 버전이 떠 있는지 알 수 없어서다.
3. 스테이징: 같은 sha 이미지를 스테이징에 먼저 띄우고 `deploy_health.py`로 검사한다.
4. 운영 반영: GitHub Environments의 production 승인을 받은 뒤 운영에 같은 이미지를 띄운다. 새 컨테이너를 기존 컨테이너 옆에 띄워서 헬스체크가 통과하면 트래픽을 넘기고(blue-green), 그다음 기존 컨테이너를 내린다.
5. 롤백: 헬스체크가 실패하면 트래픽을 넘기지 않는다. 넘긴 뒤에 문제가 생기면 이전 sha 태그로 다시 배포한다. 이미지는 지우지 않고 남겨 두기 때문에 바로 되돌릴 수 있다.
6. 설정과 비밀값: Supabase 키 같은 값은 이미지에 넣지 않고 실행할 때 환경 변수로 넣는다. GitHub Secrets에 두고 배포 단계에서만 꺼낸다.
7. 모니터링: 컨테이너 HEALTHCHECK로 플랫폼이 죽은 컨테이너를 재시작하게 하고, 바깥에서는 지금과 같은 `deploy-health.yml`로 운영 주소를 검사한다.

지금 이 설계를 바로 적용하지 않은 이유는 ADR-0003에 적었다. Lightsail 인스턴스에 Docker가 없고 SSH가 자주 막혀서, 이번에는 서버리스로 배포하고 이미지는 GHCR에 쌓아 두기로 했다.

## 7. 직접 확인하는 방법

```bash
curl https://donga-oss.vercel.app/api/health
curl -X POST https://donga-oss.vercel.app/api/compare \
  -H "Content-Type: application/json" \
  -d '{"reference":{"허리":38,"총장":105},"product":{"허리":38.5,"총장":101}}'
python scripts/deploy_health.py https://donga-oss.vercel.app
```
