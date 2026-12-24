// ---------------------------------------------------------------------------
// Wing Pop: Tap & Fly — Build 2 Commercial 60fps Canvas Renderer
//  * Original organic sky-world formations: Floating Sky-Islands, asymmetric
//    Living Crystal Spires, and Rotating Wind-Pinwheels.
//  * Shimmering Golden Thermal Updrafts with rising wind ribbons & sparkles.
//  * Iridescent Pop Bubbles & Cracked Crystal Orbs with pop shockwave rings.
//  * 3 Shifting Sky Chapters: Sunlit Canopy -> Amber Canyon -> Starlit Aurora.
//  * Expressive Squash-and-Stretch Bird with Hold-to-Glide airflow ribbons.
// ---------------------------------------------------------------------------

import {
  VIRTUAL_HEIGHT,
  GROUND_HEIGHT,
  PLAYABLE_BOTTOM,
  BIRD_SKINS,
  TRAILS,
  PHYSICS,
} from './engine.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpColor(c1, c2, t) {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

const CHAPTER_PALETTES = [
  // Chapter 0: Sunlit Canopy
  {
    zenith: '#1864DC',
    mid: '#49B6FF',
    horizon: '#C8F4FF',
    sunColor: '#FFF7C2',
    sunGlow: 'rgba(255, 241, 168, 0.58)',
    islandTop: '#34D399',
    islandTopDark: '#059669',
    islandRock: '#64748B',
    islandRockDark: '#334155',
    vineColor: '#10B981',
    cloudColor: 'rgba(255, 255, 255, 0.54)',
    crystalMain: '#22D3EE',
    crystalLight: '#CFFAFE',
    crystalDeep: '#0E7490',
    crystalGlow: 'rgba(34, 211, 238, 0.52)',
    pinwheelWood: '#D97706',
    pinwheelSail: '#38BDF8',
    starAlpha: 0,
    auroraAlpha: 0,
  },
  // Chapter 1: Amber Canyon
  {
    zenith: '#4C2468',
    mid: '#D95B6B',
    horizon: '#FFD08A',
    sunColor: '#FFE89E',
    sunGlow: 'rgba(255, 178, 88, 0.65)',
    islandTop: '#F59E0B',
    islandTopDark: '#B45309',
    islandRock: '#9A4E3B',
    islandRockDark: '#5C2B23',
    vineColor: '#D97706',
    cloudColor: 'rgba(255, 226, 198, 0.48)',
    crystalMain: '#FB923C',
    crystalLight: '#FFEDD5',
    crystalDeep: '#9A3412',
    crystalGlow: 'rgba(251, 146, 60, 0.55)',
    pinwheelWood: '#78350F',
    pinwheelSail: '#FDE047',
    starAlpha: 0.30,
    auroraAlpha: 0.12,
  },
  // Chapter 2: Starlit Aurora
  {
    zenith: '#0B1030',
    mid: '#1E2D6B',
    horizon: '#3D529E',
    sunColor: '#E0F2FE',
    sunGlow: 'rgba(125, 211, 252, 0.45)',
    islandTop: '#2DD4BF',
    islandTopDark: '#0F766E',
    islandRock: '#3E4273',
    islandRockDark: '#1F2247',
    vineColor: '#5EEAD4',
    cloudColor: 'rgba(165, 180, 252, 0.35)',
    crystalMain: '#A78BFA',
    crystalLight: '#EDE9FE',
    crystalDeep: '#4C1D95',
    crystalGlow: 'rgba(167, 139, 250, 0.6)',
    pinwheelWood: '#4338CA',
    pinwheelSail: '#2DD4BF',
    starAlpha: 0.94,
    auroraAlpha: 0.88,
  },
];

