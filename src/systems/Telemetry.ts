import type { GameState, Level } from "../core/types";

import { StorageKeys } from "./StorageKeys";

export interface TelemetryEvent {
  t: number;
  type: string;
  levelId: string;
  detail?: Record<string, unknown>;
}

export interface TelemetrySnapshot {
  version: 9;
  exportedAt: number;
  events: TelemetryEvent[];
  summary: {
    totalEvents: number;
    deaths: number;
    evidenceCollected: number;
    hacksSolved: number;
    hacksFailed: number;
    levelsCompleted: number;
    lastLevelId: string | null;
  };
}

export class Telemetry {
  private events: TelemetryEvent[] = [];

  constructor() {
    this.load();
  }

  record(type: string, level: Level, state: GameState, detail: Record<string, unknown> = {}): void {
    this.events.push({
      t: Date.now(),
      type,
      levelId: level.id,
      detail: {
        suspicion: Math.round(state.suspicion),
        signal: Math.round(state.signal),
        evidence: state.evidenceTaken.size,
        ...detail
      }
    });

    if (this.events.length > 500) this.events.shift();
    this.save();
  }

  exportSnapshot(): TelemetrySnapshot {
    const deaths = this.events.filter(e => e.type === "death").length;
    const evidenceCollected = this.events.filter(e => e.type === "evidence_collected").length;
    const hacksSolved = this.events.filter(e => e.type === "hack_solved").length;
    const hacksFailed = this.events.filter(e => e.type === "hack_failed").length;
    const levelsCompleted = this.events.filter(e => e.type === "level_complete").length;
    const last = this.events.at(-1);

    return {
      version: 9,
      exportedAt: Date.now(),
      events: [...this.events],
      summary: {
        totalEvents: this.events.length,
        deaths,
        evidenceCollected,
        hacksSolved,
        hacksFailed,
        levelsCompleted,
        lastLevelId: last?.levelId ?? null
      }
    };
  }

  download(): void {
    const snapshot = this.exportSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `escape-elites-playtest-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  clear(): void {
    this.events = [];
    this.save();
  }

  private save(): void {
    localStorage.setItem(StorageKeys.telemetry, JSON.stringify(this.events));
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(StorageKeys.telemetry);
      if (!raw) return;
      this.events = JSON.parse(raw) as TelemetryEvent[];
    } catch {
      this.events = [];
    }
  }
}
