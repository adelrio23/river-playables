// ---------------------------------------------------------------------------
// Pulse Tower — Main Controller
//  * Single authoritative returnToMenu() + modal-close state guard
//  * Cold-start interactive onboarding + early-floor tips + idle/mistake nudges
//  * Hybrid AdMob + StoreKit 2 IAP + persistent progression
// ---------------------------------------------------------------------------

import {
  StackPulseEngine,
  MATERIALS,
  MISSIONS,
  POWERUP_COSTS,
  ECHO_SHARDS_READY,
  REVIVE_COIN_COST,
  SHOP_AD_COINS,
  RUN_COIN_CAP,
  getBiomeForFloor,
} from './engine.js';
import { IsometricRenderer } from './renderer.js';
import { audio } from './audio.js';
import { ads } from './ads.js';
import { iap, IAP_PRODUCTS } from './iap.js';

const STORAGE_KEY = 'stackpulse_save_v1';

function defaultSave() {
  return {
    best: 0,
    coins: 15, // §14 tightened starter balance (Build 4)
    powerups: { anchor: 1, slowmo: 0 },
    unlockedMaterials: ['aurora'],
    activeMaterial: 'aurora',
    completedMissions: [],
    adsRemoved: false,
    starterPackPurchased: false,
    tutorialSeen: false,
    firstCueSeen: false,
    soundEnabled: true,
    runsPlayed: 0,
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      powerups: {
        anchor: Number.isFinite(parsed.powerups?.anchor) ? parsed.powerups.anchor : base.powerups.anchor,
        slowmo: Number.isFinite(parsed.powerups?.slowmo) ? parsed.powerups.slowmo : base.powerups.slowmo,
      },
      // Migration: players who already saw the Build 1 cue never see it again.
      firstCueSeen: parsed.firstCueSeen === true || parsed.tutorialSeen === true,
      unlockedMaterials: Array.isArray(parsed.unlockedMaterials)
        ? Array.from(new Set(['aurora', ...parsed.unlockedMaterials]))
        : ['aurora'],
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
    };
  } catch {
    return defaultSave();
  }
}

let save = loadSave();
function persistSave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {}
}

// DOM refs
const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const homeScreen = $('home-screen');
const gameScreen = $('game-screen');
const gameoverModal = $('gameover-modal');
const shopModal = $('shop-modal');
const helpModal = $('help-modal');
const coachCue = $('coachCue');
function dismissFirstCue() {
  coachCue.classList.add('hidden');
  if (!save.firstCueSeen) {
    save.firstCueSeen = true;
    save.tutorialSeen = true;
    persistSave();
  }
}
const toastEl = $('toast');

let toastTimer = null;
let modalReturnTo = null; // 'home' | 'playing' | 'gameover'
let doubledThisRun = false;
let lastRunCoins = 0;
let declinedBoosters = new Set();
let gameOverUnlockAt = 0;
let gameOverLockTimer = null;
const GAMEOVER_LOCKOUT_MS = 700;

