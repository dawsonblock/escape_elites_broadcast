#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const required = [
  "README.md",
  "docs/DEPLOYMENT.md",
  "docs/RELEASE_CHECKLIST.md",
  "docs/CODE_HEALTH.md",
  "public/build-info.json",
  "src/systems/ObjectiveSystem.ts",
  "src/systems/StorageKeys.ts",
  "src/systems/Diagnostics.ts",
  "src/systems/PersistenceController.ts",
  "src/systems/StorageKeys.ts",
  "src/systems/ExportBundle.ts",
  "scripts/audit-docs.mjs",
  "scripts/generate-release-report.mjs",
  "src/systems/LevelStats.ts",
  "src/systems/TutorialSystem.ts",
  "src/config/GameplayConfig.ts",
  "scripts/validate-levels.mjs",
  "scripts/validate-imports.mjs",
  "scripts/run-unit-tests.mjs",
  "scripts/write-build-info.mjs"
];

const errors = [];

for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`missing required file: ${file}`);
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
for (const script of ["preflight", "validate:imports", "validate:levels", "test:unit", "write:build-info", "audit:project", "validate:storage", "audit:complexity", "audit:docs", "release:report"]) {
  if (!pkg.scripts?.[script]) errors.push(`missing package script: ${script}`);
}

const game = fs.readFileSync(path.join(root, "src", "game", "Game.ts"), "utf8");
for (const marker of ["exportPlaytestBundle", "exportDiagnostics", "openPlaytestMenu"]) {
  if (!game.includes(marker)) errors.push(`Game.ts missing ${marker}`);
}

const storage = fs.readFileSync(path.join(root, "src", "systems", "StorageKeys.ts"), "utf8");
if (!storage.includes("STORAGE_VERSION = 11")) errors.push("StorageKeys must be version 11");

if (errors.length) {
  console.error("Project audit failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Project audit passed");
