// 웹 화면을 web/dist로 빌드한다.
// - 정적 파일 복사
// - fit-core, fit-experiment 모듈 폴더를 dist/lib로 복사
// - FIT_FLAG_<이름>=on|off 환경 변수를 dist/flags.override.json으로 기록 (Feature Flag override)
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { parseEnvOverrides } from "../packages/fit-experiment/src/flags.js";

const web = new URL("./", import.meta.url);
const root = new URL("../", import.meta.url);
const dist = new URL("./dist/", import.meta.url);

await rm(dist, { recursive: true, force: true });
await mkdir(new URL("lib/", dist), { recursive: true });

for (const file of ["index.html", "styles.css", "app.js", "flags.json"]) {
  await cp(new URL(file, web), new URL(file, dist));
}
await cp(new URL("packages/fit-core/src/", root), new URL("lib/fit-core/", dist), { recursive: true });
await cp(new URL("packages/fit-experiment/src/", root), new URL("lib/fit-experiment/", dist), {
  recursive: true,
});

const overrides = parseEnvOverrides(process.env);
await writeFile(new URL("flags.override.json", dist), `${JSON.stringify(overrides, null, 2)}\n`);
await writeFile(
  new URL("build-info.json", dist),
  `${JSON.stringify({ commit: process.env.GITHUB_SHA ?? "local", builtAt: new Date().toISOString() }, null, 2)}\n`,
);

console.log(`web/dist 빌드 완료. 환경 변수 override: ${JSON.stringify(overrides)}`);
