// ---------------------------------------------------------------------------
// Brick Nova: Cannon Smash — Build 2 Levels, Materials & Unlockable Cannons
// Tighter canonical arena (600 x 560, groundY = 486, cannon at 82, 428) so
// cannon, cannonballs & towers render +60% larger and bolder on portrait iPhone!
// ---------------------------------------------------------------------------

export const ARENA = {
  width: 600,
  height: 560,
  groundY: 486,
  cannonX: 82,
  cannonY: 428,
  leftWallX: -50,
  rightWallX: 650,
};

export const BIOMES = {
  foundry: {
    id: 'foundry',
    name: 'Sunlit Foundry',
    skyTop: '#1A3B6E',
    skyMid: '#3B7DD8',
    skyBot: '#9ED7F8',
    horizonGlow: 'rgba(255, 232, 168, 0.48)',
    islandFar: '#28548F',
    islandNear: '#1F4273',
    deckTop: '#4A5D78',
    deckBody: '#2A364B',
    deckTrim: '#F5B841',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Bastion',
    skyTop: '#2B1B54',
    skyMid: '#8F396F',
    skyBot: '#F89B63',
    horizonGlow: 'rgba(255, 198, 120, 0.52)',
    islandFar: '#4E235C',
    islandNear: '#351745',
    deckTop: '#5E4B68',
    deckBody: '#33253D',
    deckTrim: '#FF8A4C',
  },
  twilight: {
    id: 'twilight',
    name: 'Twilight Spire',
    skyTop: '#0E1635',
    skyMid: '#1F3670',
    skyBot: '#4D7BC4',
    horizonGlow: 'rgba(116, 235, 255, 0.38)',
    islandFar: '#1B2D5E',
    islandNear: '#121E42',
    deckTop: '#3E5172',
    deckBody: '#1F2B42',
    deckTrim: '#57E8FF',
  },
};

export const BLOCK_TYPES = {
  glass: {
    id: 'glass',
    label: 'Glass Jar',
    hp: 32,
    density: 0.0014,
    friction: 0.65,
    restitution: 0.12,
    score: 120,
    isTarget: true,
    color: '#63F2FF',
    edge: '#D9FFFF',
  },
  crystal: {
    id: 'crystal',
    label: 'Crystal Crate',
    hp: 85,
    density: 0.0020,
    friction: 0.78,
    restitution: 0.10,
    score: 220,
    isTarget: true,
    color: '#D85BFF',
    edge: '#FFD6FF',
  },
  stone: {
    id: 'stone',
    label: 'Stone Block',
    hp: 180,
    density: 0.0038,
    friction: 0.88,
    restitution: 0.06,
    score: 80,
    isTarget: false,
    color: '#7B8CA3',
    edge: '#B8C7DB',
  },
  paint: {
    id: 'paint',
    label: 'Paint Barrel',
    hp: 45,
    density: 0.0018,
    friction: 0.72,
    restitution: 0.14,
    score: 180,
    isTarget: true,
    color: '#FF5D8F',
    edge: '#FFE0EB',
  },
  tnt: {
    id: 'tnt',
    label: 'TNT Core',
    hp: 40,
    density: 0.0022,
    friction: 0.80,
    restitution: 0.08,
    score: 260,
    isTarget: true,
    color: '#FF4B3E',
    edge: '#FFD166',
  },
  lightning: {
    id: 'lightning',
    label: 'Volt Crate',
    hp: 55,
    density: 0.0021,
    friction: 0.80,
    restitution: 0.10,
    score: 250,
    isTarget: true,
    color: '#3BE8FF',
    edge: '#E0FCFF',
  },
};

export const PAINT_COLORS = ['#FF4D8D', '#32E875', '#FFB82E', '#4CC9F0', '#B55CFF'];

