// ---------------------------------------------------------------------------
// Pulse Tower — Pure 3D Isometric Architectural Drop Engine
//  * Zero DOM dependency; directly testable in Node (test/sim.mjs)
//  * Signature mechanics:
//      1. Combo Pulse-Expand (5 Perfects -> radial shockwave + slab width expand)
//      2. Neon Prism Overdrive (2x score + iridescent glow while streak >= 5)
//      3. 3 Tactile Power-Ups: Gravity-Anchor, Slow-Mo Pulse, Width Restore
//      4. 3 Calm Sunlit Architectural Altitude Biomes (Sunlit Marble Terrace / Golden Cloud Atrium / Iridescent Twilight Orbit)
//      5. Readable 0.62s Crash/Tumble sequence before Revive/Game Over
// ---------------------------------------------------------------------------

export const BASE_SIZE = 2.4;
export const SLAB_HEIGHT = 0.42;
export const SWING_MARGIN = 1.65;
export const PULSE_EXPAND_STREAK = 5;
export const PULSE_EXPAND_AMOUNT = 0.24;
export const CRASH_DURATION = 0.62;
export const CRASH_HITSTOP = 0.11;
export const REVIVE_SAFE_MIN_SIZE = 1.7;
export const REVIVE_COIN_COST = 130;
export const SHOP_AD_COINS = 35; // §14 tightened shop rewarded-ad payout (Build 4)
export const POWERUP_COSTS = { anchor: 80, slowmo: 95 }; // §14 tightened (Build 4)
export const ECHO_SHARDS_READY = 3;
export const ECHO_SHARDS_MAX = 5;
export const ECHO_PULSE_BASE_GAIN = 0.36;
export const ECHO_PULSE_EXTRA_GAIN = 0.12;
export const BLUEPRINT_INTERVAL = 10;
export const BLUEPRINT_COIN_BONUS = 1; // §14 tightened (Build 4)

export const BLUEPRINTS = [
  {
    id: 'bridge',
    name: 'Bridge Slab',
    accent: 'balustrade',
    tolerance: 0.22,
    targetRatio: 0.82,
    desc: 'Centered Bridge Span',
  },
  {
    id: 'spire',
    name: 'Narrow Spire',
    accent: 'pilasters',
    tolerance: 0.18,
    targetRatio: 0.62,
    desc: 'Focused Spire Core',
  },
  {
    id: 'plaza',
    name: 'Wide Plaza',
    accent: 'cornice',
    tolerance: 0.24,
    targetRatio: 0.94,
    desc: 'Grand Plaza Terrace',
  },
];

export function getBlueprintForFloor(floor) {
  if (floor <= 0 || floor % BLUEPRINT_INTERVAL !== 0) return null;
  const idx = Math.floor(floor / BLUEPRINT_INTERVAL - 1) % BLUEPRINTS.length;
  return { floor, ...BLUEPRINTS[idx] };
}
// §14 F2P economy: per-drop coin faucet is tiny and the whole run is hard-capped.
export const RUN_COIN_CAP = 18; // §14 tightened hard cap before 2x ad (Build 4)
export const RUN_COIN_FLOOR_BONUS_EVERY = 5; // +1 coin every 5 floors stacked (Build 4)
export const PERFECT_COIN_BONUS_EVERY = 4; // +1 coin on a Perfect placement every 4th floor (Build 4 tune to ~8-10 coins/run)

export const BIOMES = [
  {
    id: 'marble',
    name: 'Sunlit Marble Terrace',
    shortName: 'Marble Terrace',
    minFloor: 0,
    maxFloor: 14,
    skyTop: '#FBFAF7',
    skyMid: '#F4EEE6',
    skyBot: '#E9DFD3',
    horizonGlow: 'rgba(255, 255, 255, 0.75)',
    accent: '#FF6B6B',
    mote: 'rgba(255, 126, 95, 0.30)',
  },
  {
    id: 'atrium',
    name: 'Golden Cloud Atrium',
    shortName: 'Cloud Atrium',
    minFloor: 15,
    maxFloor: 34,
    skyTop: '#FFF9EC',
    skyMid: '#FBEFD6',
    skyBot: '#F3DFBC',
    horizonGlow: 'rgba(255, 236, 190, 0.80)',
    accent: '#E0A11A',
    mote: 'rgba(214, 150, 40, 0.30)',
  },
  {
    id: 'orbit',
    name: 'Iridescent Twilight Orbit',
    shortName: 'Twilight Orbit',
    minFloor: 35,
    maxFloor: 9999,
    skyTop: '#D6DBF5',
    skyMid: '#E6D6EE',
    skyBot: '#F7DCD6',
    horizonGlow: 'rgba(150, 235, 240, 0.55)',
    accent: '#00A9B8',
    mote: 'rgba(255, 255, 255, 0.85)',
  },
];

