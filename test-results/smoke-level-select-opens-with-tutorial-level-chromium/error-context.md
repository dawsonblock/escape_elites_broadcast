# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> level select opens with tutorial level
- Location: tests/smoke.spec.ts:22:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  locator('#screenTitle')
Expected: "Level Select"
Received: "Menu"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#screenTitle')
    14 × locator resolved to <h2 id="screenTitle">Menu</h2>
       - unexpected value "Menu"

```

```yaml
- main:
  - complementary:
    - 'heading "Escape the Elites: The Broadcast" [level=1]'
    - paragraph: Release candidate v13
    - text: Level Tutorial 00 — Safehouse Exit Evidence 0 / 2 Access Keys 0 / 2 Signal 0% Suspicion Relay Hack
    - strong: Objective
    - paragraph: Press Enter / Space / gamepad A to start.
    - strong: Tutorial
    - paragraph: Press Enter to start.
    - strong: Controls
    - paragraph: "Move: WASD / arrows / left stick"
    - paragraph: "Sneak: Shift / gamepad trigger"
    - paragraph: "Use: E / Space / gamepad A"
    - paragraph: "Menu: Esc / P"
    - paragraph: "Save: F5 Load: F9"
    - paragraph: "Settings: O Level Select: L Feedback: B Telemetry: X Feedback: Y Bundle: Z Diagnostics: D"
    - status: Start the broadcast run.
    - strong: v6 upgrades
    - paragraph: Gameplay constants, tutorial system, release reports, stronger audits.
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test("game boots from title into gameplay", async ({ page }) => {
  4  |   await page.goto("/");
  5  |   await expect(page.locator("#game")).toBeVisible();
  6  |   await expect(page.locator("text=Escape the Elites")).toBeVisible();
  7  |   await page.keyboard.press("Enter");
  8  |   await expect(page.locator("#objectiveText")).toContainText(/Collect evidence|Breach|Reach|Return/);
  9  |   await expect(page.locator("#levelName")).not.toHaveText("—");
  10 | });
  11 | 
  12 | test("settings and feedback menus open", async ({ page }) => {
  13 |   await page.goto("/");
  14 |   await page.keyboard.press("Enter");
  15 |   await page.keyboard.press("O");
  16 |   await expect(page.locator("#screenTitle")).toHaveText("Settings");
  17 |   await page.locator("#screenClose").click();
  18 |   await page.keyboard.press("B");
  19 |   await expect(page.locator("#screenTitle")).toHaveText("Feedback");
  20 | });
  21 | 
  22 | test("level select opens with tutorial level", async ({ page }) => {
  23 |   await page.goto("/");
  24 |   await page.keyboard.press("Enter");
  25 |   await page.keyboard.press("L");
> 26 |   await expect(page.locator("#screenTitle")).toHaveText("Level Select");
     |                                              ^ Error: expect(locator).toHaveText(expected) failed
  27 |   await expect(page.locator("text=Tutorial 00")).toBeVisible();
  28 | });
  29 | 
  30 | test("feedback export key does not crash", async ({ page }) => {
  31 |   await page.goto("/");
  32 |   await page.keyboard.press("Enter");
  33 |   await page.keyboard.press("Y");
  34 |   await expect(page.locator("#game")).toBeVisible();
  35 | });
  36 | 
  37 | test("playtest tools menu opens from pause menu", async ({ page }) => {
  38 |   await page.goto("/");
  39 |   await page.keyboard.press("Enter");
  40 |   await page.keyboard.press("Escape");
  41 |   await page.locator("text=Playtest Tools").click();
  42 |   await expect(page.locator("#screenTitle")).toHaveText("Playtest Tools");
  43 | });
  44 | 
  45 | test("bundle export key does not crash", async ({ page }) => {
  46 |   await page.goto("/");
  47 |   await page.keyboard.press("Enter");
  48 |   await page.keyboard.press("Z");
  49 |   await expect(page.locator("#game")).toBeVisible();
  50 | });
  51 | 
  52 | test("build info endpoint exists", async ({ page }) => {
  53 |   const response = await page.goto("/build-info.json");
  54 |   expect(response?.ok()).toBeTruthy();
  55 | });
  56 | 
  57 | test("diagnostics export key does not crash", async ({ page }) => {
  58 |   await page.goto("/");
  59 |   await page.keyboard.press("Enter");
  60 |   await page.keyboard.press("D");
  61 |   await expect(page.locator("#game")).toBeVisible();
  62 | });
  63 | 
  64 | test("playtest tools include clear all local data", async ({ page }) => {
  65 |   await page.goto("/");
  66 |   await page.keyboard.press("Enter");
  67 |   await page.keyboard.press("Escape");
  68 |   await page.locator("text=Playtest Tools").click();
  69 |   await expect(page.locator("text=Clear ALL Local Data")).toBeVisible();
  70 | });
  71 | 
  72 | test("game still boots after v13 hardening", async ({ page }) => {
  73 |   await page.goto("/");
  74 |   await expect(page.locator("#game")).toBeVisible();
  75 |   await page.keyboard.press("Enter");
  76 |   await expect(page.locator("#tutorialText")).toContainText(/Training district|Move|Avoid|Collect|Return/);
  77 | });
  78 | 
```