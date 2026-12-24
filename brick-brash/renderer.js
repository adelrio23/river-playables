// ---------------------------------------------------------------------------
// Brick Nova: Cannon Smash — Commercial-Grade 60fps Canvas 2D Renderer
// Full-bleed atmospheric sky arenas, dimensional tactile physics blocks,
// brass-and-plasma Nova Cannon, dotted parabolic laser arc, zero system emojis.
// ---------------------------------------------------------------------------

import { ARENA, BIOMES, CANNONS } from './levels.js';

export class BrickNovaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.vw = 440;
    this.vh = 956;
    this.dpr = 2;
    this.transform = { scale: 1, offsetX: 0, offsetY: 0 };
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: i * 190 - 60,
      y: 70 + (i % 3) * 75,
      w: 110 + (i % 4) * 38,
      h: 28 + (i % 3) * 10,
      speed: 4 + (i % 3) * 2.5,
    }));
  }

  resize(vw, vh, dpr = window.devicePixelRatio || 1) {
    this.vw = Math.max(300, vw);
    this.vh = Math.max(400, vh);
    this.dpr = Math.min(3, Math.max(1, dpr));
    this.canvas.width = Math.round(this.vw * this.dpr);
    this.canvas.height = Math.round(this.vh * this.dpr);
    this.canvas.style.width = this.vw + 'px';
    this.canvas.style.height = this.vh + 'px';
    this._updateTransform();
  }

  _updateTransform() {
    // Build 2 zoomed framing: tight 552-unit active span (x: 24..576) scales +60% larger on portrait iPhone!
    const isPortrait = this.vh > this.vw * 1.15;
    const topHudReserve = isPortrait ? Math.max(112, this.vh * 0.13) : 88;
    const botTrayReserve = isPortrait ? Math.max(176, this.vh * 0.19) : 124;

    const usableW = this.vw - 8;
    const usableH = Math.max(260, this.vh - topHudReserve - botTrayReserve);

    const spanW = 552;
    const spanH = 440;
    const scale = Math.min(usableW / spanW, usableH / spanH);

    const contentW = spanW * scale;
    const offsetX = (this.vw - contentW) / 2 - 24 * scale;
    const groundScreenY = this.vh - botTrayReserve;
    const offsetY = groundScreenY - ARENA.groundY * scale;

    this.transform = { scale, offsetX, offsetY, groundScreenY };
  }

  screenToArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { scale, offsetX, offsetY } = this.transform;
    return {
      x: (sx - offsetX) / scale,
      y: (sy - offsetY) / scale,
    };
  }

  arenaToScreen(ax, ay) {
    const { scale, offsetX, offsetY } = this.transform;
    return {
      x: ax * scale + offsetX,
      y: ay * scale + offsetY,
    };
  }

  render(engine, equippedCannonId = 'nova_mk1', showFirstShotGuide = false) {
    const ctx = this.ctx;
    const { vw, vh, dpr } = this;
    const biome = BIOMES[engine.levelData?.biome || 'foundry'] || BIOMES.foundry;
    const cannon = CANNONS.find((c) => c.id === equippedCannonId) || CANNONS[0];

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Full-bleed atmospheric sky backdrop
    this._drawBackdrop(ctx, vw, vh, biome, engine.time);

    // 2. Camera transform + subtle screen shake
    const { scale, offsetX, offsetY } = this.transform;
    const shakeX = engine.shake > 0.2 ? (Math.random() - 0.5) * engine.shake * 1.4 : 0;
    const shakeY = engine.shake > 0.2 ? (Math.random() - 0.5) * engine.shake * 1.4 : 0;

    ctx.save();
    ctx.translate(offsetX + shakeX, offsetY + shakeY);
    ctx.scale(scale, scale);

    // 3. Stone-and-brass arena deck extending below groundY to bottom of screen
    this._drawArenaDeck(ctx, biome, (vh - offsetY) / scale + 60);

    // 4. Paint splatters on deck
    for (const sp of engine.paintSplatters) {
      ctx.save();
      ctx.globalAlpha = sp.alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.ellipse(sp.x, ARENA.groundY + 2, sp.r, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Dotted parabolic laser trajectory (active aim OR Stage 1 cold-start ghost guide)
    if (engine.state === 'aiming' && (engine.isAiming || showFirstShotGuide)) {
      const ghost = !engine.isAiming && showFirstShotGuide;
      this._drawTrajectory(ctx, engine, cannon, ghost);
    }

    // 6. Tower blocks
    for (const body of engine.blocks) {
      const gb = body.gameBlock;
      if (!gb || gb.destroyed) continue;
      this._drawBlock(ctx, body, gb, engine.time);
    }

    // 7. Nova Cannon
    this._drawCannon(ctx, engine, cannon);

    // 8. Projectiles & blazing plasma trails
    for (const p of engine.projectiles) {
      this._drawProjectile(ctx, p, cannon, engine.time);
    }

    // 9. Shockwaves
    for (const sw of engine.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Jagged Chain Lightning Arcs
    for (const arc of engine.lightningArcs) {
      this._drawLightningArc(ctx, arc);
    }

    // 11. Shatter particles & paint droplets
    for (const p of engine.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      if (p.rot) ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.5);
        ctx.lineTo(-p.size * 0.65, p.size * 0.7);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'square') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 12. Floating score & combo pops
    for (const ft of engine.floatingTexts) {
      const a = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '800 22px "Fredoka", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(11, 18, 38, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore(); // end arena transform
    ctx.restore(); // end dpr scale
  }

  _drawBackdrop(ctx, vw, vh, biome, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, biome.skyTop);
    sky.addColorStop(0.55, biome.skyMid);
    sky.addColorStop(1, biome.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Warm sun / nebula radial glow behind the tower
    const glowX = vw * 0.72;
    const glowY = vh * 0.34;
    const glow = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(vw, vh) * 0.55);
    glow.addColorStop(0, biome.horizonGlow);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, vw, vh);

    // Soft drifting clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (const c of this.clouds) {
      const cx = ((c.x + time * c.speed) % (vw + 260)) - 130;
      const cy = (c.y / 540) * vh * 0.55;
      ctx.beginPath();
      ctx.roundRect(cx, cy, c.w, c.h, c.h / 2);
      ctx.fill();
    }

    // Distant floating crystal monolith silhouettes for depth
    const baseLine = this.transform.groundScreenY || vh * 0.75;
    ctx.fillStyle = biome.islandFar;
    ctx.globalAlpha = 0.35;
    this._drawMonolith(ctx, vw * 0.18, baseLine - 90, 66, 110);
    this._drawMonolith(ctx, vw * 0.84, baseLine - 115, 78, 130);
    ctx.fillStyle = biome.islandNear;
    ctx.globalAlpha = 0.45;
    this._drawMonolith(ctx, vw * 0.52, baseLine - 65, 92, 90);
    ctx.globalAlpha = 1;
  }

  _drawMonolith(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x - w * 0.32, y - h * 0.65);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w * 0.36, y - h * 0.55);
    ctx.lineTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.25, y + h * 0.35);
    ctx.lineTo(x - w * 0.2, y + h * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  _drawArenaDeck(ctx, biome, extraH) {
    const left = -240;
    const width = ARENA.width + 520;
    const y = ARENA.groundY;

    // Deep foundation body
    const bodyGrad = ctx.createLinearGradient(0, y, 0, y + extraH);
    bodyGrad.addColorStop(0, biome.deckBody);
    bodyGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(left, y, width, extraH);

    // Top stone slab surface
    ctx.fillStyle = biome.deckTop;
    ctx.fillRect(left, y, width, 18);

    // Luminous brass/cyan trim line
    ctx.fillStyle = biome.deckTrim;
    ctx.fillRect(left, y, width, 4);

    // Subtle stone deck seams for tactile scale
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= ARENA.width + 100; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x, y + 18);
      ctx.stroke();
    }

    // Cannon stone pedestal
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(ARENA.cannonX - 42, ARENA.groundY - 22, 84, 24, 6);
    ctx.fill();
    ctx.fillStyle = biome.deckTrim;
    ctx.fillRect(ARENA.cannonX - 38, ARENA.groundY - 22, 76, 4);
  }

  _drawTrajectory(ctx, engine, cannon, ghost) {
    const pts = engine.computeTrajectoryPoints(24, 2);
    const ammo = engine.activeAmmo;
    const dotColor =
      engine.aimCancelled
        ? 'rgba(255, 90, 90, 0.45)'
        : ammo === 'mega'
          ? '#FFD166'
          : ammo === 'splitter'
            ? '#F39CFF'
            : cannon.orbColor;

    ctx.save();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const t = i / pts.length;
      const alpha = (ghost ? 0.55 : 0.95) * (1 - t * 0.72);
      const r = (ghost ? 4.2 : 5.2) * (1 - t * 0.35);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCannon(ctx, engine, cannon) {
    const cx = ARENA.cannonX;
    const cy = ARENA.cannonY;
    const angle = engine.aimAngle;
    const recoilDist = engine.recoil * 11;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1.14, 1.14);

    // Rotating barrel
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(-recoilDist, 0);

    // Barrel outer drop shadow
    ctx.fillStyle = 'rgba(10, 16, 30, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-18, -14, 68, 32, 10);
    ctx.fill();

    // Main barrel gradient
    const bGrad = ctx.createLinearGradient(0, -18, 0, 18);
    bGrad.addColorStop(0, cannon.barrelHighlight);
    bGrad.addColorStop(0.55, cannon.barrelColor);
    bGrad.addColorStop(1, '#151E30');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(-20, -16, 68, 32, 10);
    ctx.fill();

    // Specular rim along top of barrel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.roundRect(-14, -13, 54, 6, 3);
    ctx.fill();

    // Muzzle ring
    ctx.fillStyle = cannon.trimColor;
    ctx.beginPath();
    ctx.roundRect(40, -19, 12, 38, 4);
    ctx.fill();

    // Glowing ammo core window in barrel
    const ammoGlow =
      engine.activeAmmo === 'mega'
        ? '#FFD166'
        : engine.activeAmmo === 'splitter'
          ? '#E56BFF'
          : cannon.coreGlow;
    ctx.fillStyle = ammoGlow;
    ctx.shadowColor = ammoGlow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.roundRect(2, -6, 22, 12, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();

    // Brass-and-steel carriage wheel hub
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 14, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = cannon.trimColor;
    ctx.stroke();

    ctx.fillStyle = cannon.trimColor;
    ctx.beginPath();
    ctx.arc(0, 14, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawBlock(ctx, body, gb, time) {
    const { x, y } = body.position;
    const { w, h, type, hp, maxHp } = gb;
    const dmgRatio = Math.max(0, 1 - hp / maxHp);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.angle);

    if (type === 'glass') {
      // Translucent cyan glass jar with glossy specular shine & brass lid
      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, 'rgba(185, 252, 255, 0.88)');
      grad.addColorStop(0.5, 'rgba(72, 226, 255, 0.62)');
      grad.addColorStop(1, 'rgba(26, 155, 204, 0.78)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 8);
      ctx.fill();

      ctx.strokeStyle = '#E0FFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Specular glass streak
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 5, -h / 2 + 5, 7, h - 14, 3);
      ctx.fill();
    } else if (type === 'crystal') {
      // Glowing beveled crystal crate with inner gem diamond
      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, '#F08CFF');
      grad.addColorStop(0.5, '#A93BFF');
      grad.addColorStop(1, '#581C87');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 6);
      ctx.fill();

      ctx.strokeStyle = '#FCD6FF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner crystal facet diamond
      ctx.fillStyle = 'rgba(255, 240, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.30);
      ctx.lineTo(w * 0.28, 0);
      ctx.lineTo(0, h * 0.30);
      ctx.lineTo(-w * 0.28, 0);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'stone') {
      // Heavy chiseled slate-granite block
      const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      grad.addColorStop(0, '#94A3B8');
      grad.addColorStop(0.5, '#64748B');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 4);
      ctx.fill();

      // Top highlight & bottom bevel lip
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 5);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (type === 'paint') {
      // Vibrant glossy paint barrel
      const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(0.22, gb.paintColor);
      grad.addColorStop(0.5, '#FFFFFF');
      grad.addColorStop(0.72, gb.paintColor);
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 9);
      ctx.fill();

      // Metal barrel hoops
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-w / 2, -h / 2 + 6, w, 4);
      ctx.fillRect(-w / 2, h / 2 - 10, w, 4);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 9);
      ctx.stroke();
    } else if (type === 'tnt') {
      // Pulsing Crimson-Amber TNT Core
      const pulse = 0.5 + 0.5 * Math.sin(time * 7);
      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, '#FF6B4A');
      grad.addColorStop(0.55, '#DC2626');
      grad.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 7);
      ctx.fill();

      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Glowing radial core
      ctx.fillStyle = `rgba(255, 230, 102, ${0.55 + pulse * 0.4})`;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Crisp bold "TNT" label (custom typography, no emoji)
      ctx.fillStyle = '#1E1B4B';
      ctx.font = '800 13px "Fredoka", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
    } else if (type === 'lightning') {
      // Electric Cyan-Violet Chain Lightning Crate
      const pulse = 0.5 + 0.5 * Math.sin(time * 9 + gb.id);
      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(0.5, '#2563EB');
      grad.addColorStop(1, '#312E81');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 7);
      ctx.fill();

      ctx.strokeStyle = `rgba(165, 243, 252, ${0.75 + pulse * 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Vector lightning bolt icon inside crate
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(3, -14);
      ctx.lineTo(-9, 1);
      ctx.lineTo(-1, 1);
      ctx.lineTo(-4, 14);
      ctx.lineTo(9, -2);
      ctx.lineTo(1, -2);
      ctx.closePath();
      ctx.fill();
    }

    // Paint splatter tint if coated by a nearby Paint Barrel!
    if (gb.paintTint) {
      ctx.fillStyle = gb.paintTint;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.arc(-w * 0.12, -h * 0.1, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Crisp progressive fracture cracks & chipping at <75% and <40% HP
    if (dmgRatio > 0.25) {
      // Subtle darkening / wear tint
      ctx.fillStyle = `rgba(15, 23, 42, ${dmgRatio > 0.60 ? 0.26 : 0.13})`;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 6);
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-w * 0.32, -h * 0.28);
      ctx.lineTo(-w * 0.06, -h * 0.05);
      ctx.lineTo(w * 0.24, h * 0.22);
      ctx.moveTo(-w * 0.06, -h * 0.05);
      ctx.lineTo(w * 0.14, -h * 0.24);
      if (dmgRatio > 0.60) {
        ctx.moveTo(w * 0.30, -h * 0.30);
        ctx.lineTo(0, h * 0.04);
        ctx.lineTo(-w * 0.30, h * 0.28);
        ctx.moveTo(0, h * 0.04);
        ctx.lineTo(w * 0.06, h * 0.34);
      }
      ctx.stroke();

      // Subtle crisp micro damage bar on damaged blocks so multi-hit progress reads instantly
      const bw = Math.max(18, w - 14);
      const hpRatio = Math.max(0.05, hp / maxHp);
      ctx.fillStyle = 'rgba(10, 16, 32, 0.72)';
      ctx.fillRect(-bw / 2, h / 2 - 7, bw, 4);
      ctx.fillStyle = hpRatio > 0.4 ? '#FDE047' : '#F87171';
      ctx.fillRect(-bw / 2, h / 2 - 7, bw * hpRatio, 4);
    }

    // Crisp hit flash
    if (gb.hitFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${gb.hitFlash * 0.65})`;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 6);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawProjectile(ctx, p, cannon, time) {
    const pd = p.projData;
    const isMega = pd.ammo === 'mega';
    const isSplitter = pd.ammo === 'splitter' || pd.ammo === 'split_child';
    const mainColor = isMega ? '#FFD166' : isSplitter ? '#E56BFF' : cannon.orbColor;
    const coreColor = isMega ? '#FFFBEB' : isSplitter ? '#FFF0FF' : cannon.orbCore;

    // Glowing tapered trail
    if (pd.trail.length > 1) {
      ctx.save();
      for (let i = 1; i < pd.trail.length; i++) {
        const t = i / pd.trail.length;
        ctx.strokeStyle = mainColor;
        ctx.globalAlpha = t * 0.65;
        ctx.lineWidth = pd.radius * 1.35 * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pd.trail[i - 1].x, pd.trail[i - 1].y);
        ctx.lineTo(pd.trail[i].x, pd.trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Plasma orb body
    const { x, y } = p.position;
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = mainColor;
    ctx.shadowBlur = isMega ? 24 : 14;

    const grad = ctx.createRadialGradient(-pd.radius * 0.3, -pd.radius * 0.3, 2, 0, 0, pd.radius);
    grad.addColorStop(0, coreColor);
    grad.addColorStop(0.55, mainColor);
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, pd.radius, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight dot
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-pd.radius * 0.3, -pd.radius * 0.32, pd.radius * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Rotating prism ring on unsplit Splitter Prism orb
    if (pd.ammo === 'splitter' && !pd.hasSplit) {
      ctx.rotate(time * 6);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pd.radius + 5, 0, Math.PI * 1.3);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawLightningArc(ctx, arc) {
    const alpha = Math.max(0, arc.life / arc.maxLife);
    const segments = 7;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      let px = arc.x1 + (arc.x2 - arc.x1) * t;
      let py = arc.y1 + (arc.y2 - arc.y1) * t;
      if (i > 0 && i < segments) {
        const jitter = Math.sin(arc.seed + i * 17.3) * 16;
        const perpX = -(arc.y2 - arc.y1);
        const perpY = arc.x2 - arc.x1;
        const len = Math.hypot(perpX, perpY) || 1;
        px += (perpX / len) * jitter;
        py += (perpY / len) * jitter;
      }
      pts.push({ x: px, y: py });
    }

    // Outer cyan glow
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 8;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Crisp white electric core
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.restore();
  }
}
