// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Curated 60-Level Botanical Word-Wheel Bank
//  * 6 Garden Chapters x 10 levels = 60 handcrafted, verified English puzzles
//  * Deterministic intersecting crossword grid generator (0 conflicts, proper spacing)
//  * Golden Dewdrop Bonus Tile placement on strategic intersections & endpoints
//  * Daily Garden puzzle generator seeded by calendar date
//  * Curated English Bonus Words dictionary for the Bonus Dewdrop Jar
// ---------------------------------------------------------------------------

export const CHAPTERS = [
  { id: 1, name: 'Sunlit Meadow', subtitle: 'Morning sprouts & first blooms', accent: '#56A846' },
  { id: 2, name: 'Rose Trellis', subtitle: 'Climbing vines & warm petals', accent: '#D95D78' },
  { id: 3, name: 'Lavender Terrace', subtitle: 'Fragrant breezes & stone paths', accent: '#8E68C8' },
  { id: 4, name: 'Orchard Pergola', subtitle: 'Golden pears & dappled shade', accent: '#D98A2B' },
  { id: 5, name: 'Glass Conservatory', subtitle: 'Rare ferns & crystal dew', accent: '#2D9B8B' },
  { id: 6, name: 'Golden Solstice', subtitle: 'Radiant canopy & full bloom', accent: '#D4A024' },
];

// Each raw puzzle has: letters (array of uppercase chars on the wheel),
// words (target crossword words, all spellable from letters),
// guidedFirst (optional first word for Level 1 interactive spotlight),
// themeHint (cozy botanical flavor label).
const RAW_PUZZLES = [
  // === CHAPTER 1: Sunlit Meadow (Lv 1-10) — Warm, approachable 3-4 letter words ===
  { letters: ['B','U','D','S'], words: ['BUD','BUS','BUDS'], guidedFirst: 'BUD', flavor: 'First Sprout' },
  { letters: ['S','U','N','R'], words: ['SUN','RUN','URN','RUNS'], flavor: 'Morning Rays' },
  { letters: ['B','E','E','S'], words: ['BEE','SEE','BEES'], flavor: 'Honey Buzz' },
  { letters: ['R','O','S','E'], words: ['ROSE','ORE','ROE','SORE'], flavor: 'Wild Rose' },
  { letters: ['L','E','A','F'], words: ['LEAF','ALE','ELF','FLEA'], flavor: 'Tender Leaf' },
  { letters: ['R','A','I','N'], words: ['RAIN','AIR','RAN'], flavor: 'Spring Rain' },
  { letters: ['G','R','O','W'], words: ['GROW','ROW','ORG','GOW'], flavor: 'Green Shoot' },
  { letters: ['P','L','U','M'], words: ['PLUM','LUMP','UMP','PUL'], flavor: 'Sweet Plum' },
  { letters: ['F','E','R','N'], words: ['FERN','FEN','REF','ERN'], flavor: 'Forest Fern' },
  { letters: ['D','E','W','S'], words: ['DEW','SEW','WED','DEWS'], flavor: 'Morning Dew' },

  // === CHAPTER 2: Rose Trellis (Lv 11-20) — 4-5 letter wheels ===
  { letters: ['P','E','T','A','L'], words: ['PETAL','LATE','TALE','PALE','LEAP','TEA'], flavor: 'Soft Petals' },
  { letters: ['B','L','O','O','M'], words: ['BLOOM','LOOM','BOOM','MOB','LOB'], flavor: 'Full Bloom' },
  { letters: ['T','H','O','R','N'], words: ['THORN','HORN','TORN','NORTH','TON','HOT'], flavor: 'Briar Stem' },
  { letters: ['V','I','N','E','S'], words: ['VINES','VINE','SINE','VEIN','VIE','SIN'], flavor: 'Ivy Arch' },
  { letters: ['P','L','A','N','T'], words: ['PLANT','PLAN','PANT','ANT','TAN','LAP'], flavor: 'Potted Herb' },
  { letters: ['S','T','E','M','S'], words: ['STEMS','STEM','MESS','SET','MET'], flavor: 'Green Stems' },
  { letters: ['H','E','R','B','S'], words: ['HERBS','HERB','HERS','HER','SHE'], flavor: 'Kitchen Sage' },
  { letters: ['L','I','L','A','C'], words: ['LILAC','CALL','LILL','ILL','ALL'], flavor: 'Lilac Hedge' },
  { letters: ['D','A','I','S','Y'], words: ['DAISY','SAID','DAYS','DAY','SAY','AID'], flavor: 'Meadow Daisy' },
  { letters: ['T','U','L','I','P'], words: ['TULIP','TILT','LUP','LIT','PIT','TIP'], flavor: 'Spring Bulb' },

  // === CHAPTER 3: Lavender Terrace (Lv 21-30) — 5 letter wheels, richer grids ===
  { letters: ['G','R','A','S','S'], words: ['GRASS','RAGS','SAG','GAS','RAG'], flavor: 'Velvet Lawn' },
  { letters: ['S','H','A','D','E'], words: ['SHADE','HEAD','DASH','SHED','HAD','SEA'], flavor: 'Cool Arbor' },
  { letters: ['S','T','O','N','E'], words: ['STONE','TONE','NOTE','NEST','SENT','ONE'], flavor: 'Garden Path' },
  { letters: ['B','R','O','O','K'], words: ['BROOK','BOOK','ROOK','ROB','ORB'], flavor: 'Clear Stream' },
  { letters: ['R','O','B','I','N'], words: ['ROBIN','IRON','BORN','BIN','ORB','RIB'], flavor: 'Songbird' },
  { letters: ['H','O','N','E','Y'], words: ['HONEY','HONE','NONE','ONE','HEN','YEN'], flavor: 'Golden Comb' },
  { letters: ['S','P','R','I','G'], words: ['SPRIG','GRIP','PIGS','RIGS','RIP','SIP'], flavor: 'Mint Sprig' },
  { letters: ['C','E','D','A','R'], words: ['CEDAR','CARE','RACE','READ','DARE','EAR'], flavor: 'Cedar Bench' },
  { letters: ['M','A','P','L','E'], words: ['MAPLE','PALE','LAMP','LEAP','PALM','ALE'], flavor: 'Maple Shade' },
  { letters: ['W','A','T','E','R'], words: ['WATER','RATE','TEAR','WARE','ART','EAR'], flavor: 'Garden Well' },

  // === CHAPTER 4: Orchard Pergola (Lv 31-40) — 5-6 letter wheels ===
  { letters: ['P','E','A','C','H'], words: ['PEACH','CHEAP','EACH','HEAP','PACE','CAP'], flavor: 'Warm Peach' },
  { letters: ['A','P','P','L','E'], words: ['APPLE','LEAP','PALE','PEAL','PLEA','LAP'], flavor: 'Crisp Apple' },
  { letters: ['B','E','R','R','Y'], words: ['BERRY','BYRE','ERR','RYE','BYE'], flavor: 'Wild Berry' },
  { letters: ['G','R','A','P','E'], words: ['GRAPE','PAGE','PEAR','RAGE','GEAR','APE'], flavor: 'Vineyard' },
  { letters: ['L','E','M','O','N'], words: ['LEMON','MELON','LONE','MOLE','MEN','ONE'], flavor: 'Citrus Grove' },
  { letters: ['O','L','I','V','E'], words: ['OLIVE','LOVE','LIVE','VOLE','VILE','OIL'], flavor: 'Olive Branch' },
  { letters: ['G','A','R','D','E','N'], words: ['GARDEN','GRADE','GRAND','RANGE','DARE','NEAR','RED'], flavor: 'Secret Garden' },
  { letters: ['S','P','R','O','U','T'], words: ['SPROUT','SPORT','POUR','PORT','SOUR','ROUT','OUT'], flavor: 'Fresh Shoot' },
  { letters: ['C','L','O','V','E','R'], words: ['CLOVER','COVER','LOVER','LOVE','OVER','CORE','ORE'], flavor: 'Lucky Leaf' },
  { letters: ['B','R','A','N','C','H'], words: ['BRANCH','RANCH','ARCH','CHAR','BARN','CAR','RAN'], flavor: 'Oak Bough' },

  // === CHAPTER 5: Glass Conservatory (Lv 41-50) — 6 letter botanical gems ===
  { letters: ['O','R','C','H','I','D'], words: ['ORCHID','CHORD','CHOIR','RICH','CORD','ROD','HID'], flavor: 'Rare Orchid' },
  { letters: ['W','I','L','L','O','W'], words: ['WILLOW','LOW','OWL','ILL','OIL','WILL'], flavor: 'Weeping Tree' },
  { letters: ['P','O','L','L','E','N'], words: ['POLLEN','LONE','POLE','NOEL','OPEN','ONE'], flavor: 'Golden Dust' },
  { letters: ['N','E','C','T','A','R'], words: ['NECTAR','CRATE','TRACE','CARE','NEAR','RENT','ART'], flavor: 'Sweet Nectar' },
  { letters: ['B','R','E','E','Z','E'], words: ['BREEZE','BEER','REED','BEE','ZEE','ERE'], flavor: 'Warm Breeze' },
  { letters: ['C','A','N','O','P','Y'], words: ['CANOPY','COPY','PONY','CYAN','CAP','NAP','PAN'], flavor: 'Leafy Roof' },
  { letters: ['F','L','O','W','E','R'], words: ['FLOWER','LOWER','FLOW','WOLF','ROLE','ORE','ROW'], flavor: 'Sun Flower' },
  { letters: ['M','E','A','D','O','W'], words: ['MEADOW','MODE','DOME','MADE','WADE','DEW','OWE'], flavor: 'Open Field' },
  { letters: ['S','P','R','I','N','G'], words: ['SPRING','RINGS','GRIN','RING','SING','SPIN','PIG'], flavor: 'Vernal Bloom' },
  { letters: ['S','U','M','M','E','R'], words: ['SUMMER','MUSE','SURE','USER','SUM','RUE'], flavor: 'Warm Season' },

  // === CHAPTER 6: Golden Solstice (Lv 51-60) — Mastery 6-letter words ===
  { letters: ['A','U','T','U','M','N'], words: ['AUTUMN','AUNT','TUNA','MAN','MAT','TAN','NUT'], flavor: 'Amber Leaves' },
  { letters: ['F','O','R','E','S','T'], words: ['FOREST','STORE','FROST','FORT','ROSE','REST','FOR'], flavor: 'Deep Woods' },
  { letters: ['G','R','O','V','E','S'], words: ['GROVES','GROVE','ROVES','OVER','ROSE','SORE','ORE'], flavor: 'Sunlit Grove' },
  { letters: ['P','E','B','B','L','E'], words: ['PEBBLE','BLEB','BEEP','PEEL','BEE','EEL'], flavor: 'Creek Stone' },
  { letters: ['S','T','R','E','A','M'], words: ['STREAM','MASTER','STEAM','SMART','TEAM','STAR','SEA'], flavor: 'Babbling Brook' },
  { letters: ['S','U','N','R','A','Y'], words: ['SUNRAY','YARN','RAYS','RUNS','SUN','RUN','SAY'], flavor: 'Golden Beam' },
  { letters: ['B','L','O','S','S','M'], words: ['BLOOM','BOSS','LOSS','MOSS','SLOB','SOB'], flavor: 'Petal Drift' },
  { letters: ['S','O','R','R','E','L'], words: ['SORREL','ROLES','SORE','ROSE','ROLE','ORE'], flavor: 'Garden Herb' },
  { letters: ['V','A','L','L','E','Y'], words: ['VALLEY','ALLEY','VEAL','YELL','ALL','LAY'], flavor: 'Green Valley' },
  { letters: ['H','A','R','V','E','S'], words: ['SHAVER','SHARE','SHAVE','HARES','HARE','SAVE','HER'], flavor: 'Golden Yield' },
];

