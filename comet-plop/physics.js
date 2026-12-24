// ---------------------------------------------------------------------------
// Comet Plop — Pure 2D Celestial Rigid-Body Physics & Economy Engine
// Deterministic-friendly (no DOM/Canvas dependency) so Node tests can verify
// physics stability, merge chains, Gravity Pulse waves, and economy pacing.
// ---------------------------------------------------------------------------

export const WELL = {
  width: 396,
  height: 510,
  wallPad: 14,
  floorY: 496,
  dangerY: 98,
  dropY: 48,
};

export const TIERS = [
  { id: 0,  name: 'Stardust',  r: 17,  score: 2,    color: '#7CEEFF', dark: '#27689E', rim: '#DDFBFF', ring: false, glow: '#5EE8FF' },
  { id: 1,  name: 'Luna',      r: 22,  score: 6,    color: '#E6E2FF', dark: '#6B659C', rim: '#FFFFFF', ring: false, glow: '#C9C2FF' },
  { id: 2,  name: 'Ares',      r: 28,  score: 14,   color: '#FF6B5B', dark: '#8E1F2A', rim: '#FFC0A8', ring: false, glow: '#FF7866' },
  { id: 3,  name: 'Aqua',      r: 35,  score: 28,   color: '#2CC5FF', dark: '#0B4696', rim: '#A8F2FF', ring: false, glow: '#38D6FF' },
  { id: 4,  name: 'Gaia',      r: 43,  score: 52,   color: '#34E08C', dark: '#0E6B5A', rim: '#B8FFD9', ring: false, glow: '#45F09D' },
  { id: 5,  name: 'Aurelia',   r: 52,  score: 90,   color: '#FFC857', dark: '#9B5313', rim: '#FFF0B8', ring: true,  glow: '#FFD26E' },
  { id: 6,  name: 'Zephyr',    r: 61,  score: 150,  color: '#9C8CFF', dark: '#3D2B96', rim: '#E1DBFF', ring: true,  glow: '#B3A6FF' },
  { id: 7,  name: 'Jovian',    r: 71,  score: 240,  color: '#FF8A4C', dark: '#8C2A4D', rim: '#FFD6A5', ring: false, glow: '#FF9E68' },
  { id: 8,  name: 'Helios',    r: 82,  score: 380,  color: '#FFE047', dark: '#C45B08', rim: '#FFFBE0', ring: false, glow: '#FFE76B' },
  { id: 9,  name: 'Rigel',     r: 94,  score: 600,  color: '#52B8FF', dark: '#1B38B8', rim: '#E5F7FF', ring: false, glow: '#6BCEFF' },
  { id: 10, name: 'Supernova', r: 106, score: 1000, color: '#FF66E0', dark: '#4B128A', rim: '#FFF0FF', ring: true,  glow: '#FF88EC' },
];

// §14 F2P Coin Economy Balance Standard (TIGHTENED Dec 19, 2026 1 PM CT): scarce, earned coins.
export const ECONOMY = {
  starterCoins: 15,
  starterPulses: 0,
  starterSwaps: 1,
  starterZaps: 0,
  pulseCoinCost: 90,
  swapCoinCost: 75,
  zapCoinCost: 100,
  reviveCoinCost: 130,
  rewardedCoinBonus: 35,
  milestoneStep: 3000,
  milestoneReward: 1,
  newTierReward: 1,
  superComboReward: 1,
  twinSupernovaReward: 2,
  runCompleteCoins: 3,
  runCoinCap: 18,
};

const GRAVITY = 1280;
const SUBSTEPS = 6;
const SOLVER_ITERS = 6;
const MAX_SPEED = 940;
const RESTITUTION = 0.24;
const LINEAR_DAMP = 0.996;
const ANGULAR_DAMP = 0.985;
const DANGER_GRACE_SEC = 2.6;
const DROP_COOLDOWN_SEC = 0.34;
const COMBO_WINDOW_SEC = 1.35;