// §14 Tightened Armory sinks: 0 (starter), 400, 800, 1600, 3000 + Starter Pack exclusive
export const CANNONS = [
  {
    id: 'nova_mk1',
    name: 'Nova Mk-I',
    rarity: 'Starter',
    cost: 0,
    barrelColor: '#3A4A63',
    barrelHighlight: '#6E85A8',
    trimColor: '#F5B841',
    coreGlow: '#4CF0FF',
    orbColor: '#4CF0FF',
    orbCore: '#FFFFFF',
    bonusPower: 1.0,
    desc: 'Balanced brass-and-plasma cannon.',
  },
  {
    id: 'prism_striker',
    name: 'Prism Striker',
    rarity: 'Rare',
    cost: 400,
    barrelColor: '#432B78',
    barrelHighlight: '#7E57D4',
    trimColor: '#E59BFF',
    coreGlow: '#FF66E5',
    orbColor: '#E56BFF',
    orbCore: '#FFF0FF',
    bonusPower: 1.03,
    desc: 'Crystal-forged barrel with vivid prism trail.',
  },
  {
    id: 'magma_mortar',
    name: 'Magma Mortar',
    rarity: 'Rare',
    cost: 800,
    barrelColor: '#4A2424',
    barrelHighlight: '#8A3E2F',
    trimColor: '#FF9E3B',
    coreGlow: '#FF5E2B',
    orbColor: '#FF7833',
    orbCore: '#FFF3C4',
    bonusPower: 1.06,
    desc: 'Heavy volcanic mortar with ember bursts.',
  },
  {
    id: 'volt_railgun',
    name: 'Volt Railgun',
    rarity: 'Epic',
    cost: 1600,
    barrelColor: '#1B3654',
    barrelHighlight: '#366EA3',
    trimColor: '#57F2FF',
    coreGlow: '#3BE8FF',
    orbColor: '#3BE8FF',
    orbCore: '#E8FFFF',
    bonusPower: 1.08,
    desc: 'Twin-coil plasma railgun with arc sparks.',
  },
  {
    id: 'solar_sovereign',
    name: 'Solar Sovereign',
    rarity: 'Legendary',
    cost: 3000,
    barrelColor: '#5C3D12',
    barrelHighlight: '#C9952C',
    trimColor: '#FFE57F',
    coreGlow: '#FF477E',
    orbColor: '#FFD147',
    orbCore: '#FFFFFF',
    bonusPower: 1.12,
    desc: 'Royal golden cannon with radiant nova bursts.',
  },
  {
    id: 'hyperion_core',
    name: 'Hyperion Core',
    rarity: 'Exclusive',
    cost: 0,
    exclusiveStarterPack: true,
    barrelColor: '#133B4D',
    barrelHighlight: '#22D3EE',
    trimColor: '#FDE047',
    coreGlow: '#F472B6',
    orbColor: '#F472B6',
    orbCore: '#FFFFFF',
    bonusPower: 1.10,
    desc: 'Starter Pack exclusive neon-gold plasma cannon.',
  },
];

function stackColumn(x, specs, baseY = ARENA.groundY) {
  let y = baseY;
  const out = [];
  for (const s of specs) {
    const h = s.h;
    y -= h / 2;
    out.push({
      type: s.type,
      x,
      y,
      w: s.w,
      h,
      paintColor: s.paintColor,
    });
    y -= h / 2;
  }
  return out;
}

function beam(type, x, topOfSupportsY, w, h = 24) {
  return { type, x, y: topOfSupportsY - h / 2, w, h };
}

