import { formatTime, haptic } from "./utils.js";

export class RestTimer {
  constructor({ onTick, onDone }) {
    this.onTick = onTick;
    this.onDone = onDone;
    this.interval = null;
    this.total = 0;
    this.remaining = 0;
    this.endAt = 0;
  }

  start(seconds) {
    this.stop(false);
    this.total = seconds;
    this.remaining = seconds;
    this.endAt = Date.now() + seconds * 1000;
    this.onTick?.(this.snapshot());
    this.interval = window.setInterval(() => this.tick(), 250);
  }

  tick() {
    this.remaining = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    this.onTick?.(this.snapshot());
    if (this.remaining <= 0) this.stop(true);
  }

  stop(done = false) {
    if (this.interval) window.clearInterval(this.interval);
    this.interval = null;
    if (done) {
      haptic([20, 40, 20]);
      this.beep();
      this.onDone?.();
    }
  }

  reset() {
    if (this.total) this.start(this.total);
  }

  snapshot() {
    const progress = this.total ? 1 - this.remaining / this.total : 0;
    return { total: this.total, remaining: this.remaining, label: formatTime(this.remaining), progress };
  }

  beep() {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      const context = new AudioCtor();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 720;
      gain.gain.value = 0.025;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.16);
    } catch {
      // Audio can be blocked until the user interacts with the page.
    }
  }
}
