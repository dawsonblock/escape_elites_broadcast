import type { Level, LevelManifest } from "../core/types";

export interface LevelStats {
  totalLevels: number;
  totalEvidence: number;
  totalTerminals: number;
  totalDrones: number;
  totalDoors: number;
}

export function summarizeLevels(levels: Level[]): LevelStats {
  return levels.reduce<LevelStats>((acc, level) => {
    acc.totalLevels += 1;
    acc.totalEvidence += level.evidence.length;
    acc.totalTerminals += level.terminals.length;
    acc.totalDrones += level.drones.length;
    acc.totalDoors += level.doors.length;
    return acc;
  }, {
    totalLevels: 0,
    totalEvidence: 0,
    totalTerminals: 0,
    totalDrones: 0,
    totalDoors: 0
  });
}

export function manifestLevelIds(manifest: LevelManifest): string[] {
  return manifest.levels.map(level => level.id);
}
