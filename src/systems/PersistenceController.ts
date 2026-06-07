import type { GameSettings, GameState, Level, LevelManifest } from "../core/types";
import { downloadPlaytestBundle } from "./ExportBundle";
import { buildDiagnostics, downloadDiagnostics } from "./Diagnostics";
import { FeedbackStore } from "./Feedback";
import { SaveSlotStore, type SavePayload } from "./SaveSlots";
import { SettingsStore } from "./Settings";
import { Telemetry } from "./Telemetry";

export class PersistenceController {
  readonly feedback = new FeedbackStore();
  readonly saveSlots = new SaveSlotStore();
  readonly settingsStore = new SettingsStore();
  readonly telemetry = new Telemetry();

  exportPlaytestBundle(settings: GameSettings, manifest: LevelManifest): void {
    downloadPlaytestBundle({
      settings,
      manifest,
      telemetry: this.telemetry.exportSnapshot(),
      feedback: this.feedback.list(),
      saves: this.saveSlots.list()
    });
  }

  exportDiagnostics(level: Level, state: GameState, settings: GameSettings, manifest: LevelManifest): void {
    downloadDiagnostics(buildDiagnostics({
      level,
      state,
      settings,
      manifest,
      telemetry: this.telemetry.exportSnapshot(),
      feedback: this.feedback.list(),
      saves: this.saveSlots.list()
    }));
  }

  clearPlaytestData(): void {
    this.telemetry.clear();
    this.feedback.clear();
  }

  clearAllLocalData(): void {
    this.telemetry.clear();
    this.feedback.clear();
    this.saveSlots.clearAll();
  }

  latestFeedbackText(): string {
    return this.feedback.list().at(-1)?.text ?? "";
  }

  loadSave(slot: number): SavePayload | null {
    return this.saveSlots.load(slot);
  }

  saveGame(slot: number, state: GameState, settings: GameSettings): void {
    this.saveSlots.save(slot, state, settings);
  }
}
