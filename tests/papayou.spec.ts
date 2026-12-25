import { test, expect } from "@playwright/test";

test("contrôle les 250 points et permet de corriger une manche entière de Papayou", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.getByText("Créer un jeu", { exact: true }).click();
  await page.getByLabel("Nom du jeu").fill("Papayou");
  await page.getByText("Enregistrer le jeu", { exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "🎲 Papayou", exact: true })
    .click();
  await page.getByRole("button", { name: "Configurer sur la table" }).click();
  await page.getByText("Lancer sur la table").click();
  const score = async (i: number, value: number) => {
    await page.locator(".seat").nth(i).click();
    await page.locator("input.score").fill(String(value));
    await page.locator("input.score").press("Enter");
  };
  for (const [i, points] of [0, 49, 100, 100].entries()) await score(i, points);
  const next = page.getByRole("button", { name: "Valider la manche" });
  await expect(next).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("Il manque 1 pt");
  await score(1, 51);
  await expect(next).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("1 pt en trop");
  await score(1, 50);
  await next.click();
  await expect(page.getByRole("heading", { name: "Manche 2" })).toBeVisible();
  await page.getByRole("button", { name: "Manches", exact: true }).click();
  await page.getByText("Manche 1", { exact: true }).click();
  await page
    .getByRole("button", { name: "Corriger la manche", exact: true })
    .click();
  const corrected = page.getByRole("dialog", { name: "Corriger la manche 1" });
  await corrected.getByLabel("Joueur 1").fill("20");
  await expect(corrected.getByText("Enregistrer les scores")).toBeDisabled();
  await corrected.getByLabel("Joueur 2").fill("30");
  await corrected.getByText("Enregistrer les scores").click();
  await page.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(page.locator(".seat").first()).toContainText("20 pts");
  await expect(page.locator(".seat").nth(1)).toContainText("30 pts");
});
