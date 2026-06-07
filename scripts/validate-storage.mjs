#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const files = {
  keys: "src/systems/StorageKeys.ts",
  settings: "src/systems/Settings.ts",
  telemetry: "src/systems/Telemetry.ts",
  feedback: "src/systems/Feedback.ts",
  saves: "src/systems/SaveSlots.ts",
  persistence: "src/systems/PersistenceController.ts"
};

const errors = [];
const read = file => fs.readFileSync(path.join(root, file), "utf8");

for (const [name, file] of Object.entries(files)) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`missing ${name}: ${file}`);
}

const keys = read(files.keys);
if (!keys.includes("STORAGE_VERSION = 11")) errors.push("Storage version should remain 11 for v12 to avoid breaking v11 saves accidentally.");
for (const marker of ["settings", "telemetry", "feedback", "saveSlot"]) {
  if (!keys.includes(marker)) errors.push(`StorageKeys missing ${marker}`);
}

for (const file of [files.settings, files.telemetry, files.feedback, files.saves]) {
  const text = read(file);
  if (!text.includes("StorageKeys")) errors.push(`${file} should use StorageKeys`);
}

const saves = read(files.saves);
if (!saves.includes("isValidSlot")) errors.push("SaveSlots should validate slots");
if (!saves.includes("clearAll")) errors.push("SaveSlots should expose clearAll");

const persistence = read(files.persistence);
for (const marker of ["exportPlaytestBundle", "exportDiagnostics", "clearAllLocalData"]) {
  if (!persistence.includes(marker)) errors.push(`PersistenceController missing ${marker}`);
}

if (errors.length) {
  console.error("Storage validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Storage validation passed");
