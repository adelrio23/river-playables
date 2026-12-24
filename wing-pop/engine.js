// ---------------------------------------------------------------------------
// Wing Pop: Tap & Fly — Build 2 Core Engine
// Signature Originality Mechanics (Guideline 4.1 / 4.3):
//  1) Tap to Flap + Hold to Glide + Golden Thermal Updrafts
//  2) Pop-Bubble & Cracked Crystal Orb Combos charging Fever Rainbow Dash
//  3) Original organic sky formations: Floating Sky-Islands, Living Crystal Spires,
//     and Rotating Wind-Pinwheels across 3 Shifting Sky Chapters
//  4) 9 Handcrafted Stage Missions + Endless Mode
// Pure ES module (zero DOM dependency) so Node simulation tests run directly.
// ---------------------------------------------------------------------------

export const VIRTUAL_HEIGHT = 900;
export const GROUND_HEIGHT = 88;
export const PLAYABLE_BOTTOM = VIRTUAL_HEIGHT - GROUND_HEIGHT;

export const PHYSICS = {
  gravity: 1310,            // Build 5: another ~10% softer for a chill, controllable float
  glideGravityMult: 0.28,   // dramatic smooth glide when holding pointer
  glideMaxFallSpeed: 148,   // gentle max glide sink rate
  glideHoldDelaySec: 0.14,  // hold > 140ms engages Glide
  thermalLiftAccel: 1180,   // upward lift inside a Golden Thermal Updraft
  thermalGlideBonus: 1.55,  // extra lift when spreading wings (Gliding) inside a Thermal
  thermalMaxRiseSpeed: -310,
  flapVelocity: -458,       // Build 5: gentle ~80px lift per tap (458^2 / (2*1310) = 80)
  maxFallSpeed: 590,        // Build 5: gentler terminal fall
  baseScrollSpeed: 170,     // Build 5: another ~19% slower start; held calm through gate 15
  maxScrollSpeed: 268,      // Build 5: gentle late-game cap
  scrollRampPerGate: 1.2,   // Build 5: very gradual ramp per gate after gate 15
  gatesPerChapter: 25,      // Build 5: Endless biome changes every 25 gates cleared
  hazardSpacingBase: 466,   // Build 5: ~23% more horizontal room than Build 4 (378)
  hazardSpacingMin: 440,
  feverSpeedMult: 1.24,
  slowMoMult: 0.56,
  birdRadiusVisual: 26,
  birdHitboxRadius: 17,     // Build 4: keep ultra-forgiving 65% visual radius (<= 78% cap)
  comboWindowSec: 3.6,      // Pop Combo stays alive for 3.6s between pops
  crashHitstopSec: 0.14,
  crashDurationSec: 0.62,
  birdCollisionRatio: 17 / 26, // forgiving 65% of visual radius (strictly <= 78%)
  earlyCalmGates: 15,       // first 15 gates stay wide, calm & rhythmic
};

export const ECONOMY = {
  starterCoins: 15,                                       // §14: 15 starter coins (0-20 max)
  starterStocks: { shield: 1, slowmo: 0, magnet: 0 },     // §14: 1 Shield only
  reviveCoinCost: 130,                                    // §14: 130 coins (~13-15 runs) OR Watch 1 Rewarded Ad (Free!)
  powerUpCosts: { shield: 80, slowmo: 90, magnet: 100 },  // §14: 80 / 90 / 100 coins (~8-10 runs) OR Watch Ad for free use
  powerUpDurations: { shield: 4.5, slowmo: 6.0, magnet: 10.0 },
  shieldGraceSec: 0.4,
  coinPickupValue: 1,                                     // §14: 1 coin per pickup
  bubblePopCoins: 0,                                      // §14: Pop Bubbles award Score + Fever combo only
  crystalOrbCoins: 1,                                     // §14: 1 coin per crystal orb
  hazardClearCoins: 0,                                    // §14: 0 coins per hazard clear
  feverHazardCoins: 0,                                    // §14: 0 coins per fever hazard clear
  stageClearStarRewards: [4, 6, 8],                       // §14: 4 / 6 / 8 coins by 1 / 2 / 3 stars (first clear / new stars only)
  freeShopAdCoins: 35,                                    // §14: +35 coins per shop rewarded ad
  feverChargeRequired: 5,
  feverDurationSec: 7.5,
};

export const CHAPTERS = [
  { id: 0, key: 'canopy', name: 'Sunlit Canopy', subtitle: 'Chapter 1 · Floating Isles' },
  { id: 1, key: 'canyon', name: 'Amber Canyon', subtitle: 'Chapter 2 · Sunset Mesas' },
  { id: 2, key: 'aurora', name: 'Starlit Aurora', subtitle: 'Chapter 3 · Sky Shrines' },
];

export const STAGE_MISSIONS = [
  // Chapter 1: Sunlit Canopy
  { id: 1, chapter: 0, title: 'First Soar', label: 'Pop 6 Bubbles', goals: { pops: 6 }, reward: 45, hazardKinds: ['sky_islands', 'crystal_spires'] },
  { id: 2, chapter: 0, title: 'Golden Breeze', label: 'Ride 2 Thermals & Pop 8 Bubbles', goals: { thermals: 2, pops: 8 }, reward: 55, hazardKinds: ['sky_islands', 'crystal_spires', 'wind_pinwheel'] },
  { id: 3, chapter: 0, title: 'Canopy Sprint', label: 'Clear 6 Hazards & Pop 10 Bubbles', goals: { hazards: 6, pops: 10 }, reward: 65, hazardKinds: ['sky_islands', 'crystal_spires', 'wind_pinwheel'] },
  // Chapter 2: Amber Canyon
  { id: 4, chapter: 1, title: 'Canyon Pop', label: 'Pop 10 Bubbles & Hit 3x Combo', goals: { pops: 10, maxCombo: 3 }, reward: 70, hazardKinds: ['crystal_spires', 'wind_pinwheel', 'sky_islands'] },
  { id: 5, chapter: 1, title: 'Thermal Rider', label: 'Ride 3 Thermals & Clear 8 Hazards', goals: { thermals: 3, hazards: 8 }, reward: 80, hazardKinds: ['wind_pinwheel', 'sky_islands', 'crystal_spires'] },
  { id: 6, chapter: 1, title: 'Mesa Mastery', label: 'Pop 12 Bubbles & Clear 10 Hazards', goals: { pops: 12, hazards: 10 }, reward: 90, hazardKinds: ['sky_islands', 'wind_pinwheel', 'crystal_spires'] },
  // Chapter 3: Starlit Aurora
  { id: 7, chapter: 2, title: 'Aurora Spark', label: 'Pop 14 Bubbles & Hit 4x Combo', goals: { pops: 14, maxCombo: 4 }, reward: 100, hazardKinds: ['crystal_spires', 'wind_pinwheel', 'sky_islands'] },
  { id: 8, chapter: 2, title: 'Sky Shrine Glide', label: 'Ride 3 Thermals & Pop 16 Bubbles', goals: { thermals: 3, pops: 16 }, reward: 110, hazardKinds: ['sky_islands', 'crystal_spires', 'wind_pinwheel'] },
  { id: 9, chapter: 2, title: 'Crown of Stars', label: 'Clear 12 Hazards & Pop 18 Bubbles', goals: { hazards: 12, pops: 18 }, reward: 130, hazardKinds: ['wind_pinwheel', 'crystal_spires', 'sky_islands'] },
];