function showToast(msg, ms = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

function setScreenActive(el, active) {
  el.classList.toggle('active', active);
  el.setAttribute('aria-hidden', active ? 'false' : 'true');
  el.inert = !active;
}

function setModalOpen(el, open) {
  el.classList.toggle('hidden', !open);
  el.setAttribute('aria-hidden', open ? 'false' : 'true');
  el.inert = !open;
  document.body.classList.toggle('modal-open',
    [gameoverModal, shopModal, helpModal, document.getElementById('booster-modal')].some((m) => !m.classList.contains('hidden')));
  if (open) {
    toastEl.classList.add('hidden');
  }
}

function anyModalOpen() {
  return (
    !gameoverModal.classList.contains('hidden') ||
    !shopModal.classList.contains('hidden') ||
    !helpModal.classList.contains('hidden') ||
    !$('booster-modal').classList.contains('hidden')
  );
}

// Engine & Renderer
const renderer = new IsometricRenderer(canvas);
const engine = new StackPulseEngine({
  materialId: save.activeMaterial,
  onEvent: handleEngineEvent,
});

function handleEngineEvent(ev) {
  if (ev.type === 'drop') {
    if (ev.outcome === 'pulse_expand') {
      audio.playPulseExpand();
    } else if (ev.outcome === 'perfect') {
      audio.playPerfect(ev.streak, ev.overdrive);
    } else {
      audio.playDropSlice(ev.ratio);
    }

    dismissFirstCue();

    updateHud();
  } else if (ev.type === 'biome_change') {
    showToast('Entered ' + ev.biome.name + '!');
    updateHud();
  } else if (ev.type === 'crash_impact') {
    audio.playMiss();
    dismissFirstCue();
  } else if (ev.type === 'gameover') {
    onGameOver(ev);
  } else if (ev.type === 'powerup') {
    audio.playPowerUp(ev.powerup);
    updateHud();
  } else if (ev.type === 'echo_pulse') {
    audio.playEchoPulse();
    updateHud();
  } else if (ev.type === 'blueprint_match') {
    audio.playBlueprintMatch();
    updateHud();
  } else if (ev.type === 'revive') {
    audio.playPurchase();
    updateHud();
  }
}

function updateSoundIcons() {
  audio.setEnabled(save.soundEnabled);
  $('homeSoundBtn').classList.toggle('muted', !save.soundEnabled);
  $('soundBtn').classList.toggle('muted', !save.soundEnabled);
}

function updateHud() {
  $('homeBestVal').textContent = String(save.best);
  $('homeCoinVal').textContent = String(save.coins);
  $('hudCoinVal').textContent = String(save.coins);
  $('shopCoinVal').textContent = String(save.coins);
  $('scoreValue').textContent = String(engine.score);

  const biome = getBiomeForFloor(engine.floor);
  $('biomePill').textContent = biome.shortName || biome.name;

  const sp = $('streakPill');
  if (engine.overdrive) {
    sp.textContent = 'PRISM OVERDRIVE 2x';
    sp.classList.remove('hidden');
    sp.classList.add('overdrive');
  } else if (engine.perfectStreak >= 2) {
    sp.textContent = 'PERFECT x' + engine.perfectStreak;
    sp.classList.remove('hidden', 'overdrive');
  } else {
    sp.classList.add('hidden');
    sp.classList.remove('overdrive');
  }

  // Active buff chips
  const buffRow = $('activeBuffRow');
  const chips = [];
  if (engine.activeBlueprint && engine.state === 'playing') {
    chips.push('<span class="buff-chip blueprint">BLUEPRINT: ' + engine.activeBlueprint.name.toUpperCase() + '</span>');
  }
  if (engine.blueprintStars > 0) {
    chips.push('<span class="buff-chip stars">STARS x' + engine.blueprintStars + '</span>');
  }
  if (engine.anchorArmed) chips.push('<span class="buff-chip">ANCHOR ARMED</span>');
  if (engine.slowmoDrops > 0) chips.push('<span class="buff-chip">SLOW-MO ' + engine.slowmoDrops + '</span>');
  if (engine.reviveGraceSec > 0) chips.push('<span class="buff-chip">SHIELD GRACE</span>');
  buffRow.innerHTML = chips.join('');

  // Power-up & Echo Pulse buttons
  updatePowerupBtn('pwAnchor', 'pwAnchorBadge', save.powerups.anchor, POWERUP_COSTS.anchor, engine.anchorArmed);
  updatePowerupBtn('pwSlowmo', 'pwSlowmoBadge', save.powerups.slowmo, POWERUP_COSTS.slowmo, engine.slowmoDrops > 0);
  updateEchoBtn();
}

function updatePowerupBtn(btnId, badgeId, stock, cost, armed) {
  const btn = $(btnId);
  const badge = $(badgeId);
  btn.classList.toggle('armed', !!armed);
  if (stock > 0) {
    badge.textContent = String(stock);
    badge.classList.remove('coin-price');
  } else {
    badge.textContent = cost + 'c';
    badge.classList.add('coin-price');
  }
}

function updateEchoBtn() {
  const btn = $('pwEcho');
  const badge = $('pwEchoBadge');
  const shards = engine.echoShards ? engine.echoShards.length : 0;
  const ready = shards >= ECHO_SHARDS_READY;
  btn.classList.toggle('echo-ready', ready);
  badge.textContent = ready ? 'READY' : (shards + '/' + ECHO_SHARDS_READY);
}

function wiggleButton(btn) {
  btn.classList.remove('wiggle');
  void btn.offsetWidth;
  btn.classList.add('wiggle');
  setTimeout(() => btn.classList.remove('wiggle'), 360);
}

// Authoritative single reset path back to Title (KB Dec 19 Lesson)
export function returnToMenu() {
  clearTimeout(toastTimer);
  toastEl.classList.add('hidden');
  coachCue.classList.add('hidden');

  setModalOpen(gameoverModal, false);
  setModalOpen(shopModal, false);
  setModalOpen(helpModal, false);
  setModalOpen($('booster-modal'), false);
  boosterOfferType = null;
  modalReturnTo = null;
  declinedBoosters.clear();
  clearTimeout(gameOverLockTimer);
  gameoverModal.classList.remove('lockout');
  gameOverUnlockAt = 0;

  engine.resetToTitle();
  setScreenActive(gameScreen, false);
  setScreenActive(homeScreen, true);
  updateHud();
}

function startNewRun() {
  audio.unlock();
  audio.playButton();
  setModalOpen(gameoverModal, false);
  setModalOpen(shopModal, false);
  setModalOpen(helpModal, false);
  modalReturnTo = null;
  doubledThisRun = false;
  lastRunCoins = 0;
  declinedBoosters.clear();
  clearTimeout(gameOverLockTimer);
  gameoverModal.classList.remove('lockout');
  gameOverUnlockAt = 0;

  setScreenActive(homeScreen, false);
  setScreenActive(gameScreen, true);
  engine.startRun();

  // §9.1: ONE tiny first-tap cue, ONCE EVER (persisted), dismissed on the first touch.
  if (!save.firstCueSeen) {
    coachCue.classList.remove('hidden');
    // Shown once ever: persist immediately so no later run or session shows it again.
    save.firstCueSeen = true;
    save.tutorialSeen = true;
    persistSave();
  } else {
    coachCue.classList.add('hidden');
  }
  updateHud();
}

function onGameOver(info) {
  save.runsPlayed += 1;
  const isNewBest = info.score > save.best;
  if (isNewBest) save.best = info.score;

  // §14: run payout comes only from the capped per-run faucet (no floor-5 bonus, no minimum).
  const earned = Math.min(RUN_COIN_CAP, Math.max(0, info.runCoins));
  lastRunCoins = earned;
  save.coins += earned;

  // Check newly completed missions
  const newMissions = [];
  for (const m of MISSIONS) {
    if (!save.completedMissions.includes(m.id) && m.check(info)) {
      save.completedMissions.push(m.id);
      save.coins += m.reward;
      newMissions.push(m.label + ' (+' + m.reward + 'c)');
    }
  }
  persistSave();

  $('goEyebrow').textContent = isNewBest ? 'NEW RECORD!' : 'TOWER COMPLETE';
  $('goScore').textContent = String(info.score);
  $('goBest').textContent = String(save.best);
  $('goFloors').textContent = String(info.floor);
  $('goPerfects').textContent = String(info.perfectCount);
  $('goCoins').textContent = '+' + earned;

  const mb = $('goMissionBanner');
  if (newMissions.length) {
    mb.textContent = 'Mission Complete: ' + newMissions[0];
    mb.classList.remove('hidden');
  } else {
    mb.classList.add('hidden');
  }

  $('reviveBox').classList.toggle('hidden', !info.canRevive);
  // §14.4 + §15: Rewarded Ad is primary when < REVIVE_COIN_COST; coin revive stays cleanly disabled (never jumps to Shop).
  const shortOnCoins = save.coins < REVIVE_COIN_COST;
  $('reviveBox').classList.toggle('ad-primary', shortOnCoins);
  const coinBtn = $('reviveCoinBtn');
  coinBtn.querySelector('span').textContent = shortOnCoins ? ('Need ' + REVIVE_COIN_COST + 'c') : (REVIVE_COIN_COST + ' COINS');
  coinBtn.classList.toggle('unaffordable', shortOnCoins);
  coinBtn.disabled = shortOnCoins;
  $('doubleCoinsBtn').classList.toggle('hidden', doubledThisRun);

  // Hard 700ms input lockout so an in-flight drop tap never accidentally triggers an ad or restart
  clearTimeout(gameOverLockTimer);
  gameOverUnlockAt = performance.now() + GAMEOVER_LOCKOUT_MS;
  gameoverModal.classList.add('lockout');
  gameOverLockTimer = setTimeout(() => {
    gameoverModal.classList.remove('lockout');
  }, GAMEOVER_LOCKOUT_MS);

  setModalOpen(gameoverModal, true);
  updateHud();

  // §16.2: record the completed run only. The interstitial decision waits until the
  // player leaves Game Over (Play Again / Menu), so Revive is never interrupted.
  ads.onRunComplete();
}

// §16.2: interstitial opportunity only after the Game Over / Revive flow is resolved.
async function leaveGameOverThen(next) {
  if (engine.state === 'gameover') {
    try { await ads.onGameOverExit(); } catch {}
  }
  next();
}

const POWERUP_NAMES = { anchor: 'Gravity-Anchor', slowmo: 'Slow-Mo Pulse' };
const POWERUP_BTNS = { anchor: 'pwAnchor', slowmo: 'pwSlowmo' };

function activatePowerup(type) {
  if (type === 'anchor') return engine.armAnchor();
  if (type === 'slowmo') return engine.activateSlowMo();
  return false;
}

function usePowerup(type) {
  if (engine.state !== 'playing' || anyModalOpen()) return;
  audio.unlock();
  const cost = POWERUP_COSTS[type];
  let paidWithCoins = false;
  if (save.powerups[type] > 0) {
    save.powerups[type] -= 1;
  } else if (save.coins >= cost) {
    save.coins -= cost;
    paidWithCoins = true;
  } else {
    // §15: once closed/declined in this run, NEVER reopen #booster-modal — quiet badge wiggle only!
    if (declinedBoosters.has(type)) {
      audio.playDenied();
      wiggleButton($(POWERUP_BTNS[type]));
      return;
    }
    openBoosterOffer(type);
    return;
  }

  const ok = activatePowerup(type);
  if (!ok) {
    if (paidWithCoins) save.coins += cost;
    else save.powerups[type] += 1;
    audio.playDenied();
    wiggleButton($(POWERUP_BTNS[type]));
  } else {
    persistSave();
    showToast(POWERUP_DONE[type]);
  }
  updateHud();
}

function triggerEchoPulse() {
  if (engine.state !== 'playing' || anyModalOpen()) return;
  audio.unlock();
  if (!engine.activateEchoPulse()) {
    audio.playDenied();
    wiggleButton($('pwEcho'));
    return;
  }
  updateHud();
}

const POWERUP_DONE = {
  anchor: 'Gravity-Anchor Armed!',
  slowmo: 'Slow-Mo Pulse: 5 Drops!',
};

// Booster offer modal (opens at most once per empty booster per run on explicit tap)
let boosterOfferType = null;
function openBoosterOffer(type) {
  boosterOfferType = type;
  const cost = POWERUP_COSTS[type];
  $('boosterOfferTitle').textContent = POWERUP_NAMES[type].toUpperCase();
  $('boosterOfferText').textContent = 'Out of charges. You have ' + save.coins + ' of ' + cost + ' coins.';
  $('boosterCoinBtn').textContent = cost + ' COINS';
  $('boosterCoinBtn').disabled = save.coins < cost;
  setModalOpen($('booster-modal'), true);
}
function closeBoosterOffer(markDeclined = true) {
  if (markDeclined && boosterOfferType) {
    declinedBoosters.add(boosterOfferType);
  }
  setModalOpen($('booster-modal'), false);
  boosterOfferType = null;
}

// Modal Open / Close with terminal-state guard (KB Dec 19 Lesson)
function captureReturnContext() {
  if (modalReturnTo) return;
  if (!gameoverModal.classList.contains('hidden')) modalReturnTo = 'gameover';
  else if (homeScreen.classList.contains('active')) modalReturnTo = 'home';
  else modalReturnTo = 'playing';
}

function restoreAfterModalClose() {
  const ctx = modalReturnTo;
  modalReturnTo = null;
  if (ctx === 'gameover' || engine.state === 'gameover') {
    setModalOpen(gameoverModal, true);
  } else if (ctx === 'home' || engine.state === 'ready') {
    setScreenActive(gameScreen, false);
    setScreenActive(homeScreen, true);
  } else if (engine.state === 'crashing') {
    returnToMenu();
  }
  updateHud();
}

function openShop(tab = 'store') {
  audio.unlock();
  audio.playButton();
  captureReturnContext();
  setModalOpen(gameoverModal, false);
  setModalOpen(helpModal, false);
  setShopTab(tab);
  renderShop();
  setModalOpen(shopModal, true);
}

function closeShop() {
  audio.playButton();
  setModalOpen(shopModal, false);
  restoreAfterModalClose();
}

function openHelp() {
  audio.unlock();
  audio.playButton();
  captureReturnContext();
  setModalOpen(gameoverModal, false);
  setModalOpen(shopModal, false);
  setModalOpen(helpModal, true);
}

function closeHelp() {
  audio.playButton();
  setModalOpen(helpModal, false);
  restoreAfterModalClose();
}

function setShopTab(tab) {
  $('tabStoreBtn').classList.toggle('active', tab === 'store');
  $('tabSkinsBtn').classList.toggle('active', tab === 'skins');
  $('tabMissionsBtn').classList.toggle('active', tab === 'missions');
  $('shopStorePane').classList.toggle('active', tab === 'store');
  $('shopSkinsPane').classList.toggle('active', tab === 'skins');
  $('shopMissionsPane').classList.toggle('active', tab === 'missions');
}

function getIapArtSvg(art) {
  if (art === 'starter') {
    return '<svg class="iap-art" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="12" fill="#2A1F66"/><polygon points="22,8 35,16 22,24 9,16" fill="#5CF2FF"/><polygon points="9,16 22,24 22,35 9,27" fill="#FF5CE1"/><polygon points="35,16 22,24 22,35 35,27" fill="#9D4EDD"/></svg>';
  }
  if (art === 'noads') {
    return '<svg class="iap-art" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="12" fill="#183654"/><path d="M22 8l11 5v9c0 7-4.8 12.2-11 14-6.2-1.8-11-7-11-14v-9l11-5z" fill="#49F2A1" opacity="0.25" stroke="#49F2A1" stroke-width="2.4"/><path d="M16 16l12 12M28 16L16 28" stroke="#FFF" stroke-width="2.6" stroke-linecap="round"/></svg>';
  }
  if (art === 'pouch') {
    return '<svg class="iap-art" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="12" fill="#3B2B14"/><circle cx="22" cy="24" r="10" fill="#FFB830" stroke="#FFF29C" stroke-width="2"/><polygon points="22,18 26,24 22,30 18,24" fill="#FFF7CC"/></svg>';
  }
  if (art === 'chest') {
    return '<svg class="iap-art" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="12" fill="#2A1C4D"/><rect x="10" y="15" width="24" height="17" rx="4" fill="#FFB830" stroke="#FFF29C" stroke-width="2"/><rect x="10" y="21" width="24" height="3" fill="#7A3E00"/><rect x="19" y="19" width="6" height="7" rx="1.5" fill="#5CF2FF"/></svg>';
  }
  return '<svg class="iap-art" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="12" fill="#38184C"/><polygon points="22,7 36,16 31,34 13,34 8,16" fill="#FFD86B" stroke="#FFF" stroke-width="2"/><polygon points="22,13 29,21 22,29 15,21" fill="#5CF2FF"/></svg>';
}

function applyProductGrant(prod) {
  const g = prod.grant || {};
  if (g.coins) save.coins += g.coins;
  if (g.anchor) save.powerups.anchor += g.anchor;
  if (g.slowmo) save.powerups.slowmo += g.slowmo;
  if (g.widen) save.powerups.widen += g.widen;
  if (g.adsRemoved) {
    save.adsRemoved = true;
    ads.setAdsRemoved(true);
  }
  if (g.exclusiveSkin && !save.unlockedMaterials.includes(g.exclusiveSkin)) {
    save.unlockedMaterials.push(g.exclusiveSkin);
  }
  if (g.starterPack) save.starterPackPurchased = true;
  persistSave();
  updateHud();
  renderShop();
}

function renderShop() {
  $('shopCoinVal').textContent = String(save.coins);

  // Store IAP list
  const iapList = $('iapList');
  iapList.innerHTML = '';
  for (const prod of []) { // YT Playables build: real-money IAP cards removed
    const isOwned =
      (prod.id.endsWith('.remove_ads') && save.adsRemoved) ||
      (prod.id.endsWith('.starter_pack') && save.starterPackPurchased);
    const card = document.createElement('div');
    card.className = 'iap-card' + (prod.badge === 'BEST VALUE' ? ' featured' : '') + (prod.id.endsWith('.remove_ads') ? ' remove-ads' : '') + (prod.badge === 'POPULAR' ? ' popular' : '');
    card.innerHTML =
      (prod.badge ? '<span class="iap-badge">' + prod.badge + '</span>' : '') +
      getIapArtSvg(prod.art) +
      '<div class="iap-info"><strong>' + prod.name + '</strong><span>' + prod.description + '</span></div>' +
      '<button class="btn-buy ' + (isOwned ? 'owned' : '') + '" type="button" data-product="' + prod.id + '">' +
      (isOwned ? 'OWNED' : iap.getDisplayPrice(prod.id)) +
      '</button>';
    const btn = card.querySelector('.btn-buy');
    if (!isOwned) {
      btn.addEventListener('click', async () => {
        audio.unlock();
        const res = await iap.purchase(prod.id);
        if (res.status === 'purchased') {
          applyProductGrant(prod);
          audio.playPurchase();
          showToast(prod.name + ' unlocked!');
        } else if (res.status === 'error') {
          showToast('Purchase failed — try again');
        }
      });
    }
    iapList.appendChild(card);
  }

  // Skins list
  const skinsList = $('skinsList');
  skinsList.innerHTML = '';
  for (const mat of MATERIALS) {
    const owned = save.unlockedMaterials.includes(mat.id);
    if (mat.exclusive && !owned) continue; // Starter Pack exclusive skin appears once owned
    const active = save.activeMaterial === mat.id;
    const card = document.createElement('div');
    card.className = 'skin-card';
    card.innerHTML =
      '<div class="skin-swatch" style="background:linear-gradient(135deg,' + mat.swatch[0] + ',' + mat.swatch[1] + ')"></div>' +
      '<div class="iap-info"><strong>' + mat.name + '</strong><span>' + mat.desc + '</span></div>' +
      '<button class="btn-buy ' + (active ? 'owned' : '') + '" type="button">' +
      (active ? 'EQUIPPED' : (owned ? 'EQUIP' : (mat.price + 'c'))) +
      '</button>';
    const btn = card.querySelector('.btn-buy');
    btn.addEventListener('click', () => {
      audio.unlock();
      if (active) return;
      if (owned) {
        save.activeMaterial = mat.id;
        engine.setMaterial(mat.id);
        persistSave();
        audio.playButton();
        renderShop();
        showToast(mat.name + ' equipped!');
      } else if (save.coins >= mat.price) {
        save.coins -= mat.price;
        save.unlockedMaterials.push(mat.id);
        save.activeMaterial = mat.id;
        engine.setMaterial(mat.id);
        persistSave();
        audio.playPurchase();
        updateHud();
        renderShop();
        showToast(mat.name + ' unlocked!');
      } else {
        showToast('Need ' + mat.price + ' coins!');
      }
    });
    skinsList.appendChild(card);
  }

  // Missions list
  const missionsList = $('missionsList');
  missionsList.innerHTML = '';
  for (const m of MISSIONS) {
    const done = save.completedMissions.includes(m.id);
    const card = document.createElement('div');
    card.className = 'mission-card';
    card.innerHTML =
      '<div class="iap-info"><strong>' + m.label + '</strong><span>Reward: +' + m.reward + ' Pulse Coins</span></div>' +
      '<button class="btn-buy ' + (done ? 'owned' : '') + '" type="button">' +
      (done ? 'DONE' : ('+' + m.reward + 'c')) +
      '</button>';
    missionsList.appendChild(card);
  }
}

// Canvas input — crisp 1:1 tap-to-drop with zero delay
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0) return;
  audio.unlock();
  if (engine.state === 'playing' && !anyModalOpen()) {
    dismissFirstCue();
    engine.drop();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (engine.state === 'playing' && !anyModalOpen()) {
      e.preventDefault();
      audio.unlock();
      engine.drop();
    }
  }
});

