// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Deterministic Game Engine & Economy State
//  * Pure JS module (runs in Node tests & browser)
//  * Signature Twist 1: Bloom Multiplier (x1 -> x2 -> x3 -> x4 SUNBURST BLOOM)
//  * Signature Twist 2: Golden Dewdrop Bonus Grid + Bonus Dewdrop Jar
//  * 3+ Power-Ups: Petal Hint (1 letter), Sunbeam Reveal (3 letters),
//    Dewdrop Magnet (full Golden Dewdrop word), plus free Wheel Shuffle
//  * 4 Unlockable Botanical Garden Themes
//  * Persistent Save State + Mid-Level Board Resume + Daily Garden
// ---------------------------------------------------------------------------

import { LEVELS, CHAPTERS, BONUS_DICTIONARY, getLevel, getDailyPuzzle, canSpellFrom } from './levels.js';

export const STORAGE_KEY = 'word_bloom_save_v1';

export const THEMES = [
  {
    id: 'meadow',
    name: 'Sunlit Meadow',
    price: 0,
    subtitle: 'Warm morning light & sage leaves',
    swatch: ['#59A84B', '#F4C95D', '#2D5A27'],
  },
  {
    id: 'sakura',
    name: 'Sakura Courtyard',
    price: 400,
    subtitle: 'Cherry blossom petals & rosewood',
    swatch: ['#E07A9F', '#FAD4E2', '#5C2C45'],
  },
  {
    id: 'conservatory',
    name: 'Emerald Glasshouse',
    price: 750,
    subtitle: 'Lush ferns & crystal dewlight',
    swatch: ['#2FA08E', '#8CE6C8', '#15463E'],
  },
  {
    id: 'starlight',
    name: 'Starlight Greenhouse',
    price: 1500,
    subtitle: 'Twilight indigo & golden fireflies',
    swatch: ['#4B5DB8', '#FFD972', '#1B224B'],
  },
  {
    id: 'palace',
    name: 'Golden Orchid Sanctuary',
    price: 3000,
    subtitle: 'Royal gold arches & rare orchids',
    swatch: ['#C9912B', '#FFF1B8', '#5A2A6E'],
  },
  {
    id: 'wisteria',
    name: 'Moonlit Wisteria',
    price: 0,
    starterExclusive: true,
    subtitle: 'Starter Pack exclusive moonlit blooms',
    swatch: ['#7B6BD6', '#D9D2FF', '#1E1A45'],
  },
];

export const ECONOMY = {
  // §14 F2P Coin Economy Balance Standard (Build 4, tightened Dec 19 1 PM CT).
  starterCoins: 15,
  starterHints: 1,
  starterSunbeams: 0,
  starterMagnets: 0,
  hintCost: 80,
  sunbeamCost: 120,
  magnetCost: 95,
  wordCoins: 0,
  levelWinBase: 5,
  flawlessBonus: 1,
  streakBonusMax: 2,
  dailyWinBonus: 12,
  goldenDewdropBase: 1,
  bonusWordCoins: 0,
  bonusJarTarget: 5,
  bonusJarReward: 2,
  levelEarnCap: 18,
  scorePerLetter: 10,
  rewardedFreeHintCoins: 0,
  rewardedCoinsAmount: 35,
};

export function createDefaultSave() {
  return {
    currentLevel: 1,
    highestLevel: 1,
    coins: ECONOMY.starterCoins,
    hints: ECONOMY.starterHints,
    sunbeams: ECONOMY.starterSunbeams,
    magnets: ECONOMY.starterMagnets,
    winStreak: 0,
    bestStreak: 0,
    totalWordsFound: 0,
    totalGoldenDewdrops: 0,
    score: 0,
    economyVersion: 3,
    bonusJarCount: 0,
    adsRemoved: false,
    starterPackPurchased: false,
    tutorialSeen: false,
    seenTips: {},
    unlockedThemes: ['meadow'],
    activeTheme: 'meadow',
    dailyCompletedDates: [],
    soundEnabled: true,
    hapticsEnabled: true,
    // Exact mid-level progress for instant Menu -> Resume!
    inProgress: null,
  };
}

