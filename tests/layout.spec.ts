import { test, expect } from "@playwright/test";
import { manualTable } from "./navigation";
test("Table sur ordinateur et téléphone", async ({ page: p }) => {
  await p.goto("./");
  await manualTable(p);
  await p.evaluate(() => document.fonts.ready);
  for (const [width, height, n] of [
    [1366, 820, 4],
    [390, 844, 4],
    [360, 800, 5],
    [375, 800, 6],
    [414, 896, 7],
    [320, 640, 8],
    [1024, 768, 10],
  ]) {
    await p.setViewportSize({ width, height });
    while ((await p.locator(".seat").count()) < n)
      await p.getByLabel("Ajouter une place").click();
    await p.screenshot({
      path: "test-results/view" + width + ".png",
      fullPage: true,
    });
    const problems = await p.evaluate(() => {
      const boxes = [...document.querySelectorAll(".seat,.center")].map((e) =>
        e.getBoundingClientRect(),
      );
      return boxes.filter(
        (a, i) =>
          a.left < 0 ||
          a.right > innerWidth ||
          boxes.some(
            (b, j) =>
              i !== j &&
              a.left < b.right &&
              a.right > b.left &&
              a.top < b.bottom &&
              a.bottom > b.top,
          ),
      ).length;
    });
    expect.soft(problems, String(width)).toBe(0);
  }
});

test("Jeu à six en portrait", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("./");
  await manualTable(p);
  for (let i = 0; i < 2; i++) await p.getByLabel("Ajouter une place").click();
  for (const [i, name] of [
    "Gustave",
    "Léa",
    "Arthur",
    "Nina",
    "Maxime",
    "Lou",
  ].entries()) {
    await p.locator(".seat").nth(i).click();
    await p.getByLabel("Prénom").fill(name);
    await p.getByText("Valider", { exact: true }).click();
  }
  await p.getByText("Lancer sur la table").click();
  for (const [i, v] of [
    [3, 24],
    [1, 32],
    [5, 0],
    [0, 17],
  ]) {
    await p.locator(".seat").nth(i).click();
    await p.locator(".score").fill(String(v));
    await p.locator(".score").press("Enter");
  }
  await p.mouse.move(1, 1);
  await p.screenshot({ path: "test-results/game.png", fullPage: true });
  await expect(p.locator(".leader")).toHaveCount(1);
});