// Wire buttons
$('playBtn').addEventListener('click', startNewRun);
function isGameOverLocked() {
  return !gameoverModal.classList.contains('hidden') && performance.now() < gameOverUnlockAt;
}

$('playAgainBtn').addEventListener('click', () => { if (isGameOverLocked()) return; leaveGameOverThen(startNewRun); });
$('menuBtn').addEventListener('click', () => { audio.playButton(); returnToMenu(); });
$('goMenuBtn').addEventListener('click', () => { if (isGameOverLocked()) return; audio.playButton(); leaveGameOverThen(returnToMenu); });

$('homeShopBtn').addEventListener('click', () => openShop('store'));
$('homeMissionsBtn').addEventListener('click', () => openShop('missions'));
$('homeCoinBtn').addEventListener('click', () => openShop('store'));
$('hudCoinBtn').addEventListener('click', () => openShop('store'));
$('goShopBtn').addEventListener('click', () => { if (isGameOverLocked()) return; openShop('store'); });
$('shopCloseBtn').addEventListener('click', closeShop);

$('tabStoreBtn').addEventListener('click', () => setShopTab('store'));
$('tabSkinsBtn').addEventListener('click', () => setShopTab('skins'));
$('tabMissionsBtn').addEventListener('click', () => setShopTab('missions'));