export const MATERIALS = [
  {
    id: 'aurora',
    name: 'Aurora Glass',
    price: 0,
    rarity: 'Starter',
    desc: 'Luminous cyan-to-violet aurora spectrum.',
    hueStart: 185,
    hueStep: 11,
    sat: 86,
    topL: 66,
    leftL: 52,
    rightL: 36,
    rim: 'rgba(255,255,255,0.65)',
    swatch: ['#5CF2FF', '#7B6DFF'],
  },
  {
    id: 'prism',
    name: 'Neon Prism',
    price: 400,
    rarity: 'Rare',
    desc: 'Electric cyan, magenta & gold cyber-prism.',
    hueStart: 300,
    hueStep: 19,
    sat: 94,
    topL: 64,
    leftL: 50,
    rightL: 34,
    rim: 'rgba(255,235,255,0.8)',
    swatch: ['#FF4FD8', '#3CF2FF'],
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold',
    price: 950,
    rarity: 'Rare',
    desc: 'Brushed obsidian slabs with 24k gold bevels.',
    hueStart: 38,
    hueStep: 5,
    sat: 72,
    topL: 32,
    leftL: 22,
    rightL: 14,
    goldTrim: true,
    rim: 'rgba(255, 215, 110, 0.92)',
    swatch: ['#282A3A', '#FFD36E'],
  },
  {
    id: 'jade',
    name: 'Cyber Jade',
    price: 1800,
    rarity: 'Epic',
    desc: 'Translucent emerald-mint jade with neon rim.',
    hueStart: 148,
    hueStep: 8,
    sat: 82,
    topL: 60,
    leftL: 45,
    rightL: 30,
    rim: 'rgba(175, 255, 224, 0.85)',
    swatch: ['#2FF5A5', '#0D8E6D'],
  },
  {
    id: 'solar',
    name: 'Solar Plasma',
    price: 3000,
    rarity: 'Legendary',
    desc: 'Molten amber-coral-magenta plasma glow.',
    hueStart: 18,
    hueStep: 10,
    sat: 96,
    topL: 63,
    leftL: 49,
    rightL: 33,
    rim: 'rgba(255, 232, 168, 0.88)',
    swatch: ['#FFB347', '#FF3B7F'],
  },
  {
    id: 'nebula',
    name: 'Nebula Royale',
    price: 0,
    exclusive: true,
    rarity: 'Exclusive',
    desc: 'Starter Pack exclusive: deep violet nebula with starlight rim.',
    hueStart: 265,
    hueStep: 7,
    sat: 88,
    topL: 58,
    leftL: 44,
    rightL: 30,
    rim: 'rgba(226, 206, 255, 0.9)',
    swatch: ['#8B5CF6', '#F0ABFC'],
  },
];

export const MISSIONS = [
  { id: 'm_floor10', label: 'Reach Floor 10', reward: 8, check: (s) => s.floor >= 10 },
  { id: 'm_pulse', label: 'Trigger Pulse-Expand (5 Perfects)', reward: 10, check: (s) => s.pulseExpands >= 1 },
  { id: 'm_cloud', label: 'Reach Golden Cloud Atrium (Floor 15)', reward: 12, check: (s) => s.floor >= 15 },
  { id: 'm_score35', label: 'Score 35+ in One Run', reward: 12, check: (s) => s.score >= 35 },
  { id: 'm_orbit', label: 'Reach Iridescent Twilight Orbit (Floor 35)', reward: 15, check: (s) => s.floor >= 35 },
];

export function getBiomeForFloor(floor) {
  if (floor >= 35) return BIOMES[2];
  if (floor >= 15) return BIOMES[1];
  return BIOMES[0];
}

export function getPerfectTolerance(floor) {
  const t = Math.min(1, floor / 40);
  return 0.18 - t * 0.065;
}

