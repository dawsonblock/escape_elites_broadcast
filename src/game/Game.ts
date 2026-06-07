import type { GameSettings, GameState, InputSnapshot, Level, LevelManifest, Player } from "../core/types";
import { Camera } from "../core/Camera";
import { clamp, circleRect, dist } from "../core/math";
import { getBalanceProfile } from "../systems/Balance";
import { Input } from "../systems/Input";
import { AudioManager } from "../systems/Audio";
import { CollisionSystem } from "../systems/Collision";
import { DroneSystem } from "../systems/Drones";
import { SaveSlotStore } from "../systems/SaveSlots";
import { SettingsStore } from "../systems/Settings";
import { FeedbackStore } from "../systems/Feedback";
import { Telemetry } from "../systems/Telemetry";
import { AssetManager } from "../render/Assets";
import { Renderer } from "../render/Renderer";
import { HackPuzzle } from "../ui/HackPuzzle";
import { Hud } from "../ui/Hud";
import { ScreenMenu } from "../ui/ScreenMenu";
import { loadTiledLevel } from "../loaders/TiledLoader";
import { GameplayConfig } from "../config/GameplayConfig";
import { buildCompletionSummary, formatCompletionSummary } from "../systems/CompletionSummary";
import { downloadPlaytestBundle } from "../systems/ExportBundle";
import { buildDiagnostics, downloadDiagnostics } from "../systems/Diagnostics";
import { PersistenceController } from "../systems/PersistenceController";
import { updateTutorialText } from "../systems/TutorialSystem";

export class Game {
  private level: Level;
  private state: GameState;
  private camera: Camera;
  private collision: CollisionSystem;
  private drones: DroneSystem;
  private renderer: Renderer;
  private input = new Input();
  private audio = new AudioManager();
  private hud = new Hud();
  private screenMenu = new ScreenMenu();
  private saveSlots = new SaveSlotStore();
  private feedback = new FeedbackStore();
  private telemetry = new Telemetry();
  private settingsStore = new SettingsStore();
  private persistence = new PersistenceController();
  private settings: GameSettings;
  private hackPuzzle: HackPuzzle;
  private last = performance.now();

  constructor(private readonly canvas: HTMLCanvasElement, private readonly manifest: LevelManifest, level: Level, assets: AssetManager) {
    this.level = level;
    this.settings = this.settingsStore.load();
    this.audio.muted = this.settings.muted;
    this.camera = new Camera(canvas.width, canvas.height);
    this.state = this.baseState("title");
    this.collision = new CollisionSystem(this.level, id => this.state.doorsOpen.has(id));
    this.drones = new DroneSystem((...args) => this.collision.segmentBlocked(...args), () => this.audio.alert());
    this.renderer = new Renderer(canvas, assets);
    this.hackPuzzle = new HackPuzzle(
      {
        modal: this.el("hackModal"),
        title: this.el("hackTitle"),
        body: this.el("hackBody"),
        grid: this.el("hackGrid"),
        timer: this.el("hackTimer"),
        status: this.el("hackStatus"),
        penalty: this.el("hackPenalty"),
        hint: this.el("hackHint"),
        close: this.el("hackClose")
      },
      this.audio,
      () => getBalanceProfile(this.settings.difficulty),
      terminalId => this.telemetry.record("hack_solved", this.level, this.state, { terminalId }),
      terminalId => this.telemetry.record("hack_failed", this.level, this.state, { terminalId }),
      () => { this.state.pausedForModal = false; }
    );
    this.camera.follow(this.state.player, this.level, true);
    this.telemetry.record("boot", this.level, this.state);
  }

  start(): void {
    requestAnimationFrame(t => this.loop(t));
  }

  private loop(now: number): void {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    this.step(dt);
    this.renderer.draw(this.level, this.state, this.camera, this.drones, this.settings);
    this.hud.update(this.level, this.state, this.settings);
    requestAnimationFrame(t => this.loop(t));
  }