$('homeHelpBtn').addEventListener('click', openHelp);
$('helpBtn').addEventListener('click', openHelp);
$('helpCloseBtn').addEventListener('click', closeHelp);
$('helpGotItBtn').addEventListener('click', closeHelp);

const toggleSound = () => {
  save.soundEnabled = !save.soundEnabled;
  persistSave();
  updateSoundIcons();
  if (save.soundEnabled) audio.playButton();
};
$('homeSoundBtn').addEventListener('click', toggleSound);
$('soundBtn').addEventListener('click', toggleSound);

$('pwAnchor').addEventListener('click', () => usePowerup('anchor'));
$('pwSlowmo').addEventListener('click', () => usePowerup('slowmo'));
$('pwEcho').addEventListener('click', triggerEchoPulse);

$('boosterCloseBtn').addEventListener('click', () => { audio.playButton(); closeBoosterOffer(true); });
$('boosterAdBtn').addEventListener('click', async () => {
  const type = boosterOfferType;
  if (!type) return;
  audio.unlock();
  const res = await ads.showRewarded();
  if (res.rewarded && activatePowerup(type)) {
    closeBoosterOffer(false);
    persistSave();
    showToast(POWERUP_DONE[type]);
  } else if (!res.rewarded) {
    closeBoosterOffer(true);
    showToast('Rewarded ad not ready yet');
  }
  updateHud();
});
$('boosterShopBtn').addEventListener('click', () => { closeBoosterOffer(true); openShop('store'); });

