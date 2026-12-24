// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Full-Bleed Sunlit Botanical Garden Canvas
//  * Atmospheric sunlit sky, dappled canopy leaves, drifting golden pollen
//  * Reactive blooming garden flowers that unfurl with Bloom Multiplier (x1..x4)
//  * Juicy petal & golden dewdrop particle burst system
// ---------------------------------------------------------------------------

const PALETTES = {
  meadow: {
    skyTop: '#245836',
    skyMid: '#3C7A47',
    skyBot: '#1E4029',
    sun: 'rgba(255, 238, 168, 0.28)',
    beam: 'rgba(255, 244, 194, 0.08)',
    leaf1: '#235230',
    leaf2: '#336F3E',
    mote: '#FFE99A',
    flower: ['#FFB7C5', '#FFE07D', '#FFF7E8', '#FF94A8'],
  },
  sakura: {
    skyTop: '#4A253B',
    skyMid: '#7D3E5E',
    skyBot: '#2E1728',
    sun: 'rgba(255, 214, 230, 0.30)',
    beam: 'rgba(255, 224, 238, 0.09)',
    leaf1: '#4C2138',
    leaf2: '#7A3555',
    mote: '#FFD4E6',
    flower: ['#FFC2D9', '#FFE8F0', '#FF99BE', '#FFE49E'],
  },
  conservatory: {
    skyTop: '#123F3B',
    skyMid: '#1F6A5F',
    skyBot: '#0E2E2B',
    sun: 'rgba(176, 255, 228, 0.26)',
    beam: 'rgba(186, 255, 232, 0.08)',
    leaf1: '#12463E',
    leaf2: '#1F6E5F',
    mote: '#A8FFE4',
    flower: ['#88F5D4', '#FFF3B0', '#C4FFF0', '#6ADBC0'],
  },
  starlight: {
    skyTop: '#151B3D',
    skyMid: '#26316B',
    skyBot: '#10142D',
    sun: 'rgba(255, 224, 130, 0.24)',
    beam: 'rgba(196, 214, 255, 0.07)',
    leaf1: '#1A2454',
    leaf2: '#2A387A',
    mote: '#FFE184',
    flower: ['#FFD875', '#B9C8FF', '#FFF3CC', '#9BAEFF'],
  },
  palace: {
    skyTop: '#4A2358',
    skyMid: '#7A3F78',
    skyBot: '#2C1436',
    sun: 'rgba(255, 226, 140, 0.34)',
    beam: 'rgba(255, 236, 176, 0.10)',
    leaf1: '#3E2248',
    leaf2: '#6A3A2A',
    mote: '#FFE6A0',
    flower: ['#FFD36B', '#E58BD6', '#FFF4CC', '#C77DFF'],
  },
  wisteria: {
    skyTop: '#1B1A45',
    skyMid: '#3A3678',
    skyBot: '#12112E',
    sun: 'rgba(214, 206, 255, 0.28)',
    beam: 'rgba(222, 216, 255, 0.08)',
    leaf1: '#232152',
    leaf2: '#3B3680',
    mote: '#E3DCFF',
    flower: ['#B9A8FF', '#E6DEFF', '#9C86F0', '#FFF1B8'],
  },
};

export class GardenBackdrop {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.themeId = 'meadow';
    this.bloomLevel = 1; // 1..4
    this.bloomProgress = 0.25;
    this.t = 0;
    this.w = 0;
    this.h = 0;
    this.motes = [];
    this.bursts = [];
    this.raf = null;
    this.lastTs = 0;