export class WordBloomEngine {
  constructor(storage = null) {
    this.storage = storage;
    this.save = this.loadSave();
    this.mode = 'menu'; // 'menu' | 'playing' | 'won'
    this.level = null;
    this.wheelOrder = [];
    this.foundWords = new Set();
    this.bonusWords = new Set();
    this.revealedCells = new Set(); // "r,c"
    this.claimedGolden = new Set(); // "r,c"
    this.bloomStreak = 0;           // consecutive valid words in current level
    this.mistakesInLevel = 0;
    this.goldenEarnedInLevel = 0;
    this.coinsEarnedInLevel = 0;
    this.scoreEarnedInLevel = 0;
    this.isDaily = false;
    this.dailyDate = null;
  }

  loadSave() {
    const def = createDefaultSave();
    if (!this.storage) return def;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const merged = {
        ...def,
        ...parsed,
        seenTips: { ...def.seenTips, ...(parsed.seenTips || {}) },
        unlockedThemes: Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length
          ? parsed.unlockedThemes
          : ['meadow'],
        dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates) ? parsed.dailyCompletedDates : [],
      };
      const ver = Number(parsed.economyVersion) || 1;
      const safeNum = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
      if (ver < 2) {
        // Build 1 saves started with 150 free Dewdrops + 3 Hints + 1 Beam + 1 Magnet.
        const oldCoins = safeNum(parsed.coins);
        merged.coins = oldCoins >= 150 ? oldCoins - 135 : oldCoins;
        merged.hints = Math.max(0, safeNum(parsed.hints) - 2);
        merged.sunbeams = Math.max(0, safeNum(parsed.sunbeams) - 1);
        merged.magnets = Math.max(0, safeNum(parsed.magnets) - 1);
      } else if (ver === 2) {
        // Build 2/3 saves started with 30 free Dewdrops; remove the 15 surplus over the new 15 start.
        const v2Coins = safeNum(parsed.coins);
        merged.coins = v2Coins >= 30 ? v2Coins - 15 : v2Coins;
      }
      merged.coins = safeNum(merged.coins);
      merged.hints = safeNum(merged.hints);
      merged.sunbeams = safeNum(merged.sunbeams);
      merged.magnets = safeNum(merged.magnets);
      merged.economyVersion = 3;
      return merged;
    } catch {
      return def;
    }
  }

  persist() {
    if (this.mode === 'playing' && this.level && !this.isDaily) {
      this.save.inProgress = {
        levelId: this.level.id,
        wheelOrder: [...this.wheelOrder],
        foundWords: [...this.foundWords],
        bonusWords: [...this.bonusWords],
        revealedCells: [...this.revealedCells],
        claimedGolden: [...this.claimedGolden],
        bloomStreak: this.bloomStreak,
        mistakesInLevel: this.mistakesInLevel,
        goldenEarnedInLevel: this.goldenEarnedInLevel,
        coinsEarnedInLevel: this.coinsEarnedInLevel,
        scoreEarnedInLevel: this.scoreEarnedInLevel,
      };
    } else if (this.mode === 'won' && !this.isDaily) {
      this.save.inProgress = null;
    }
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {}
  }

  // Bloom Multiplier: x1 (0), x2 (1-2), x3 (3-4), x4 Sunburst Bloom (5+)
  getBloomMultiplier() {
    if (this.bloomStreak >= 5) return 4;
    if (this.bloomStreak >= 3) return 3;
    if (this.bloomStreak >= 1) return 2;
    return 1;
  }

  getBloomLabel() {
    const m = this.getBloomMultiplier();
    if (m === 4) return 'SUNBURST x4';
    if (m === 3) return 'FULL BLOOM x3';
    if (m === 2) return 'BUDDING x2';
    return 'BLOOM x1';
  }

  startLevel(levelId = this.save.currentLevel, { forceFresh = false, daily = false, dateStr = null } = {}) {
    this.isDaily = !!daily;
    this.dailyDate = daily ? (dateStr || new Date().toISOString().slice(0, 10)) : null;
    this.level = daily ? getDailyPuzzle(this.dailyDate) : getLevel(levelId);
    this.mode = 'playing';

    const saved = !daily && !forceFresh && this.save.inProgress && this.save.inProgress.levelId === this.level.id
      ? this.save.inProgress
      : null;

    if (saved) {
      this.wheelOrder = saved.wheelOrder && saved.wheelOrder.length === this.level.letters.length
        ? [...saved.wheelOrder]
        : [...this.level.letters];
      this.foundWords = new Set(saved.foundWords || []);
      this.bonusWords = new Set(saved.bonusWords || []);
      this.revealedCells = new Set(saved.revealedCells || []);
      this.claimedGolden = new Set(saved.claimedGolden || []);
      this.bloomStreak = saved.bloomStreak || 0;
      this.mistakesInLevel = saved.mistakesInLevel || 0;
      this.goldenEarnedInLevel = saved.goldenEarnedInLevel || 0;
      this.coinsEarnedInLevel = saved.coinsEarnedInLevel || 0;
      this.scoreEarnedInLevel = saved.scoreEarnedInLevel || 0;
    } else {
      this.wheelOrder = [...this.level.letters];
      this.foundWords = new Set();
      this.bonusWords = new Set();
      this.revealedCells = new Set();
      this.claimedGolden = new Set();
      this.bloomStreak = 0;
      this.mistakesInLevel = 0;
      this.goldenEarnedInLevel = 0;
      this.coinsEarnedInLevel = 0;
      this.scoreEarnedInLevel = 0;
    }

    this.persist();
    return this.getSnapshot();
  }

  // Authoritative Menu return: preserves mid-level progress cleanly!
  returnToMenu() {
    if (this.mode === 'playing') {
      this.persist();
    }
    this.mode = 'menu';
    return this.getSnapshot();
  }

  shuffleWheel() {
    if (!this.wheelOrder.length) return this.wheelOrder;
    // Deterministic-friendly Fisher-Yates ensuring order actually changes if possible
    const orig = this.wheelOrder.join('');
    for (let attempt = 0; attempt < 5; attempt++) {
      for (let i = this.wheelOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.wheelOrder[i], this.wheelOrder[j]] = [this.wheelOrder[j], this.wheelOrder[i]];
      }
      if (this.wheelOrder.join('') !== orig) break;
    }
    this.persist();
    return [...this.wheelOrder];
  }

  // Credit Dewdrops earned during the current level, respecting the §14 per-level cap (40).
  _creditLevelCoins(amount) {
    const room = Math.max(0, ECONOMY.levelEarnCap - this.coinsEarnedInLevel);
    const credited = Math.max(0, Math.min(amount, room));
    this.save.coins += credited;
    this.coinsEarnedInLevel += credited;
    return credited;
  }

  // Bloom Multiplier multiplies SCORE only — never Dewdrop payouts (§14).
  _addScore(letters, mult) {
    const pts = letters * ECONOMY.scorePerLetter * mult;
    this.save.score = (this.save.score || 0) + pts;
    this.scoreEarnedInLevel += pts;
    return pts;
  }

  // Submit a spelled word from the letter wheel
  submitWord(rawWord) {
    if (this.mode !== 'playing' || !this.level) {
      return { outcome: 'ignored' };
    }
    const word = String(rawWord || '').toUpperCase().trim();
    if (word.length < 3) {
      return { outcome: 'too_short', word, message: 'Connect at least 3 letters' };
    }
    if (!canSpellFrom(word, this.level.letters)) {
      this.mistakesInLevel++;
      this.bloomStreak = 0;
      this.persist();
      return { outcome: 'invalid', word, message: 'Use each wheel letter once' };
    }

    // 1. Target crossword word?
    const placement = this.level.layout.placements.find((p) => p.word === word);
    if (placement) {
      if (this.foundWords.has(word)) {
        return { outcome: 'duplicate', word, placement, message: 'Already blooming on the board!' };
      }

      this.foundWords.add(word);
      this.bloomStreak += 1;
      const mult = this.getBloomMultiplier();
      this.save.totalWordsFound += 1;

      if (this.level.id === 1 && !this.save.tutorialSeen) {
        this.save.tutorialSeen = true;
      }

      // Reveal cells and detect Golden Dewdrop captures
      const newlyRevealed = [];
      const goldenTriggered = [];
      for (const cell of placement.cells) {
        const ck = cell.r + ',' + cell.c;
        if (!this.revealedCells.has(ck)) {
          this.revealedCells.add(ck);
          newlyRevealed.push(ck);
        }
        const meta = this.level.layout.cells.find((c) => c.r === cell.r && c.c === cell.c);
        if (meta && meta.isGolden && !this.claimedGolden.has(ck)) {
          this.claimedGolden.add(ck);
          goldenTriggered.push(ck);
        }
      }

      // Check if any OTHER unfound word is now 100% revealed by intersections/hints
      const autoCompleted = [];
      for (const p of this.level.layout.placements) {
        if (!this.foundWords.has(p.word)) {
          if (p.cells.every((c) => this.revealedCells.has(c.r + ',' + c.c))) {
            this.foundWords.add(p.word);
            autoCompleted.push(p.word);
          }
        }
      }

      const wordCoins = ECONOMY.wordCoins;
      const goldenCoins = goldenTriggered.length * ECONOMY.goldenDewdropBase;
      const totalGain = this._creditLevelCoins(wordCoins + goldenCoins);
      const scoreGain = this._addScore(word.length, mult);
      this.goldenEarnedInLevel += goldenTriggered.length;
      this.save.totalGoldenDewdrops += goldenTriggered.length;

      // Check level completion
      const allFound = this.level.layout.placements.every((p) => this.foundWords.has(p.word));
      let winSummary = null;
      if (allFound) {
        winSummary = this.completeLevel();
      } else {
        this.persist();
      }

      return {
        outcome: 'found',
        word,
        placement,
        newlyRevealed,
        goldenTriggered,
        autoCompleted,
        multiplier: mult,
        bloomLabel: this.getBloomLabel(),
        wordCoins,
        goldenCoins,
        totalGain,
        scoreGain,
        score: this.save.score,
        levelComplete: allFound,
        winSummary,
      };
    }

    // 2. Valid Bonus English Word?
    if (BONUS_DICTIONARY.has(word)) {
      if (this.bonusWords.has(word)) {
        return { outcome: 'bonus_duplicate', word, message: 'Already in your Dewdrop Jar!' };
      }
      this.bonusWords.add(word);
      this.bloomStreak += 1;
      const mult = this.getBloomMultiplier();
      const gain = ECONOMY.bonusWordCoins;
      this._creditLevelCoins(gain);
      const scoreGain = this._addScore(word.length, mult);
      this.save.bonusJarCount += 1;

      let jarFilled = false;
      let jarReward = 0;
      if (this.save.bonusJarCount >= ECONOMY.bonusJarTarget) {
        this.save.bonusJarCount -= ECONOMY.bonusJarTarget;
        jarReward = this._creditLevelCoins(ECONOMY.bonusJarReward);
        jarFilled = true;
      }

      this.persist();
      return {
        outcome: 'bonus',
        word,
        multiplier: mult,
        bloomLabel: this.getBloomLabel(),
        coinsGain: gain,
        scoreGain,
        score: this.save.score,
        jarCount: this.save.bonusJarCount,
        jarTarget: ECONOMY.bonusJarTarget,
        jarFilled,
        jarReward,
        message: jarFilled
          ? `Bonus Jar Full! +${gain + jarReward} Dewdrops`
          : `Bonus Word! +${gain} Dewdrops`,
      };
    }

    // 3. Invalid word — gentle feedback, resets bloom streak
    this.mistakesInLevel += 1;
    const lostStreak = this.bloomStreak >= 2;
    this.bloomStreak = 0;
    this.persist();
    return {
      outcome: 'invalid',
      word,
      lostStreak,
      message: lostStreak ? 'Not a garden word — Bloom streak reset' : 'Not in garden dictionary',
    };
  }

  completeLevel() {
    this.mode = 'won';
    this.save.winStreak += 1;
    if (this.save.winStreak > this.save.bestStreak) {
      this.save.bestStreak = this.save.winStreak;
    }

    const baseReward = this.isDaily ? ECONOMY.dailyWinBonus : ECONOMY.levelWinBase;
    const flawless = this.mistakesInLevel === 0 ? ECONOMY.flawlessBonus : 0;
    const streakBonus = this.save.winStreak >= 3 ? ECONOMY.streakBonusMax : 0;
    const completionBonus = this._creditLevelCoins(baseReward + flawless + streakBonus);

    if (this.isDaily && this.dailyDate) {
      if (!this.save.dailyCompletedDates.includes(this.dailyDate)) {
        this.save.dailyCompletedDates.push(this.dailyDate);
      }
    } else {
      const nextLv = this.level.id + 1;
      this.save.currentLevel = nextLv;
      if (nextLv > this.save.highestLevel) {
        this.save.highestLevel = nextLv;
      }
      this.save.inProgress = null;
    }

    this.persist();
    return {
      levelId: this.level.id,
      chapterName: this.level.chapterName,
      isDaily: this.isDaily,
      baseReward,
      flawless,
      streakBonus,
      completionBonus,
      levelScore: this.scoreEarnedInLevel,
      score: this.save.score,
      totalCoinsEarned: this.coinsEarnedInLevel,
      goldenDewdrops: this.goldenEarnedInLevel,
      bonusWordsCount: this.bonusWords.size,
      winStreak: this.save.winStreak,
      nextLevel: this.save.currentLevel,
    };
  }

  // Power-Up 1: Petal Hint (reveals 1 unrevealed letter; prioritizes Golden Dewdrop cells or guided word)
  usePetalHint({ free = false } = {}) {
    if (this.mode !== 'playing' || !this.level) return { ok: false, reason: 'not_playing' };
    const unrevealed = this.level.layout.cells.filter((c) => !this.revealedCells.has(c.r + ',' + c.c));
    if (!unrevealed.length) return { ok: false, reason: 'none_left' };

    if (!free) {
      if (this.save.hints > 0) {
        this.save.hints -= 1;
      } else if (this.save.coins >= ECONOMY.hintCost) {
        this.save.coins -= ECONOMY.hintCost;
      } else {
        return { ok: false, reason: 'insufficient_coins', needed: ECONOMY.hintCost };
      }
    }

    const pick = unrevealed.find((c) => c.isGolden) || unrevealed[0];
    return this._revealCells([pick], 'hint');
  }

  // Power-Up 2: Sunbeam Reveal (reveals up to 3 unrevealed letters across the board)
  useSunbeam({ free = false } = {}) {
    if (this.mode !== 'playing' || !this.level) return { ok: false, reason: 'not_playing' };
    const unrevealed = this.level.layout.cells.filter((c) => !this.revealedCells.has(c.r + ',' + c.c));
    if (!unrevealed.length) return { ok: false, reason: 'none_left' };

    if (!free) {
      if (this.save.sunbeams > 0) {
        this.save.sunbeams -= 1;
      } else if (this.save.coins >= ECONOMY.sunbeamCost) {
        this.save.coins -= ECONOMY.sunbeamCost;
      } else {
        return { ok: false, reason: 'insufficient_coins', needed: ECONOMY.sunbeamCost };
      }
    }

    const picks = unrevealed.slice(0, 3);
    return this._revealCells(picks, 'sunbeam');
  }

  // Power-Up 3: Dewdrop Magnet (reveals an entire unfound word, prioritizing one with a Golden Dewdrop)
  useDewdropMagnet({ free = false } = {}) {
    if (this.mode !== 'playing' || !this.level) return { ok: false, reason: 'not_playing' };
    const unfound = this.level.layout.placements.filter((p) => !this.foundWords.has(p.word));
    if (!unfound.length) return { ok: false, reason: 'none_left' };

    if (!free) {
      if (this.save.magnets > 0) {
        this.save.magnets -= 1;
      } else if (this.save.coins >= ECONOMY.magnetCost) {
        this.save.coins -= ECONOMY.magnetCost;
      } else {
        return { ok: false, reason: 'insufficient_coins', needed: ECONOMY.magnetCost };
      }
    }

    const target = unfound.find((p) => p.cells.some((c) => {
      const meta = this.level.layout.cells.find((m) => m.r === c.r && m.c === c.c);
      return meta && meta.isGolden && !this.claimedGolden.has(c.r + ',' + c.c);
    })) || unfound[0];

    const cellsToReveal = target.cells.filter((c) => !this.revealedCells.has(c.r + ',' + c.c));
    return this._revealCells(cellsToReveal, 'magnet');
  }

  _revealCells(cells, powerup) {
    const revealedKeys = [];
    const goldenTriggered = [];
    for (const c of cells) {
      const ck = c.r + ',' + c.c;
      if (!this.revealedCells.has(ck)) {
        this.revealedCells.add(ck);
        revealedKeys.push(ck);
      }
      const meta = this.level.layout.cells.find((m) => m.r === c.r && m.c === c.c);
      if (meta && meta.isGolden && !this.claimedGolden.has(ck)) {
        this.claimedGolden.add(ck);
        goldenTriggered.push(ck);
        this._creditLevelCoins(ECONOMY.goldenDewdropBase);
        this.goldenEarnedInLevel += 1;
        this.save.totalGoldenDewdrops += 1;
      }
    }

    const completedWords = [];
    for (const p of this.level.layout.placements) {
      if (!this.foundWords.has(p.word) && p.cells.every((c) => this.revealedCells.has(c.r + ',' + c.c))) {
        this.foundWords.add(p.word);
        completedWords.push(p.word);
      }
    }

    const allFound = this.level.layout.placements.every((p) => this.foundWords.has(p.word));
    let winSummary = null;
    if (allFound) {
      winSummary = this.completeLevel();
    } else {
      this.persist();
    }

    return {
      ok: true,
      powerup,
      revealedKeys,
      goldenTriggered,
      completedWords,
      levelComplete: allFound,
      winSummary,
    };
  }

  // Unlock or select Botanical Garden Theme
  selectOrBuyTheme(themeId) {
    const theme = THEMES.find((t) => t.id === themeId);
    if (!theme) return { ok: false, reason: 'unknown' };
    if (theme.starterExclusive && !this.save.unlockedThemes.includes(themeId)) {
      return { ok: false, reason: 'starter_exclusive', theme };
    }
    if (this.save.unlockedThemes.includes(themeId)) {
      this.save.activeTheme = themeId;
      this.persist();
      return { ok: true, action: 'selected', theme };
    }
    if (this.save.coins < theme.price) {
      return { ok: false, reason: 'insufficient_coins', needed: theme.price };
    }
    this.save.coins -= theme.price;
    this.save.unlockedThemes.push(themeId);
    this.save.activeTheme = themeId;
    this.persist();
    return { ok: true, action: 'unlocked', theme };
  }

  // Grant IAP product rewards or reconcile non-consumable entitlements
  grantProduct(productId, { isRestore = false } = {}) {
    if (productId.endsWith('.remove_ads')) {
      this.save.adsRemoved = true;
      this.persist();
      return { ok: true, label: 'Interstitial Ads Removed Forever!' };
    }
    if (productId.endsWith('.starter_pack')) {
      if (this.save.starterPackPurchased) {
        return { ok: true, alreadyOwned: true, label: 'Starter Pack Active' };
      }
      this.save.starterPackPurchased = true;
      this.save.adsRemoved = true; // Starter Pack includes Remove Ads (§14.5)
      if (!this.save.unlockedThemes.includes('wisteria')) this.save.unlockedThemes.push('wisteria');
      if (!isRestore) {
        this.save.coins += 500;
      }
      this.persist();
      return { ok: true, label: 'Ads Removed + Moonlit Wisteria + 500 Dewdrops!' };
    }
    if (productId.endsWith('.coins_small')) {
      this.save.coins += 350;
      this.persist();
      return { ok: true, label: '+350 Dewdrops Added!' };
    }
    if (productId.endsWith('.coins_medium')) {
      this.save.coins += 1300;
      this.persist();
      return { ok: true, label: '+1,300 Dewdrops Added!' };
    }
    if (productId.endsWith('.coins_large')) {
      this.save.coins += 3800;
      this.persist();
      return { ok: true, label: '+3,800 Dewdrops Added!' };
    }
    return { ok: false };
  }

  grantRewardedCoins(amount = ECONOMY.rewardedCoinsAmount) {
    this.save.coins += amount;
    this.persist();
    return this.save.coins;
  }

  markTipSeen(tipId) {
    this.save.seenTips[tipId] = true;
    this.persist();
  }

  // Returns wheel indices for Level 1 guided first word (e.g. B -> U -> D)
  getGuidedWheelIndices() {
    if (!this.level || this.level.id !== 1 || this.save.tutorialSeen || this.foundWords.size > 0) {
      return null;
    }
    const target = this.level.guidedFirst || this.level.words[0];
    const used = new Set();
    const indices = [];
    for (const ch of target) {
      const idx = this.wheelOrder.findIndex((c, i) => c === ch && !used.has(i));
      if (idx === -1) return null;
      used.add(idx);
      indices.push(idx);
    }
    return { word: target, indices };
  }

  getSnapshot() {
    return {
      mode: this.mode,
      level: this.level,
      isDaily: this.isDaily,
      wheelOrder: [...this.wheelOrder],
      foundWords: [...this.foundWords],
      bonusWords: [...this.bonusWords],
      revealedCells: [...this.revealedCells],
      claimedGolden: [...this.claimedGolden],
      bloomStreak: this.bloomStreak,
      bloomMultiplier: this.getBloomMultiplier(),
      bloomLabel: this.getBloomLabel(),
      score: this.save.score || 0,
      levelScore: this.scoreEarnedInLevel,
      save: { ...this.save },
      guided: this.getGuidedWheelIndices(),
    };
  }
}

export { LEVELS, CHAPTERS };
