# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> playtest tools include clear all local data
- Location: tests/smoke.spec.ts:64:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('text=Playtest Tools')

```

# Page snapshot

```yaml
- main [ref=e2]:
  - generic "Escape the Elites game canvas" [ref=e4]
  - complementary [ref=e5]:
    - 'heading "Escape the Elites: The Broadcast" [level=1] [ref=e6]':
      - text: "Escape the Elites:"
      - text: The Broadcast
    - paragraph [ref=e7]: Release candidate v13
    - generic [ref=e8]:
      - generic [ref=e9]: Level
      - generic [ref=e10]: Tutorial 00 — Safehouse Exit
    - generic [ref=e11]:
      - generic [ref=e12]: Evidence
      - generic [ref=e13]: 0 / 2
    - generic [ref=e14]:
      - generic [ref=e15]: Access Keys
      - generic [ref=e16]: 0 / 2
    - generic [ref=e17]:
      - generic [ref=e18]: Signal
      - generic [ref=e19]: 0%
    - generic [ref=e20]: Suspicion
    - generic [ref=e22]: Relay Hack
    - generic [ref=e24]:
      - strong [ref=e25]: Objective
      - paragraph [ref=e26]: Press Enter / Space / gamepad A to start.
    - generic [ref=e27]:
      - strong [ref=e28]: Tutorial
      - paragraph [ref=e29]: Press Enter to start.
    - generic [ref=e30]:
      - strong [ref=e31]: Controls
      - paragraph [ref=e32]: "Move: WASD / arrows / left stick"
      - paragraph [ref=e33]: "Sneak: Shift / gamepad trigger"
      - paragraph [ref=e34]: "Use: E / Space / gamepad A"
      - paragraph [ref=e35]: "Menu: Esc / P"
      - paragraph [ref=e36]: "Save: F5 Load: F9"
      - paragraph [ref=e37]: "Settings: O Level Select: L Feedback: B Telemetry: X Feedback: Y Bundle: Z Diagnostics: D"
    - status [ref=e38]: Start the broadcast run.
    - generic [ref=e39]:
      - strong [ref=e40]: v6 upgrades
      - paragraph [ref=e41]: Gameplay constants, tutorial system, release reports, stronger audits.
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
  26 |   await expect(page.locator("#screenTitle")).toHaveText("Level Select");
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
> 68 |   await page.locator("text=Playtest Tools").click();
     |                                             ^ Error: locator.click: Test timeout of 30000ms exceeded.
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