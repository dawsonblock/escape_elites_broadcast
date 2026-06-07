# itch.io Guide

## Build

```bash
npm install
npm run build
```

## Package

Zip the contents of `dist`, not the project root.

The zip should contain:

- `index.html`
- `assets/`
- any Vite output files

## itch.io settings

- Kind of project: HTML
- Upload: zipped `dist`
- This file will be played in the browser
- Viewport dimensions: 960 x 540 or responsive
- Enable fullscreen button

## Page copy

Short pitch:

> A top-down stealth puzzle demo where you collect evidence, breach terminals, avoid surveillance drones, and broadcast the leak.

Controls:

- WASD/arrows to move
- Shift to sneak
- E/Space to use
- Esc/P for menu
