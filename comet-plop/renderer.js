// ---------------------------------------------------------------------------
// Comet Plop — Top-Chart Celestial Glass-Marble Canvas 2D Renderer
// Pre-renders high-DPI glossy planet spheres (with 3D back/front rings) and
// draws animated deep-space nebula, orbital gravity well, Gravity Pulse waves,
// starburst supernova particles, and floating combo bursts at locked 60fps.
// ---------------------------------------------------------------------------

import { TIERS, WELL } from './physics.js';

const SPRITE_CACHE = new Map();

function buildPlanetSprite(tierIndex) {
  if (SPRITE_CACHE.has(tierIndex)) return SPRITE_CACHE.get(tierIndex);
  const spec = TIERS[tierIndex];
  const scale = 2; // High-DPI internal sprite scale
  const r = spec.r;
  const pad = Math.ceil(r * 0.65) + 18;
  const size = Math.ceil((r + pad) * 2 * scale);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const cx = r + pad;
  const cy = r + pad;

  // 1. Soft atmospheric outer halo
  const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.45);
  halo.addColorStop(0, spec.glow + '66');
  halo.addColorStop(0.55, spec.glow + '22');
  halo.addColorStop(1, spec.glow + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Optional corona rays for Helios (8), Rigel (9), Supernova (10)
  if (tierIndex >= 8) {
    ctx.save();
    ctx.translate(cx, cy);
    const rays = tierIndex === 10 ? 12 : 10;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      const rg = ctx.createLinearGradient(0, -r * 0.85, 0, -r * (tierIndex === 10 ? 1.42 : 1.28));
      rg.addColorStop(0, spec.rim + 'CC');
      rg.addColorStop(1, spec.glow + '00');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.13, -r * 0.82);
      ctx.lineTo(0, -r * (tierIndex === 10 ? 1.42 : 1.28));
      ctx.lineTo(r * 0.13, -r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Back half of planetary ring (for Aurelia 5, Zephyr 6, Supernova 10)
  if (spec.ring) {
    drawPlanetaryRing(ctx, cx, cy, r, tierIndex, 'back');
  }

  // 3. Base 3D spherical radial gradient (glossy glass-marble lighting)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const sphereGrad = ctx.createRadialGradient(
    cx - r * 0.34, cy - r * 0.36, r * 0.08,
    cx + r * 0.12, cy + r * 0.14, r * 1.18
  );
  sphereGrad.addColorStop(0, spec.rim);
  sphereGrad.addColorStop(0.28, spec.color);
  sphereGrad.addColorStop(0.78, spec.dark);
  sphereGrad.addColorStop(1, '#09061C');
  ctx.fillStyle = sphereGrad;
  ctx.fillRect(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4);

  // 4. Handcrafted surface details per celestial tier
  drawSurfaceDetail(ctx, cx, cy, r, tierIndex);

  // 5. Warm bottom-right bounce rim light (gives 3D floating marble depth)
  const rimBounce = ctx.createRadialGradient(
    cx + r * 0.42, cy + r * 0.48, r * 0.05,
    cx + r * 0.35, cy + r * 0.40, r * 0.85
  );
  rimBounce.addColorStop(0, spec.rim + '70');
  rimBounce.addColorStop(0.55, spec.glow + '24');
  rimBounce.addColorStop(1, spec.glow + '00');
  ctx.fillStyle = rimBounce;
  ctx.fillRect(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4);

  // 6. Inner rim Fresnel edge glow
  ctx.strokeStyle = spec.rim + '78';
  ctx.lineWidth = Math.max(1.5, r * 0.055);
  ctx.beginPath();
  ctx.arc(cx, cy, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // 7. Glass-dome curved top-left specular highlight + glint dot
  ctx.save();
  ctx.translate(cx - r * 0.31, cy - r * 0.34);
  ctx.rotate(-0.68);
  const specGrad = ctx.createLinearGradient(0, -r * 0.24, 0, r * 0.24);
  specGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
  specGrad.addColorStop(0.65, 'rgba(255,255,255,0.28)');
  specGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = specGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.36, r * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp secondary pinpoint sparkle
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.52, cy - r * 0.1, Math.max(1.4, r * 0.055), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end sphere clip

  // 8. Front half of planetary ring (wraps cleanly in front of sphere!)
  if (spec.ring) {
    drawPlanetaryRing(ctx, cx, cy, r, tierIndex, 'front');
  }

  const entry = { canvas, half: r + pad };
  SPRITE_CACHE.set(tierIndex, entry);
  return entry;
}

function drawPlanetaryRing(ctx, cx, cy, r, tierIndex, half) {
  ctx.save();
  ctx.translate(cx, cy);
  const tilt = tierIndex === 6 ? -0.34 : tierIndex === 10 ? 0.28 : -0.24;
  ctx.rotate(tilt);

  const rx = r * (tierIndex === 10 ? 1.48 : 1.44);
  const ry = r * 0.36;
  const startA = half === 'back' ? Math.PI : 0;
  const endA = half === 'back' ? Math.PI * 2 : Math.PI;

  // Outer luminous ring band
  ctx.lineWidth = Math.max(4, r * 0.17);
  ctx.strokeStyle = tierIndex === 5
    ? 'rgba(255, 224, 145, 0.78)'
    : tierIndex === 6
      ? 'rgba(182, 220, 255, 0.76)'
      : 'rgba(255, 168, 245, 0.85)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
  ctx.stroke();

  // Inner bright highlight streak
  ctx.lineWidth = Math.max(1.8, r * 0.06);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, startA, endA);
  ctx.stroke();
  ctx.restore();
}