export function getGlideSpeed(floor, slowmoRemaining = 0) {
  let base;
  if (floor <= 4) {
    base = 1.55 + floor * 0.06;
  } else if (floor <= 15) {
    base = 1.79 + (floor - 4) * 0.065;
  } else if (floor <= 35) {
    base = 2.505 + (floor - 15) * 0.036;
  } else {
    base = Math.min(3.55, 3.225 + (floor - 35) * 0.015);
  }
  return slowmoRemaining > 0 ? base * 0.5 : base;
}

export class StackPulseEngine {
  constructor(opts = {}) {
    this.onEvent = opts.onEvent || (() => {});
    this.materialId = opts.materialId || 'aurora';
    this.state = 'ready'; // 'ready' | 'playing' | 'crashing' | 'gameover'
    this.resetToTitle();
  }

  setMaterial(id) {
    if (MATERIALS.some((m) => m.id === id)) {
      this.materialId = id;
    }
  }

  _emit(type, payload = {}) {
    this.onEvent({ type, ...payload });
  }

  _makeBaseStack() {
    const slabs = [];
    for (let i = -3; i <= 0; i++) {
      slabs.push({
        x: 0,
        z: 0,
        w: BASE_SIZE,
        d: BASE_SIZE,
        y: i,
        floor: i,
        perfect: false,
        overdrive: false,
        pedestal: i < 0,
      });
    }
    return slabs;
  }

  resetToTitle() {
    this.state = 'ready';
    this.time = 0;
    this.slabs = this._makeBaseStack();
    this.debris = [];
    this.pulses = [];
    this.particles = [];
    this.floaters = [];
    this.floor = 0;
    this.score = 0;
    this.perfectStreak = 0;
    this.maxStreak = 0;
    this.perfectCount = 0;
    this.pulseExpands = 0;
    this.overdrive = false;
    this.echoShards = [];
    this.echoConverge = [];
    this.echoPulsesUsed = 0;
    this.blueprintStars = 0;
    this.blueprintsMatched = 0;
    this.activeBlueprint = null;
    this.revivedThisRun = false;
    this.reviveGraceSec = 0;
    this.anchorArmed = false;
    this.slowmoDrops = 0;
    this.idleSec = 0;
    this.smallSliceMistakes = 0;
    this.crashTimer = 0;
    this.crashingSlab = null;
    this.crashTarget = null;
    this.shake = 0;
    this.flashAlpha = 0;
    this.cameraY = 0;
    this.cameraZoom = 1.0;
    this.biomeIndex = 0;
    this.runCoins = 0;
    this.active = this._spawnMovingSlab(1, BASE_SIZE, BASE_SIZE, 0, 0, true);
  }

  startRun() {
    this.resetToTitle();
    this.state = 'playing';
    this.echoShards = [];
    this.echoConverge = [];
    this.echoPulsesUsed = 0;
    this.blueprintStars = 0;
    this.blueprintsMatched = 0;
    this.activeBlueprint = getBlueprintForFloor(1);
    this.active = this._spawnMovingSlab(1, BASE_SIZE, BASE_SIZE, 0, 0, false);
    this._emit('run_start');
  }

  _spawnMovingSlab(floor, w, d, refX, refZ, isPreview = false) {
    const axis = floor % 2 === 1 ? 'x' : 'z';
    const swing = Math.max(w, d) * 0.55 + SWING_MARGIN;
    const dir = floor % 4 <= 1 ? 1 : -1;
    const startPos = isPreview ? -swing * 0.45 : -dir * swing;
    return {
      x: axis === 'x' ? refX + startPos : refX,
      z: axis === 'z' ? refZ + startPos : refZ,
      w,
      d,
      y: floor,
      floor,
      axis,
      dir,
      minBound: (axis === 'x' ? refX : refZ) - swing,
      maxBound: (axis === 'x' ? refX : refZ) + swing,
    };
  }

  getTopSlab() {
    return this.slabs[this.slabs.length - 1];
  }

  armAnchor() {
    if (this.state !== 'playing' || this.anchorArmed) return false;
    this.anchorArmed = true;
    this._emit('powerup', { powerup: 'anchor' });
    return true;
  }

  activateSlowMo() {
    if (this.state !== 'playing') return false;
    this.slowmoDrops += 5;
    this._emit('powerup', { powerup: 'slowmo', drops: this.slowmoDrops });
    return true;
  }

