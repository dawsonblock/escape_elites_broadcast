#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const required = [
  "README.md",
  "CHANGELOG.md",
  "docs/DEPLOYMENT.md",
  "docs/RELEASE_CHECKLIST.md",
  "docs/CODE_HEALTH.md",
  "docs/PLAYTEST_CHECKLIST.md",
  "docs/PLAYTEST_ISSUE_TEMPLATE.md",
  "docs/ART_DIRECTION.md",
  "docs/SOUND_PLAN.md"
];

const errors = [];

for (const file of required) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) {
    errors.push(`missing ${file}`);
    continue;
  }
  const text = fs.readFileSync(full, "utf8").trim();
  if (text.length < 80) errors.push(`${file} is too thin`);
}

const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
for (const marker of ["npm run preflight", "Export full playtest bundle", "Hard truth"]) {
  if (!readme.includes(marker)) errors.push(`README missing marker: ${marker}`);
}

if (errors.length) {
  console.error("Docs audit failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Docs audit passed");
