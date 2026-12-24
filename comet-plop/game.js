// ---------------------------------------------------------------------------
// Comet Plop — Main Application Controller
// Wires Celestial Physics, Glossy Renderer, WebAudio + Haptics, AdMob 9.1,
// StoreKit 2 IAP, 3-Power-Up Tray, and Mandatory Revive / Continue flow.
// ---------------------------------------------------------------------------

import { CometPhysicsEngine, ECONOMY, TIERS, WELL } from './physics.js';
import { CosmicRenderer, drawPlanet, SKINS, getSkin } from './renderer.js';
import { audio } from './audio.js';
import { ads } from './ads.js';
import { iap, IAP_PRODUCTS } from './iap.js';

let shopTab = 'stardust';
const STORAGE_KEY = 'comet_plop_save_v1';

const defaultSave = () => ({
  bestScore: 0,
  bestTier: 0,
  coins: ECONOMY.starterCoins,
  pulses: ECONOMY.starterPulses,
  swaps: ECONOMY.starterSwaps,
  zaps: ECONOMY.starterZaps,
  adsRemoved: false,
  starterPackPurchased: false,
  ownedSkins: ['classic'],
  equippedSkin: 'classic',
  firstCueSeen: false,
  sound: true,
  haptics: true,
  dropsEver: 0,
});

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    return { ...defaultSave(), ...JSON.parse(raw) };
  } catch {
    return defaultSave();
  }
}

let save = loadSave();
if (!Array.isArray(save.ownedSkins)) save.ownedSkins = ['classic'];
if (!save.ownedSkins.includes('classic')) save.ownedSkins.unshift('classic');
// Players who already dropped before this update never see the once-ever cue again.
if (save.dropsEver > 0) save.firstCueSeen = true;
function persistSave() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch {}
}

// DOM refs
const $ = (id) => document.getElementById(id);
const screenHome = $('screen-home');
const screenGame = $('screen-game');
const bgCanvas = $('bg-canvas');
const heroCanvas = $('hero-canvas');
const gameCanvas = $('game-canvas');
const evoCanvas = $('evo-canvas');
const nextCanvas = $('next-canvas');

const engine = new CometPhysicsEngine();
const renderer = new CosmicRenderer(gameCanvas);

let activeScreen = 'home';
let isAiming = false;
let toastTimer = null;
let comboBannerTimer = null;
let lastFrameTime = performance.now();

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function showComboBanner(text) {
  const el = $('combo-banner');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(comboBannerTimer);
  comboBannerTimer = setTimeout(() => el.classList.remove('show'), 1100);
}

// Which end-of-run sheet to restore when the Shop closes (prevents frozen terminal states)
let shopReturnModal = null;
const isOpen = (id) => $(id).classList.contains('open');

// §15: end-of-run sheets ignore taps for 700ms after opening so a drop tap that lands
// right at overflow / Game Over can never trigger a Revive ad, 2x ad, restart, or exit.
const SHEET_INPUT_LOCKOUT_MS = 700;
let sheetInputUnlockAt = 0;
function armSheetInputLockout() { sheetInputUnlockAt = performance.now() + SHEET_INPUT_LOCKOUT_MS; }
function sheetInputLocked() { return performance.now() < sheetInputUnlockAt; }

function openModal(id, opts = {}) {
  if (id === 'modal-shop') {
    if (isOpen('modal-gameover')) shopReturnModal = 'modal-gameover';
    else if (isOpen('modal-revive')) shopReturnModal = 'modal-revive';
    else if (isOpen('modal-booster')) shopReturnModal = 'modal-booster';
  }
  // Release any held aim when a modal opens
  cancelAim();
  clearTimeout(toastTimer);
  $('toast').classList.remove('show');
  const wasOpen = $(id).classList.contains('open');
  $(id).classList.add('open');
  if (id === 'modal-shop') renderShop();
  // Restoring a sheet after the player closed the Shop is intentional, so it is not re-locked.
  if (!wasOpen && !opts.fromShopReturn && (id === 'modal-revive' || id === 'modal-gameover')) armSheetInputLockout();
}

function closeModal(id) {
  $(id).classList.remove('open');
}

function fitGameCanvas() {
  const frame = gameCanvas.parentElement;
  if (!frame) return;
  const fw = frame.clientWidth;
  const fh = frame.clientHeight;
  if (fw < 20 || fh < 20) return;
  const aspect = WELL.width / WELL.height;
  let w = fw;
  let h = w / aspect;
  if (h > fh) {
    h = fh;
    w = h * aspect;
  }
  gameCanvas.style.width = `${Math.floor(w)}px`;
  gameCanvas.style.height = `${Math.floor(h)}px`;
}
window.addEventListener('resize', fitGameCanvas);

function setScreen(name) {
  activeScreen = name;
  screenHome.classList.toggle('active', name === 'home');
  screenGame.classList.toggle('active', name === 'game');
  refreshHUD();
  if (name === 'game') requestAnimationFrame(fitGameCanvas);
}

function grantEntitlements(productIds) {
  let changed = false;
  for (const id of productIds) {
    if (id === 'com.riverdevelopment.cometplop.remove_ads' && !save.adsRemoved) {
      save.adsRemoved = true;
      ads.setAdsRemoved(true);
      changed = true;
    }
    if (id === 'com.riverdevelopment.cometplop.starter_pack') {
      if (!save.starterPackPurchased) { save.starterPackPurchased = true; changed = true; }
      // Starter Pack includes Remove Ads + the exclusive Celestial Crown skin.
      if (!save.adsRemoved) { save.adsRemoved = true; ads.setAdsRemoved(true); changed = true; }
      if (!save.ownedSkins.includes('celestial')) { save.ownedSkins.push('celestial'); changed = true; }
    }
  }
  if (changed) {
    persistSave();
    refreshHUD();
    renderShop();
  }
}

function applyProductGrant(product) {
  const g = product.grant || {};
  if (g.coins) save.coins += g.coins;
  if (g.pulses) save.pulses += g.pulses;
  if (g.swaps) save.swaps += g.swaps;
  if (g.zaps) save.zaps += g.zaps;
  if (g.adsRemoved) {
    save.adsRemoved = true;
    ads.setAdsRemoved(true);
  }
  if (g.starterPack) {
    save.starterPackPurchased = true;
    if (!save.ownedSkins.includes('celestial')) save.ownedSkins.push('celestial');
  }
  if (g.skin && !save.ownedSkins.includes(g.skin)) save.ownedSkins.push(g.skin);
  persistSave();
  refreshHUD();
  renderShop();
  audio.playCoin();
  showToast(`Unlocked ${product.name}!`);
}

