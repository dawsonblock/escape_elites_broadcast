import { expect, test } from "@playwright/test";

test("game boots from title into gameplay", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game")).toBeVisible();
  await expect(page.locator("text=Escape the Elites")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#objectiveText")).toContainText(/Collect evidence|Breach|Reach|Return/);
  await expect(page.locator("#levelName")).not.toHaveText("—");
});

test("settings and feedback menus open", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("O");
  await expect(page.locator("#screenTitle")).toHaveText("Settings");
  await page.locator("#screenClose").click();
  await page.keyboard.press("B");
  await expect(page.locator("#screenTitle")).toHaveText("Feedback");
});

test("level select opens with tutorial level", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("L");
  await expect(page.locator("#screenTitle")).toHaveText("Level Select");
  await expect(page.locator("text=Tutorial 00")).toBeVisible();
});

test("feedback export key does not crash", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Y");
  await expect(page.locator("#game")).toBeVisible();
});

test("playtest tools menu opens from pause menu", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await page.locator("text=Playtest Tools").click();
  await expect(page.locator("#screenTitle")).toHaveText("Playtest Tools");
});

test("bundle export key does not crash", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Z");
  await expect(page.locator("#game")).toBeVisible();
});

test("build info endpoint exists", async ({ page }) => {
  const response = await page.goto("/build-info.json");
  expect(response?.ok()).toBeTruthy();
});

test("diagnostics export key does not crash", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("D");
  await expect(page.locator("#game")).toBeVisible();
});

test("playtest tools include clear all local data", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await page.locator("text=Playtest Tools").click();
  await expect(page.locator("text=Clear ALL Local Data")).toBeVisible();
});

test("game still boots after v13 hardening", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#tutorialText")).toContainText(/Training district|Move|Avoid|Collect|Return/);
});
