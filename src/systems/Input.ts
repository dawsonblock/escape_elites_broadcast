import type { InputSnapshot } from "../core/types";

export class Input {
  private keys = new Set<string>();
  private pressed = new Set<string>();
  private previousAction = false;

  constructor(private readonly root: Document = document) {
    window.addEventListener("keydown", e => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      this.keys.add(e.key);
      this.pressed.add(e.key);
    });
    window.addEventListener("keyup", e => this.keys.delete(e.key));

    for (const btn of this.root.querySelectorAll<HTMLElement>("[data-key]")) {
      const key = btn.getAttribute("data-key");
      if (!key) continue;
      const down = (e: Event) => {
        e.preventDefault();
        this.keys.add(key);
        btn.classList.add("active");
      };
      const up = (e: Event) => {
        e.preventDefault();
        this.keys.delete(key);
        btn.classList.remove("active");
      };
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("pointerleave", up);
    }
  }

  consume(key: string): boolean {
    if (!this.keys.has(key)) return false;
    this.keys.delete(key);
    return true;
  }

  snapshot(): InputSnapshot {
    const gp = this.readGamepad();
    let x = gp.x;
    let y = gp.y;

    if (this.keys.has("ArrowLeft") || this.keys.has("a") || this.keys.has("A")) x -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("d") || this.keys.has("D")) x += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("w") || this.keys.has("W")) y -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("s") || this.keys.has("S")) y += 1;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }

    const action = this.keys.has("e") || this.keys.has("E") || this.keys.has(" ") || gp.action;
    const actionStarted = action && !this.previousAction;
    this.previousAction = action;

    const start = this.keys.has("Enter") || this.pressed.has("Enter") || gp.start;
    this.pressed.clear();

    return {
      x,
      y,
      action,
      actionStarted,
      sneak: this.keys.has("Shift") || gp.sneak,
      start
    };
  }

  private readGamepad(): { x: number; y: number; action: boolean; sneak: boolean; start: boolean } {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find(Boolean);
    if (!gp) return { x: 0, y: 0, action: false, sneak: false, start: false };

    const ax0 = gp.axes[0] || 0;
    const ax1 = gp.axes[1] || 0;

    return {
      x: Math.abs(ax0) > 0.18 ? ax0 : 0,
      y: Math.abs(ax1) > 0.18 ? ax1 : 0,
      action: Boolean(gp.buttons[0]?.pressed),
      sneak: Boolean(gp.buttons[6]?.pressed || gp.buttons[7]?.pressed),
      start: Boolean(gp.buttons[9]?.pressed)
    };
  }
}
