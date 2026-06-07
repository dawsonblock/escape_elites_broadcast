# Deployment v13

## Preflight

```bash
npm install
npm run preflight
npx playwright install chromium
npm run test
```

## Release report

```bash
npm run release:report
```

Outputs:

- `release/release-report.json`
- `release/release-report.md`

## GitHub CI

v13 keeps:

```text
.github/workflows/ci.yml
```

It runs preflight and Playwright tests.

## Vercel

```bash
vercel deploy
```

Vercel settings:

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

## itch.io

```bash
npm run build
npm run release:zip
```

## Playtest exports

- `D`: diagnostics JSON
- `X`: telemetry JSON
- `Y`: feedback JSON
- `Z`: full playtest bundle JSON