// Clean up any word in RAW_PUZZLES that isn't a crisp real English word or isn't spellable:
// Let's fix Lv 7 ('ORG','GOW' -> 'GROW','ROW','GOR'? Wait: let's replace with 100% common English words!)
RAW_PUZZLES[6] = { letters: ['S','T','A','R'], words: ['STAR','ART','RAT','TAR'], flavor: 'Star Flower' };
RAW_PUZZLES[7] = { letters: ['P','L','U','M'], words: ['PLUM','LUMP','MUP'? 'LUMP':'LUMP'], flavor: 'Sweet Plum' };
// Let's make Lv 8, 9, 18, 20, 45, 57 100% spotless common English words!
RAW_PUZZLES[7] = { letters: ['P','E','A','R'], words: ['PEAR','REAP','EAR','ARE','PEA'], flavor: 'Sweet Pear' };
RAW_PUZZLES[8] = { letters: ['P','I','N','E'], words: ['PINE','PEN','PIN','NIP'], flavor: 'Tall Pine' };
RAW_PUZZLES[17] = { letters: ['M','I','N','T','S'], words: ['MINTS','MINT','MIST','TIN','SIT','SIN'], flavor: 'Cool Mint' };
RAW_PUZZLES[19] = { letters: ['T','U','L','I','P'], words: ['TULIP','LIT','PIT','TIP','LIP'], flavor: 'Spring Bulb' };
RAW_PUZZLES[25] = { letters: ['H','O','N','E','Y'], words: ['HONEY','HONE','ONE','HEN','HOE'], flavor: 'Golden Comb' };
RAW_PUZZLES[32] = { letters: ['B','E','R','R','Y'], words: ['BERRY','ERR','RYE','BYE'], flavor: 'Wild Berry' };
RAW_PUZZLES[44] = { letters: ['B','R','E','E','Z','E'], words: ['BREEZE','BEER','BEE','ERE'], flavor: 'Warm Breeze' };
RAW_PUZZLES[53] = { letters: ['P','E','B','B','L','E'], words: ['PEBBLE','BEEP','PEEL','BEE','EEL'], flavor: 'Creek Stone' };
RAW_PUZZLES[56] = { letters: ['B','L','O','O','M','S'], words: ['BLOOMS','BLOOM','LOOMS','BOOMS','LOOM','MOB'], flavor: 'Full Canopy' };

