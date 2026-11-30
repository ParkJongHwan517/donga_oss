# @parkjonghwan517/fit-core

FIT의 핵심 비교 로직을 담은 npm 패키지입니다.
기준 옷(Reference outFit)과 상품의 실측 차이를 계산하고, 사람이 이해하기 쉬운 문장으로 바꿉니다.

GitHub Packages에 배포됩니다.

## 설치

GitHub Packages에서 받으려면 프로젝트의 `.npmrc`에 아래를 추가합니다.

```
@parkjonghwan517:registry=https://npm.pkg.github.com
```

GitHub Packages는 공개 패키지도 인증이 필요합니다. `read:packages` 권한이 있는 토큰으로 로그인한 뒤 설치합니다.

```bash
npm login --scope=@parkjonghwan517 --auth-type=legacy --registry=https://npm.pkg.github.com
npm install @parkjonghwan517/fit-core
```

## 사용

```js
import { compareGarments, summarizeFit } from "@parkjonghwan517/fit-core";

const comparison = compareGarments(
  { 허리: 38, 총장: 105, 허벅지: 30 },
  { 허리: 38.5, 총장: 101, 허벅지: 31.5 },
);

summarizeFit(comparison); // "총장 많이 작음, 허벅지 조금 큼"
```

| 함수 | 역할 |
|---|---|
| `describeDiff(diffCm)` | 차이(cm)를 문장으로. ±1cm 이하 "거의 비슷함", 1~3cm "조금 큼/작음", 3cm 초과 "많이 큼/작음" |
| `compareGarments(reference, product)` | 공통 측정 항목마다 `{ diffCm, summary }` |
| `summarizeFit(comparison)` | 차이 나는 항목만 이름순으로 한 줄 요약 |
| `normalizeMeasurement(value, { unit, flat })` | 단면/둘레, inch/cm를 cm 둘레 기준으로 통일 |
| `recommendSize(reference, sizes)` | 기준 옷과 평균 차이가 가장 작은 사이즈 추천 |
| `fitScore(comparison)` | 0~100점 핏 점수 (평균 차이 1cm당 10점 감점) |
| `parseSizeTable(text)` | 사이즈표 텍스트를 사이즈별 실측 목록으로 변환 |
| `filterByFit(products, reference, { maxDiffCm })` | 모든 항목 차이가 허용 범위 안인 상품만, 평균 차이 순으로 |

## 개발

```bash
npm ci
npm test
```

## 배포

`main` 브랜치에 `packages/fit-core/`의 변경이 병합되면 `Publish npm package` 워크플로우가 실행됩니다.
`package.json`의 `version`이 아직 배포되지 않은 버전일 때만 GitHub Packages에 배포하고, 이미 있는 버전이면 건너뜁니다.
버전을 올릴 때는 `npm version patch --no-git-tag-version`으로 `package.json`을 수정한 뒤 PR로 병합합니다.
