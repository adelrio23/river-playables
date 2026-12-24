// ---------------------------------------------------------------------------
// Wing Pop: Tap & Fly — Procedural Web Audio SFX + Capacitor Haptics
// Includes pitch-escalating Pop-Bubble chimes & warm Golden Thermal whoosh
// ---------------------------------------------------------------------------

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

const hapticsPlugin = () => {
  try {
    const c = window.Capacitor;
    if (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Haptics) {
      return c.Plugins.Haptics;
    }
  } catch {}
  return null;
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.hapticsEnabled = true;
    this.mutedByAd = false;
  }

  setEnabled(on) { this.enabled = Boolean(on); }
  setHapticsEnabled(on) { this.hapticsEnabled = Boolean(on); }
  setMutedByAd(m) { this.mutedByAd = Boolean(m); }

  _ensureCtx() {
    if (!this.enabled || this.mutedByAd) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  haptic(kind = 'light') {
    if (!this.hapticsEnabled || this.mutedByAd) return;
    const H = hapticsPlugin();
    if (!H) return;
    try {
      if (kind === 'selection') H.selectionChanged();
      else if (kind === 'success') H.notification({ type: 'SUCCESS' });
      else if (kind === 'warning') H.notification({ type: 'WARNING' });
      else if (kind === 'error') H.notification({ type: 'ERROR' });
      else if (kind === 'heavy') H.impact({ style: 'HEAVY' });
      else if (kind === 'medium') H.impact({ style: 'MEDIUM' });
      else H.impact({ style: 'LIGHT' });
    } catch {}
  }

  _tone(freq, dur, type = 'sine', vol = 0.14, freqEnd = null, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  flap() {
    this._tone(270, 0.11, 'triangle', 0.12, 520);
    this._tone(540, 0.07, 'sine', 0.05, 760, 0.01);
    this.haptic('light');
  }

  popBubble(combo = 1, isCrystal = false) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (combo - 1) % PENTATONIC.length));
    const base = PENTATONIC[idx];
    // Crisp bubbly pitch sweep + sparkling overtone
    this._tone(base * 0.72, 0.09, 'sine', 0.16, base * 1.28);
    this._tone(base * 1.5, 0.18, 'triangle', 0.10, base * 1.62, 0.03);
    if (isCrystal) {
      this._tone(base * 2.0, 0.24, 'sine', 0.11, base * 2.25, 0.05);
    }
    this.haptic(isCrystal ? 'medium' : 'selection');
  }

  thermal() {
    this._tone(340, 0.28, 'sine', 0.11, 680);
    this._tone(510, 0.30, 'triangle', 0.08, 880, 0.05);
    this.haptic('light');
  }

  gate(streak = 1, fever = false) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (streak - 1) % PENTATONIC.length));
    const base = PENTATONIC[idx];
    this._tone(base, 0.15, 'sine', 0.10, base * 1.03);
    if (fever) this._tone(base * 2, 0.22, 'triangle', 0.09, base * 2.1, 0.03);
    this.haptic('selection');
  }

  coin() {
    this._tone(1174.66, 0.09, 'sine', 0.11);
    this._tone(1567.98, 0.14, 'sine', 0.10, null, 0.045);
    this.haptic('light');
  }

  feverStart() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this._tone(f, 0.26, 'triangle', 0.13, f * 1.05, i * 0.045);
    });
    this.haptic('success');
  }

  stageClear() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this._tone(f, 0.32, 'sine', 0.14, null, i * 0.06);
    });
    this.haptic('success');
  }

  powerup() {
    this._tone(440, 0.14, 'triangle', 0.13, 880);
    this._tone(660, 0.18, 'sine', 0.11, 1320, 0.05);
    this.haptic('medium');
  }

  shieldSave() {
    this._tone(740, 0.16, 'triangle', 0.16, 360);
    this._tone(980, 0.22, 'sine', 0.12, 1480, 0.04);
    this.haptic('heavy');
  }

  crash() {
    this._tone(190, 0.24, 'sawtooth', 0.16, 58);
    this._tone(115, 0.28, 'triangle', 0.18, 42, 0.02);
    this.haptic('error');
  }

  medal() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this._tone(f, 0.28, 'sine', 0.12, null, i * 0.065);
    });
    this.haptic('success');
  }

  uiTap() {
    this._tone(620, 0.06, 'sine', 0.08, 760);
    this.haptic('selection');
  }
}

export const Audio = new SoundEngine();