function renderEvolutionStrip() {
  const ctx = evoCanvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 310, h = 34;
  if (evoCanvas.width !== w * dpr || evoCanvas.height !== h * dpr) {
    evoCanvas.width = w * dpr;
    evoCanvas.height = h * dpr;
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const count = TIERS.length;
  const step = (w - 24) / (count - 1);
  // Connecting orbital track line
  ctx.strokeStyle = 'rgba(242, 198, 109, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, h * 0.5);
  ctx.lineTo(w - 12, h * 0.5);
  ctx.stroke();

  for (let i = 0; i < count; i++) {
    const x = 12 + i * step;
    const r = 6.5 + (i / (count - 1)) * 5.2;
    drawPlanet(ctx, i, x, h * 0.5, r, 0);
  }
  ctx.restore();
}

function renderNextPreview() {
  const ctx = nextCanvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 44;
  if (nextCanvas.width !== size * dpr || nextCanvas.height !== size * dpr) {
    nextCanvas.width = size * dpr;
    nextCanvas.height = size * dpr;
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, size, size);
  drawPlanet(ctx, engine.nextTier, size * 0.5, size * 0.5, 13.5, 0);
  ctx.restore();
}

function refreshHUD() {
  $('home-coins').textContent = save.coins.toLocaleString();
  $('home-best-score').textContent = save.bestScore.toLocaleString();
  $('home-best-tier').textContent = TIERS[Math.min(save.bestTier, TIERS.length - 1)].name;

  $('hud-score').textContent = engine.score.toLocaleString();
  $('hud-best').textContent = save.bestScore.toLocaleString();
  $('hud-coins').textContent = save.coins.toLocaleString();

  // Power-up 1: Gravity Pulse
  const pulseBtn = $('btn-pulse');
  const pct = Math.round(engine.pulseCharge);
  $('pulse-fill').style.width = `${pct}%`;
  const pulseReady = pct >= 100;
  pulseBtn.classList.toggle('ready', pulseReady);
  if (pulseReady) {
    $('pulse-cost-label').textContent = 'READY - FREE!';
  } else if (save.pulses > 0) {
    $('pulse-cost-label').textContent = `${pct}% | x${save.pulses}`;
  } else if (save.coins >= ECONOMY.pulseCoinCost) {
    $('pulse-cost-label').textContent = `${pct}% | ${ECONOMY.pulseCoinCost}c`;
  } else {
    $('pulse-cost-label').textContent = `${pct}% | AD / ${ECONOMY.pulseCoinCost}c`;
  }

  // Power-up 2: Comet Swap
  $('swap-cost-label').textContent = save.swaps > 0 ? `x${save.swaps} FREE` : (save.coins >= ECONOMY.swapCoinCost ? `${ECONOMY.swapCoinCost} COINS` : `AD / ${ECONOMY.swapCoinCost}c`);

  // Power-up 3: Star Zap
  $('zap-cost-label').textContent = save.zaps > 0 ? `x${save.zaps} FREE` : (save.coins >= ECONOMY.zapCoinCost ? `${ECONOMY.zapCoinCost} COINS` : `AD / ${ECONOMY.zapCoinCost}c`);

  $('toggle-sound').textContent = save.sound ? 'ON' : 'OFF';
  $('toggle-sound').classList.toggle('on', save.sound);
  $('toggle-haptics').textContent = save.haptics ? 'ON' : 'OFF';
  $('toggle-haptics').classList.toggle('on', save.haptics);

  $('onboarding-guide').classList.toggle('hidden', !!save.firstCueSeen);
  applySkin();
  renderNextPreview();
}

// ==================== COSMETIC JAR SKINS ====================
function applySkin() {
  if (!save.ownedSkins.includes(save.equippedSkin)) save.equippedSkin = 'classic';
  if (save.starterPackPurchased && !save.ownedSkins.includes('celestial')) save.ownedSkins.push('celestial');
  if (renderer.skin !== getSkin(save.equippedSkin)) renderer.setSkin(save.equippedSkin);
}

const COIN_SVG = '<svg class="ic-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="url(#g-coin)"/></svg>';

function skinPreviewSVG(k) {
  const gid = `sk-${k.id}`;
  return `<svg class="skin-preview" viewBox="0 0 64 76" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.bg[0]}"/><stop offset="0.55" stop-color="${k.bg[1]}"/><stop offset="1" stop-color="${k.bg[2]}"/></linearGradient>
    <radialGradient id="${gid}-n" cx="0.3" cy="0.35" r="0.6"><stop offset="0" stop-color="rgb(${k.neb1})" stop-opacity="0.55"/><stop offset="1" stop-color="rgb(${k.neb1})" stop-opacity="0"/></radialGradient></defs>
    <rect x="1.5" y="1.5" width="61" height="73" rx="11" fill="url(#${gid})" stroke="rgb(${k.rails[1]})" stroke-width="2.5"/>
    <rect x="3" y="3" width="58" height="70" rx="10" fill="url(#${gid}-n)"/>
    <circle cx="48" cy="56" r="16" fill="rgb(${k.neb2})" opacity="0.22"/>
    <circle cx="14" cy="14" r="1.1" fill="#fff" opacity="0.8"/><circle cx="50" cy="20" r="0.9" fill="#fff" opacity="0.7"/><circle cx="40" cy="9" r="0.8" fill="#fff" opacity="0.6"/>
    <path d="M9 22v40q0 6 6 6h34q6 0 6-6V22" fill="none" stroke="rgb(${k.rails[2]})" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M32 2v12" stroke="rgb(${k.trail})" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    <circle cx="32" cy="19" r="9" fill="rgb(${k.halo})" opacity="0.28"/>
    <circle cx="32" cy="19" r="5.5" fill="#f2c66d"/><circle cx="30" cy="17" r="1.8" fill="#fff" opacity="0.85"/>
    <circle cx="22" cy="60" r="8" fill="#FF9F6B"/><circle cx="41" cy="58" r="10" fill="#B58CFF"/>
  </svg>`;
}

function renderSkinsSection(container) {
  const title = document.createElement('div');
  title.className = 'shop-section-title';
  title.textContent = 'JAR SKINS';
  container.appendChild(title);
  const grid = document.createElement('div');
  grid.className = 'skin-grid';
  grid.id = 'skin-grid';
  for (const k of SKINS) {
    if (k.exclusive && !save.ownedSkins.includes(k.id) && !save.starterPackPurchased) continue; // YT Playables: no Starter Pack
    const owned = save.ownedSkins.includes(k.id) || (k.exclusive && save.starterPackPurchased);
    const equipped = save.equippedSkin === k.id;
    const card = document.createElement('div');
    card.className = 'skin-card' + (equipped ? ' equipped' : '') + (k.exclusive ? ' exclusive' : '');
    card.dataset.skin = k.id;
    let btnHtml;
    if (equipped) btnHtml = '<button class="shop-buy-btn skin-btn owned" type="button" disabled>EQUIPPED</button>';
    else if (owned) btnHtml = '<button class="shop-buy-btn skin-btn equip" type="button">EQUIP</button>';
    else if (k.exclusive) btnHtml = '<button class="shop-buy-btn skin-btn locked" type="button" disabled>STARTER PACK</button>';
    else btnHtml = `<button class="shop-buy-btn skin-btn buy" type="button">${COIN_SVG}${k.price.toLocaleString()}</button>`;
    card.innerHTML = `${k.exclusive ? '<span class="skin-tag">EXCLUSIVE</span>' : ''}${skinPreviewSVG(k)}<div class="skin-name">${k.name}</div><div class="skin-desc">${k.desc}</div>${btnHtml}`;
    const btn = card.querySelector('button');
    if (owned && !equipped) {
      btn.addEventListener('click', () => {
        audio.playTap();
        save.equippedSkin = k.id;
        persistSave();
        applySkin();
        renderShop();
        showToast(`${k.name} equipped!`);
      });
    } else if (!owned && !k.exclusive) {
      btn.addEventListener('click', () => {
        audio.playTap();
        if (save.coins < k.price) {
          showToast(`Need ${(k.price - save.coins).toLocaleString()} more coins for ${k.name}`);
          btn.classList.remove('shake');
          void btn.offsetWidth;
          btn.classList.add('shake');
          return;
        }
        save.coins -= k.price;
        save.ownedSkins.push(k.id);
        save.equippedSkin = k.id;
        persistSave();
        applySkin();
        refreshHUD();
        renderShop();
        audio.playCoin();
        showToast(`${k.name} unlocked & equipped!`);
      });
    }
    grid.appendChild(card);
  }
  container.appendChild(grid);
}

function applyShopTab() {
  const list = $('shop-list');
  list.classList.toggle('tab-skins', shopTab === 'skins');
  list.classList.toggle('tab-stardust', shopTab === 'stardust');
  for (const t of document.querySelectorAll('.shop-tab')) t.classList.toggle('active', t.dataset.tab === shopTab);
}
for (const t of document.querySelectorAll('.shop-tab')) {
  t.addEventListener('click', () => { audio.playTap(); shopTab = t.dataset.tab; applyShopTab(); $('shop-list').scrollTop = 0; });
}

function renderShop() {
  $('shop-coins').textContent = save.coins.toLocaleString();
  $('shop-pulses').textContent = save.pulses;
  $('shop-swaps').textContent = save.swaps;
  $('shop-zaps').textContent = save.zaps;

  const list = $('shop-list');
  list.innerHTML = '';
  const skinsPane = document.createElement('div');
  skinsPane.className = 'shop-pane';
  skinsPane.id = 'shop-pane-skins';

  // Free Rewarded Video Coin Bonus card
  const adCard = document.createElement('div');
  adCard.className = 'shop-item ad-banner';
  adCard.innerHTML = `
    <span class="shop-badge free">FREE BONUS</span>
    <div class="shop-info">
      <div class="shop-name">+${ECONOMY.rewardedCoinBonus} Stardust Coins</div>
      <div class="shop-desc">Watch a short video to claim free Stardust Coins.</div>
    </div>
    <button class="shop-buy-btn ad-btn" type="button">WATCH</button>
  `;
  adCard.querySelector('button').addEventListener('click', async () => {
    audio.playTap();
    const ok = await ads.showRewardedVideo('shop_coins');
    if (ok) {
      save.coins += ECONOMY.rewardedCoinBonus;
      persistSave();
      refreshHUD();
      renderShop();
      audio.playCoin();
      showToast(`+${ECONOMY.rewardedCoinBonus} Stardust Coins!`);
    } else {
      showToast('Ad not ready yet. Try again shortly!');
    }
  });
  list.appendChild(adCard);

  const packGrid = document.createElement('div');
  packGrid.className = 'pack-grid';
  for (const prod of []) { // YT Playables build: real-money IAP cards removed
    const owned =
      (prod.id.endsWith('.remove_ads') && save.adsRemoved) ||
      (prod.id.endsWith('.starter_pack') && save.starterPackPurchased);
    const featured = prod.badge === 'BEST VALUE' || prod.badge === 'POPULAR';
    const hero = prod.id.endsWith('.starter_pack');
    const card = document.createElement('div');
    card.className = 'shop-item' + (featured ? ' featured' : '') + (hero ? ' hero-starter' : '');
    const badgeHtml = prod.badge ? `<span class="shop-badge">${prod.badge}</span>` : '';
    const priceLabel = owned ? 'OWNED' : iap.getDisplayPrice(prod.id);
    card.innerHTML = `
      ${badgeHtml}
      <div class="shop-info">
        <div class="shop-name">${prod.name}</div>
        <div class="shop-desc">${prod.description}</div>
      </div>
      <button class="shop-buy-btn ${owned ? 'owned' : ''}" type="button" ${owned ? 'disabled' : ''}>${priceLabel}</button>
    `;
    if (!owned) {
      card.querySelector('button').addEventListener('click', async () => {
        audio.playTap();
        $('shop-status').textContent = 'Processing...';
        const res = await iap.purchase(prod.id);
        if (res.status === 'purchased') {
          $('shop-status').textContent = 'Purchased!';
          applyProductGrant(prod);
        } else if (res.status === 'cancelled') {
          $('shop-status').textContent = '';
        } else {
          $('shop-status').textContent = res.message || 'Purchase unavailable';
        }
      });
    }
    if (prod.type === 'consumable') packGrid.appendChild(card);
    else list.appendChild(card);
  }
  if (false) { // YT Playables: no coin-pack section
  const packTitle = document.createElement('div');
  packTitle.className = 'shop-section-title';
  packTitle.textContent = 'STARDUST COIN PACKS';
  list.appendChild(packTitle);
  list.appendChild(packGrid);
  }

  renderSkinsSection(skinsPane);
  list.appendChild(skinsPane);
  applyShopTab();
}

// §9 Once-Ever Floating Tip: the single first-move cue is an absolute, pointer-events:none
// overlay that shows only on the very first-ever play and is persisted as seen on the
// first touch. No recurring idle nudges or repeated tip banners.
function markFirstCueSeen() {
  if (save.firstCueSeen) return;
  save.firstCueSeen = true;
  persistSave();
  $('onboarding-guide').classList.add('hidden');
}
function anyModalOpen() {
  return !!document.querySelector('.modal-backdrop.open');
}

let runFinalized = false;
let runCoinsEarned = 0;
let doubledThisRun = false;

function renderDoubleCoinsButton() {
  const btn = $('btn-double-coins');
  const label = $('double-coins-label');
  if (runCoinsEarned <= 0) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  if (doubledThisRun) {
    btn.disabled = true;
    label.textContent = `DOUBLED! +${runCoinsEarned} BONUS`;
  } else {
    btn.disabled = false;
    label.textContent = `2X RUN COINS: +${runCoinsEarned} (WATCH AD)`;
  }
}

$('btn-double-coins').addEventListener('click', async () => {
  audio.playTap();
  if (doubledThisRun || runCoinsEarned <= 0) return;
  const btn = $('btn-double-coins');
  btn.disabled = true;
  const ok = await ads.showRewardedVideo('double_run_coins');
  if (ok && !doubledThisRun) {
    doubledThisRun = true;
    save.coins += runCoinsEarned;
    persistSave();
    refreshHUD();
    audio.playCoin();
    $('over-coins').textContent = `+${runCoinsEarned * 2}`;
    showToast(`Doubled! +${runCoinsEarned} bonus coins`);
  } else if (!ok) {
    showToast('Ad not ready yet. Try again shortly!');
  }
  renderDoubleCoinsButton();
});

// One authoritative path back to the title screen
function returnToMenu() {
  cancelAim();
  clearTimeout(overflowRevealTimer);
  overflowRevealTimer = null;
  for (const id of ['modal-shop', 'modal-settings', 'modal-help', 'modal-revive', 'modal-gameover', 'modal-booster']) closeModal(id);
  shopReturnModal = null;
  $('combo-banner').classList.remove('show');
  $('toast').classList.remove('show');
  setScreen('home');
}

function startNewRun() {
  runFinalized = false;
  declinedBoosterShortfalls.clear();
  pendingBooster = null;
  clearTimeout(overflowRevealTimer);
  overflowRevealTimer = null;
  engine.reset();
  closeModal('modal-revive');
  closeModal('modal-gameover');
  closeModal('modal-settings');
  closeModal('modal-help');
  closeModal('modal-shop');
  shopReturnModal = null;
  setScreen('game');
  renderEvolutionStrip();
  refreshHUD();
}

function finalizeRun() {
  runFinalized = true;
  closeModal('modal-revive');
  const runBonus = engine._awardRunCoins(ECONOMY.runCompleteCoins);
  save.coins += runBonus;
  runCoinsEarned = engine.coinsEarnedThisRun;
  doubledThisRun = false;
  if (engine.score > save.bestScore) save.bestScore = engine.score;
  if (engine.bestTierThisRun > save.bestTier) save.bestTier = engine.bestTierThisRun;
  persistSave();
  refreshHUD();

  $('over-score').textContent = engine.score.toLocaleString();
  $('over-best').textContent = save.bestScore.toLocaleString();
  $('over-tier').textContent = TIERS[Math.min(engine.bestTierThisRun, TIERS.length - 1)].name;
  $('over-coins').textContent = `+${runCoinsEarned}`;
  renderDoubleCoinsButton();
  openModal('modal-gameover');

  // §16: the run is complete; any interstitial waits until the player leaves Game Over.
  ads.noteRunFinalized();
}

// ==================== POWER-UP HANDLERS ====================
function triggerInvalidFeedback(btnId, message) {
  const el = $(btnId);
  if (el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 380);
  }
  audio.playOverflow();
  showToast(message);
}