// Revive buttons (guarded by 700ms Game Over input lockout; unaffordable coin revive NEVER jumps to Shop)
$('reviveAdBtn').addEventListener('click', async () => {
  if (isGameOverLocked()) return;
  audio.unlock();
  const res = await ads.showRewarded();
  if (res.rewarded) {
    setModalOpen(gameoverModal, false);
    engine.revive();
    ads.markRevived();
    showToast('Revived with Gravity-Anchor!');
  } else {
    showToast('Rewarded ad not ready yet');
  }
});

$('reviveCoinBtn').addEventListener('click', () => {
  if (isGameOverLocked()) return;
  if (save.coins < REVIVE_COIN_COST) return;
  audio.unlock();
  save.coins -= REVIVE_COIN_COST;
  persistSave();
  setModalOpen(gameoverModal, false);
  engine.revive();
  ads.markRevived();
  updateHud();
  showToast('Revived with Gravity-Anchor!');
});

$('doubleCoinsBtn').addEventListener('click', async () => {
  if (isGameOverLocked() || doubledThisRun) return;
  audio.unlock();
  const res = await ads.showRewarded();
  if (res.rewarded) {
    doubledThisRun = true;
    save.coins += lastRunCoins;
    persistSave();
    $('goCoins').textContent = '+' + (lastRunCoins * 2);
    $('doubleCoinsBtn').classList.add('hidden');
    audio.playCoin();
    updateHud();
    showToast('Coins doubled (+' + lastRunCoins + ')!');
  } else {
    showToast('Rewarded ad not ready yet');
  }
});