  private step(dt: number): void {
    const snapshot = this.input.snapshot();
    this.handleGlobalKeys(snapshot);

    if (this.state.mode === "title") {
      if (snapshot.start || snapshot.actionStarted) this.resetGame();
      return;
    }

    if (this.state.mode === "paused") return;

    if (this.state.mode === "transition") {
      this.state.transitionTimer -= dt;
      if (this.state.transitionTimer <= 0 && this.level.nextLevelId) void this.loadLevel(this.level.nextLevelId, true);
      return;
    }

    if (this.state.mode === "gameover") {
      if (snapshot.start || snapshot.actionStarted) this.resetGame();
      return;
    }

    if (this.state.mode === "win") {
      if ((snapshot.start || snapshot.actionStarted) && this.level.nextLevelId) {
        this.state.mode = "transition";
        this.state.transitionTimer = GameplayConfig.state.transitionSeconds;
        this.audio.transition();
      }
      return;
    }

    if (this.state.pausedForModal) {
      this.hackPuzzle.update(this.state, dt);
      return;
    }

    this.state.sessionTime += dt;
    this.state.messageTimer = Math.max(0, this.state.messageTimer - dt);
    this.updateTutorial(snapshot);
    this.movePlayer(dt, snapshot);
    this.drones.update(this.state, dt);
    this.handleInteraction(dt, snapshot);
    this.updateSuspicion(dt);
    this.camera.follow(this.state.player, this.level, false, this.settings.reducedMotion);

    if (this.state.suspicion >= GameplayConfig.state.maxSuspicion) {
      this.state.mode = "gameover";
      this.say("Captured. Your cover is burned. Press R to restart.", 999);
      this.telemetry.record("death", this.level, this.state);
      this.audio.fail();
    }

    this.state.shake = Math.max(0, this.state.shake - dt * 22);
  }

  private handleGlobalKeys(snapshot: InputSnapshot): void {
    if (this.input.consume("Escape") || this.input.consume("p") || this.input.consume("P")) {
      if (this.state.mode === "playing") {
        this.state.mode = "paused";
        this.openPauseMenu();
      } else if (this.state.mode === "paused") {
        this.state.mode = "playing";
        this.screenMenu.hide();
      }
    }

    if (this.input.consume("F5")) this.openSaveMenu();
    if (this.input.consume("F9")) this.openLoadMenu();
    if (this.input.consume("o") || this.input.consume("O")) this.openSettingsMenu();
    if (this.input.consume("l") || this.input.consume("L")) this.openLevelMenu();
    if (this.input.consume("b") || this.input.consume("B")) this.openFeedbackMenu();
    if (this.input.consume("x") || this.input.consume("X")) {
      this.telemetry.download();
      this.say("Playtest telemetry exported as JSON.");
    }
    if (this.input.consume("y") || this.input.consume("Y")) {
      this.feedback.download();
      this.say("Feedback exported as JSON.");
    }
    if (this.input.consume("z") || this.input.consume("Z")) {
      this.exportPlaytestBundle();
      this.say("Full playtest bundle exported as JSON.");
    }
    if (this.input.consume("d") || this.input.consume("D")) {
      this.exportDiagnostics();
      this.say("Diagnostics exported as JSON.");
    }

    if ((this.input.consume("r") || this.input.consume("R")) && (this.state.mode === "playing" || this.state.mode === "gameover" || this.state.mode === "win")) this.resetGame();
    if (this.state.mode === "win" && snapshot.start && !this.level.nextLevelId) this.resetGame();
  }

  private openCompletionMenu(summaryText: string): void {
    this.screenMenu.showCompletion("Level Complete", summaryText, {
      continue: this.level.nextLevelId ? () => {
        this.screenMenu.hide();
        this.state.mode = "transition";
        this.state.transitionTimer = GameplayConfig.state.transitionSeconds;
        this.audio.transition();
      } : undefined,
      restart: () => {
        this.screenMenu.hide();
        this.resetGame();
      },
      feedback: () => this.openFeedbackMenu(),
      exportTelemetry: () => this.telemetry.download(),
      exportBundle: () => this.exportPlaytestBundle()
    });
  }

  private openPauseMenu(): void {
    this.screenMenu.showPause({
      resume: () => { this.state.mode = "playing"; this.screenMenu.hide(); },
      save: () => this.openSaveMenu(),
      load: () => this.openLoadMenu(),
      settings: () => this.openSettingsMenu(),
      levels: () => this.openLevelMenu(),
      feedback: () => this.openFeedbackMenu(),
      playtest: () => this.openPlaytestMenu(),
      diagnostics: () => this.exportDiagnostics(),
      restart: () => { this.resetGame(); this.screenMenu.hide(); }
    });
  }

