// ---------------------------------------------------------------------------
// Comet Plop — Procedural WebAudio Cosmic Chime Synth & Capacitor Haptics
// ---------------------------------------------------------------------------

const PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];

class CosmicAudio {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.hapticsEnabled = true;
    this.adMuted = false;
  }

  setPreferences({ sound, haptics }) {
    if (typeof sound === 'boolean') this.soundEnabled = sound;
    if (typeof haptics === 'boolean') this.hapticsEnabled = haptics;
  }

  setAdMuted(muted) {
    this.adMuted = !!muted;
  }

  _ensureCtx() {
    if (!this.soundEnabled || this.adMuted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try { this.ctx = new AudioCtx(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _haptic(kind, style = 'LIGHT') {
    if (!this.hapticsEnabled || typeof window === 'undefined') return;
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (!H) return;
      if (kind === 'impact') H.impact({ style }).catch(() => {});
      else if (kind === 'notification') H.notification({ type: style }).catch(() => {});
      else if (kind === 'selection') H.selectionChanged().catch(() => {});
    } catch {}
  }

  playTap() {
    this._haptic('selection');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playDrop(tier) {
    this._haptic('impact', 'LIGHT');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = Math.max(190, 420 - tier * 36);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.11);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playCollide(intensity = 0.4) {
    const ctx = this._ensureCtx();
    if (!ctx || intensity < 0.18) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640 + intensity * 320, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    g.gain.setValueAtTime(Math.min(0.06, intensity * 0.06), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playMerge(tier, combo = 1) {
    this._haptic('impact', tier >= 5 || combo >= 2 ? 'HEAVY' : 'MEDIUM');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(PENTATONIC.length - 1, tier + Math.min(3, combo - 1));
    const freq = PENTATONIC[idx];

    [1, 1.5, 2].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      const t0 = now + i * 0.025;
      osc.frequency.setValueAtTime(freq * mult, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * mult * 1.03, t0 + 0.24);
      const peak = i === 0 ? 0.15 : i === 1 ? 0.07 : 0.04;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  playPulse() {
    this._haptic('notification', 'SUCCESS');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep resonant gravity swell
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(196, now + 0.22);
    sub.frequency.exponentialRampToValueAtTime(74, now + 0.62);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.22, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.66);

    // Shimmering harmonic arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }

  playCoin() {
    this._haptic('selection');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.06;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  playOverflow() {
    this._haptic('notification', 'WARNING');
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 261.63, 196].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.11;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.11, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }
}

export const audio = new CosmicAudio();
