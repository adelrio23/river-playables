// ---------------------------------------------------------------------------
// Brick Nova: Cannon Smash — 2D Rigid-Body Physics Engine (Matter.js)
// Works identically in browser (window.Matter) and Node.js (pass Matter in).
// ---------------------------------------------------------------------------

import { ARENA, BLOCK_TYPES, CAMPAIGN_LEVELS, PAINT_COLORS, generateEndlessWave } from './levels.js';

export const FIXED_DT = 1000 / 60;
const GRAVITY_Y = 1.05;
const AIR_FRICTION = 0.003;
const MIN_LAUNCH_SPEED = 9.5;
const MAX_LAUNCH_SPEED = 20.5;

export class BrickNovaEngine {
  constructor(MatterLib, callbacks = {}) {
    this.Matter = MatterLib || (typeof window !== 'undefined' ? window.Matter : null);
    if (!this.Matter) throw new Error('Matter.js library not loaded');

    this.cb = {
      onSound: callbacks.onSound || (() => {}),
      onHaptic: callbacks.onHaptic || (() => {}),
      onStateChange: callbacks.onStateChange || (() => {}),
      onScoreChange: callbacks.onScoreChange || (() => {}),
      onStageClear: callbacks.onStageClear || (() => {}),
      onGameOver: callbacks.onGameOver || (() => {}),
    };

    this.mode = 'campaign'; // 'campaign' | 'endless'
    this.stageIndex = 0; // 0-based for campaign, 0-based wave for endless
    this.levelData = null;

    this.state = 'title'; // 'title' | 'aiming' | 'firing' | 'settling' | 'paused' | 'stageclear' | 'gameover'
    this.stateBeforePause = 'aiming';

    this.score = 0;
    this.stageScore = 0;
    this.shotsLeft = 4;
    this.shotsTotal = 4;
    this.combo = 0;
    this.comboTimer = 0;
    this.cannonPower = 1.0;

    // Active special ammo for the next shot: 'standard' | 'splitter' | 'mega'
    this.activeAmmo = 'standard';
    this.freeAmmoQueue = [];

    // Aiming state
    this.isAiming = false;
    this.aimAngle = -0.38; // radians (pointing up-right)
    this.aimPower = 0.72;  // 0..1
    this.aimCancelled = false;
    this.recoil = 0;

    // Physics world
    this.engine = null;
    this.world = null;
    this.blocks = [];
    this.projectiles = [];
    this.totalTargets = 0;
    this.targetsDestroyed = 0;
    this.demolitionPct = 0;
    this.towerAwake = false;

    // Visual FX state (consumed by renderer.js)
    this.particles = [];
    this.shockwaves = [];
    this.lightningArcs = [];
    this.floatingTexts = [];
    this.paintSplatters = [];
    this.shake = 0;
    this.hitStop = 0;
    this.endSequenceTimer = 0;
    this.pendingEndState = null; // 'stageclear' | 'gameover'
    this.settleTimer = 0;
    this.time = 0;
    this.fastForward = false;

    this._initWorld();
  }

  _initWorld() {
    const { Engine, World, Bodies, Events } = this.Matter;
    if (this.engine) {
      World.clear(this.engine.world, false);
      Engine.clear(this.engine);
    }

    this.engine = Engine.create({
      enableSleeping: true,
      positionIterations: 10,
      velocityIterations: 8,
    });
    this.engine.gravity.x = 0;
    this.engine.gravity.y = GRAVITY_Y;
    this.world = this.engine.world;

    const ground = Bodies.rectangle(
      ARENA.width / 2 + 40,
      ARENA.groundY + 40,
      ARENA.width + 360,
      80,
      {
        isStatic: true,
        friction: 0.92,
        restitution: 0.15,
        label: 'ground',
      }
    );
    const rightCatch = Bodies.rectangle(ARENA.width + 90, ARENA.height / 2, 60, ARENA.height * 2, {
      isStatic: true,
      isSensor: true,
      label: 'oob',
    });
    World.add(this.world, [ground, rightCatch]);

    Events.on(this.engine, 'collisionStart', (ev) => this._onCollision(ev));
  }

