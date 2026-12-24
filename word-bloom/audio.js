// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Procedural Botanical Web Audio + Haptics
//  * Warm kalimba/marimba pitch-climbing notes on letter wheel drag
//  * Harp arpeggios on word bloom, shimmering cascade on Golden Dewdrops
//  * Auto-mutes while AdMob ads are playing
// ---------------------------------------------------------------------------

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66]; // C5..D6

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.hapticsEnabled = true;
    this.mutedByAd = false;
  }

  _ensure() {
    if (!this.enabled || this.mutedByAd) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) { this.enabled = !!on; }
  setHapticsEnabled(on) { this.hapticsEnabled = !!on; }
  setMutedByAd(m) { this.mutedByAd = !!m; }

  _tone(freq, dur, type = 'sine', gainVal = 0.14, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  haptic(style = 'light') {
    if (!this.hapticsEnabled) return;
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (!H) return;
      if (style === 'selection') H.selectionChanged().catch(() => {});
      else if (style === 'success') H.notification({ type: 'SUCCESS' }).catch(() => {});
      else if (style === 'error') H.notification({ type: 'WARNING' }).catch(() => {});
      else H.impact({ style: style === 'medium' ? 'MEDIUM' : 'LIGHT' }).catch(() => {});
    } catch {}
  }

  playLetterStep(stepIndex) {
    const freq = PENTATONIC[Math.min(stepIndex, PENTATONIC.length - 1)];
    this._tone(freq, 0.16, 'triangle', 0.14, 0);
    this._tone(freq * 2, 0.09, 'sine', 0.04, 0);
    this.haptic('selection');
  }

  playTap() {
    this._tone(440, 0.08, 'triangle', 0.09, 0);
    this.haptic('light');
  }

  playWordFound(multiplier = 1) {
    const boost = Math.min(3, multiplier - 1) * 40;
    this._tone(523.25 + boost, 0.22, 'triangle', 0.16, 0);
    this._tone(659.25 + boost, 0.24, 'triangle', 0.15, 0.07);
    this._tone(783.99 + boost, 0.30, 'sine', 0.16, 0.14);
    this._tone(1046.5 + boost, 0.38, 'sine', 0.13, 0.21);
    this.haptic('medium');
  }

  playGoldenDewdrop() {
    const notes = [880, 1108.73, 1318.51, 1760];
    notes.forEach((f, i) => {
      this._tone(f, 0.32, 'sine', 0.14, i * 0.06);
      this._tone(f * 1.5, 0.18, 'triangle', 0.05, i * 0.06 + 0.01);
    });
    this.haptic('success');
  }

  playBonusWord() {
    this._tone(659.25, 0.18, 'sine', 0.13, 0);
    this._tone(987.77, 0.26, 'sine', 0.13, 0.08);
    this.haptic('light');
  }

  playInvalid() {
    this._tone(210, 0.12, 'triangle', 0.12, 0);
    this._tone(175, 0.15, 'triangle', 0.10, 0.07);
    this.haptic('error');
  }

  playShuffle() {
    this._tone(420, 0.08, 'sine', 0.08, 0);
    this._tone(560, 0.09, 'sine', 0.08, 0.05);
    this.haptic('light');
  }

  playHint() {
    this._tone(783.99, 0.2, 'sine', 0.13, 0);
    this._tone(1174.66, 0.28, 'sine', 0.12, 0.07);
    this.haptic('medium');
  }

  playLevelWin() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => this._tone(f, 0.55, 'triangle', 0.15, i * 0.08));
    this.haptic('success');
  }
}

export const sound = new SoundManager();
