#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const dist = path.join(root, "dist");
const outDir = path.join(root, "release");
const outZip = path.join(outDir, "escape-elites-broadcast-v9-dist.zip");

if (!fs.existsSync(dist)) {
  console.error("dist does not exist. Run npm run build first.");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

try {
  fs.rmSync(outZip, { force: true });
  execFileSync("zip", ["-r", outZip, "."], { cwd: dist, stdio: "inherit" });
  console.log(`Created ${outZip}`);
} catch {
  console.error("Could not create zip with system zip command. Manually zip the contents of dist.");
  process.exit(1);
}
