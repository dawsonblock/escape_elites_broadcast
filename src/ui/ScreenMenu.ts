import type { GameSettings, LevelManifest } from "../core/types";
import type { SavePayload } from "../systems/SaveSlots";

export class ScreenMenu {
  private modal = this.el("screenModal");
  private title = this.el("screenTitle");
  private body = this.el("screenBody");
  private options = this.el("screenOptions");
  private close = this.el("screenClose");

  constructor() {
    this.close.addEventListener("click", () => this.hide());
  }

  isOpen(): boolean {
    return !this.modal.classList.contains("hidden");
  }

  showPause(callbacks: { resume: () => void; save: () => void; load: () => void; settings: () => void; levels: () => void; feedback: () => void; playtest: () => void; diagnostics: () => void; restart: () => void }): void {
    this.title.textContent = "Pause";
    this.body.innerHTML = "<p>Choose what to do next.</p>";
    this.options.innerHTML = "";
    this.add("Resume", callbacks.resume);
    this.add("Save Slot Menu", callbacks.save);
    this.add("Load Slot Menu", callbacks.load);
    this.add("Settings", callbacks.settings);
    this.add("Level Select", callbacks.levels);
    this.add("Feedback Form", callbacks.feedback);
    this.add("Playtest Tools", callbacks.playtest);
    this.add("Export Diagnostics", callbacks.diagnostics);
    this.add("Restart Level", callbacks.restart);
    this.show();
  }

  showSlots(kind: "save" | "load", slots: Array<SavePayload | null>, onPick: (slot: number) => void): void {
    this.title.textContent = kind === "save" ? "Save Slot" : "Load Slot";
    this.body.innerHTML = "<p>Select one of three slots.</p>";
    this.options.innerHTML = "";
    slots.forEach((slot, i) => {
      const n = i + 1;
      const label = slot ? `Slot ${n}: ${slot.levelId} — ${new Date(slot.timestamp).toLocaleString()}` : `Slot ${n}: Empty`;
      this.add(label, () => onPick(n));
    });
    this.show();
  }

  showSettings(settings: GameSettings, update: (settings: GameSettings) => void): void {
    this.title.textContent = "Settings";
    this.body.innerHTML = "<p>These settings persist locally.</p>";
    this.options.innerHTML = "";
    this.toggle("Fog", settings.fogEnabled, value => update({ ...settings, fogEnabled: value }));
    this.toggle("Mute Audio", settings.muted, value => update({ ...settings, muted: value }));
    this.toggle("Objective Arrow", settings.showObjectiveArrow, value => update({ ...settings, showObjectiveArrow: value }));
    this.toggle("Tutorial", settings.tutorialEnabled, value => update({ ...settings, tutorialEnabled: value }));
    this.toggle("Reduced Motion", settings.reducedMotion, value => update({ ...settings, reducedMotion: value }));
    this.add(`Difficulty: ${settings.difficulty.toUpperCase()} — click to cycle`, () => {
      const next = settings.difficulty === "easy" ? "normal" : settings.difficulty === "normal" ? "hard" : "easy";
      update({ ...settings, difficulty: next });
    });
    this.show();
  }

  showLevels(manifest: LevelManifest, onPick: (id: string) => void): void {
    this.title.textContent = "Level Select";
    this.body.innerHTML = "<p>Select a level from the manifest.</p>";
    this.options.innerHTML = "";
    for (const level of manifest.levels) this.add(level.name, () => onPick(level.id));
    this.show();
  }

  showFeedback(existing: string, onSubmit: (text: string) => void): void {
    this.title.textContent = "Feedback";
    this.body.innerHTML = "<p>This stores feedback locally in the browser. Press X to export telemetry, Y for feedback, Z for bundle, D for diagnostics.</p>";
    this.options.innerHTML = "";
    const area = document.createElement("textarea");
    area.className = "feedbackArea";
    area.value = existing || "What confused you? What felt boring? Where did you get stuck?";
    this.options.appendChild(area);
    this.add("Save Feedback Locally", () => onSubmit(area.value));
    this.show();
  }

  showPlaytestTools(callbacks: { exportTelemetry: () => void; exportFeedback: () => void; exportBundle: () => void; clearTelemetry: () => void; clearFeedback: () => void; clearSaves: () => void; clearAllLocalData: () => void; exportDiagnostics: () => void }): void {
    this.title.textContent = "Playtest Tools";
    this.body.innerHTML = "<p>Use these after a cold playtest. Export before clearing data.</p>";
    this.options.innerHTML = "";
    this.add("Export Telemetry JSON", callbacks.exportTelemetry);
    this.add("Export Feedback JSON", callbacks.exportFeedback);
    this.add("Export Full Playtest Bundle", callbacks.exportBundle);
    this.add("Export Diagnostics JSON", callbacks.exportDiagnostics);
    this.add("Clear Telemetry", callbacks.clearTelemetry);
    this.add("Clear Feedback", callbacks.clearFeedback);
    this.add("Clear Save Slots", callbacks.clearSaves);
    this.add("Clear ALL Local Data", callbacks.clearAllLocalData);
    this.show();
  }

  showCompletion(title: string, body: string, callbacks: { continue?: () => void; restart: () => void; feedback: () => void; exportTelemetry: () => void; exportBundle: () => void }): void {
    this.title.textContent = title;
    this.body.innerHTML = `<pre style="white-space:pre-wrap;line-height:1.45">${body}</pre>`;
    this.options.innerHTML = "";
    if (callbacks.continue) this.add("Continue", callbacks.continue);
    this.add("Restart Level", callbacks.restart);
    this.add("Leave Feedback", callbacks.feedback);
    this.add("Export Telemetry", callbacks.exportTelemetry);
    this.add("Export Full Bundle", callbacks.exportBundle);
    this.show();
  }

  hide(): void {
    this.modal.classList.add("hidden");
  }

  private show(): void {
    this.modal.classList.remove("hidden");
  }

  private add(label: string, cb: () => void): void {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.addEventListener("click", cb);
    this.options.appendChild(btn);
  }

  private toggle(label: string, current: boolean, cb: (value: boolean) => void): void {
    const row = document.createElement("div");
    row.className = "toggleRow";
    const span = document.createElement("span");
    span.textContent = label;
    const btn = document.createElement("button");
    btn.textContent = current ? "ON" : "OFF";
    btn.addEventListener("click", () => cb(!current));
    row.append(span, btn);
    this.options.appendChild(row);
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing element #${id}`);
    return node;
  }
}
