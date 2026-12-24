// ---------------------------------------------------------------------------
// Brick Nova: Cannon Smash — Build 2 Game Controller, UI & §14 Economy
// Single authoritative returnToTitle() & guarded modal closing (no state traps).
// ---------------------------------------------------------------------------

import { ARENA, CAMPAIGN_LEVELS, CANNONS } from './levels.js';
import { BrickNovaEngine, FIXED_DT } from './engine.js';
import { BrickNovaRenderer } from './renderer.js';
import { sound } from './audio.js';
import { ads } from './ads.js';
import { iap, IAP_PRODUCTS } from './iap.js';
import { ECONOMY } from './economy.js';
export { ECONOMY };

const STORAGE_KEY = 'brick_nova_save_v2';
const TIP_SEEN_KEY = 'bricknova_tip_seen';

const DEFAULT_SAVE = {
  coins: ECONOMY.startingCoins,
  highestStage: 0,
  starsByStage: {},
  endlessBest: 0,
  equippedCannon: 'nova_mk1',
  ownedCannons: ['nova_mk1'],
  powerups: { ...ECONOMY.startingPowerups },
  adsRemoved: false,
  starterPackOwned: false,
  tutorialSeen: false,
  muted: false,
};

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      powerups: { ...ECONOMY.startingPowerups, ...(parsed.powerups || {}) },
      starsByStage: { ...(parsed.starsByStage || {}) },
      ownedCannons: Array.isArray(parsed.ownedCannons) ? parsed.ownedCannons : ['nova_mk1'],
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

const save = loadSave();
function persistSave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {}
}

function isTipSeen() {
  try {
    return save.tutorialSeen || localStorage.getItem(TIP_SEEN_KEY) === '1';
  } catch {
    return save.tutorialSeen;
  }
}

function markTipSeen() {
  save.tutorialSeen = true;
  try {
    localStorage.setItem(TIP_SEEN_KEY, '1');
  } catch {}
  persistSave();
  coachBanner.classList.add('hidden');
}

// DOM Elements
const $ = (id) => document.getElementById(id);
const canvas = $('gameCanvas');
const hud = $('hud');
const powerTray = $('powerTray');
const titleScreen = $('titleScreen');
const coachBanner = $('coachBanner');
const coachText = $('coachText');
const splitHintPill = $('splitHintPill');
const fastForwardBtn = $('fastForwardBtn');

const pauseModal = $('pauseModal');
const clearModal = $('clearModal');
const gameOverModal = $('gameOverModal');
const helpModal = $('helpModal');
const armoryModal = $('armoryModal');
const shopModal = $('shopModal');
const boosterAdModal = $('boosterAdModal');
const ALL_MODALS = [pauseModal, clearModal, gameOverModal, helpModal, armoryModal, shopModal, boosterAdModal];

// Renderer & Engine
const renderer = new BrickNovaRenderer(canvas);
const engine = new BrickNovaEngine(window.Matter, {
  onSound: (name, combo) => sound.play(name, combo),
  onHaptic: (style) => sound.haptic(style),
  onStateChange: (state) => onEngineStateChange(state),
  onScoreChange: () => syncHud(),
  onStageClear: (info) => showStageClear(info),
  onGameOver: (info) => showGameOver(info),
});

let selectedMode = 'campaign';
let activePointerId = null;
let returnModalAfterOverlay = null;
let lastClearCoinsEarned = 0;
let doubledClearCoins = false;
let pendingBoosterType = null;
let declinedBoosterRun = false; // KB §15: once declined in a run, further empty taps only wiggle
let gameOverLockUntil = 0;      // KB §13: 700ms input lockout on Game Over open

// Apply saved settings & cannon power
sound.setMuted(save.muted);
ads.init(save.adsRemoved);
ads.onBusyChange((b) => sound.setAdPaused(b));
iap.init();
iap.onEntitlement((productId) => applyIapEntitlement(productId));

function applyEquippedCannonPower() {
  const c = CANNONS.find((x) => x.id === save.equippedCannon) || CANNONS[0];
  engine.setCannonPower(c.bonusPower);
}
applyEquippedCannonPower();