function handleGravityPulse() {
  if (engine.isOverflowed) return;
  if (engine.pulseCharge >= 100) {
    if (engine.triggerGravityPulse(false)) {
      audio.playPulse();
      renderer.addPulseWave(engine.pulseOriginX, engine.pulseOriginY);
      showComboBanner('GRAVITY PULSE!');
      refreshHUD();
    }
    return;
  }
  if (save.pulses > 0) {
    save.pulses -= 1;
    persistSave();
    engine.triggerGravityPulse(true);
    audio.playPulse();
    renderer.addPulseWave(engine.pulseOriginX, engine.pulseOriginY);
    showComboBanner('GRAVITY PULSE!');
    refreshHUD();
    return;
  }
  if (save.coins >= ECONOMY.pulseCoinCost) {
    save.coins -= ECONOMY.pulseCoinCost;
    persistSave();
    engine.triggerGravityPulse(true);
    audio.playPulse();
    renderer.addPulseWave(engine.pulseOriginX, engine.pulseOriginY);
    showComboBanner('GRAVITY PULSE!');
    refreshHUD();
    return;
  }
  offerBoosterOrWiggle('pulse');
}

function handleCometSwap() {
  if (engine.isOverflowed) return;
  if (save.swaps > 0) {
    save.swaps -= 1;
    persistSave();
    engine.swapCurrentPlanet();
    audio.playTap();
    showToast(`Swapped to ${TIERS[engine.currentTier].name}!`);
    refreshHUD();
    return;
  }
  if (save.coins >= ECONOMY.swapCoinCost) {
    save.coins -= ECONOMY.swapCoinCost;
    persistSave();
    engine.swapCurrentPlanet();
    audio.playTap();
    showToast(`Swapped to ${TIERS[engine.currentTier].name}!`);
    refreshHUD();
    return;
  }
  offerBoosterOrWiggle('swap');
}

