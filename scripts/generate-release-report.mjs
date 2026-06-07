#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(root, "public/levels/manifest.json"), "utf8"));

function readMap(url) {
  const rel = url.replace(/^\/levels\//, "");
  return JSON.parse(fs.readFileSync(path.join(root, "public/levels", rel), "utf8"));
}

function objects(map, type) {
  return map.layers
    .filter(layer => layer.type === "objectgroup")
    .flatMap(layer => layer.objects ?? [])
    .filter(object => !type || object.type === type);
}

const levelRows = manifest.levels.map(level => {
  const map = readMap(level.url);
  return {
    id: level.id,
    name: level.name,
    evidence: objects(map, "evidence").length,
    terminals: objects(map, "terminal").length,
    drones: objects(map, "drone").length,
    doors: objects(map, "door").length
  };
});

const report = {
  generatedAt: new Date().toISOString(),
  package: {
    name: pkg.name,
    version: pkg.version
  },
  levels: levelRows,
  totals: levelRows.reduce((acc, row) => {
    acc.levels += 1;
    acc.evidence += row.evidence;
    acc.terminals += row.terminals;
    acc.drones += row.drones;
    acc.doors += row.doors;
    return acc;
  }, { levels: 0, evidence: 0, terminals: 0, drones: 0, doors: 0 }),
  scripts: Object.keys(pkg.scripts ?? {}).sort()
};

const outDir = path.join(root, "release");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "release-report.json"), JSON.stringify(report, null, 2));

const markdown = [
  `# Release Report`,
  ``,
  `Package: ${pkg.name}@${pkg.version}`,
  `Generated: ${report.generatedAt}`,
  ``,
  `## Level Summary`,
  ``,
  `| Level | Evidence | Terminals | Drones | Doors |`,
  `|---|---:|---:|---:|---:|`,
  ...levelRows.map(row => `| ${row.name} | ${row.evidence} | ${row.terminals} | ${row.drones} | ${row.doors} |`),
  ``,
  `## Totals`,
  ``,
  `- Levels: ${report.totals.levels}`,
  `- Evidence: ${report.totals.evidence}`,
  `- Terminals: ${report.totals.terminals}`,
  `- Drones: ${report.totals.drones}`,
  `- Doors: ${report.totals.doors}`,
  ``
].join("\n");

fs.writeFileSync(path.join(outDir, "release-report.md"), markdown);
console.log("Release report generated in release/");