export class WingPopRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.trailPoints = [];
    this.shake = 0;
    this.scrollDist = 0;
    this.chapterBlend = 0;

    this.stars = Array.from({ length: 52 }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000,
      y: ((i * 313.7) % 520) / 1000,
      r: 1.0 + (i % 3) * 0.75,
      twinkle: i * 1.3,
    }));

    this.bgIslandsFar = [
      { x: 90, y: 540, w: 155, h: 74, waterfall: true },
      { x: 410, y: 470, w: 185, h: 86, waterfall: false },
      { x: 740, y: 560, w: 150, h: 68, waterfall: true },
      { x: 1050, y: 495, w: 175, h: 80, waterfall: true },
    ];

    this.bgIslandsMid = [
      { x: 150, y: 660, w: 195, h: 98, waterfall: true },
      { x: 560, y: 625, w: 225, h: 112, waterfall: true },
      { x: 960, y: 665, w: 185, h: 95, waterfall: false },
    ];

    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: i * 175,
      y: 105 + ((i * 73) % 235),
      scale: 0.7 + (i % 3) * 0.28,
      speed: 14 + (i % 4) * 6,
    }));
  }

  resize(cssWidth, cssHeight, dpr) {
    this.cssWidth = cssWidth;
    this.cssHeight = cssHeight;
    this.dpr = dpr;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
  }

  triggerShake(amount = 9) {
    this.shake = Math.max(this.shake, amount);
  }

  spawnShockwave(x, y, color = '#FEF08A', maxRadius = 72) {
    this.shockwaves.push({ x, y, color, radius: 14, maxRadius, life: 0.36, maxLife: 0.36 });
  }

  spawnParticles(x, y, count, colors, opts = {}) {
    const { speedMin = 60, speedMax = 240, sizeMin = 3, sizeMax = 8, life = 0.55, gravity = 260, shape = 'circle' } = opts;
    const capped = Math.min(count, 12);
    for (let i = 0; i < capped; i++) {
      const ang = (Math.PI * 2 * i) / capped + (Math.random() - 0.5) * 0.7;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      if (this.particles.length > 28) this.particles.shift();
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.upBias || 0),
        r: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: colors[i % colors.length],
        life,
        maxLife: life,
        gravity,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }

  spawnPopup(x, y, text, color = '#FEF08A', size = 26) {
    let py = y;
    for (const existing of this.popups) {
      if (Math.abs(existing.y - py) < 36) py = existing.y - 38;
    }
    this.popups.push({ x, y: py, text, color, size, life: 0.78, maxLife: 0.78 });
    while (this.popups.length > 1) this.popups.shift();
  }

  clearEffects() {
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.popups.length = 0;
    this.trailPoints.length = 0;
    this.shake = 0;
  }

  updateEffects(dt, engine) {
    const targetChapter = clamp(engine.chapterIndex || 0, 0, 2);
    this.chapterBlend += (targetChapter - this.chapterBlend) * Math.min(1, dt * 1.1);

    const speed = engine.state === 'playing'
      ? (engine.feverActive ? 290 : 210) * (engine.slowMoTimer > 0 ? 0.56 : 1)
      : 40;
    this.scrollDist += speed * dt;

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);

    if (engine.state !== 'gameover') {
      this.trailPoints.unshift({ x: engine.birdX - 14, y: engine.bird.y + 2, age: 0, thermal: engine.inThermal });
      for (const p of this.trailPoints) {
        p.x -= speed * dt;
        p.age += dt;
      }
      while (this.trailPoints.length > 28 || (this.trailPoints.length && this.trailPoints[this.trailPoints.length - 1].age > 0.48)) {
        this.trailPoints.pop();
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) { this.shockwaves.splice(i, 1); continue; }
      const p = 1 - sw.life / sw.maxLife;
      sw.radius = lerp(16, sw.maxRadius, p);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 52 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _getPalette() {
    const idx = this.chapterBlend < 1 ? 0 : 1;
    const t = this.chapterBlend < 1 ? this.chapterBlend : this.chapterBlend - 1;
    const a = CHAPTER_PALETTES[idx];
    const b = CHAPTER_PALETTES[idx + 1];
    return {
      zenith: lerpColor(a.zenith, b.zenith, t),
      mid: lerpColor(a.mid, b.mid, t),
      horizon: lerpColor(a.horizon, b.horizon, t),
      sunColor: lerpColor(a.sunColor, b.sunColor, t),
      sunGlow: t < 0.5 ? a.sunGlow : b.sunGlow,
      islandTop: lerpColor(a.islandTop, b.islandTop, t),
      islandTopDark: lerpColor(a.islandTopDark, b.islandTopDark, t),
      islandRock: lerpColor(a.islandRock, b.islandRock, t),
      islandRockDark: lerpColor(a.islandRockDark, b.islandRockDark, t),
      vineColor: lerpColor(a.vineColor, b.vineColor, t),
      cloudColor: t < 0.5 ? a.cloudColor : b.cloudColor,
      crystalMain: lerpColor(a.crystalMain, b.crystalMain, t),
      crystalLight: lerpColor(a.crystalLight, b.crystalLight, t),
      crystalDeep: lerpColor(a.crystalDeep, b.crystalDeep, t),
      crystalGlow: t < 0.5 ? a.crystalGlow : b.crystalGlow,
      pinwheelWood: lerpColor(a.pinwheelWood, b.pinwheelWood, t),
      pinwheelSail: lerpColor(a.pinwheelSail, b.pinwheelSail, t),
      starAlpha: lerp(a.starAlpha, b.starAlpha, t),
      auroraAlpha: lerp(a.auroraAlpha, b.auroraAlpha, t),
    };
  }

  render(engine) {
    const ctx = this.ctx;
    if (!ctx) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scale = ch / VIRTUAL_HEIGHT;
    const worldW = cw / scale;

    ctx.save();
    ctx.scale(scale, scale);

    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const pal = this._getPalette();

    this._drawSky(ctx, worldW, pal, engine);
    this._drawClouds(ctx, worldW, pal, engine.time);
    this._drawBgIslands(ctx, worldW, pal, this.bgIslandsFar, 0.14, 0.18, engine.time);
    this._drawBgIslands(ctx, worldW, pal, this.bgIslandsMid, 0.28, 0.28, engine.time);

    // Golden Thermal Updrafts (behind bubbles & bird, unmistakable shimmering wind columns!)
    for (const th of engine.thermals) {
      this._drawThermalUpdraft(ctx, th, engine.time);
    }

    if (engine.slowMoTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.fillRect(0, 0, worldW, VIRTUAL_HEIGHT);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const sx = worldW - ((engine.time * 220 + i * 190) % (worldW + 160));
        const sy = 120 + i * 85;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 70, sy); ctx.stroke();
      }
    }

    if (engine.feverActive) {
      const feverGrad = ctx.createLinearGradient(0, 0, worldW, VIRTUAL_HEIGHT);
      feverGrad.addColorStop(0, 'rgba(244, 114, 182, 0.14)');
      feverGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.11)');
      feverGrad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
      ctx.fillStyle = feverGrad;
      ctx.fillRect(0, 0, worldW, VIRTUAL_HEIGHT);
    }

    // Non-pipe organic sky-world formations
    for (const h of engine.hazards) {
      if (h.kind === 'wind_pinwheel') this._drawWindPinwheel(ctx, h, pal, engine.time);
      else if (h.kind === 'crystal_spires') this._drawCrystalSpires(ctx, h, pal, engine.time, engine.feverActive);
      else this._drawFloatingIslandHazard(ctx, h, pal, engine.time);
    }

    // Pop Bubbles & Cracked Crystal Orbs
    for (const b of engine.bubbles) {
      if (!b.popped) this._drawPopBubble(ctx, b, engine.time);
    }

    // Sky Coins
    for (const c of engine.coins) {
      if (!c.collected) this._drawCoin(ctx, c, engine.time);
    }

    this._drawTrail(ctx, engine);
    this._drawBird(ctx, engine);
    this._drawGround(ctx, worldW, pal, engine);
    this._drawShockwaves(ctx);
    this._drawParticles(ctx);
    this._drawPopups(ctx);

    ctx.restore();
  }

  _drawSky(ctx, worldW, pal, engine) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    grad.addColorStop(0, pal.zenith);
    grad.addColorStop(0.55, pal.mid);
    grad.addColorStop(1, pal.horizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, worldW, VIRTUAL_HEIGHT);

    if (pal.starAlpha > 0.02) {
      for (const s of this.stars) {
        const a = pal.starAlpha * (0.55 + 0.45 * Math.sin(engine.time * 2.8 + s.twinkle));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * worldW, s.y * VIRTUAL_HEIGHT, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (pal.auroraAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = pal.auroraAlpha * 0.48;
      for (let band = 0; band < 2; band++) {
        const g = ctx.createLinearGradient(0, 60 + band * 70, worldW, 250 + band * 60);
        g.addColorStop(0, 'rgba(45, 212, 191, 0)');
        g.addColorStop(0.3, band === 0 ? '#2DD4BF' : '#A78BFA');
        g.addColorStop(0.65, band === 0 ? '#38BDF8' : '#F472B6');
        g.addColorStop(1, 'rgba(167, 139, 250, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 140 + band * 55);
        for (let x = 0; x <= worldW + 40; x += 40) {
          ctx.lineTo(x, 130 + band * 55 + Math.sin(x * 0.012 + engine.time * 0.9 + band * 2) * 28);
        }
        ctx.lineTo(worldW, 310 + band * 45);
        ctx.lineTo(0, 310 + band * 45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    const orbX = worldW * 0.80;
    const orbY = 165 + this.chapterBlend * 18;
    const glow = ctx.createRadialGradient(orbX, orbY, 16, orbX, orbY, 125);
    glow.addColorStop(0, pal.sunGlow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(orbX, orbY, 125, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = pal.sunColor;
    ctx.beginPath(); ctx.arc(orbX, orbY, 42, 0, Math.PI * 2); ctx.fill();
  }

  _drawClouds(ctx, worldW, pal, time) {
    ctx.save();
    ctx.fillStyle = pal.cloudColor;
    const wrapW = Math.max(1200, worldW + 300);
    for (const c of this.clouds) {
      const cx = ((c.x - time * c.speed) % wrapW + wrapW) % wrapW - 140;
      const cy = c.y;
      const s = c.scale;
      ctx.beginPath();
      ctx.arc(cx, cy, 28 * s, 0, Math.PI * 2);
      ctx.arc(cx + 26 * s, cy - 10 * s, 34 * s, 0, Math.PI * 2);
      ctx.arc(cx + 58 * s, cy - 2 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 30 * s, cy + 8 * s, 26 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBgIslands(ctx, worldW, pal, islands, parallax, alpha, time) {
    const loopW = Math.max(1280, worldW + 460);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const isl of islands) {
      const x = ((isl.x - this.scrollDist * parallax) % loopW + loopW) % loopW - 220;
      const y = isl.y + Math.sin(time * 1.1 + isl.x * 0.01) * 5;
      const w = isl.w, h = isl.h;

      if (isl.waterfall) {
        const wfX = x + w * 0.52;
        const wfGrad = ctx.createLinearGradient(wfX, y + 12, wfX, VIRTUAL_HEIGHT);
        wfGrad.addColorStop(0, 'rgba(186, 230, 253, 0.8)');
        wfGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(wfX - 7, y + 12, 14, VIRTUAL_HEIGHT - y);
      }

      const rockGrad = ctx.createLinearGradient(x, y, x, y + h);
      rockGrad.addColorStop(0, pal.islandRock);
      rockGrad.addColorStop(1, pal.islandRockDark);
      ctx.fillStyle = rockGrad;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 16);
      ctx.lineTo(x + w - 12, y + 16);
      ctx.lineTo(x + w * 0.72, y + h * 0.78);
      ctx.lineTo(x + w * 0.5, y + h);
      ctx.lineTo(x + w * 0.25, y + h * 0.72);
      ctx.closePath();
      ctx.fill();

      const turfGrad = ctx.createLinearGradient(x, y - 14, x, y + 24);
      turfGrad.addColorStop(0, pal.islandTop);
      turfGrad.addColorStop(1, pal.islandTopDark);
      ctx.fillStyle = turfGrad;
      ctx.beginPath();
      ctx.roundRect(x, y - 8, w, 28, 14);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawThermalUpdraft(ctx, th, time) {
    const x = th.x;
    const hw = th.width * 0.5;
    ctx.save();

    // Shimmering warm golden-amber thermal updraft column
    const colGrad = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
    colGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    colGrad.addColorStop(0.22, 'rgba(251, 191, 36, 0.24)');
    colGrad.addColorStop(0.5, 'rgba(254, 243, 199, 0.42)');
    colGrad.addColorStop(0.78, 'rgba(251, 191, 36, 0.24)');
    colGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(x - hw, th.topY, th.width, th.bottomY - th.topY);

    // Rising sinuous golden wind ribbons
    for (let r = 0; r < 3; r++) {
      const rxBase = x - hw * 0.52 + r * hw * 0.52;
      ctx.strokeStyle = r === 1 ? 'rgba(255, 251, 235, 0.72)' : 'rgba(253, 224, 71, 0.56)';
      ctx.lineWidth = r === 1 ? 3.2 : 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const segStart = th.bottomY - ((time * 195 + r * 140) % (th.bottomY - th.topY));
      for (let i = 0; i <= 14; i++) {
        const py = segStart - i * 16;
        if (py < th.topY) break;
        const px = rxBase + Math.sin(py * 0.032 + time * 4 + r) * 11;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Gentle rising upward chevrons
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.78)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let c = 0; c < 4; c++) {
      const cy = th.bottomY - ((time * 140 + c * 175) % (th.bottomY - th.topY - 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(x - 14, cy + 8);
      ctx.lineTo(x, cy - 5);
      ctx.lineTo(x + 14, cy + 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  // HAZARD 1: Wide Terraced Floating Sky-Islands (jagged floating rock archipelagos — ZERO vertical pillars/pipes!)
  _drawFloatingIslandHazard(ctx, h, pal, time) {
    ctx.save();
    if (h.shattered) ctx.globalAlpha = Math.max(0, 1 - h.shatterProgress * 1.4);

    const x = h.x;
    const hw = Math.max(82, h.islandWidth * 0.68);
    const sway = Math.sin(time * 2.4 + h.seed) * 6;

    // TOP wide terraced floating cliff island
    const topY = h.topBottomY;
    if (topY > 36) {
      const rGrad = ctx.createLinearGradient(x - hw, 0, x + hw, topY);
      rGrad.addColorStop(0, pal.islandRock);
      rGrad.addColorStop(1, pal.islandRockDark);
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(x - hw * 1.18, 0);
      ctx.lineTo(x + hw * 1.18, 0);
      ctx.lineTo(x + hw * 1.02, topY * 0.36);
      ctx.lineTo(x + hw * 0.72, topY * 0.62);
      ctx.lineTo(x + hw * 0.34, topY * 0.88);
      ctx.lineTo(x + 4, topY);
      ctx.lineTo(x - hw * 0.44, topY * 0.84);
      ctx.lineTo(x - hw * 0.82, topY * 0.56);
      ctx.lineTo(x - hw * 1.08, topY * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = h.killedPlayer ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = h.killedPlayer ? 5 : 3.5;
      ctx.stroke();
      ctx.strokeStyle = h.killedPlayer ? '#FF5A5F' : 'rgba(255, 90, 95, 0.72)';
      ctx.lineWidth = h.killedPlayer ? 9 : 2.2;
      ctx.stroke();
      if (h.killedPlayer) {
        ctx.fillStyle = 'rgba(255, 90, 95, 0.45)';
        ctx.fill();
      }

      // Sunlit cliff facet
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(x - hw * 0.78, 0);
      ctx.lineTo(x + hw * 0.06, 0);
      ctx.lineTo(x - hw * 0.08, topY * 0.88);
      ctx.lineTo(x - hw * 0.62, topY * 0.52);
      ctx.closePath();
      ctx.fill();

      // Lush terraced mossy brow + swaying leafy vines
      ctx.fillStyle = pal.islandTop;
      ctx.beginPath(); ctx.ellipse(x - hw * 0.32, 22, hw * 0.72, 20, -0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + hw * 0.38, 18, hw * 0.62, 18, 0.05, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = pal.vineColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const frac of [-0.62, 0.56]) {
        const vx = x + frac * hw;
        ctx.beginPath();
        ctx.moveTo(vx, 32);
        ctx.quadraticCurveTo(vx + sway, topY * 0.62, vx + sway * 1.5, Math.min(topY + 14, topY * 0.9));
        ctx.stroke();
      }
    }

    // BOTTOM wide floating sky-island archipelago (tapered jagged floating underside — NO pipe/pillar to floor!)
    const botY = h.botTopY;
    const botH = PLAYABLE_BOTTOM - botY;
    if (botH > 34) {
      // Shimmering sky waterfall spilling from the floating mesa
      const wfGrad = ctx.createLinearGradient(x + 12, botY + 26, x + 12, PLAYABLE_BOTTOM);
      wfGrad.addColorStop(0, 'rgba(186, 230, 253, 0.82)');
      wfGrad.addColorStop(1, 'rgba(186, 230, 253, 0.08)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(x + 10, botY + 26, 16, botH - 26);

      // Wide jagged floating rock underside tapering to a craggy point
      const rockDepth = Math.min(botH - 12, Math.max(95, botH * 0.76));
      const rockGrad = ctx.createLinearGradient(x - hw, botY, x + hw, botY + rockDepth);
      rockGrad.addColorStop(0, pal.islandRock);
      rockGrad.addColorStop(1, pal.islandRockDark);
      ctx.fillStyle = rockGrad;
      ctx.beginPath();
      ctx.moveTo(x - hw * 1.05, botY + 24);
      ctx.lineTo(x + hw * 1.05, botY + 24);
      ctx.lineTo(x + hw * 0.88, botY + rockDepth * 0.48);
      ctx.lineTo(x + hw * 0.44, botY + rockDepth * 0.82);
      ctx.lineTo(x + 6, botY + rockDepth);
      ctx.lineTo(x - hw * 0.36, botY + rockDepth * 0.86);
      ctx.lineTo(x - hw * 0.78, botY + rockDepth * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = h.killedPlayer ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = h.killedPlayer ? 5 : 3.5;
      ctx.stroke();
      ctx.strokeStyle = h.killedPlayer ? '#FF5A5F' : 'rgba(255, 90, 95, 0.72)';
      ctx.lineWidth = h.killedPlayer ? 9 : 2.2;
      ctx.stroke();
      if (h.killedPlayer) {
        ctx.fillStyle = 'rgba(255, 90, 95, 0.45)';
        ctx.fill();
      }

      // Sunlit rock facet
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x - hw * 0.85, botY + 24);
      ctx.lineTo(x - hw * 0.05, botY + 24);
      ctx.lineTo(x - hw * 0.25, botY + rockDepth * 0.82);
      ctx.lineTo(x - hw * 0.72, botY + rockDepth * 0.5);
      ctx.closePath();
      ctx.fill();

      // Lush rounded double-mound grassy turf crown
      const turfGrad = ctx.createLinearGradient(x, botY - 8, x, botY + 38);
      turfGrad.addColorStop(0, pal.islandTop);
      turfGrad.addColorStop(1, pal.islandTopDark);
      ctx.fillStyle = turfGrad;
      ctx.beginPath(); ctx.ellipse(x - hw * 0.24, botY + 18, hw * 0.82, 22, -0.04, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + hw * 0.36, botY + 20, hw * 0.68, 20, 0.04, 0, Math.PI * 2); ctx.fill();

      // Glossy sunlit highlight on turf
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath(); ctx.ellipse(x - hw * 0.28, botY + 8, hw * 0.44, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();

      // Drifting satellite pebbles & mini-island chunks floating below!
      ctx.fillStyle = pal.islandRockDark;
      ctx.beginPath(); ctx.ellipse(x - hw * 0.84, botY + rockDepth * 0.78 + sway * 0.5, 13, 9, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + hw * 0.78, botY + rockDepth * 0.72 - sway * 0.5, 10, 7, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 12, Math.min(PLAYABLE_BOTTOM - 16, botY + rockDepth + 18 + sway * 0.4), 15, 8, 0.1, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // HAZARD 2: Asymmetric Living Crystal Spires (multi-shard faceted clusters — ZERO pipes!)
  _drawCrystalSpires(ctx, h, pal, time, feverActive) {
    ctx.save();
    if (h.shattered) ctx.globalAlpha = Math.max(0, 1 - h.shatterProgress * 1.4);

    const pulse = 0.72 + 0.28 * Math.sin(time * 4.5 + h.id);
    const glowColor = feverActive ? 'rgba(250, 204, 21, 0.65)' : pal.crystalGlow;

    const drawCluster = (cx, baseY, tipY, pointingDown) => {
      const span = Math.abs(tipY - baseY);
      if (span < 30) return;
      const dir = pointingDown ? 1 : -1;

      const shards = [
        { ox: -28, len: span * 0.74, w: 28, tilt: -0.22 },
        { ox: 26, len: span * 0.78, w: 30, tilt: 0.20 },
        { ox: 0, len: span, w: 38, tilt: 0.02 },
      ];

      ctx.save();
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 18 * pulse;

      for (const sh of shards) {
        ctx.save();
        ctx.translate(cx + sh.ox, baseY);
        ctx.rotate(sh.tilt * dir);
        const g = ctx.createLinearGradient(-sh.w * 0.5, 0, sh.w * 0.5, 0);
        g.addColorStop(0, pal.crystalDeep);
        g.addColorStop(0.35, pal.crystalMain);
        g.addColorStop(0.6, pal.crystalLight);
        g.addColorStop(1, pal.crystalDeep);
        ctx.fillStyle = g;

        ctx.beginPath();
        ctx.moveTo(-sh.w * 0.55, 0);
        ctx.lineTo(sh.w * 0.55, 0);
        ctx.lineTo(sh.w * 0.36, dir * (sh.len - 28));
        ctx.lineTo(0, dir * sh.len);
        ctx.lineTo(-sh.w * 0.36, dir * (sh.len - 28));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = h.killedPlayer ? '#FFFFFF' : '#0F172A';
        ctx.lineWidth = h.killedPlayer ? 4.5 : 3;
        ctx.stroke();
        ctx.strokeStyle = h.killedPlayer ? '#FF5A5F' : 'rgba(255, 90, 95, 0.78)';
        ctx.lineWidth = h.killedPlayer ? 7.5 : 2;
        ctx.stroke();
        if (h.killedPlayer) {
          ctx.fillStyle = 'rgba(255, 90, 95, 0.42)';
          ctx.fill();
        }

        // Crisp luminous facet vein
        ctx.strokeStyle = 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, dir * 18);
        ctx.lineTo(0, dir * (sh.len - 4));
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Craggy mossy rock anchor holding the crystal cluster
      ctx.fillStyle = pal.islandRockDark;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + dir * 10, 56, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.islandTop;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + dir * 4, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    drawCluster(h.x, 0, h.topBottomY, true);
    drawCluster(h.x, PLAYABLE_BOTTOM, h.botTopY, false);

    ctx.restore();
  }

  // HAZARD 3: Rotating Wind-Pinwheel Turbine (spinning 4-blade sky turbine!)
  _drawWindPinwheel(ctx, h, pal, time) {
    ctx.save();
    if (h.shattered) ctx.globalAlpha = Math.max(0, 1 - h.shatterProgress * 1.4);

    ctx.translate(h.x, h.hubY);

    // Unmistakable coral danger-ring sweep indicator (pulses bright on crash!)
    ctx.strokeStyle = h.killedPlayer ? '#FF5A5F' : 'rgba(255, 90, 95, 0.68)';
    ctx.lineWidth = h.killedPlayer ? 6 : 2.8;
    ctx.setLineDash(h.killedPlayer ? [] : [8, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, h.bladeRadius * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (h.killedPlayer) {
      ctx.fillStyle = 'rgba(255, 90, 95, 0.28)';
      ctx.fill();
    }

    // Rotating 4 sculpted sail-blades
    ctx.save();
    ctx.rotate(h.angle);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 0.5) * i);
      // Wooden spar
      ctx.fillStyle = pal.pinwheelWood;
      ctx.beginPath();
      ctx.roundRect(-5, -h.bladeRadius, 10, h.bladeRadius, 5);
      ctx.fill();

      // Glowing curved crystal-cloth wind sail
      const sg = ctx.createLinearGradient(0, -h.bladeRadius, 28, -22);
      sg.addColorStop(0, '#FFFFFF');
      sg.addColorStop(0.35, pal.pinwheelSail);
      sg.addColorStop(1, pal.crystalDeep);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(4, -22);
      ctx.quadraticCurveTo(32, -h.bladeRadius * 0.55, 16, -h.bladeRadius + 6);
      ctx.lineTo(4, -h.bladeRadius + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = h.killedPlayer ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = h.killedPlayer ? 3.5 : 2.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Glowing brass/gold hub medallion
    const hubGrad = ctx.createRadialGradient(-5, -5, 4, 0, 0, 22);
    hubGrad.addColorStop(0, '#FFFBEB');
    hubGrad.addColorStop(0.5, '#FACC15');
    hubGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  _drawPopBubble(ctx, b, time) {
    const bob = Math.sin(time * 3.8 + b.phase) * 7;
    const pulse = 1 + 0.06 * Math.sin(time * 5.2 + b.phase);
    const x = b.x;
    const y = b.y + bob;
    const r = b.radius * pulse;

    ctx.save();
    ctx.translate(x, y);

    if (b.kind === 'crystal_orb') {
      // Pulsing Cracked Crystal Orb (high-value pop!)
      const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.65);
      glow.addColorStop(0, 'rgba(244, 114, 182, 0.55)');
      glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2); ctx.fill();

      const og = ctx.createLinearGradient(-r, -r, r, r);
      og.addColorStop(0, '#FDF2F8');
      og.addColorStop(0.42, '#F472B6');
      og.addColorStop(1, '#7E22CE');
      ctx.fillStyle = og;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + time * 0.6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Glowing golden fracture veins inside orb
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.25);
      ctx.lineTo(0, 2);
      ctx.lineTo(r * 0.4, -r * 0.35);
      ctx.moveTo(0, 2);
      ctx.lineTo(r * 0.15, r * 0.5);
      ctx.stroke();
    } else {
      // Iridescent Translucent Pop Bubble with star core
      const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.55);
      glow.addColorStop(0, 'rgba(186, 230, 253, 0.38)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2); ctx.fill();

      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      bg.addColorStop(0.55, 'rgba(125, 211, 252, 0.38)');
      bg.addColorStop(0.85, 'rgba(244, 114, 182, 0.46)');
      bg.addColorStop(1, 'rgba(254, 240, 138, 0.75)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Curved glossy highlight
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -Math.PI * 0.82, -Math.PI * 0.36);
      ctx.stroke();

      // Floating golden star core
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(2.6, -2.6); ctx.lineTo(8, 0); ctx.lineTo(2.6, 2.6);
      ctx.lineTo(0, 8); ctx.lineTo(-2.6, 2.6); ctx.lineTo(-8, 0); ctx.lineTo(-2.6, -2.6);
      ctx.closePath(); ctx.fill();
    }

    ctx.restore();
  }

  _drawCoin(ctx, coin, time) {
    const bob = Math.sin(time * 4.5 + coin.bobPhase) * 6;
    const spin = 0.62 + 0.38 * Math.abs(Math.cos(time * 3.8 + coin.bobPhase));
    ctx.save();
    ctx.translate(coin.x, coin.y + bob);
    ctx.fillStyle = 'rgba(255, 216, 77, 0.28)';
    ctx.beginPath(); ctx.arc(0, 0, coin.radius * 1.45, 0, Math.PI * 2); ctx.fill();
    ctx.scale(spin, 1);
    const grad = ctx.createLinearGradient(-coin.radius, -coin.radius, coin.radius, coin.radius);
    grad.addColorStop(0, '#FFF5B8'); grad.addColorStop(0.45, '#FFD43B'); grad.addColorStop(1, '#D97706');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, coin.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(2.3, -2.3); ctx.lineTo(7, 0); ctx.lineTo(2.3, 2.3);
    ctx.lineTo(0, 7); ctx.lineTo(-2.3, 2.3); ctx.lineTo(-7, 0); ctx.lineTo(-2.3, -2.3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _drawTrail(ctx, engine) {
    if (this.trailPoints.length < 2) return;
    const trailDef = TRAILS.find((t) => t.id === engine.save.selectedTrail) || TRAILS[0];
    const colors = engine.feverActive
      ? ['#F43F5E', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#A855F7']
      : engine.inThermal
        ? ['#FFFBEB', '#FEF08A', '#FACC15', '#F59E0B']
        : trailDef.colors;

    ctx.save();
    for (let i = 0; i < this.trailPoints.length; i++) {
      const p = this.trailPoints[i];
      const frac = 1 - i / this.trailPoints.length;
      const r = (engine.feverActive ? 15 : engine.bird.gliding ? 11 : 9.5) * frac;
      ctx.globalAlpha = frac * (engine.feverActive ? 0.85 : 0.65);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBird(ctx, engine) {
    const skin = BIRD_SKINS.find((b) => b.id === engine.save.selectedBird) || BIRD_SKINS[0];
    const b = engine.bird;
    const r = PHYSICS.birdRadiusVisual;

    ctx.save();
    ctx.translate(engine.birdX, b.y);

    if (engine.invulnTimer > 0 && Math.floor(engine.time * 16) % 2 === 0) ctx.globalAlpha = 0.62;

    // Hold-to-Glide prominent golden wind slipstream ribbons!
    if (b.gliding) {
      ctx.save();
      ctx.strokeStyle = engine.inThermal ? 'rgba(253, 224, 71, 0.96)' : 'rgba(254, 240, 138, 0.90)';
      ctx.lineWidth = 4.0;
      ctx.lineCap = 'round';
      for (const dy of [-16, 0, 15]) {
        ctx.beginPath();
        ctx.moveTo(-r - 4, dy);
        ctx.quadraticCurveTo(-r - 34, dy + Math.sin(engine.time * 16 + dy) * 7, -r - 74, dy + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (engine.magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.rotate(engine.time * 3);
      ctx.beginPath(); ctx.arc(0, 0, r + 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (engine.feverActive) {
      const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r + 24);
      aura.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      aura.addColorStop(0.5, 'rgba(250, 204, 21, 0.35)');
      aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, r + 24, 0, Math.PI * 2); ctx.fill();
    }

    ctx.rotate(b.rot);
    ctx.scale(b.scaleX, b.scaleY);

    // Tail
    ctx.fillStyle = skin.bodyBottom;
    ctx.beginPath();
    ctx.moveTo(-r + 4, -4); ctx.lineTo(-r - 14, -12); ctx.lineTo(-r - 8, 0); ctx.lineTo(-r - 13, 10); ctx.lineTo(-r + 4, 7);
    ctx.closePath(); ctx.fill();

    // Body
    const bodyGrad = ctx.createLinearGradient(-r, -r, r, r);
    bodyGrad.addColorStop(0, skin.bodyTop); bodyGrad.addColorStop(1, skin.bodyBottom);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r * 0.94, 0, 0, Math.PI * 2); ctx.fill();

    // Belly
    ctx.fillStyle = skin.belly;
    ctx.beginPath(); ctx.ellipse(5, 8, r * 0.65, r * 0.48, -0.15, 0, Math.PI * 2); ctx.fill();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath(); ctx.ellipse(-4, -11, r * 0.56, r * 0.25, -0.22, 0, Math.PI * 2); ctx.fill();

    // Crest or Crown
    if (skin.hasCrown) {
      ctx.fillStyle = '#FACC15'; ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, -r + 3); ctx.lineTo(-11, -r - 11); ctx.lineTo(-3, -r - 4); ctx.lineTo(1, -r - 14);
      ctx.lineTo(6, -r - 4); ctx.lineTo(12, -r - 10); ctx.lineTo(10, -r + 3); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = skin.crest;
      ctx.beginPath();
      ctx.moveTo(-4, -r + 4); ctx.quadraticCurveTo(0, -r - 13, 10, -r - 5); ctx.quadraticCurveTo(6, -r + 3, 4, -r + 5);
      ctx.closePath(); ctx.fill();
    }

    // Beak
    ctx.fillStyle = skin.beak;
    ctx.beginPath(); ctx.moveTo(r - 4, -5); ctx.lineTo(r + 15, 1); ctx.lineTo(r - 4, 8); ctx.closePath(); ctx.fill();

    // Eye (bonked X-eye during crash sequence!)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(9, -6, 8.5, b.blinking ? 1.8 : 9, 0, 0, Math.PI * 2); ctx.fill();
    if (engine.state === 'crashing' || engine.state === 'gameover') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6.5, -9); ctx.lineTo(13, -2.5);
      ctx.moveTo(13, -9); ctx.lineTo(6.5, -2.5);
      ctx.stroke();
    } else if (!b.blinking) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(11.5, -5.5, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(13, -7.2, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    // Rosy cheek
    ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.beginPath(); ctx.ellipse(4, 3, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Wing (spreads wide & soaring when Gliding!)
    ctx.save();
    ctx.translate(-5, 2);
    if (b.gliding) {
      ctx.rotate(-0.08);
      ctx.fillStyle = skin.wing;
      ctx.beginPath(); ctx.ellipse(-10, -2, 22, 8.5, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.2; ctx.stroke();
    } else {
      const wingAngle = -0.35 + Math.sin(b.wingPhase * Math.PI) * 1.15;
      ctx.rotate(wingAngle);
      ctx.fillStyle = skin.wing;
      ctx.beginPath(); ctx.ellipse(-4, 4, 15, 9.5, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    }
    ctx.restore();

    ctx.restore();

    // Timed Crystal Shield Aura (4.5s invulnerability + noticeable final 1.0s expiry pulse/flash)
    if (engine.shieldTimer > 0 || engine.shieldGraceTimer > 0) {
      const expiring = engine.shieldTimer > 0 && engine.shieldTimer <= 1.0;
      const inGrace = engine.shieldTimer <= 0;
      const pulse = expiring
        ? 0.42 + 0.58 * Math.abs(Math.sin(engine.time * 22))
        : (inGrace ? 0.35 : 0.88 + 0.12 * Math.sin(engine.time * 8));
      const shieldR = r + 15 + (expiring ? Math.sin(engine.time * 22) * 3 : 0);
      ctx.save();
      ctx.translate(engine.birdX, b.y);
      ctx.globalAlpha = pulse;
      const sg = ctx.createRadialGradient(-8, -10, 6, 0, 0, shieldR + 2);
      if (expiring) {
        sg.addColorStop(0, 'rgba(254, 249, 195, 0.62)');
        sg.addColorStop(0.68, 'rgba(56, 189, 248, 0.28)');
        sg.addColorStop(1, 'rgba(250, 204, 21, 0.82)');
      } else {
        sg.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
        sg.addColorStop(0.68, 'rgba(56, 189, 248, 0.26)');
        sg.addColorStop(1, 'rgba(14, 165, 233, 0.78)');
      }
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, shieldR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = expiring ? '#FEF08A' : '#BAE6FD';
      ctx.lineWidth = expiring ? 3.4 : 2.8;
      ctx.stroke();

      // Rotating crystalline sheen arc
      ctx.save();
      ctx.rotate(engine.time * 2.6);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, shieldR - 5, -0.7, 0.55); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, shieldR - 5, Math.PI - 0.55, Math.PI + 0.45); ctx.stroke();
      ctx.restore();

      // Build 8: High-contrast draining radial countdown ring + crisp seconds right around the bird!
      if (engine.shieldTimer > 0) {
        const frac = Math.max(0, Math.min(1, engine.shieldTimer / 4.5));
        const ringR = shieldR + 7;
        ctx.globalAlpha = expiring ? (0.68 + 0.32 * Math.abs(Math.sin(engine.time * 22))) : 0.96;

        // Track ring
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Active draining progress arc (100% -> 0% clockwise from top)
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * frac;
        ctx.strokeStyle = expiring ? '#FACC15' : '#38BDF8';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, ringR, startAngle, endAngle);
        ctx.stroke();

        // Bright inner highlight stroke
        ctx.strokeStyle = expiring ? '#FEF9C3' : '#E0F2FE';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, startAngle, endAngle);
        ctx.stroke();

        // Crisp seconds readout right above the bird
        const secText = engine.shieldTimer.toFixed(1) + 's';
        ctx.font = '900 18px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 4.5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeText(secText, 0, -ringR - 6);
        ctx.fillStyle = expiring ? '#FEF08A' : '#FFFFFF';
        ctx.fillText(secText, 0, -ringR - 6);
      }
      ctx.restore();
    }
  }

  _drawGround(ctx, worldW, pal, engine) {
    const y = PLAYABLE_BOTTOM;
    const earthGrad = ctx.createLinearGradient(0, y, 0, VIRTUAL_HEIGHT);
    earthGrad.addColorStop(0, pal.islandRock);
    earthGrad.addColorStop(1, pal.islandRockDark);
    ctx.fillStyle = earthGrad;
    ctx.fillRect(0, y + 18, worldW, GROUND_HEIGHT - 18);

    const turfGrad = ctx.createLinearGradient(0, y, 0, y + 26);
    turfGrad.addColorStop(0, pal.islandTop);
    turfGrad.addColorStop(1, pal.islandTopDark);
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, y, worldW, 24);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    const tileW = 48;
    const offset = this.scrollDist % tileW;
    for (let x = -tileW; x < worldW + tileW; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x - offset, y); ctx.lineTo(x - offset + 22, y);
      ctx.lineTo(x - offset + 10, y + 24); ctx.lineTo(x - offset - 12, y + 24);
      ctx.closePath(); ctx.fill();
    }
    const groundHit = engine && engine.state === 'crashing' && engine.killedBy && engine.killedBy.reason === 'ground';
    ctx.fillStyle = groundHit ? '#FF5A5F' : '#0F172A';
    ctx.fillRect(0, y - 1, worldW, groundHit ? 7 : 3.5);
    if (groundHit) {
      ctx.fillStyle = 'rgba(255, 90, 95, 0.35)';
      ctx.fillRect(0, y, worldW, 28);
    }
  }

  _drawShockwaves(ctx) {
    for (const sw of this.shockwaves) {
      const a = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4.5 * a;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.r * 1.4); ctx.lineTo(p.r * 0.85, 0); ctx.lineTo(0, p.r * 1.4); ctx.lineTo(-p.r * 0.85, 0);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawPopups(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of this.popups) {
      const a = clamp(pop.life / pop.maxLife, 0, 1);
      const s = 0.85 + 0.25 * Math.sin((1 - a) * Math.PI);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pop.x, pop.y);
      ctx.scale(s, s);
      ctx.font = `700 ${pop.size}px "Fredoka", sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }
}
