# Architecture Decision Records (ADR)

중요한 기술 결정과 그 이유를 짧게 남기는 곳이다. 코드만 봐서는 "왜 이렇게 했는지"를 알 수 없어서 따로 적어 둔다.

## 언제 쓰나

- 기술 스택, 프레임워크, DB 같은 걸 고를 때
- 협업 방식이나 구조를 바꿀 때
- 나중에 "이거 왜 이렇게 했지?" 하고 물어볼 만한 결정을 할 때

## 쓰는 방법

1. [`0000-template.md`](0000-template.md)를 복사해서 `NNNN-짧은-제목.md`로 저장한다. 번호는 순서대로 붙인다.
2. 상태를 Proposed로 두고 PR을 올린다.
3. 리뷰를 거쳐 병합하면 Accepted로 바꾼다.
4. 결정이 바뀌면 기존 문서는 지우지 않고 `Superseded by ADR-NNNN`으로 표시한 뒤 새 ADR을 쓴다.

상태는 Proposed(제안, 논의 중), Accepted(채택), Deprecated(더 이상 안 씀), Superseded(다른 ADR로 대체됨) 네 가지다.

## 목록

| 번호 | 제목 | 상태 |
|---|---|---|
| [0001](0001-use-fastapi-and-supabase.md) | 백엔드로 FastAPI와 Supabase를 사용한다 | Accepted |
| [0002](0002-adopt-feature-branch-workflow.md) | Feature 브랜치 전략과 Conventional Commits를 사용한다 | Accepted |
| [0003](0003-deploy-to-vercel-serverless.md) | 웹은 GitHub Pages와 Vercel, API는 Vercel 서버리스로 배포한다 | Accepted |

큰 변경은 먼저 GitHub Discussions의 RFC 카테고리에서 논의하고, 결론이 나면 ADR로 남긴다.