function drawSurfaceDetail(ctx, cx, cy, r, tier) {
  ctx.save();
  if (tier === 0) {
    // Stardust: internal prismatic diamond glints
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    drawFourPointStar(ctx, cx + r * 0.22, cy + r * 0.16, r * 0.24);
    ctx.fillStyle = 'rgba(180,250,255,0.45)';
    drawFourPointStar(ctx, cx - r * 0.18, cy + r * 0.32, r * 0.16);
  } else if (tier === 1) {
    // Luna: soft lunar craters
    const craters = [
      [0.24, -0.1, 0.22], [-0.18, 0.28, 0.18], [0.35, 0.35, 0.13], [-0.36, -0.05, 0.12]
    ];
    for (const [ox, oy, cr] of craters) {
      ctx.fillStyle = 'rgba(72, 64, 128, 0.34)';
      ctx.beginPath();
      ctx.arc(cx + ox * r, cy + oy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.beginPath();
      ctx.arc(cx + ox * r, cy + oy * r, cr * r * 0.9, 0.3, 2.5);
      ctx.stroke();
    }
  } else if (tier === 2) {
    // Ares: dusky canyon bands + polar ice cap
    ctx.fillStyle = 'rgba(110, 18, 30, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.08, cy + r * 0.12, r * 0.85, r * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 238, 230, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.08, cy - r * 0.84, r * 0.45, r * 0.16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 22, 36, 0.32)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.32, cy - r * 0.15, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 3) {
    // Aqua: luminous swirling ocean cloud ribbons
    ctx.strokeStyle = 'rgba(215, 252, 255, 0.45)';
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 0.15;
    ctx.beginPath();
    ctx.arc(cx - r * 0.1, cy + r * 0.05, r * 0.62, -0.8, 0.8);
    ctx.stroke();
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.arc(cx + r * 0.22, cy - r * 0.18, r * 0.55, 2.1, 3.5);
    ctx.stroke();
  } else if (tier === 4) {
    // Gaia: vibrant emerald continents + wispy clouds
    ctx.fillStyle = 'rgba(16, 128, 92, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.22, cy + r * 0.14, r * 0.46, r * 0.32, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(116, 255, 178, 0.44)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.32, cy - r * 0.14, r * 0.36, r * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.05, cy + r * 0.36, r * 0.44, r * 0.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 5 || tier === 6) {
    // Aurelia & Zephyr: silky horizontal atmospheric bands
    const bands = tier === 5
      ? [[-0.45, 'rgba(255,244,200,0.34)'], [0.02, 'rgba(168,84,18,0.28)'], [0.42, 'rgba(255,220,130,0.28)']]
      : [[-0.42, 'rgba(230,242,255,0.36)'], [0.05, 'rgba(72,46,168,0.32)'], [0.44, 'rgba(150,220,255,0.32)']];
    for (const [oy, col] of bands) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, cy + oy * r, r * 1.05, r * 0.16, -0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tier === 7) {
    // Jovian: bold swirling gas giant bands + Great Crimson Storm eye
    const bands = [
      [-0.52, 'rgba(255,232,190,0.38)', 0.16],
      [-0.18, 'rgba(170,42,74,0.34)', 0.18],
      [0.18,  'rgba(255,196,120,0.38)', 0.17],
      [0.52,  'rgba(130,30,78,0.32)', 0.15],
    ];
    for (const [oy, col, h] of bands) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, cy + oy * r, r * 1.08, r * h, -0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 86, 108, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.28, cy + r * 0.18, r * 0.22, r * 0.13, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 198, 0.65)';
    ctx.lineWidth = r * 0.035;
    ctx.stroke();
  } else if (tier === 8 || tier === 9) {
    // Helios & Rigel: glowing solar plasma core + flares
    const core = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r * 0.78);
    core.addColorStop(0, 'rgba(255,255,255,0.85)');
    core.addColorStop(0.5, tier === 8 ? 'rgba(255,236,110,0.38)' : 'rgba(150,235,255,0.42)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 10) {
    // Supernova: cosmic iridescent singularity core + radiant starburst
    const core = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r * 0.85);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.32, '#FFF099CC');
    core.addColorStop(0.65, '#FF66E088');
    core.addColorStop(1, '#3D148800');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    drawFourPointStar(ctx, cx, cy, r * 0.42);
  }
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.14, y - size * 0.14, x + size, y);
  ctx.quadraticCurveTo(x + size * 0.14, y + size * 0.14, x, y + size);
  ctx.quadraticCurveTo(x - size * 0.14, y + size * 0.14, x - size, y);
  ctx.quadraticCurveTo(x - size * 0.14, y - size * 0.14, x, y - size);
  ctx.closePath();
  ctx.fill();
}