  loadStage(stageIndex, mode = this.mode, options = {}) {
    const { Bodies, World, Sleeping } = this.Matter;
    this.mode = mode;
    this.stageIndex = Math.max(0, stageIndex);
    this.levelData =
      mode === 'endless'
        ? generateEndlessWave(this.stageIndex + 1)
        : CAMPAIGN_LEVELS[this.stageIndex % CAMPAIGN_LEVELS.length];

    this._initWorld();

    this.blocks = [];
    this.projectiles = [];
    this.particles = [];
    this.shockwaves = [];
    this.lightningArcs = [];
    this.floatingTexts = [];
    this.paintSplatters = [];

    this.stageScore = 0;
    if (options.resetScore) this.score = 0;
    this.shotsTotal = this.levelData.shots;
    this.shotsLeft = this.levelData.shots;
    this.freeAmmoQueue = [...(this.levelData.freeAmmo || [])];
    this.activeAmmo = this.freeAmmoQueue.length > 0 ? this.freeAmmoQueue.shift() : 'standard';

    this.combo = 0;
    this.comboTimer = 0;
    this.isAiming = false;
    this.aimCancelled = false;
    this.aimAngle = -0.36;
    this.aimPower = 0.72;
    this.recoil = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.endSequenceTimer = 0;
    this.pendingEndState = null;
    this.settleTimer = 0;
    this.fastForward = false;
    this.towerAwake = false;

    let targets = 0;
    let idCounter = 1;

    for (const spec of this.levelData.blocks) {
      const def = BLOCK_TYPES[spec.type] || BLOCK_TYPES.crystal;
      const body = Bodies.rectangle(spec.x, spec.y, spec.w, spec.h, {
        density: def.density,
        friction: def.friction,
        frictionStatic: 0.95,
        restitution: def.restitution,
        sleepThreshold: 35,
        label: 'block',
      });
      body.gameBlock = {
        id: idCounter++,
        type: spec.type,
        w: spec.w,
        h: spec.h,
        hp: def.hp,
        maxHp: def.hp,
        score: def.score,
        isTarget: def.isTarget,
        paintColor: spec.paintColor || PAINT_COLORS[idCounter % PAINT_COLORS.length],
        paintTint: null,
        hitFlash: 0,
        destroyed: false,
      };
      Sleeping.set(body, true);
      this.blocks.push(body);
      World.add(this.world, body);
      if (def.isTarget) targets++;
    }

    this.totalTargets = Math.max(1, targets);
    this.targetsDestroyed = 0;
    this.demolitionPct = 0;

    if (!options.stayOnTitle) {
      this.setState('aiming');
    }
  }

  setState(next) {
    if (this.state === next) return;
    this.state = next;
    this.cb.onStateChange(next);
  }

  pause() {
    if (this.state === 'aiming' || this.state === 'firing' || this.state === 'settling') {
      this.stateBeforePause = this.state;
      this.isAiming = false;
      this.aimCancelled = false;
      this.setState('paused');
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.setState(this.stateBeforePause || 'aiming');
    }
  }

  returnToTitle() {
    this.isAiming = false;
    this.aimCancelled = false;
    this.fastForward = false;
    this.pendingEndState = null;
    this.endSequenceTimer = 0;
    this.setState('title');
  }

  setCannonPower(mult) {
    this.cannonPower = mult || 1.0;
  }

  selectAmmo(ammoType) {
    if (this.state !== 'aiming') return false;
    this.activeAmmo = ammoType;
    return true;
  }

  triggerQuake() {
    if (this.state !== 'aiming' && this.state !== 'firing' && this.state !== 'settling') return false;
    const { Body, Sleeping } = this.Matter;
    this.wakeTower();
    this.shake = Math.max(this.shake, 16);
    this.shockwaves.push({
      x: 415,
      y: ARENA.groundY - 10,
      r: 20,
      maxR: 340,
      color: '#FFB82E',
      alpha: 0.9,
    });
    this.cb.onSound('quake');
    this.cb.onHaptic('heavy');

    for (const b of [...this.blocks]) {
      const gb = b.gameBlock;
      if (!gb || gb.destroyed) continue;
      Sleeping.set(b, false);
      const dir = (b.position.x > 415 ? 1 : -1) * 0.018 * b.mass;
      Body.applyForce(b, b.position, { x: dir, y: -0.042 * b.mass });
      this._damageBlock(b, gb.type === 'glass' ? 20 : 14, 'quake');
    }
    this._addFloatingText(415, 240, 'SEISMIC QUAKE!', '#FFD166');
    this._checkStageProgress();
    return true;
  }

