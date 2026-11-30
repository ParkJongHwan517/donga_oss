# ADR-0002: Feature 브랜치 전략과 Conventional Commits를 사용한다

- 상태: Accepted
- 날짜: 2026-11-10
- 결정한 사람: @ParkJongHwan517
- 관련: PR #15, #16, [CONTRIBUTING.md](../../CONTRIBUTING.md), [REVIEW_GUIDE.md](../../REVIEW_GUIDE.md)

## 배경 (Context)

main에 바로 커밋하면 왜 바꿨는지, 누가 확인했는지가 남지 않는다. 개인 프로젝트지만 협업 방식을 익히고 싶었고, 나중에 팀원이 들어와도 같은 규칙을 쓸 수 있게 하고 싶었다.

## 결정 (Decision)

작업마다 main에서 feature 브랜치(`feat/`, `fix/`, `docs/`, `chore/`)를 만들고 PR로만 병합한다. 커밋 메시지는 Conventional Commits를 따르고, PR 리뷰는 [MUST]/[SHOULD] 태그를 붙여서 한다. main에는 PR을 거쳐야만 병합되도록 브랜치 보호 규칙을 건다.

## 대안 (Alternatives)

| 대안 | 장점 | 단점 |
|---|---|---|
| main에 바로 커밋 | 빠름 | 이력과 리뷰가 남지 않음 |
| Git Flow (develop, release 브랜치) | 릴리스 관리가 체계적 | 개인 프로젝트에는 너무 무거움 |

## 결과 (Consequences)

- 좋아지는 점: 변경이 PR 단위로 남고 커밋 이력이 일정해진다.
- 감수해야 할 점: 작은 수정에도 브랜치와 PR을 거쳐야 한다.
- 개인 저장소라 승인 수는 0으로 두고 셀프 리뷰 후 병합한다.
