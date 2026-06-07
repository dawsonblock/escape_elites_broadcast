#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const levelsDir = path.join(root, "public", "levels");
const manifestPath = path.join(levelsDir, "manifest.json");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function props(entity) {
  const out = {};
  for (const p of entity.properties ?? []) out[p.name] = p.value;
  return out;
}

function objects(map, type) {
  return map.layers
    .filter(layer => layer.type === "objectgroup")
    .flatMap(layer => layer.objects ?? [])
    .filter(object => !type || object.type === type);
}

function validateMap(file, map) {
  const errors = [];
  const mapProps = props(map);

  if (!mapProps.id) errors.push("missing map property: id");
  if (!mapProps.name) errors.push("missing map property: name");
  if (!Number.isFinite(map.width) || !Number.isFinite(map.height)) errors.push("invalid map dimensions");
  if (!Number.isFinite(map.tilewidth) || !Number.isFinite(map.tileheight)) errors.push("invalid tile dimensions");

  const spawn = objects(map, "spawn");
  const tower = objects(map, "tower");
  const relay = objects(map, "relay");
  const evidence = objects(map, "evidence");
  const terminals = objects(map, "terminal");
  const drones = objects(map, "drone");

  if (spawn.length !== 1) errors.push(`expected exactly one spawn, got ${spawn.length}`);
  if (tower.length < 1) errors.push("missing tower");
  if (relay.length !== 1) errors.push(`expected exactly one relay, got ${relay.length}`);
  if (evidence.length < 1) errors.push("expected at least one evidence object");
  if (terminals.length < 1) errors.push("expected at least one terminal");

  for (const layer of map.layers) {
    if (layer.type === "tilelayer") {
      const expected = layer.width * layer.height;
      if (!Array.isArray(layer.data) || layer.data.length !== expected) {
        errors.push(`tile layer ${layer.name} data length mismatch`);
      }
    }
  }

  const seenDoors = new Set();
  for (const door of objects(map, "door")) {
    const p = props(door);
    if (!p.id) errors.push(`door ${door.name ?? door.id} missing id property`);
    if (!p.requiredKey) errors.push(`door ${door.name ?? door.id} missing requiredKey property`);
    if (!p.label) errors.push(`door ${door.name ?? door.id} missing label property`);
    if (seenDoors.has(p.id)) errors.push(`duplicate door id ${p.id}`);
    seenDoors.add(p.id);
  }

  const seenTerminals = new Set();
  for (const terminal of terminals) {
    const p = props(terminal);
    if (!p.id) errors.push(`terminal ${terminal.name ?? terminal.id} missing id property`);
    if (!p.title) errors.push(`terminal ${terminal.name ?? terminal.id} missing title property`);
    if (!p.grantsKey) errors.push(`terminal ${terminal.name ?? terminal.id} missing grantsKey property`);
    if (seenTerminals.has(p.id)) errors.push(`duplicate terminal id ${p.id}`);
    seenTerminals.add(p.id);
  }

  for (const drone of drones) {
    const p = props(drone);
    const points = String(p.path ?? "").split(";").filter(Boolean);
    if (points.length < 2) errors.push(`drone ${drone.name ?? drone.id} path needs at least 2 points`);
  }

  return errors.map(error => `${path.basename(file)}: ${error}`);
}

const manifest = readJson(manifestPath);
const errors = [];

if (!manifest.startLevelId) errors.push("manifest: missing startLevelId");
if (!Array.isArray(manifest.levels) || manifest.levels.length === 0) errors.push("manifest: levels must be non-empty");

const ids = new Set();
for (const level of manifest.levels ?? []) {
  if (!level.id) errors.push("manifest: level missing id");
  if (!level.name) errors.push(`manifest: level ${level.id ?? "unknown"} missing name`);
  if (!level.url) errors.push(`manifest: level ${level.id ?? "unknown"} missing url`);
  if (ids.has(level.id)) errors.push(`manifest: duplicate level id ${level.id}`);
  ids.add(level.id);

  const relative = level.url.replace(/^\/levels\//, "");
  const file = path.join(levelsDir, relative);
  if (!fs.existsSync(file)) {
    errors.push(`manifest: referenced file does not exist: ${level.url}`);
    continue;
  }

  const map = readJson(file);
  errors.push(...validateMap(file, map));
}

if (manifest.startLevelId && !ids.has(manifest.startLevelId)) errors.push(`manifest: startLevelId not found: ${manifest.startLevelId}`);

if (errors.length) {
  console.error("Level validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Level validation passed: ${manifest.levels.length} levels`);