export function getStageDef(stageNum) {
  const n = Math.max(1, Math.floor(stageNum || 1));
  if (n <= STAGE_MISSIONS.length) return STAGE_MISSIONS[n - 1];
  const base = STAGE_MISSIONS[(n - 1) % STAGE_MISSIONS.length];
  const cycle = Math.floor((n - 1) / STAGE_MISSIONS.length);
  const goals = { ...base.goals };
  if (goals.pops) goals.pops += cycle * 4;
  if (goals.hazards) goals.hazards += cycle * 3;
  return {
    ...base,
    id: n,
    title: `${base.title} +${cycle}`,
    reward: base.reward + cycle * 20,
    goals,
  };
}

export const MEDALS = [
  { id: 'bronze', name: 'Bronze Wing', minScore: 5, color: '#D98A4E', rim: '#8F4D20', glow: 'rgba(217,138,78,0.45)' },
  { id: 'silver', name: 'Silver Wing', minScore: 15, color: '#DCE7F5', rim: '#7C93B0', glow: 'rgba(210,228,250,0.5)' },
  { id: 'gold', name: 'Gold Wing', minScore: 30, color: '#FFD84D', rim: '#B87800', glow: 'rgba(255,216,77,0.55)' },
  { id: 'platinum', name: 'Platinum Wing', minScore: 50, color: '#9DF4FF', rim: '#3D8BFF', glow: 'rgba(130,238,255,0.6)' },
];

export const BIRD_SKINS = [
  { id: 'sky_finch', name: 'Sky Finch', price: 0, tagline: 'Bright sky-island flyer', bodyTop: '#38BDF8', bodyBottom: '#0284C7', belly: '#FEF3C7', wing: '#FBBF24', crest: '#F59E0B', beak: '#FB923C', accent: '#E0F2FE' },
  { id: 'ember_phoenix', name: 'Ember Phoenix', price: 400, tagline: 'Blazing sunset plume', bodyTop: '#FB7185', bodyBottom: '#E11D48', belly: '#FFEDD5', wing: '#FDE047', crest: '#F97316', beak: '#FACC15', accent: '#FEF08A' },
  { id: 'frost_jay', name: 'Frost Jay', price: 900, tagline: 'Glacier crystal glider', bodyTop: '#A5F3FC', bodyBottom: '#0EA5E9', belly: '#F8FAFC', wing: '#E0E7FF', crest: '#38BDF8', beak: '#60A5FA', accent: '#FFFFFF' },
  { id: 'solar_toucan', name: 'Solar Toucan', price: 1800, tagline: 'Tropical canopy dasher', bodyTop: '#34D399', bodyBottom: '#059669', belly: '#FEF08A', wing: '#FB923C', crest: '#F43F5E', beak: '#F59E0B', accent: '#A7F3D0' },
  { id: 'aurora_owl', name: 'Aurora Owl', price: 3000, tagline: 'Twilight northern mystic', bodyTop: '#C084FC', bodyBottom: '#6D28D9', belly: '#E0E7FF', wing: '#2DD4BF', crest: '#F472B6', beak: '#FDE047', accent: '#5EEAD4' },
  { id: 'crowned_royal', name: 'Crowned Royal', price: 0, exclusiveStarterPack: true, tagline: 'Starter Pack Exclusive', bodyTop: '#FDE047', bodyBottom: '#D97706', belly: '#FFFBEB', wing: '#F43F5E', crest: '#FACC15', beak: '#FB923C', accent: '#FEF9C3', hasCrown: true },
];

export const TRAILS = [
  { id: 'cloud_puffs', name: 'Cloud Puffs', price: 0, colors: ['#FFFFFF', '#E0F2FE', '#BAE6FD'] },
  { id: 'starlight_dust', name: 'Starlight Dust', price: 400, colors: ['#FEF08A', '#FDE047', '#FFFFFF'] },
  { id: 'ember_sparks', name: 'Ember Sparks', price: 900, colors: ['#FDE047', '#FB923C', '#F43F5E'] },
  { id: 'frost_petals', name: 'Frost Petals', price: 1800, colors: ['#E0F2FE', '#67E8F9', '#A5B4FC'] },
  { id: 'prism_ribbon', name: 'Prism Ribbon', price: 3000, colors: ['#F472B6', '#FACC15', '#34D399', '#38BDF8', '#C084FC'] },
];

export function getMedalForScore(score) {
  let best = null;
  for (const m of MEDALS) {
    if (score >= m.minScore) best = m;
  }
  return best;
}

export function getNextMedal(score) {
  for (const m of MEDALS) {
    if (score < m.minScore) return m;
  }
  return null;
}

// Build 4 difficulty tuning. First 15 gates (index 0-14): extra-generous ~15-20% wider,
// easing gently 312 -> 284. After gate 15: smooth tightening toward a floor that is still
// ~13% wider than Build 3's floor (176 -> 199).
// Build 5: extra-generous vertical gaps. Gates 0-14 ease 348 -> 315; after that the gap
// eases down smoothly by 3px per gate to a gentle late-game floor of 230.
export function getGapForHazardIndex(index) {
  if (index < PHYSICS.earlyCalmGates) return 348 - index * (33 / 14);
  return Math.max(230, 315 - (index - (PHYSICS.earlyCalmGates - 1)) * 3);
}