function applyIapEntitlement(productId) {
  const prod = IAP_PRODUCTS.find((p) => p.id === productId);
  if (!prod) return;
  const g = prod.grant || {};
  if (g.adsRemoved) {
    save.adsRemoved = true;
    ads.setAdsRemoved(true);
  }
  if (g.starterPack) save.starterPackOwned = true;
  if (g.exclusiveCannon) {
    if (!save.ownedCannons.includes(g.exclusiveCannon)) {
      save.ownedCannons.push(g.exclusiveCannon);
    }
    save.equippedCannon = g.exclusiveCannon;
    applyEquippedCannonPower();
  }
  if (g.coins) save.coins += g.coins;
  if (g.splitter) save.powerups.splitter += g.splitter;
  if (g.mega) save.powerups.mega += g.mega;
  if (g.quake) save.powerups.quake += g.quake;
  persistSave();
  syncAllUI();
}

function hideAllModals() {
  ALL_MODALS.forEach((m) => m.classList.add('hidden'));
}

function openOverlayModal(modalEl, returnTo = null) {
  engine.cancelAim();
  activePointerId = null;
  returnModalAfterOverlay = returnTo;
  hideAllModals();
  modalEl.classList.remove('hidden');
}

function closeOverlayModal() {
  hideAllModals();
  if (returnModalAfterOverlay) {
    const target = returnModalAfterOverlay;
    returnModalAfterOverlay = null;
    target.classList.remove('hidden');
    return;
  }
  if (engine.state === 'gameover') {
    gameOverModal.classList.remove('hidden');
  } else if (engine.state === 'stageclear') {
    clearModal.classList.remove('hidden');
  } else if (engine.state === 'paused') {
    engine.resume();
  }
}

function returnToTitle() {
  engine.cancelAim();
  activePointerId = null;
  returnModalAfterOverlay = null;
  hideAllModals();
  hud.classList.add('hidden');
  powerTray.classList.add('hidden');
  coachBanner.classList.add('hidden');
  splitHintPill.classList.add('hidden');
  engine.returnToTitle();
  engine.loadStage(
    selectedMode === 'campaign' ? Math.min(save.highestStage, CAMPAIGN_LEVELS.length - 1) : 0,
    selectedMode,
    { stayOnTitle: true }
  );
  titleScreen.classList.remove('hidden');
  syncTitleUI();
}

function startStage(stageIndex, mode = selectedMode, resetScore = false) {
  selectedMode = mode;
  declinedBoosterRun = false;
  gameOverLockUntil = 0;
  engine.cancelAim();
  activePointerId = null;
  returnModalAfterOverlay = null;
  hideAllModals();
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  powerTray.classList.remove('hidden');
  applyEquippedCannonPower();
  engine.loadStage(stageIndex, mode, { resetScore });
  syncAllUI();
  updateCoachBanner();
}

function onEngineStateChange() {
  syncHud();
  syncPowerTray();
  updateFlightIndicators();
  updateCoachBanner();
}

function updateFlightIndicators() {
  const canSplit =
    engine.state === 'firing' &&
    engine.projectiles.some((p) => p.projData && p.projData.ammo === 'splitter' && !p.projData.hasSplit);
  splitHintPill.classList.toggle('hidden', !canSplit);
  fastForwardBtn.classList.toggle('active', engine.fastForward);
}

// KB §9: Once-ever floating first-launch tip only; never recurs on Stages 2-18 or reload
function updateCoachBanner() {
  if (engine.state === 'aiming' && !isTipSeen()) {
    coachText.textContent = 'Drag anywhere to aim & fire!';
    coachBanner.classList.remove('hidden');
  } else {
    coachBanner.classList.add('hidden');
  }
}

function syncHud() {
  const stageNum = engine.stageIndex + 1;
  $('stageLabel').textContent = engine.mode === 'endless' ? `WAVE ${stageNum}` : `STAGE ${stageNum}`;
  $('stageSub').textContent = engine.levelData?.name || '';
  $('demoPct').textContent = `${engine.demolitionPct}%`;
  $('demoFill').style.width = `${engine.demolitionPct}%`;
  $('hudCoins').textContent = String(save.coins);
  $('hudScore').textContent = String(engine.score);

  const dotsEl = $('shotsDots');
  let html = '';
  for (let i = 0; i < engine.shotsTotal; i++) {
    html += `<span class="shot-dot${i >= engine.shotsLeft ? ' used' : ''}"></span>`;
  }
  dotsEl.innerHTML = html;
}

