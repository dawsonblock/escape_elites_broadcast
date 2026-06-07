import type { GameSettings, GameState } from "../core/types";
import { isValidSlot, StorageKeys, STORAGE_VERSION } from "./StorageKeys";

export interface SavePayload {
  version: typeof STORAGE_VERSION;
  slot: number;
  timestamp: number;
  levelId: string;
  settings: GameSettings;
  player: { x: number; y: number };
  evidenceTaken: string[];
  keysOwned: string[];
  doorsOpen: string[];
  terminalSolved: string[];
  relayHacked: boolean;
  relayHackProgress: number;
  signal: number;
  suspicion: number;
}

export class SaveSlotStore {
  save(slot: number, state: GameState, settings: GameSettings): void {
    if (!isValidSlot(slot)) throw new Error(`Invalid save slot: ${slot}`);
    const payload: SavePayload = {
      version: STORAGE_VERSION,
      slot,
      timestamp: Date.now(),
      levelId: state.levelId,
      settings,
      player: { x: state.player.x, y: state.player.y },
      evidenceTaken: [...state.evidenceTaken],
      keysOwned: [...state.keysOwned],
      doorsOpen: [...state.doorsOpen],
      terminalSolved: [...state.terminalSolved],
      relayHacked: state.relayHacked,
      relayHackProgress: state.relayHackProgress,
      signal: state.signal,
      suspicion: state.suspicion
    };
    localStorage.setItem(this.key(slot), JSON.stringify(payload));
  }

  load(slot: number): SavePayload | null {
    if (!isValidSlot(slot)) return null;
    const raw = localStorage.getItem(this.key(slot));
    if (!raw) return null;
    try {
      const payload = JSON.parse(raw) as SavePayload;
      return payload.version === STORAGE_VERSION ? payload : null;
    } catch {
      return null;
    }
  }

  list(maxSlots = 3): Array<SavePayload | null> {
    return Array.from({ length: maxSlots }, (_, i) => this.load(i + 1));
  }

  clearAll(maxSlots = 3): void {
    for (let slot = 1; slot <= maxSlots; slot++) {
      localStorage.removeItem(this.key(slot));
    }
  }

  private key(slot: number): string {
    return StorageKeys.saveSlot(slot);
  }
}