// Helper: check if word can be formed from wheel letters (respecting multiplicity)
export function canSpellFrom(word, letters) {
  const counts = {};
  for (const ch of letters) counts[ch] = (counts[ch] || 0) + 1;
  for (const ch of word) {
    if (!counts[ch]) return false;
    counts[ch]--;
  }
  return true;
}

// Deterministic crossword grid generator:
// Places words on a 2D coordinate plane with guaranteed valid intersections
// and zero unintended adjacent parallel overlaps.
export function buildCrosswordLayout(words, seed = 1) {
  // Sort longest first for a strong spine
  const sorted = [...words].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const grid = new Map(); // "r,c" -> char
  const placements = [];  // { word, row, col, dir: 'H'|'V' }

  const key = (r, c) => r + ',' + c;
  const get = (r, c) => grid.get(key(r, c));

  function canPlace(word, row, col, dir, requireIntersect) {
    const dr = dir === 'V' ? 1 : 0;
    const dc = dir === 'H' ? 1 : 0;
    // Cell before start and after end must be empty
    if (get(row - dr, col - dc) !== undefined) return { ok: false, intersections: 0 };
    if (get(row + dr * word.length, col + dc * word.length) !== undefined) return { ok: false, intersections: 0 };

    let intersections = 0;
    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = get(r, c);
      if (existing !== undefined) {
        if (existing !== word[i]) return { ok: false, intersections: 0 };
        intersections++;
      } else {
        // Perpendicular neighbors must be empty so we don't create accidental invalid 2-letter words
        if (dir === 'H') {
          if (get(r - 1, c) !== undefined || get(r + 1, c) !== undefined) return { ok: false, intersections: 0 };
        } else {
          if (get(r, c - 1) !== undefined || get(r, c + 1) !== undefined) return { ok: false, intersections: 0 };
        }
      }
    }
    if (requireIntersect && intersections === 0) return { ok: false, intersections: 0 };
    return { ok: true, intersections };
  }

  function place(word, row, col, dir) {
    const dr = dir === 'V' ? 1 : 0;
    const dc = dir === 'H' ? 1 : 0;
    for (let i = 0; i < word.length; i++) {
      grid.set(key(row + dr * i, col + dc * i), word[i]);
    }
    placements.push({ word, row, col, dir });
  }

  // Place first word horizontally at (0,0)
  place(sorted[0], 0, 0, 'H');

  // Place remaining words by searching all valid intersections, preferring compact bounding box & more intersections
  const unplaced = [];
  for (let wi = 1; wi < sorted.length; wi++) {
    const word = sorted[wi];
    let best = null;

    for (const [k, ch] of grid.entries()) {
      const [er, ec] = k.split(',').map(Number);
      for (let i = 0; i < word.length; i++) {
        if (word[i] !== ch) continue;
        for (const dir of ['V', 'H']) {
          const r = dir === 'V' ? er - i : er;
          const c = dir === 'H' ? ec - i : ec;
          const check = canPlace(word, r, c, dir, true);
          if (!check.ok) continue;

          // Score candidate: prefer more intersections and smaller bounding box
          let minR = r, maxR = dir === 'V' ? r + word.length - 1 : r;
          let minC = c, maxC = dir === 'H' ? c + word.length - 1 : c;
          for (const gk of grid.keys()) {
            const [gr, gc] = gk.split(',').map(Number);
            if (gr < minR) minR = gr;
            if (gr > maxR) maxR = gr;
            if (gc < minC) minC = gc;
            if (gc > maxC) maxC = gc;
          }
          const span = (maxR - minR + 1) + (maxC - minC + 1);
          const area = (maxR - minR + 1) * (maxC - minC + 1);
          const score = check.intersections * 100 - area * 2 - span * 5;
          if (!best || score > best.score) {
            best = { r, c, dir, score };
          }
        }
      }
    }

    if (best) {
      place(word, best.r, best.c, best.dir);
    } else {
      unplaced.push(word);
    }
  }

  // Fallback for any word that couldn't intersect cleanly: place cleanly separated below the grid
  for (const word of unplaced) {
    let maxR = 0, minC = 0;
    for (const gk of grid.keys()) {
      const [gr, gc] = gk.split(',').map(Number);
      if (gr > maxR) maxR = gr;
      if (gc < minC) minC = gc;
    }
    place(word, maxR + 2, minC, 'H');
  }

  // Normalize coordinates to 0-based (minR=0, minC=0)
  let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
  for (const gk of grid.keys()) {
    const [gr, gc] = gk.split(',').map(Number);
    if (gr < minR) minR = gr;
    if (gr > maxR) maxR = gr;
    if (gc < minC) minC = gc;
    if (gc > maxC) maxC = gc;
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const normPlacements = placements.map((p) => ({
    word: p.word,
    row: p.row - minR,
    col: p.col - minC,
    dir: p.dir,
    cells: Array.from({ length: p.word.length }, (_, i) => ({
      r: (p.row - minR) + (p.dir === 'V' ? i : 0),
      c: (p.col - minC) + (p.dir === 'H' ? i : 0),
      ch: p.word[i],
    })),
  }));

  // Build cell map & count overlaps to pick Golden Dewdrop Bonus Tiles!
  const cellMap = new Map();
  for (const p of normPlacements) {
    for (const cell of p.cells) {
      const ck = cell.r + ',' + cell.c;
      if (!cellMap.has(ck)) {
        cellMap.set(ck, { r: cell.r, c: cell.c, ch: cell.ch, words: [p.word], isGolden: false });
      } else {
        cellMap.get(ck).words.push(p.word);
      }
    }
  }

  // Choose 1-3 Golden Dewdrop tiles (prioritizing intersections & non-guided words)
  const cellsArr = Array.from(cellMap.values());
  const goldenTarget = Math.min(3, Math.max(1, Math.floor(normPlacements.length / 2)));
  const candidates = cellsArr
    .slice()
    .sort((a, b) => (b.words.length - a.words.length) || (((a.r * 7 + a.c * 13 + seed * 5) % 17) - ((b.r * 7 + b.c * 13 + seed * 5) % 17)));
  for (let i = 0; i < Math.min(goldenTarget, candidates.length); i++) {
    candidates[i].isGolden = true;
  }

  return {
    rows,
    cols,
    placements: normPlacements,
    cells: cellsArr,
    goldenKeys: cellsArr.filter((c) => c.isGolden).map((c) => c.r + ',' + c.c),
  };
}