  activateEchoPulse() {
    if (this.state !== 'playing' || !this.active) return false;
    if (this.echoShards.length < ECHO_SHARDS_READY) return false;

    const top = this.getTopSlab();
    const count = this.echoShards.length;
    const prevW = top.w;
    const prevD = top.d;
    const gain = ECHO_PULSE_BASE_GAIN + Math.max(0, count - ECHO_SHARDS_READY) * ECHO_PULSE_EXTRA_GAIN;
    const nextW = Math.min(BASE_SIZE, prevW + gain);
    const nextD = Math.min(BASE_SIZE, prevD + gain);

    // Convert orbiting Echo Shards into inward convergence streaks
    for (const sh of this.echoShards) {
      this.echoConverge.push({
        startAngle: sh.angle,
        startRadius: sh.radius,
        yOff: sh.yOff,
        hue: sh.hue,
        t: 0,
        dur: 0.42,
      });
    }
    this.echoShards = [];
    this.echoPulsesUsed += 1;

    top.fromW = prevW;
    top.fromD = prevD;
    top.w = nextW;
    top.d = nextD;
    top.expandFxAt = this.time;
    this.active.w = nextW;
    this.active.d = nextD;

    this.shake = 6;
    this.pulses.push({
      x: top.x,
      z: top.z,
      y: top.y,
      w: nextW,
      d: nextD,
      t: 0,
      dur: 0.78,
      color: '#22D3EE',
      expand: true,
    });
    this._spawnParticles(top.x, top.z, top.y, 24, '#22D3EE');
    this._spawnParticles(top.x, top.z, top.y, 12, '#FF6B6B');
    const pct = Math.round(((nextW - prevW) / BASE_SIZE) * 100);
    this.floaters.length = 0;
    this.floaters.push({
      text: pct > 0 ? ('ECHO PULSE! +' + pct + '%') : 'ECHO PULSE! MAX',
      x: top.x,
      z: top.z,
      y: top.y + 0.65,
      t: 0,
      dur: 1.05,
      color: '#008C9E',
      big: true,
    });
    this._emit('echo_pulse', { shardsUsed: count, newW: nextW, newD: nextD });
    return true;
  }

  revive() {
    if (this.state !== 'gameover' || this.revivedThisRun) return false;
    this.revivedThisRun = true;
    this.state = 'playing';
    this.crashingSlab = null;
    this.crashTarget = null;
    this.crashTimer = 0;
    this.cameraZoom = 1.0;

    const top = this.getTopSlab();
    top.w = Math.max(top.w, REVIVE_SAFE_MIN_SIZE);
    top.d = Math.max(top.d, REVIVE_SAFE_MIN_SIZE);
    this.reviveGraceSec = 2.0;
    this.anchorArmed = true;
    this.active = this._spawnMovingSlab(this.floor + 1, top.w, top.d, top.x, top.z, false);
    this.pulses.push({
      x: top.x,
      z: top.z,
      y: top.y,
      w: top.w,
      d: top.d,
      t: 0,
      dur: 0.7,
      color: '#7CFFB2',
      expand: true,
    });
    this._emit('revive');
    return true;
  }