function syncPowerTray() {
  $('pwSplitterCount').textContent =
    save.powerups.splitter > 0 ? String(save.powerups.splitter) : `${ECONOMY.boosterCosts.splitter}c`;
  $('pwMegaCount').textContent =
    save.powerups.mega > 0 ? String(save.powerups.mega) : `${ECONOMY.boosterCosts.mega}c`;
  $('pwQuakeCount').textContent =
    save.powerups.quake > 0 ? String(save.powerups.quake) : `${ECONOMY.boosterCosts.quake}c`;

  $('pwSplitter').classList.toggle('selected', engine.activeAmmo === 'splitter');
  $('pwMega').classList.toggle('selected', engine.activeAmmo === 'mega');
}

function syncTitleUI() {
  $('titleCoins').textContent = String(save.coins);
  const totalStars = Object.values(save.starsByStage).reduce((a, b) => a + b, 0);
  $('statBestStage').textContent = `${Math.min(save.highestStage + 1, CAMPAIGN_LEVELS.length)} / ${CAMPAIGN_LEVELS.length}`;
  $('statStars').textContent = String(totalStars);
  $('statEndless').textContent = String(save.endlessBest);

  $('modeCampaignBtn').classList.toggle('active', selectedMode === 'campaign');
  $('modeEndlessBtn').classList.toggle('active', selectedMode === 'endless');
  $('playBtn').textContent =
    selectedMode === 'endless'
      ? 'PLAY ENDLESS'
      : `PLAY STAGE ${Math.min(save.highestStage + 1, CAMPAIGN_LEVELS.length)}`;
}

function syncAllUI() {
  syncHud();
  syncPowerTray();
  syncTitleUI();
}

function showStageClear(info) {
  sound.play('win');
  sound.haptic('success');

  const stageNum = info.stageIndex + 1;
  const prevBest = info.mode === 'campaign' ? (save.starsByStage[stageNum] || 0) : 0;
  const reward = ECONOMY.stageClearReward(info.stars, info.mode, prevBest);
  const coinsEarned = reward.coins;
  lastClearCoinsEarned = coinsEarned;
  doubledClearCoins = false;
  save.coins += coinsEarned;

  if (info.mode === 'campaign') {
    if (info.stars > prevBest) save.starsByStage[stageNum] = info.stars;
    if (info.stageIndex + 1 > save.highestStage && info.stageIndex + 1 < CAMPAIGN_LEVELS.length) {
      save.highestStage = info.stageIndex + 1;
    }
  } else {
    if (info.score > save.endlessBest) save.endlessBest = info.score;
  }
  persistSave();
  syncAllUI();

  const clearHeading = info.mode === 'endless'
    ? `WAVE ${stageNum} CLEAR`
    : reward.kind === 'replay'
      ? `STAGE ${stageNum} REPLAY`
      : reward.kind === 'improved'
        ? `STAGE ${stageNum} NEW BEST!`
        : `STAGE ${stageNum} CLEAR`;
  $('clearTitle').textContent = clearHeading;
  $('clearScore').textContent = String(info.stageScore);
  $('clearShots').textContent = String(info.shotsLeft);
  $('clearCoins').textContent =
    reward.kind === 'replay'
      ? `+${coinsEarned} (REPLAY)`
      : reward.kind === 'improved'
        ? `+${coinsEarned} (STAR UP)`
        : `+${coinsEarned}`;
  $('doubleCoinsBtn').classList.toggle('hidden', reward.kind === 'replay');
  $('nextStageBtn').textContent = info.mode === 'endless' ? `NEXT WAVE (${stageNum + 1})` : 'NEXT STAGE';

  const starsHtml = [1, 2, 3]
    .map((n) => {
      const lit = n <= info.stars;
      return `<svg class="star-svg${lit ? ' lit' : ''}" viewBox="0 0 36 36"><polygon points="18,3 22.8,12.8 33.6,14.4 25.8,22 27.6,32.7 18,27.6 8.4,32.7 10.2,22 2.4,14.4 13.2,12.8" fill="${lit ? 'url(#bn-gold)' : 'rgba(148,163,184,0.22)'}" stroke="${lit ? '#FFF7CC' : 'rgba(148,163,184,0.35)'}" stroke-width="1.6"/></svg>`;
    })
    .join('');
  $('clearStars').innerHTML = starsHtml;

  hideAllModals();
  clearModal.classList.remove('hidden');
  ads.recordRunComplete();
}