    this.resize();
    this._initMotes();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _initMotes() {
    this.motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * (this.w || 440),
      y: Math.random() * (this.h || 956),
      r: 1.5 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  setTheme(id) {
    this.themeId = PALETTES[id] ? id : 'meadow';
  }

  setBloomMultiplier(mult) {
    this.bloomLevel = Math.max(1, Math.min(4, mult || 1));
  }

  spawnBurst(x, y, { golden = false, count = 18 } = {}) {
    const pal = PALETTES[this.themeId] || PALETTES.meadow;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (golden ? 95 : 65) + Math.random() * 120;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: golden ? 5 + Math.random() * 5 : 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        life: 1,
        decay: 0.9 + Math.random() * 0.6,
        golden,
        color: golden
          ? (i % 2 === 0 ? '#FFE169' : '#FFF7C2')
          : pal.flower[i % pal.flower.length],
      });
    }
  }

  start() {
    if (this.raf) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.t += dt;
      this._render(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  _drawLeaf(ctx, x, y, len, wid, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  _drawFlower(ctx, x, y, radius, petals, color, openFactor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.t * 0.12);
    const r = radius * (0.55 + 0.55 * openFactor);
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / petals);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.25 + 0.35 * openFactor;
      ctx.beginPath();
      ctx.ellipse(r * 0.52, 0, r * 0.52, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 0.55 + 0.3 * openFactor;
    ctx.fillStyle = '#FFE07D';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _render(dt) {
    const ctx = this.ctx;
    const { w, h } = this;
    const pal = PALETTES[this.themeId] || PALETTES.meadow;

    const targetBloom = this.bloomLevel / 4;
    this.bloomProgress += (targetBloom - this.bloomProgress) * Math.min(1, dt * 4);

    // 1. Rich sunlit garden sky/foliage depth gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal.skyTop);
    bg.addColorStop(0.52, pal.skyMid);
    bg.addColorStop(1, pal.skyBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Warm radial sunlit crown glow
    const glowR = Math.max(w, h) * (0.62 + 0.14 * this.bloomProgress);
    const sun = ctx.createRadialGradient(w * 0.5, h * 0.18, 12, w * 0.5, h * 0.22, glowR);
    sun.addColorStop(0, pal.sun);
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // 3. Soft diagonal sunbeams
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(this.t * 0.35 + i * 1.4) * 18;
      ctx.fillStyle = pal.beam;
      ctx.beginPath();
      const x0 = w * (0.18 + i * 0.3) + sway;
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 75, 0);
      ctx.lineTo(x0 - 80, h);
      ctx.lineTo(x0 - 175, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Layered corner canopy leaves (calm, low-contrast framing)
    const swayA = Math.sin(this.t * 0.7) * 0.04;
    const swayB = Math.cos(this.t * 0.6) * 0.04;
    this._drawLeaf(ctx, -18, 30, 150, 42, 0.35 + swayA, pal.leaf1);
    this._drawLeaf(ctx, -10, 88, 118, 32, 0.15 + swayB, pal.leaf2);
    this._drawLeaf(ctx, w + 18, 36, 150, 42, Math.PI - 0.35 - swayA, pal.leaf1);
    this._drawLeaf(ctx, w + 10, 96, 118, 32, Math.PI - 0.15 - swayB, pal.leaf2);

    // Bottom botanical border fronds
    this._drawLeaf(ctx, -20, h - 30, 165, 46, -0.45 + swayA, pal.leaf1);
    this._drawLeaf(ctx, w + 20, h - 30, 165, 46, Math.PI + 0.45 - swayA, pal.leaf1);

    // 5. Reactive Bloom Multiplier corner flowers (bloom wider as multiplier rises!)
    this._drawFlower(ctx, 34, 90, 26, 6, pal.flower[0], this.bloomProgress);
    this._drawFlower(ctx, w - 36, 98, 24, 6, pal.flower[1], this.bloomProgress);
    this._drawFlower(ctx, 30, h - 92, 30, 6, pal.flower[2], this.bloomProgress);
    this._drawFlower(ctx, w - 32, h - 96, 28, 6, pal.flower[3], this.bloomProgress);

    // 6. Floating sunlit pollen motes
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.t + m.phase) * 8) * dt;
      m.y += m.vy * dt;
      if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
      if (m.x < -12) m.x = w + 12;
      if (m.x > w + 12) m.x = -12;
      const alpha = 0.22 + 0.28 * Math.sin(this.t * 1.8 + m.phase);
      ctx.fillStyle = pal.mote;
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 7. Particle bursts (petals & golden dewdrop sparkles)
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      p.rot += p.vrot * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.golden) {
        // 4-point sparkle diamond
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.45, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.45, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        // Soft blossom petal
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
