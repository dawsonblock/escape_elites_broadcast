import type { GameState, Level, Rect } from "../core/types";

export type ObjectiveKind =
  | "collect_evidence"
  | "breach_archive"
  | "breach_security"
  | "hack_relay"
  | "broadcast"
  | "complete";

export interface ObjectiveState {
  kind: ObjectiveKind;
  text: string;
  target: Rect | { x: number; y: number } | null;
}

export function getObjective(level: Level, state: GameState): ObjectiveState {
  if (state.mode === "title") {
    return { kind: "collect_evidence", text: "Press Enter / Space / gamepad A to start.", target: null };
  }

  if (state.mode === "paused") {
    return { kind: "collect_evidence", text: "Paused. Press Esc / P to resume.", target: null };
  }

  if (state.mode === "transition") {
    return { kind: "complete", text: "Loading next district.", target: null };
  }

  if (state.mode === "win") {
    return {
      kind: "complete",
      text: level.nextLevelId ? "Broadcast complete. Press Enter to continue." : "Final broadcast complete. Press R to replay.",
      target: null
    };
  }

  if (state.mode === "gameover") {
    return { kind: "complete", text: "Captured. Press R or Enter to restart.", target: null };
  }

  if (state.evidenceTaken.size < level.evidence.length) {
    const remaining = level.evidence.filter(e => !state.evidenceTaken.has(e.id));
    remaining.sort((a, b) => distance(state.player, a) - distance(state.player, b));
    return {
      kind: "collect_evidence",
      text: `Collect evidence files: ${state.evidenceTaken.size}/${level.evidence.length}.`,
      target: remaining[0] ?? null
    };
  }

  if (!state.keysOwned.has("archive")) {
    return {
      kind: "breach_archive",
      text: "Breach the Archive Terminal.",
      target: level.terminals.find(t => t.id === "archive") ?? null
    };
  }

  if (!state.keysOwned.has("relay")) {
    return {
      kind: "breach_security",
      text: "Breach the Security Terminal.",
      target: level.terminals.find(t => t.id === "security") ?? null
    };
  }

  if (!state.relayHacked) {
    return {
      kind: "hack_relay",
      text: "Reach the relay terminal and hold use to hack it.",
      target: level.terminal
    };
  }

  return {
    kind: "broadcast",
    text: "Return to the broadcast tower and transmit the package.",
    target: { x: level.tower.x + level.tower.w / 2, y: level.tower.y + level.tower.h / 2 }
  };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