export function drawPlanet(ctx, tierIndex, x, y, rOverride = null, angle = 0, squash = 0, squashAngle = 0, flash = 0) {
  const sprite = buildPlanetSprite(tierIndex);
  const spec = TIERS[tierIndex];
  const scale = rOverride ? (rOverride / spec.r) : 1;

  ctx.save();
  ctx.translate(x, y);
  if (Math.abs(squash) > 0.002) {
    ctx.rotate(squashAngle);
    ctx.scale(1 - squash, 1 + squash);
    ctx.rotate(-squashAngle);
  }
  if (angle) ctx.rotate(angle * 0.45); // subtle rolling rotation while keeping top specular mostly readable
  const drawHalf = sprite.half * scale;
  ctx.drawImage(sprite.canvas, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);

  if (flash > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, flash * 0.55)})`;
    ctx.beginPath();
    ctx.arc(0, 0, spec.r * scale * 1.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ==================== COSMETIC JAR / COMET SKINS (§14 coin sinks) ====================
// Each skin repaints the gravity well atmosphere (background gradient + nebulae),
// the luminous rim rails, and the dropper's halo/comet trail palette.
export const SKINS = [
  { id: 'classic', name: 'Solar Observatory', price: 0, desc: 'Deep observatory teal with brushed brass rails.',
    bg: ['#061C22', '#0B2C34', '#103B45'], neb1: '46, 150, 150', neb2: '217, 164, 65',
    grid: '217, 164, 65', rails: ['242, 198, 109', '217, 164, 65', '255, 154, 60'], halo: '242, 198, 109', trail: '242, 198, 109' },
  { id: 'aurora', name: 'Emerald Nebula', price: 400, desc: 'Emerald nebula clouds over deep jade glass.',
    bg: ['#031C16', '#063024', '#0A4432'], neb1: '60, 230, 150', neb2: '170, 255, 190',
    grid: '130, 255, 200', rails: ['170, 255, 205', '70, 210, 160', '220, 255, 170'], halo: '150, 255, 205', trail: '110, 255, 180' },
  { id: 'solar', name: 'Copper Eclipse', price: 800, desc: 'Dark eclipse framed by glowing copper rims.',
    bg: ['#140A08', '#24110C', '#361A10'], neb1: '230, 120, 60', neb2: '255, 170, 90',
    grid: '235, 150, 95', rails: ['255, 190, 130', '205, 115, 60', '255, 140, 70'], halo: '255, 180, 120', trail: '240, 150, 90' },
  { id: 'nebula', name: 'Crimson Corona', price: 1600, desc: 'A blazing crimson corona around the well.',
    bg: ['#220609', '#380A10', '#4E1016'], neb1: '255, 80, 80', neb2: '255, 140, 70',
    grid: '255, 140, 130', rails: ['255, 170, 150', '230, 70, 80', '255, 200, 120'], halo: '255, 150, 140', trail: '255, 120, 110' },
  { id: 'eclipse', name: 'Gilded Astrolabe', price: 3000, desc: 'Ivory starlight on midnight navy, pure gold rails.',
    bg: ['#070B1C', '#0C1230', '#121A42'], neb1: '240, 230, 200', neb2: '255, 205, 90',
    grid: '245, 225, 170', rails: ['255, 240, 190', '235, 190, 80', '255, 250, 225'], halo: '255, 236, 180', trail: '250, 225, 150' },
  { id: 'celestial', name: 'Celestial Orrery', price: null, exclusive: true, desc: 'Starter Pack exclusive: clockwork orrery in gold & teal.',
    bg: ['#04191F', '#0A2E33', '#123F3C'], neb1: '255, 205, 100', neb2: '80, 220, 200',
    grid: '255, 220, 140', rails: ['255, 236, 170', '90, 215, 200', '255, 200, 90'], halo: '255, 224, 130', trail: '120, 235, 215' },
];
export const getSkin = (id) => SKINS.find((k) => k.id === id) || SKINS[0];

export class CosmicRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.shake = 0;
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.zapBeams = [];
    this.skin = SKINS[0];

    // Generate deterministic twinkling starfield
    this.stars = [];
    let s = 4201;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: rand() * WELL.width,
        y: rand() * WELL.height,
        r: 0.6 + rand() * 1.8,
        phase: rand() * Math.PI * 2,
        speed: 1.2 + rand() * 2.6,
        hue: rand() > 0.7 ? '#88F0FF' : rand() > 0.45 ? '#FFE5A3' : '#FFFFFF',
      });
    }
  }

  setSkin(id) {
    this.skin = getSkin(id);
  }

  addMergeBurst(x, y, tier, points, combo) {
    const spec = TIERS[Math.min(tier, TIERS.length - 1)];
    this.shockwaves.push({
      x, y, r: spec.r * 0.6, maxR: spec.r * 2.6 + 26,
      alpha: 0.95, color: spec.glow, width: 4.5,
    });

    const count = 14 + Math.min(22, tier * 3 + combo * 4);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 75 + Math.random() * (150 + tier * 18);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2 + Math.random() * 3.8,
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? spec.rim : spec.glow,
        star: i % 4 === 0,
      });
    }

    const label = combo >= 2 ? `+${points} ×${combo}!` : `+${points}`;
    this.popups.push({
      x, y: y - spec.r * 0.5,
      vy: -58,
      text: label,
      color: combo >= 3 ? '#FFE45E' : combo === 2 ? '#7EEBFF' : '#FFFFFF',
      scale: combo >= 2 ? 1.24 : 1.0,
      life: 0.95,
      maxLife: 0.95,
    });

    this.shake = Math.min(9, this.shake + 2.2 + tier * 0.55 + (combo - 1) * 1.4);
  }

  addPulseWave(x, y) {
    for (let i = 0; i < 3; i++) {
      this.shockwaves.push({
        x, y,
        r: 16 + i * 18,
        maxR: 340 + i * 45,
        alpha: 0.95 - i * 0.18,
        color: i === 1 ? '#2ED3C6' : '#F2C66D',
        width: 6 - i * 1.3,
        speed: 440 - i * 50,
      });
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const spd = 120 + Math.random() * 140;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.2 + Math.random() * 3.2,
        life: 0.65,
        maxLife: 0.65,
        color: i % 2 === 0 ? '#7EEBFF' : '#FFE066',
        star: true,
      });
    }
    this.shake = Math.max(this.shake, 6.5);
  }

  addZapBeam(x, y, tier) {
    this.zapBeams.push({ x, y, life: 0.38, maxLife: 0.38 });
    this.addMergeBurst(x, y, tier, 0, 1);
    this.shake = Math.max(this.shake, 5.5);
  }

  addOverflowFlash() {
    this.overflowFlash = 0.65;
    this.shake = Math.max(this.shake, 7);
  }

  addReviveBurst(removed) {
    for (const item of removed) {
      this.addMergeBurst(item.x, item.y, item.tier, 0, 1);
    }
  }

  updateEffects(dt) {
    this.time += dt;
    if (this.overflowFlash > 0) this.overflowFlash = Math.max(0, this.overflowFlash - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 24);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const w = this.shockwaves[i];
      w.r += (w.speed || 260) * dt;
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      if (w.r >= w.maxR) this.shockwaves.splice(i, 1);
    }

    for (let i = this.zapBeams.length - 1; i >= 0; i--) {
      this.zapBeams[i].life -= dt;
      if (this.zapBeams[i].life <= 0) this.zapBeams.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  render(engine) {
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const targetW = Math.round(WELL.width * dpr);
    const targetH = Math.round(WELL.height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Camera micro-shake
    if (this.shake > 0.1) {
      const sx = (Math.random() - 0.5) * this.shake * 1.4;
      const sy = (Math.random() - 0.5) * this.shake * 1.4;
      ctx.translate(sx, sy);
    }

    // 1. Deep cosmic glass chamber background + volumetric nebula
    const bg = ctx.createLinearGradient(0, 0, 0, WELL.height);
    const skin = this.skin || SKINS[0];
    bg.addColorStop(0, skin.bg[0]);
    bg.addColorStop(0.55, skin.bg[1]);
    bg.addColorStop(1, skin.bg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WELL.width, WELL.height);

    // Breathing volumetric nebula clouds
    const pulseBoost = engine.pulseActiveTimer > 0 ? 0.25 : 0;
    const neb1 = ctx.createRadialGradient(
      WELL.width * 0.25 + Math.sin(this.time * 0.4) * 14,
      WELL.height * 0.34,
      10,
      WELL.width * 0.25,
      WELL.height * 0.34,
      200
    );
    neb1.addColorStop(0, `rgba(${skin.neb1}, ${0.16 + pulseBoost})`);
    neb1.addColorStop(1, `rgba(${skin.neb1}, 0)`);
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, WELL.width, WELL.height);

    const neb2 = ctx.createRadialGradient(
      WELL.width * 0.78 + Math.cos(this.time * 0.35) * 14,
      WELL.height * 0.68,
      10,
      WELL.width * 0.78,
      WELL.height * 0.68,
      210
    );
    neb2.addColorStop(0, `rgba(${skin.neb2}, ${0.17 + pulseBoost * 0.6})`);
    neb2.addColorStop(1, `rgba(${skin.neb2}, 0)`);
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, WELL.width, WELL.height);

    // Astronomical astrolabe: concentric brass orbital guide rings + degree tick marks.
    // The rings visibly spin and glow while a Gravity Pulse / Orbital Swirl is active.
    {
      const active = engine.pulseActiveTimer > 0;
      const target = active ? 1.6 : 0.06;
      this.astroSpin = (this.astroSpin || 0) + (active ? 2.4 : 0.06) * (1 / 60);
      this.astroGlow = (this.astroGlow || 0) + (target - (this.astroGlow || 0)) * 0.12;
      const glow = this.astroGlow;
      const acx = WELL.width * 0.5, acy = WELL.height * 0.66;
      ctx.save();
      ctx.translate(acx, acy);
      const rings = [62, 118, 174, 230];
      rings.forEach((rad, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.rotate(this.astroSpin * dir * (1 + idx * 0.25));
        ctx.strokeStyle = active
          ? `rgba(${idx % 2 ? skin.neb1 : '242, 198, 109'}, ${0.35 + glow * 0.4})`
          : `rgba(${skin.grid}, ${0.10 + glow * 0.2})`;
        ctx.lineWidth = active ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
        // degree ticks
        const ticks = 24 + idx * 12;
        ctx.lineWidth = 1.1;
        for (let k = 0; k < ticks; k++) {
          const a = (k / ticks) * Math.PI * 2;
          const len = k % 6 === 0 ? 9 : 4.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          ctx.lineTo(Math.cos(a) * (rad + len), Math.sin(a) * (rad + len));
          ctx.stroke();
        }
        // orbital marker bead
        ctx.fillStyle = `rgba(242, 198, 109, ${0.35 + glow * 0.5})`;
        ctx.beginPath();
        ctx.arc(rad, 0, active ? 4 : 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      // astrolabe crosshair spokes
      ctx.strokeStyle = `rgba(${skin.grid}, ${0.07 + glow * 0.18})`;
      ctx.lineWidth = 1;
      ctx.rotate(this.astroSpin * 0.5);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.lineTo(Math.cos(a) * 236, Math.sin(a) * 236);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Twinkling starfield
    for (const st of this.stars) {
      const a = 0.28 + 0.68 * (0.5 + 0.5 * Math.sin(this.time * st.speed + st.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = st.hue;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 2. Danger Line horizon
    const dangerActive = engine.dangerRatio > 0.03;
    const dangerPulse = 0.5 + 0.5 * Math.sin(this.time * (dangerActive ? 11 : 2.5));
    ctx.save();
    if (dangerActive) {
      const warnGlow = ctx.createLinearGradient(0, WELL.dangerY - 26, 0, WELL.dangerY + 26);
      warnGlow.addColorStop(0, 'rgba(255, 70, 120, 0)');
      warnGlow.addColorStop(0.5, `rgba(255, 70, 120, ${0.18 + engine.dangerRatio * 0.32})`);
      warnGlow.addColorStop(1, 'rgba(255, 70, 120, 0)');
      ctx.fillStyle = warnGlow;
      ctx.fillRect(WELL.wallPad, WELL.dangerY - 26, WELL.width - WELL.wallPad * 2, 52);
    }
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -this.time * (dangerActive ? 32 : 10);
    ctx.lineWidth = dangerActive ? 2.4 : 1.5;
    ctx.strokeStyle = dangerActive
      ? `rgba(255, 92, 138, ${0.65 + dangerPulse * 0.35})`
      : 'rgba(130, 224, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(WELL.wallPad + 4, WELL.dangerY);
    ctx.lineTo(WELL.width - WELL.wallPad - 4, WELL.dangerY);
    ctx.stroke();
    ctx.restore();

    // Danger countdown radial pill when breaching
    if (dangerActive) {
      const gx = WELL.width - WELL.wallPad - 26;
      const gy = WELL.dangerY;
      ctx.save();
      ctx.fillStyle = 'rgba(25, 10, 38, 0.88)';
      ctx.beginPath();
      ctx.arc(gx, gy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF5588';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 11, -Math.PI * 0.5, -Math.PI * 0.5 + engine.dangerRatio * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Aiming trajectory beam & launcher preview planet
    if (!engine.isOverflowed) {
      const spec = TIERS[engine.currentTier];
      const ax = engine.aimX;
      const beamGrad = ctx.createLinearGradient(ax, WELL.dropY + spec.r, ax, WELL.floorY);
      beamGrad.addColorStop(0, spec.glow + '99');
      beamGrad.addColorStop(0.55, spec.glow + '30');
      beamGrad.addColorStop(1, spec.glow + '00');
      ctx.save();
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -this.time * 28;
      ctx.beginPath();
      ctx.moveTo(ax, WELL.dropY + spec.r * 0.8);
      ctx.lineTo(ax, WELL.floorY - 6);
      ctx.stroke();
      ctx.restore();

      // Skin-tinted comet halo + short tail above the dropper
      if (skin.id !== 'classic') {
        ctx.save();
        const hy = WELL.dropY;
        const hg = ctx.createRadialGradient(ax, hy, spec.r * 0.6, ax, hy, spec.r * 2.1);
        hg.addColorStop(0, `rgba(${skin.halo}, 0.34)`);
        hg.addColorStop(1, `rgba(${skin.halo}, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(ax, hy, spec.r * 2.1, 0, Math.PI * 2);
        ctx.fill();
        const tg = ctx.createLinearGradient(ax, 0, ax, hy - spec.r);
        tg.addColorStop(0, `rgba(${skin.trail}, 0)`);
        tg.addColorStop(1, `rgba(${skin.trail}, 0.55)`);
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(ax - spec.r * 0.55, hy - spec.r);
        ctx.lineTo(ax, Math.max(0, hy - spec.r * 3.4));
        ctx.lineTo(ax + spec.r * 0.55, hy - spec.r);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Orbital launcher reticle ring
      ctx.save();
      ctx.strokeStyle = `rgba(${skin.halo}, 0.45)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ax, WELL.dropY, spec.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (engine.dropCooldown <= 0.14) {
        const bob = Math.sin(this.time * 4.2) * 2.2;
        const popScale = engine.dropCooldown > 0 ? (1 - engine.dropCooldown / 0.14) * 0.35 + 0.65 : 1;
        drawPlanet(ctx, engine.currentTier, ax, WELL.dropY + bob, spec.r * popScale, this.time * 0.35);
      }
    }

    // 4. Gravity Pulse harmonic attraction tethers (behind planets)
    if (engine.pulseActiveTimer > 0 && engine.pulseTethers.length > 0) {
      ctx.save();
      const alpha = Math.min(1, engine.pulseActiveTimer * 1.8);
      ctx.globalCompositeOperation = 'lighter';
      for (const t of engine.pulseTethers) {
        const g = ctx.createLinearGradient(t.ax, t.ay, t.bx, t.by);
        g.addColorStop(0, `rgba(94, 242, 255, ${alpha * 0.85})`);
        g.addColorStop(0.5, `rgba(255, 230, 102, ${alpha * 0.95})`);
        g.addColorStop(1, `rgba(94, 242, 255, ${alpha * 0.85})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 3.5;
        // curved pair-pull magnetic arc
        const mx = (t.ax + t.bx) * 0.5, my = (t.ay + t.by) * 0.5;
        const dx = t.bx - t.ax, dy = t.by - t.ay;
        const len = Math.hypot(dx, dy) || 1;
        const bend = Math.min(34, len * 0.28) * (0.8 + 0.2 * Math.sin(this.time * 9));
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(t.ax, t.ay);
        ctx.quadraticCurveTo(mx - (dy / len) * bend, my + (dx / len) * bend, t.bx, t.by);
        ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(t.ax, t.ay);
        ctx.quadraticCurveTo(mx + (dy / len) * bend, my - (dx / len) * bend, t.bx, t.by);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Orbital Swirl vortex streaks spiralling around the pulse origin
    if (engine.pulseActiveTimer > 0) {
      const a0 = Math.min(1, engine.pulseActiveTimer * 1.6);
      const ox = engine.pulseOriginX, oy = engine.pulseOriginY;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        const base = this.time * 7 + (arm * Math.PI) / 2;
        for (const [rad, col] of [[70, '46, 211, 198'], [112, '242, 198, 109'], [150, '255, 154, 60']]) {
          ctx.strokeStyle = `rgba(${col}, ${a0 * 0.55})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let k = 0; k <= 14; k++) {
            const f = k / 14;
            const ang = base + f * 1.25;
            const rr = rad * (0.72 + f * 0.36);
            const px = ox + Math.cos(ang) * rr;
            const py = oy + Math.sin(ang) * rr * 0.82;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 5. Render all active celestial bodies
    for (const b of engine.bodies) {
      drawPlanet(ctx, b.tier, b.x, b.y, b.r, b.angle, b.squash, b.squashAngle, b.flash);
    }

    // 5b. Orbital Star Zap laser beams
    if (this.zapBeams.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const z of this.zapBeams) {
        const a = Math.max(0, z.life / z.maxLife);
        const beamW = 22 * a + 4;
        const g = ctx.createLinearGradient(z.x - beamW, 0, z.x + beamW, 0);
        g.addColorStop(0, 'rgba(94, 242, 255, 0)');
        g.addColorStop(0.35, `rgba(94, 242, 255, ${a * 0.85})`);
        g.addColorStop(0.5, `rgba(255, 255, 255, ${a})`);
        g.addColorStop(0.65, `rgba(255, 224, 102, ${a * 0.85})`);
        g.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(z.x - beamW, 0, beamW * 2, z.y + 18);
      }
      ctx.restore();
    }

    // 6. Shockwave rings
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const w of this.shockwaves) {
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = w.alpha;
      ctx.lineWidth = w.width * w.alpha + 1;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 7. Stardust burst particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.star) {
        drawFourPointStar(ctx, p.x, p.y, p.r * 1.9 * a + 1.2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * a + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 8. Floating combo & score popups
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of this.popups) {
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      const sz = Math.round(19 * pop.scale);
      ctx.globalAlpha = a;
      ctx.font = `700 ${sz}px "Outfit", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(12, 8, 36, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();

    // 9. Luminous containment glass rim rails (left, right, floor)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, WELL.height);
    wallGrad.addColorStop(0, `rgba(${skin.rails[0]}, 0.32)`);
    wallGrad.addColorStop(0.6, `rgba(${skin.rails[1]}, 0.55)`);
    wallGrad.addColorStop(1, `rgba(${skin.rails[2]}, 0.72)`);
    ctx.strokeStyle = wallGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(WELL.wallPad, WELL.dangerY - 18);
    ctx.lineTo(WELL.wallPad, WELL.floorY - 16);
    ctx.quadraticCurveTo(WELL.wallPad, WELL.floorY, WELL.wallPad + 16, WELL.floorY);
    ctx.lineTo(WELL.width - WELL.wallPad - 16, WELL.floorY);
    ctx.quadraticCurveTo(WELL.width - WELL.wallPad, WELL.floorY, WELL.width - WELL.wallPad, WELL.floorY - 16);
    ctx.lineTo(WELL.width - WELL.wallPad, WELL.dangerY - 18);
    ctx.stroke();

    if (this.overflowFlash > 0) {
      const a = Math.min(1, this.overflowFlash / 0.65);
      const fg = ctx.createLinearGradient(0, 0, 0, WELL.dangerY + 120);
      fg.addColorStop(0, `rgba(255, 70, 120, ${0.42 * a})`);
      fg.addColorStop(1, 'rgba(255, 70, 120, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, WELL.width, WELL.dangerY + 120);
      ctx.fillStyle = `rgba(255, 120, 160, ${0.9 * a})`;
      ctx.fillRect(WELL.wallPad, WELL.dangerY - 2, WELL.width - WELL.wallPad * 2, 4);
    }

    ctx.restore();
  }
}
