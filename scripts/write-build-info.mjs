#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

let commit = "unknown";
try {
  commit = execSync("git rev-parse --short HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
} catch {
  commit = "local";
}

const info = {
  name: pkg.name,
  version: pkg.version,
  commit,
  builtAt: new Date().toISOString()
};

fs.writeFileSync(path.join(root, "public", "build-info.json"), JSON.stringify(info, null, 2));
console.log(`Wrote public/build-info.json for ${info.name}@${info.version}`);