export function getMaxLaneDeltaForHazardIndex(index) {
  // Build 5: very gentle vertical shifts between consecutive gate centers.
  if (index <= 5) return 65;
  if (index <= 15) return 85;
  return 105;
}

export function getHazardSpacing(gatesCleared) {
  // Build 5: ~23% more horizontal distance between obstacles, easing only slightly late.
  return Math.max(PHYSICS.hazardSpacingMin, PHYSICS.hazardSpacingBase - Math.min(26, gatesCleared * 0.5));
}

// Build 5: Endless chapters are driven by GATES CLEARED (not score, which bubbles inflate).
export function getChapterForEndlessGates(gatesCleared) {
  return Math.floor(Math.max(0, gatesCleared) / PHYSICS.gatesPerChapter) % CHAPTERS.length;
}

export function getChapterForEndlessScore(score) {
  // Kept for compatibility; delegates to the gates-based rule.
  return getChapterForEndlessGates(score);
}

export function getScrollSpeedForScore(score, feverActive, slowMoActive) {
  // Build 5: calm 170px/s through gate 15, then a very gradual +1.2 per gate, capped at 268.
  const ramp = Math.max(0, score - PHYSICS.earlyCalmGates);
  let base = Math.min(PHYSICS.maxScrollSpeed, PHYSICS.baseScrollSpeed + ramp * PHYSICS.scrollRampPerGate);
  if (feverActive) base *= PHYSICS.feverSpeedMult;
  if (slowMoActive) base *= PHYSICS.slowMoMult;
  return base;
}

export function createDefaultSave() {
  return {
    version: 2,
    mode: 'endless', // 'endless' (default) | 'missions'
    currentStage: 1,
    highestStageUnlocked: 1,
    stageStars: {},
    bestScore: 0,
    totalRuns: 0,
    totalPops: 0,
    totalHazards: 0,
    coins: ECONOMY.starterCoins,
    stocks: { ...ECONOMY.starterStocks },
    ownedBirds: ['sky_finch'],
    selectedBird: 'sky_finch',
    ownedTrails: ['cloud_puffs'],
    selectedTrail: 'cloud_puffs',
    tutorialSeen: false,
    adsRemoved: false,
    starterPackPurchased: false,
    soundEnabled: true,
    hapticsEnabled: true,
  };
}

export function normalizeSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const stocks = {
    shield: Number.isFinite(raw.stocks?.shield) ? Math.max(0, Math.floor(raw.stocks.shield)) : def.stocks.shield,
    slowmo: Number.isFinite(raw.stocks?.slowmo) ? Math.max(0, Math.floor(raw.stocks.slowmo)) : def.stocks.slowmo,
    magnet: Number.isFinite(raw.stocks?.magnet) ? Math.max(0, Math.floor(raw.stocks.magnet)) : def.stocks.magnet,
  };
  const ownedBirds = Array.isArray(raw.ownedBirds) && raw.ownedBirds.length ? [...new Set(['sky_finch', ...raw.ownedBirds])] : def.ownedBirds;
  const ownedTrails = Array.isArray(raw.ownedTrails) && raw.ownedTrails.length ? [...new Set(['cloud_puffs', ...raw.ownedTrails])] : def.ownedTrails;
  const highestStageUnlocked = Number.isFinite(raw.highestStageUnlocked) ? Math.max(1, Math.floor(raw.highestStageUnlocked)) : 1;
  const currentStage = Number.isFinite(raw.currentStage) ? Math.max(1, Math.min(highestStageUnlocked, Math.floor(raw.currentStage))) : highestStageUnlocked;
  return {
    version: 2,
    mode: raw.mode === 'missions' ? 'missions' : 'endless',
    currentStage,
    highestStageUnlocked,
    stageStars: raw.stageStars && typeof raw.stageStars === 'object' ? { ...raw.stageStars } : {},
    bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Math.floor(raw.bestScore)) : 0,
    totalRuns: Number.isFinite(raw.totalRuns) ? Math.max(0, Math.floor(raw.totalRuns)) : 0,
    totalPops: Number.isFinite(raw.totalPops) ? Math.max(0, Math.floor(raw.totalPops)) : 0,
    totalHazards: Number.isFinite(raw.totalHazards) ? Math.max(0, Math.floor(raw.totalHazards)) : 0,
    coins: Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins)) : def.coins,
    stocks,
    ownedBirds,
    selectedBird: ownedBirds.includes(raw.selectedBird) ? raw.selectedBird : 'sky_finch',
    ownedTrails,
    selectedTrail: ownedTrails.includes(raw.selectedTrail) ? raw.selectedTrail : 'cloud_puffs',
    tutorialSeen: Boolean(raw.tutorialSeen),
    adsRemoved: Boolean(raw.adsRemoved),
    starterPackPurchased: Boolean(raw.starterPackPurchased),
    soundEnabled: raw.soundEnabled !== false,
    hapticsEnabled: raw.hapticsEnabled !== false,
  };
}

export class WingPopEngine {
  constructor(saveData = null, rng = Math.random) {
    this.save = normalizeSave(saveData);
    this.rng = rng;
    this.worldWidth = 480;
    this.birdX = 138;
    this.state = 'ready'; // 'ready' | 'playing' | 'stageclear' | 'gameover'
    this.time = 0;
    this.events = [];
    this.resetRun('ready');
  }

  get shieldActive() {
    return this.shieldTimer > 0;
  }

  setViewport(aspectRatio) {
    const clamped = Math.max(0.42, Math.min(1.15, aspectRatio || 0.46));
    this.worldWidth = Math.round(VIRTUAL_HEIGHT * clamped);
    this.birdX = Math.round(Math.min(250, Math.max(114, this.worldWidth * 0.28)));
  }

