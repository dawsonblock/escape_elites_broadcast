import type { GameSettings, GameState, Level } from "../core/types";
import { getObjective } from "../systems/ObjectiveSystem";

export class Hud {
  private levelName = this.el("levelName");
  private evidence = this.el("evidence");
  private evidenceTotal = this.el("evidenceTotal");
  private keys = this.el("keys");
  private signal = this.el("signal");
  private suspicionBar = this.el("suspicionBar") as HTMLElement;
  private relayBar = this.el("relayBar") as HTMLElement;
  private objectiveText = this.el("objectiveText");
  private tutorialText = this.el("tutorialText");
  private message = this.el("message");

  update(level: Level, state: GameState, settings: GameSettings): void {
    this.levelName.textContent = level.name;
    this.evidence.textContent = String(state.evidenceTaken.size);
    this.evidenceTotal.textContent = String(level.evidence.length);
    this.keys.textContent = String(state.keysOwned.size);
    this.signal.textContent = String(Math.round(state.signal));
    this.suspicionBar.style.width = `${Math.max(0, Math.min(100, state.suspicion))}%`;
    this.relayBar.style.width = `${Math.max(0, Math.min(100, state.relayHackProgress))}%`;
    this.message.textContent = state.lastMessage;
    this.tutorialText.textContent = settings.tutorialEnabled ? state.tutorialText : "Tutorial disabled.";

    this.objectiveText.textContent = getObjective(level, state).text;
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing HUD element #${id}`);
    return node;
  }
}