function handleStarZap() {
  if (engine.isOverflowed) return;
  if (engine.bodies.length === 0) {
    triggerInvalidFeedback('btn-zap', 'Drop a planet first to Star Zap!');
    return;
  }
  const executeZap = () => {
    const zapped = engine.starZap();
    if (zapped) {
      audio.playMerge(Math.min(zapped.tier + 2, 10), 2);
      renderer.addZapBeam(zapped.x, zapped.y, zapped.tier);
      showComboBanner('STAR ZAP!');
      refreshHUD();
    }
  };
  if (save.zaps > 0) {
    save.zaps -= 1;
    persistSave();
    executeZap();
    return;
  }
  if (save.coins >= ECONOMY.zapCoinCost) {
    save.coins -= ECONOMY.zapCoinCost;
    persistSave();
    executeZap();
    return;
  }
  offerBoosterOrWiggle('zap');
}


// ==================== BOOSTER REWARDED-AD FALLBACK ====================
// When a booster has 0 stock and the player cannot afford it, offer a clean modal:
// Watch Rewarded Ad for 1 free use (or buy with coins if affordable).
const BOOSTERS = {
  pulse: { name: 'GRAVITY PULSE', btn: 'btn-pulse', cost: () => ECONOMY.pulseCoinCost, stock: 'pulses',
    icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4" fill="#FFF7B2"/><circle cx="12" cy="12" r="6.8" fill="none" stroke="#f2c66d" stroke-width="2.1" stroke-dasharray="6 3"/><circle cx="12" cy="12" r="10" fill="none" stroke="#f2c66d" stroke-width="1.5" opacity="0.7"/></svg>' },
  swap: { name: 'COMET SWAP', btn: 'btn-swap', cost: () => ECONOMY.swapCoinCost, stock: 'swaps',
    icon: '<svg viewBox="0 0 24 24"><path d="M17 4l3 3-3 3V8H8a4 4 0 0 0-3.8 2.8" fill="none" stroke="#B9A6FF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 20l-3-3 3-3v2h9a4 4 0 0 0 3.8-2.8" fill="none" stroke="#E2D0FF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  zap: { name: 'STAR ZAP', btn: 'btn-zap', cost: () => ECONOMY.zapCoinCost, stock: 'zaps',
    icon: '<svg viewBox="0 0 24 24"><path d="M13.2 2.5L5.5 13h5.6l-1.3 8.5L18.5 11h-5.6l.3-8.5z" fill="#f2c66d" stroke="#FFF8D2" stroke-width="1.1" stroke-linejoin="round"/></svg>' },
};
let pendingBooster = null;
// §15: booster shortfall sheets the player closed/declined during the current run.
// Reset in startNewRun(); while declined, tapping that empty booster only wiggles its badge.
const declinedBoosterShortfalls = new Set();

function wiggleBoosterBadge(kind) {
  const el = $(BOOSTERS[kind].btn);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 380);
  audio.playTap();
}

