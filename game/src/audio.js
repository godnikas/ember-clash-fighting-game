// Procedural sound for Ember Clash: every effect is synthesized with WebAudio,
// no audio files. A tiny pentatonic loop plays under the fight.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.muted = false;
  }

  /** Must be called from a user gesture at least once. Safe to call repeatedly. */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // No audio on this machine/browser: the game plays silent.
    }
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ready || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // ignore
    }
  }

  noise(dur, vol, lowpass) {
    if (!this.ready || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // ignore
    }
  }

  swing() { this.noise(0.09, 0.12, 2400); }
  hit() { this.noise(0.12, 0.35, 1400); this.tone(140, 0.12, 'square', 0.22, 60); }
  heavyHit() { this.noise(0.2, 0.45, 900); this.tone(90, 0.22, 'sawtooth', 0.3, 40); }
  block() { this.tone(620, 0.07, 'triangle', 0.18, 480); this.noise(0.05, 0.12, 3200); }
  jump() { this.tone(280, 0.14, 'sine', 0.14, 560); }
  ko() {
    this.tone(392, 0.5, 'sawtooth', 0.25, 98);
    this.tone(196, 0.7, 'square', 0.2, 49);
    this.noise(0.5, 0.3, 700);
  }
  special() { this.tone(220, 0.35, 'sawtooth', 0.25, 880); this.noise(0.3, 0.25, 1800); }
  roundStart() { this.tone(523, 0.12, 'triangle', 0.25); setTimeout(() => this.tone(784, 0.2, 'triangle', 0.25), 120); }
  select() { this.tone(660, 0.08, 'triangle', 0.2, 880); }

  /** Quiet taiko-and-flute loop: a drum pulse with a pentatonic pluck on top. */
  startMusic() {
    if (!this.ready || this.musicTimer) return;
    const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ready || this.muted) return;
      if (step % 2 === 0) this.tone(step % 8 === 4 ? 65 : 55, 0.18, 'sine', 0.32, 40);
      if (step % 4 === 2) this.noise(0.05, 0.08, 5000);
      if (step % 3 === 0) {
        const note = scale[(step * 7 + 3) % scale.length];
        this.tone(note, 0.35, 'triangle', 0.07);
      }
      step += 1;
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