  drop() {
    if (this.state !== 'playing' || !this.active) return null;
    const top = this.getTopSlab();
    const cur = this.active;
    const axis = cur.axis;
    const prevPos = axis === 'x' ? top.x : top.z;
    const prevSize = axis === 'x' ? top.w : top.d;
    const curPos = axis === 'x' ? cur.x : cur.z;

    const delta = curPos - prevPos;
    const tol = getPerfectTolerance(this.floor);
    const forcedPerfect = this.anchorArmed || this.reviveGraceSec > 0;
    const isPerfect = forcedPerfect || Math.abs(delta) <= tol;

    this.idleSec = 0;
    if (this.slowmoDrops > 0) this.slowmoDrops -= 1;

    // 1. Full miss -> Readable 0.62s Crash/Tumble animation
    if (!isPerfect && Math.abs(delta) >= prevSize) {
      this.state = 'crashing';
      this.crashTimer = 0;
      this.shake = 12;
      this.flashAlpha = 0.45;
      this.crashTarget = { x: top.x, z: top.z, w: top.w, d: top.d, y: cur.y };
      const sign = delta >= 0 ? 1 : -1;
      this.crashingSlab = {
        x: cur.x,
        z: cur.z,
        w: cur.w,
        d: cur.d,
        y: cur.y,
        floor: cur.floor,
        vx: axis === 'x' ? sign * 1.15 : 0,
        vz: axis === 'z' ? sign * 1.15 : 0,
        vy: 0.35,
        rot: 0,
        vrot: sign * 3.8,
        alpha: 1,
      };
      this.active = null;
      this._emit('crash_impact', { floor: this.floor, score: this.score, delta });
      return { outcome: 'miss', floor: this.floor, score: this.score };
    }

    // 2. Perfect or Sliced Hit
    let newX = top.x;
    let newZ = top.z;
    let newW = cur.w;
    let newD = cur.d;
    let pulseExpanded = false;

    if (isPerfect) {
      this.anchorArmed = false;
      this.reviveGraceSec = 0;
      this.perfectStreak += 1;
      this.perfectCount += 1;
      this.smallSliceMistakes = 0;
      if (this.perfectStreak > this.maxStreak) this.maxStreak = this.perfectStreak;

      if (this.perfectStreak >= PULSE_EXPAND_STREAK) {
        this.overdrive = true;
        if (this.perfectStreak === PULSE_EXPAND_STREAK || this.perfectStreak % 5 === 0) {
          pulseExpanded = true;
          this.pulseExpands += 1;
          newW = Math.min(BASE_SIZE, newW + PULSE_EXPAND_AMOUNT);
          newD = Math.min(BASE_SIZE, newD + PULSE_EXPAND_AMOUNT);
          this.shake = 7;
        }
      }
    } else {
      this.perfectStreak = 0;
      this.overdrive = false;
      const overlap = prevSize - Math.abs(delta);
      const cutSize = Math.abs(delta);
      const sign = delta >= 0 ? 1 : -1;
      const newCenter = prevPos + delta * 0.5;
      const cutCenter = newCenter + sign * (overlap * 0.5 + cutSize * 0.5);

      if (axis === 'x') {
        newX = newCenter;
        newW = overlap;
        this.debris.push({
          x: cutCenter,
          z: cur.z,
          w: cutSize,
          d: cur.d,
          y: cur.y,
          floor: cur.floor,
          vx: sign * 1.4,
          vz: 0,
          vy: 0.25,
          rot: 0,
          vrot: sign * 4.2,
          alpha: 1,
        });
      } else {
        newZ = newCenter;
        newD = overlap;
        this.debris.push({
          x: cur.x,
          z: cutCenter,
          w: cur.w,
          d: cutSize,
          y: cur.y,
          floor: cur.floor,
          vx: 0,
          vz: sign * 1.4,
          vy: 0.25,
          rot: 0,
          vrot: sign * 4.2,
          alpha: 1,
        });
      }

      if (overlap / prevSize < 0.72) {
        this.smallSliceMistakes += 1;
      } else {
        this.smallSliceMistakes = 0;
      }

      // Sliced overhang dissolves into an orbiting Echo Shard (skill-based width recovery)
      if (this.echoShards.length < ECHO_SHARDS_MAX) {
        const idx = this.echoShards.length;
        this.echoShards.push({
          angle: (idx * Math.PI * 2) / ECHO_SHARDS_MAX + this.time * 0.7,
          radius: BASE_SIZE * 0.88 + (idx % 2) * 0.16,
          yOff: 0.25 + (idx % 3) * 0.22,
          hue: (185 + (this.floor + 1) * 13) % 360,
          phase: idx * 1.3,
        });
      }
    }

    this.floor += 1;
    const pts = this.overdrive ? 2 : 1;
    this.score += pts;
    // §14: +1 coin every 5 floors + Perfect every 4th floor (Perfect in Overdrive doubles), capped per run.
    let coinGain = this.floor % RUN_COIN_FLOOR_BONUS_EVERY === 0 ? 1 : 0;
    // §14 tune (Build 4): Perfect placements on every 4th floor add +1 so normal runs average ~8-10 coins.
    if (isPerfect && this.floor % PERFECT_COIN_BONUS_EVERY === 0) coinGain += 1;
    if (isPerfect && this.overdrive) coinGain *= 2;
    coinGain = Math.max(0, Math.min(coinGain, RUN_COIN_CAP - this.runCoins));
    this.runCoins += coinGain;

    // Blueprint Floor check (every 10 floors: 10, 20, 30, ...)
    const bp = this.activeBlueprint;
    let blueprintMatched = null;
    let blueprintCoinBonus = 0;
    if (bp && bp.floor === this.floor) {
      const aligned = isPerfect || Math.abs(delta) <= bp.tolerance;
      if (aligned) {
        blueprintMatched = bp;
        this.blueprintStars += 1;
        this.blueprintsMatched += 1;
        blueprintCoinBonus = Math.max(0, Math.min(BLUEPRINT_COIN_BONUS, RUN_COIN_CAP - this.runCoins));
        this.runCoins += blueprintCoinBonus;
        coinGain += blueprintCoinBonus;
      }
    }

    const placed = {
      x: newX,
      z: newZ,
      w: newW,
      d: newD,
      y: this.floor,
      floor: this.floor,
      perfect: isPerfect,
      overdrive: this.overdrive,
      pulseExpanded,
      terraceAccent: blueprintMatched ? blueprintMatched.accent : null,
      expandFxAt: pulseExpanded ? this.time : undefined,
      fromW: pulseExpanded ? cur.w : undefined,
      fromD: pulseExpanded ? cur.d : undefined,
    };
    this.slabs.push(placed);
    if (this.slabs.length > 70) {
      this.slabs.shift();
    }

    const nextBiome = getBiomeForFloor(this.floor);
    const nextBiomeIdx = BIOMES.indexOf(nextBiome);
    if (nextBiomeIdx !== this.biomeIndex) {
      this.biomeIndex = nextBiomeIdx;
      this._emit('biome_change', { biome: nextBiome, floor: this.floor });
    }

    if (isPerfect) {
      this.pulses.push({
        x: newX,
        z: newZ,
        y: this.floor,
        w: newW,
        d: newD,
        t: 0,
        dur: pulseExpanded ? 0.8 : 0.48,
        color: pulseExpanded ? '#FF6B6B' : (this.overdrive ? '#00A9B8' : '#FF7E5F'),
        expand: pulseExpanded,
      });
      this._spawnParticles(
        newX,
        newZ,
        this.floor,
        pulseExpanded ? 26 : 12,
        pulseExpanded ? '#FF6BFF' : '#63F2FF'
      );
      const label = pulseExpanded
        ? 'PULSE EXPAND! 2x'
        : (this.overdrive ? ('PRISM x' + this.perfectStreak + ' (+2)') : ('PERFECT x' + this.perfectStreak));
      this.floaters.length = 0; // one label at a time: no stacked overlapping floaters
      this.floaters.push({
        text: label,
        x: newX,
        z: newZ,
        y: this.floor + 0.6,
        t: 0,
        dur: pulseExpanded ? 1.15 : 0.78,
        color: pulseExpanded ? '#E8543F' : (this.overdrive ? '#008C9E' : '#182230'),
        big: pulseExpanded,
      });
    } else {
      this._spawnParticles(newX, newZ, this.floor, 6, '#D0DCFF');
    }

    if (blueprintMatched) {
      this.pulses.push({
        x: newX,
        z: newZ,
        y: this.floor,
        w: newW,
        d: newD,
        t: 0,
        dur: 0.85,
        color: '#FFD86B',
        expand: true,
      });
      this._spawnParticles(newX, newZ, this.floor, 22, '#FFD86B');
      this.floaters.length = 0;
      this.floaters.push({
        text: blueprintCoinBonus > 0
          ? (blueprintMatched.name.toUpperCase() + '! +' + blueprintCoinBonus + 'c')
          : (blueprintMatched.name.toUpperCase() + '! +1 STAR'),
        x: newX,
        z: newZ,
        y: this.floor + 0.7,
        t: 0,
        dur: 1.2,
        color: '#B7791F',
        big: true,
      });
      this._emit('blueprint_match', {
        blueprint: blueprintMatched,
        stars: this.blueprintStars,
        coinBonus: blueprintCoinBonus,
      });
    }

    this.activeBlueprint = getBlueprintForFloor(this.floor + 1);
    this.active = this._spawnMovingSlab(this.floor + 1, newW, newD, newX, newZ, false);

    this._emit('drop', {
      outcome: isPerfect ? (pulseExpanded ? 'pulse_expand' : 'perfect') : 'slice',
      floor: this.floor,
      score: this.score,
      streak: this.perfectStreak,
      overdrive: this.overdrive,
      pulseExpanded,
      blueprintMatched,
      echoShards: this.echoShards.length,
      coinGain,
      ratio: (newW * newD) / (BASE_SIZE * BASE_SIZE),
    });

    return {
      outcome: isPerfect ? (pulseExpanded ? 'pulse_expand' : 'perfect') : 'slice',
      floor: this.floor,
      score: this.score,
      streak: this.perfectStreak,
      overdrive: this.overdrive,
      pulseExpanded,
      blueprintMatched,
      echoShards: this.echoShards.length,
    };
  }