function showGameOver(info) {
  if (info.mode === 'endless' && info.score > save.endlessBest) {
    save.endlessBest = info.score;
    persistSave();
  }
  const rem = info.remainingTargets;
  const canAfford = save.coins >= ECONOMY.reviveCost;
  $('goTitle').textContent = rem <= 2 ? 'SO CLOSE!' : 'TOWER STANDS';
  $('goSummary').textContent = `${info.demolitionPct}% Smashed · ${rem} Target${rem === 1 ? '' : 's'} Left`;
  $('reviveCoinsBtn').textContent = canAfford
    ? `+2 EXTRA SHOTS (${ECONOMY.reviveCost} COINS)`
    : `+2 EXTRA SHOTS (NEED ${ECONOMY.reviveCost} COINS)`;
  $('reviveCoinsBtn').className = canAfford ? 'cta-primary' : 'cta-secondary';
  $('reviveCoinsBtn').disabled = !canAfford;
  $('reviveCoinsBtn').style.opacity = canAfford ? '1' : '0.58';

  // KB §13: 700ms input lockout on Game Over overlay so stray end-of-shot taps never misfire
  gameOverLockUntil = performance.now() + 700;
  const goCard = gameOverModal.querySelector('.modal-card');
  if (goCard) {
    goCard.classList.add('input-locked');
    clearTimeout(goCard._lockTimer);
    goCard._lockTimer = setTimeout(() => goCard.classList.remove('input-locked'), 700);
  }

  hideAllModals();
  gameOverModal.classList.remove('hidden');
  // §16: Never show an interstitial before Revive is resolved
  ads.recordRunComplete();
}

