import type { Level, Player } from "./types";
import { clamp } from "./math";

export class Camera {
  x = 0;
  y = 0;

  constructor(public readonly width: number, public readonly height: number) {}

  follow(player: Player, level: Level, snap = false, reducedMotion = false): void {
    const targetX = player.x - this.width / 2;
    const targetY = player.y - this.height / 2;
    const smoothing = reducedMotion ? 0.32 : 0.16;

    if (snap) {
      this.x = targetX;
      this.y = targetY;
    } else {
      this.x += (targetX - this.x) * smoothing;
      this.y += (targetY - this.y) * smoothing;
    }

    this.x = clamp(this.x, 0, Math.max(0, level.world.width - this.width));
    this.y = clamp(this.y, 0, Math.max(0, level.world.height - this.height));
  }
}