export function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CometPhysicsEngine {
  constructor(seed = Date.now() & 0xffffffff) {
    this.rng = createRng(seed);
    this.reset();
  }

  reset() {
    this.bodies = [];
    this.nextId = 1;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.bestTierThisRun = 0;
    this.dropsCount = 0;
    this.mergesCount = 0;
    this.coinsEarnedThisRun = 0;
    this.nextMilestone = ECONOMY.milestoneStep;
    this.discoveredTiers = new Set([0, 1, 2, 3, 4]);

    this.aimX = WELL.width * 0.5;
    this.dropCooldown = 0;
    this.currentTier = this.pickDropTier();
    this.nextTier = this.pickDropTier();

    // Signature Gravity Pulse state
    this.pulseCharge = 35; // Start partially charged so players feel it early
    this.pulseActiveTimer = 0;
    this.pulseOriginX = WELL.width * 0.5;
    this.pulseOriginY = WELL.height * 0.62;
    this.pulseTethers = [];

    // Overflow / Danger line state
    this.dangerTimer = 0;
    this.dangerRatio = 0;
    this.isOverflowed = false;
    this.revivesUsed = 0;

    // Events emitted per step for renderer/audio/haptics
    this.events = [];
  }

  pickDropTier() {
    // Weighted toward tiers 0..4, scaling slightly once player reaches higher tiers
    const maxDrop = this.bestTierThisRun >= 6 ? 4 : this.bestTierThisRun >= 4 ? 3 : 2;
    const weights = [0.34, 0.28, 0.21, 0.12, 0.05].slice(0, maxDrop + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.rng() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  clampAimX(x, tier = this.currentTier) {
    const r = TIERS[tier].r;
    const minX = WELL.wallPad + r;
    const maxX = WELL.width - WELL.wallPad - r;
    return Math.max(minX, Math.min(maxX, x));
  }

  setAimX(x) {
    this.aimX = this.clampAimX(x, this.currentTier);
  }

  canDrop() {
    return !this.isOverflowed && this.dropCooldown <= 0;
  }

  drop(x = this.aimX) {
    if (!this.canDrop()) return null;
    const tier = this.currentTier;
    const spec = TIERS[tier];
    const spawnX = this.clampAimX(x, tier);
    this.aimX = spawnX;

    const body = {
      id: this.nextId++,
      tier,
      r: spec.r,
      mass: spec.r * spec.r * 0.01,
      x: spawnX,
      y: WELL.dropY,
      vx: (this.rng() - 0.5) * 6,
      vy: 42,
      angle: (this.rng() - 0.5) * 0.5,
      omega: (this.rng() - 0.5) * 0.6,
      age: 0,
      squash: 0.12,
      squashVel: 0,
      squashAngle: Math.PI * 0.5,
      merging: false,
      flash: 0.25,
    };

    this.bodies.push(body);
    this.dropsCount += 1;
    this.dropCooldown = DROP_COOLDOWN_SEC;
    this.currentTier = this.nextTier;
    this.nextTier = this.pickDropTier();
    this.aimX = this.clampAimX(this.aimX, this.currentTier);

    this.events.push({ type: 'drop', x: body.x, y: body.y, tier });
    return body;
  }

  swapCurrentPlanet() {
    // Picks a helpful tier (prefers matching a high/exposed planet on board if <= 4)
    const exposed = this.bodies
      .filter((b) => b.tier <= 4)
      .sort((a, b) => a.y - b.y);
    let chosen = (this.currentTier + 1) % 3;
    for (const b of exposed) {
      if (b.tier !== this.currentTier) {
        chosen = b.tier;
        break;
      }
    }
    this.currentTier = chosen;
    this.aimX = this.clampAimX(this.aimX, this.currentTier);
    this.events.push({ type: 'swap', tier: chosen });
    return chosen;
  }

  triggerGravityPulse(forceFree = false) {
    if (this.isOverflowed) return false;
    if (!forceFree && this.pulseCharge < 100) return false;
    if (!forceFree) this.pulseCharge = 0;

    // Compute center of mass of active planets for a deeply satisfying focal wave
    if (this.bodies.length > 0) {
      let sx = 0, sy = 0, sm = 0;
      for (const b of this.bodies) {
        sx += b.x * b.mass;
        sy += b.y * b.mass;
        sm += b.mass;
      }
      this.pulseOriginX = Math.max(80, Math.min(WELL.width - 80, sx / sm));
      this.pulseOriginY = Math.max(180, Math.min(WELL.floorY - 70, sy / sm));
    } else {
      this.pulseOriginX = WELL.width * 0.5;
      this.pulseOriginY = WELL.height * 0.65;
    }

    this.pulseActiveTimer = 0.68;
    this.pulseTethers = [];

    // Apply immediate gentle inward gravity nudge + pair attraction for near-touching same-tier bodies
    this._applyPulseForces(1.0);
    this.events.push({
      type: 'pulse',
      x: this.pulseOriginX,
      y: this.pulseOriginY,
      pairs: this.pulseTethers.length,
    });
    return true;
  }

  _applyPulseForces(strength) {
    const tethers = [];
    const n = this.bodies.length;

    // 1. Pull near-touching matching-tier planets together for double-chain supernova merges!
    for (let i = 0; i < n; i++) {
      const a = this.bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.bodies[j];
        if (a.tier !== b.tier) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const gap = dist - (a.r + b.r);
        if (gap < 155) {
          const proximity = 1 - Math.max(0, gap) / 155;
          const pull = (180 + 280 * proximity) * strength;
          const nx = dx / dist;
          const ny = dy / dist;
          a.vx += nx * pull;
          a.vy += ny * pull - 18 * strength;
          b.vx -= nx * pull;
          b.vy -= ny * pull - 18 * strength;
          a.flash = Math.max(a.flash, 0.55);
          b.flash = Math.max(b.flash, 0.55);
          tethers.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, tier: a.tier });
        }
      }
    }

    // 1b. Signature ORBITAL SWIRL: tangential vortex impulse around the pulse origin so
    // planets orbit-slide along the astrolabe rings into matching neighbours.
    for (const b of this.bodies) {
      const dx = b.x - this.pulseOriginX;
      const dy = b.y - this.pulseOriginY;
      const dist = Math.hypot(dx, dy) || 1;
      const falloff = Math.max(0.35, 1 - dist / 420);
      const swirl = 150 * strength * falloff;
      b.vx += (-dy / dist) * swirl;
      b.vy += (dx / dist) * swirl * 0.55;
      b.omega += 2.4 * strength * falloff;
    }

    // 2. Gentle inward radial ripple toward the well core to settle tight stacks
    for (const b of this.bodies) {
      const dx = this.pulseOriginX - b.x;
      const dy = this.pulseOriginY - b.y;
      const dist = Math.hypot(dx, dy) || 1;
      const pull = Math.min(95, dist * 0.42) * strength;
      b.vx += (dx / dist) * pull;
      b.vy += (dy / dist) * pull * 0.35 - 24 * strength;
      b.squash = Math.min(0.24, b.squash + 0.08 * strength);
    }

    this.pulseTethers = tethers;
  }

  starZap() {
    if (this.isOverflowed || this.bodies.length === 0) return null;
    // Target the highest threatening planet (preferring tier <= 5 near top; fallback highest body)
    const candidates = [...this.bodies].sort((a, b) => (a.y - a.r) - (b.y - b.r));
    const target = candidates.find((b) => b.tier <= 5) || candidates[0];
    if (!target) return null;
    this.bodies = this.bodies.filter((b) => b.id !== target.id);
    this.dangerTimer = Math.max(0, this.dangerTimer - 1.2);
    this.dangerRatio = Math.min(1, this.dangerTimer / DANGER_GRACE_SEC);
    this.events.push({ type: 'zap', x: target.x, y: target.y, tier: target.tier, r: target.r });
    return target;
  }

  reviveClearTop() {
    if (!this.isOverflowed) return 0;
    // Vaporize up to 3 highest planets near the top so player gets breathing room
    const sorted = [...this.bodies].sort((a, b) => (a.y - a.r) - (b.y - b.r));
    const toRemove = new Set(sorted.slice(0, Math.min(3, sorted.length)).map((b) => b.id));
    const removed = [];
    this.bodies = this.bodies.filter((b) => {
      if (toRemove.has(b.id)) {
        removed.push({ x: b.x, y: b.y, tier: b.tier });
        return false;
      }
      return true;
    });
    this.dangerTimer = 0;
    this.dangerRatio = 0;
    this.isOverflowed = false;
    this.revivesUsed += 1;
    this.events.push({ type: 'revive', removed });
    return removed.length;
  }

  consumeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  step(dt) {
    const clampedDt = Math.min(dt, 1 / 30);
    if (this.isOverflowed) return;

    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - clampedDt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= clampedDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }
    if (this.pulseActiveTimer > 0) {
      this.pulseActiveTimer = Math.max(0, this.pulseActiveTimer - clampedDt);
      if (this.pulseActiveTimer > 0.25) {
        this._applyPulseForces(clampedDt * 2.2);
      }
    }

    const subDt = clampedDt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this._substep(subDt);
    }

    // Update visual spring squash & flash
    for (const b of this.bodies) {
      b.age += clampedDt;
      const force = -160 * b.squash - 16 * b.squashVel;
      b.squashVel += force * clampedDt;
      b.squash += b.squashVel * clampedDt;
      if (Math.abs(b.squash) < 0.001 && Math.abs(b.squashVel) < 0.001) {
        b.squash = 0;
        b.squashVel = 0;
      }
      if (b.flash > 0) b.flash = Math.max(0, b.flash - clampedDt * 2.2);
    }

    // Overflow danger check (ignore freshly dropped bodies < 0.9s old)
    let breaching = false;
    for (const b of this.bodies) {
      if (b.age > 0.95 && (b.y - b.r) < WELL.dangerY) {
        breaching = true;
        break;
      }
    }

    if (breaching) {
      this.dangerTimer += clampedDt;
      this.dangerRatio = Math.min(1, this.dangerTimer / DANGER_GRACE_SEC);
      if (this.dangerTimer >= DANGER_GRACE_SEC) {
        this.isOverflowed = true;
        this.events.push({ type: 'overflow', score: this.score, bestTier: this.bestTierThisRun });
      }
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - clampedDt * 1.8);
      this.dangerRatio = Math.min(1, this.dangerTimer / DANGER_GRACE_SEC);
    }
  }

  _substep(dt) {
    const minWallX = WELL.wallPad;
    const maxWallX = WELL.width - WELL.wallPad;
    const floorY = WELL.floorY;

    // 1. Integrate forces & velocities
    for (const b of this.bodies) {
      b.vy += GRAVITY * dt;
      b.vx *= Math.pow(LINEAR_DAMP, dt * 60);
      b.vy *= Math.pow(LINEAR_DAMP, dt * 60);
      b.omega *= Math.pow(ANGULAR_DAMP, dt * 60);

      const speed = Math.hypot(b.vx, b.vy);
      if (speed > MAX_SPEED) {
        const scale = MAX_SPEED / speed;
        b.vx *= scale;
        b.vy *= scale;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.omega * dt;
    }

    // 2. Iterative circle-circle & wall constraints + merge detection
    const mergePairs = [];
    const marked = new Set();

    for (let iter = 0; iter < SOLVER_ITERS; iter++) {
      const n = this.bodies.length;
      for (let i = 0; i < n; i++) {
        const a = this.bodies[i];
        // Walls & floor
        if (a.x - a.r < minWallX) {
          a.x = minWallX + a.r;
          if (a.vx < 0) {
            if (iter === 0 && Math.abs(a.vx) > 90) this._triggerImpact(a, Math.abs(a.vx), 0);
            a.vx = -a.vx * RESTITUTION;
            a.omega -= a.vy * 0.0025;
          }
        } else if (a.x + a.r > maxWallX) {
          a.x = maxWallX - a.r;
          if (a.vx > 0) {
            if (iter === 0 && Math.abs(a.vx) > 90) this._triggerImpact(a, Math.abs(a.vx), 0);
            a.vx = -a.vx * RESTITUTION;
            a.omega += a.vy * 0.0025;
          }
        }
        if (a.y + a.r > floorY) {
          a.y = floorY - a.r;
          if (a.vy > 0) {
            if (iter === 0 && a.vy > 110) this._triggerImpact(a, a.vy, Math.PI * 0.5);
            a.vy = -a.vy * RESTITUTION;
            a.vx *= 0.94;
            a.omega = a.vx / a.r;
          }
        }

        // Circle-circle
        for (let j = i + 1; j < n; j++) {
          const b = this.bodies[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let distSq = dx * dx + dy * dy;
          const minDist = a.r + b.r;
          if (distSq >= minDist * minDist) continue;

          // Identical tiers merge!
          if (a.tier === b.tier && !marked.has(a.id) && !marked.has(b.id)) {
            marked.add(a.id);
            marked.add(b.id);
            mergePairs.push([a, b]);
            continue;
          }

          let dist = Math.sqrt(distSq);
          let nx, ny;
          if (dist < 0.0001) {
            nx = 0;
            ny = -1;
            dist = 0.0001;
          } else {
            nx = dx / dist;
            ny = dy / dist;
          }

          const overlap = minDist - dist;
          const invMassA = 1 / a.mass;
          const invMassB = 1 / b.mass;
          const invSum = invMassA + invMassB;

          // Position correction (slop 0.02 prevents micro-jitter)
          const corr = Math.max(0, overlap - 0.02) * 0.85 / invSum;
          a.x -= nx * corr * invMassA;
          a.y -= ny * corr * invMassA;
          b.x += nx * corr * invMassB;
          b.y += ny * corr * invMassB;

          // Relative velocity along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const jImp = -(1 + RESTITUTION) * velAlongNormal / invSum;
            const impX = jImp * nx;
            const impY = jImp * ny;
            a.vx -= impX * invMassA;
            a.vy -= impY * invMassA;
            b.vx += impX * invMassB;
            b.vy += impY * invMassB;

            // Tangential friction for realistic marble rolling
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const ft = -vt * 0.14 / invSum;
            a.vx -= ft * tx * invMassA;
            a.vy -= ft * ty * invMassA;
            b.vx += ft * tx * invMassB;
            b.vy += ft * ty * invMassB;
            a.omega -= (ft / a.mass) * 0.02;
            b.omega += (ft / b.mass) * 0.02;

            if (iter === 0 && Math.abs(velAlongNormal) > 95) {
              const ang = Math.atan2(ny, nx);
              this._triggerImpact(a, Math.abs(velAlongNormal), ang);
              this._triggerImpact(b, Math.abs(velAlongNormal), ang);
              this.events.push({
                type: 'collide',
                x: a.x + nx * a.r,
                y: a.y + ny * a.r,
                intensity: Math.min(1, Math.abs(velAlongNormal) / 480),
              });
            }
          }
        }
      }
    }

    // Final boundary clamp so circle-circle separation never nudges a planet past walls/floor
    for (const a of this.bodies) {
      if (a.x - a.r < minWallX) a.x = minWallX + a.r;
      else if (a.x + a.r > maxWallX) a.x = maxWallX - a.r;
      if (a.y + a.r > floorY) a.y = floorY - a.r;
    }

    // 3. Resolve merges cleanly outside the solver loop
    if (mergePairs.length > 0) {
      const removedIds = new Set();
      for (const [a, b] of mergePairs) {
        removedIds.add(a.id);
        removedIds.add(b.id);
      }
      this.bodies = this.bodies.filter((b) => !removedIds.has(b.id));

      for (const [a, b] of mergePairs) {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const vx = (a.vx + b.vx) * 0.35;
        const vy = Math.min(-65, (a.vy + b.vy) * 0.35 - 55);

        this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
        this.comboTimer = COMBO_WINDOW_SEC;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.mergesCount += 1;

        const comboMult = 1 + (this.combo - 1) * 0.35;

        if (a.tier >= TIERS.length - 1) {
          // Twin Supernova Cosmic Annihilation!
          const pts = Math.round(2500 * comboMult);
          this.score += pts;
          this.pulseCharge = Math.min(100, this.pulseCharge + 40);
          const bonusCoins = this._awardRunCoins(ECONOMY.twinSupernovaReward);
          this.events.push({ type: 'supernova', x: mx, y: my, points: pts, combo: this.combo, coins: bonusCoins });
          this._checkMilestones();
          continue;
        }

        const nextTier = a.tier + 1;
        const spec = TIERS[nextTier];
        const clampedX = Math.max(WELL.wallPad + spec.r + 1, Math.min(WELL.width - WELL.wallPad - spec.r - 1, mx));
        const clampedY = Math.min(WELL.floorY - spec.r - 1, my);

        const merged = {
          id: this.nextId++,
          tier: nextTier,
          r: spec.r,
          mass: spec.r * spec.r * 0.01,
          x: clampedX,
          y: clampedY,
          vx,
          vy,
          angle: (a.angle + b.angle) * 0.5,
          omega: (a.omega + b.omega) * 0.4,
          age: 0.45,
          squash: -0.26,
          squashVel: 1.6,
          squashAngle: Math.PI * 0.5,
          merging: false,
          flash: 1.0,
        };
        this.bodies.push(merged);

        // Gentle radial shockwave impulse to neighbors for tactile juice
        for (const other of this.bodies) {
          if (other.id === merged.id) continue;
          const odx = other.x - merged.x;
          const ody = other.y - merged.y;
          const odist = Math.hypot(odx, ody) || 1;
          const reach = spec.r + other.r + 58;
          if (odist < reach) {
            const push = (1 - odist / reach) * 110;
            other.vx += (odx / odist) * push;
            other.vy += (ody / odist) * push - 20;
          }
        }

        const pts = Math.round(spec.score * comboMult);
        this.score += pts;
        this.bestTierThisRun = Math.max(this.bestTierThisRun, nextTier);

        // Charge Gravity Pulse meter
        const chargeGain = 14 + Math.min(18, nextTier * 2.5) + (this.combo - 1) * 5;
        this.pulseCharge = Math.min(100, this.pulseCharge + chargeGain);

        let bonusCoins = 0;
        if (!this.discoveredTiers.has(nextTier)) {
          this.discoveredTiers.add(nextTier);
          bonusCoins += ECONOMY.newTierReward;
        }
        // Super-combo coin bonus only on a big x12 chain (tightened §14: keeps ~8-10c per normal run).
        if (this.combo === 12) {
          bonusCoins += ECONOMY.superComboReward;
        }
        if (bonusCoins > 0) bonusCoins = this._awardRunCoins(bonusCoins);

        this.events.push({
          type: 'merge',
          x: clampedX,
          y: clampedY,
          tier: nextTier,
          points: pts,
          combo: this.combo,
          coins: bonusCoins,
        });
        this._checkMilestones();
      }
    }
  }

  // Credits run coins while enforcing the hard per-run cap (before any 2x ad).
  // Returns the amount actually credited so the wallet never exceeds the cap.
  _awardRunCoins(amount) {
    const room = Math.max(0, ECONOMY.runCoinCap - this.coinsEarnedThisRun);
    const credited = Math.max(0, Math.min(amount, room));
    this.coinsEarnedThisRun += credited;
    return credited;
  }

  _checkMilestones() {
    while (this.score >= this.nextMilestone) {
      this.nextMilestone += ECONOMY.milestoneStep;
      const credited = this._awardRunCoins(ECONOMY.milestoneReward);
      this.events.push({ type: 'milestone', coins: credited, score: this.score });
    }
  }

  _triggerImpact(body, speed, angle) {
    const mag = Math.min(0.22, speed / 1800);
    if (mag > Math.abs(body.squash)) {
      body.squash = mag;
      body.squashAngle = angle;
    }
  }
}
