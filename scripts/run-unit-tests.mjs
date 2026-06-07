#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function json(file) {
  return JSON.parse(read(file));
}

const manifest = json("public/levels/manifest.json");
assert(manifest.startLevelId === "tutorial_00", "manifest should start at tutorial_00");
assert(manifest.levels.length >= 3, "manifest should include tutorial plus two districts");

const renderer = read("src/render/Renderer.ts");
const hud = read("src/ui/Hud.ts");
assert(renderer.includes("getObjective(level, state)"), "Renderer should use ObjectiveSystem");
assert(hud.includes("getObjective(level, state).text"), "Hud should use ObjectiveSystem");

const objective = read("src/systems/ObjectiveSystem.ts");
for (const expected of ["collect_evidence", "breach_archive", "breach_security", "hack_relay", "broadcast"]) {
  assert(objective.includes(expected), `ObjectiveSystem missing ${expected}`);
}

const game = read("src/game/Game.ts");
assert(game.includes("exportPlaytestBundle"), "Game should support playtest bundle export");
assert(game.includes("screenMenu.hide();"), "Game should hide stale modal during resets/loads");

const buildInfo = read("src/systems/BuildInfo.ts");
assert(buildInfo.includes("loadBuildInfo"), "BuildInfo loader missing");


const storage = read("src/systems/StorageKeys.ts");
assert(storage.includes("STORAGE_VERSION = 11"), "Storage version should be 11");
assert(storage.includes("saveSlot"), "StorageKeys should define saveSlot");

const diagnostics = read("src/systems/Diagnostics.ts");
assert(diagnostics.includes("buildDiagnostics"), "Diagnostics builder missing");
assert(diagnostics.includes("downloadDiagnostics"), "Diagnostics downloader missing");

const saveSlots = read("src/systems/SaveSlots.ts");
assert(saveSlots.includes("isValidSlot"), "SaveSlots should validate slot ids");


const persistence = read("src/systems/PersistenceController.ts");
assert(persistence.includes("clearAllLocalData"), "PersistenceController should clear all local data");
assert(persistence.includes("exportDiagnostics"), "PersistenceController should export diagnostics");


const gameplayConfig = read("src/config/GameplayConfig.ts");
assert(gameplayConfig.includes("GameplayConfig"), "GameplayConfig missing");
assert(gameplayConfig.includes("relay"), "GameplayConfig should include relay tuning");

const tutorialSystem = read("src/systems/TutorialSystem.ts");
assert(tutorialSystem.includes("updateTutorialText"), "TutorialSystem should expose updateTutorialText");

const gameSource = read("src/game/Game.ts");
assert(gameSource.includes("GameplayConfig"), "Game should use GameplayConfig");
assert(gameSource.includes("updateTutorialText"), "Game should use TutorialSystem");

console.log("Unit validation passed");
