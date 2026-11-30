# ADR-0001: 백엔드로 FastAPI와 Supabase를 사용한다

- 상태: Accepted
- 날짜: 2026-11-10 (README 기술스택에서 정한 내용을 나중에 기록함)
- 결정한 사람: @ParkJongHwan517
- 관련: [README 기술스택](../../README.md)

## 배경 (Context)

FIT은 사용자의 Reference outFit과 상품 실측을 저장하고 비교하는 서비스다. 12주 안에 혼자 만들어야 해서 인증이나 DB 같은 공통 기능을 직접 만드는 데 드는 시간을 줄여야 했다. 프런트엔드는 HTML/CSS/JavaScript로 시작하고, 수치 비교는 서버에서 처리하기로 했다.

## 결정 (Decision)

백엔드 API는 Python + FastAPI로 만들고, 데이터베이스와 인증은 Supabase(PostgreSQL 기반)를 쓴다.

## 대안 (Alternatives)

| 대안 | 장점 | 단점 |
|---|---|---|
| Django + PostgreSQL 직접 운영 | 기능이 많음 | 설정과 인증 구현이 오래 걸림 |
| Node.js(Express) + Firebase | 프런트와 같은 언어 | 옷-실측-상품 같은 관계형 데이터에 덜 맞음 |
| FastAPI + SQLite | 제일 단순함 | 인증, 배포, 여러 사용자 지원을 직접 해야 함 |

## 결과 (Consequences)

- 좋아지는 점: 회원가입과 로그인을 Supabase Auth로 빨리 만들 수 있고, FastAPI 자동 문서(`/docs`)로 API를 바로 확인할 수 있다.
- 감수해야 할 점: Supabase에 의존하게 되고, 키 관리(`.env`)를 조심해야 한다.
- 앞으로 할 일: Week 2에 FastAPI와 Supabase를 연동한다.
