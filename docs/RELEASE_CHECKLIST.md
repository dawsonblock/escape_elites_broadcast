# Public Demo Release Checklist v13

## Required commands

```bash
npm install
npm run preflight
npx playwright install chromium
npm run test
```

## Generated files

After preflight, check:

- `release/release-report.json`
- `release/release-report.md`

## Manual checks

- Complete Tutorial 00.
- Complete District 01.
- Complete District 02.
- Open pause menu.
- Open playtest tools.
- Export diagnostics with D.
- Export telemetry with X.
- Export feedback with Y.
- Export full bundle with Z.
- Clear all local data from playtest tools.
- Save and load a slot.
- Confirm level select works.
- Confirm settings persist after refresh.
- Confirm `/build-info.json` loads.

## Release decision

Release only if Tutorial 00 is clear without explanation.
