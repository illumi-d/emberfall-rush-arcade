// Emberfall Rush — all sound is synthesised with WebAudio. No audio files,
// no network: a tiny oscillator + gain envelope per effect, plus a soft
// two-note lantern drone that hums under the title screen.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.droneNodes = null;
  }

  // Browsers only allow audio after a user gesture; call from the first
  // key / click and every later call is a cheap no-op.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() { this.tone(720, 0.07, 'square', 0.07, 320); }
  hit() { this.tone(190, 0.1, 'triangle', 0.16, 90); }
  kill() {
    this.tone(520, 0.12, 'sawtooth', 0.12, 140);
    this.tone(780, 0.1, 'sine', 0.1, 260);
  }
  hurt() {
    this.tone(140, 0.28, 'sawtooth', 0.22, 55);
    this.tone(90, 0.3, 'square', 0.12, 40);
  }
  pickup() { this.tone(880, 0.12, 'sine', 0.14, 1320); }
  dash() { this.tone(300, 0.14, 'sine', 0.1, 900); }
  wave() {
    this.tone(440, 0.16, 'triangle', 0.14, 440);
    setTimeout(() => this.tone(660, 0.2, 'triangle', 0.14, 660), 110);
  }
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.16), i * 130));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.15), i * 170));
  }

  startDrone() {
    if (!this.ctx || this.droneNodes || this.muted) return;
    const mk = (freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.035;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      return { osc, gain };
    };
    this.droneNodes = [mk(110), mk(165)];
  }

  stopDrone() {
    if (!this.droneNodes) return;
    for (const n of this.droneNodes) {
      try { n.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); n.osc.stop(this.ctx.currentTime + 0.5); } catch { /* already stopped */ }
    }
    this.droneNodes = null;
  }
}
