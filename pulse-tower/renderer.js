// ---------------------------------------------------------------------------
// Pulse Tower — Commercial 3D Isometric Architectural Canvas Renderer
//  * True isometric 3D-lit slabs (top specular gradient, sunlit left bevel,
//    shaded right bevel, luminous inner rim, contact shadow, Prism Overdrive bloom)
//  * 3 Calm, atmospheric Sky-to-Cosmos altitude biomes with parallax motes
//  * Gravity-Anchor magnetic alignment reticle & readable crash miss highlight
// ---------------------------------------------------------------------------

import { BIOMES, MATERIALS, SLAB_HEIGHT, BASE_SIZE, getBiomeForFloor } from './engine.js';

const EXPAND_FX_DUR = 0.85;

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

export class IsometricRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 440;
    this.height = 956;
    this.dpr = 2;
    this.stars = Array.from({ length: 68 }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 41.77) % 100) / 100,
      r: 0.9 + (i % 4) * 0.55,
      twinkle: (i * 1.37) % (Math.PI * 2),
    }));
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: ((i * 29) % 100) / 100,
      y: 0.18 + (i % 5) * 0.14,
      w: 0.24 + (i % 3) * 0.11,
      spd: 0.008 + (i % 3) * 0.004,
    }));
    this.skyBlend = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(480, rect.height || window.innerHeight);
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _getScale(engine) {
    const isTablet = this.width >= 768;
    const minDim = Math.min(this.width, this.height * (isTablet ? 0.66 : 0.72));
    return (minDim / (isTablet ? 6.65 : 6.1)) * (engine.cameraZoom || 1);
  }

  project(x, z, y, engine, scale) {
    const cx = this.width * 0.5;
    const cy = this.height * (this.width >= 768 ? 0.525 : 0.56);
    const relY = y - engine.cameraY;
    const sx = cx + (x - z) * COS30 * scale;
    const sy = cy + (x + z) * SIN30 * scale - relY * SLAB_HEIGHT * scale;
    return { x: sx, y: sy };
  }

  _getSlabColors(floor, materialId, overdrive, time, isPedestal) {
    const mat = MATERIALS.find((m) => m.id === materialId) || MATERIALS[0];
    if (isPedestal) {
      return {
        top: 'hsl(222, 26%, 40%)',
        left: 'hsl(222, 30%, 29%)',
        right: 'hsl(224, 34%, 21%)',
        rim: 'rgba(255, 214, 196, 0.45)',
        glow: null,
      };
    }
    const hue = overdrive
      ? (mat.hueStart + floor * 18 + time * 110) % 360
      : (mat.hueStart + Math.max(0, floor) * mat.hueStep) % 360;

    if (mat.goldTrim && !overdrive) {
      const lShift = (Math.sin(floor * 0.45) + 1) * 4;
      return {
        top: 'hsl(232, 22%, ' + (26 + lShift) + '%)',
        left: 'hsl(234, 24%, ' + (18 + lShift * 0.6) + '%)',
        right: 'hsl(238, 28%, ' + (11 + lShift * 0.4) + '%)',
        rim: 'rgba(255, 218, 120, 0.92)',
        glow: 'rgba(255, 200, 90, 0.3)',
      };
    }

    const sat = overdrive ? 96 : mat.sat;
    return {
      top: 'hsl(' + hue + ', ' + sat + '%, ' + (overdrive ? 68 : mat.topL) + '%)',
      topHi: 'hsl(' + ((hue + 14) % 360) + ', ' + sat + '%, ' + Math.min(86, (overdrive ? 78 : mat.topL + 12)) + '%)',
      left: 'hsl(' + hue + ', ' + sat + '%, ' + (overdrive ? 52 : mat.leftL) + '%)',
      right: 'hsl(' + ((hue - 8 + 360) % 360) + ', ' + sat + '%, ' + (overdrive ? 36 : mat.rightL) + '%)',
      rim: overdrive ? 'rgba(255,255,255,0.92)' : mat.rim,
      glow: overdrive ? ('hsla(' + hue + ', 100%, 66%, 0.45)') : null,
    };
  }

  _drawBackground(ctx, engine) {
    const targetBlend = engine.floor >= 35 ? 2 : (engine.floor >= 15 ? 1 : 0);
    this.skyBlend += (targetBlend - this.skyBlend) * 0.04;

    const i0 = Math.floor(this.skyBlend);
    const i1 = Math.min(2, i0 + 1);
    const f = this.skyBlend - i0;
    const b0 = BIOMES[i0];
    const b1 = BIOMES[i1];

    // Sunlit pearl sky
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, lerpColor(b0.skyTop, b1.skyTop, f));
    grad.addColorStop(0.55, lerpColor(b0.skyMid, b1.skyMid, f));
    grad.addColorStop(1, lerpColor(b0.skyBot, b1.skyBot, f));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Calm architectural light: soft key light from upper left + iridescent wash
    const W = this.width, H = this.height;
    const key = ctx.createRadialGradient(W * 0.22, H * 0.08, 10, W * 0.22, H * 0.08, Math.max(W, H) * 0.75);
    key.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    key.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = key;
    ctx.fillRect(0, 0, W, H);

    const iri = ctx.createLinearGradient(0, H * 0.35, W, H * 0.9);
    iri.addColorStop(0, 'rgba(255, 126, 95, ' + (0.10 - this.skyBlend * 0.015).toFixed(3) + ')');
    iri.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    iri.addColorStop(1, 'rgba(0, 201, 200, ' + (0.10 + this.skyBlend * 0.03).toFixed(3) + ')');
    ctx.fillStyle = iri;
    ctx.fillRect(0, 0, W, H);

    // Marble veining (very faint, static) on terrace; fades with altitude
    const veinA = Math.max(0, 0.07 * (1 - this.skyBlend * 0.5));
    if (veinA > 0.004) {
      ctx.save();
      ctx.strokeStyle = 'rgba(140, 120, 105, ' + veinA.toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        const y0 = H * (0.08 + i * 0.2);
        ctx.beginPath();
        ctx.moveTo(-20, y0);
        ctx.bezierCurveTo(W * 0.3, y0 + 40 + i * 9, W * 0.55, y0 - 50, W + 20, y0 + 18 - i * 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Golden Cloud Atrium: soft luminous cloud banks
    const cloudVis = Math.max(0, 1 - Math.abs(this.skyBlend - 1) * 1.1) * 0.55 + Math.max(0, 1 - this.skyBlend) * 0.18;
    if (cloudVis > 0.01) {
      for (const c of this.clouds) {
        const cx = ((c.x + engine.time * c.spd) % 1.3 - 0.15) * W;
        const cy = c.y * H;
        const rw = c.w * W;
        const cg = ctx.createRadialGradient(cx + rw * 0.5, cy, 2, cx + rw * 0.5, cy, rw * 0.55);
        cg.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(0.85, cloudVis).toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx + rw * 0.5, cy, rw * 0.55, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Iridescent Twilight Orbit: pearl stars + ringed planet in coral-cyan
    if (this.skyBlend > 0.2) {
      const starVis = Math.min(0.9, (this.skyBlend - 0.2) * 0.5);
      for (const s of this.stars) {
        const a = starVis * (0.45 + 0.55 * Math.sin(engine.time * 1.8 + s.twinkle));
        ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.max(0, a).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H * 0.72, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (this.skyBlend > 1.15) {
      const pa = Math.min(0.7, (this.skyBlend - 1.15) * 0.8);
      const px = W * 0.8;
      const py = H * 0.22;
      ctx.save();
      ctx.globalAlpha = pa;
      const pg = ctx.createRadialGradient(px - 10, py - 10, 4, px, py, 34);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.5, '#BFF3F2');
      pg.addColorStop(1, '#FF9C8A');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24, 34, 48, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, 56, 13, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawIsoSlab(ctx, slab, engine, scale, opts = {}) {
    // Dramatic slab-expansion feedback: widened slab grows from its pre-expand size
    let drawW = slab.w;
    let drawD = slab.d;
    let fxP = -1;
    if (slab.expandFxAt !== undefined && !opts.danger && opts.alpha === undefined) {
      const age = engine.time - slab.expandFxAt;
      if (age >= 0 && age < EXPAND_FX_DUR) {
        fxP = age / EXPAND_FX_DUR;
        const e = 1 - Math.pow(1 - fxP, 3);
        const overshoot = Math.sin(Math.min(1, fxP * 1.4) * Math.PI) * 0.06;
        if (slab.fromW !== undefined) {
          drawW = slab.fromW + (slab.w - slab.fromW) * e + slab.w * overshoot;
          drawD = slab.fromD + (slab.d - slab.fromD) * e + slab.d * overshoot;
        } else {
          drawW = slab.w * (0.94 + 0.06 * e + overshoot);
          drawD = slab.d * (0.94 + 0.06 * e + overshoot);
        }
      }
    }
    const hw = drawW * 0.5;
    const hd = drawD * 0.5;
    const topY = slab.y;
    const botY = slab.y - 1;

    const pN = this.project(slab.x - hw, slab.z - hd, topY, engine, scale);
    const pE = this.project(slab.x + hw, slab.z - hd, topY, engine, scale);
    const pS = this.project(slab.x + hw, slab.z + hd, topY, engine, scale);
    const pW = this.project(slab.x - hw, slab.z + hd, topY, engine, scale);

    const dy = (topY - botY) * SLAB_HEIGHT * scale;
    const bE = { x: pE.x, y: pE.y + dy };
    const bS = { x: pS.x, y: pS.y + dy };
    const bW = { x: pW.x, y: pW.y + dy };

    const col = opts.danger
      ? {
          top: '#FF6B7B',
          topHi: '#FF9EAA',
          left: '#E03E56',
          right: '#A81F37',
          rim: 'rgba(255,230,235,0.9)',
          glow: 'rgba(255,70,100,0.55)',
        }
      : this._getSlabColors(slab.floor, engine.materialId, slab.overdrive || opts.overdrive, engine.time, slab.pedestal);

    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha));

    if (opts.rot) {
      const cx = (pN.x + pS.x) * 0.5;
      const cy = (pN.y + bS.y) * 0.5;
      ctx.translate(cx, cy);
      ctx.rotate(opts.rot);
      ctx.translate(-cx, -cy);
    }

    if (col.glow) {
      ctx.shadowColor = col.glow;
      ctx.shadowBlur = opts.danger ? 22 : 18;
    }

    // Left visible face (sunlit bevel)
    ctx.beginPath();
    ctx.moveTo(pW.x, pW.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(bS.x, bS.y);
    ctx.lineTo(bW.x, bW.y);
    ctx.closePath();
    ctx.fillStyle = col.left;
    ctx.fill();

    // Right visible face (shaded bevel)
    ctx.beginPath();
    ctx.moveTo(pS.x, pS.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(bE.x, bE.y);
    ctx.lineTo(bS.x, bS.y);
    ctx.closePath();
    ctx.fillStyle = col.right;
    ctx.fill();

    // Top diamond face with specular gradient
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    const tg = ctx.createLinearGradient(pW.x, pN.y, pE.x, pS.y);
    tg.addColorStop(0, col.topHi || col.top);
    tg.addColorStop(1, col.top);
    ctx.fillStyle = tg;
    ctx.fill();

    // Specular inner rim
    ctx.shadowBlur = 0;
    ctx.strokeStyle = col.rim;
    ctx.lineWidth = slab.pedestal ? 1 : 1.5;
    ctx.stroke();

    // Front spine highlight
    ctx.beginPath();
    ctx.moveTo(pS.x, pS.y);
    ctx.lineTo(bS.x, bS.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Cosmetic architectural terrace accents unlocked by Blueprint Floors
    if (slab.terraceAccent && !opts.danger) {
      ctx.save();
      if (slab.terraceAccent === 'balustrade') {
        const railH = Math.max(5, dy * 0.34);
        ctx.strokeStyle = 'rgba(255, 252, 245, 0.95)';
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(255, 216, 107, 0.6)';
        ctx.shadowBlur = 8;
        // Top rail along W->S and S->E
        ctx.beginPath();
        ctx.moveTo(pW.x, pW.y - railH);
        ctx.lineTo(pS.x, pS.y - railH);
        ctx.lineTo(pE.x, pE.y - railH);
        ctx.stroke();
        // Baluster posts
        for (let k = 0; k <= 4; k++) {
          const t = k / 4;
          const lx = pW.x + (pS.x - pW.x) * t;
          const ly = pW.y + (pS.y - pW.y) * t;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - railH); ctx.stroke();
          const rx = pS.x + (pE.x - pS.x) * t;
          const ry = pS.y + (pE.y - pS.y) * t;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry - railH); ctx.stroke();
        }
      } else if (slab.terraceAccent === 'cornice') {
        const band = dy * 0.28;
        ctx.strokeStyle = '#FFD86B';
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(255, 126, 95, 0.7)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(pW.x, pW.y + band);
        ctx.lineTo(pS.x, pS.y + band);
        ctx.lineTo(pE.x, pE.y + band);
        ctx.stroke();
        ctx.strokeStyle = '#FF7E5F';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pW.x, pW.y + band + 4);
        ctx.lineTo(pS.x, pS.y + band + 4);
        ctx.lineTo(pE.x, pE.y + band + 4);
        ctx.stroke();
      } else if (slab.terraceAccent === 'pilasters') {
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = '#00C9C8';
        ctx.shadowBlur = 12;
        for (const [tx, ty, bx, by] of [
          [pW.x, pW.y, bW.x, bW.y],
          [pS.x, pS.y, bS.x, bS.y],
          [pE.x, pE.y, bE.x, bE.y],
        ]) {
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (fxP >= 0) {
      const fade = 1 - fxP;
      // Glowing coral-cyan edge flares on the visible bevels
      ctx.save();
      ctx.globalAlpha *= fade;
      ctx.lineWidth = 5 + 6 * fade;
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 26;
      ctx.shadowColor = '#FF6B6B';
      ctx.strokeStyle = '#FF7E5F';
      ctx.beginPath();
      ctx.moveTo(pW.x, pW.y);
      ctx.lineTo(pS.x, pS.y);
      ctx.lineTo(bS.x, bS.y);
      ctx.stroke();
      ctx.shadowColor = '#00C9C8';
      ctx.strokeStyle = '#22D3EE';
      ctx.beginPath();
      ctx.moveTo(pS.x, pS.y);
      ctx.lineTo(pE.x, pE.y);
      ctx.lineTo(bE.x, bE.y);
      ctx.stroke();
      ctx.restore();

      // Shimmer wave sweeping across the widened top face
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pN.x, pN.y);
      ctx.lineTo(pE.x, pE.y);
      ctx.lineTo(pS.x, pS.y);
      ctx.lineTo(pW.x, pW.y);
      ctx.closePath();
      ctx.clip();
      const sweep = -0.3 + fxP * 1.6;
      const sx0 = pW.x + (pE.x - pW.x) * sweep;
      const sg = ctx.createLinearGradient(sx0 - 26, 0, sx0 + 26, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.35, 'rgba(34, 211, 238, ' + (0.55 * fade + 0.15).toFixed(3) + ')');
      sg.addColorStop(0.5, 'rgba(255, 255, 255, ' + (0.9 * fade + 0.1).toFixed(3) + ')');
      sg.addColorStop(0.65, 'rgba(255, 107, 107, ' + (0.55 * fade + 0.15).toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(Math.min(pW.x, pN.x) - 40, Math.min(pN.y, pE.y) - 10, Math.abs(pE.x - pW.x) + 80, Math.abs(pS.y - pN.y) + 20);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawIsoDiamond(ctx, pulse, grow, engine, scale) {
    const hw = pulse.w * 0.5 * grow;
    const hd = pulse.d * 0.5 * grow;
    const pN = this.project(pulse.x - hw, pulse.z - hd, pulse.y, engine, scale);
    const pE = this.project(pulse.x + hw, pulse.z - hd, pulse.y, engine, scale);
    const pS = this.project(pulse.x + hw, pulse.z + hd, pulse.y, engine, scale);
    const pW = this.project(pulse.x - hw, pulse.z + hd, pulse.y, engine, scale);
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    ctx.stroke();
  }

  _drawPulseRing(ctx, pulse, engine, scale) {
    const p = pulse.t / pulse.dur;
    const big = !!pulse.expand;
    const rings = big ? 5 : 3;
    const reach = big ? 2.6 : 1.15;
    const palette = big
      ? ['#FF6B6B', '#FFB35C', '#FFD86B', '#22D3EE', '#00C9C8']
      : [pulse.color, '#22D3EE', '#FF7E5F'];
    ctx.save();
    ctx.lineJoin = 'round';
    for (let i = 0; i < rings; i++) {
      const delay = i * (big ? 0.09 : 0.12);
      const q = (p - delay) / (1 - delay);
      if (q <= 0 || q >= 1) continue;
      const grow = 1 + q * reach;
      const col = palette[i % palette.length];
      ctx.globalAlpha = Math.max(0, (1 - q) * (big ? 0.95 : 0.8));
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = big ? 26 : 14;
      ctx.lineWidth = (big ? 7 : 3.6) * (1 - q * 0.65);
      this._drawIsoDiamond(ctx, pulse, grow, engine, scale);
    }
    if (big) {
      const c = this.project(pulse.x, pulse.z, pulse.y, engine, scale);
      const rad = pulse.w * scale * (0.6 + p * 2.2);
      const fg = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, rad);
      fg.addColorStop(0, 'rgba(255, 255, 255, ' + (0.55 * (1 - p)).toFixed(3) + ')');
      fg.addColorStop(0.5, 'rgba(255, 179, 92, ' + (0.30 * (1 - p)).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rad, rad * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Harmonic light bars: architectural glowing equalizer columns flanking the tower.
  _drawHarmonicBars(ctx, engine, scale) {
    const top = engine.getTopSlab();
    if (!top) return;
    const streak = engine.perfectStreak || 0;
    const lit = engine.overdrive ? 5 : Math.min(5, streak);
    const anchor = this.project(top.x, top.z, top.y, engine, scale);
    const barW = Math.max(10, Math.min(22, this.width * 0.03));
    const gapX = barW * 0.45;
    const segH = Math.max(16, Math.min(40, this.height * 0.03));
    const segGap = segH * 0.28;
    const cols = 3;
    const groupW = cols * barW + (cols - 1) * gapX;
    const margin = 10;
    const baseY = Math.min(this.height * 0.72, Math.max(anchor.y + scale * 1.2, this.height * 0.5));
    const colors = ['#FF6B6B', '#FF7E5F', '#FFD86B', '#22D3EE', '#00C9C8'];

    for (const side of [-1, 1]) {
      const x0 = side < 0 ? margin : this.width - margin - groupW;

      // frosted marble column backing so bars read clearly over any biome
      const colTop = baseY - 4 - 5 * segH - 4 * segGap - 8;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.strokeStyle = 'rgba(24, 34, 48, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 - 6, colTop, groupW + 12, baseY - colTop + segH * 0.55 + 5, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const plinthH = segH * 0.55;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.strokeStyle = 'rgba(24, 34, 48, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 - 5, baseY, groupW + 10, plinthH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      for (let c = 0; c < cols; c++) {
        const x = x0 + c * (barW + gapX);
        for (let k = 0; k < 5; k++) {
          const y = baseY - 4 - (k + 1) * segH - k * segGap;
          const on = k < lit;
          let col = colors[k];
          let alpha = 1;
          if (engine.overdrive) {
            const wave = 0.5 + 0.5 * Math.sin(engine.time * 7.5 - k * 0.9 + c * 0.6);
            alpha = 0.55 + 0.45 * wave;
            const cyc = (engine.time * 1.6 + k * 0.2 + c * 0.1) % 1;
            col = cyc < 0.33 ? '#FF6B6B' : (cyc < 0.66 ? '#22D3EE' : '#FFD86B');
          } else if (on) {
            alpha = 0.85 + 0.15 * Math.sin(engine.time * 3 + k);
          }
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y, barW, segH, barW * 0.35);
          if (on) {
            ctx.globalAlpha = alpha;
            ctx.shadowColor = col;
            ctx.shadowBlur = engine.overdrive ? 22 : 14;
            const g = ctx.createLinearGradient(x, y, x + barW, y + segH);
            g.addColorStop(0, '#FFFFFF');
            g.addColorStop(0.25, col);
            g.addColorStop(1, col);
            ctx.fillStyle = g;
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255,255,255,0.9)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(226, 222, 216, 0.95)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(24, 34, 48, 0.30)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
  }

  _drawExpansionOverlay(ctx, slab, engine, scale, fxP) {
    const fade = 1 - fxP;
    const e = 1 - Math.pow(1 - fxP, 3);
    const hw = slab.w * 0.5;
    const hd = slab.d * 0.5;
    const y = slab.y + 0.02;
    const P = (x, z) => this.project(x, z, y, engine, scale);
    const pN = P(slab.x - hw, slab.z - hd);
    const pE = P(slab.x + hw, slab.z - hd);
    const pS = P(slab.x + hw, slab.z + hd);
    const pW = P(slab.x - hw, slab.z + hd);
    const dy = SLAB_HEIGHT * scale;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Luminous top-rim outline: coral left edges, cyan right edges
    ctx.globalAlpha = Math.min(1, 0.35 + fade);
    ctx.lineWidth = 4 + 7 * fade;
    ctx.shadowBlur = 28;
    ctx.shadowColor = '#FF6B6B';
    ctx.strokeStyle = '#FF6B6B';
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pS.x, pS.y + dy);
    ctx.stroke();
    ctx.shadowColor = '#00C9C8';
    ctx.strokeStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.stroke();

    // Outward "width growth" brackets sliding away from the slab corners
    const slide = 0.12 + e * 0.42;
    ctx.lineWidth = 5 * fade + 1.5;
    ctx.shadowBlur = 18;
    for (const [ax, az, bx, bz, col] of [
      [slab.x - hw, slab.z + hd, slab.x + hw, slab.z + hd, '#FF7E5F'],
      [slab.x + hw, slab.z - hd, slab.x + hw, slab.z + hd, '#22D3EE'],
    ]) {
      void ax; void az; void bx; void bz; void col;
    }
    const leftA = P(slab.x - hw - slide, slab.z + hd + slide * 0.2);
    const leftB = P(slab.x - hw - slide - 0.28, slab.z + hd + slide * 0.2 + 0.28);
    const rightA = P(slab.x + hw + slide, slab.z + hd + slide * 0.2);
    const rightB = P(slab.x + hw + slide + 0.28, slab.z + hd + slide * 0.2 + 0.28);
    ctx.shadowColor = '#FF7E5F';
    ctx.strokeStyle = '#FF7E5F';
    ctx.beginPath();
    ctx.moveTo(leftB.x - 10, leftB.y - 12);
    ctx.lineTo(leftA.x, leftA.y);
    ctx.lineTo(leftB.x - 10, leftB.y + 12);
    ctx.stroke();
    ctx.shadowColor = '#22D3EE';
    ctx.strokeStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(rightB.x + 10, rightB.y - 12);
    ctx.lineTo(rightA.x, rightA.y);
    ctx.lineTo(rightB.x + 10, rightB.y + 12);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Shimmer wave across the visible top face
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    ctx.clip();
    const sweep = -0.3 + fxP * 1.6;
    const sx0 = pW.x + (pE.x - pW.x) * sweep;
    const sg = ctx.createLinearGradient(sx0 - 30, 0, sx0 + 30, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.35, 'rgba(34, 211, 238, ' + (0.6 * fade + 0.1).toFixed(3) + ')');
    sg.addColorStop(0.5, 'rgba(255, 255, 255, ' + (0.85 * fade + 0.1).toFixed(3) + ')');
    sg.addColorStop(0.65, 'rgba(255, 107, 107, ' + (0.6 * fade + 0.1).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = sg;
    ctx.fillRect(Math.min(pW.x, pN.x) - 40, Math.min(pN.y, pE.y) - 10, Math.abs(pE.x - pW.x) + 80, Math.abs(pS.y - pN.y) + 20);
    ctx.restore();
  }

  _drawEchoShards(ctx, engine, scale, frontPass) {
    const top = engine.getTopSlab();
    if (!top) return;
    const ready = engine.echoShards.length >= 3;
    for (const sh of engine.echoShards) {
      const ox = Math.cos(sh.angle) * sh.radius;
      const oz = Math.sin(sh.angle) * sh.radius;
      const depth = ox + oz; // positive = closer to viewer (front), negative = behind tower
      if (frontPass ? depth < 0 : depth >= 0) continue;

      const bob = Math.sin(sh.phase) * 0.14;
      const pos = this.project(top.x + ox, top.z + oz, top.y + sh.yOff + bob, engine, scale);
      const sz = Math.max(7, scale * (ready ? 0.16 : 0.135));
      const col = ready ? '#22D3EE' : '#FF7E5F';

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.shadowColor = col;
      ctx.shadowBlur = ready ? 18 : 10;

      // Trailing wisp
      const prevOx = Math.cos(sh.angle - 0.24) * sh.radius;
      const prevOz = Math.sin(sh.angle - 0.24) * sh.radius;
      const prevPos = this.project(top.x + prevOx, top.z + prevOz, top.y + sh.yOff + bob, engine, scale);
      ctx.strokeStyle = ready ? 'rgba(34, 211, 238, 0.45)' : 'rgba(255, 126, 95, 0.4)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(prevPos.x - pos.x, prevPos.y - pos.y);
      ctx.stroke();

      // Crystal diamond prism
      ctx.beginPath();
      ctx.moveTo(0, -sz * 1.25);
      ctx.lineTo(sz * 0.85, 0);
      ctx.lineTo(0, sz * 1.25);
      ctx.lineTo(-sz * 0.85, 0);
      ctx.closePath();
      const g = ctx.createLinearGradient(-sz, -sz, sz, sz);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.45, ready ? '#22D3EE' : '#FF7E5F');
      g.addColorStop(1, ready ? '#FF6B6B' : '#00A9B8');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Converging Echo Pulse streaks
    if (frontPass && engine.echoConverge && engine.echoConverge.length) {
      const target = this.project(top.x, top.z, top.y + 0.1, engine, scale);
      for (const c of engine.echoConverge) {
        const p = Math.min(1, c.t / c.dur);
        const r = c.startRadius * (1 - p * p);
        const ang = c.startAngle + p * 1.4;
        const pos = this.project(
          top.x + Math.cos(ang) * r,
          top.z + Math.sin(ang) * r,
          top.y + c.yOff * (1 - p),
          engine,
          scale
        );
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 0.7);
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 4 * (1 - p * 0.5);
        ctx.shadowColor = '#FF6B6B';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawBlueprintTarget(ctx, engine, scale) {
    const bp = engine.activeBlueprint;
    if (!bp || engine.state !== 'playing') return;
    const top = engine.getTopSlab();
    if (!top) return;

    const hw = top.w * 0.5;
    const hd = top.d * 0.5;
    const y = top.y + 1.02;
    const P = (x, z, yy) => this.project(x, z, yy, engine, scale);
    const pN = P(top.x - hw, top.z - hd, y);
    const pE = P(top.x + hw, top.z - hd, y);
    const pS = P(top.x + hw, top.z + hd, y);
    const pW = P(top.x - hw, top.z + hd, y);
    const pulse = 0.65 + 0.35 * Math.sin(engine.time * 5.2);

    ctx.save();
    // Translucent architectural blueprint fill
    ctx.fillStyle = 'rgba(0, 201, 200, ' + (0.12 * pulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    ctx.fill();

    // Crisp dashed wireframe outline
    ctx.strokeStyle = 'rgba(0, 169, 184, ' + (0.85 * pulse + 0.15).toFixed(3) + ')';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 5]);
    ctx.shadowColor = '#22D3EE';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical corner guide pillars dropping to the top slab
    const dy = SLAB_HEIGHT * scale;
    ctx.strokeStyle = 'rgba(255, 126, 95, 0.75)';
    ctx.lineWidth = 1.8;
    for (const pt of [pW, pS, pE]) {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x, pt.y + dy);
      ctx.stroke();
    }

    // Architectural blueprint callout label above the target diamond
    const lblX = (pN.x + pS.x) * 0.5;
    const lblY = pN.y - 16;
    const text = 'BLUEPRINT: ' + bp.name.toUpperCase();
    ctx.font = '800 12px "Outfit", sans-serif';
    const tw = ctx.measureText(text).width + 20;
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#00A9B8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(lblX - tw * 0.5, lblY - 12, tw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0B6E78';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, lblX, lblY - 1);
    ctx.restore();
  }

  _drawAnchorGuide(ctx, top, engine, scale) {
    const hw = top.w * 0.52;
    const hd = top.d * 0.52;
    const y = top.y + 0.04;
    const pN = this.project(top.x - hw, top.z - hd, y, engine, scale);
    const pE = this.project(top.x + hw, top.z - hd, y, engine, scale);
    const pS = this.project(top.x + hw, top.z + hd, y, engine, scale);
    const pW = this.project(top.x - hw, top.z + hd, y, engine, scale);
    const pulse = 0.65 + 0.35 * Math.sin(engine.time * 9);

    ctx.save();
    ctx.strokeStyle = 'rgba(92, 242, 255, ' + pulse.toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.shadowColor = '#5CF2FF';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  render(engine) {
    const ctx = this.ctx;
    this._drawBackground(ctx, engine);

    ctx.save();
    if (engine.shake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * engine.shake,
        (Math.random() - 0.5) * engine.shake
      );
    }

    const scale = this._getScale(engine);

    if (engine.state !== 'ready') {
      this._drawEchoShards(ctx, engine, scale, false);
    }

    for (const slab of engine.slabs) {
      this._drawIsoSlab(ctx, slab, engine, scale);
    }

    if (engine.state === 'playing' && engine.activeBlueprint) {
      this._drawBlueprintTarget(ctx, engine, scale);
    }

    if (engine.state === 'playing' && (engine.anchorArmed || engine.reviveGraceSec > 0)) {
      this._drawAnchorGuide(ctx, engine.getTopSlab(), engine, scale);
    }

    for (const pulse of engine.pulses) {
      this._drawPulseRing(ctx, pulse, engine, scale);
    }

    // Expansion feedback overlay: drawn above the tower so the next moving slab never hides it
    for (const slab of engine.slabs) {
      if (slab.expandFxAt === undefined) continue;
      const age = engine.time - slab.expandFxAt;
      if (age < 0 || age >= EXPAND_FX_DUR) continue;
      this._drawExpansionOverlay(ctx, slab, engine, scale, age / EXPAND_FX_DUR);
    }

    if (engine.state !== 'ready') {
      this._drawHarmonicBars(ctx, engine, scale);
    }

    for (const d of engine.debris) {
      this._drawIsoSlab(ctx, d, engine, scale, { alpha: d.alpha, rot: d.rot });
    }

    if (engine.active) {
      this._drawIsoSlab(ctx, engine.active, engine, scale, {
        overdrive: engine.overdrive,
        alpha: engine.state === 'ready' ? 0.92 : 1,
      });
    }

    if (engine.state !== 'ready') {
      this._drawEchoShards(ctx, engine, scale, true);
    }

    if (engine.state === 'crashing' && engine.crashingSlab) {
      if (engine.crashTarget) {
        const t = engine.crashTarget;
        const hw = t.w * 0.5;
        const hd = t.d * 0.5;
        const pN = this.project(t.x - hw, t.z - hd, t.y - 1, engine, scale);
        const pE = this.project(t.x + hw, t.z - hd, t.y - 1, engine, scale);
        const pS = this.project(t.x + hw, t.z + hd, t.y - 1, engine, scale);
        const pW = this.project(t.x - hw, t.z + hd, t.y - 1, engine, scale);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 115, 130, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(pN.x, pN.y);
        ctx.lineTo(pE.x, pE.y);
        ctx.lineTo(pS.x, pS.y);
        ctx.lineTo(pW.x, pW.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      this._drawIsoSlab(ctx, engine.crashingSlab, engine, scale, {
        danger: true,
        alpha: engine.crashingSlab.alpha,
        rot: engine.crashingSlab.rot,
      });
    }

    for (const pt of engine.particles) {
      const p = pt.t / pt.dur;
      const pos = this.project(pt.x, pt.z, pt.y, engine, scale);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.fillStyle = pt.color;
      ctx.translate(pos.x, pos.y);
      ctx.rotate(Math.PI / 4);
      const sz = pt.size * (1 - p * 0.5);
      ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    engine.floaters.forEach((f, fi) => {
      const p = f.t / f.dur;
      const pos = this.project(f.x, f.z, f.y, engine, scale);
      pos.y -= scale * 0.75 + fi * 30 - p * 18;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(p, 4));
      ctx.font = '800 ' + (f.big ? 28 : 21) + 'px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.strokeText(f.text, pos.x, pos.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, pos.x, pos.y);
      ctx.restore();
    });

    ctx.restore();

    // Prism Overdrive: iridescent coral-cyan edge aura framing the canvas
    if (engine.overdrive && engine.state === 'playing') {
      const W = this.width, H = this.height;
      const pulseA = 0.55 + 0.25 * Math.sin(engine.time * 6);
      const band = Math.max(26, W * 0.09);
      const aura = ctx.createLinearGradient(0, 0, W, H);
      aura.addColorStop(0, 'rgba(255, 107, 107, ' + pulseA.toFixed(3) + ')');
      aura.addColorStop(0.5, 'rgba(255, 216, 107, ' + (pulseA * 0.8).toFixed(3) + ')');
      aura.addColorStop(1, 'rgba(34, 211, 238, ' + pulseA.toFixed(3) + ')');
      ctx.save();
      ctx.strokeStyle = aura;
      ctx.lineWidth = band;
      ctx.shadowColor = 'rgba(255, 126, 95, 0.6)';
      ctx.shadowBlur = band;
      ctx.strokeRect(-band * 0.35, -band * 0.35, W + band * 0.7, H + band * 0.7);
      ctx.restore();
    }

    if (engine.flashAlpha > 0.01) {
      ctx.fillStyle = 'rgba(255, 78, 108, ' + engine.flashAlpha.toFixed(3) + ')';
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }
}
