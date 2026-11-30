# @parkjonghwan517/fit-core

FIT의 비교 로직을 담은 npm 패키지다. 기준 옷(Reference outFit)과 상품의 실측 차이를 계산해서 이해하기 쉬운 문장으로 바꿔 준다. GitHub Packages에 배포한다.

## 설치

GitHub Packages에서 받으려면 프로젝트의 `.npmrc`에 아래 줄을 넣는다.

```
@parkjonghwan517:registry=https://npm.pkg.github.com
```

GitHub Packages는 공개 패키지도 인증이 필요해서 `read:packages` 권한이 있는 토큰으로 로그인한 다음 설치한다.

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

| 함수 | 하는 일 |
|---|---|
| `describeDiff(diffCm)` | 차이(cm)를 문장으로 바꾼다. 1cm 이하는 "거의 비슷함", 1~3cm는 "조금 큼/작음", 3cm 넘으면 "많이 큼/작음" |
| `compareGarments(reference, product)` | 공통 측정 항목마다 `{ diffCm, summary }`를 만든다 |
| `summarizeFit(comparison)` | 차이 나는 항목만 이름순으로 한 줄로 요약한다 |
| `normalizeMeasurement(value, { unit, flat })` | 단면/둘레, inch/cm를 cm 둘레로 맞춘다 |
| `recommendSize(reference, sizes)` | 기준 옷과 평균 차이가 가장 작은 사이즈를 고른다 |
| `fitScore(comparison)` | 0~100점 핏 점수 (평균 차이 1cm마다 10점 감점) |
| `parseSizeTable(text)` | 사이즈표 텍스트를 사이즈별 실측 목록으로 바꾼다 |
| `filterByFit(products, reference, { maxDiffCm })` | 모든 항목이 허용 범위 안인 상품만 평균 차이 순으로 남긴다 |

## 개발

```bash
npm ci
npm test
```

## 배포

main에 `packages/fit-core/` 변경이 병합되면 `Publish npm package` 워크플로우가 돈다. `package.json`의 버전이 아직 배포되지 않았을 때만 GitHub Packages에 올리고, 이미 있는 버전이면 건너뛴다. 버전을 올릴 때는 `npm version patch --no-git-tag-version`으로 `package.json`을 고친 뒤 PR로 병합한다.
