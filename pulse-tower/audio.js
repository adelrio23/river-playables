// ---------------------------------------------------------------------------
// Pulse Tower — Procedural Harmonic Web Audio + Capacitor Haptics
//  * Pitch-climbing luminous chimes on Perfect streaks (16-step major/pentatonic)
//  * Pulse-Expand sub-bass + Neon Prism Overdrive chord
//  * Slice swoosh, power-up synth cues, readable tumble impact, coin fanfare
//  * Automatically muted while ads are open; safe web no-op for Haptics
// ---------------------------------------------------------------------------

// C major pentatonic + luminous 9th intervals climbing 2+ octaves
const PERFECT_FREQS = [
  261.63, 293.66, 329.63, 392.00, 440.00,
  523.25, 587.33, 659.25, 783.99, 880.00,
  1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00,
];

function getHaptics() {
  try {
    const c = window.Capacitor;
    if (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Haptics) {
      return c.Plugins.Haptics;
    }
  } catch {}
  return null;
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.adMuted = false;
  }

  _ensure() {
    if (!this.enabled || this.adMuted) return null;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(v) {
    this.enabled = !!v;
  }

  setAdMuted(v) {
    this.adMuted = !!v;
  }

  unlock() {
    this._ensure();
  }

  haptic(kind = 'light') {
    const H = getHaptics();
    if (!H) return;
    try {
      if (kind === 'heavy') H.impact({ style: 'HEAVY' });
      else if (kind === 'medium') H.impact({ style: 'MEDIUM' });
      else if (kind === 'success') H.notification({ type: 'SUCCESS' });
      else if (kind === 'error') H.notification({ type: 'ERROR' });
      else if (kind === 'selection') H.selectionChanged();
      else H.impact({ style: 'LIGHT' });
    } catch {}
  }

  _tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, slideTo = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  playDropSlice(ratio = 0.7) {
    const base = 190 + ratio * 110;
    this._tone(base, 0.14, 'triangle', 0.15, 0, base * 0.78);
    this._tone(base * 2.02, 0.09, 'sine', 0.07, 0.01, base * 1.4);
    this.haptic('light');
  }

  playPerfect(streak = 1, overdrive = false) {
    const idx = Math.min(PERFECT_FREQS.length - 1, Math.max(0, streak - 1));
    const f = PERFECT_FREQS[idx];
    this._tone(f, 0.28, 'sine', 0.17, 0);
    this._tone(f * 2, 0.22, 'triangle', 0.07, 0.015);
    if (overdrive) {
      this._tone(f * 1.5, 0.26, 'sine', 0.08, 0.03);
    }
    this.haptic(overdrive ? 'medium' : 'selection');
  }

  playPulseExpand() {
    // Deep warm sub-pulse + radiant Prism Overdrive chord
    this._tone(110, 0.42, 'sine', 0.22, 0, 146.83);
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      this._tone(f, 0.45, i % 2 === 0 ? 'sine' : 'triangle', 0.11, i * 0.035);
    });
    this.haptic('success');
  }

  playPowerUp(type) {
    if (type === 'anchor') {
      this._tone(320, 0.18, 'triangle', 0.15, 0, 640);
      this._tone(640, 0.24, 'sine', 0.13, 0.06, 960);
    } else if (type === 'slowmo') {
      this._tone(680, 0.34, 'sine', 0.14, 0, 260);
      this._tone(510, 0.30, 'triangle', 0.08, 0.04, 210);
    } else {
      this._tone(392, 0.18, 'sine', 0.15, 0, 587.33);
      this._tone(587.33, 0.28, 'triangle', 0.12, 0.06, 880);
    }
    this.haptic('medium');
  }

  playMiss() {
    this._tone(175, 0.28, 'sawtooth', 0.13, 0, 68);
    this._tone(125, 0.36, 'triangle', 0.16, 0.05, 52);
    this.haptic('error');
  }

  playCoin() {
    this._tone(880, 0.12, 'sine', 0.11, 0);
    this._tone(1318.51, 0.18, 'sine', 0.12, 0.055);
    this.haptic('selection');
  }

  playPurchase() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, 0.28, 'triangle', 0.13, i * 0.055);
    });
    this.haptic('success');
  }

  playButton() {
    this._tone(520, 0.06, 'sine', 0.07, 0, 620);
    this.haptic('selection');
  }

  playEchoPulse() {
    this._tone(196, 0.36, 'sine', 0.18, 0, 392);
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      this._tone(f, 0.34, 'triangle', 0.10, i * 0.04, f * 1.12);
    });
    this.haptic('success');
  }

  playBlueprintMatch() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this._tone(f, 0.38, 'sine', 0.12, i * 0.045);
    });
    this.haptic('success');
  }

  playDenied() {
    this._tone(210, 0.09, 'triangle', 0.06, 0, 170);
    this.haptic('light');
  }
}

export const audio = new SoundEngine();