$('freeCoinsAdBtn').addEventListener('click', async () => {
  audio.unlock();
  const res = await ads.showRewarded();
  if (res.rewarded) {
    save.coins += SHOP_AD_COINS;
    persistSave();
    audio.playCoin();
    updateHud();
    renderShop();
    showToast('+' + SHOP_AD_COINS + ' Pulse Coins added!');
  } else {
    showToast('Rewarded ad not ready yet');
  }
});

$('restoreBtn').addEventListener('click', async () => {
  audio.unlock();
  const localOwned = [];
  if (save.adsRemoved) localOwned.push('com.riverdevelopment.stackpulse.remove_ads');
  if (save.starterPackPurchased) localOwned.push('com.riverdevelopment.stackpulse.starter_pack');
  const res = await iap.restorePurchases(localOwned);
  if (res.status === 'restored') {
    showToast(res.productIds.length ? 'Purchases restored!' : 'No prior purchases found');
  } else {
    showToast('Restore failed — try again');
  }
});

// Init services
ads.setAdsRemoved(save.adsRemoved);
ads.onBusyChange((b) => audio.setAdMuted(b));
ads.init();

iap.onEntitlement((prod) => {
  if (prod.id.endsWith('.remove_ads') && !save.adsRemoved) applyProductGrant(prod);
  if (prod.id.endsWith('.starter_pack') && !save.starterPackPurchased) applyProductGrant(prod);
});
iap.init().then(() => renderShop()).catch(() => {});

