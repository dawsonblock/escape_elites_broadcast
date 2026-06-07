# Escape the Elites: The Broadcast — v13 RC

v13 is a broad hardening upgrade across code organization, validation, and release packaging.

## Added in v13

- `GameplayConfig`
  - central player constants
  - interaction ranges
  - relay tuning
  - signal tuning
- `TutorialSystem`
  - tutorial progression extracted from `Game.ts`
- `LevelStats`
  - level summary helpers
- Release report generation:
  - `npm run release:report`
  - writes `release/release-report.json`
  - writes `release/release-report.md`
- Docs audit:
  - `npm run audit:docs`
- Stronger project audit
- Stronger unit validation
- Stronger preflight
- Updated release docs
- Version set to `1.0.0-rc.4`

## Run

```bash
npm install
npm run dev
```

## Full preflight

```bash
npm run preflight
```

## Individual validations

```bash
npm run validate:imports
npm run validate:levels
npm run validate:storage
npm run test:unit
npm run audit:project
npm run audit:complexity
npm run audit:docs
npm run release:report
```

## Browser tests

```bash
npx playwright install chromium
npm run test
```

## Controls

- Move: WASD / arrows / gamepad left stick
- Sneak: Shift / gamepad trigger
- Use: E / Space / gamepad A
- Menu: Esc / P
- Save: F5
- Load: F9
- Settings: O
- Level select: L
- Feedback: B
- Export diagnostics: D
- Export telemetry: X
- Export feedback: Y
- Export full playtest bundle: Z
- Restart: R

## Hard truth

This is now heavily hardened for a small browser demo. Further coding without playtest evidence is low-value. The next real upgrade must come from failed player sessions.
