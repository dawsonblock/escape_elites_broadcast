import type { GameSettings, Level, LevelManifest, GameState } from "../core/types";
import type { TelemetrySnapshot } from "./Telemetry";
import type { FeedbackPayload } from "./Feedback";
import type { SavePayload } from "./SaveSlots";
import { downloadJson } from "./ExportBundle";

export interface DiagnosticsPayload {
  version: 11;
  exportedAt: number;
  userAgent: string;
  viewport: { width: number; height: number };
  devicePixelRatio: number;
  localStorageAvailable: boolean;
  currentLevel: {
    id: string;
    name: string;
    evidenceTotal: number;
    terminals: number;
    drones: number;
  };
  state: {
    mode: string;
    sessionSeconds: number;
    evidenceCollected: number;
    keysOwned: number;
    suspicion: number;
    signal: number;
    relayHacked: boolean;
  };
  settings: GameSettings;
  manifest: LevelManifest;
  telemetry: TelemetrySnapshot;
  feedback: FeedbackPayload[];
  saves: Array<SavePayload | null>;
}

export function buildDiagnostics(payload: {
  level: Level;
  state: GameState;
  settings: GameSettings;
  manifest: LevelManifest;
  telemetry: TelemetrySnapshot;
  feedback: FeedbackPayload[];
  saves: Array<SavePayload | null>;
}): DiagnosticsPayload {
  return {
    version: 11,
    exportedAt: Date.now(),
    userAgent: navigator.userAgent,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    devicePixelRatio: window.devicePixelRatio || 1,
    localStorageAvailable: canUseLocalStorage(),
    currentLevel: {
      id: payload.level.id,
      name: payload.level.name,
      evidenceTotal: payload.level.evidence.length,
      terminals: payload.level.terminals.length,
      drones: payload.level.drones.length
    },
    state: {
      mode: payload.state.mode,
      sessionSeconds: Math.round(payload.state.sessionTime),
      evidenceCollected: payload.state.evidenceTaken.size,
      keysOwned: payload.state.keysOwned.size,
      suspicion: Math.round(payload.state.suspicion),
      signal: Math.round(payload.state.signal),
      relayHacked: payload.state.relayHacked
    },
    settings: payload.settings,
    manifest: payload.manifest,
    telemetry: payload.telemetry,
    feedback: payload.feedback,
    saves: payload.saves
  };
}

export function downloadDiagnostics(payload: DiagnosticsPayload): void {
  downloadJson(
    `escape-elites-diagnostics-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    payload
  );
}

function canUseLocalStorage(): boolean {
  try {
    const key = "__escape_elites_storage_test__";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
