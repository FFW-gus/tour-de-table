import { test, expect } from "@playwright/test";
import { resumeMatch, startFromHome } from "./navigation";
test.use({ viewport: { width: 375, height: 720 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("./");
});
test("Configure un groupe, réutilise un profil, conserve les places et rejoue", async ({
  page,
}) => {
  await page.getByLabel("Joueurs", { exact: true }).click();
  await page.getByText("Ajouter un joueur").click();
  await page.getByLabel("Prénom").fill("Nina");
  await page.getByText("Valider", { exact: true }).click();
  await page.getByLabel("Fermer").click();
  await page.getByText("Nouvelle partie", { exact: true }).click();
  await page.getByRole("dialog").getByText("Flip Seven").click();
  await page.getByLabel("Diminuer le nombre").click();
  await page.getByLabel("Diminuer le nombre").click();
  await page.getByText("Saisir les prénoms").click();
  const first = page.getByLabel("Prénom 1"),
    second = page.getByLabel("Prénom 2");
  await expect(first).toBeFocused();
  await page.getByRole("button", { name: "Nina", exact: true }).click();
  await expect(second).toBeFocused();
  await first.press("Enter");
  await expect(second).toBeFocused();
  await second.fill("Zoe");
  await page.getByText("Lancer la partie", { exact: true }).click();
  await expect(page.locator(".seat strong")).toHaveText(["Nina", "Zoe"]);
  await page.reload();
  await resumeMatch(page);
  await expect(page.locator(".seat strong")).toHaveText(["Nina", "Zoe"]);
  await page.locator(".title").click();
  await page.getByText("Abandonner la partie").click();
  await page.getByText("Rejouer avec les mêmes joueurs").click();
  await expect(page.locator(".seat strong")).toHaveText(["Nina", "Zoe"]);
});
test("Bust, zéro et correction recalculent les statistiques locales", async ({
  page,
  context,
}) => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await startFromHome(page);
  await context.setOffline(true);
  await page.locator(".seat").first().click();
  await page.getByText(/Bust/).click();
  for (let i = 1; i < 4; i++) {
    await page.locator(".seat").nth(i).click();
    await page.locator(".score").fill("0");
    await page.locator(".score").press("Enter");
  }
  await page.getByText("Valider la manche").click();
  await page.getByText("Statistiques", { exact: true }).click();
  await expect(page.getByText("1 / 1", { exact: true })).toBeVisible();
  await page.getByLabel("Vue").selectOption("1");
  await expect(page.getByText("0 / 1", { exact: true })).toBeVisible();
  await page.getByLabel("Fermer").click();
  await page.getByText("Manches", { exact: true }).click();
  await page.getByText("Manche 1", { exact: true }).click();
  await page.locator("details button").first().click();
  await page.locator(".score").fill("55");
  await page.locator(".score").press("Enter");
  await page.getByLabel("Fermer").click();
  await page.getByText("Statistiques", { exact: true }).click();
  const updated = page.getByRole("dialog").locator("details").first();
  await expect(updated.getByText("55 pts", { exact: true })).toBeVisible();
  await expect(updated.getByText("0 / 1", { exact: true })).toBeVisible();
  await expect(page.locator(".match-chart svg")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
