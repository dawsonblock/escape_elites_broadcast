import type { GameState, Level } from "../core/types";

export interface CompletionSummary {
  levelId: string;
  levelName: string;
  sessionSeconds: number;
  evidenceCollected: number;
  evidenceTotal: number;
  suspicion: number;
  signal: number;
  keysOwned: number;
  cleanRun: boolean;
}

export function buildCompletionSummary(level: Level, state: GameState): CompletionSummary {
  return {
    levelId: level.id,
    levelName: level.name,
    sessionSeconds: Math.round(state.sessionTime),
    evidenceCollected: state.evidenceTaken.size,
    evidenceTotal: level.evidence.length,
    suspicion: Math.round(state.suspicion),
    signal: Math.round(state.signal),
    keysOwned: state.keysOwned.size,
    cleanRun: state.suspicion < 35 && state.evidenceTaken.size === level.evidence.length
  };
}

export function formatCompletionSummary(summary: CompletionSummary): string {
  const clean = summary.cleanRun ? "Clean run: yes" : "Clean run: no";
  return [
    `${summary.levelName} complete.`,
    `Time: ${summary.sessionSeconds}s`,
    `Evidence: ${summary.evidenceCollected}/${summary.evidenceTotal}`,
    `Signal: ${summary.signal}%`,
    `Suspicion: ${summary.suspicion}%`,
    clean
  ].join("\\n");
}
