import type { GameSettings } from "../core/types";
import { StorageKeys } from "./StorageKeys";

export const DEFAULT_SETTINGS: GameSettings = {
  fogEnabled: true,
  muted: false,
  difficulty: "normal",
  showObjectiveArrow: true,
  tutorialEnabled: true,
  reducedMotion: false
};

export class SettingsStore {
  settings: GameSettings = { ...DEFAULT_SETTINGS };

  load(): GameSettings {
    try {
      const raw = localStorage.getItem(StorageKeys.settings);
      if (!raw) return this.settings;
      this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      this.settings = { ...DEFAULT_SETTINGS };
    }
    return this.settings;
  }

  save(): void {
    localStorage.setItem(StorageKeys.settings, JSON.stringify(this.settings));
  }

  setAll(settings: GameSettings): void {
    this.settings = settings;
    this.save();
  }

  clear(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    localStorage.removeItem(StorageKeys.settings);
  }
}
