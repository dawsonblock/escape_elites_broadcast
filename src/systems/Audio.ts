export class AudioManager {
  muted = false;
  private context: AudioContext | null = null;

  private ctx(): AudioContext {
    const webkit = window as unknown as { webkitAudioContext?: typeof AudioContext };
    this.context ??= new (window.AudioContext || webkit.webkitAudioContext!)();
    return this.context;
  }

  tone(freq: number, duration = 0.06, gainValue = 0.045, type: OscillatorType = "sine"): void {
    if (this.muted) return;

    try {
      const c = this.ctx();
      const osc = c.createOscillator();
      const gain = c.createGain();

      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainValue, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + duration);
    } catch {}
  }

  pickup(): void { this.tone(580, 0.06, 0.05, "triangle"); }
  terminal(): void { this.tone(330, 0.05, 0.045, "square"); }
  rotate(): void { this.tone(260, 0.035, 0.032, "square"); }
  alert(): void { this.tone(160, 0.07, 0.05, "sawtooth"); }
  fail(): void { this.tone(90, 0.22, 0.05, "sawtooth"); }
  transition(): void { this.tone(500, 0.08, 0.04, "triangle"); }
  solved(): void {
    this.tone(640, 0.08, 0.055, "triangle");
    window.setTimeout(() => this.tone(820, 0.09, 0.045, "triangle"), 80);
  }
  broadcast(): void {
    this.tone(760, 0.12, 0.055, "triangle");
    window.setTimeout(() => this.tone(940, 0.18, 0.045, "triangle"), 120);
  }
}