  private openSaveMenu(): void {
    this.screenMenu.showSlots("save", this.saveSlots.list(), slot => {
      this.saveSlots.save(slot, this.state, this.settings);
      this.say(`Saved to slot ${slot}.`);
      this.screenMenu.hide();
      if (this.state.mode === "paused") this.state.mode = "playing";
    });
  }

  private openLoadMenu(): void {
    this.screenMenu.showSlots("load", this.saveSlots.list(), slot => {
      const payload = this.saveSlots.load(slot);
      if (!payload) {
        this.say(`Slot ${slot} is empty.`);
        this.screenMenu.hide();
        return;
      }
      void this.restoreSave(payload);
      this.screenMenu.hide();
    });
  }

  private openSettingsMenu(): void {
    this.screenMenu.showSettings(this.settings, next => {
      this.settings = next;
      this.audio.muted = next.muted;
      this.settingsStore.setAll(next);
      this.openSettingsMenu();
    });
  }

  private openLevelMenu(): void {
    this.screenMenu.showLevels(this.manifest, id => {
      void this.loadLevel(id, true);
      this.screenMenu.hide();
    });
  }

  private openFeedbackMenu(): void {
    const last = this.feedback.list().at(-1)?.text ?? "";
    this.screenMenu.showFeedback(last, text => {
      this.feedback.save(text);
      this.say("Feedback saved locally. Press Y to export feedback JSON or Z for the full bundle.");
      this.screenMenu.hide();
    });
  }

  private openPlaytestMenu(): void {
    this.screenMenu.showPlaytestTools({
      exportTelemetry: () => this.telemetry.download(),
      exportFeedback: () => this.feedback.download(),
      exportBundle: () => this.exportPlaytestBundle(),
      exportDiagnostics: () => this.exportDiagnostics(),
      clearTelemetry: () => { this.telemetry.clear(); this.say("Telemetry cleared."); },
      clearFeedback: () => { this.feedback.clear(); this.say("Feedback cleared."); },
      clearSaves: () => { this.saveSlots.clearAll(); this.say("Save slots cleared."); },
      clearAllLocalData: () => {
        this.telemetry.clear();
        this.feedback.clear();
        this.saveSlots.clearAll();
        this.settingsStore.clear();
        this.say("All local data cleared.");
      }
    });
  }

  private exportPlaytestBundle(): void {
    downloadPlaytestBundle({
      settings: this.settings,
      manifest: this.manifest,
      telemetry: this.telemetry.exportSnapshot(),
      feedback: this.feedback.list(),
      saves: this.saveSlots.list()
    });
  }

  private exportDiagnostics(): void {
    const payload = buildDiagnostics({
      level: this.level,
      state: this.state,
      settings: this.settings,
      manifest: this.manifest,
      telemetry: this.telemetry.exportSnapshot(),
      feedback: this.feedback.list(),
      saves: this.saveSlots.list()
    });
    downloadDiagnostics(payload);
  }

  private async restoreSave(payload: { levelId: string; settings: GameSettings; player: { x: number; y: number }; evidenceTaken: string[]; keysOwned: string[]; doorsOpen: string[]; terminalSolved: string[]; relayHacked: boolean; relayHackProgress: number; signal: number; suspicion: number }): Promise<void> {
    await this.loadLevel(payload.levelId, false);
    this.settings = payload.settings;
    this.audio.muted = this.settings.muted;
    this.settingsStore.setAll(this.settings);
    this.state.player.x = payload.player.x;
    this.state.player.y = payload.player.y;
    this.state.evidenceTaken = new Set(payload.evidenceTaken);
    this.state.keysOwned = new Set(payload.keysOwned);
    this.state.doorsOpen = new Set(payload.doorsOpen);
    this.state.terminalSolved = new Set(payload.terminalSolved);
    this.state.relayHacked = payload.relayHacked;
    this.state.relayHackProgress = payload.relayHackProgress;
    this.state.signal = payload.signal;
    this.state.suspicion = payload.suspicion;
    this.state.mode = "playing";
    this.camera.follow(this.state.player, this.level, true);
    this.say("Loaded save slot.");
  }

