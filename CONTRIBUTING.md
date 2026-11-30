# Contributing Guide

이 프로젝트에 참여하는 사람은 모두 [행동강령](CODE_OF_CONDUCT.md)을 지켜야 한다. 기여한 내용은 [MIT License](LICENSE)로 배포된다.

## 기여하는 방법

- 버그나 제안은 [Issues](https://github.com/ParkJongHwan517/donga_oss/issues)에 템플릿을 써서 남긴다.
- 질문이나 아이디어는 [Discussions](https://github.com/ParkJongHwan517/donga_oss/discussions)에서 이야기한다.
- 코드나 문서를 고칠 때는 아래 브랜치 전략과 PR 절차를 따른다.
- 처음이라면 [Wiki의 Getting Started](https://github.com/ParkJongHwan517/donga_oss/wiki/Getting-Started)부터 보면 된다.

## 로컬에서 검사하기

PR을 올리기 전에 CI와 같은 검사를 직접 돌려 볼 수 있다.

```bash
python -m pip install -r requirements-dev.txt
ruff check .          # lint
ruff format --check . # 포맷
python -m pytest      # 테스트
```

CI 워크플로우가 PR마다 같은 검사를 Python 3.10~3.13, Ubuntu/Windows/macOS 조합에서 돌린다.

## 브랜치 전략 (Feature Branch)

main은 항상 배포할 수 있는 상태로 두고 직접 push하지 않는다. PR로만 병합한다. 작업할 때마다 main에서 브랜치를 새로 만든다.

| 접두사 | 용도 | 예시 |
|---|---|---|
| `feat/` | 새 기능 | `feat/size-compare` |
| `fix/` | 버그 수정 | `fix/null-size-error` |
| `docs/` | 문서 | `docs/contributing-review-guide` |
| `chore/` | 설정, 빌드, 기타 | `chore/pr-template-codeowners` |
| `refactor/` | 리팩토링 | `refactor/parser` |

## 커밋 메시지 (Conventional Commits)

```
<type>(<scope>): <설명>

[본문]
```

type은 `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore` 중 하나를 쓴다. 제목은 50자 안으로 쓰고 끝에 마침표를 찍지 않는다. 예를 들면 `feat(compare): 기준 옷 대비 허리 차이 계산 추가`처럼 쓴다.

## PR 절차

1. 필요하면 이슈를 먼저 만든다.
2. 브랜치를 만들어 작업하고 Conventional Commits로 커밋한다.
3. push하고 PR 템플릿을 채워 PR을 만든다.
4. 리뷰를 받는다. 리뷰 규칙은 [REVIEW_GUIDE.md](REVIEW_GUIDE.md)에 있다.
5. [MUST]를 모두 해결하면 Squash merge로 병합한다.
6. 병합한 브랜치는 지운다.

## main 브랜치 보호 규칙

PR 없이는 main에 push할 수 없다. 개인 저장소라서 승인 수는 0으로 두고, 셀프 리뷰를 한 뒤 병합한다. 리뷰 코멘트가 남아 있으면 해결하고 병합한다.