  addExtraShots(count = 2) {
    this.shotsLeft += count;
    this.shotsTotal += count;
    this.pendingEndState = null;
    this.endSequenceTimer = 0;
    this.setState('aiming');
  }

  wakeTower() {
    if (this.towerAwake) return;
    const { Sleeping } = this.Matter;
    this.towerAwake = true;
    for (const b of this.blocks) {
      if (b.gameBlock && !b.gameBlock.destroyed) {
        Sleeping.set(b, false);
      }
    }
  }

  getLaunchVelocity(angle = this.aimAngle, power = this.aimPower) {
    const speed =
      (MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * Math.max(0, Math.min(1, power))) *
      this.cannonPower;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      speed,
    };
  }

  getMuzzlePosition(angle = this.aimAngle) {
    const len = 52;
    return {
      x: ARENA.cannonX + Math.cos(angle) * len,
      y: ARENA.cannonY + Math.sin(angle) * len,
    };
  }

  computeTrajectoryPoints(count = 28, stepSkip = 2) {
    const { vx: initVx, vy: initVy } = this.getLaunchVelocity();
    const muzzle = this.getMuzzlePosition();
    let x = muzzle.x;
    let y = muzzle.y;
    let vx = initVx;
    let vy = initVy;
    const gPerStep = GRAVITY_Y * 0.001 * (FIXED_DT * FIXED_DT);
    const drag = 1 - AIR_FRICTION;

    const pts = [];
    for (let i = 0; i < count * stepSkip; i++) {
      vy += gPerStep;
      vx *= drag;
      vy *= drag;
      x += vx;
      y += vy;
      if (y > ARENA.groundY - 4 || x > ARENA.width + 40) break;
      if (i % stepSkip === 0) {
        pts.push({ x, y });
      }
    }
    return pts;
  }

  updateAimFromPoint(ax, ay) {
    if (this.state !== 'aiming') return;
    const dx = ax - ARENA.cannonX;
    const dy = ay - ARENA.cannonY;
    const dist = Math.hypot(dx, dy);

    if (dist < 28) {
      this.aimCancelled = true;
      return;
    }
    this.aimCancelled = false;

    let aimDx = dx;
    let aimDy = dy;
    if (dx < -14) {
      aimDx = -dx;
      aimDy = -dy;
    }

    let angle = Math.atan2(aimDy, Math.max(24, aimDx));
    angle = Math.max(-1.33, Math.min(0.16, angle));

    const power = dx < -14
      ? Math.max(0.28, Math.min(1.0, (dist - 24) / 140))
      : Math.max(0.34, Math.min(1.0, (dist - 30) / 260));

    this.aimAngle = angle;
    this.aimPower = power;
    this.isAiming = true;
  }

  cancelAim() {
    this.isAiming = false;
    this.aimCancelled = false;
  }

  fireCurrentAim() {
    if (this.state !== 'aiming') return false;
    if (this.aimCancelled || this.shotsLeft <= 0) {
      this.isAiming = false;
      this.aimCancelled = false;
      return false;
    }
    return this.fire(this.aimAngle, this.aimPower, this.activeAmmo);
  }

  fire(angle, power, ammoType = this.activeAmmo) {
    if (this.state !== 'aiming' || this.shotsLeft <= 0) return false;
    const { Bodies, Body, World } = this.Matter;

    this.aimAngle = angle;
    this.aimPower = power;
    this.isAiming = false;
    this.aimCancelled = false;
    this.shotsLeft--;
    this.recoil = 1.0;
    this.combo = 0;
    this.fastForward = false;

    const muzzle = this.getMuzzlePosition(angle);
    const { vx, vy } = this.getLaunchVelocity(angle, power);

    const isMega = ammoType === 'mega';
    const isSplitter = ammoType === 'splitter';
    const radius = isMega ? 25 : isSplitter ? 17 : 16;
    const density = isMega ? 0.024 : 0.0095;

    const ball = Bodies.circle(muzzle.x, muzzle.y, radius, {
      density,
      friction: 0.25,
      frictionAir: AIR_FRICTION,
      restitution: isMega ? 0.22 : 0.38,
      label: 'projectile',
    });
    ball.projData = {
      ammo: ammoType,
      radius,
      hasSplit: false,
      age: 0,
      slowTime: 0,
      trail: [],
      impacts: 0,
    };

    Body.setVelocity(ball, { x: vx, y: vy });
    World.add(this.world, ball);
    this.projectiles.push(ball);

    for (let i = 0; i < (isMega ? 20 : 12); i++) {
      const a = angle + (Math.random() - 0.5) * 0.7;
      const spd = 2.5 + Math.random() * 6;
      this.particles.push({
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * (isMega ? 6 : 4),
        color: isMega ? '#FFD166' : isSplitter ? '#E56BFF' : '#57F2FF',
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        shape: 'circle',
      });
    }

    this.shockwaves.push({
      x: muzzle.x,
      y: muzzle.y,
      r: 8,
      maxR: isMega ? 72 : 44,
      color: isMega ? '#FFD166' : '#57F2FF',
      alpha: 0.85,
    });

    this.shake = Math.max(this.shake, isMega ? 10 : 5.5);
    this.cb.onSound(isMega ? 'megaFire' : 'fire');
    this.cb.onHaptic(isMega ? 'heavy' : 'medium');

    this.activeAmmo = this.freeAmmoQueue.length > 0 ? this.freeAmmoQueue.shift() : 'standard';

    this.setState('firing');
    return true;
  }

  triggerMidAirAction() {
    if (this.state !== 'firing') return false;
    const target = this.projectiles.find((p) => p.projData && p.projData.ammo === 'splitter' && !p.projData.hasSplit);
    if (!target) return false;
    return this._splitProjectile(target);
  }

  _splitProjectile(ball) {
    const { Bodies, Body, World } = this.Matter;
    const pd = ball.projData;
    if (!pd || pd.hasSplit) return false;
    pd.hasSplit = true;

    const { x, y } = ball.position;
    const vx = ball.velocity.x;
    const vy = ball.velocity.y;
    const speed = Math.max(10, Math.hypot(vx, vy));
    const baseAngle = Math.atan2(vy, vx);

    for (const offset of [-0.21, 0.21]) {
      const a = baseAngle + offset;
      const orb = Bodies.circle(x, y, 13, {
        density: 0.0085,
        friction: 0.22,
        frictionAir: AIR_FRICTION,
        restitution: 0.44,
        label: 'projectile',
      });
      orb.projData = {
        ammo: 'split_child',
        radius: 13,
        hasSplit: true,
        age: 0,
        slowTime: 0,
        trail: [],
        impacts: 0,
      };
      Body.setVelocity(orb, { x: Math.cos(a) * speed * 1.04, y: Math.sin(a) * speed * 1.04 });
      World.add(this.world, orb);
      this.projectiles.push(orb);
    }

    this.shockwaves.push({
      x,
      y,
      r: 10,
      maxR: 92,
      color: '#E56BFF',
      alpha: 0.95,
    });
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * (3 + Math.random() * 4),
        vy: Math.sin(a) * (3 + Math.random() * 4),
        size: 3.5 + Math.random() * 3,
        color: i % 2 === 0 ? '#E56BFF' : '#57F2FF',
        life: 0.45,
        maxLife: 0.45,
        shape: 'diamond',
      });
    }
    this._addFloatingText(x, y - 22, 'PRISM SPLIT x3!', '#F39CFF');
    this.cb.onSound('split');
    this.cb.onHaptic('medium');
    return true;
  }

  _onCollision(event) {
    const { Sleeping } = this.Matter;
    for (const pair of event.pairs) {
      const { bodyA, bodyB } = pair;
      if (bodyA.label === 'oob' || bodyB.label === 'oob') continue;

      const isProjA = bodyA.label === 'projectile';
      const isProjB = bodyB.label === 'projectile';
      const isBlockA = bodyA.label === 'block';
      const isBlockB = bodyB.label === 'block';

      if ((isProjA && isBlockB) || (isProjB && isBlockA)) {
        const proj = isProjA ? bodyA : bodyB;
        const block = isBlockA ? bodyA : bodyB;
        this.wakeTower();
        Sleeping.set(block, false);

        const pd = proj.projData;
        const relVx = proj.velocity.x - block.velocity.x;
        const relVy = proj.velocity.y - block.velocity.y;
        const impactSpeed = Math.hypot(relVx, relVy);

        if (pd) {
          pd.impacts++;
          if (pd.ammo === 'splitter' && !pd.hasSplit && pd.impacts === 1) {
            this._splitProjectile(proj);
          }

          const isMega = pd.ammo === 'mega';
          const isSplitChild = pd.ammo === 'split_child';
          const mult = isMega ? 3.2 : isSplitChild ? 1.7 : 2.35;
          const dmg = impactSpeed * mult;
          this._damageBlock(block, dmg, isMega ? 'mega' : 'hit');

          if (isMega && pd.impacts === 1) {
            this._radialBlast(proj.position.x, proj.position.y, 108, 42, 0.052, '#FFD166', 'MEGA BLAST!');
          }
        }
      } else if (isBlockA && isBlockB) {
        if (!this.towerAwake) continue;
        const relSpeed = Math.hypot(
          bodyA.velocity.x - bodyB.velocity.x,
          bodyA.velocity.y - bodyB.velocity.y
        );
        if (relSpeed > 3.5) {
          const dmg = (relSpeed - 3.0) * 2.4;
          this._damageBlock(bodyA, dmg, 'crush');
          this._damageBlock(bodyB, dmg, 'crush');
        }
      } else if ((isBlockA && bodyB.label === 'ground') || (isBlockB && bodyA.label === 'ground')) {
        if (!this.towerAwake) continue;
        const block = isBlockA ? bodyA : bodyB;
        const spd = Math.hypot(block.velocity.x, block.velocity.y);
        if (spd > 4.8) {
          this._damageBlock(block, (spd - 4.2) * 3.0, 'fall');
        }
      }
    }
  }

  _damageBlock(body, amount, source = 'hit') {
    const gb = body.gameBlock;
    if (!gb || gb.destroyed || amount <= 1) return;

    gb.hp -= amount;
    gb.hitFlash = 1.0;

    if (gb.hp <= 0) {
      this._destroyBlock(body, source);
    } else if (source === 'hit' || source === 'mega') {
      this.cb.onSound(gb.type === 'stone' ? 'stoneHit' : 'glassClink');
    }
  }

  _destroyBlock(body, source = 'hit') {
    const { World } = this.Matter;
    const gb = body.gameBlock;
    if (!gb || gb.destroyed) return;
    gb.destroyed = true;

    const { x, y } = body.position;
    World.remove(this.world, body);

    this.combo++;
    this.comboTimer = 1.6;
    const mult = Math.min(4, 1 + Math.floor((this.combo - 1) / 3));
    const pts = gb.score * mult;
    this.stageScore += pts;
    this.score += pts;
    this.cb.onScoreChange(this.score, this.stageScore);

    if (gb.isTarget) {
      this.targetsDestroyed++;
    }

    this._spawnShatterFX(x, y, gb);

    const label = mult > 1 ? `+${pts} x${mult}` : `+${pts}`;
    this._addFloatingText(x, y - 10, label, gb.type === 'tnt' ? '#FFD166' : '#FFFFFF');

    if (gb.type === 'tnt') {
      this._radialBlast(x, y, 125, 52, 0.075, '#FF6B35', 'TNT BLAST!');
      this.cb.onSound('tnt');
      this.cb.onHaptic('heavy');
    } else if (gb.type === 'lightning') {
      this._triggerChainLightning(x, y, body, source === 'lightning' ? 1 : 0);
      this.cb.onSound('lightning');
      this.cb.onHaptic('medium');
    } else if (gb.type === 'paint') {
      this._triggerPaintSplash(x, y, gb.paintColor);
      this.cb.onSound('paint');
      this.cb.onHaptic('light');
    } else if (gb.type === 'glass') {
      this.cb.onSound('glassShatter', this.combo);
      this.cb.onHaptic('light');
    } else {
      this.cb.onSound('crystalShatter', this.combo);
      this.cb.onHaptic('light');
    }

    this._checkStageProgress();
  }

  _radialBlast(cx, cy, radius, maxDamage, maxForce, color, banner) {
    const { Body, Sleeping } = this.Matter;
    this.wakeTower();
    this.shake = Math.max(this.shake, 14);
    this.hitStop = Math.max(this.hitStop, 0.035);

    this.shockwaves.push({
      x: cx,
      y: cy,
      r: 14,
      maxR: radius,
      color,
      alpha: 1.0,
    });

    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 9;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.5,
        size: 4 + Math.random() * 6,
        color: i % 3 === 0 ? '#FFF3B0' : color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        shape: 'circle',
      });
    }

    if (banner) {
      this._addFloatingText(cx, cy - 32, banner, '#FFD166');
    }

    for (const b of [...this.blocks]) {
      const gb = b.gameBlock;
      if (!gb || gb.destroyed) continue;
      const dx = b.position.x - cx;
      const dy = b.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < radius && dist > 0.01) {
        Sleeping.set(b, false);
        const falloff = 1 - dist / radius;
        const fx = (dx / dist) * maxForce * falloff * b.mass;
        const fy = ((dy / dist) - 0.35) * maxForce * falloff * b.mass;
        Body.applyForce(b, b.position, { x: fx, y: fy });
        this._damageBlock(b, maxDamage * (0.20 + 0.80 * falloff), 'blast');
      }
    }
  }

  _triggerChainLightning(cx, cy, sourceBody, depth = 0) {
    if (depth >= 2) return;
    const { Body, Sleeping } = this.Matter;
    const candidates = this.blocks
      .filter((b) => b !== sourceBody && b.gameBlock && !b.gameBlock.destroyed)
      .map((b) => ({ b, d: Math.hypot(b.position.x - cx, b.position.y - cy) }))
      .filter((item) => item.d < 165)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);

    if (candidates.length > 0) {
      this._addFloatingText(cx, cy - 34, `CHAIN ZAP x${candidates.length}!`, '#57F2FF');
    }

    for (const { b } of candidates) {
      Sleeping.set(b, false);
      this.lightningArcs.push({
        x1: cx,
        y1: cy,
        x2: b.position.x,
        y2: b.position.y,
        life: 0.38,
        maxLife: 0.38,
        seed: Math.random() * 1000,
      });
      Body.applyForce(b, b.position, { x: (Math.random() - 0.5) * 0.02 * b.mass, y: -0.025 * b.mass });
      this._damageBlock(b, 28, 'lightning');
    }
  }

  _triggerPaintSplash(cx, cy, color) {
    const { Body, Sleeping } = this.Matter;
    this.shockwaves.push({
      x: cx,
      y: cy,
      r: 10,
      maxR: 135,
      color,
      alpha: 0.9,
    });
    this.paintSplatters.push({
      x: cx,
      y: Math.min(ARENA.groundY, cy + 28),
      r: 22 + Math.random() * 16,
      color,
      alpha: 0.85,
    });
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2,
        size: 4 + Math.random() * 6,
        color,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        shape: 'droplet',
      });
    }
    for (const b of [...this.blocks]) {
      const gb = b.gameBlock;
      if (!gb || gb.destroyed) continue;
      const dx = b.position.x - cx;
      const dy = b.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 105) {
        Sleeping.set(b, false);
        gb.paintTint = color;
        const falloff = 1 - dist / 105;
        Body.applyForce(b, b.position, {
          x: (dx / Math.max(1, dist)) * 0.022 * falloff * b.mass,
          y: -0.015 * falloff * b.mass,
        });
        this._damageBlock(b, 14 * falloff, 'paint');
      }
    }
  }

  _spawnShatterFX(x, y, gb) {
    const def = BLOCK_TYPES[gb.type] || BLOCK_TYPES.crystal;
    const count = gb.type === 'glass' ? 14 : 12;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 6.5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * gb.w * 0.5,
        y: y + (Math.random() - 0.5) * gb.h * 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2.2,
        size: 4 + Math.random() * 5,
        color: gb.type === 'paint' ? gb.paintColor : i % 3 === 0 ? def.edge : def.color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.3,
        shape: gb.type === 'stone' ? 'square' : 'shard',
      });
    }
  }

  _addFloatingText(x, y, text, color = '#FFFFFF') {
    this.floatingTexts.push({
      x,
      y,
      vy: -1.1,
      text,
      color,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  _checkStageProgress() {
    this.demolitionPct = Math.min(100, Math.round((this.targetsDestroyed / this.totalTargets) * 100));
    if (
      !this.pendingEndState &&
      (this.targetsDestroyed >= this.totalTargets || this.demolitionPct >= 90)
    ) {
      this.pendingEndState = 'stageclear';
      this.endSequenceTimer = 0.72;
    }
  }

  getStarRating() {
    if (this.shotsLeft >= 2) return 3;
    if (this.shotsLeft >= 1) return 2;
    return 1;
  }

  getRemainingTargets() {
    return Math.max(0, this.totalTargets - this.targetsDestroyed);
  }

  step(dtMs = FIXED_DT) {
    const dtSec = dtMs / 1000;
    this.time += dtSec;

    if (this.state === 'paused' || this.state === 'title') {
      return;
    }

    this.recoil = Math.max(0, this.recoil - dtSec * 4.5);
    this.shake = Math.max(0, this.shake - dtSec * 32);
    if (this.comboTimer > 0) {
      this.comboTimer -= dtSec;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dtSec;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 0.24;
      p.x += p.vx;
      p.y += p.vy;
      if (p.rot !== undefined) p.rot += p.vrot || 0;
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.22 + 3.5;
      sw.alpha -= dtSec * 2.4;
      if (sw.alpha <= 0 || sw.r >= sw.maxR) this.shockwaves.splice(i, 1);
    }
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dtSec;
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dtSec;
      ft.y += ft.vy;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (const b of this.blocks) {
      if (b.gameBlock && b.gameBlock.hitFlash > 0) {
        b.gameBlock.hitFlash = Math.max(0, b.gameBlock.hitFlash - dtSec * 5);
      }
    }

    if (this.hitStop > 0) {
      this.hitStop -= dtSec;
      return;
    }

    const subSteps = this.fastForward ? 2 : 1;
    for (let s = 0; s < subSteps; s++) {
      this.Matter.Engine.update(this.engine, FIXED_DT);
      this._updateProjectiles(FIXED_DT / 1000);
      this._checkFallenBlocks();
    }

    if (this.pendingEndState) {
      this.endSequenceTimer -= dtSec;
      if (this.endSequenceTimer <= 0) {
        const finalState = this.pendingEndState;
        this.pendingEndState = null;
        if (finalState === 'stageclear') {
          const stars = this.getStarRating();
          const bonus = this.shotsLeft * 300;
          this.stageScore += bonus;
          this.score += bonus;
          this.setState('stageclear');
          this.cb.onStageClear({
            stageIndex: this.stageIndex,
            mode: this.mode,
            stars,
            score: this.score,
            stageScore: this.stageScore,
            shotsLeft: this.shotsLeft,
            demolitionPct: this.demolitionPct,
          });
        } else if (finalState === 'gameover') {
          this.setState('gameover');
          this.cb.onGameOver({
            stageIndex: this.stageIndex,
            mode: this.mode,
            score: this.score,
            stageScore: this.stageScore,
            remainingTargets: this.getRemainingTargets(),
            demolitionPct: this.demolitionPct,
          });
        }
      }
      return;
    }

    if (this.state === 'firing' && this.projectiles.length === 0) {
      this.setState('settling');
      this.settleTimer = 0.45;
    } else if (this.state === 'settling') {
      const moving = this.blocks.some(
        (b) =>
          b.gameBlock &&
          !b.gameBlock.destroyed &&
          !b.isSleeping &&
          Math.hypot(b.velocity.x, b.velocity.y) > 0.75
      );
      if (!moving) {
        this.settleTimer -= dtSec;
      } else {
        this.settleTimer = Math.max(this.settleTimer - dtSec * 0.35, 0.15);
      }
      if (this.settleTimer <= 0) {
        this.fastForward = false;
        this._checkStageProgress();
        if (!this.pendingEndState) {
          if (this.shotsLeft > 0) {
            this.setState('aiming');
          } else {
            this.pendingEndState = 'gameover';
            this.endSequenceTimer = 0.55;
          }
        }
      }
    }
  }

  _updateProjectiles(dtSec) {
    const { World } = this.Matter;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const pd = p.projData;
      pd.age += dtSec;

      pd.trail.push({ x: p.position.x, y: p.position.y });
      if (pd.trail.length > 18) pd.trail.shift();

      const spd = Math.hypot(p.velocity.x, p.velocity.y);
      if (spd < 0.65) {
        pd.slowTime += dtSec;
      } else {
        pd.slowTime = 0;
      }

      const oob =
        p.position.x > ARENA.width + 60 ||
        p.position.x < -80 ||
        p.position.y > ARENA.height + 60;

      if (oob || pd.slowTime > 0.65 || pd.age > 5.0) {
        if (!oob) {
          this.shockwaves.push({
            x: p.position.x,
            y: p.position.y,
            r: 4,
            maxR: 28,
            color: '#57F2FF',
            alpha: 0.7,
          });
        }
        World.remove(this.world, p);
        this.projectiles.splice(i, 1);
      }
    }
  }

  _checkFallenBlocks() {
    for (const b of [...this.blocks]) {
      const gb = b.gameBlock;
      if (!gb || gb.destroyed) continue;
      if (b.position.x > ARENA.width + 45 || b.position.y > ARENA.height + 40) {
        this._destroyBlock(b, 'oob');
      }
    }
  }
}