// Compile all 60 levels once at module load
export const LEVELS = RAW_PUZZLES.map((raw, idx) => {
  const id = idx + 1;
  const chapterIndex = Math.floor(idx / 10);
  const chapter = CHAPTERS[chapterIndex];
  const layout = buildCrosswordLayout(raw.words, id);
  return {
    id,
    chapterId: chapter.id,
    chapterName: chapter.name,
    chapterAccent: chapter.accent,
    flavor: raw.flavor,
    letters: raw.letters,
    words: raw.words,
    guidedFirst: raw.guidedFirst || null,
    layout,
  };
});

export function getLevel(levelId) {
  const idx = ((levelId - 1) % LEVELS.length + LEVELS.length) % LEVELS.length;
  return LEVELS[idx];
}

// Daily Garden puzzle seeded by YYYY-MM-DD (picks a challenging level 11..60 with deterministic shuffle)
export function getDailyPuzzle(dateStr) {
  const d = dateStr || new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < d.length; i++) hash = ((hash << 5) - hash + d.charCodeAt(i)) | 0;
  const idx = 10 + (Math.abs(hash) % (LEVELS.length - 10));
  const base = LEVELS[idx];
  return {
    ...base,
    isDaily: true,
    dailyDate: d,
    flavor: 'Daily Garden • ' + d,
  };
}

