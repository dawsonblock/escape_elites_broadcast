#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "src");
const warnings = [];
const hardFailures = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && full.endsWith(".ts")) check(full);
  }
}

function check(file) {
  const rel = path.relative(root, file);
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/).length;

  if (lines > 650) warnings.push(`${rel} is ${lines} lines; refactor soon.`);
  if (lines > 900) hardFailures.push(`${rel} is ${lines} lines; too large for release candidate.`);

  const anyCount = (text.match(/\bany\b/g) ?? []).length;
  if (anyCount > 3) warnings.push(`${rel} uses 'any' ${anyCount} times.`);

  if (text.includes("console.log(")) warnings.push(`${rel} contains console.log; use console.info/warn/error intentionally.`);
}

walk(src);

if (warnings.length) {
  console.warn("Complexity warnings:");
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (hardFailures.length) {
  console.error("Complexity audit failed:");
  for (const failure of hardFailures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Complexity audit passed");
