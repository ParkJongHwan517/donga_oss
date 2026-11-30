# GitHub Discussions 운영 가이드

이슈는 버그나 작업처럼 해야 할 일을 적는 곳이고, Discussions는 질문하고 논의하는 곳이다.

## 카테고리

| 카테고리 | 형식 | 용도 | 예시 |
|---|---|---|---|
| Announcements | Announcement | 공지, 릴리스 소식 (관리자만 작성) | v0.1 마일스톤 완료 |
| General | Open-ended | 자유로운 이야기 | 프로젝트 방향 잡담 |
| Q&A | Question / Answer | 사용법, 오류 질문 (답변 채택 가능) | Supabase 연결이 안 돼요 |
| Ideas | Open-ended | 기능 아이디어 | 상품 비교 화면에 그래프 추가 |
| Polls | Poll | 투표로 정할 때 | 색상 테마 선택 |
| RFC | Open-ended | 큰 변경 제안과 토론 | RFC: 핏 비교 결과 표시 방식 |

## RFC 진행 순서

1. RFC 카테고리에서 새 토론을 만든다. 양식은 `.github/DISCUSSION_TEMPLATE/rfc.yml`이고, 카테고리 슬러그가 `rfc`여야 이 양식이 적용된다.
2. 의견 수렴 기간(3일~2주) 동안 댓글로 논의한다.
3. 작성자가 결론을 정리해서 댓글로 남기고 토론을 마무리한다.
4. 채택한 결정은 [`docs/adr/`](adr/README.md)에 ADR로 남긴다.
5. 후속 작업은 이슈로 만들고 PR로 진행한다.

## 이슈와 Discussions 구분

버그를 발견했거나 만들 기능이 정해졌으면 Issue(Bug report, Feature request)에 쓴다. 방법을 모르면 Q&A, 아직 방향이 안 정해진 아이디어는 Ideas, 구조나 방식을 크게 바꾸고 싶으면 RFC에 쓴다.