function offerBoosterOrWiggle(kind) {
  if (engine.isOverflowed || activeScreen !== 'game') return;
  if (declinedBoosterShortfalls.has(kind)) {
    wiggleBoosterBadge(kind);
    return;
  }
  openBoosterOffer(kind);
}

function dismissBoosterOffer() {
  const kind = pendingBooster;
  const wasOpen = isOpen('modal-booster');
  closeModal('modal-booster');
  pendingBooster = null;
  if (wasOpen && kind) {
    declinedBoosterShortfalls.add(kind);
    wiggleBoosterBadge(kind);
  }
}

function openBoosterOffer(kind) {
  if (engine.isOverflowed || activeScreen !== 'game') return;
  const b = BOOSTERS[kind];
  pendingBooster = kind;
  const cost = b.cost();
  const el = $(b.btn);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 380);
  $('booster-icon').innerHTML = b.icon;
  $('booster-title').textContent = b.name;
    const nice = b.name.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');
  $('booster-sub').textContent = `You're out of ${nice}. Watch a short ad for 1 free use, or earn more coins.`;
  $('booster-coins-label').textContent = `USE ${cost} COINS`;
  $('btn-booster-coins').hidden = save.coins < cost;
  openModal('modal-booster');
}

function grantBoosterUse(kind) {
  // Grant one free use into stock; the player taps the booster to fire it.
  save[BOOSTERS[kind].stock] += 1;
  persistSave();
  refreshHUD();
  audio.playCoin();
  showToast(`+1 ${BOOSTERS[kind].name.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ')} ready! Tap it to use.`);
}

$('btn-booster-ad').addEventListener('click', async () => {
  audio.playTap();
  const kind = pendingBooster;
  if (!kind) return;
  const ok = await ads.showRewardedVideo(`booster_${kind}`);
  if (ok) {
    closeModal('modal-booster');
    pendingBooster = null;
    grantBoosterUse(kind);
  } else {
    showToast('Ad not ready yet. Try again shortly!');
  }
});

$('btn-booster-coins').addEventListener('click', () => {
  audio.playTap();
  const kind = pendingBooster;
  if (!kind) return;
  if (save.coins >= BOOSTERS[kind].cost()) {
    closeModal('modal-booster');
    pendingBooster = null;
    grantBoosterUse(kind);
    save.coins -= BOOSTERS[kind].cost();
    persistSave();
    if (kind === 'pulse') handleGravityPulse();
    else if (kind === 'swap') handleCometSwap();
    else handleStarZap();
  }
});

$('btn-booster-close').addEventListener('click', () => {
  audio.playTap();
  dismissBoosterOffer();
});
// Backdrop tap or Escape also counts as declining the shortfall for this run.
$('modal-booster').addEventListener('click', (e) => {
  if (e.target === $('modal-booster') && isOpen('modal-booster')) dismissBoosterOffer();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isOpen('modal-booster')) dismissBoosterOffer();
});

