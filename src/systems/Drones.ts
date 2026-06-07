import type { Drone, GameState, Vec2 } from "../core/types";

export class DroneSystem {
  constructor(
    private readonly segmentBlocked: (x1: number, y1: number, x2: number, y2: number) => boolean,
    private readonly onAlert: () => void
  ) {}

  update(state: GameState, dt: number): void {
    for (const d of state.drones) {
      d.alertPulse = Math.max(0, d.alertPulse - dt);
      const sees = this.canSeePlayer(state, d);

      if (sees) {
        if (d.state !== "chase") {
          d.alertPulse = 1;
          this.onAlert();
        }
        d.state = "chase";
        d.searchTimer = 2.8;
        d.lastSeenX = state.player.x;
        d.lastSeenY = state.player.y;
      } else if (d.state === "chase") {
        d.state = "search";
      }

      if (d.state === "search") {
        d.searchTimer -= dt;
        if (d.searchTimer <= 0) d.state = "patrol";
      }

      if (d.state === "chase") {
        this.moveToward(d, { x: state.player.x, y: state.player.y }, d.speed * 1.2, dt);
      } else if (d.state === "search" && d.lastSeenX !== null && d.lastSeenY !== null) {
        this.moveToward(d, { x: d.lastSeenX, y: d.lastSeenY }, d.speed * 0.72, dt);
      } else {
        const target = d.path[d.target] ?? d.path[0] ?? { x: d.x, y: d.y };
        const arrived = this.moveToward(d, target, d.speed, dt);
        if (arrived) d.target = (d.target + 1) % Math.max(1, d.path.length);
      }
    }
  }

  canSeePlayer(state: GameState, d: Drone): boolean {
    const p = state.player;
    const toP = { x: p.x - d.x, y: p.y - d.y };
    const distance = Math.hypot(toP.x, toP.y);
    if (distance <= 0 || distance > d.sight) return false;

    const facing = { x: Math.cos(d.angle), y: Math.sin(d.angle) };
    const dot = (toP.x / distance) * facing.x + (toP.y / distance) * facing.y;
    const cone = Math.cos(Math.PI / 4.15);
    if (dot < cone) return false;

    return !this.segmentBlocked(d.x, d.y, p.x, p.y);
  }

  private moveToward(d: Drone, target: Vec2, speed: number, dt: number): boolean {
    const vx = target.x - d.x;
    const vy = target.y - d.y;
    const distance = Math.hypot(vx, vy);
    if (distance < 5) return true;

    d.x += (vx / distance) * speed * dt;
    d.y += (vy / distance) * speed * dt;
    d.angle = Math.atan2(vy, vx);
    return false;
  }
}
