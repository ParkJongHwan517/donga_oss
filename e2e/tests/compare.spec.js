import { expect, test } from "@playwright/test";

/**
 * 사용자 시나리오: 기준 바지와 새 상품의 실측을 비교하고, 결과를 이해했는지 응답한다.
 */
test.describe("FIT 비교 화면", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/?user=tester");
    await page.evaluate(() => localStorage.removeItem("fit-events"));
  });

  test("비교하면 실험 그룹 형식으로 결과와 요약이 보인다", async ({ page }) => {
    await page.getByRole("button", { name: "비교하기" }).click();

    const items = page.locator("#result-items li");
    await expect(items).toHaveCount(5);
    // tester는 A(수치 먼저) 그룹이다
    await expect(items.first()).toHaveText("허리 +0.5cm (거의 비슷함)");
    await expect(page.locator("#result-summary")).toHaveText("총장 많이 작음, 허벅지 조금 큼");
  });

  test("대상 사용자에게만 베타 비교표가 보인다", async ({ page }) => {
    await page.getByRole("button", { name: "비교하기" }).click();
    await expect(page.locator("#size-table")).toBeVisible();

    await page.goto("/?user=user-xyz");
    await page.getByRole("button", { name: "비교하기" }).click();
    await expect(page.locator("#size-table")).toBeHidden();
  });

  test("이해 여부 응답과 상품 클릭이 이벤트로 기록된다", async ({ page }) => {
    await page.getByRole("button", { name: "비교하기" }).click();
    await page.getByRole("button", { name: "네" }).click();
    await page.getByRole("link", { name: "상품 보러가기" }).click();

    const names = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("fit-events")).map((e) => e.name),
    );
    expect(names).toEqual([
      "compare_submitted",
      "experiment_exposure",
      "result_understood",
      "shop_click",
    ]);
  });

  test("핏 점수가 결과에 표시된다", async ({ page }) => {
    await page.getByRole("button", { name: "비교하기" }).click();
    // 차이 0.5, -4, 1.5, 0.5, 1 → 평균 1.5cm → 85점
    await expect(page.locator("#fit-score")).toHaveText("핏 점수 85점");
  });
});
