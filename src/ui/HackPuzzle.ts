import type { BalanceProfile, GameState, Terminal } from "../core/types";
import type { AudioManager } from "../systems/Audio";

type HackNode = { rotation: number; solution: number; decoy: boolean; locked: boolean };
type HackSession = { terminal: Terminal; nodes: HackNode[]; timeLeft: number; penalty: number; solved: boolean };

export class HackPuzzle {
  private active: HackSession | null = null;

  constructor(
    private readonly ui: {
      modal: HTMLElement;
      title: HTMLElement;
      body: HTMLElement;
      grid: HTMLElement;
      timer: HTMLElement;
      status: HTMLElement;
      penalty: HTMLElement;
      hint: HTMLElement;
      close: HTMLElement;
    },
    private readonly audio: AudioManager,
    private readonly getBalance: () => BalanceProfile,
    private readonly onSolved: (terminalId: string) => void,
    private readonly onFailed: (terminalId: string) => void,
    private readonly onClose: () => void
  ) {
    this.ui.close.addEventListener("click", () => this.close());
  }

  open(state: GameState, terminal: Terminal): void {
    state.pausedForModal = true;
    this.ui.title.textContent = terminal.title;
    this.ui.body.textContent = terminal.body;
    this.ui.modal.classList.remove("hidden");
    this.build(state, terminal);
    this.audio.terminal();
  }

  update(state: GameState, dt: number): void {
    if (!this.active || this.active.solved) return;
    this.active.timeLeft -= dt;
    this.ui.timer.textContent = `${Math.max(0, this.active.timeLeft).toFixed(1)}s`;
    if (this.active.timeLeft <= 0) {
      const balance = this.getBalance();
      state.suspicion = Math.min(100, state.suspicion + (16 + this.active.penalty * 2) * balance.hackPenaltyMultiplier);
      this.audio.fail();
      this.onFailed(this.active.terminal.id);
      this.close();
    }
  }

  close(): void {
    this.ui.modal.classList.add("hidden");
    this.active = null;
    this.onClose();
  }

  private build(state: GameState, terminal: Terminal): void {
    const balance = this.getBalance();
    const solved = state.terminalSolved.has(terminal.id);
    const nodeCount = Math.min(10, 6 + terminal.difficulty);
    const decoys = Math.min(3, Math.max(1, terminal.difficulty - 1));
    const lockedEvery = terminal.difficulty >= 3 ? 4 : 99;

    const nodes: HackNode[] = Array.from({ length: nodeCount }, (_, i) => {
      const solution = (i * 3 + terminal.id.length + terminal.difficulty) % 4;
      return {
        rotation: solved ? solution : (solution + 1 + (i % 3)) % 4,
        solution,
        decoy: i >= nodeCount - decoys,
        locked: i % lockedEvery === 0 && i !== 0
      };
    });

    this.active = {
      terminal,
      nodes,
      timeLeft: solved ? 99 : Math.max(12, 32 - terminal.difficulty * 3 + balance.hackTimeBonus),
      penalty: 0,
      solved
    };

    this.ui.grid.innerHTML = "";
    nodes.forEach((node, i) => {
      const btn = document.createElement("button");
      btn.className = `hackNode${node.decoy ? " decoy" : ""}`;
      btn.type = "button";
      btn.textContent = node.locked ? "■" : node.decoy ? "◆" : i % 2 === 0 ? "╂" : "╋";
      btn.disabled = node.locked;
      btn.style.transform = `rotate(${node.rotation * 90}deg)`;
      btn.addEventListener("click", () => this.rotateNode(state, i, btn));
      this.ui.grid.appendChild(btn);
    });

    this.refresh(state);
  }

  private rotateNode(state: GameState, i: number, btn: HTMLElement): void {
    if (!this.active || this.active.solved) return;
    const node = this.active.nodes[i];
    const balance = this.getBalance();

    if (node.decoy) {
      this.active.penalty += 1;
      state.suspicion = Math.min(100, state.suspicion + 4 * balance.hackPenaltyMultiplier);
      btn.classList.add("wrongFlash");
      window.setTimeout(() => btn.classList.remove("wrongFlash"), 140);
      this.audio.fail();
      this.refresh(state);
      return;
    }

    const wasCorrect = node.rotation === node.solution;
    node.rotation = (node.rotation + 1) % 4;
    const isCorrect = node.rotation === node.solution;
    btn.style.transform = `rotate(${node.rotation * 90}deg)`;

    if (!isCorrect && wasCorrect) {
      this.active.penalty += 1;
      state.suspicion = Math.min(100, state.suspicion + 2.5 * balance.hackPenaltyMultiplier);
      btn.classList.add("wrongFlash");
      window.setTimeout(() => btn.classList.remove("wrongFlash"), 140);
      this.audio.fail();
    } else {
      this.audio.rotate();
    }

    this.refresh(state);
  }

  private refresh(state: GameState): void {
    if (!this.active) return;
    const buttons = [...this.ui.grid.querySelectorAll<HTMLElement>(".hackNode")];
    let solvedCount = 0;
    let required = 0;

    buttons.forEach((btn, i) => {
      const node = this.active!.nodes[i];
      const correct = !node.decoy && !node.locked && node.rotation === node.solution;
      if (!node.decoy && !node.locked) required++;
      if (correct) solvedCount++;
      btn.classList.toggle("correct", correct);
    });

    this.ui.timer.textContent = this.active.solved ? "DONE" : `${this.active.timeLeft.toFixed(1)}s`;
    this.ui.status.textContent = `Route ${solvedCount} / ${required}`;
    this.ui.penalty.textContent = `Penalty ${this.active.penalty}`;

    if (solvedCount === required && !this.active.solved) {
      this.active.solved = true;
      state.terminalSolved.add(this.active.terminal.id);
      state.keysOwned.add(this.active.terminal.grantsKey);
      state.lastMessage = `${this.active.terminal.grantsKey.toUpperCase()} credential extracted.`;
      state.shake = Math.max(state.shake, 7);
      this.ui.hint.textContent = `${this.active.terminal.grantsKey.toUpperCase()} access extracted.`;
      this.onSolved(this.active.terminal.id);
      this.audio.solved();
    } else if (!this.active.solved) {
      this.ui.hint.textContent = "Rotate required nodes. Red decoys punish guessing. Square nodes are locked anchors.";
    }
  }
}
