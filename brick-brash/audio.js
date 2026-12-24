// ---------------------------------------------------------------------------
// Brick Nova: Cannon Smash — Procedural Web Audio SFX + Capacitor Haptics
// Pitch-escalating shatter chimes, punchy cannon booms, electric zaps, zero deps.
// ---------------------------------------------------------------------------

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.adPaused = false;
  }

  _ensure() {
    if (this.muted || this.adPaused) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
  }

  setAdPaused(p) {
    this.adPaused = !!p;
  }

  haptic(style = 'light') {
    try {
      const H = window.Capacitor?.Plugins?.Haptics;
      if (!H) return;
      if (style === 'heavy') H.impact({ style: 'HEAVY' }).catch(() => {});
      else if (style === 'medium') H.impact({ style: 'MEDIUM' }).catch(() => {});
      else if (style === 'success') H.notification({ type: 'SUCCESS' }).catch(() => {});
      else H.impact({ style: 'LIGHT' }).catch(() => {});
    } catch {}
  }

  play(name, combo = 1) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (name === 'fire' || name === 'megaFire') {
      const isMega = name === 'megaFire';
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isMega ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isMega ? 150 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(isMega ? 38 : 52, now + (isMega ? 0.28 : 0.18));
      gain.gain.setValueAtTime(isMega ? 0.34 : 0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isMega ? 0.3 : 0.2));
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isMega ? 0.31 : 0.21));
      return;
    }

    if (name === 'glassShatter' || name === 'crystalShatter') {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = name === 'glassShatter' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    if (name === 'tnt' || name === 'quake') {
      const bufLen = Math.floor(ctx.sampleRate * 0.35);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.8);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(name === 'tnt' ? 420 : 260, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
      return;
    }

    if (name === 'lightning') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.linearRampToValueAtTime(340, now + 0.08);
      osc.frequency.linearRampToValueAtTime(1240, now + 0.15);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    if (name === 'split') {
      [660, 880, 1175].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.03);
        gain.gain.setValueAtTime(0.14, now + i * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.18);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.03);
        osc.stop(now + i * 0.03 + 0.19);
      });
      return;
    }

    if (name === 'paint') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (name === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.18, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      });
      return;
    }

    if (name === 'stoneHit' || name === 'glassClink' || name === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = name === 'stoneHit' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(name === 'stoneHit' ? 140 : name === 'glassClink' ? 1180 : 520, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }
}

export const sound = new SoundEngine();