  emit(type, payload = {}) {
    this.events.push({ type, ...payload });
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  setMode(mode) {
    this.save.mode = mode === 'endless' ? 'endless' : 'missions';
    this.resetRun('ready');
    this.emit('mode_changed', { mode: this.save.mode });
  }

  advanceToNextStage() {
    this.save.currentStage = this.save.currentStage + 1;
    if (this.save.currentStage > this.save.highestStageUnlocked) {
      this.save.highestStageUnlocked = this.save.currentStage;
    }
    this.save.mode = 'missions';
    this.resetRun('ready');
  }

  resetRun(nextState = 'ready') {
    this.state = nextState;
    this.score = 0;
    this.runCoins = 0;
    this.hazardsCleared = 0;
    this.bubblesPopped = 0;
    this.thermalsRidden = 0;
    this.popCombo = 0;
    this.maxPopCombo = 0;
    this.comboTimer = 0;
    this.feverCharge = 0;
    this.feverActive = false;
    this.feverTimer = 0;
    this.slowMoTimer = 0;
    this.magnetTimer = 0;
    this.shieldTimer = 0;
    this.shieldGraceTimer = 0;
    this.invulnTimer = 0;
    this.reviveUsed = false;
    this.doubleCoinsClaimed = false;
    this.crashTimer = 0;
    this.crashDuration = PHYSICS.crashDurationSec;
    this.killedBy = null;
    this.newBestThisRun = false;
    this.flapCount = 0;
    this.holdingPointer = false;
    this.holdDuration = 0;
    this.inThermal = false;
    this.stageStarsEarned = 0;
    this.stageRewardEarned = 0;

    this.stageDef = this.save.mode === 'missions' ? getStageDef(this.save.currentStage) : null;
    this.chapterIndex = this.stageDef ? this.stageDef.chapter : 0;

    this.lastLaneY = VIRTUAL_HEIGHT * 0.45;
    this.nextHazardIndex = 0;
    this.nextEntityId = 1;

    this.bird = {
      y: VIRTUAL_HEIGHT * 0.45,
      vy: 0,
      rot: 0,
      scaleX: 1,
      scaleY: 1,
      wingPhase: 0,
      gliding: false,
      blinkTimer: 2.2,
      blinking: false,
    };

    this.hazards = [];   // Non-pipe organic formations: sky_islands, crystal_spires, wind_pinwheel
    this.bubbles = [];   // Pop Bubbles + Cracked Crystal Orbs
    this.thermals = [];  // Golden Thermal Updraft columns
    this.coins = [];     // Sky Coins

    // Opening 5-second signature showcase right in view on cold start!
    // 1) 3 glowing Pop Bubbles in an inviting swoop arc right ahead of the bird
    const arcBaseX = this.birdX + 125;
    const arcOffsets = [
      { dx: 0, dy: -16, kind: 'bubble' },
      { dx: 64, dy: -46, kind: 'bubble' },
      { dx: 128, dy: -18, kind: 'crystal_orb' },
    ];
    for (const pt of arcOffsets) {
      this.bubbles.push({
        id: this.nextEntityId++,
        x: arcBaseX + pt.dx,
        y: VIRTUAL_HEIGHT * 0.45 + pt.dy,
        radius: pt.kind === 'crystal_orb' ? 28 : 24,
        kind: pt.kind,
        popped: false,
        phase: this.nextEntityId * 0.9,
      });
    }

    // 2) First Golden Thermal Updraft immediately visible ahead of the first sky-island formation
    this.thermals.push({
      id: this.nextEntityId++,
      x: this.birdX + 315,
      width: 96,
      topY: 120,
      bottomY: PLAYABLE_BOTTOM,
      ridden: false,
      phase: 0,
    });

    // 3) Pre-spawn 3 non-pipe sky formations well spaced ahead
    const firstHazardX = this.birdX + 475;
    for (let i = 0; i < 3; i++) {
      this._spawnSegment(firstHazardX + i * 335);
    }

    this.emit('run_reset', { state: nextState, mode: this.save.mode, chapter: this.chapterIndex });
  }

  _pickHazardKind(idx) {
    const allowed = this.stageDef ? this.stageDef.hazardKinds : ['sky_islands', 'crystal_spires', 'wind_pinwheel'];
    if (idx === 0) return 'sky_islands';
    if (idx === 1) return allowed.includes('crystal_spires') ? 'crystal_spires' : allowed[0];
    return allowed[idx % allowed.length];
  }

  _spawnSegment(x) {
    const idx = this.nextHazardIndex++;
    const spacing = getHazardSpacing(this.hazardsCleared);
    const gap = getGapForHazardIndex(idx);
    const kind = this._pickHazardKind(idx);
    const minCenter = 175 + gap * 0.46;
    const maxCenter = PLAYABLE_BOTTOM - 140 - gap * 0.46;

    let laneY;
    if (idx === 0) {
      laneY = VIRTUAL_HEIGHT * 0.44;
    } else {
      const maxDelta = getMaxLaneDeltaForHazardIndex(idx);
      laneY = Math.max(minCenter, Math.min(maxCenter, this.lastLaneY + (this.rng() * 2 - 1) * maxDelta));
    }
    this.lastLaneY = laneY;

    if (kind === 'wind_pinwheel') {
      // Rotating Wind-Pinwheel mounted off-center so player swoops cleanly above or below it
      const placeHigh = laneY > VIRTUAL_HEIGHT * 0.48;
      const hubY = placeHigh ? Math.max(210, laneY - 145) : Math.min(PLAYABLE_BOTTOM - 170, laneY + 145);
      const safeArcY = placeHigh ? Math.min(PLAYABLE_BOTTOM - 135, hubY + 185) : Math.max(175, hubY - 185);
      this.hazards.push({
        id: idx,
        kind: 'wind_pinwheel',
        x,
        hubY,
        safeArcY,
        gapY: safeArcY,
        gap,
        bladeRadius: 86,
        hitboxRadius: 56, // Build 4: even more forgiving sweep hitbox (~65% of 86px blade radius)
        angle: this.rng() * Math.PI * 2,
        spinSpeed: (idx % 2 === 0 ? 1 : -1) * (1.45 + Math.min(0.8, idx * 0.04)),
        passed: false,
        shattered: false,
        shatterProgress: 0,
        seed: idx * 31 + 7,
      });

      // Place 1-2 cleanly spaced collectibles along the safe lane well away from blades
      this.bubbles.push({
        id: this.nextEntityId++,
        x: x,
        y: safeArcY,
        radius: 26,
        kind: 'crystal_orb',
        popped: false,
        phase: this.nextEntityId * 0.7,
      });
      this.bubbles.push({
        id: this.nextEntityId++,
        x: x + 135,
        y: safeArcY + (placeHigh ? -26 : 26),
        radius: 22,
        kind: 'bubble',
        popped: false,
        phase: this.nextEntityId * 0.9,
      });
    } else {
      // Organic Floating Sky-Islands OR Living Crystal Spires (NEVER vertical rectangular pipes)
      const topBottomY = laneY - gap * 0.5;
      const botTopY = laneY + gap * 0.5;
      this.hazards.push({
        id: idx,
        kind, // 'sky_islands' | 'crystal_spires'
        x,
        gapY: laneY,
        gap,
        topBottomY,
        botTopY,
        islandWidth: kind === 'sky_islands' ? 132 : 112,
        passed: false,
        shattered: false,
        shatterProgress: 0,
        seed: idx * 43 + 11,
      });

      // Place Pop Bubbles / Cracked Crystal Orbs invitingly through and after the formation
      const orbKind = idx % 2 === 1 ? 'crystal_orb' : 'bubble';
      this.bubbles.push({
        id: this.nextEntityId++,
        x,
        y: laneY + (this.rng() * 2 - 1) * 26,
        radius: orbKind === 'crystal_orb' ? 27 : 23,
        kind: orbKind,
        popped: false,
        phase: this.nextEntityId * 0.8,
      });

      // Secondary bubble + coin along the mid-segment swoop
      const midX = x + spacing * 0.5;
      const midY = Math.max(180, Math.min(PLAYABLE_BOTTOM - 165, laneY + (this.rng() > 0.5 ? -52 : 52)));
      this.bubbles.push({
        id: this.nextEntityId++,
        x: midX,
        y: midY,
        radius: 23,
        kind: 'bubble',
        popped: false,
        phase: this.nextEntityId * 1.1,
      });
      if (idx % 2 === 1) {
        this.coins.push({
          id: this.nextEntityId++,
          x: midX + 54,
          y: midY - 14,
          radius: 16,
          collected: false,
          bobPhase: this.rng() * Math.PI * 2,
        });
      }
    }

    // Spawn a Golden Thermal Updraft every 2 segments so Hold-to-Glide shines constantly
    if (idx % 2 === 1) {
      this.thermals.push({
        id: this.nextEntityId++,
        x: x + 168,
        width: 96,
        topY: 120,
        bottomY: PLAYABLE_BOTTOM,
        ridden: false,
        phase: this.rng() * Math.PI * 2,
      });
    }
  }

  pointerDown() {
    if (this.state === 'gameover' || this.state === 'stageclear' || this.state === 'crashing') return false;
    this.holdingPointer = true;
    this.holdDuration = 0;
    return this.flap();
  }

  pointerUp() {
    this.holdingPointer = false;
    this.holdDuration = 0;
    this.bird.gliding = false;
  }

  setHolding(isHolding) {
    this.holdingPointer = Boolean(isHolding);
    if (!this.holdingPointer) {
      this.holdDuration = 0;
      this.bird.gliding = false;
    }
  }

  flap() {
    if (this.state === 'gameover' || this.state === 'stageclear' || this.state === 'crashing') return false;
    if (this.state === 'ready') {
      this.state = 'playing';
      this.emit('run_started', { mode: this.save.mode });
    }
    const slowScale = this.slowMoTimer > 0 ? 0.86 : 1.0;
    this.bird.vy = PHYSICS.flapVelocity * slowScale;
    this.bird.scaleX = 1.24;
    this.bird.scaleY = 0.78;
    this.bird.wingPhase = 1.0;
    this.flapCount++;
    if (this.flapCount >= 2 && !this.save.tutorialSeen) {
      this.save.tutorialSeen = true;
      this.emit('tutorial_completed', {});
    }
    this.emit('flap', { x: this.birdX, y: this.bird.y });
    return true;
  }

  activatePowerUp(type) {
    if (this.state !== 'playing') return { ok: false, reason: 'not_playing' };
    if (!['shield', 'slowmo', 'magnet'].includes(type)) return { ok: false, reason: 'unknown' };
    if (type === 'shield' && this.shieldTimer > 0) return { ok: false, reason: 'already_active' };

    let usedStock = false;
    if (this.save.stocks[type] > 0) {
      this.save.stocks[type]--;
      usedStock = true;
    } else {
      const cost = ECONOMY.powerUpCosts[type];
      if (this.save.coins < cost) {
        this.emit('insufficient_coins', { type, cost, coins: this.save.coins });
        return { ok: false, reason: 'insufficient_coins', cost };
      }
      this.save.coins -= cost;
    }

    if (type === 'shield') { this.shieldTimer = ECONOMY.powerUpDurations.shield; this.shieldGraceTimer = 0; }
    else if (type === 'slowmo') this.slowMoTimer = ECONOMY.powerUpDurations.slowmo;
    else if (type === 'magnet') this.magnetTimer = ECONOMY.powerUpDurations.magnet;

    this.emit('powerup_activated', { type, usedStock, coins: this.save.coins, stock: this.save.stocks[type] });
    return { ok: true, type, usedStock };
  }

  revive(method = 'ad') {
    if (this.state !== 'gameover' || this.reviveUsed) return { ok: false, reason: 'unavailable' };
    if (method === 'coins') {
      if (this.save.coins < ECONOMY.reviveCoinCost) {
        return { ok: false, reason: 'insufficient_coins', cost: ECONOMY.reviveCoinCost };
      }
      this.save.coins -= ECONOMY.reviveCoinCost;
    }

    this.reviveUsed = true;
    this.state = 'playing';
    this.invulnTimer = 2.0;
    this.holdingPointer = false;
    this.bird.gliding = false;

    const nearby = this.hazards.find((h) => h.x >= this.birdX - 40);
    this.bird.y = nearby ? nearby.gapY : VIRTUAL_HEIGHT * 0.45;
    this.bird.vy = PHYSICS.flapVelocity * 0.55;
    this.bird.rot = -0.15;

    for (const h of this.hazards) {
      if (Math.abs(h.x - this.birdX) < 120) {
        h.shattered = true;
        h.passed = true;
      }
    }

    this.emit('revived', { method, coins: this.save.coins });
    return { ok: true, method };
  }

  claimDoubleRunCoins() {
    if (this.state !== 'gameover' || this.doubleCoinsClaimed || this.runCoins <= 0) {
      return { ok: false, bonus: 0 };
    }
    this.doubleCoinsClaimed = true;
    const bonus = this.runCoins;
    this.save.coins += bonus;
    this.runCoins += bonus;
    this.emit('coins_doubled', { bonus, totalCoins: this.save.coins });
    return { ok: true, bonus };
  }

  buyOrSelectBird(birdId) {
    const skin = BIRD_SKINS.find((b) => b.id === birdId);
    if (!skin) return { ok: false, reason: 'unknown' };
    if (this.save.ownedBirds.includes(birdId)) {
      this.save.selectedBird = birdId;
      this.emit('bird_selected', { birdId });
      return { ok: true, action: 'selected', birdId };
    }
    if (skin.exclusiveStarterPack) return { ok: false, reason: 'starter_pack_only' };
    if (this.save.coins < skin.price) return { ok: false, reason: 'insufficient_coins', price: skin.price };
    this.save.coins -= skin.price;
    this.save.ownedBirds.push(birdId);
    this.save.selectedBird = birdId;
    this.emit('bird_unlocked', { birdId, price: skin.price, coins: this.save.coins });
    return { ok: true, action: 'unlocked', birdId };
  }

  buyOrSelectTrail(trailId) {
    const trail = TRAILS.find((t) => t.id === trailId);
    if (!trail) return { ok: false, reason: 'unknown' };
    if (this.save.ownedTrails.includes(trailId)) {
      this.save.selectedTrail = trailId;
      this.emit('trail_selected', { trailId });
      return { ok: true, action: 'selected', trailId };
    }
    if (this.save.coins < trail.price) return { ok: false, reason: 'insufficient_coins', price: trail.price };
    this.save.coins -= trail.price;
    this.save.ownedTrails.push(trailId);
    this.save.selectedTrail = trailId;
    this.emit('trail_unlocked', { trailId, price: trail.price, coins: this.save.coins });
    return { ok: true, action: 'unlocked', trailId };
  }

  applyIapGrant(grant) {
    if (!grant) return;
    if (grant.coins) this.save.coins += grant.coins;
    if (grant.shield) this.save.stocks.shield += grant.shield;
    if (grant.slowmo) this.save.stocks.slowmo += grant.slowmo;
    if (grant.magnet) this.save.stocks.magnet += grant.magnet;
    if (grant.adsRemoved) this.save.adsRemoved = true;
    if (grant.starterPack) this.save.starterPackPurchased = true;
    if (grant.exclusiveBird) {
      if (!this.save.ownedBirds.includes(grant.exclusiveBird)) this.save.ownedBirds.push(grant.exclusiveBird);
      this.save.selectedBird = grant.exclusiveBird;
    }
    this.emit('iap_granted', { grant, coins: this.save.coins });
  }

  _creditRunCoins(rawAmount) {
    if (rawAmount <= 0) return 0;
    this.runCoins += rawAmount;
    this.save.coins += rawAmount;
    return rawAmount;
  }

  getMissionProgress() {
    if (!this.stageDef) return null;
    const g = this.stageDef.goals;
    const items = [];
    if (g.pops) items.push({ key: 'pops', label: 'Bubbles', cur: Math.min(g.pops, this.bubblesPopped), target: g.pops });
    if (g.thermals) items.push({ key: 'thermals', label: 'Thermals', cur: Math.min(g.thermals, this.thermalsRidden), target: g.thermals });
    if (g.hazards) items.push({ key: 'hazards', label: 'Hazards', cur: Math.min(g.hazards, this.hazardsCleared), target: g.hazards });
    if (g.maxCombo) items.push({ key: 'maxCombo', label: 'Combo', cur: Math.min(g.maxCombo, this.maxPopCombo), target: g.maxCombo });
    const totalPct = items.reduce((acc, it) => acc + it.cur / Math.max(1, it.target), 0) / Math.max(1, items.length);
    const completed = items.every((it) => it.cur >= it.target);
    return { stage: this.stageDef, items, pct: Math.min(1, totalPct), completed };
  }

  _addFeverCharge(amount, x, y) {
    if (this.feverActive) return;
    this.feverCharge += amount;
    if (this.feverCharge >= ECONOMY.feverChargeRequired) {
      this.feverActive = true;
      this.feverTimer = ECONOMY.feverDurationSec;
      this.feverCharge = ECONOMY.feverChargeRequired;
      this.emit('fever_started', { score: this.score, x, y });
    }
  }

  _checkChapterTransition() {
    if (this.save.mode !== 'endless') return;
    const target = getChapterForEndlessGates(this.hazardsCleared);
    if (target !== this.chapterIndex) {
      this.chapterIndex = target;
      this.emit('chapter_changed', { chapter: CHAPTERS[target] });
    }
  }

  _checkMissionComplete() {
    if (this.save.mode !== 'missions' || this.state !== 'playing') return false;
    const prog = this.getMissionProgress();
    if (!prog || !prog.completed) return false;

    this.state = 'stageclear';
    this.holdingPointer = false;
    this.bird.gliding = false;
    this.save.totalRuns++;

    // 1–3 Stars based on combo & clean flight
    let stars = 1;
    if (this.maxPopCombo >= 2 || !this.reviveUsed) stars = 2;
    if (this.maxPopCombo >= 3 && !this.reviveUsed) stars = 3;
    this.stageStarsEarned = stars;
    const prevStars = this.save.stageStars[this.stageDef.id] || 0;
    if (stars > prevStars) this.save.stageStars[this.stageDef.id] = stars;

    if (this.stageDef.id + 1 > this.save.highestStageUnlocked) {
      this.save.highestStageUnlocked = this.stageDef.id + 1;
    }

    const fullReward = ECONOMY.stageClearStarRewards[Math.max(0, Math.min(2, stars - 1))] || 4;
    const prevReward = prevStars > 0 ? (ECONOMY.stageClearStarRewards[Math.max(0, Math.min(2, prevStars - 1))] || 0) : 0;
    const deltaReward = Math.max(0, fullReward - prevReward);
    const reward = deltaReward > 0 ? this._creditRunCoins(deltaReward) : 0;
    this.stageRewardEarned = reward;

    this.emit('stage_cleared', {
      stage: this.stageDef,
      stars,
      reward,
      score: this.score,
      pops: this.bubblesPopped,
      maxCombo: this.maxPopCombo,
    });
    return true;
  }

  step(dtRaw) {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    this.time += dt;

    // Spring squash & stretch recovery
    this.bird.scaleX += (1 - this.bird.scaleX) * Math.min(1, dt * 14);
    this.bird.scaleY += (1 - this.bird.scaleY) * Math.min(1, dt * 14);
    this.bird.wingPhase = Math.max(0, this.bird.wingPhase - dt * 4.5);

    // Blink
    this.bird.blinkTimer -= dt;
    if (this.bird.blinkTimer <= 0) {
      this.bird.blinking = !this.bird.blinking;
      this.bird.blinkTimer = this.bird.blinking ? 0.12 : 2.1 + this.rng() * 2.2;
    }

    if (this.state === 'ready') {
      this.bird.y = VIRTUAL_HEIGHT * 0.45 + Math.sin(this.time * 4.0) * 12;
      this.bird.rot = Math.sin(this.time * 4.0 - 0.5) * 0.07;
      for (const h of this.hazards) {
        if (h.kind === 'wind_pinwheel') h.angle += h.spinSpeed * dt;
      }
      return;
    }

    if (this.state === 'crashing') {
      this.crashTimer += dt;
      if (this.crashTimer > PHYSICS.crashHitstopSec) {
        this.bird.vy = Math.min(540, this.bird.vy + PHYSICS.gravity * 0.95 * dt);
        this.bird.y = Math.min(PLAYABLE_BOTTOM - PHYSICS.birdHitboxRadius, this.bird.y + this.bird.vy * dt);
        this.bird.rot = Math.min(1.65, this.bird.rot + dt * 5.2);
      }
      if (this.crashTimer >= this.crashDuration) {
        this._finalizeGameOver();
      }
      return;
    }

    if (this.state !== 'playing') return;

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.shieldTimer === 0) {
        this.shieldGraceTimer = ECONOMY.shieldGraceSec;
        this.emit('shield_expired', { x: this.birdX, y: this.bird.y });
      }
    } else if (this.shieldGraceTimer > 0) {
      this.shieldGraceTimer = Math.max(0, this.shieldGraceTimer - dt);
    }
    if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboTimer = 0;
        this.popCombo = 0;
      }
    }
    if (this.feverActive) {
      this.feverTimer -= dt;
      if (this.feverTimer <= 0) {
        this.feverActive = false;
        this.feverTimer = 0;
        this.feverCharge = 0;
        this.emit('fever_ended', {});
      }
    }

    // Hold-to-Glide detection
    if (this.holdingPointer) {
      this.holdDuration += dt;
      this.bird.gliding = this.holdDuration >= PHYSICS.glideHoldDelaySec && this.bird.vy > -60;
    } else {
      this.bird.gliding = false;
    }

    // Check if inside any Golden Thermal Updraft
    let activeThermal = null;
    for (const th of this.thermals) {
      if (Math.abs(this.birdX - th.x) < th.width * 0.56 && this.bird.y >= th.topY && this.bird.y <= th.bottomY) {
        activeThermal = th;
        break;
      }
    }
    this.inThermal = Boolean(activeThermal);
    if (activeThermal && !activeThermal.ridden) {
      activeThermal.ridden = true;
      this.thermalsRidden++;
      this.emit('thermal_entered', { x: activeThermal.x, y: this.bird.y, count: this.thermalsRidden });
      if (this._checkMissionComplete()) return;
    }

    // Physics integration: Tap Flap + Hold Glide + Golden Thermal Lift
    const slowScale = this.slowMoTimer > 0 ? 0.72 : 1.0;
    if (activeThermal) {
      const liftMult = this.bird.gliding ? PHYSICS.thermalGlideBonus : 1.0;
      this.bird.vy = Math.max(PHYSICS.thermalMaxRiseSpeed, this.bird.vy - PHYSICS.thermalLiftAccel * liftMult * dt);
    } else if (this.bird.gliding) {
      this.bird.vy = Math.min(PHYSICS.glideMaxFallSpeed, this.bird.vy + PHYSICS.gravity * PHYSICS.glideGravityMult * slowScale * dt);
    } else {
      this.bird.vy = Math.min(PHYSICS.maxFallSpeed, this.bird.vy + PHYSICS.gravity * slowScale * dt);
    }
    this.bird.y += this.bird.vy * dt;

    // Smooth tilt
    const targetRot = this.bird.gliding
      ? -0.06
      : this.bird.vy < 0
        ? Math.max(-0.44, this.bird.vy / 860)
        : Math.min(1.05, this.bird.vy / 650);
    this.bird.rot += (targetRot - this.bird.rot) * Math.min(1, dt * 11);

    // Ceiling clamp (forgiving cloud cushion)
    if (this.bird.y < 38) {
      this.bird.y = 38;
      if (this.bird.vy < 0) this.bird.vy = 0;
    }

    // Scroll world
    const speed = getScrollSpeedForScore(this.hazardsCleared, this.feverActive, this.slowMoTimer > 0);
    const dx = speed * dt;

    for (const h of this.hazards) {
      h.x -= dx;
      if (h.kind === 'wind_pinwheel') h.angle += h.spinSpeed * dt;
      if (h.shattered) h.shatterProgress = Math.min(1, h.shatterProgress + dt * 2.8);
    }
    for (const th of this.thermals) th.x -= dx;
    this.thermals = this.thermals.filter((th) => th.x + th.width > -120);

    // Spawn ahead
    const rightmost = this.hazards[this.hazards.length - 1];
    const spacing = getHazardSpacing(this.hazardsCleared);
    if (!rightmost || rightmost.x < this.worldWidth + 160) {
      this._spawnSegment((rightmost ? rightmost.x : this.birdX + 420) + spacing);
    }
    while (this.hazards.length && this.hazards[0].x < -180) this.hazards.shift();

    // Pop Bubbles & Cracked Crystal Orbs
    const magnetOn = this.magnetTimer > 0 || this.feverActive;
    for (const b of this.bubbles) {
      if (b.popped) continue;
      b.x -= dx;
      if (magnetOn) {
        const vx = this.birdX - b.x;
        const vy = this.bird.y - b.y;
        const d = Math.hypot(vx, vy);
        if (d < 190 && d > 1) {
          b.x += (vx / d) * 340 * dt;
          b.y += (vy / d) * 340 * dt;
        }
      }
      if (Math.hypot(b.x - this.birdX, b.y - this.bird.y) < b.radius + PHYSICS.birdRadiusVisual + 6) {
        b.popped = true;
        this.bubblesPopped++;
        this.save.totalPops++;
        this.popCombo++;
        if (this.popCombo > this.maxPopCombo) this.maxPopCombo = this.popCombo;
        this.comboTimer = PHYSICS.comboWindowSec;

        const basePts = b.kind === 'crystal_orb' ? 2 : 1;
        const mult = this.feverActive ? 2 : 1;
        const pts = basePts * mult;
        const rawGain = b.kind === 'crystal_orb' ? ECONOMY.crystalOrbCoins : ECONOMY.bubblePopCoins;
        const coinGain = this._creditRunCoins(rawGain);
        this.score += pts;

        if (this.score > this.save.bestScore) {
          this.save.bestScore = this.score;
          this.newBestThisRun = true;
        }
        this._addFeverCharge(b.kind === 'crystal_orb' ? 1.5 : 1, b.x, b.y);
        this._checkChapterTransition();

        this.emit('bubble_popped', {
          x: b.x,
          y: b.y,
          kind: b.kind,
          combo: this.popCombo,
          pts,
          coins: coinGain,
          feverActive: this.feverActive,
        });
        if (this._checkMissionComplete()) return;
      }
    }
    this.bubbles = this.bubbles.filter((b) => !b.popped && b.x > -90);

    // Sky Coins
    const coinRange = this.magnetTimer > 0 ? 260 : 155;
    for (const c of this.coins) {
      if (c.collected) continue;
      c.x -= dx;
      if (magnetOn) {
        const vx = this.birdX - c.x;
        const vy = this.bird.y - c.y;
        const d = Math.hypot(vx, vy);
        if (d < coinRange && d > 1) {
          const pull = (this.magnetTimer > 0 ? 580 : 380) * dt;
          c.x += (vx / d) * pull;
          c.y += (vy / d) * pull;
        }
      }
      if (Math.hypot(c.x - this.birdX, c.y - this.bird.y) < c.radius + PHYSICS.birdRadiusVisual + 4) {
        c.collected = true;
        const gained = this._creditRunCoins(ECONOMY.coinPickupValue);
        this.emit('coin_collected', { x: c.x, y: c.y, amount: gained });
      }
    }
    this.coins = this.coins.filter((c) => !c.collected && c.x > -80);

    // Hazard clearing & scoring
    for (const h of this.hazards) {
      if (!h.passed && h.x < this.birdX) {
        h.passed = true;
        this.hazardsCleared++;
        this.save.totalHazards++;
        const pts = this.feverActive ? 2 : 1;
        const coinGain = this._creditRunCoins(this.feverActive ? ECONOMY.feverHazardCoins : ECONOMY.hazardClearCoins);
        this.score += pts;
        if (this.feverActive) h.shattered = true;
        else this._addFeverCharge(1, h.x, h.gapY);

        if (this.score > this.save.bestScore) {
          this.save.bestScore = this.score;
          this.newBestThisRun = true;
        }
        this._checkChapterTransition();
        this.emit('hazard_cleared', {
          score: this.score,
          pts,
          kind: h.kind,
          feverActive: this.feverActive,
          x: h.x,
          y: h.gapY,
        });
        if (this._checkMissionComplete()) return;
      }
    }

    // Ground collision
    const hitR = PHYSICS.birdHitboxRadius;
    if (this.bird.y + hitR >= PLAYABLE_BOTTOM) {
      if (this._tryAbsorbCrash('ground', null)) return;
      this.bird.y = PLAYABLE_BOTTOM - hitR;
      this._startCrashSequence('ground', null);
      return;
    }

    // Non-pipe hazard collisions (forgiving organic hitboxes ~78% visual bounds)
    if (this.invulnTimer <= 0) {
      for (const h of this.hazards) {
        if (h.shattered) continue;
        if (h.kind === 'wind_pinwheel') {
          const dist = Math.hypot(this.birdX - h.x, this.bird.y - h.hubY);
          if (dist < h.hitboxRadius + hitR) {
            if (this._tryAbsorbCrash('wind_pinwheel', h)) return;
            this._startCrashSequence('wind_pinwheel', h);
            return;
          }
        } else {
          // Organic tapered island / crystal cluster collision (narrower near tips!)
          const halfW = h.islandWidth * 0.32; // Build 4: slightly narrower side hitbox
          if (this.birdX + hitR > h.x - halfW && this.birdX - hitR < h.x + halfW) {
            const topEdge = h.topBottomY - 16; // Build 4: forgiving spire-tip / island-tip margin
            const botEdge = h.botTopY + 16;
            if (this.bird.y - hitR < topEdge || this.bird.y + hitR > botEdge) {
              if (this._tryAbsorbCrash(h.kind, h)) return;
              this._startCrashSequence(h.kind, h);
              return;
            }
          }
        }
      }
    }
  }

  _tryAbsorbCrash(source, hazard) {
    if (this.shieldTimer <= 0 && this.shieldGraceTimer <= 0) return false;
    const isGrace = this.shieldTimer <= 0;
    if (source === 'ground') {
      this.bird.y = PLAYABLE_BOTTOM - 92;
      this.bird.vy = PHYSICS.flapVelocity * 0.9;
    } else if (hazard) {
      hazard.shattered = true;
      hazard.passed = true;
    }
    this.emit('shield_saved', {
      source,
      x: hazard ? hazard.x : this.birdX,
      y: this.bird.y,
      shieldTimer: this.shieldTimer,
      isGrace,
    });
    return true;
  }

  _startCrashSequence(reason, hazard) {
    if (this.state === 'crashing' || this.state === 'gameover') return;
    this.state = 'crashing';
    this.crashTimer = 0;
    this.crashDuration = PHYSICS.crashDurationSec;
    this.holdingPointer = false;
    this.holdDuration = 0;
    this.bird.gliding = false;
    this.feverActive = false;
    this.feverTimer = 0;
    this.bird.vy = reason === 'ground' ? -220 : -260;
    this.bird.scaleX = 0.78;
    this.bird.scaleY = 1.24;
    if (hazard) hazard.killedPlayer = true;
    this.killedBy = {
      reason,
      hazardId: hazard ? hazard.id : null,
      hazardKind: hazard ? hazard.kind : 'ground',
      x: this.birdX,
      y: this.bird.y,
    };
    this.emit('crash_started', {
      reason,
      hazardId: hazard ? hazard.id : null,
      x: this.birdX,
      y: this.bird.y,
    });
  }

  _finalizeGameOver() {
    if (this.state === 'gameover') return;
    const reason = this.killedBy ? this.killedBy.reason : 'hazard';
    this.state = 'gameover';
    this.holdingPointer = false;
    this.bird.gliding = false;
    this.save.totalRuns++;
    const medal = getMedalForScore(this.score);
    this.emit('game_over', {
      reason,
      mode: this.save.mode,
      score: this.score,
      bestScore: this.save.bestScore,
      runCoins: this.runCoins,
      totalCoins: this.save.coins,
      newBest: this.newBestThisRun,
      medal,
      canRevive: !this.reviveUsed,
    });
  }
}
