import { test, expect } from "@playwright/test";
import { manualTable, resumeMatch, startFromHome } from "./navigation";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  page.on("dialog", (d) => d.accept());
});
test("Saisie libre, correction, reprise, égalité puis victoire", async ({
  page: p,
}) => {
  const seat = (n: number) => p.locator(".seat").nth(n);
  const score = async (n: number, v: number) => {
    await seat(n).click();
    await p.locator(".score").fill(String(v));
    await p.locator(".score").press("Enter");
  };
  await startFromHome(p);
  await score(3, 180);
  await score(3, 200);
  await expect(seat(3)).toContainText("200");
  await seat(1).click();
  await p.getByText(/Bust/).click();
  await seat(0).click();
  await p.locator(".score").fill("200");
  await p.reload();
  await resumeMatch(p);
  await seat(0).click();
  await expect(p.locator(".score")).toHaveValue("200");
  await p.locator(".score").press("Enter");
  await expect(p.getByText("Valider la manche")).toHaveCount(0);
  await score(2, 0);
  await p.getByText("Valider la manche").click();
  await expect(p.locator("h1")).toHaveText("Manche 2");
  await p.getByText("Manches", { exact: true }).click();
  await p.locator("summary").click();
  await p.locator("details button").first().click();
  await p.locator(".score").fill("190");
  await p.locator(".score").press("Enter");
  await p.getByLabel("Fermer").click();
  await expect(seat(0)).toContainText("190");
  await p.getByLabel("Annuler", { exact: true }).click();
  await expect(seat(0)).toContainText("200");
  for (const i of [1, 2, 0, 3]) await score(i, i);
  await p.getByText("Valider la manche").click();
  await expect(p.locator(".win")).toContainText("Joueur 4 gagne");
  await p.getByRole("dialog").getByText("Rejouer", { exact: true }).click();
  await expect(seat(3)).toContainText("0 pts");
});
test("Profil, ordre tactile et jeu personnalisé", async ({ page: p }) => {
  await manualTable(p);
  await p.locator(".seat").first().click();
  await p.getByLabel("Prénom").fill("Léa");
  await p.getByRole("checkbox").check();
  await p.getByText("Avancer").click();
  await expect(p.locator(".seat").nth(1)).toContainText("Léa");
  await p.getByText("Créer un jeu").click();
  await p.getByLabel("Nom du jeu").fill("Petits dés");
  await p.getByText("Règles avancées").click();
  await p.getByLabel("Scores négatifs autorisés").check();
  await p.getByText("Enregistrer le jeu").click();
  await p.getByText(/Petits dés/).click();
  await p.reload();
  await p.getByRole("button", { name: /Tous les jeux/ }).click();
  await p.getByRole("dialog").getByText("Petits dés", { exact: true }).click();
  await p.getByRole("button", { name: "Configurer sur la table" }).click();
  await expect(p.locator(".title")).toContainText("Petits dés");
  await p.getByText("Liste", { exact: true }).click();
  await p.getByText("Lancer sur la table").click();
  await p.locator(".seat").nth(1).click();
  await p.locator(".score").fill("-5");
  await p.getByText("Valider", { exact: true }).click();
  await expect(p.locator(".seat").filter({ hasText: "Léa" })).toContainText(
    "-5 pts",
  );
});
test("Hors connexion après installation du service worker", async ({
  page,
  context,
}) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await startFromHome(page);
  await context.setOffline(true);
  await page.reload();
  await resumeMatch(page);
  await expect(page.locator(".seat")).toHaveCount(4);
  await page.locator(".seat").first().click();
  await page.getByText(/Bust/).click();
  await expect(page.locator(".done")).toHaveText("0");
});

test("Transfert JSON et reprise de la partie", async ({ page: p }, info) => {
  await startFromHome(p);
  await p.locator(".seat").nth(2).click();
  await p.locator(".score").fill("87");
  await p.locator(".score").press("Enter");
  await p.getByLabel("Paramètres").click();
  const download = p.waitForEvent("download");
  await p.getByText("Exporter les données").click();
  const path = info.outputPath("backup.json");
  await (await download).saveAs(path);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.getByLabel("Paramètres").click();
  await p.locator("input[type=file]").setInputFiles(path);
  await resumeMatch(p);
  await expect(p.locator(".seat").nth(2)).toContainText("87 pts");
});