updateSoundIcons();
updateHud();

// Responsive resize & 60fps loop
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  // Pause engine physics while Help/Shop modal is open during gameplay
  const pausedByModal =
    engine.state === 'playing' &&
    (!shopModal.classList.contains('hidden') || !helpModal.classList.contains('hidden') || !$('booster-modal').classList.contains('hidden'));

  if (!pausedByModal && !ads.isBusy()) {
    engine.step(dt);
  }

  renderer.render(engine);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// QA inspection bridge (Playwright still exercises real pointer taps!)
window.__STACKPULSE_QA__ = {
  getState: () => ({
    state: engine.state,
    floor: engine.floor,
    score: engine.score,
    perfectStreak: engine.perfectStreak,
    overdrive: engine.overdrive,
    pulseExpands: engine.pulseExpands,
    activeX: engine.active ? engine.active.x : null,
    activeZ: engine.active ? engine.active.z : null,
    activeW: engine.active ? engine.active.w : null,
    topX: engine.getTopSlab().x,
    topZ: engine.getTopSlab().z,
    topW: engine.getTopSlab().w,
    coins: save.coins,
    best: save.best,
    powerups: { ...save.powerups },
    tutorialSeen: save.tutorialSeen,
    firstCueSeen: save.firstCueSeen,
    lastRunCoins,
    echoShards: engine.echoShards.length,
    echoPulsesUsed: engine.echoPulsesUsed,
    blueprintStars: engine.blueprintStars,
    blueprintsMatched: engine.blueprintsMatched,
    activeBlueprint: engine.activeBlueprint ? engine.activeBlueprint.name : null,
    declinedBoosters: Array.from(declinedBoosters),
    gameOverLocked: isGameOverLocked(),
  }),
  alignActiveToCenter: () => {
    if (!engine.active) return;
    const top = engine.getTopSlab();
    engine.active.x = top.x;
    engine.active.z = top.z;
  },
  offsetActiveForSlice: () => {
    if (!engine.active) return;
    const top = engine.getTopSlab();
    if (engine.active.axis === 'x') engine.active.x = top.x + top.w * 0.22;
    else engine.active.z = top.z + top.d * 0.22;
  },
  offsetActiveForMiss: () => {
    if (!engine.active) return;
    const top = engine.getTopSlab();
    if (engine.active.axis === 'x') engine.active.x = top.x + top.w * 1.45;
    else engine.active.z = top.z + top.d * 1.45;
  },
};
