import type { Level, Rect } from "../core/types";
import { aabb, segmentIntersectsRect } from "../core/math";

export class CollisionSystem {
  constructor(private readonly level: Level, private readonly isDoorOpen: (id: string) => boolean) {}

  collidesSolid(body: Rect): boolean {
    if (this.level.walls.some(w => aabb(body, w))) return true;
    if (this.level.cover.some(c => aabb(body, c))) return true;
    return this.level.doors.some(d => !this.isDoorOpen(d.id) && aabb(body, d));
  }

  segmentBlocked(x1: number, y1: number, x2: number, y2: number): boolean {
    for (const w of this.level.walls) if (segmentIntersectsRect(x1, y1, x2, y2, w)) return true;
    for (const c of this.level.cover) if (segmentIntersectsRect(x1, y1, x2, y2, c)) return true;
    for (const d of this.level.doors) if (!this.isDoorOpen(d.id) && segmentIntersectsRect(x1, y1, x2, y2, d)) return true;
    return false;
  }
}