// All 18 handcrafted towers positioned cleanly in x = 295..535 with taller bold silhouettes
export const CAMPAIGN_LEVELS = [
  // STAGE 1: Crystal Gate — instant <10s dopamine!
  {
    id: 1,
    name: 'Crystal Gate',
    biome: 'foundry',
    shots: 5,
    freeAmmo: [],
    blocks: [
      ...stackColumn(340, [
        { type: 'glass', w: 48, h: 86 },
        { type: 'glass', w: 46, h: 56 },
      ]),
      ...stackColumn(415, [
        { type: 'paint', w: 50, h: 60, paintColor: '#FF4D8D' },
        { type: 'tnt', w: 54, h: 54 },
        { type: 'crystal', w: 52, h: 54 },
      ]),
      ...stackColumn(490, [
        { type: 'glass', w: 48, h: 86 },
        { type: 'glass', w: 46, h: 56 },
      ]),
      beam('glass', 415, ARENA.groundY - 168, 180, 26),
      { type: 'glass', x: 378, y: ARENA.groundY - 194 - 28, w: 46, h: 56 },
      { type: 'glass', x: 452, y: ARENA.groundY - 194 - 28, w: 46, h: 56 },
    ],
  },

  // STAGE 2: Prism Arch — starts with Splitter Prism!
  {
    id: 2,
    name: 'Prism Arch',
    biome: 'foundry',
    shots: 5,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(335, [
        { type: 'glass', w: 48, h: 64 },
        { type: 'crystal', w: 48, h: 54 },
        { type: 'glass', w: 44, h: 54 },
      ]),
      ...stackColumn(415, [
        { type: 'paint', w: 50, h: 64, paintColor: '#32E875' },
        { type: 'crystal', w: 50, h: 54 },
        { type: 'tnt', w: 48, h: 54 },
      ]),
      ...stackColumn(495, [
        { type: 'glass', w: 48, h: 64 },
        { type: 'crystal', w: 48, h: 54 },
        { type: 'glass', w: 44, h: 54 },
      ]),
      beam('glass', 415, ARENA.groundY - 172, 204, 24),
      { type: 'crystal', x: 415, y: ARENA.groundY - 196 - 28, w: 56, h: 56 },
    ],
  },

  // STAGE 3: Volt Spire — Chain Lightning Crates!
  {
    id: 3,
    name: 'Volt Spire',
    biome: 'foundry',
    shots: 5,
    freeAmmo: [],
    blocks: [
      ...stackColumn(335, [
        { type: 'stone', w: 48, h: 76 },
        { type: 'lightning', w: 52, h: 54 },
        { type: 'glass', w: 46, h: 54 },
      ]),
      ...stackColumn(415, [
        { type: 'crystal', w: 52, h: 58 },
        { type: 'paint', w: 48, h: 62, paintColor: '#4CC9F0' },
        { type: 'crystal', w: 50, h: 54 },
      ]),
      ...stackColumn(495, [
        { type: 'stone', w: 48, h: 76 },
        { type: 'lightning', w: 52, h: 54 },
        { type: 'glass', w: 46, h: 54 },
      ]),
      beam('stone', 415, ARENA.groundY - 184, 208, 24),
      { type: 'tnt', x: 415, y: ARENA.groundY - 208 - 26, w: 50, h: 52 },
      { type: 'glass', x: 356, y: ARENA.groundY - 208 - 26, w: 44, h: 52 },
      { type: 'glass', x: 474, y: ARENA.groundY - 208 - 26, w: 44, h: 52 },
    ],
  },

  // STAGE 4: Color Foundry
  {
    id: 4,
    name: 'Color Foundry',
    biome: 'foundry',
    shots: 5,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(312, [
        { type: 'paint', w: 48, h: 62, paintColor: '#FFB82E' },
        { type: 'glass', w: 46, h: 56 },
        { type: 'crystal', w: 46, h: 52 },
      ]),
      ...stackColumn(380, [
        { type: 'stone', w: 46, h: 80 },
        { type: 'tnt', w: 50, h: 52 },
        { type: 'paint', w: 48, h: 60, paintColor: '#FF4D8D' },
      ]),
      ...stackColumn(448, [
        { type: 'stone', w: 46, h: 80 },
        { type: 'lightning', w: 50, h: 52 },
        { type: 'paint', w: 48, h: 60, paintColor: '#32E875' },
      ]),
      ...stackColumn(516, [
        { type: 'paint', w: 48, h: 62, paintColor: '#B55CFF' },
        { type: 'glass', w: 46, h: 56 },
        { type: 'crystal', w: 46, h: 52 },
      ]),
    ],
  },

  // STAGE 5: Twin Bridges
  {
    id: 5,
    name: 'Twin Bridges',
    biome: 'foundry',
    shots: 6,
    freeAmmo: ['mega'],
    blocks: [
      ...stackColumn(310, [{ type: 'stone', w: 44, h: 94 }]),
      ...stackColumn(382, [{ type: 'stone', w: 44, h: 94 }]),
      beam('stone', 346, ARENA.groundY - 94, 114, 24),
      ...stackColumn(346, [{ type: 'tnt', w: 48, h: 50 }, { type: 'crystal', w: 50, h: 54 }], ARENA.groundY - 118),
      ...stackColumn(454, [{ type: 'stone', w: 44, h: 94 }]),
      ...stackColumn(526, [{ type: 'stone', w: 44, h: 94 }]),
      beam('stone', 490, ARENA.groundY - 94, 114, 24),
      ...stackColumn(490, [
        { type: 'lightning', w: 48, h: 50 },
        { type: 'paint', w: 46, h: 58, paintColor: '#FF4D8D' },
        { type: 'glass', w: 46, h: 50 },
      ], ARENA.groundY - 118),
    ],
  },

  // STAGE 6: Domino Citadel
  {
    id: 6,
    name: 'Domino Citadel',
    biome: 'foundry',
    shots: 6,
    freeAmmo: ['mega'],
    blocks: [
      ...stackColumn(300, [{ type: 'stone', w: 40, h: 98 }, { type: 'crystal', w: 44, h: 52 }, { type: 'glass', w: 42, h: 52 }]),
      ...stackColumn(358, [{ type: 'tnt', w: 46, h: 50 }, { type: 'stone', w: 42, h: 78 }, { type: 'glass', w: 42, h: 52 }]),
      ...stackColumn(416, [{ type: 'lightning', w: 46, h: 50 }, { type: 'crystal', w: 46, h: 54 }, { type: 'paint', w: 44, h: 58, paintColor: '#FFB82E' }, { type: 'glass', w: 42, h: 48 }]),
      ...stackColumn(474, [{ type: 'tnt', w: 46, h: 50 }, { type: 'stone', w: 42, h: 78 }, { type: 'crystal', w: 44, h: 52 }]),
      ...stackColumn(532, [{ type: 'stone', w: 40, h: 98 }, { type: 'glass', w: 42, h: 52 }]),
    ],
  },

  // STAGE 7: Glass Pyramid
  {
    id: 7,
    name: 'Glass Pyramid',
    biome: 'sunset',
    shots: 5,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(302, [{ type: 'glass', w: 46, h: 58 }]),
      ...stackColumn(358, [{ type: 'crystal', w: 46, h: 58 }, { type: 'glass', w: 44, h: 56 }]),
      ...stackColumn(414, [{ type: 'tnt', w: 48, h: 58 }, { type: 'lightning', w: 48, h: 56 }, { type: 'crystal', w: 48, h: 54 }, { type: 'paint', w: 46, h: 58, paintColor: '#FF4D8D' }]),
      ...stackColumn(470, [{ type: 'crystal', w: 46, h: 58 }, { type: 'glass', w: 44, h: 56 }]),
      ...stackColumn(526, [{ type: 'glass', w: 46, h: 58 }]),
    ],
  },

  // STAGE 8: Bunker Core
  {
    id: 8,
    name: 'Bunker Core',
    biome: 'sunset',
    shots: 6,
    freeAmmo: ['mega'],
    blocks: [
      ...stackColumn(335, [{ type: 'stone', w: 46, h: 96 }, { type: 'stone', w: 46, h: 62 }]),
      ...stackColumn(415, [{ type: 'tnt', w: 52, h: 54 }, { type: 'crystal', w: 52, h: 54 }]),
      ...stackColumn(495, [{ type: 'stone', w: 46, h: 96 }, { type: 'stone', w: 46, h: 62 }]),
      beam('stone', 415, ARENA.groundY - 158, 210, 26),
      { type: 'lightning', x: 360, y: ARENA.groundY - 184 - 26, w: 48, h: 52 },
      { type: 'paint', x: 415, y: ARENA.groundY - 184 - 29, w: 46, h: 58, paintColor: '#32E875' },
      { type: 'lightning', x: 470, y: ARENA.groundY - 184 - 26, w: 48, h: 52 },
      { type: 'glass', x: 415, y: ARENA.groundY - 242 - 26, w: 48, h: 52 },
    ],
  },

  // STAGE 9: Arc Cascade
  {
    id: 9,
    name: 'Arc Cascade',
    biome: 'sunset',
    shots: 5,
    freeAmmo: [],
    blocks: [
      ...stackColumn(312, [{ type: 'lightning', w: 48, h: 52 }, { type: 'glass', w: 46, h: 56 }, { type: 'crystal', w: 46, h: 52 }]),
      ...stackColumn(380, [{ type: 'crystal', w: 48, h: 56 }, { type: 'lightning', w: 48, h: 52 }, { type: 'glass', w: 46, h: 52 }]),
      ...stackColumn(448, [{ type: 'tnt', w: 48, h: 52 }, { type: 'paint', w: 48, h: 60, paintColor: '#4CC9F0' }, { type: 'lightning', w: 48, h: 52 }]),
      ...stackColumn(516, [{ type: 'crystal', w: 48, h: 56 }, { type: 'glass', w: 46, h: 56 }, { type: 'crystal', w: 46, h: 52 }]),
    ],
  },

  // STAGE 10: Amber Pagoda
  {
    id: 10,
    name: 'Amber Pagoda',
    biome: 'sunset',
    shots: 6,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(335, [{ type: 'stone', w: 44, h: 82 }]),
      ...stackColumn(415, [{ type: 'tnt', w: 50, h: 52 }]),
      ...stackColumn(495, [{ type: 'stone', w: 44, h: 82 }]),
      beam('stone', 415, ARENA.groundY - 82, 206, 24),
      ...stackColumn(355, [{ type: 'crystal', w: 46, h: 56 }], ARENA.groundY - 106),
      ...stackColumn(415, [{ type: 'paint', w: 46, h: 56, paintColor: '#FFB82E' }], ARENA.groundY - 106),
      ...stackColumn(475, [{ type: 'crystal', w: 46, h: 56 }], ARENA.groundY - 106),
      beam('crystal', 415, ARENA.groundY - 162, 168, 24),
      ...stackColumn(382, [{ type: 'glass', w: 44, h: 52 }], ARENA.groundY - 186),
      ...stackColumn(448, [{ type: 'lightning', w: 46, h: 52 }], ARENA.groundY - 186),
      { type: 'crystal', x: 415, y: ARENA.groundY - 238 - 26, w: 52, h: 52 },
    ],
  },

  // STAGE 11: Splash Depot
  {
    id: 11,
    name: 'Splash Depot',
    biome: 'sunset',
    shots: 6,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(312, [{ type: 'paint', w: 48, h: 60, paintColor: '#FF4D8D' }, { type: 'paint', w: 48, h: 60, paintColor: '#FFB82E' }, { type: 'glass', w: 46, h: 50 }]),
      ...stackColumn(380, [{ type: 'stone', w: 44, h: 78 }, { type: 'tnt', w: 48, h: 52 }, { type: 'crystal', w: 48, h: 52 }]),
      ...stackColumn(448, [{ type: 'paint', w: 48, h: 60, paintColor: '#32E875' }, { type: 'lightning', w: 48, h: 52 }, { type: 'glass', w: 46, h: 50 }]),
      ...stackColumn(516, [{ type: 'stone', w: 44, h: 78 }, { type: 'paint', w: 48, h: 60, paintColor: '#B55CFF' }, { type: 'crystal', w: 48, h: 52 }]),
    ],
  },

  // STAGE 12: Solar Bastion
  {
    id: 12,
    name: 'Solar Bastion',
    biome: 'sunset',
    shots: 6,
    freeAmmo: ['mega'],
    blocks: [
      ...stackColumn(300, [{ type: 'stone', w: 42, h: 92 }, { type: 'glass', w: 44, h: 52 }, { type: 'crystal', w: 44, h: 52 }]),
      ...stackColumn(358, [{ type: 'tnt', w: 46, h: 50 }, { type: 'crystal', w: 46, h: 54 }, { type: 'glass', w: 44, h: 52 }]),
      ...stackColumn(416, [{ type: 'stone', w: 42, h: 92 }, { type: 'lightning', w: 46, h: 52 }, { type: 'tnt', w: 46, h: 50 }]),
      ...stackColumn(474, [{ type: 'paint', w: 46, h: 58, paintColor: '#FF4D8D' }, { type: 'crystal', w: 46, h: 54 }, { type: 'glass', w: 44, h: 52 }]),
      ...stackColumn(532, [{ type: 'stone', w: 42, h: 92 }, { type: 'crystal', w: 44, h: 52 }]),
    ],
  },

  // STAGE 13: Starlight Spires
  {
    id: 13,
    name: 'Starlight Spires',
    biome: 'twilight',
    shots: 7,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(335, [{ type: 'stone', w: 44, h: 82 }, { type: 'crystal', w: 46, h: 52 }, { type: 'glass', w: 44, h: 52 }, { type: 'lightning', w: 46, h: 48 }]),
      ...stackColumn(415, [{ type: 'tnt', w: 50, h: 52 }, { type: 'paint', w: 48, h: 60, paintColor: '#4CC9F0' }, { type: 'crystal', w: 50, h: 52 }, { type: 'glass', w: 46, h: 50 }]),
      ...stackColumn(495, [{ type: 'stone', w: 44, h: 82 }, { type: 'crystal', w: 46, h: 52 }, { type: 'glass', w: 44, h: 52 }, { type: 'lightning', w: 46, h: 48 }]),
    ],
  },

  // STAGE 14: Chain Reactor
  {
    id: 14,
    name: 'Chain Reactor',
    biome: 'twilight',
    shots: 5,
    freeAmmo: [],
    blocks: [
      ...stackColumn(312, [{ type: 'lightning', w: 48, h: 52 }, { type: 'crystal', w: 48, h: 52 }, { type: 'tnt', w: 48, h: 50 }]),
      ...stackColumn(380, [{ type: 'stone', w: 44, h: 80 }, { type: 'glass', w: 46, h: 52 }, { type: 'paint', w: 48, h: 58, paintColor: '#B55CFF' }]),
      ...stackColumn(448, [{ type: 'tnt', w: 48, h: 52 }, { type: 'lightning', w: 48, h: 52 }, { type: 'crystal', w: 48, h: 52 }]),
      ...stackColumn(516, [{ type: 'stone', w: 44, h: 80 }, { type: 'glass', w: 46, h: 52 }, { type: 'crystal', w: 48, h: 52 }]),
    ],
  },

  // STAGE 15: Nebula Vault
  {
    id: 15,
    name: 'Nebula Vault',
    biome: 'twilight',
    shots: 6,
    freeAmmo: ['mega'],
    blocks: [
      ...stackColumn(335, [{ type: 'stone', w: 46, h: 102 }]),
      ...stackColumn(415, [{ type: 'crystal', w: 50, h: 50 }, { type: 'tnt', w: 50, h: 52 }]),
      ...stackColumn(495, [{ type: 'stone', w: 46, h: 102 }]),
      beam('stone', 415, ARENA.groundY - 102, 210, 24),
      ...stackColumn(355, [{ type: 'lightning', w: 48, h: 52 }, { type: 'glass', w: 46, h: 52 }], ARENA.groundY - 126),
      ...stackColumn(415, [{ type: 'paint', w: 48, h: 58, paintColor: '#32E875' }, { type: 'crystal', w: 48, h: 52 }], ARENA.groundY - 126),
      ...stackColumn(475, [{ type: 'lightning', w: 48, h: 52 }, { type: 'glass', w: 46, h: 52 }], ARENA.groundY - 126),
    ],
  },

  // STAGE 16: Crystal Dominoes
  {
    id: 16,
    name: 'Crystal Dominoes',
    biome: 'twilight',
    shots: 6,
    freeAmmo: ['splitter'],
    blocks: [
      ...stackColumn(300, [{ type: 'glass', w: 40, h: 84 }, { type: 'crystal', w: 42, h: 50 }]),
      ...stackColumn(358, [{ type: 'crystal', w: 40, h: 92 }, { type: 'lightning', w: 44, h: 50 }]),
      ...stackColumn(416, [{ type: 'stone', w: 40, h: 100 }, { type: 'tnt', w: 46, h: 50 }]),
      ...stackColumn(474, [{ type: 'crystal', w: 40, h: 92 }, { type: 'paint', w: 44, h: 56, paintColor: '#FF4D8D' }]),
      ...stackColumn(532, [{ type: 'glass', w: 40, h: 84 }, { type: 'crystal', w: 42, h: 50 }]),
    ],
  },

  // STAGE 17: Astral Keep
  {
    id: 17,
    name: 'Astral Keep',
    biome: 'twilight',
    shots: 6,
    freeAmmo: ['mega', 'splitter'],
    blocks: [
      ...stackColumn(312, [{ type: 'stone', w: 44, h: 90 }, { type: 'lightning', w: 46, h: 52 }, { type: 'glass', w: 46, h: 52 }]),
      ...stackColumn(380, [{ type: 'tnt', w: 48, h: 52 }, { type: 'crystal', w: 48, h: 54 }, { type: 'paint', w: 48, h: 58, paintColor: '#FFB82E' }]),
      ...stackColumn(448, [{ type: 'tnt', w: 48, h: 52 }, { type: 'crystal', w: 48, h: 54 }, { type: 'paint', w: 48, h: 58, paintColor: '#4CC9F0' }]),
      ...stackColumn(516, [{ type: 'stone', w: 44, h: 90 }, { type: 'lightning', w: 46, h: 52 }, { type: 'glass', w: 46, h: 52 }]),
      beam('crystal', 414, ARENA.groundY - 194, 180, 24),
      { type: 'crystal', x: 414, y: ARENA.groundY - 218 - 28, w: 56, h: 56 },
    ],
  },

  // STAGE 18: Nova Citadel
  {
    id: 18,
    name: 'Nova Citadel',
    biome: 'twilight',
    shots: 7,
    freeAmmo: ['mega', 'splitter'],
    blocks: [
      ...stackColumn(300, [{ type: 'stone', w: 42, h: 92 }, { type: 'glass', w: 44, h: 52 }, { type: 'crystal', w: 44, h: 52 }]),
      ...stackColumn(358, [{ type: 'lightning', w: 46, h: 50 }, { type: 'tnt', w: 46, h: 50 }, { type: 'crystal', w: 46, h: 52 }, { type: 'glass', w: 42, h: 48 }]),
      ...stackColumn(416, [{ type: 'stone', w: 44, h: 92 }, { type: 'paint', w: 46, h: 58, paintColor: '#FF4D8D' }, { type: 'tnt', w: 46, h: 50 }, { type: 'crystal', w: 46, h: 52 }]),
      ...stackColumn(474, [{ type: 'lightning', w: 46, h: 50 }, { type: 'tnt', w: 46, h: 50 }, { type: 'crystal', w: 46, h: 52 }, { type: 'glass', w: 42, h: 48 }]),
      ...stackColumn(532, [{ type: 'stone', w: 42, h: 92 }, { type: 'glass', w: 44, h: 52 }, { type: 'crystal', w: 44, h: 52 }]),
    ],
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateEndlessWave(wave) {
  const rng = mulberry32(wave * 7919 + 1337);
  const biomeKeys = ['foundry', 'sunset', 'twilight'];
  const biome = biomeKeys[(wave - 1) % biomeKeys.length];
  const cols = Math.min(4, 3 + Math.floor((wave - 1) / 3));
  const spacing = cols >= 4 ? 68 : 76;
  const startX = 415 - ((cols - 1) * spacing) / 2;
  const blocks = [];

  for (let c = 0; c < cols; c++) {
    const x = Math.round(startX + c * spacing);
    const height = 2 + Math.floor(rng() * 2) + (wave >= 4 ? 1 : 0);
    const specs = [];
    for (let r = 0; r < Math.min(4, height); r++) {
      const roll = rng();
      let type = 'crystal';
      if (r === 0 && roll < 0.30) type = 'stone';
      else if (roll < 0.45) type = 'glass';
      else if (roll < 0.65) type = 'crystal';
      else if (roll < 0.78) type = 'paint';
      else if (roll < 0.90) type = 'lightning';
      else type = 'tnt';

      const w = 46;
      const h = type === 'stone' ? 74 : type === 'paint' ? 58 : 52;
      specs.push({
        type,
        w,
        h,
        paintColor: type === 'paint' ? PAINT_COLORS[Math.floor(rng() * PAINT_COLORS.length)] : undefined,
      });
    }
    blocks.push(...stackColumn(x, specs));
  }

  if (!blocks.some((b) => b.type === 'tnt' || b.type === 'lightning') && blocks.length > 0) {
    const idx = Math.floor(blocks.length / 2);
    blocks[idx].type = wave % 2 === 0 ? 'lightning' : 'tnt';
  }

  return {
    id: wave,
    name: `Wave ${wave}`,
    biome,
    shots: Math.min(7, 5 + Math.floor(wave / 4)),
    freeAmmo: wave % 3 === 0 ? ['splitter'] : wave % 5 === 0 ? ['mega'] : [],
    blocks,
  };
}
