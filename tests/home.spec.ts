import { expect, test } from "@playwright/test";
import { resumeMatch, startFromHome } from "./navigation";

const papayou = {
  id: "community:242e4e73-765c-44b4-9d01-c6a58f8ad8fe",
  name: "Papayou",
  icon: "🎲",
  color: "#e63b7a",
  min: null,
  max: null,
  low: true,
  negative: false,
  ties: true,
  quick: [],
  bonus: 0,
  penalty: 0,
  target: null,
  limit: 5,
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((game) => {
    localStorage.setItem("tour-de-table-catalog-v1", JSON.stringify([game]));
  }, papayou);
  const { id, ...rules } = papayou;
  await page.route("**/rest/v1/rpc/community_list", (route) =>
    route.fulfill({
      json: [{ game_id: id.slice("community:".length), rules }],
    }),
  );
  await page.goto("./");
});

test("Accueil sans partie, catalogue ordonné et choix direct", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: "Place au jeu." }),
  ).toBeVisible();
  await expect(page.locator(".board,.roster,.home-hero-active")).toHaveCount(0);
  await expect(page.locator(".home-game-label strong")).toHaveText([
    "Flip Seven",
    "Skull King",
    "Papayou",
  ]);
  await page.getByRole("button", { name: /Papayou/ }).click();
  const wizard = page.getByRole("dialog", { name: "Nouvelle partie" });
  await expect(wizard.getByRole("button", { name: "Papayou" })).toBeVisible();
  await wizard.getByRole("button", { name: "Saisir les prénoms" }).click();
  await wizard.getByLabel("Prénom 1").fill("Alice");
  await wizard.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(page.locator(".title")).toContainText("Papayou");
  await expect(page.getByRole("status")).toContainText("0 / 250");
});

test("Retour à l’accueil, score conservé et reprise après réouverture hors ligne", async ({
  page,
  context,
}) => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await startFromHome(page);
  await page.locator(".seat").first().click();
  await page.locator(".score").fill("34");
  await page.locator(".score").press("Enter");
  await page
    .getByRole("button", { name: "Tour de Table", exact: true })
    .click();
  await expect(page.getByText("Partie en cours")).toBeVisible();
  await expect(page.getByText("34 / 200 pts")).toBeVisible();
  await page.getByLabel("Historique", { exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Historique" })).toBeVisible();
  await page.getByLabel("Fermer").click();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Reprendre la partie" }),
  ).toBeVisible();
  const artwork = page.locator(".home-hero-picture");
  const imageAvailable = await artwork.evaluate(async (el) => {
    const url =
      getComputedStyle(el).backgroundImage.match(/url\("(.*)"\)/)?.[1];
    if (!url) return false;
    const response = await fetch(url);
    return (
      response.ok && response.headers.get("content-type")?.includes("image/")
    );
  });
  expect(imageAvailable).toBe(true);
  await resumeMatch(page);
  await expect(page.locator(".seat").first()).toContainText("34 pts");
});

test("Accueil lisible du petit téléphone à l’ordinateur, en clair et sombre", async ({
  page,
}) => {
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 900],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".home-hero h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
  }
  await page.getByLabel("Paramètres").click();
  await page.getByLabel("Apparence").selectOption("sombre");
  await page.getByLabel("Fermer").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".app")).toHaveAttribute("data-theme", "sombre");
  await startFromHome(page);
  await page
    .getByRole("button", { name: "Tour de Table", exact: true })
    .click();
  await page.screenshot({
    path: "test-results/home-resume-dark.png",
    fullPage: true,
  });
});
