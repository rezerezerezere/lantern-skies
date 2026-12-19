// Procedural cockpit audio: engine hum tied to throttle, a soft chime for
// each ring, and a low thump on touchdown. Starts on the first key or click,
// as browsers require a gesture before sound.

export class CockpitAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    this.engine = this.ctx.createOscillator();
    this.engine.type = "sawtooth";
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 420;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engine.start();

    this.wind = this.ctx.createOscillator();
    this.wind.type = "triangle";
    this.wind.frequency.value = 92;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0;
    this.wind.connect(this.windGain).connect(this.master);
    this.wind.start();
  }

  update(throttle, speed) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(58 + throttle * 96, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + throttle * 720, t, 0.1);
    this.engineGain.gain.setTargetAtTime(0.025 + throttle * 0.05, t, 0.1);
    this.wind.frequency.setTargetAtTime(70 + speed * 0.55, t, 0.15);
    this.windGain.gain.setTargetAtTime(Math.min(0.035, speed / 5200), t, 0.15);
  }

  chime(perfect) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = perfect ? [880, 1318, 1760] : [880, 1174];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.16, t + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.55);
      osc.connect(gain).connect(this.master);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.6);
    });
  }

  thump() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.35);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