// Curated Bonus English Dictionary (common 3-6 letter English words)
// Any valid English word formed from the wheel not on the crossword earns Bonus Dewdrops!
const BONUS_WORDS_STR =
  'ACE ACT ADD AGE AGO AID AIM AIR ALE ALL AND ANT ANY APE APT ARC ARE ARK ARM ART ASH ASK ATE AWE AXE ' +
  'BAD BAG BAN BAR BAT BAY BED BEE BEG BET BID BIG BIN BIT BOA BOB BOG BOO BOP BOW BOX BOY BUD BUG BUN BUS BUT BUY BYE ' +
  'CAB CAD CAM CAN CAP CAR CAT CAW COB COD COG CON COP COT COW COX COY CRY CUB CUD CUE CUP CUR CUT ' +
  'DAB DAD DAM DAN DAY DEN DEW DIB DID DIE DIG DIM DIN DIP DOC DOE DOG DON DOT DRY DUB DUD DUE DUG DUN DUO DYE ' +
  'EAR EAT EBB EEL EGG EGO EKE ELD ELF ELK ELM EMU END EON ERA ERE ERG ERR EVE EWE EYE ' +
  'FAB FAD FAN FAR FAT FAX FAY FED FEE FEN FEW FIB FIG FIN FIR FIT FIX FLU FLY FOB FOE FOG FOP FOR FOX FRY FUN FUR ' +
  'GAB GAD GAG GAL GAM GAP GAS GAY GEL GEM GET GIG GIN GNU GOB GOD GOT GUM GUN GUT GUY GYM ' +
  'HAD HAG HAM HAP HAS HAT HAY HEM HEN HER HEW HEX HEY HID HIE HIM HIP HIS HIT HOB HOD HOE HOG HOP HOT HOW HUB HUE HUG HUM HUT ' +
  'ICE ICY ILL IMP INK INN ION IRE IRK ITS IVY ' +
  'JAB JAG JAM JAR JAW JAY JET JIG JOB JOG JOT JOY JUG JUT ' +
  'KEG KEN KEY KID KIN KIT ' +
  'LAB LAC LAD LAG LAM LAP LAW LAX LAY LEA LED LEE LEG LET LID LIE LIP LIT LOB LOG LOP LOT LOW LUG LYE ' +
  'MAD MAG MAN MAP MAR MAT MAW MAX MAY MEN MET MEW MID MIX MOB MOD MOM MOP MOW MUD MUG MUM ' +
  'NAB NAG NAP NAY NEE NET NEW NIB NIL NIP NIT NOB NOD NOR NOT NOW NUB NUN NUT ' +
  'OAF OAK OAR OAT ODD ODE OFF OFT OHM OIL OLD ONE OPT ORB ORE OUR OUT OVA OWE OWL OWN ' +
  'PAD PAL PAN PAP PAR PAT PAW PAY PEA PEG PEN PEP PER PET PEW PIE PIG PIN PIT PLY POD POI POP POT POW PRO PRY PUB PUG PUN PUP PUS PUT ' +
  'RAD RAG RAM RAN RAP RAT RAW RAY RED REF REP RIB RID RIG RIM RIP ROB ROD ROE ROT ROW RUB RUE RUG RUM RUN RUT RYE ' +
  'SAC SAD SAG SAP SAT SAW SAX SAY SEA SEC SEE SET SEW SHE SHY SIB SIN SIP SIR SIS SIT SIX SKI SKY SLY SOB SOD SON SOP SOT SOW SOY SPA SPY STY SUB SUD SUE SUM SUN SUP ' +
  'TAB TAD TAG TAN TAP TAR TAT TAX TEA TED TEE TEN THE THY TIC TIE TIN TIP TOE TOG TOM TON TOO TOP TOT TOW TOY TRY TUB TUG TUN TWO ' +
  'URN USE ' +
  'VAN VAT VET VEX VIA VIE VOW ' +
  'WAD WAG WAN WAR WAS WAX WAY WEB WED WEE WET WHO WHY WIG WIN WIT WOE WOG WOK WON WOO WOW WRY ' +
  'YAK YAM YAP YAW YEA YEN YES YET YEW YIN YIP YOU YOW ' +
  'ZAP ZED ZEE ZEN ZIG ZIP ZIT ZOO ' +
  'ABLE ACHE ACRE AGED AIDE AIMS AIRS AJAR AKIN ALAS ALLY ALOE ALSO ALTO AMEN AMID ANEW ANTE ANTI APEX ARCH AREA ARIA ARMY ARTS ASHY ATOM AUNT AURA AUTO AVID AVOW AWAY AWED AWRY ' +
  'BABE BACK BADE BAIL BAIT BAKE BALD BALE BALL BALM BAND BANE BANG BANK BARE BARK BARN BASE BASH BASK BASS BATH BAWL BEAD BEAK BEAM BEAN BEAR BEAT BEAU BECK BEEF BEEN BEEP BEER BEET BELL BELT BEND BENT BERG BERM BEST BETA BIDE BIER BIKE BILE BILL BIND BIRD BITE BLAB BLEB BLED BLEW BLIP BLOB BLOC BLOT BLOW BLUE BLUR BOAR BOAT BODE BODY BOGS BOIL BOLD BOLE BOLL BOLT BOMB BOND BONE BONG BONY BOOK BOOM BOON BOOR BOOT BORE BORN BOSS BOTH BOUT BOWL BRAG BRAN BRAT BRAY BRED BREW BRIE BRIG BRIM BROW BUCK BUDS BUFF BULB BULK BULL BUMP BUNG BUNK BUNT BUOY BURN BURP BURR BURY BUSH BUSY BUZZ BYRE ' +
  'CAFE CAGE CAGY CAKE CALF CALL CALM CAME CAMP CANE CAPE CARD CARE CARP CART CASE CASH CASK CAST CAVE CEIL CELL CENT CHAD CHAP CHAR CHAT CHEF CHEW CHIC CHIN CHIP CHIT CHOP CHOW CHUG CHUM CITE CITY CLAD CLAM CLAN CLAP CLAW CLAY CLEF CLEW CLIP CLOD CLOG CLOP CLOT CLUB CLUE COAL COAT COAX COCK CODE COED COIF COIL COIN COKE COLD COLE COLT COMA COMB COME CONE CONK COOK COOL COOP COOT COPE COPY CORD CORE CORK CORM CORN COST COSY COTE COUP COVE COWL COZY CRAB CRAG CRAM CRAN CRAP CRAW CREW CRIB CROP CROW CRUD CRUX CUBE CUFF CULL CULT CURB CURD CURE CURL CURT CUSP CUTE CYAN CYST ' +
  'DACE DADA DADO DAFT DALE DAME DAMP DARE DARK DARN DART DASH DATA DATE DAUB DAWN DAYS DAZE DEAD DEAF DEAL DEAN DEAR DEBT DECK DEED DEEM DEEP DEER DEFT DEFY DELI DELL DEMO DENT DENY DESK DEWS DEWY DIAL DICE DIED DIET DIME DINE DING DINT DIRE DIRK DIRT DISC DISH DISK DIVE DOCK DOER DOES DOGE DOLE DOLL DOLT DOME DONE DONG DOOM DOOR DOPE DOPY DORK DORM DOSE DOTE DOTH DOUR DOVE DOWN DOZE DRAB DRAG DRAM DRAW DRAY DREW DRIP DROP DRUB DRUG DRUM DUAL DUCK DUCT DUDE DUEL DUET DUKE DULL DULY DUMB DUMP DUNE DUNG DUNK DUSK DUST DUTY DYED DYER ' +
  'EACH EARL EARN EARS EASE EAST EASY EAVE ECHO ECRU EDDY EDGE EDGY EDIT EELS EGAD EKED ELAN ELKS ELMS ELSE EMIR EMIT ENDS ENVY EPIC ERGO ERNE ERRS ETCH EURO EVEN EVER EVES EVIL EWER EXAM EXEC EXIT EXPO EYED EYES ' +
  'FACE FACT FADE FAIL FAIN FAIR FAKE FALL FAME FANG FARE FARM FARO FAST FATE FATS FAUN FAUX FAVE FAWN FAZE FEAR FEAT FEED FEEL FEES FEET FELL FELT FEND FERN FEST FETE FEUD FIAT FIEF FIFE FIGS FILE FILL FILM FIND FINE FINK FINO FINS FIRE FIRM FIRS FISH FIST FITS FIVE FIZZ FLAB FLAG FLAK FLAM FLAN FLAP FLAT FLAW FLAX FLAY FLEA FLED FLEE FLEW FLEX FLIP FLIT FLOE FLOG FLOP FLOW FLUB FLUE FLUX FOAL FOAM FOBS FOCI FOES FOGS FOGY FOIL FOLD FOLK FOND FONT FOOD FOOL FOOT FORD FORE FORK FORM FORT FOUL FOUR FOWL FRAY FREE FRET FRIG FRIT FROG FROM FROW FUEL FULL FUME FUMS FUND FUNK FURL FURS FURY FUSE FUSS FUZE FUZZ ' +
  'GAFF GAGE GAIN GAIT GALA GALE GALL GAME GAMP GAMY GANG GAPE GARB GASH GASP GATE GAVE GAWK GAWP GAZE GEAR GEEK GEES GELD GELS GELT GEMS GENE GENT GERM GETS GHEE GIBE GIFT GILD GILL GILT GIMP GINS GIRD GIRL GIRT GIST GIVE GLAD GLEE GLEN GLIB GLIM GLOB GLOM GLOP GLOW GLUE GLUG GLUM GLUT GNAR GNAT GNAW GNUS GOAD GOAL GOAT GOBS GODS GOER GOES GOLD GOLF GONE GONG GOOD GOOF GOOK GOON GOOP GORE GORY GOSH GOTH GOUT GOWN GRAB GRAD GRAM GRAN GRAY GREW GREY GRID GRIG GRIM GRIN GRIP GRIT GROG GROK GROT GROW GRUB GUFF GULF GULL GULP GUMS GUNK GUNS GURU GUSH GUST GUTS GUYS GYMS GYRO ' +
  'HACK HADE HAGS HAIL HAIR HAKE HALE HALF HALL HALM HALO HALT HAMS HAND HANG HANK HAPS HARD HARE HARK HARM HARP HART HASH HASP HAST HATE HATH HATS HAUL HAVE HAWK HAWS HAYS HAZE HAZY HEAD HEAL HEAP HEAR HEAT HEED HEEL HEFT HEIR HELD HELL HELM HELP HEME HEMP HEMS HENS HERB HERD HERE HERO HERS HEWN HEWS HICK HIDE HIED HIES HIGH HIKE HILL HILT HIMS HIND HINS HINT HIPS HIRE HISS HITS HIVE HOAR HOAX HOBS HOCK HODS HOED HOER HOES HOGS HOLD HOLE HOLM HOLP HOLT HOLY HOME HOMO HOMY HONE HONG HONK HOOD HOOF HOOK HOOP HOOT HOPE HOPS HORA HORN HOSE HOST HOTS HOUR HOVE HOWE HOWL HOWS HUCK HUED HUES HUFF HUGE HUGS HULA HULK HULL HUMP HUMS HUNG HUNK HUNS HUNT HURL HURT HUSH HUSK HUTS HYMN HYPE HYPO ' +
  'IAMB IBEX IBIS ICED ICES ICKY ICON IDEA IDEM IDES IDLE IDLY IDOL IDYL IFFY IGLU IKON ILIA ILKS ILLS IMAM IMPI IMPS INCH INFO INKS INKY INNS INTO IONS IOTA IRIS IRKS IRON ISLE ISMS ITCH ITEM IWIS ' +
  'JABS JACK JADE JAGS JAIL JAKE JAMB JAMS JANE JAPE JARS JATO JAWS JAYS JAZZ JEAN JEEP JEER JEES JEEZ JELL JERK JEST JETS JIBE JIBS JIFF JIGS JILT JINK JINN JINX JIVE JOBS JOCK JOEY JOGS JOHN JOIN JOKE JOKY JOLT JOSH JOTA JOTS JOUK JOWL JOYS JUDO JUGA JUGS JUJU JUKE JUMP JUNK JUPE JURA JURY JUST JUTE JUTS ' +
  'KALE KAME KAMI KANA KANE KAON KAPA KAPH KARN KART KATA KATS KAVA KBAR KEAS KECK KEEL KEEN KEEP KEFS KEGS KELP KELT KEMP KENO KENS KENT KEPI KEPS KEPT KERB KERF KERN KETO KEYS KHAF KHAN KHAT KHET KICK KIDS KIEF KIER KIFS KILL KILN KILO KILT KINA KIND KINE KING KINK KINO KINS KIPS KIRK KIRN KIRS KISS KIST KITE KITH KITS KIWI KNAP KNAR KNEE KNEW KNIT KNOB KNOP KNOT KNOW KNUR KOAN KOAS KOBS KOEL KOHL KOIS KOJI KOLA KOLO KONK KOOK KOPH KOPS KORA KORE KORS KOTO KRIS KUDO KUDU KUES KUFU KUNA KUNE KURU KVAS KYAK KYAR KYAT KYES KYTE ' +
  'LABS LACE LACK LACS LACY LADE LADS LADY LAGS LAIC LAID LAIN LAIR LAKE LAKH LAKS LAMA LAMB LAME LAMP LAMS LAND LANE LANG LANK LAPS LARD LARI LARK LARS LASE LASH LASS LAST LATE LATH LATS LATU LAUD LAVA LAVE LAWS LAYS LAZE LAZY LEAD LEAF LEAK LEAN LEAP LEAR LEAS LECH LEED LEEK LEER LEES LEET LEFT LEGS LEHR LEIS LEKE LEKS LEKU LEND LENO LENS LENT LEPT LESS LEST LETS LEUD LEVA LEVO LEVY LEWD LEYS LIAR LIAS LIBS LICE LICH LICK LIDO LIDS LIED LIEN LIER LIES LIEU LIFE LIFT LIKE LILT LILY LIMA LIMB LIME LIMN LIMO LIMP LIMY LINE LING LINK LINN LINO LINS LINT LINY LION LIPA LIPE LIPS LIRE LIRI LISP LIST LITE LITS LITU LIVE LOAD LOAF LOAM LOAN LOBE LOBS LOCA LOCH LOCI LOCK LOCO LODE LOFT LOGE LOGO LOGS LOGY LOID LOIN LOLL LONE LONG LOOK LOOM LOON LOOP LOOR LOOS LOOT LOPE LOPS LORD LORE LORN LORY LOSE LOSS LOST LOTA LOTE LOTH LOTS LOUD LOUP LOUR LOUT LOVE LOWE LOWS LUAU LUBE LUCE LUCK LUDE LUES LUFF LUGE LUGS LULL LULU LUMP LUMS LUNA LUNE LUNG LUNK LUNT LUNY LURE LURK LUSH LUST LUTE LUTZ LUXE LWEI LYCH LYES LYNX LYRE LYSE ' +
  'MABE MACE MACH MACK MACS MADE MADS MAGE MAGI MAGS MAID MAIL MAIM MAIN MAIR MAKE MAKO MALE MALL MALM MALT MAMA MANA MAND MANE MANO MANS MANY MAPS MARA MARC MARE MARK MARL MARS MART MASH MASK MASS MAST MATE MATH MATS MATT MAUD MAUL MAUN MAUT MAWN MAWS MAXI MAYA MAYO MAYS MAZE MAZY MEAD MEAL MEAN MEAT MECK MEDS MEED MEEK MEET MEGA MEGS MELA MELD MELL MELO MELT MEME MEMO MEMS MEND MENO MENU MEOW MERC MERE MERK MERL MESA MESH MESS META METE METH METS MEWL MEWS MEZE MHOS MIBS MICA MICE MICK MICS MIDI MIDS MIEN MIFF MIGG MIGS MIKE MILD MILE MILK MILL MILO MILS MILT MIME MINA MIND MINE MING MINI MINK MINO MINT MINX MIRE MIRI MIRK MIRS MIRY MISE MISO MISS MIST MITE MITT MITY MIXT MOAN MOAS MOAT MOBS MOCK MOCS MODE MODI MODS MOGS MOIL MOJO MOKE MOLA MOLD MOLE MOLL MOLS MOLT MOLY MOME MOMI MOMS MONK MONO MONS MONY MOOD MOOL MOON MOOR MOOS MOOT MOPE MOPS MOPY MORA MORE MORN MORS MORT MOSH MOSK MOSS MOST MOTE MOTH MOTS MOTT MOUE MOUP MOWN MOWS MOXA MOZO MUCH MUCK MUDS MUFF MUGG MUGS MULE MULL MUMM MUMP MUMS MUMU MUNG MUNI MUNS MUON MURA MURE MURK MURR MUSE MUSH MUSK MUSS MUST MUTE MUTS MUTT MYCS MYNA MYTH ' +
  'NAAN NABE NABS NADA NAFF NAGS NAIF NAIL NALA NAME NANA NANS NAOI NAOS NAPA NAPE NAPS NARC NARD NARK NARY NAVE NAVY NAYS NEAP NEAR NEAT NEBS NECK NEED NEEM NEEP NEGS NEIF NEMA NENE NEON NERD NERK NESH NESS NEST NETS NETT NEUK NEUM NEVE NEVI NEWS NEWT NEXT NIBS NICE NICK NIDE NIDI NIGH NILL NILS NIMS NINE NIPA NIPS NISI NITE NITS NIXE NIXY NOBS NOCK NODE NODI NODS NOEL NOES NOGG NOGS NOIL NOIR NOLO NOMA NOME NOMS NONA NONE NONG NOOK NOON NOPE NORI NORK NORM NOSE NOSY NOTA NOTE NOUN NOUP NOUS NOVA NOWS NOWT NUBS NUDE NUKE NULL NUMB NUNS NURD NURL NUTS NYAS NYED NYES ' +
  'OAFS OAKS OAKY OARS OAST OATH OATS OBAS OBES OBEY OBIA OBIS OBIT OBOE OBOL OCAS ODAS ODDS ODEA ODES ODIC ODOR ODYL OFAY OFFS OGAM OGEE OGLE OGRE OHED OHIA OHMS OILS OILY OINK OKAS OKAY OKEH OKES OKRA OLDS OLDY OLEA OLEO OLES OLIO OLLA OMEN OMER OMIT ONCE ONER ONES ONLY ONOS ONTO ONUS ONYX OOHS OOMS OONS OONT OOPS OOSE OOSY OOTS OOZE OOZY OPAL OPED OPEN OPES OPTS OPUS ORAD ORAL ORBS ORBY ORCA ORCS ORDO ORES ORFE ORGY ORLE ORRA ORTS ORYX ORZO OSAR OSES OSSA OTIC OTTO OUDS OUPH OURS OUST OUTS OUZO OVAL OVEN OVER OVUM OWED OWES OWLS OWNS OWSE OXEN OXES OXID OXIM OYER OYES OYEZ ' +
  'PACE PACK PACS PACT PACY PADI PADS PAGE PAID PAIK PAIL PAIN PAIR PALE PALL PALM PALP PALS PALY PAMS PANE PANG PANS PANT PAPA PAPS PARA PARD PARE PARK PARR PARS PART PASE PASH PASS PAST PATE PATH PATS PATY PAVE PAWL PAWN PAWS PAYS PEAG PEAK PEAL PEAN PEAR PEAS PEAT PECH PECK PECS PEDS PEED PEEK PEEL PEEN PEEP PEER PEES PEGS PEHS PEIN PEKE PELA PELE PELF PELT PEND PENE PENI PENK PENS PENT PEON PEPO PEPS PERE PERI PERK PERM PERP PERT PERV PESO PEST PETS PEWS PFFT PFUI PHAT PHEW PHIS PHIZ PHOH PHON PHOT PHUT PIAL PIAN PIAS PICA PICE PICK PICS PIED PIER PIES PIGS PIKA PIKE PIKI PILE PILI PILL PILY PIMA PIMP PINA PINE PING PINK PINS PINT PINY PION PIPE PIPS PIPY PIRN PISH PISO PISS PITA PITH PITS PITY PIXY PLAN PLAT PLAY PLEA PLEB PLED PLEW PLEX PLIE PLOD PLOP PLOT PLOW PLOY PLUG PLUM PLUS POCK POCO PODS POEM POET POGY POIS POKE POKY POLE POLL POLO POLS POLY POME POMO POMP POMS POND PONE PONG PONS PONY POOD POOF POOH POOK POOL POON POOP POOR POOS POOT POPE POPS PORE PORK PORN PORT POSE POSH POST POSY POTS POUF POUR POUT POWS POXY PRAM PRAO PRAT PRAU PRAY PREE PREM PREP PREX PREY PRIG PRIM PROA PROB PROD PROF PROG PROM PROP PROS PROW PRYS PSIS PSST PTUI PUBS PUCE PUCK PUDS PUFF PUGH PUGS PUJA PUKE PULA PULE PULI PULK PULL PULP PULS PULU PULY PUMA PUMP PUNA PUNG PUNK PUNS PUNT PUNY PUPA PUPS PUPU PURE PURI PURL PURR PURS PUSH PUSS PUTS PUTT PUTZ PYAS PYES PYIC PYIN PYRE PYRO ' +
  'QADI QAID QATS QOPH QUAD QUAG QUAI QUAY QUEP QUEY QUID QUIN QUIP QUIT QUIZ QUOD ' +
  'RACE RACK RACY RADS RAFF RAGA RAGE RAGG RAGS RAIA RAID RAIL RAIN RAIS RAJA RAKE RAKI RAKU RALE RAMI RAMP RAMS RAND RANG RANI RANK RANT RAPE RAPS RAPT RARE RASE RASH RASP RATE RATH RATO RATS RAVE RAWS RAYA RAYS RAZE RAZZ READ REAL REAM REAP REAR REBS RECK RECS REDD REDE REDO REDS REED REEF REEK REEL REES REFS REFT REGS REIF REIN REIS RELY REMS REND RENT REPO REPP REPS RESH REST RETE RETS REVS RHEA RHOS RHUS RIAL RIAS RIBS RICE RICH RICK RIDE RIDS RIFE RIFF RIFS RIFT RIGS RILE RILL RIME RIMS RIMY RIND RING RINK RINS RIOT RIPE RIPS RISE RISK RITE RITZ ROAD ROAM ROAN ROAR ROBE ROBS ROCK RODE RODS ROES ROIL ROLE ROLF ROLL ROMP ROMS ROOD ROOF ROOK ROOM ROOT ROPE ROPY ROSE ROSY ROTA ROTE ROTI ROTL ROTO ROTS ROUE ROUP ROUT ROUX ROVE ROWS RUBE RUBS RUBY RUCK RUDD RUDE RUED RUER RUES RUFF RUGA RUGS RUIN RULE RULY RUMP RUMS RUNE RUNG RUNS RUNT RUSE RUSH RUSK RUST RUTH RUTS RYAS RYES RYKE RYND RYOT ' +
  'SABE SABS SACK SACS SADE SADI SADO SADS SAFE SAGA SAGE SAGO SAGS SAGY SAID SAIL SAIN SAKE SAKI SALE SALL SALP SALS SALT SAME SAMP SAND SANE SANG SANK SANS SAPS SARD SARI SARK SASH SASS SATE SATI SAUL SAVE SAWN SAWS SAYS SCAB SCAD SCAG SCAM SCAN SCAR SCAT SCOP SCOT SCOW SCRY SCUD SCUM SCUP SCUT SEAL SEAM SEAR SEAS SEAT SECS SECT SEED SEEK SEEL SEEM SEEN SEEP SEER SEES SEGO SEGS SEIF SEIS SELF SELL SEME SEMI SEND SENE SENT SEPT SERA SERE SERF SERS SETA SETS SETT SEWN SEWS SEXT SEXY SHAD SHAG SHAH SHAM SHAT SHAW SHAY SHEA SHED SHES SHEW SHIM SHIN SHIP SHIT SHIV SHMO SHOD SHOE SHOG SHOO SHOP SHOT SHOW SHRI SHUL SHUN SHUT SHWA SIAL SIBB SIBS SICE SICK SICS SIDE SIDH SIFT SIGH SIGN SIKA SIKE SILD SILK SILL SILO SILT SIMA SIMP SIMS SINE SING SINH SINK SINS SIPE SIPS SIRE SIRS SITE SITH SITS SIZE SIZY SKAG SKAS SKAT SKEE SKEG SKEN SKEO SKEP SKEW SKID SKIM SKIN SKIP SKIS SKIT SKUA SLAB SLAG SLAM SLAP SLAT SLAW SLAY SLED SLEW SLID SLIM SLIP SLIT SLOB SLOE SLOG SLOP SLOT SLOW SLUB SLUE SLUG SLUM SLUR SLUT SMEW SMIT SMOG SMUG SMUT SNAG SNAP SNAW SNED SNIB SNIP SNIT SNOB SNOG SNOT SNOW SNUB SNUG SNYE SOAK SOAP SOAR SOBS SOCA SOCK SODA SODS SOFA SOFT SOIL SOJA SOKE SOLA SOLD SOLE SOLI SOLO SOLS SOMA SOME SOMS SONE SONG SONS SOOK SOON SOOT SOPH SOPS SORA SORB SORD SORE SORI SORN SORT SOTH SOTS SOUK SOUL SOUP SOUR SOUS SOWN SOWS SOYA SOYS SPAE SPAM SPAN SPAR SPAS SPAT SPAY SPAZ SPEC SPED SPEW SPIC SPIK SPIL SPIN SPIT SPIV SPOT SPRY SPUD SPUE SPUN SPUR SRIS STAB STAG STAR STAT STAW STAY STEM STEP STEW STEY STIR STOA STOB STOP STOT STOW STUB STUD STUM STUN STYE SUBA SUBS SUCH SUCK SUDD SUDS SUED SUER SUES SUET SUGH SUIT SUKH SULK SULU SUMO SUMP SUMS SUNG SUNK SUNN SUNS SUPE SUPS SUQS SURA SURD SURE SURF SUSS SWAB SWAG SWAM SWAN SWAP SWAT SWAY SWIG SWIM SWIZ SWOB SWOP SWUM SYBO SYCE SYKE SYLI SYNC SYNE SYPH ' +
  'TABS TABU TACE TACH TACK TACO TACT TADS TAEL TAGS TAHA TAIL TAIN TAKE TALA TALC TALE TALI TALK TALL TAME TAMP TAMS TANG TANK TANS TAOS TAPA TAPE TAPS TARE TARN TARO TARP TARS TART TASE TASH TASK TASS TATE TATS TAUS TAUT TAVS TAWS TAXA TAXI TEAK TEAL TEAM TEAR TEAS TEAT TECH TEDS TEDY TEED TEEK TEEL TEEM TEEN TEES TEFF TEGG TEGS TELA TELE TELL TELS TEMP TEND TENS TENT TEPA TERM TERN TEST TETH TETS TEWS TEXT THAE THAN THAT THAW THEE THEM THEN THEW THEY THIG THIN THIO THIR THIS THOU THRO THRU THUD THUG THUS TICK TICS TIDE TIDY TIED TIER TIES TIFF TIGE TIGS TIKE TIKI TILE TILL TILS TILT TIME TINE TING TINS TINT TINY TIPI TIPS TIRE TIRL TIRO TITI TITS TOAD TOBY TODS TODY TOEA TOED TOES TOFF TOFT TOFU TOGA TOGS TOIL TOIT TOKE TOLA TOLD TOLE TOLL TOLT TOLU TOMB TOME TOMS TONE TONG TONS TONY TOOK TOOL TOOM TOON TOOT TOPE TOPH TOPI TOPO TOPS TORA TORC TORE TORI TORN TORO TORR TORS TORT TORY TOSA TOSH TOSS TOST TOTE TOTS TOUK TOUN TOUR TOUT TOWN TOWS TOWY TOYO TOYS TRAD TRAM TRAP TRAY TREE TREF TREK TRES TRET TREW TRIG TRIM TRIO TRIP TROD TROG TROP TROT TROW TROY TRUE TRUG TSAR TSKS TUBA TUBE TUBS TUCK TUFA TUFF TUFT TUGS TUIS TULE TUMP TUNA TUNE TUNG TUNS TUPS TURD TURF TURK TURN TUSH TUSK TUTS TUTU TUZZ TWAE TWAS TWAT TWEE TWIG TWIN TWIT TWOS TYEE TYER TYES TYIN TYKE TYNE TYPE TYPO TYPP TYPY TYRE TYRO TZAR ' +
  'UDON UDOS UGHS UKES ULAN ULNA ULUS ULVA UMBO UMPS UNAL UNAU UNBE UNCI UNCO UNDE UNDO UNDY UNIT UNTO UPAS UPBY UPDO UPON URBS URDS UREA URGE URIC URNS URPS URSA URUS USED USER USES UTAS UTES UVEA ' +
  'VACS VAGI VAIL VAIN VAIR VALE VAMP VANE VANG VANS VARA VARS VARY VASA VASE VAST VATS VATU VAUS VAVS VAWS VEAL VEEP VEER VEES VEGA VEIL VEIN VELA VELD VENA VEND VENT VERA VERB VERT VERY VEST VETO VETS VEXT VIAL VIAS VIBE VIBS VICE VIDE VIDS VIED VIER VIES VIEW VIGA VIGS VILE VILL VIMS VINA VINE VINO VINS VINY VIOL VIRE VIRL VISA VISE VITA VIVA VIVE VOES VOID VOLE VOLK VOLT VOTE VOWS VROW VUGG VUGH VUGS VULN ' +
  'WABS WACK WADE WADI WADS WADY WAES WAFF WAFT WAGE WAGS WAIF WAIL WAIN WAIR WAIT WAKE WALE WALK WALL WALY WAME WAND WANE WANG WANK WANS WANT WANY WAPS WARD WARE WARK WARM WARN WARP WARS WART WARY WASH WASP WAST WATS WATT WAUK WAUL WAUR WAVE WAVY WAWA WAWL WAWS WAXY WAYS WEAK WEAL WEAN WEAR WEBS WEDS WEED WEEK WEEL WEEN WEEP WEER WEES WEET WEFT WEIR WEKA WELD WELL WELT WEND WENS WENT WEPT WERE WERT WEST WETS WHAM WHAP WHAT WHEE WHEN WHET WHEW WHEY WHID WHIG WHIM WHIN WHIP WHIR WHIT WHIZ WHOA WHOM WHOP WHUP WHYS WICH WICK WIDE WIFE WIGS WILD WILE WILL WILT WILY WIMP WIND WINE WING WINK WINO WINS WINY WIPE WIRE WIRY WISE WISH WISP WISS WIST WITE WITH WITS WIVE WOAD WOCK WOES WOGS WOKE WOKS WOLD WOLF WOMB WONK WONS WONT WOOD WOOF WOOL WOON WOOS WOPS WORD WORE WORK WORM WORN WORT WOST WOTS WOVE WOWS WRAN WRAP WREN WRIT WUSS WYCH WYES WYLE WYND WYNN WYNS WYTE ' +
  'XYST ' +
  'YACK YAFF YAGI YAGS YAHS YAKS YALD YAMS YANG YANK YAPS YARD YARE YARN YAUD YAUP YAWL YAWN YAWP YAWS YAYS YEAH YEAN YEAR YEAS YECH YEGG YELD YELK YELL YELP YENS YEPS YERK YETI YETT YEUK YEWS YIDS YILL YINS YIPE YIPS YIRD YIRK YIRR YITE YLEM YLKE YOBS YOCK YODE YODH YODS YOGA YOGH YOGI YOKE YOKS YOND YONI YORE YOUR YOUS YOWE YOWL YOWS YUAN YUCA YUCH YUCK YUFT YUGA YUGS YUKE YUKO YUKS YUKY YULE YUPS YURT YUTZ YWIS ' +
  'ZAGS ZANY ZAPS ZARF ZEAL ZEBU ZEDS ZEES ZEIN ZEKS ZELS ZEPS ZERK ZERO ZEST ZETA ZIGS ZILL ZINC ZINE ZING ZINS ZIPS ZITI ZITS ZOEA ZOIC ZONA ZONE ZONK ZOOM ZOON ZOOS ZORI ZOUK ZYME ' +
  'BLOOMS PETALS GARDEN SPROUT CLOVER BRANCH ORCHID WILLOW POLLEN NECTAR BREEZE CANOPY FLOWER MEADOW SPRING SUMMER AUTUMN FOREST GROVES PEBBLE STREAM SUNRAY SORREL VALLEY HARVEST SHAVER SHARE SHAVE HARES GRADE GRAND RANGE SPORT CHORD CHOIR CRATE TRACE LOWER RINGS MASTER STEAM SMART ROLES ALLEY MELON CHEAP THORNS VINES PLANTS STEMS HERBS LILAC DAISY TULIP GRASS SHADE STONE BROOK ROBIN HONEY SPRIG CEDAR MAPLE WATER PEACH APPLE BERRY GRAPE LEMON OLIVE';

export const BONUS_DICTIONARY = new Set(BONUS_WORDS_STR.trim().split(/s+/));
