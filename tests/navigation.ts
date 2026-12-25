import type { Page } from "@playwright/test";

export async function manualTable(page: Page, game = "Flip Seven") {
  await page.locator(".home-game").filter({ hasText: game }).click();
  await page.getByRole("button", { name: "Configurer sur la table" }).click();
}

export async function startFromHome(page: Page, game = "Flip Seven") {
  await manualTable(page, game);
  await page.getByRole("button", { name: "Lancer sur la table" }).click();
}

export async function resumeMatch(page: Page) {
  await page
    .getByRole("button", { name: "Reprendre la partie", exact: true })
    .click();
}