// §15 lockout: swallow any click/tap on the Revive or Game Over sheet during the first 700ms.
for (const sheetId of ['modal-revive', 'modal-gameover']) {
  $(sheetId).addEventListener('click', (e) => {
    if (sheetInputLocked()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
}

// ==================== POINTER / TOUCH INPUT (AIM & DROP) ====================
// Direct 1:1 tracking: the dropper X is set straight from the live pointer/touch X
// (no lerp, damping, or velocity cap), clamped only to the legal range inside the walls.
const wellFrame = gameCanvas.parentElement;
let activePointerId = null;
let activeTouchId = null;

function pointerToWellX(clientX) {
  // Live rect every event so resizes/rotation never skew the mapping.
  const rect = gameCanvas.getBoundingClientRect();
  const rel = (clientX - rect.left) / Math.max(1, rect.width);
  return rel * WELL.width;
}

function aimAtClientX(clientX) {
  engine.setAimX(pointerToWellX(clientX));
  // Paint the dropper at its new X in the same input turn (no waiting for the next rAF).
  if (activeScreen === 'game') renderer.render(engine);
}

function beginAim(clientX) {
  markFirstCueSeen();
  isAiming = true;
  aimAtClientX(clientX);
}

function endAim(clientX) {
  if (!isAiming) return;
  isAiming = false;
  activePointerId = null;
  activeTouchId = null;
  // Snap to the release/tap X, then drop there.
  aimAtClientX(clientX);
  const dropped = engine.drop(engine.aimX);
  if (dropped) {
    save.dropsEver += 1;
    persistSave();
    refreshHUD();
  }
}

function cancelAim() {
  isAiming = false;
  activePointerId = null;
  activeTouchId = null;
}

const canAim = () => activeScreen === 'game' && !engine.isOverflowed;

if (window.PointerEvent) {
  wellFrame.addEventListener('pointerdown', (e) => {
    if (!canAim() || isAiming) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    activePointerId = e.pointerId;
    try { wellFrame.setPointerCapture(e.pointerId); } catch {}
    beginAim(e.clientX);
    e.preventDefault();
  });
  wellFrame.addEventListener('pointermove', (e) => {
    if (!isAiming || e.pointerId !== activePointerId) return;
    // Use the newest coalesced sample when the browser batches moves.
    let x = e.clientX;
    if (typeof e.getCoalescedEvents === 'function') {
      const c = e.getCoalescedEvents();
      if (c && c.length) x = c[c.length - 1].clientX;
    }
    aimAtClientX(x);
  });
  wellFrame.addEventListener('pointerup', (e) => {
    if (!isAiming || e.pointerId !== activePointerId) return;
    endAim(e.clientX);
  });
  wellFrame.addEventListener('pointercancel', (e) => {
    if (e.pointerId === activePointerId) cancelAim();
  });
} else {
  // Touch fallback for WebViews without Pointer Events.
  const findTouch = (list, id) => { for (const t of list) if (t.identifier === id) return t; return null; };
  wellFrame.addEventListener('touchstart', (e) => {
    if (!canAim() || isAiming || !e.changedTouches.length) return;
    const t = e.changedTouches[0];
    activeTouchId = t.identifier;
    beginAim(t.clientX);
    e.preventDefault();
  }, { passive: false });
  wellFrame.addEventListener('touchmove', (e) => {
    if (!isAiming) return;
    const t = findTouch(e.changedTouches, activeTouchId) || findTouch(e.touches, activeTouchId);
    if (t) aimAtClientX(t.clientX);
    e.preventDefault();
  }, { passive: false });
  wellFrame.addEventListener('touchend', (e) => {
    if (!isAiming) return;
    const t = findTouch(e.changedTouches, activeTouchId);
    if (t) endAim(t.clientX);
  });
  wellFrame.addEventListener('touchcancel', cancelAim);
}

window.addEventListener('blur', cancelAim);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAim(); });

// ==================== BUTTON WIRING ====================
$('btn-play').addEventListener('click', () => { audio.playTap(); startNewRun(); });
$('btn-home-shop').addEventListener('click', () => { audio.playTap(); openModal('modal-shop'); });
$('home-shop-btn').addEventListener('click', () => { audio.playTap(); openModal('modal-shop'); });
$('home-coin-pill').addEventListener('click', () => { audio.playTap(); openModal('modal-shop'); });
$('hud-coin-pill').addEventListener('click', () => { audio.playTap(); openModal('modal-shop'); });
$('home-settings-btn').addEventListener('click', () => { audio.playTap(); openModal('modal-settings'); });
$('hud-help-btn').addEventListener('click', () => { audio.playTap(); openModal('modal-help'); });
$('close-help').addEventListener('click', () => { audio.playTap(); closeModal('modal-help'); });
$('btn-help-gotit').addEventListener('click', () => { audio.playTap(); closeModal('modal-help'); });
$('hud-settings-btn').addEventListener('click', () => { audio.playTap(); openModal('modal-settings'); });
$('btn-back-home').addEventListener('click', () => { audio.playTap(); returnToMenu(); });

$('close-shop').addEventListener('click', () => {
  audio.playTap();
  closeModal('modal-shop');
  // Never leave an overflowed/finished run with no visible sheet (frozen board)
  if (shopReturnModal) {
    openModal(shopReturnModal, { fromShopReturn: true });
    shopReturnModal = null;
  } else if (engine.isOverflowed && activeScreen === 'game' && !isOpen('modal-revive') && !isOpen('modal-gameover')) {
    openModal(runFinalized ? 'modal-gameover' : 'modal-revive', { fromShopReturn: true });
  }
});
$('close-settings').addEventListener('click', () => { audio.playTap(); closeModal('modal-settings'); });

$('btn-pulse').addEventListener('click', handleGravityPulse);
$('btn-swap').addEventListener('click', handleCometSwap);
$('btn-zap').addEventListener('click', handleStarZap);

$('toggle-sound').addEventListener('click', () => {
  save.sound = !save.sound;
  audio.setPreferences({ sound: save.sound });
  persistSave();
  refreshHUD();
  if (save.sound) audio.playTap();
});

$('toggle-haptics').addEventListener('click', () => {
  save.haptics = !save.haptics;
  audio.setPreferences({ haptics: save.haptics });
  persistSave();
  refreshHUD();
  audio.playTap();
});

$('btn-restart-run').addEventListener('click', () => { audio.playTap(); startNewRun(); });

async function doRestore() {
  audio.playTap();
  $('shop-status').textContent = 'Restoring...';
  const res = await iap.restorePurchases();
  if (res.productIds && res.productIds.length > 0) {
    grantEntitlements(res.productIds);
    $('shop-status').textContent = 'Purchases restored!';
    showToast('Purchases restored!');
  } else {
    $('shop-status').textContent = 'Up to date.';
    showToast('No previous purchases found.');
  }
}
$('btn-restore-purchases').addEventListener('click', doRestore);
$('btn-settings-restore').addEventListener('click', doRestore);

// Revive sheet: Watch Ad is the primary CTA whenever the player has < 130 coins;
// otherwise the 120-coin Continue button is promoted to primary.
function refreshReviveButtons() {
  const short = save.coins < ECONOMY.reviveCoinCost;
  const adBtn = $('btn-revive-ad');
  const coinBtn = $('btn-revive-coins');
  $('revive-coins-label').textContent = short
    ? `CONTINUE \u00b7 ${ECONOMY.reviveCoinCost} COINS (NEED ${(ECONOMY.reviveCoinCost - save.coins).toLocaleString()}c)`
    : `CONTINUE FOR ${ECONOMY.reviveCoinCost} COINS`;
  // §15: unaffordable coin Revive is quietly disabled/muted; it never opens the Shop.
  coinBtn.disabled = short;
  coinBtn.classList.toggle('is-unaffordable', short);
  coinBtn.setAttribute('aria-disabled', short ? 'true' : 'false');
  adBtn.classList.toggle('btn-primary-3d', short);
  adBtn.classList.toggle('is-secondary', !short);
  adBtn.classList.toggle('btn-secondary-3d', !short);
  coinBtn.classList.toggle('is-primary', !short);
  const actions = adBtn.parentElement;
  if (short) actions.insertBefore(adBtn, coinBtn);
  else actions.insertBefore(coinBtn, adBtn);
}

// Revive modal buttons
$('btn-revive-ad').addEventListener('click', async () => {
  audio.playTap();
  const ok = await ads.showRewardedVideo('revive');
  if (ok) {
    closeModal('modal-revive');
    engine.reviveClearTop();
    audio.playPulse();
    showComboBanner('COSMIC REVIVE!');
    refreshHUD();
  } else {
    showToast('Ad not ready — try coins or restart.');
  }
});

$('btn-revive-coins').addEventListener('click', () => {
  audio.playTap();
  if (save.coins >= ECONOMY.reviveCoinCost) {
    save.coins -= ECONOMY.reviveCoinCost;
    persistSave();
    closeModal('modal-revive');
    engine.reviveClearTop();
    audio.playPulse();
    showComboBanner('COSMIC REVIVE!');
    refreshHUD();
  }
  // Unaffordable: the button is disabled, and even if reached it never opens the Shop.
});

$('btn-revive-decline').addEventListener('click', () => { audio.playTap(); finalizeRun(); });
$('btn-play-again').addEventListener('click', async () => {
  audio.playTap();
  // §16: interstitial only on the finalized run-end transition, after the loss flow is done.
  if (runFinalized) await ads.maybeShowInterstitialOnRunEndTransition('play_again').catch(() => {});
  startNewRun();
});
$('btn-over-shop').addEventListener('click', () => { audio.playTap(); shopReturnModal = 'modal-gameover'; closeModal('modal-gameover'); openModal('modal-shop'); });
$('btn-over-home').addEventListener('click', async () => {
  audio.playTap();
  if (runFinalized) await ads.maybeShowInterstitialOnRunEndTransition('home').catch(() => {});
  returnToMenu();
});

// ==================== BACKGROUND & HERO ORBIT ANIMATION ====================
const bgStars = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 137.5) % 100) / 100,
  y: ((i * 73.1 + 19) % 100) / 100,
  r: 0.7 + (i % 4) * 0.45,
  p: i * 0.9,
}));

