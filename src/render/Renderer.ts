import type { Drone, GameSettings, GameState, Level, Rect } from "../core/types";
import { clamp } from "../core/math";
import type { Camera } from "../core/Camera";
import type { AssetManager, SpriteName } from "./Assets";
import type { DroneSystem } from "../systems/Drones";
import { getObjective } from "../systems/ObjectiveSystem";

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(public readonly canvas: HTMLCanvasElement, private readonly assets: AssetManager) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  draw(level: Level, state: GameState, camera: Camera, drones: DroneSystem, settings: GameSettings): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (state.shake > 0 && !settings.reducedMotion) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    ctx.translate(-camera.x, -camera.y);

    this.drawBackground(level);
    this.drawTileLayers(level);
    this.drawTower(level, state);
    this.drawWalls(level);
    this.drawCover(level);
    this.drawDoors(level, state);
    this.drawEvidence(level, state);
    this.drawTerminals(level, state);
    this.drawTerminalBox(level.terminal, state.relayHacked, "RELAY");
    this.drawDrones(state, drones);
    this.drawPlayer(state);
    if (settings.tutorialEnabled && state.mode === "playing") this.drawTutorialBeacon(state);
    if (settings.showObjectiveArrow) this.drawObjectiveMarker(level, state);
    this.drawLabels(level, state);
    if (settings.fogEnabled && state.mode === "playing") this.drawFog(state, camera);

    ctx.restore();
    this.drawOverlay(level, state, camera, settings);
  }

  private drawBackground(level: Level): void {
    const g = this.ctx.createLinearGradient(0, 0, level.world.width, level.world.height);
    g.addColorStop(0, "#0a1020");
    g.addColorStop(1, "#151827");
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, level.world.width, level.world.height);
  }

  private drawTileLayers(level: Level): void {
    const img = this.assets.tileImages.get("/assets/tiles/neon_tiles.svg");
    const tile = level.world.tile;
    for (const layer of level.tileLayers) {
      if (!layer.visible) continue;
      this.ctx.save();
      this.ctx.globalAlpha = layer.opacity;
      for (let y = 0; y < layer.height; y++) {
        for (let x = 0; x < layer.width; x++) {
          const gid = layer.data[y * layer.width + x];
          if (!gid) continue;
          if (img) {
            const local = gid - 1;
            this.ctx.drawImage(img, (local % 4) * tile, Math.floor(local / 4) * tile, tile, tile, x * tile, y * tile, tile, tile);
          } else {
            this.ctx.fillStyle = "rgba(40,52,80,.35)";
            this.ctx.fillRect(x * tile, y * tile, tile, tile);
          }
        }
      }
      this.ctx.restore();
    }
  }

  private drawWalls(level: Level): void {
    for (const w of level.walls) {
      this.ctx.fillStyle = "#20283a";
      this.roundRect(w.x, w.y, w.w, w.h, 4);
      this.ctx.fill();
      this.ctx.strokeStyle = "rgba(170,210,255,.10)";
      this.ctx.stroke();
    }
  }

  private drawCover(level: Level): void {
    for (const c of level.cover) {
      this.drawSprite(c.label === "server" ? "server" : "crate", c.x, c.y, c.w, c.h, () => {
        this.ctx.fillStyle = c.label === "server" ? "#24314b" : "#2f2a3d";
        this.roundRect(c.x, c.y, c.w, c.h, 8);
        this.ctx.fill();
      });
    }
  }

  private drawDoors(level: Level, state: GameState): void {
    for (const d of level.doors) {
      if (state.doorsOpen.has(d.id)) {
        this.ctx.fillStyle = "rgba(100,255,190,.14)";
        this.roundRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4, 4);
        this.ctx.fill();
        continue;
      }
      this.drawSprite("door", d.x - 5, d.y, d.w + 10, d.h, () => {
        this.ctx.fillStyle = "#3d2a35";
        this.roundRect(d.x, d.y, d.w, d.h, 4);
        this.ctx.fill();
      });
    }
  }

  private drawEvidence(level: Level, state: GameState): void {
    for (const e of level.evidence) {
      if (state.evidenceTaken.has(e.id)) continue;
      this.drawSprite("evidence", e.x - e.r, e.y - e.r, e.r * 2, e.r * 2, () => {
        this.ctx.fillStyle = "#ffd166";
        this.ctx.beginPath();
        this.ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        this.ctx.fill();
      });
    }
  }

  private drawTerminals(level: Level, state: GameState): void {
    for (const t of level.terminals) this.drawTerminalBox(t, state.keysOwned.has(t.grantsKey));
  }

  private drawTerminalBox(t: Rect, active: boolean, text: string | null = null): void {
    this.drawSprite("terminal", t.x, t.y, t.w, t.h, () => {
      this.ctx.fillStyle = active ? "#1cc986" : "#d99f36";
      this.roundRect(t.x, t.y, t.w, t.h, 7);
      this.ctx.fill();
    });
    this.ctx.fillStyle = active ? "#9fffd8" : "#ffd166";
    this.ctx.font = "bold 9px system-ui";
    this.ctx.textAlign = "center";
    this.ctx.fillText(text ?? (active ? "DONE" : "NODE"), t.x + t.w / 2, t.y + t.h + 10);
  }

  private drawTower(level: Level, state: GameState): void {
    const t = level.tower;
    this.drawSprite("tower", t.x, t.y, t.w, t.h, () => this.ctx.strokeRect(t.x, t.y, t.w, t.h));
    if (state.relayHacked) {
      this.ctx.save();
      this.ctx.translate(t.x + t.w / 2, t.y + t.h / 2 - 18);
      for (let i = 0; i < 3; i++) {
        this.ctx.strokeStyle = `rgba(95,255,190,${0.18 - i * .04})`;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 38 + i * 16 + Math.sin(performance.now() / 180) * 3, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }
  }

  private drawDrones(state: GameState, drones: DroneSystem): void {
    for (const d of state.drones) {
      this.drawVisionCone(d, drones.canSeePlayer(state, d));
      this.ctx.save();
      this.ctx.translate(d.x, d.y);
      this.ctx.rotate(d.angle);
      this.drawSprite("drone", -18, -18, 36, 36, () => {
        this.ctx.fillStyle = d.state === "chase" ? "#ff3434" : d.state === "search" ? "#ffb84d" : "#d86868";
        this.ctx.beginPath();
        this.ctx.moveTo(20, 0);
        this.ctx.lineTo(-12, -12);
        this.ctx.lineTo(-8, 0);
        this.ctx.lineTo(-12, 12);
        this.ctx.closePath();
        this.ctx.fill();
      });
      this.ctx.restore();
      this.drawDroneBadge(d);
    }
  }

  private drawVisionCone(d: Drone, seen: boolean): void {
    const a = d.angle;
    const spread = Math.PI / 4.15;
    this.ctx.fillStyle = seen ? "rgba(255,60,60,.29)" : d.state === "search" ? "rgba(255,185,70,.18)" : "rgba(255,190,70,.095)";
    this.ctx.beginPath();
    this.ctx.moveTo(d.x, d.y);
    this.ctx.arc(d.x, d.y, d.sight, a - spread, a + spread);
    this.ctx.closePath();
    this.ctx.fill();
  }

  private drawDroneBadge(d: Drone): void {
    const text = d.state === "chase" ? "ALERT" : d.state === "search" ? "SEARCH" : "PATROL";
    const color = d.state === "chase" ? "#ff8a8a" : d.state === "search" ? "#ffd166" : "#9ec7ff";
    this.ctx.fillStyle = "rgba(0,0,0,.55)";
    this.ctx.fillRect(d.x - 28, d.y - 38, 56, 17);
    this.ctx.fillStyle = color;
    this.ctx.font = "bold 10px system-ui";
    this.ctx.textAlign = "center";
    this.ctx.fillText(text, d.x, d.y - 26);
  }

  private drawPlayer(state: GameState): void {
    const p = state.player;
    this.ctx.save();
    this.ctx.translate(p.x, p.y);
    const angle = Math.hypot(p.vx, p.vy) > 10 ? Math.atan2(p.vy, p.vx) : 0;
    this.ctx.rotate(angle);
    this.drawSprite("player", -18, -18, 36, 36, () => {
      this.ctx.fillStyle = "#a2ff86";
      this.ctx.beginPath();
      this.ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  private drawTutorialBeacon(state: GameState): void {
    const p = state.player;
    const pulse = 18 + Math.sin(performance.now() / 180) * 4;
    this.ctx.save();
    this.ctx.strokeStyle = "rgba(159,255,216,.45)";
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  private drawObjectiveMarker(level: Level, state: GameState): void {
    if (state.mode !== "playing") return;
    const target = getObjective(level, state).target;
    if (!target) return;
    const x = target.x + ("w" in target ? target.w / 2 : 0);
    const y = target.y + ("h" in target ? target.h / 2 : 0);
    const bob = Math.sin(performance.now() / 180) * 5;
    this.ctx.save();
    this.ctx.translate(x, y - 42 + bob);
    this.ctx.fillStyle = "#9fffd8";
    this.ctx.beginPath();
    this.ctx.moveTo(0, -14);
    this.ctx.lineTo(12, 10);
    this.ctx.lineTo(0, 5);
    this.ctx.lineTo(-12, 10);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.restore();
  }

  private drawLabels(level: Level, state: GameState): void {
    this.label("BROADCAST", level.tower.x + level.tower.w / 2, level.tower.y + level.tower.h + 20, state.relayHacked ? "#9fffd8" : "#93a4bd");
    for (const item of level.evidence) if (!state.evidenceTaken.has(item.id)) this.label("EVIDENCE", item.x, item.y - 24, "#ffd166");
    for (const d of level.doors) if (!state.doorsOpen.has(d.id)) this.label(d.requiredKey.toUpperCase(), d.x + d.w / 2, d.y - 10, "#ffcc88");
    for (const t of level.terminals) this.label(t.grantsKey.toUpperCase() + " BREACH", t.x + t.w / 2, t.y - 14, "#ffd166");
    this.label("RELAY", level.terminal.x + level.terminal.w / 2, level.terminal.y - 14, state.relayHacked ? "#9fffd8" : "#ffd166");
  }

  private drawFog(state: GameState, camera: Camera): void {
    const p = state.player;
    const radius = 235;
    this.ctx.save();
    this.ctx.globalCompositeOperation = "source-over";
    this.ctx.fillStyle = "rgba(0,0,0,.70)";
    this.ctx.fillRect(camera.x, camera.y, this.canvas.width, this.canvas.height);
    const g = this.ctx.createRadialGradient(p.x, p.y, 45, p.x, p.y, radius);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(.58, "rgba(0,0,0,.1)");
    g.addColorStop(1, "rgba(0,0,0,.7)");
    this.ctx.globalCompositeOperation = "destination-out";
    this.ctx.fillStyle = g;
    this.ctx.beginPath();
    this.ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  private drawOverlay(level: Level, state: GameState, camera: Camera, settings: GameSettings): void {
    this.ctx.save();
    this.ctx.fillStyle = "rgba(0,0,0,.38)";
    this.ctx.fillRect(14, 14, 460, 32);
    this.ctx.fillStyle = "#d8e7ff";
    this.ctx.font = "14px system-ui";
    this.ctx.textAlign = "left";
    this.ctx.fillText(`${level.name} — v13 release candidate`, 26, 36);

    if (state.suspicion > 60 && state.mode === "playing") {
      this.ctx.strokeStyle = `rgba(255,80,80,${clamp((state.suspicion - 60) / 80, 0, .55)})`;
      this.ctx.lineWidth = 12;
      this.ctx.strokeRect(6, 6, this.canvas.width - 12, this.canvas.height - 12);
    }

    if (settings.showObjectiveArrow) this.drawOffscreenArrow(level, state, camera);

    if (state.mode === "title") this.titleScreen();
    if (state.mode === "paused") this.centerScreen("PAUSED", "Press Esc / P to resume", "#e8eefc");
    if (state.mode === "transition") this.centerScreen("LEVEL COMPLETE", "Loading next district...", "#9fffd8");
    if (state.mode === "gameover") this.centerScreen("CAPTURED", "Press R or Enter to restart", "#ff8a8a");
    if (state.mode === "win") this.centerScreen("BROADCAST COMPLETE", level.nextLevelId ? "Press Enter to continue" : "Final demo cleared. Press R to replay.", "#9fffd8");

    this.ctx.restore();
  }

  private titleScreen(): void {
    this.ctx.fillStyle = "rgba(0,0,0,.70)";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.fillStyle = "#9ec7ff";
    this.ctx.font = "bold 42px system-ui";
    this.ctx.textAlign = "center";
    this.ctx.fillText("ESCAPE THE ELITES", this.canvas.width / 2, 176);
    this.ctx.fillStyle = "#e8eefc";
    this.ctx.font = "bold 26px system-ui";
    this.ctx.fillText("THE BROADCAST", this.canvas.width / 2, 214);
    this.ctx.fillStyle = "#ccd6e6";
    this.ctx.font = "16px system-ui";
    this.ctx.fillText("v13 release candidate foundation: tutorial, feedback, balance, transition flow.", this.canvas.width / 2, 265);
    this.ctx.fillStyle = "#9fffd8";
    this.ctx.font = "bold 18px system-ui";
    this.ctx.fillText("Press Enter / Space / Gamepad A to start", this.canvas.width / 2, 330);
  }

  private centerScreen(title: string, subtitle: string, color: string): void {
    this.ctx.fillStyle = "rgba(0,0,0,.66)";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.fillStyle = color;
    this.ctx.font = "bold 38px system-ui";
    this.ctx.textAlign = "center";
    this.ctx.fillText(title, this.canvas.width / 2, this.canvas.height / 2 - 16);
    this.ctx.fillStyle = "#e8eefc";
    this.ctx.font = "17px system-ui";
    this.ctx.fillText(subtitle, this.canvas.width / 2, this.canvas.height / 2 + 28);
  }

  private drawOffscreenArrow(level: Level, state: GameState, camera: Camera): void {
    if (state.mode !== "playing") return;
    const target = getObjective(level, state).target;
    if (!target) return;
    const tx = target.x + ("w" in target ? target.w / 2 : 0) - camera.x;
    const ty = target.y + ("h" in target ? target.h / 2 : 0) - camera.y;
    if (tx >= 0 && tx <= this.canvas.width && ty >= 0 && ty <= this.canvas.height) return;

    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    const angle = Math.atan2(ty - cy, tx - cx);
    const mx = clamp(cx + Math.cos(angle) * 420, 30, this.canvas.width - 30);
    const my = clamp(cy + Math.sin(angle) * 230, 30, this.canvas.height - 30);

    this.ctx.save();
    this.ctx.translate(mx, my);
    this.ctx.rotate(angle);
    this.ctx.fillStyle = "#9fffd8";
    this.ctx.beginPath();
    this.ctx.moveTo(16, 0);
    this.ctx.lineTo(-8, -10);
    this.ctx.lineTo(-4, 0);
    this.ctx.lineTo(-8, 10);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.restore();
  }

  private nextObjectivePoint(level: Level, state: GameState): Rect | { x: number; y: number } | null {
    if (state.evidenceTaken.size < level.evidence.length) {
      const remaining = level.evidence.filter(e => !state.evidenceTaken.has(e.id));
      remaining.sort((a, b) => Math.hypot(state.player.x - a.x, state.player.y - a.y) - Math.hypot(state.player.x - b.x, state.player.y - b.y));
      return remaining[0] ?? null;
    }
    if (!state.keysOwned.has("archive")) return level.terminals.find(t => t.id === "archive") ?? null;
    if (!state.keysOwned.has("relay")) return level.terminals.find(t => t.id === "security") ?? null;
    if (!state.relayHacked) return level.terminal;
    return { x: level.tower.x + level.tower.w / 2, y: level.tower.y + level.tower.h / 2 };
  }

  private drawSprite(name: SpriteName, x: number, y: number, w: number, h: number, fallback: () => void): void {
    const img = this.assets.sprite(name);
    if (img) this.ctx.drawImage(img, x, y, w, h);
    else fallback();
  }

  private label(text: string, x: number, y: number, color: string): void {
    this.ctx.font = "bold 12px system-ui";
    this.ctx.textAlign = "center";
    this.ctx.fillStyle = "rgba(0,0,0,.48)";
    this.ctx.fillRect(x - 62, y - 14, 124, 19);
    this.ctx.fillStyle = color;
    this.ctx.fillText(text, x, y);
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const radius = Math.min(r, w / 2, h / 2);
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.arcTo(x + w, y, x + w, y + h, radius);
    this.ctx.arcTo(x + w, y + h, x, y + h, radius);
    this.ctx.arcTo(x, y + h, x, y, radius);
    this.ctx.arcTo(x, y, x + w, y, radius);
    this.ctx.closePath();
  }
}
