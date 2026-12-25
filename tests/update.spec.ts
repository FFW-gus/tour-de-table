import { test, expect, type Page } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  page.on("dialog", (d) => d.accept());
});
async function start(p: Page, skull = false) {
  if (skull) {
    await p.locator(".title").click();
    await p.getByText("Skull King", { exact: false }).click();
  }
  await p.getByText("Lancer sur la table").click();
}
test("Classement indépendant des places après saisie, correction et annulation", async ({
  page: p,
}) => {
  await start(p);
  const names = p.locator(".seat strong"),
    table = await names.allTextContents();
  await p.getByText("Liste", { exact: true }).click();
  for (const [j, v] of [
    [4, 15],
    [2, 15],
    [3, 10],
    [4, 2],
  ]) {
    await p
      .locator(".seat")
      .filter({ hasText: "Joueur " + j })
      .click();
    await p.locator(".score").fill(String(v));
    await p.locator(".score").press("Enter");
  }
  await expect(names).toHaveText([table[1], table[2], table[3], table[0]]);
  await p.getByLabel("Annuler", { exact: true }).click();
  await expect(p.locator(".rank")).toHaveText(["1", "1", "3", "4"]);
  await expect(names).toHaveText([table[1], table[3], table[2], table[0]]);
  await p.getByText("Table", { exact: true }).click();
  await expect(names).toHaveText(table);
});
async function fit(p: Page) {
  const d = p.locator("dialog.compact");
  await expect
    .poll(() =>
      d.evaluate((el) => {
        const v = visualViewport!;
        return Array.from(
          el.querySelectorAll("input,form>.row:last-child button"),
        ).every((b) => {
          const box = b.getBoundingClientRect();
          return (
            box.height > 20 &&
            box.top >= v.offsetTop &&
            box.bottom <= v.offsetTop + v.height &&
            box.right <= v.width &&
            box.left >= 0 &&
            b.contains(
              document.elementFromPoint(
                box.x + box.width / 2,
                box.y + box.height / 2,
              ),
            )
          );
        });
      }),
    )
    .toBe(true);
}
test("Clavier · redimensionnement et déplacement de la fenêtre visuelle", async ({
  page: p,
}) => {
  await start(p);
  await p.locator(".seat").first().tap();
  await expect(p.locator(".score")).toBeFocused();
  for (const [width, height] of [
    [390, 410],
    [375, 320],
    [320, 224],
    [360, 180],
    [430, 440],
  ]) {
    await p.setViewportSize({ width, height });
    await fit(p);
    if (width === 320) await p.screenshot({ path: "test-results/compact.png" });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    const v = visualViewport!;
    Object.defineProperties(v, {
      height: { value: 260 },
      offsetTop: { value: 117 },
    });
    v.dispatchEvent(new Event("resize"));
    v.dispatchEvent(new Event("scroll"));
  });
  await fit(p);
  await p.getByText(/Bust/).tap();
  await expect(p.locator(".done")).toHaveText("0");
});
test("Skull King · paris libres, reprise, plis impossibles, bonus, correction, dix manches", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await start(p, true);
  const fill = async (field: string, i: number, v: number) =>
    p.getByLabel(field + " · Joueur " + i).fill(String(v));
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await fill("Pari", 4, 2);
  await expect(p.locator(".bids input").last()).toHaveValue("");
  await fill("Pari", 4, 0);
  await p.reload();
  await expect(p.locator(".bids input").last()).toHaveValue("0");
  await expect(button("Valider les paris")).toBeDisabled();
  for (let j = 1; j <= 3; j++) await fill("Pari", j, 0);
  await button("Valider les paris").click();
  await fill("Plis", 1, 1);
  await fill("Plis", 2, 1);
  await expect(p.getByRole("alert")).toBeVisible();
  await expect(button("Valider la manche")).toBeDisabled();
  await button("Paris").click();
  await fill("Pari", 1, 1);
  await button("Valider les paris").click();
  await fill("Bonus", 1, 20);
  await p.reload();
  await expect(p.locator(".results .gain")).toHaveText("+40");
  for (let j = 1; j <= 4; j++) await fill("Plis", j, 0);
  await p.screenshot({ path: "test-results/skull.png" });
  await button("Valider la manche").click();
  await button("Feuille").click();
  await p.getByLabel("Joueur 1 · manche 1", { exact: true }).click();
  await p.setViewportSize({ width: 320, height: 215 });
  await fit(p);
  await fill("Pari", 1, 0);
  await button("Corriger").click();
  await p.setViewportSize({ width: 375, height: 812 });
  await expect(p.locator("tfoot td").first()).toHaveText("30");
  await button("Classement").click();
  await expect(p.locator(".standings .row").first()).toContainText("30 pts");
  await button("Annonces").click();
  for (let r = 2; r <= 10; r++) {
    await expect(p.locator(".banner")).toContainText("Manche " + r + " / 10");
    for (let j = 1; j <= 4; j++) await fill("Pari", j, 0);
    await button("Valider les paris").click();
    for (let j = 1; j <= 4; j++) await fill("Plis", j, 0);
    await button("Valider la manche").click();
  }
  await expect(p.locator(".win")).toContainText("Joueur 1 gagne");
  await expect(p.locator("tfoot td").first()).toHaveText("570");
  await p.reload();
  await p.getByLabel("Historique").click();
  await p.locator("dialog button").filter({ hasText: "Skull King" }).click();
  await expect(p.locator("tfoot td").first()).toHaveText("570");
});
test("Huit joueurs sur petit écran, défilement limité à la feuille", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.locator(".title").click();
  await p.getByText("Skull King", { exact: false }).click();
  for (let i = 0; i < 4; i++) await p.getByLabel("Ajouter une place").click();
  await p.getByText("Lancer sur la table").click();
  await expect(p.locator(".bids input")).toHaveCount(8);
  await p.getByText("Feuille", { exact: true }).click();
  const sc = p.locator(".scroll");
  const pos = await sc.evaluate((el) => {
    const first = el.querySelector("th")!,
      x = first.getBoundingClientRect().x;
    el.scrollLeft = 400;
    return [
      el.scrollLeft > 0,
      Math.abs(first.getBoundingClientRect().x - x) < 1,
      document.documentElement.scrollWidth <= innerWidth,
    ];
  });
  expect(pos).toEqual([true, true, true]);
  await p.screenshot({ path: "test-results/sheet.png" });
});