  private async loadLevel(levelId: string, startPlaying: boolean): Promise<void> {
    const entry = this.manifest.levels.find(l => l.id === levelId);
    if (!entry) {
      this.say(`Unknown level: ${levelId}`);
      return;
    }
    this.screenMenu.hide();
    this.level = await loadTiledLevel(entry.url);
    this.collision = new CollisionSystem(this.level, id => this.state.doorsOpen.has(id));
    this.drones = new DroneSystem((...args) => this.collision.segmentBlocked(...args), () => this.audio.alert());
    this.state = this.baseState(startPlaying ? "playing" : "title");
    this.telemetry.record("level_loaded", this.level, this.state, { startPlaying });
    this.camera.follow(this.state.player, this.level, true);
  }

  private updateTutorial(input: InputSnapshot): void {
    updateTutorialText(this.level, this.state, this.settings, input);
  }

  private movePlayer(dt: number, input: InputSnapshot): void {
    const p = this.state.player;
    const maxSpeed = input.sneak ? p.maxSpeed * GameplayConfig.player.sneakSpeedMultiplier : p.maxSpeed;
    const accel = input.sneak ? p.accel * GameplayConfig.player.sneakAccelerationMultiplier : p.accel;
    p.vx += input.x * accel * dt;
    p.vy += input.y * accel * dt;
    p.vx -= p.vx * p.friction * dt;
    p.vy -= p.vy * p.friction * dt;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }
    this.tryMove(p.x + p.vx * dt, p.y);
    this.tryMove(p.x, p.y + p.vy * dt);
  }

  private tryMove(nx: number, ny: number): void {
    const p = this.state.player;
    const body = { x: nx - p.r, y: ny - p.r, w: p.r * 2, h: p.r * 2 };
    if (!this.collision.collidesSolid(body)) {
      p.x = clamp(nx, p.r, this.level.world.width - p.r);
      p.y = clamp(ny, p.r, this.level.world.height - p.r);
    } else {
      if (nx !== p.x) p.vx = 0;
      if (ny !== p.y) p.vy = 0;
    }
  }

  private handleInteraction(dt: number, input: InputSnapshot): void {
    const action = input.action;

    for (const item of this.level.evidence) {
      if (this.state.evidenceTaken.has(item.id)) continue;
      if (dist(this.state.player, item) <= this.state.player.r + item.r + GameplayConfig.interaction.evidenceUsePadding) {
        if (action) {
          this.state.evidenceTaken.add(item.id);
          this.state.signal = Math.min(GameplayConfig.signal.evidenceCap, this.state.signal + GameplayConfig.signal.evidenceGain);
          this.say(`Evidence acquired: ${item.label}.`);
          this.telemetry.record("evidence_collected", this.level, this.state, { evidenceId: item.id });
          this.audio.pickup();
        } else this.say(`Press use to collect: ${item.label}.`, 0.25);
        return;
      }
    }

    for (const door of this.level.doors) {
      if (this.state.doorsOpen.has(door.id)) continue;
      if (circleRect(this.state.player, door, GameplayConfig.interaction.doorPadding)) {
        if (!action) {
          this.say(`${door.label}: locked. Press use to try it.`, 0.25);
          return;
        }
        if (this.state.keysOwned.has(door.requiredKey)) {
          this.state.doorsOpen.add(door.id);
          this.say(`${door.label} unlocked.`);
          this.telemetry.record("door_opened", this.level, this.state, { doorId: door.id });
          this.audio.terminal();
        } else {
          this.say(`${door.label} requires ${door.requiredKey.toUpperCase()} access.`);
          this.audio.fail();
        }
        return;
      }
    }

    for (const terminal of this.level.terminals) {
      if (circleRect(this.state.player, terminal, GameplayConfig.interaction.terminalPadding)) {
        if (!input.actionStarted) {
          this.say(`Press use to breach ${terminal.title}.`, 0.25);
          return;
        }
        this.hackPuzzle.open(this.state, terminal);
        return;
      }
    }

    const relay = this.level.terminal;
    if (circleRect(this.state.player, relay, 30)) {
      if (this.state.evidenceTaken.size < this.level.evidence.length) {
        if (action) this.say(`Relay locked. You need all ${this.level.evidence.length} evidence files.`);
        this.state.relayHackProgress = Math.max(0, this.state.relayHackProgress - dt * GameplayConfig.relay.lockedDecayPerSecond);
        return;
      }
      if (!this.state.keysOwned.has("relay")) {
        if (action) this.say("Relay credentials missing. Breach the Security Terminal first.");
        return;
      }
      if (this.state.relayHacked) {
        this.say("Relay already hacked. Reach the broadcast tower.", 0.25);
        return;
      }
      if (action) {
        this.state.relayHackProgress += dt * GameplayConfig.relay.hackGainPerSecond;
        this.state.suspicion += dt * GameplayConfig.relay.suspicionGainPerSecond;
        if (this.state.relayHackProgress >= 100) {
          this.state.relayHackProgress = 100;
          this.state.relayHacked = true;
          this.state.signal = GameplayConfig.signal.relayCompleteSignal;
          this.say("Relay hacked. Broadcast tower is active.");
          this.audio.solved();
        } else this.say("Hacking relay. Hold use.", 0.25);
      } else {
        this.say("Hold use to hack the relay.", 0.25);
        this.state.relayHackProgress = Math.max(0, this.state.relayHackProgress - dt * GameplayConfig.relay.decayPerSecond);
      }
      return;
    }

    if (circleRect(this.state.player, this.level.tower, GameplayConfig.interaction.towerPadding)) {
      if (!this.state.relayHacked) {
        this.say("Broadcast tower inactive. Hack the relay first.", 0.35);
        return;
      }
      this.state.signal += dt * GameplayConfig.signal.broadcastGainPerSecond;
      this.say("Broadcasting evidence package...", 0.25);
      if (this.state.signal >= 100) {
        this.state.signal = 100;
        this.state.mode = "win";
        const summary = buildCompletionSummary(this.level, this.state);
        this.say(formatCompletionSummary(summary), 999);
        this.telemetry.record("level_complete", this.level, this.state, { summary });
        this.audio.broadcast();
        this.openCompletionMenu(formatCompletionSummary(summary));
      }
    }
  }

  private updateSuspicion(dt: number): void {
    let seen = false;
    let chaseNear = false;
    for (const d of this.state.drones) {
      if (this.drones.canSeePlayer(this.state, d)) seen = true;
      if (d.state === "chase" && Math.hypot(d.x - this.state.player.x, d.y - this.state.player.y) < 44) chaseNear = true;
    }

    const balance = getBalanceProfile(this.settings.difficulty);
    if (seen) {
      this.state.suspicion += dt * balance.suspicionSeenRate;
      if (this.state.messageTimer <= 0) this.say("Visual contact. Break line of sight or hide behind cover.", 0.5);
    } else if (chaseNear) {
      this.state.suspicion += dt * balance.suspicionNearRate;
    } else {
      this.state.suspicion -= dt * balance.suspicionDecayRate;
    }
    this.state.suspicion = clamp(this.state.suspicion, 0, GameplayConfig.state.maxSuspicion);
  }

  private resetGame(): void {
    this.screenMenu.hide();
    this.state = this.baseState("playing");
    this.telemetry.record("level_started", this.level, this.state);
    this.camera.follow(this.state.player, this.level, true);
  }

  private baseState(mode: GameState["mode"]): GameState {
    return {
      mode,
      levelId: this.level.id,
      player: this.createPlayer(),
      evidenceTaken: new Set(),
      keysOwned: new Set(),
      doorsOpen: new Set(),
      terminalSolved: new Set(),
      relayHacked: false,
      relayHackProgress: 0,
      signal: 0,
      suspicion: 0,
      pausedForModal: false,
      drones: this.level.drones.map(d => ({ ...d, path: d.path.map(p => ({ ...p })), target: 1, state: "patrol", angle: 0, searchTimer: 0, alertPulse: 0, lastSeenX: null, lastSeenY: null })),
      lastMessage: "Start the broadcast run.",
      messageTimer: 5,
      tutorialText: "Press Enter to start.",
      tutorialStep: 0,
      shake: 0,
      sessionTime: 0,
      transitionTimer: 0
    };
  }

  private createPlayer(): Player {
    return { x: this.level.spawn.x, y: this.level.spawn.y, vx: 0, vy: 0, r: GameplayConfig.player.radius, maxSpeed: GameplayConfig.player.maxSpeed, accel: GameplayConfig.player.acceleration, friction: GameplayConfig.player.friction };
  }

  private say(text: string, seconds = 3): void {
    this.state.lastMessage = text;
    this.state.messageTimer = seconds;
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing element #${id}`);
    return node;
  }
}
