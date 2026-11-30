# ADR-0003: 웹은 GitHub Pages와 Vercel, API는 Vercel 서버리스로 배포한다

- 상태: Accepted
- 날짜: 2026-11-30
- 결정한 사람: @ParkJongHwan517
- 관련: [10주차 문서](../week10-deploy.md), `vercel.json`, `.github/workflows/deploy-health.yml`, `.github/workflows/docker.yml`

## 배경 (Context)

10주차에 프런트엔드 자동 배포와 PR 미리보기, 그리고 클라우드 한 곳에 API를 배포하고 헬스체크와 모니터링을 붙여야 했다. 웹 화면은 이미 GitHub Pages로 배포하고 있었고, API는 9주차에 Docker 이미지로 만들어 GHCR에 올려 두었다.

처음에는 원래 쓰던 AWS Lightsail 인스턴스에 컨테이너를 띄우려고 했다. 그런데 인스턴스에 Docker가 없고, 내 네트워크에서 SSH 연결이 자주 막혀서 배포를 자동화해도 안정적으로 돌릴 수 있을지 확신이 없었다. 컨테이너 서비스를 새로 만들면 매달 비용이 든다.

## 결정 (Decision)

웹 화면 운영 배포는 지금처럼 GitHub Pages로 한다. Vercel에 저장소를 연결해서 PR마다 미리보기 배포를 만들고, 같은 프로젝트에서 FastAPI를 서버리스 함수(`api/index.py`)로 배포한다. 배포가 끝나면 GitHub Actions가 웹 화면과 API를 검사하고, 운영 주소는 매시간 다시 검사한다.

Docker 이미지는 계속 빌드하고 GHCR에 올린다. 컨테이너로 띄울 곳이 생기면 같은 이미지를 그대로 쓴다.

## 대안 (Alternatives)

| 대안 | 장점 | 단점 |
|---|---|---|
| Lightsail 인스턴스에 SSH로 컨테이너 배포 | 이미 있는 서버라 추가 비용 없음 | Docker 설치부터 해야 하고 SSH가 자주 막힘 |
| Lightsail 컨테이너 서비스 | Docker 이미지를 그대로 씀 | 매달 비용이 듦 |
| Google Cloud Run | 컨테이너를 서버리스처럼 운영 | 결제 수단 등록과 GCP 설정이 새로 필요함 |
| Vercel 서버리스 | 무료, PR 미리보기가 기본, 서버 관리가 없음 | 컨테이너를 그대로 쓰지 못하고 함수 실행 시간 제한이 있음 |

## 결과 (Consequences)

- 좋아지는 점: 서버를 관리하지 않아도 되고, PR마다 화면과 API를 같이 확인할 수 있다. 비용이 들지 않는다.
- 감수해야 할 점: 처음 호출할 때 느릴 수 있다(cold start). 헬스체크는 몇 번 다시 시도하게 했다. 웹 화면이 GitHub Pages와 Vercel 두 곳에 배포된다.
- 앞으로 할 일: 실제 사용자가 생기고 API가 오래 걸리는 작업(사이즈표 이미지 분석 등)을 하게 되면, GHCR 이미지를 Cloud Run 같은 컨테이너 플랫폼으로 옮긴다. 그때 배포 순서는 10주차 문서의 Docker 배포 파이프라인 설계를 따른다.