function renderBackdrop(t) {
  const ctx = bgCanvas.getContext('2d');
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (bgCanvas.width !== Math.round(w * dpr) || bgCanvas.height !== Math.round(h * dpr)) {
    bgCanvas.width = Math.round(w * dpr);
    bgCanvas.height = Math.round(h * dpr);
  }
  ctx.save();
  ctx.scale(dpr, dpr);

  const g = ctx.createRadialGradient(w * 0.5, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  g.addColorStop(0, '#103b45');
  g.addColorStop(0.5, '#0b2c34');
  g.addColorStop(1, '#061c22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle nebula glow blobs
  const n1 = ctx.createRadialGradient(w * 0.18, h * 0.22, 10, w * 0.18, h * 0.22, Math.min(w, h) * 0.45);
  n1.addColorStop(0, 'rgba(70, 190, 190, 0.14)');
  n1.addColorStop(1, 'rgba(70, 190, 190, 0)');
  ctx.fillStyle = n1;
  ctx.fillRect(0, 0, w, h);

  const n2 = ctx.createRadialGradient(w * 0.84, h * 0.78, 10, w * 0.84, h * 0.78, Math.min(w, h) * 0.48);
  n2.addColorStop(0, 'rgba(255, 154, 60, 0.15)');
  n2.addColorStop(1, 'rgba(255, 154, 60, 0)');
  ctx.fillStyle = n2;
  ctx.fillRect(0, 0, w, h);

  for (const s of bgStars) {
    ctx.globalAlpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.p));
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderHeroOrbits(t) {
  if (activeScreen !== 'home') return;
  const ctx = heroCanvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 340, h = 230;
  if (heroCanvas.width !== w * dpr || heroCanvas.height !== h * dpr) {
    heroCanvas.width = w * dpr;
    heroCanvas.height = h * dpr;
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5, cy = h * 0.52;
  // Glowing orbital rings
  ctx.strokeStyle = 'rgba(242, 198, 109, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 134, 62, -0.14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 214, 92, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 94, 42, 0.18, 0, Math.PI * 2);
  ctx.stroke();

  // Center Aurelia ringed planet
  drawPlanet(ctx, 5, cx, cy, 46, Math.sin(t * 0.6) * 0.15);

  // Orbiting jewel moons & worlds
  const orbiters = [
    { tier: 3, rx: 134, ry: 62, rot: -0.14, speed: 0.7, phase: 0.4, r: 22 },
    { tier: 8, rx: 134, ry: 62, rot: -0.14, speed: 0.7, phase: 3.55, r: 24 },
    { tier: 4, rx: 94, ry: 42, rot: 0.18, speed: -0.95, phase: 1.9, r: 17 },
    { tier: 2, rx: 94, ry: 42, rot: 0.18, speed: -0.95, phase: 5.0, r: 15 },
    { tier: 0, rx: 148, ry: 74, rot: 0.05, speed: 0.5, phase: 2.6, r: 11 },
  ];
  for (const o of orbiters) {
    const a = t * o.speed + o.phase;
    const lx = Math.cos(a) * o.rx;
    const ly = Math.sin(a) * o.ry;
    const x = cx + lx * Math.cos(o.rot) - ly * Math.sin(o.rot);
    const y = cy + lx * Math.sin(o.rot) + ly * Math.cos(o.rot);
    drawPlanet(ctx, o.tier, x, y, o.r, t * 0.4);
  }
  ctx.restore();
}

// ==================== MAIN GAME LOOP ====================
function processEngineEvents() {
  const evts = engine.consumeEvents();
  if (evts.length === 0) return;

  let hudDirty = false;
  for (const ev of evts) {
    if (ev.type === 'drop') {
      audio.playDrop(ev.tier);
      hudDirty = true;
    } else if (ev.type === 'collide') {
      audio.playCollide(ev.intensity);
    } else if (ev.type === 'merge') {
      audio.playMerge(ev.tier, ev.combo);
      renderer.addMergeBurst(ev.x, ev.y, ev.tier, ev.points, ev.combo);
      if (ev.coins > 0) {
        save.coins += ev.coins;
        audio.playCoin();
      }
      if (ev.combo >= 2) showComboBanner(`SUPERNOVA ×${ev.combo}!`);
      if (engine.score > save.bestScore) save.bestScore = engine.score;
      if (ev.tier > save.bestTier) save.bestTier = ev.tier;
      persistSave();
      hudDirty = true;
    } else if (ev.type === 'supernova') {
      audio.playPulse();
      renderer.addMergeBurst(ev.x, ev.y, 10, ev.points, ev.combo);
      save.coins += ev.coins;
      persistSave();
      showComboBanner('COSMIC ANNIHILATION!');
      hudDirty = true;
    } else if (ev.type === 'milestone') {
      if (ev.coins > 0) {
        save.coins += ev.coins;
        persistSave();
        audio.playCoin();
        showToast(`Milestone! +${ev.coins} Stardust Coins`);
      }
      hudDirty = true;
    } else if (ev.type === 'revive') {
      renderer.addReviveBurst(ev.removed);
      hudDirty = true;
    } else if (ev.type === 'overflow') {
      audio.playOverflow();
      renderer.addOverflowFlash();
      clearTimeout(overflowRevealTimer);
      overflowRevealTimer = setTimeout(() => {
        overflowRevealTimer = null;
        if (activeScreen !== 'game' || !engine.isOverflowed) return;
        showOverflowSheet();
      }, OVERFLOW_REVEAL_MS);
      hudDirty = true;
    }
  }
  if (hudDirty) refreshHUD();
}

let overflowRevealTimer = null;
const OVERFLOW_REVEAL_MS = 650;
function showOverflowSheet() {
      if (engine.revivesUsed < 1) {
        $('revive-score').textContent = engine.score.toLocaleString();
        $('revive-best').textContent = Math.max(save.bestScore, engine.score).toLocaleString();
        ads.noteReviveOffered();
        openModal('modal-revive');
      } else {
        finalizeRun();
      }
  refreshReviveButtons();
}

function tick(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  const tSec = now / 1000;

  renderBackdrop(tSec);
  if (activeScreen === 'home') {
    renderHeroOrbits(tSec);
  } else {
    engine.step(dt);
    processEngineEvents();
    renderer.updateEffects(dt);
    renderer.render(engine);
  }
  requestAnimationFrame(tick);
}

// ==================== INIT & QA HOOKS ====================
audio.setPreferences({ sound: save.sound, haptics: save.haptics });
ads.setAdsRemoved(save.adsRemoved);
ads.onBusyChange((b) => audio.setAdMuted(b));
ads.init();
iap.onEntitlement(grantEntitlements);
iap.init();

renderEvolutionStrip();
refreshHUD();
requestAnimationFrame(tick);

window.__COMET_PLOP__ = {
  debugOverflow: (keepRevives = false) => {
    const used = engine.revivesUsed;
    startNewRun();
    if (keepRevives === true) engine.revivesUsed = used;
    let id = 900, y = WELL.floorY;
    const seq = [7, 6, 7, 6, 5];
    engine.bodies = [];
    for (const tier of seq) {
      y -= TIERS[tier].r;
      engine.bodies.push({ id: id++, tier, r: TIERS[tier].r, mass: TIERS[tier].r ** 2 * 0.01, x: WELL.width / 2, y, vx: 0, vy: 0, angle: 0, omega: 0, age: 3, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 });
      y -= TIERS[tier].r;
    }
    engine.score = 2310;
    engine.bestTierThisRun = 7;
  },
  debugState: () => ({ overflowed: engine.isOverflowed, finalized: runFinalized, revivesUsed: engine.revivesUsed, bestTier: engine.bestTierThisRun, bodies: engine.bodies.length }),
  getAim: () => ({ aimX: engine.aimX, tier: engine.currentTier, r: TIERS[engine.currentTier].r, isAiming, drops: engine.dropsCount, canDrop: engine.canDrop() }),
  getState: () => ({
    screen: activeScreen,
    score: engine.score,
    bodies: engine.bodies.length,
    pulseCharge: engine.pulseCharge,
    coins: save.coins,
    adsRemoved: save.adsRemoved,
  }),
  startGame: () => startNewRun(),
  seedShowcaseBoard: () => {
    fitGameCanvas();
    startNewRun();
    save.dropsEver = 10;
    save.firstCueSeen = true;
    engine.score = 1840;
    engine.bestTierThisRun = 6;
    save.bestScore = Math.max(save.bestScore, 2450);
    save.bestTier = Math.max(save.bestTier, 6);
    engine.pulseCharge = 100;
    engine.currentTier = 3;
    engine.nextTier = 2;
    engine.aimX = 210;
    engine.bodies = [
      { id: 101, tier: 6, r: TIERS[6].r, mass: 37, x: 112, y: WELL.floorY - TIERS[6].r, vx: 0, vy: 0, angle: 0.1, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 102, tier: 5, r: TIERS[5].r, mass: 27, x: 256, y: WELL.floorY - TIERS[5].r, vx: 0, vy: 0, angle: -0.1, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 103, tier: 4, r: TIERS[4].r, mass: 18, x: 332, y: WELL.floorY - TIERS[4].r, vx: 0, vy: 0, angle: 0.2, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 104, tier: 4, r: TIERS[4].r, mass: 18, x: 188, y: 368, vx: 0, vy: 0, angle: -0.2, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 105, tier: 3, r: TIERS[3].r, mass: 12, x: 96,  y: 344, vx: 0, vy: 0, angle: 0.15, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 106, tier: 3, r: TIERS[3].r, mass: 12, x: 294, y: 360, vx: 0, vy: 0, angle: -0.1, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 107, tier: 2, r: TIERS[2].r, mass: 7.8, x: 156, y: 298, vx: 0, vy: 0, angle: 0.3, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 108, tier: 2, r: TIERS[2].r, mass: 7.8, x: 244, y: 314, vx: 0, vy: 0, angle: -0.2, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 109, tier: 1, r: TIERS[1].r, mass: 4.8, x: 332, y: 306, vx: 0, vy: 0, angle: 0.1, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
      { id: 110, tier: 0, r: TIERS[0].r, mass: 2.9, x: 204, y: 274, vx: 0, vy: 0, angle: 0, omega: 0, age: 4, squash: 0, squashVel: 0, squashAngle: 0, flash: 0 },
    ];
    for (let i = 0; i < 45; i++) engine.step(1 / 60);
    renderer.addMergeBurst(194, 340, 4, 104, 2);
    refreshHUD();
  },
  triggerPulsePreview: () => {
    engine.pulseCharge = 100;
    handleGravityPulse();
    for (let i = 0; i < 8; i++) {
      engine.step(1 / 60);
      renderer.updateEffects(1 / 60);
    }
    renderer.render(engine);
  },
  openShop: () => openModal('modal-shop'),
  qaSetCoins: (n) => { save.coins = n; persistSave(); refreshHUD(); refreshReviveButtons(); },
  isFirstCueVisible: () => !save.firstCueSeen && !$('onboarding-guide').classList.contains('hidden'),
  qaDeclinedBoosters: () => [...declinedBoosterShortfalls],
  qaSheetLockRemainingMs: () => Math.max(0, Math.round(sheetInputUnlockAt - performance.now())),
  openRevivePreview: () => {
    $('revive-score').textContent = engine.score.toLocaleString();
    $('revive-best').textContent = save.bestScore.toLocaleString();
    openModal('modal-revive');
  },
};