  _spawnParticles(x, z, y, count, color) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 1.4 + Math.random() * 2.4;
      this.particles.push({
        x,
        z,
        y,
        vx: Math.cos(ang) * spd,
        vz: Math.sin(ang) * spd,
        vy: 1.5 + Math.random() * 2.2,
        size: 3 + Math.random() * 4.5,
        color,
        t: 0,
        dur: 0.45 + Math.random() * 0.35,
      });
    }
  }

  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;

    const targetCamY = this.floor;
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, safeDt * 7.5);
    const targetZoom = this.state === 'crashing' ? 0.88 : (this.overdrive ? 0.96 : 1.0);
    this.cameraZoom += (targetZoom - this.cameraZoom) * Math.min(1, safeDt * 6.0);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - safeDt * 34);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - safeDt * 2.2);

    if ((this.state === 'playing' || this.state === 'ready') && this.active) {
      const speed = this.state === 'ready'
        ? 0.85
        : getGlideSpeed(this.floor, this.slowmoDrops);
      const cur = this.active;
      if (cur.axis === 'x') {
        cur.x += cur.dir * speed * safeDt;
        if (cur.x >= cur.maxBound) { cur.x = cur.maxBound; cur.dir = -1; }
        else if (cur.x <= cur.minBound) { cur.x = cur.minBound; cur.dir = 1; }
      } else {
        cur.z += cur.dir * speed * safeDt;
        if (cur.z >= cur.maxBound) { cur.z = cur.maxBound; cur.dir = -1; }
        else if (cur.z <= cur.minBound) { cur.z = cur.minBound; cur.dir = 1; }
      }
    }

    if (this.state === 'playing') {
      this.idleSec += safeDt;
      if (this.reviveGraceSec > 0) {
        this.reviveGraceSec = Math.max(0, this.reviveGraceSec - safeDt);
      }
    }

    if (this.state === 'crashing') {
      this.crashTimer += safeDt;
      if (this.crashingSlab && this.crashTimer > CRASH_HITSTOP) {
        const s = this.crashingSlab;
        s.x += s.vx * safeDt;
        s.z += s.vz * safeDt;
        s.vy -= 14.5 * safeDt;
        s.y += s.vy * safeDt;
        s.rot += s.vrot * safeDt;
        s.alpha = Math.max(0, 1 - (this.crashTimer - CRASH_HITSTOP) / (CRASH_DURATION - CRASH_HITSTOP + 0.12));
      }
      if (this.crashTimer >= CRASH_DURATION) {
        this.state = 'gameover';
        this._emit('gameover', {
          score: this.score,
          floor: this.floor,
          perfectCount: this.perfectCount,
          maxStreak: this.maxStreak,
          pulseExpands: this.pulseExpands,
          runCoins: this.runCoins,
          blueprintStars: this.blueprintStars,
          canRevive: !this.revivedThisRun,
        });
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.x += d.vx * safeDt;
      d.z += d.vz * safeDt;
      d.vy -= 15.0 * safeDt;
      d.y += d.vy * safeDt;
      d.rot += d.vrot * safeDt;
      d.alpha -= safeDt * 1.15;
      if (d.alpha <= 0) this.debris.splice(i, 1);
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.t += safeDt;
      if (p.t >= p.dur) this.pulses.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.t += safeDt;
      pt.x += pt.vx * safeDt;
      pt.z += pt.vz * safeDt;
      pt.vy -= 9.5 * safeDt;
      pt.y += pt.vy * safeDt;
      if (pt.t >= pt.dur) this.particles.splice(i, 1);
    }

    for (const sh of this.echoShards) {
      sh.angle += safeDt * 1.65;
      sh.phase += safeDt * 3.1;
    }

    for (let i = this.echoConverge.length - 1; i >= 0; i--) {
      const c = this.echoConverge[i];
      c.t += safeDt;
      if (c.t >= c.dur) this.echoConverge.splice(i, 1);
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += safeDt;
      f.y += safeDt * 1.45;
      if (f.t >= f.dur) this.floaters.splice(i, 1);
    }
  }
}