function renderArmory() {
  const list = $('armoryList');
  list.innerHTML = CANNONS.filter((c) => !c.exclusiveStarterPack || save.ownedCannons.includes(c.id)).map((c) => { // YT Playables: no Starter Pack
    const owned = save.ownedCannons.includes(c.id);
    const equipped = save.equippedCannon === c.id;
    const btnText = equipped
      ? 'EQUIPPED'
      : owned
        ? 'EQUIP'
        : c.exclusiveStarterPack
          ? 'STARTER PACK'
          : `${c.cost} COINS`;
    return `
      <div class="item-card">
        <span class="item-ribbon">${c.rarity.toUpperCase()}</span>
        <div class="item-info">
          <h3>${c.name}</h3>
          <p>${c.desc}</p>
        </div>
        <button class="item-buy-btn ${equipped ? 'equipped' : ''}" data-cannon="${c.id}">${btnText}</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-cannon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.cannon;
      const c = CANNONS.find((x) => x.id === id);
      if (!c) return;
      sound.play('click');
      if (save.ownedCannons.includes(id)) {
        save.equippedCannon = id;
        persistSave();
        applyEquippedCannonPower();
        renderArmory();
      } else if (c.exclusiveStarterPack) {
        openOverlayModal(shopModal, armoryModal);
        renderShop();
      } else if (save.coins >= c.cost) {
        save.coins -= c.cost;
        save.ownedCannons.push(id);
        save.equippedCannon = id;
        persistSave();
        applyEquippedCannonPower();
        syncAllUI();
        renderArmory();
      } else {
        openOverlayModal(shopModal, armoryModal);
        renderShop();
      }
    });
  });
}

function renderShop() {
  const list = $('shopList');
  const freeAdCard = `
    <div class="item-card shop-ad-card">
      <span class="item-ribbon">FREE REWARD</span>
      <div class="item-info">
        <h3>Watch Ad for +${ECONOMY.shopAdCoins} Coins</h3>
        <p>Short rewarded video — instant Nova Coins.</p>
      </div>
      <button id="shopFreeCoinsBtn" class="item-buy-btn shop-ad-btn">+${ECONOMY.shopAdCoins} COINS</button>
    </div>
  `;
  const iapCards = [].map((p) => { // YT Playables build: real-money IAP cards removed
    const ownedNonCons =
      (p.grant.adsRemoved && !p.grant.starterPack && save.adsRemoved) ||
      (p.grant.starterPack && save.starterPackOwned);
    const price = ownedNonCons ? 'OWNED' : iap.getDisplayPrice(p.id);
    return `
      <div class="item-card">
        ${p.badge ? `<span class="item-ribbon">${p.badge}</span>` : ''}
        <div class="item-info">
          <h3>${p.name}</h3>
          <p>${p.description}</p>
        </div>
        <button class="item-buy-btn ${ownedNonCons ? 'equipped' : ''}" data-iap="${p.id}" ${ownedNonCons ? 'disabled' : ''}>${price}</button>
      </div>
    `;
  }).join('');

  list.innerHTML = freeAdCard + iapCards;

  const freeBtn = $('shopFreeCoinsBtn');
  if (freeBtn) {
    freeBtn.addEventListener('click', async () => {
      sound.play('click');
      const ok = await ads.showRewarded('shop_free_coins');
      if (ok) {
        save.coins += ECONOMY.shopAdCoins;
        persistSave();
        syncAllUI();
        showShopToast(`Earned +${ECONOMY.shopAdCoins} Nova Coins!`);
      }
    });
  }

  list.querySelectorAll('[data-iap]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = btn.dataset.iap;
      sound.play('click');
      const res = await iap.purchase(pid);
      showShopToast(res.ok ? `Unlocked ${res.product?.name || 'Pack'}!` : res.cancelled ? 'Purchase cancelled.' : 'Store unavailable.');
      renderShop();
    });
  });
}

function showShopToast(msg) {
  const el = $('shopToast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ---------- POINTER INPUT (1:1 Drag-to-Aim + Tap-Anywhere Mid-Air Split) ----------
canvas.addEventListener('pointerdown', (e) => {
  if (!isTipSeen()) {
    markTipSeen();
  }
  if (engine.state === 'firing') {
    if (engine.triggerMidAirAction()) {
      updateFlightIndicators();
    }
    return;
  }
  if (engine.state !== 'aiming') return;
  activePointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  const pt = renderer.screenToArena(e.clientX, e.clientY);
  engine.updateAimFromPoint(pt.x, pt.y);
});

canvas.addEventListener('pointermove', (e) => {
  if (activePointerId !== e.pointerId || engine.state !== 'aiming') return;
  const pt = renderer.screenToArena(e.clientX, e.clientY);
  engine.updateAimFromPoint(pt.x, pt.y);
});

function releasePointer(e) {
  if (activePointerId !== e.pointerId) return;
  activePointerId = null;
  if (engine.state === 'aiming' && engine.isAiming) {
    engine.fireCurrentAim();
  }
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', () => {
  activePointerId = null;
  engine.cancelAim();
});

window.addEventListener('blur', () => {
  activePointerId = null;
  engine.cancelAim();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    activePointerId = null;
    engine.cancelAim();
  }
});

// ---------- BUTTON WIRING ----------
$('modeCampaignBtn').addEventListener('click', () => {
  sound.play('click');
  selectedMode = 'campaign';
  engine.loadStage(Math.min(save.highestStage, CAMPAIGN_LEVELS.length - 1), 'campaign', { stayOnTitle: true });
  syncTitleUI();
});
$('modeEndlessBtn').addEventListener('click', () => {
  sound.play('click');
  selectedMode = 'endless';
  engine.loadStage(0, 'endless', { stayOnTitle: true });
  syncTitleUI();
});

$('playBtn').addEventListener('click', () => {
  sound.play('click');
  const idx = selectedMode === 'campaign' ? Math.min(save.highestStage, CAMPAIGN_LEVELS.length - 1) : 0;
  startStage(idx, selectedMode, true);
});

$('armoryBtn').addEventListener('click', () => {
  sound.play('click');
  renderArmory();
  openOverlayModal(armoryModal, null);
});
$('shopBtn').addEventListener('click', () => {
  sound.play('click');
  renderShop();
  openOverlayModal(shopModal, null);
});
$('titleCoinsBtn').addEventListener('click', () => {
  sound.play('click');
  renderShop();
  openOverlayModal(shopModal, null);
});
$('titleHelpBtn').addEventListener('click', () => {
  sound.play('click');
  openOverlayModal(helpModal, null);
});

// HUD buttons
$('menuBtn').addEventListener('click', () => {
  sound.play('click');
  engine.pause();
  $('pauseMeta').textContent = `${engine.mode === 'endless' ? 'Wave' : 'Stage'} ${engine.stageIndex + 1} · ${engine.levelData?.name || ''}`;
  openOverlayModal(pauseModal, null);
});
$('hudCoinsBtn').addEventListener('click', () => {
  sound.play('click');
  if (engine.state === 'aiming' || engine.state === 'firing') engine.pause();
  renderShop();
  openOverlayModal(shopModal, null);
});
$('helpBtn').addEventListener('click', () => {
  sound.play('click');
  if (engine.state === 'aiming' || engine.state === 'firing') engine.pause();
  openOverlayModal(helpModal, null);
});
$('muteBtn').addEventListener('click', () => {
  save.muted = !save.muted;
  sound.setMuted(save.muted);
  persistSave();
  $('muteBtn').style.opacity = save.muted ? '0.55' : '1';
});

// Compact top-HUD 2x speed toggle
fastForwardBtn.addEventListener('click', () => {
  sound.play('click');
  engine.fastForward = !engine.fastForward;
  fastForwardBtn.classList.toggle('active', engine.fastForward);
});

// Power-up tray with §14 coin costs + Rewarded Ad free booster fallback when short
const BOOSTER_LABELS = { splitter: 'Prism 3x', mega: 'Mega-Nova', quake: 'Seismic Quake' };

function activateBooster(type) {
  if (type === 'quake') {
    engine.triggerQuake();
  } else {
    engine.selectAmmo(type);
  }
  syncAllUI();
}

function usePowerUp(type) {
  sound.play('click');
  const coinCost = ECONOMY.boosterCosts[type];
  if (type !== 'quake' && engine.state !== 'aiming') return;
  if (type !== 'quake' && engine.activeAmmo === type) return;

  if (save.powerups[type] > 0) {
    save.powerups[type]--;
    persistSave();
    activateBooster(type);
    return;
  }

  if (save.coins >= coinCost) {
    save.coins -= coinCost;
    persistSave();
    activateBooster(type);
    return;
  }

  // KB §15: If player already declined shortfall sheet this run, only wiggle the button (zero repeat modal!)
  if (declinedBoosterRun) {
    const btnMap = { splitter: $('pwSplitter'), mega: $('pwMega'), quake: $('pwQuake') };
    const b = btnMap[type];
    if (b) {
      b.classList.remove('wiggle');
      void b.offsetWidth;
      b.classList.add('wiggle');
    }
    return;
  }

  // First explicit tap on empty/unaffordable booster this run -> show clean shortfall sheet
  pendingBoosterType = type;
  if (engine.state === 'aiming' || engine.state === 'firing') engine.pause();
  $('boosterAdTitle').textContent = `FREE ${BOOSTER_LABELS[type].toUpperCase()}`;
  $('boosterAdDesc').textContent = `Need ${coinCost} coins — or watch 1 short ad to get 1 free ${BOOSTER_LABELS[type]} right now!`;
  openOverlayModal(boosterAdModal, null);
}

$('pwSplitter').addEventListener('click', () => usePowerUp('splitter'));
$('pwMega').addEventListener('click', () => usePowerUp('mega'));
$('pwQuake').addEventListener('click', () => usePowerUp('quake'));
$('restartQuickBtn').addEventListener('click', () => {
  sound.play('click');
  startStage(engine.stageIndex, engine.mode, false);
});

$('boosterAdWatchBtn').addEventListener('click', async () => {
  const type = pendingBoosterType;
  if (!type) return;
  sound.play('click');
  const ok = await ads.showRewarded(`free_booster_${type}`);
  hideAllModals();
  if (engine.state === 'paused') engine.resume();
  if (ok) {
    activateBooster(type);
  }
  pendingBoosterType = null;
});
$('boosterAdShopBtn').addEventListener('click', () => {
  sound.play('click');
  renderShop();
  openOverlayModal(shopModal, null);
});
$('boosterAdCloseBtn').addEventListener('click', () => {
  sound.play('click');
  declinedBoosterRun = true;
  pendingBoosterType = null;
  closeOverlayModal();
});

// Pause modal buttons
$('resumeBtn').addEventListener('click', () => {
  sound.play('click');
  hideAllModals();
  engine.resume();
});
$('pauseCloseBtn').addEventListener('click', () => {
  sound.play('click');
  hideAllModals();
  engine.resume();
});
$('pauseRestartBtn').addEventListener('click', () => {
  sound.play('click');
  startStage(engine.stageIndex, engine.mode, false);
});
$('pauseArmoryBtn').addEventListener('click', () => {
  sound.play('click');
  renderArmory();
  openOverlayModal(armoryModal, pauseModal);
});
$('pauseShopBtn').addEventListener('click', () => {
  sound.play('click');
  renderShop();
  openOverlayModal(shopModal, pauseModal);
});
$('pauseTitleBtn').addEventListener('click', () => {
  sound.play('click');
  returnToTitle();
});

// Stage Clear buttons
$('nextStageBtn').addEventListener('click', async () => {
  sound.play('click');
  await ads.maybeShowInterstitial('post_win');
  startStage(engine.stageIndex + 1, engine.mode, false);
});
$('doubleCoinsBtn').addEventListener('click', async () => {
  if (doubledClearCoins) return;
  sound.play('click');
  const ok = await ads.showRewarded('double_coins');
  if (ok) {
    doubledClearCoins = true;
    save.coins += lastClearCoinsEarned;
    persistSave();
    $('clearCoins').textContent = `+${lastClearCoinsEarned * 2}`;
    $('doubleCoinsBtn').classList.add('hidden');
    syncAllUI();
  }
});
$('clearReplayBtn').addEventListener('click', async () => {
  sound.play('click');
  await ads.maybeShowInterstitial('post_win');
  startStage(engine.stageIndex, engine.mode, false);
});
$('clearMenuBtn').addEventListener('click', async () => {
  sound.play('click');
  await ads.maybeShowInterstitial('post_win');
  returnToTitle();
});

// Game Over / Near-Miss Continue buttons (§14: 130c or Watch Ad; §13: 700ms lockout)
$('reviveAdBtn').addEventListener('click', async () => {
  if (performance.now() < gameOverLockUntil) return;
  sound.play('click');
  const ok = await ads.showRewarded('revive');
  if (ok) {
    hideAllModals();
    engine.addExtraShots(2);
    syncAllUI();
  }
});
$('reviveCoinsBtn').addEventListener('click', () => {
  if (performance.now() < gameOverLockUntil) return;
  sound.play('click');
  if (save.coins >= ECONOMY.reviveCost) {
    save.coins -= ECONOMY.reviveCost;
    persistSave();
    hideAllModals();
    engine.addExtraShots(2);
    syncAllUI();
  }
});
$('goRetryBtn').addEventListener('click', async () => {
  if (performance.now() < gameOverLockUntil) return;
  sound.play('click');
  await ads.maybeShowInterstitial('post_loss_exit');
  startStage(engine.stageIndex, engine.mode, false);
});
$('goShopBtn').addEventListener('click', () => {
  if (performance.now() < gameOverLockUntil) return;
  sound.play('click');
  renderShop();
  openOverlayModal(shopModal, gameOverModal);
});
$('goMenuBtn').addEventListener('click', async () => {
  if (performance.now() < gameOverLockUntil) return;
  sound.play('click');
  await ads.maybeShowInterstitial('post_loss_exit');
  returnToTitle();
});

// Help, Armory, Shop close buttons
$('helpCloseBtn').addEventListener('click', () => { sound.play('click'); closeOverlayModal(); });
$('helpGotItBtn').addEventListener('click', () => { sound.play('click'); closeOverlayModal(); });
$('armoryCloseBtn').addEventListener('click', () => { sound.play('click'); closeOverlayModal(); });
$('shopCloseBtn').addEventListener('click', () => { sound.play('click'); closeOverlayModal(); });

$('restoreBtn').addEventListener('click', async () => {
  sound.play('click');
  const res = await iap.restorePurchases();
  showShopToast(
    res.ok
      ? res.restored?.length
        ? `Restored ${res.restored.length} purchase(s)!`
        : 'Purchases restored (no prior items found).'
      : 'Restore failed. Try again.'
  );
  renderShop();
});

// Expose QA hook on window for Playwright automated verification
window.__brickNova = {
  engine,
  renderer,
  save,
  ECONOMY,
  ads,
  startStage,
  returnToTitle,
  getArenaPointScreen: (ax, ay) => renderer.arenaToScreen(ax, ay),
};

// ---------- RESIZE & 60FPS MAIN LOOP ----------
function handleResize() {
  renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
}
window.addEventListener('resize', handleResize);
handleResize();

engine.loadStage(Math.min(save.highestStage, CAMPAIGN_LEVELS.length - 1), 'campaign', { stayOnTitle: true });
syncTitleUI();

let lastTs = performance.now();
let acc = 0;
function loop(ts) {
  const delta = Math.min(50, Math.max(0, ts - lastTs));
  lastTs = ts;
  acc += delta;
  while (acc >= FIXED_DT) {
    engine.step(FIXED_DT);
    acc -= FIXED_DT;
  }
  const showGuide = engine.state === 'aiming' && !isTipSeen();
  renderer.render(engine, save.equippedCannon, showGuide);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
