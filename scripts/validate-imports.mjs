#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "src");
const importRe = /import\s+(?:type\s+)?(?:[^"']+\s+from\s+)?["']([^"']+)["']/g;
const errors = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && full.endsWith(".ts")) checkFile(full);
  }
}

function checkFile(file) {
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(importRe)) {
    const spec = match[1];
    if (!spec.startsWith(".")) continue;
    const base = path.resolve(path.dirname(file), spec);
    const candidates = [base, `${base}.ts`, path.join(base, "index.ts")];
    if (!candidates.some(candidate => fs.existsSync(candidate))) {
      errors.push(`${path.relative(root, file)} -> ${spec}`);
    }
  }
}

walk(src);

if (errors.length) {
  console.error("Import validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Import validation passed");
