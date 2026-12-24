// ---------------------------------------------------------------------------
// Wing Pop: Tap & Fly — Build 2 Main App Controller
// Connects WingPopEngine + WingPopRenderer + Audio + AdMob + StoreKit 2 IAP
// ---------------------------------------------------------------------------

import {
  WingPopEngine,
  BIRD_SKINS,
  TRAILS,
  ECONOMY,
  CHAPTERS,
  getStageDef,
  getMedalForScore,
  getNextMedal,
  VIRTUAL_HEIGHT,
} from './engine.js';
import { WingPopRenderer } from './renderer.js';
import { Audio } from './audio.js';
import { Ads } from './ads.js';
import { IAP, IAP_PRODUCTS } from './iap.js';

const SAVE_KEY = 'wingpop_save_v1';
const TIP_SEEN_KEY = 'wingpop_tip_seen_v1';

function isFirstTipSeen() {
  try { return localStorage.getItem(TIP_SEEN_KEY) === '1'; } catch { return false; }
}
function markFirstTipSeen() {
  try { localStorage.setItem(TIP_SEEN_KEY, '1'); } catch {}
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {}
}

// DOM Elements
const canvas = document.getElementById('gameCanvas');
const coinCountEl = document.getElementById('coinCount');
const bestCountEl = document.getElementById('bestCount');
const coinPillBtn = document.getElementById('coinPillBtn');
const menuBtn = document.getElementById('menuBtn');
const hangarBtn = document.getElementById('hangarBtn');
const soundBtn = document.getElementById('soundBtn');
const soundIconOn = document.getElementById('soundIconOn');
const soundIconOff = document.getElementById('soundIconOff');
const helpBtn = document.getElementById('helpBtn');

const flightHud = document.getElementById('flightHud');
const scoreDisplay = document.getElementById('scoreDisplay');
const popComboPill = document.getElementById('popComboPill');
const missionHudCard = document.getElementById('missionHudCard');
const missionStageTag = document.getElementById('missionStageTag');
const missionGoalText = document.getElementById('missionGoalText');
const missionCountText = document.getElementById('missionCountText');
const missionFill = document.getElementById('missionFill');
const feverBarWrap = document.getElementById('feverBarWrap');
const feverLabel = document.getElementById('feverLabel');
const feverStreakText = document.getElementById('feverStreakText');
const feverFill = document.getElementById('feverFill');

const chapterBanner = document.getElementById('chapterBanner');
const chapterBannerSub = document.getElementById('chapterBannerSub');
const chapterBannerName = document.getElementById('chapterBannerName');

const readyOverlay = document.getElementById('readyOverlay');
const modeMissionsBtn = document.getElementById('modeMissionsBtn');
const modeEndlessBtn = document.getElementById('modeEndlessBtn');
const stagePreviewPill = document.getElementById('stagePreviewPill');
const onboardingCue = document.getElementById('onboardingCue');
const onboardingText = document.getElementById('onboardingText');

const powerupTray = document.getElementById('powerupTray');
const btnShield = document.getElementById('btnShield');
const btnSlowmo = document.getElementById('btnSlowmo');
const btnMagnet = document.getElementById('btnMagnet');
const badgeShield = document.getElementById('badgeShield');
const badgeSlowmo = document.getElementById('badgeSlowmo');
const badgeMagnet = document.getElementById('badgeMagnet');

const toastBanner = document.getElementById('toastBanner');

const gameOverModal = document.getElementById('gameOverModal');
const newBestPill = document.getElementById('newBestPill');
const medalArt = document.getElementById('medalArt');
const medalName = document.getElementById('medalName');
const goScore = document.getElementById('goScore');
const goBest = document.getElementById('goBest');
const goCoins = document.getElementById('goCoins');
const reviveSection = document.getElementById('reviveSection');
const reviveAdBtn = document.getElementById('reviveAdBtn');
const reviveCoinsBtn = document.getElementById('reviveCoinsBtn');
const doubleCoinsBtn = document.getElementById('doubleCoinsBtn');
const doubleCoinsLabel = document.getElementById('doubleCoinsLabel');
const restartBtn = document.getElementById('restartBtn');
const goMenuBtn = document.getElementById('goMenuBtn');
const goShopBtn = document.getElementById('goShopBtn');

const stageClearModal = document.getElementById('stageClearModal');
const scChapterTag = document.getElementById('scChapterTag');
const scTitle = document.getElementById('scTitle');
const scMissionSub = document.getElementById('scMissionSub');
const scStarsRow = document.getElementById('scStarsRow');
const scPops = document.getElementById('scPops');
const scCombo = document.getElementById('scCombo');
const scReward = document.getElementById('scReward');
const nextStageBtn = document.getElementById('nextStageBtn');
const scMenuBtn = document.getElementById('scMenuBtn');
const scShopBtn = document.getElementById('scShopBtn');

const shopModal = document.getElementById('shopModal');
const closeShopBtn = document.getElementById('closeShopBtn');
const shopTabs = [...document.querySelectorAll('.shop-tab')];
const shopTabStore = document.getElementById('shopTabStore');
const shopTabBirds = document.getElementById('shopTabBirds');
const shopTabTrails = document.getElementById('shopTabTrails');
const iapList = document.getElementById('iapList');
const birdsGrid = document.getElementById('birdsGrid');
const trailsGrid = document.getElementById('trailsGrid');
const freeCoinsAdBtn = document.getElementById('freeCoinsAdBtn');
const freePowerupAdBtn = document.getElementById('freePowerupAdBtn');
const restorePurchasesBtn = document.getElementById('restorePurchasesBtn');

const helpModal = document.getElementById('helpModal');
const closeHelpBtn = document.getElementById('closeHelpBtn');
const helpGotItBtn = document.getElementById('helpGotItBtn');

// Core Instances
const engine = new WingPopEngine(loadSave());
const renderer = new WingPopRenderer(canvas);

Audio.setEnabled(engine.save.soundEnabled);
Audio.setHapticsEnabled(engine.save.hapticsEnabled);
Ads.init(engine.save.adsRemoved);
Ads.onBusyChange((b) => Audio.setMutedByAd(b));

IAP.onEntitlement((prod) => {
  if (prod.id.endsWith('.remove_ads') && !engine.save.adsRemoved) {
    engine.applyIapGrant(prod.grant);
    Ads.setAdsRemoved(true);
    persistSave(engine.save);
    renderShop();
  } else if (prod.id.endsWith('.starter_pack') && !engine.save.starterPackPurchased) {
    engine.applyIapGrant(prod.grant);
    persistSave(engine.save);
    updateHud();
    renderShop();
  }
});
IAP.init().then(() => renderShop()).catch(() => {});

let toastTimer = null;
function showToast(msg) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBanner.classList.add('hidden'), 2000);
}

let chapterBannerTimer = null;
function showChapterBanner(chapterIdx) {
  const ch = CHAPTERS[chapterIdx] || CHAPTERS[0];
  chapterBannerSub.textContent = `CHAPTER ${chapterIdx + 1}`;
  chapterBannerName.textContent = ch.name.toUpperCase();
  chapterBanner.classList.remove('hidden');
  clearTimeout(chapterBannerTimer);
  chapterBannerTimer = setTimeout(() => chapterBanner.classList.add('hidden'), 2000);
}

function isModalOpen() {
  return (
    !gameOverModal.classList.contains('hidden') ||
    !stageClearModal.classList.contains('hidden') ||
    !shopModal.classList.contains('hidden') ||
    !helpModal.classList.contains('hidden')
  );
}

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  renderer.resize(w, h, dpr);
  engine.setViewport(w / Math.max(1, h));
}
window.addEventListener('resize', handleResize);
handleResize();
engine.resetRun('ready');

// ---------- CUSTOM VECTOR ART BUILDERS (ZERO SYSTEM EMOJIS) ----------
function makeStarSvg(lit) {
  return `<svg class="sc-star-svg ${lit ? '' : 'dim'}" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 4L29.6 16.8L43.5 18.2L33 27.4L36.2 41L24 33.8L11.8 41L15 27.4L4.5 18.2L18.4 16.8Z"
      fill="${lit ? 'url(#wpCrownGrad)' : '#475569'}" stroke="${lit ? '#FEF08A' : '#64748B'}" stroke-width="2.4" stroke-linejoin="round" />
  </svg>`;
}

function makeMedalSvg(medal) {
  if (!medal) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="rgba(148,163,184,0.2)" stroke="rgba(186,230,253,0.4)" stroke-width="3" stroke-dasharray="5 4" />
      <path d="M32 22L35.5 30L44 31L37.5 36.8L39.4 45L32 40.5L24.6 45L26.5 36.8L20 31L28.5 30Z" fill="rgba(186,230,253,0.35)" />
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M21 6H29L32 18H24Z" fill="#EF4444" />
    <path d="M35 6H43L40 18H32Z" fill="#3B82F6" />
    <circle cx="32" cy="37" r="22" fill="${medal.color}" stroke="${medal.rim}" stroke-width="3.5" />
    <circle cx="32" cy="37" r="16.5" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2" />
    <path d="M32 24L35.6 32.3L44.5 33.1L37.8 39L39.8 47.6L32 43L24.2 47.6L26.2 39L19.5 33.1L28.4 32.3Z" fill="#FFFBEB" />
  </svg>`;
}

function makeIapArtSvg(art) {
  if (art === 'starter') {
    return `<svg viewBox="0 0 48 48"><rect x="6" y="14" width="36" height="26" rx="7" fill="url(#wpCoinGrad)" stroke="#92400E" stroke-width="2.4"/><path d="M6 23H42" stroke="#92400E" stroke-width="2.4"/><circle cx="24" cy="23" r="5" fill="#FFFBEB" stroke="#92400E" stroke-width="2"/><path d="M24 5L26.5 11L33 12L28 16L29.5 22L24 18.8L18.5 22L20 16L15 12L21.5 11Z" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.4"/></svg>`;
  }
  if (art === 'noads') {
    return `<svg viewBox="0 0 48 48"><path d="M24 5L40 11.5V23.5C40 33.5 33 41 24 44C15 41 8 33.5 8 23.5V11.5Z" fill="url(#wpShieldGrad)" stroke="#FFFFFF" stroke-width="2.2"/><path d="M16 17L32 33M32 17L16 33" stroke="#FFF1F2" stroke-width="3.6" stroke-linecap="round"/></svg>`;
  }
  if (art === 'vault') {
    return `<svg viewBox="0 0 48 48"><rect x="5" y="10" width="38" height="30" rx="8" fill="url(#wpCrownGrad)" stroke="#78350F" stroke-width="2.5"/><circle cx="24" cy="25" r="9" fill="#FEF9C3" stroke="#92400E" stroke-width="2.2"/><path d="M24 18V32M17 25H31" stroke="#B45309" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }
  if (art === 'chest') {
    return `<svg viewBox="0 0 48 48"><rect x="7" y="15" width="34" height="24" rx="6" fill="#38BDF8" stroke="#E0F2FE" stroke-width="2.2"/><path d="M7 24H41" stroke="#0369A1" stroke-width="2.5"/><circle cx="24" cy="24" r="5" fill="url(#wpCoinGrad)" stroke="#78350F" stroke-width="1.8"/></svg>`;
  }
  return `<svg viewBox="0 0 48 48"><circle cx="24" cy="25" r="17" fill="url(#wpCoinGrad)" stroke="#92400E" stroke-width="2.4"/><path d="M24 14L26.8 21.2L34 24L26.8 26.8L24 34L21.2 26.8L14 24L21.2 21.2Z" fill="#FFFBEB"/></svg>`;
}

function makeBirdPreviewSvg(skin) {
  return `<svg viewBox="0 0 64 48" aria-hidden="true">
    <path d="M16 24L6 18L10 25L7 31L16 28Z" fill="${skin.bodyBottom}" />
    <ellipse cx="32" cy="25" rx="17" ry="14" fill="${skin.bodyTop}" stroke="${skin.bodyBottom}" stroke-width="2" />
    <ellipse cx="35" cy="30" rx="10" ry="7" fill="${skin.belly}" />
    ${skin.hasCrown
      ? '<path d="M25 12L24 4L30 9L33 3L36 9L41 5L39 12Z" fill="#FACC15" stroke="#B45309" stroke-width="1.5" />'
      : `<path d="M28 12Q32 3 38 9Q35 13 33 13Z" fill="${skin.crest}" />`}
    <path d="M47 22L59 25.5L47 29Z" fill="${skin.beak}" />
    <circle cx="39" cy="21" r="5" fill="#FFFFFF" />
    <circle cx="40.5" cy="21" r="2.6" fill="#0F172A" />
    <circle cx="41.4" cy="20" r="1" fill="#FFFFFF" />
    <ellipse cx="28" cy="27" rx="9" ry="5.5" fill="${skin.wing}" stroke="rgba(255,255,255,0.6)" stroke-width="1.2" />
  </svg>`;
}

function makeTrailPreviewSvg(trail) {
  const dots = trail.colors.map((c, i) => {
    const cx = 12 + i * (40 / Math.max(1, trail.colors.length - 1));
    const cy = 24 + Math.sin(i * 1.4) * 7;
    const r = 4.5 + (i === trail.colors.length - 1 ? 3 : 1.5);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" />`;
  }).join('');
  return `<svg viewBox="0 0 64 48" aria-hidden="true">${dots}</svg>`;
}

// ---------- HUD & UI SYNC ----------
function updateHud() {
  coinCountEl.textContent = String(engine.save.coins);
  bestCountEl.textContent = String(engine.save.bestScore);

  soundIconOn.classList.toggle('hidden', !engine.save.soundEnabled);
  soundIconOff.classList.toggle('hidden', engine.save.soundEnabled);

  const isPlaying = engine.state === 'playing';
  const isReady = engine.state === 'ready';

  readyOverlay.classList.toggle('hidden', !isReady);
  flightHud.classList.toggle('hidden', !isPlaying);
  menuBtn.classList.toggle('hidden', !isPlaying);
  if (powerupTray) powerupTray.classList.toggle('tray-locked', !isPlaying);
  btnShield.disabled = !isPlaying;
  btnSlowmo.disabled = !isPlaying;
  btnMagnet.disabled = !isPlaying;

  if (isReady) {
    const isMissions = engine.save.mode === 'missions';
    modeMissionsBtn.classList.toggle('active', isMissions);
    modeMissionsBtn.setAttribute('aria-selected', String(isMissions));
    modeEndlessBtn.classList.toggle('active', !isMissions);
    modeEndlessBtn.setAttribute('aria-selected', String(!isMissions));

    if (isMissions) {
      const st = getStageDef(engine.save.currentStage);
      const ch = CHAPTERS[st.chapter] || CHAPTERS[0];
      stagePreviewPill.textContent = `Stage ${st.id} · ${ch.name} · ${st.label}`;
    } else {
      stagePreviewPill.textContent = `Endless High Score · Best ${engine.save.bestScore} · 3 Sky Chapters`;
    }
    onboardingText.textContent = 'Tap to flap · Hold to glide!';
  }
  onboardingCue.classList.toggle('hidden', !isReady || isFirstTipSeen());

  scoreDisplay.textContent = String(engine.score);

  // POP COMBO pill
  if (isPlaying && engine.popCombo >= 2) {
    popComboPill.textContent = `POP COMBO x${engine.popCombo}`;
    popComboPill.classList.remove('hidden');
  } else {
    popComboPill.classList.add('hidden');
  }

  // Stage Mission live progress bar
  const mp = engine.getMissionProgress();
  if (isPlaying && mp) {
    missionHudCard.classList.remove('hidden');
    missionStageTag.textContent = `STAGE ${mp.stage.id}`;
    missionGoalText.textContent = mp.stage.label;
    missionCountText.textContent = mp.items.map((it) => `${it.cur}/${it.target}`).join(' · ');
    missionFill.style.width = Math.round(mp.pct * 100) + '%';
  } else {
    missionHudCard.classList.add('hidden');
  }

  // Fever meter
  if (engine.feverActive) {
    feverBarWrap.classList.add('active');
    feverLabel.textContent = 'FEVER 2X!';
    feverStreakText.textContent = Math.ceil(engine.feverTimer) + 's';
    feverFill.style.width = Math.max(4, (engine.feverTimer / ECONOMY.feverDurationSec) * 100) + '%';
  } else {
    feverBarWrap.classList.remove('active');
    feverLabel.textContent = 'FEVER';
    feverStreakText.textContent = `${Math.min(ECONOMY.feverChargeRequired, engine.feverCharge)} / ${ECONOMY.feverChargeRequired}`;
    feverFill.style.width = (Math.min(1, engine.feverCharge / ECONOMY.feverChargeRequired) * 100) + '%';
  }

  // Power-up badges & active states
  const setBadge = (el, btn, stock, cost, active, timer, decimals = false) => {
    btn.classList.toggle('active', active);
    btn.classList.toggle('expiring', active && timer > 0 && timer <= 1.0);
    if (active && timer > 0) el.textContent = (decimals ? timer.toFixed(1) : Math.ceil(timer)) + 's';
    else if (active) el.textContent = 'ON';
    else if (stock > 0) el.textContent = 'x' + stock;
    else el.textContent = cost + 'c';
  };
  setBadge(badgeShield, btnShield, engine.save.stocks.shield, ECONOMY.powerUpCosts.shield, engine.shieldTimer > 0, engine.shieldTimer, true);
  setBadge(badgeSlowmo, btnSlowmo, engine.save.stocks.slowmo, ECONOMY.powerUpCosts.slowmo, engine.slowMoTimer > 0, engine.slowMoTimer);
  setBadge(badgeMagnet, btnMagnet, engine.save.stocks.magnet, ECONOMY.powerUpCosts.magnet, engine.magnetTimer > 0, engine.magnetTimer);
}

const GAME_OVER_LOCKOUT_MS = 700;
let gameOverUnlockAt = 0;
function isGameOverLocked() {
  return !gameOverModal.classList.contains('hidden') && performance.now() < gameOverUnlockAt;
}

function showGameOverModal() {
  const medal = getMedalForScore(engine.score);
  const next = getNextMedal(engine.score);

  goScore.textContent = String(engine.score);
  goBest.textContent = String(engine.save.bestScore);
  goCoins.textContent = '+' + engine.runCoins;
  newBestPill.classList.toggle('hidden', !engine.newBestThisRun);

  medalArt.innerHTML = makeMedalSvg(medal);
  if (medal) {
    medalName.textContent = medal.name;
    Audio.medal();
  } else if (next) {
    medalName.textContent = `${next.minScore - engine.score} to ${next.name}`;
  }

  const canRevive = !engine.reviveUsed;
  reviveSection.classList.toggle('hidden', !canRevive);
  const shortOnReviveCoins = engine.save.coins < ECONOMY.reviveCoinCost;
  reviveCoinsBtn.disabled = shortOnReviveCoins;
  reviveSection.querySelector('.revive-actions')?.classList.toggle('ad-primary', shortOnReviveCoins);

  const canDouble = !engine.doubleCoinsClaimed && engine.runCoins > 0;
  doubleCoinsBtn.classList.toggle('hidden', !canDouble);
  if (canDouble) doubleCoinsLabel.textContent = `2x Run Coins (+${engine.runCoins} Free)`;

  gameOverUnlockAt = performance.now() + GAME_OVER_LOCKOUT_MS;
  gameOverModal.classList.remove('hidden');
}

function showStageClearModal(ev) {
  const st = typeof ev.stage === 'object' ? ev.stage : getStageDef(ev.stage || 1);
  const chIdx = st.chapter ?? ev.chapter ?? 0;
  const ch = CHAPTERS[chIdx] || CHAPTERS[0];
  scChapterTag.textContent = `CHAPTER ${chIdx + 1} · ${ch.name.toUpperCase()}`;
  scTitle.textContent = `STAGE ${st.id} CLEAR!`;
  scMissionSub.textContent = st.label || ev.title || '';
  scStarsRow.innerHTML = [1, 2, 3].map((i) => makeStarSvg(i <= ev.stars)).join('');
  scPops.textContent = String(ev.pops ?? engine.bubblesPopped);
  scCombo.textContent = 'x' + Math.max(1, ev.maxCombo ?? engine.maxPopCombo);
  scReward.textContent = '+' + ev.reward;
  stageClearModal.classList.remove('hidden');
}

function returnToMenu() {
  clearTimeout(chapterBannerTimer);
  chapterBanner.classList.add('hidden');
  gameOverUnlockAt = 0;
  gameOverModal.classList.add('hidden');
  stageClearModal.classList.add('hidden');
  shopModal.classList.add('hidden');
  helpModal.classList.add('hidden');
  engine.pointerUp();
  renderer.clearEffects();
  engine.resetRun('ready');
  updateHud();
  Audio.uiTap();
}

function instantRestart() {
  const t0 = performance.now();
  returnToMenu();
  return performance.now() - t0;
}

// ---------- SHOP & HANGAR RENDERING ----------
function renderShop() {
  iapList.innerHTML = '';
  for (const prod of []) { // YT Playables build: real-money IAP cards removed
    const owned =
      (prod.id.endsWith('.remove_ads') && engine.save.adsRemoved) ||
      (prod.id.endsWith('.starter_pack') && engine.save.starterPackPurchased);

    const card = document.createElement('div');
    card.className = 'shop-item-card' + (prod.badge === 'BEST VALUE' || prod.badge === 'POPULAR' ? ' featured' : '');
    card.dataset.productId = prod.id;

    card.innerHTML = `
      ${prod.badge ? `<span class="card-ribbon">${prod.badge}</span>` : ''}
      <div class="shop-art">${makeIapArtSvg(prod.art)}</div>
      <div class="shop-info">
        <div class="shop-name">${prod.name}</div>
        <div class="shop-desc">${prod.description}</div>
      </div>
      <button class="btn-3d ${owned ? 'btn-slate' : 'btn-amber'} btn-buy" type="button" ${owned ? 'disabled' : ''}>
        ${owned ? 'OWNED' : IAP.getDisplayPrice(prod.id)}
      </button>
    `;

    const buyBtn = card.querySelector('.btn-buy');
    if (!owned) {
      buyBtn.addEventListener('click', async () => {
        Audio.uiTap();
        buyBtn.disabled = true;
        const res = await IAP.purchase(prod.id);
        if (res.status === 'purchased') {
          engine.applyIapGrant(prod.grant);
          if (prod.grant.adsRemoved) Ads.setAdsRemoved(true);
          persistSave(engine.save);
          updateHud();
          renderShop();
          Audio.medal();
          showToast(`${prod.name} unlocked!`);
        } else {
          buyBtn.disabled = false;
        }
      });
    }
    iapList.appendChild(card);
  }

  birdsGrid.innerHTML = '';
  for (const skin of BIRD_SKINS) {
    if (skin.exclusiveStarterPack && !engine.save.ownedBirds.includes(skin.id)) continue; // YT Playables: no Starter Pack
    const owned = engine.save.ownedBirds.includes(skin.id);
    const equipped = engine.save.selectedBird === skin.id;
    const card = document.createElement('div');
    card.className = 'hangar-card' + (equipped ? ' equipped' : '');
    card.innerHTML = `
      <div class="hangar-preview">${makeBirdPreviewSvg(skin)}</div>
      <div class="hangar-name">${skin.name}</div>
      <div class="hangar-sub">${skin.tagline}</div>
      <button class="btn-3d ${equipped ? 'btn-emerald' : owned ? 'btn-sky' : skin.exclusiveStarterPack ? 'btn-violet' : 'btn-amber'} hangar-btn" type="button">
        ${equipped ? 'EQUIPPED' : owned ? 'SELECT' : skin.exclusiveStarterPack ? 'STARTER PACK' : `${skin.price} Coins`}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      Audio.uiTap();
      const r = engine.buyOrSelectBird(skin.id);
      if (r.ok) {
        persistSave(engine.save);
        updateHud();
        renderShop();
        showToast(r.action === 'unlocked' ? `Unlocked ${skin.name}!` : `Equipped ${skin.name}`);
      } else if (r.reason === 'starter_pack_only') {
        switchShopTab('shop');
        showToast('Included in Sky Starter Pack!');
      } else {
        showToast(`Need ${skin.price} Coins`);
      }
    });
    birdsGrid.appendChild(card);
  }

  trailsGrid.innerHTML = '';
  for (const trail of TRAILS) {
    const owned = engine.save.ownedTrails.includes(trail.id);
    const equipped = engine.save.selectedTrail === trail.id;
    const card = document.createElement('div');
    card.className = 'hangar-card' + (equipped ? ' equipped' : '');
    card.innerHTML = `
      <div class="hangar-preview">${makeTrailPreviewSvg(trail)}</div>
      <div class="hangar-name">${trail.name}</div>
      <button class="btn-3d ${equipped ? 'btn-emerald' : owned ? 'btn-sky' : 'btn-amber'} hangar-btn" type="button">
        ${equipped ? 'EQUIPPED' : owned ? 'SELECT' : `${trail.price} Coins`}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      Audio.uiTap();
      const r = engine.buyOrSelectTrail(trail.id);
      if (r.ok) {
        persistSave(engine.save);
        updateHud();
        renderShop();
        showToast(r.action === 'unlocked' ? `Unlocked ${trail.name}!` : `Equipped ${trail.name}`);
      } else {
        showToast(`Need ${trail.price} Coins`);
      }
    });
    trailsGrid.appendChild(card);
  }
}

function openShop(tabName = 'shop') {
  engine.pointerUp();
  Audio.uiTap();
  switchShopTab(tabName);
  renderShop();
  shopModal.classList.remove('hidden');
}

function switchShopTab(tabName) {
  shopTabs.forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  shopTabStore.classList.toggle('hidden', tabName !== 'shop');
  shopTabBirds.classList.toggle('hidden', tabName !== 'birds');
  shopTabTrails.classList.toggle('hidden', tabName !== 'trails');
}

// ---------- INPUT: TAP TO FLAP + HOLD TO GLIDE ----------
function handleCanvasPointerDown(e) {
  if (isModalOpen()) return;
  if (e && e.target !== canvas) return;
  if (engine.pointerDown()) {
    markFirstTipSeen();
    onboardingCue.classList.add('hidden');
    Audio.flap();
    renderer.spawnParticles(engine.birdX - 10, engine.bird.y + 8, 6, ['#FFFFFF', '#E0F2FE', '#FEF08A'], {
      speedMin: 40, speedMax: 130, sizeMin: 3, sizeMax: 6, life: 0.35, gravity: 120,
    });
    updateHud();
  }
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  handleCanvasPointerDown(e);
});
window.addEventListener('pointerup', () => engine.pointerUp());
window.addEventListener('pointercancel', () => engine.pointerUp());

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (!e.repeat && !isModalOpen()) handleCanvasPointerDown({ target: canvas });
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') engine.pointerUp();
});

// Mode toggle on Title Overlay
for (const btn of [modeMissionsBtn, modeEndlessBtn]) {
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    Audio.uiTap();
    engine.setMode(btn.dataset.mode);
    persistSave(engine.save);
    updateHud();
  });
}

// Power-up tray buttons — instant pointerdown activation (zero thumb-lift drop, never misfires flap!)
for (const btn of [btnShield, btnSlowmo, btnMagnet]) {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (engine.state !== 'playing') return;
    const type = btn.dataset.powerup;
    const res = engine.activatePowerUp(type);
    if (res.ok) {
      Audio.powerup();
      persistSave(engine.save);
      updateHud();
      const labels = { slowmo: 'Slow-Mo Breeze!', magnet: 'Star Magnet ON!' };
      if (labels[type]) renderer.spawnPopup(engine.birdX, engine.bird.y - 44, labels[type], '#BAE6FD', 24);
      renderer.spawnParticles(engine.birdX, engine.bird.y, 14, ['#38BDF8', '#FEF08A', '#FFFFFF'], {
        speedMin: 90, speedMax: 220, life: 0.45,
      });
    } else if (res.reason === 'insufficient_coins') {
      showToast(`Need ${res.cost}c — Watch Ad in Shop for Free!`);
    } else if (res.reason === 'already_active') {
      showToast('Shield already active!');
    }
  });
}

// HUD & Menu buttons (every return path cleanly resets via returnToMenu() — ZERO frozen bird!)
menuBtn.addEventListener('click', (e) => { e.stopPropagation(); returnToMenu(); });
goMenuBtn.addEventListener('click', () => { if (isGameOverLocked()) return; returnToMenu(); Ads.maybeShowInterstitialAfterRun().catch(() => {}); });
scMenuBtn.addEventListener('click', () => returnToMenu());
coinPillBtn.addEventListener('click', () => openShop('shop'));
hangarBtn.addEventListener('click', () => openShop('birds'));
goShopBtn.addEventListener('click', () => { if (isGameOverLocked()) return; gameOverModal.classList.add('hidden'); openShop('shop'); });
scShopBtn.addEventListener('click', () => { stageClearModal.classList.add('hidden'); openShop('shop'); });
closeShopBtn.addEventListener('click', () => {
  Audio.uiTap();
  shopModal.classList.add('hidden');
  if (engine.state === 'gameover' || engine.state === 'stageclear' || engine.state === 'crashing') {
    returnToMenu();
  }
});
shopTabs.forEach((btn) => btn.addEventListener('click', () => { Audio.uiTap(); switchShopTab(btn.dataset.tab); }));

soundBtn.addEventListener('click', () => {
  engine.save.soundEnabled = !engine.save.soundEnabled;
  Audio.setEnabled(engine.save.soundEnabled);
  persistSave(engine.save);
  updateHud();
  if (engine.save.soundEnabled) Audio.uiTap();
});

function closeHelp() {
  Audio.uiTap();
  helpModal.classList.add('hidden');
  if (engine.state === 'gameover' || engine.state === 'stageclear' || engine.state === 'crashing') {
    returnToMenu();
  }
}
helpBtn.addEventListener('click', () => { engine.pointerUp(); Audio.uiTap(); helpModal.classList.remove('hidden'); });
closeHelpBtn.addEventListener('click', closeHelp);
helpGotItBtn.addEventListener('click', closeHelp);
window.addEventListener('blur', () => engine.pointerUp());
document.addEventListener('visibilitychange', () => { if (document.hidden) engine.pointerUp(); });

// Stage Clear Next Stage button (<0.3s instant transition!)
nextStageBtn.addEventListener('click', () => {
  stageClearModal.classList.add('hidden');
  Ads.maybeShowInterstitialAfterRun().catch(() => {});
  renderer.clearEffects();
  engine.advanceToNextStage();
  persistSave(engine.save);
  updateHud();
  Audio.uiTap();
});

// Game Over actions
restartBtn.addEventListener('click', () => { if (isGameOverLocked()) return; instantRestart(); Ads.maybeShowInterstitialAfterRun().catch(() => {}); });

reviveAdBtn.addEventListener('click', async () => {
  if (isGameOverLocked()) return;
  Audio.uiTap();
  reviveAdBtn.disabled = true;
  const earned = await Ads.showRewarded('revive');
  reviveAdBtn.disabled = false;
  if (earned) {
    const r = engine.revive('ad');
    if (r.ok) {
      gameOverModal.classList.add('hidden');
      Audio.powerup();
      renderer.spawnPopup(engine.birdX, engine.bird.y - 48, 'SECOND CHANCE!', '#6EE7B7', 26);
      updateHud();
    }
  } else {
    showToast('Ad unavailable — try again');
  }
});

reviveCoinsBtn.addEventListener('click', () => {
  if (isGameOverLocked()) return;
  Audio.uiTap();
  const r = engine.revive('coins');
  if (r.ok) {
    persistSave(engine.save);
    gameOverModal.classList.add('hidden');
    Audio.powerup();
    renderer.spawnPopup(engine.birdX, engine.bird.y - 48, 'SECOND CHANCE!', '#FEF08A', 26);
    updateHud();
  } else {
    showToast(`Need ${ECONOMY.reviveCoinCost} Coins`);
  }
});

doubleCoinsBtn.addEventListener('click', async () => {
  if (isGameOverLocked()) return;
  Audio.uiTap();
  doubleCoinsBtn.disabled = true;
  const earned = await Ads.showRewarded('double_coins');
  doubleCoinsBtn.disabled = false;
  if (earned) {
    const r = engine.claimDoubleRunCoins();
    if (r.ok) {
      persistSave(engine.save);
      goCoins.textContent = '+' + engine.runCoins;
      doubleCoinsBtn.classList.add('hidden');
      updateHud();
      Audio.medal();
      showToast(`+${r.bonus} Bonus Sky Coins!`);
    }
  }
});

freePowerupAdBtn.addEventListener('click', async () => {
  Audio.uiTap();
  freePowerupAdBtn.disabled = true;
  const earned = await Ads.showRewarded('shop_free_powerup');
  freePowerupAdBtn.disabled = false;
  if (earned) {
    engine.save.stocks.shield += 1;
    persistSave(engine.save);
    updateHud();
    Audio.powerup();
    showToast('+1 Free Crystal Shield!');
  }
});

freeCoinsAdBtn.addEventListener('click', async () => {
  Audio.uiTap();
  freeCoinsAdBtn.disabled = true;
  const earned = await Ads.showRewarded('shop_free_coins');
  freeCoinsAdBtn.disabled = false;
  if (earned) {
    engine.save.coins += ECONOMY.freeShopAdCoins;
    persistSave(engine.save);
    updateHud();
    Audio.coin();
    showToast(`+${ECONOMY.freeShopAdCoins} Sky Coins!`);
  }
});

restorePurchasesBtn.addEventListener('click', async () => {
  Audio.uiTap();
  const localOwned = [];
  if (engine.save.adsRemoved) localOwned.push('com.riverdevelopment.wingpop.remove_ads');
  if (engine.save.starterPackPurchased) localOwned.push('com.riverdevelopment.wingpop.starter_pack');
  const res = await IAP.restorePurchases(localOwned);
  if (res.status === 'restored') {
    showToast(res.productIds.length ? `Restored ${res.productIds.length} purchase(s)!` : 'Purchases up to date');
    renderShop();
  } else {
    showToast('Restore failed — try again');
  }
});

// ---------- ENGINE EVENT PROCESSING ----------
function processEngineEvents() {
  const evs = engine.drainEvents();
  for (const ev of evs) {
    if (ev.type === 'bubble_popped') {
      const isCrystal = ev.kind === 'crystal_orb';
      Audio.popBubble(ev.combo, isCrystal);
      renderer.spawnShockwave(ev.x, ev.y, isCrystal ? '#F472B6' : '#FEF08A', isCrystal ? 88 : 68);
      renderer.spawnParticles(ev.x, ev.y, isCrystal ? 18 : 14,
        isCrystal ? ['#FDF2F8', '#F472B6', '#FEF08A', '#C084FC'] : ['#FFFFFF', '#BAE6FD', '#FEF08A', '#F472B6'],
        { speedMin: 80, speedMax: 260, sizeMin: 4, sizeMax: 9, life: 0.55, shape: isCrystal ? 'shard' : 'circle' }
      );
      const txt = ev.combo >= 2 ? `POP x${ev.combo}!` : (isCrystal ? 'ORB POP!' : 'POP!');
      renderer.spawnPopup(ev.x, ev.y - 26, txt, isCrystal ? '#F9A8D4' : '#FEF08A', ev.combo >= 3 ? 28 : 24);
      if (isCrystal) renderer.triggerShake(5);
      persistSave(engine.save);
    } else if (ev.type === 'thermal_entered') {
      Audio.thermal();
      renderer.spawnPopup(engine.birdX + 20, engine.bird.y - 40, 'THERMAL LIFT!', '#FEF08A', 24);
      renderer.spawnParticles(engine.birdX, engine.bird.y + 12, 12, ['#FFFBEB', '#FEF08A', '#FACC15'], {
        speedMin: 40, speedMax: 150, life: 0.5, gravity: -180, upBias: 120,
      });
    } else if (ev.type === 'hazard_cleared') {
      Audio.gate(ev.feverCharge || 3, ev.feverActive);
      const label = ev.feverActive ? '+2 FEVER!' : '+1';
      renderer.spawnPopup(engine.birdX + 24, engine.bird.y - 34, label, ev.feverActive ? '#FDE047' : '#FFFFFF', ev.feverActive ? 28 : 23);
      if (ev.feverActive) {
        renderer.triggerShake(7);
        renderer.spawnParticles(ev.x, ev.y, 18, ['#F472B6', '#FACC15', '#38BDF8', '#34D399', '#FFFFFF'], {
          speedMin: 100, speedMax: 300, sizeMin: 5, sizeMax: 10, life: 0.65, shape: 'shard',
        });
      }
      persistSave(engine.save);
    } else if (ev.type === 'coin_collected') {
      Audio.coin();
      renderer.spawnPopup(ev.x, ev.y - 18, '+' + ev.amount, '#FDE047', 20);
      renderer.spawnParticles(ev.x, ev.y, 8, ['#FEF08A', '#F59E0B', '#FFFFFF'], { speedMin: 50, speedMax: 140, life: 0.35 });
    } else if (ev.type === 'fever_started') {
      Audio.feverStart();
      renderer.triggerShake(9);
      renderer.spawnPopup(engine.birdX + 36, engine.bird.y - 54, 'FEVER RAINBOW DASH!', '#FDE047', 28);
      renderer.spawnParticles(engine.birdX, engine.bird.y, 26, ['#F43F5E', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#C084FC'], {
        speedMin: 120, speedMax: 320, life: 0.75,
      });
    } else if (ev.type === 'chapter_changed') {
      const idx = typeof ev.chapter === 'object' ? ev.chapter.index : ev.chapter;
      showChapterBanner(idx);
    } else if (ev.type === 'stage_cleared') {
      Audio.stageClear();
      renderer.spawnParticles(engine.birdX, engine.bird.y, 32, ['#FEF08A', '#FACC15', '#34D399', '#38BDF8', '#F472B6'], {
        speedMin: 110, speedMax: 340, life: 0.9,
      });
      persistSave(engine.save);
      showStageClearModal(ev);
    } else if (ev.type === 'shield_saved') {
      Audio.shieldSave();
      renderer.triggerShake(11);
      const label = ev.source === 'ground' ? 'SHIELD BOUNCE!' : 'SHIELD SMASH!';
      renderer.spawnPopup(engine.birdX, engine.bird.y - 46, label, '#BAE6FD', 26);
      renderer.spawnShockwave(ev.x, ev.y, '#38BDF8', 78);
      renderer.spawnParticles(ev.x, ev.y, 24, ['#E0F2FE', '#38BDF8', '#FFFFFF', '#BAE6FD'], {
        speedMin: 120, speedMax: 300, life: 0.62, shape: 'shard',
      });
    } else if (ev.type === 'tutorial_completed') {
      persistSave(engine.save);
    } else if (ev.type === 'crash_started') {
      Audio.crash();
      renderer.triggerShake(10);
      renderer.spawnShockwave(ev.x, ev.y, '#FF5A5F', 96);
      renderer.spawnParticles(ev.x, ev.y, 12, ['#FFFFFF', '#FF5A5F', '#FEF08A', '#38BDF8'], {
        speedMin: 90, speedMax: 240, life: 0.55,
      });
    } else if (ev.type === 'game_over') {
      persistSave(engine.save);
      showGameOverModal();
    }
  }
}

// ---------- MAIN 60FPS LOOP ----------
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;

  if (!isModalOpen() || engine.state === 'ready') {
    engine.step(dt);
    processEngineEvents();
    renderer.updateEffects(dt, engine);
  }
  renderer.render(engine);
  updateHud();
  requestAnimationFrame(frame);
}

updateHud();
renderShop();
requestAnimationFrame(frame);

// ---------- QA HOOK (read-only inspection + deterministic Playwright helpers) ----------
window.__WINGPOP_QA__ = {
  getState: () => ({
    state: engine.state,
    mode: engine.save.mode,
    currentStage: engine.save.currentStage,
    chapterIndex: engine.chapterIndex,
    score: engine.score,
    bestScore: engine.save.bestScore,
    coins: engine.save.coins,
    runCoins: engine.runCoins,
    runPops: engine.bubblesPopped,
    runThermals: engine.thermalsRidden,
    popCombo: engine.popCombo,
    maxPopCombo: engine.maxPopCombo,
    feverActive: engine.feverActive,
    gliding: engine.bird.gliding,
    inThermal: engine.inThermal,
    shieldActive: engine.shieldActive,
    shieldTimer: engine.shieldTimer,
    shieldGraceTimer: engine.shieldGraceTimer,
    gameOverLocked: isGameOverLocked(),
    tutorialSeen: engine.save.tutorialSeen,
    firstTipSeen: isFirstTipSeen(),
    adsRemoved: engine.save.adsRemoved,
    selectedBird: engine.save.selectedBird,
    selectedTrail: engine.save.selectedTrail,
    birdX: engine.birdX,
    birdY: engine.bird.y,
    birdVy: engine.bird.vy,
    crashTimer: engine.crashTimer,
    killedBy: engine.killedBy,
    virtualHeight: VIRTUAL_HEIGHT,
    bubblesVisible: engine.bubbles.filter((b) => !b.popped).length,
    thermalsVisible: engine.thermals.length,
    hazardKinds: engine.hazards.map((h) => h.kind),
    stocks: { ...engine.save.stocks },
  }),
  triggerGlidePopPreview: () => {
    gameOverModal.classList.add('hidden');
    stageClearModal.classList.add('hidden');
    renderer.clearEffects();
    engine.state = 'playing';
    engine.score = 14;
    engine.bubblesPopped = 3;
    engine.feverActive = false;
    engine.popCombo = 4;
    engine.maxPopCombo = 4;
    engine.comboTimer = 2.8;
    engine.feverCharge = 4;
    engine.bird.gliding = true;
    engine.inThermal = true;
    engine.bird.y = VIRTUAL_HEIGHT * 0.44;
    engine.bird.vy = -65;
    engine.thermals = [{ x: engine.birdX + 18, width: 108, topY: 95, bottomY: VIRTUAL_HEIGHT - 125, entered: true }];
    engine.bubbles = [
      { id: 901, x: engine.birdX + 110, y: VIRTUAL_HEIGHT * 0.40, radius: 24, kind: 'bubble', phase: 0.4, popped: false },
      { id: 902, x: engine.birdX + 185, y: VIRTUAL_HEIGHT * 0.35, radius: 26, kind: 'crystal_orb', phase: 1.2, popped: false },
    ];
    renderer.spawnShockwave(engine.birdX + 10, engine.bird.y, '#FEF08A', 76);
    renderer.spawnPopup(engine.birdX + 20, engine.bird.y - 34, 'POP x4!', '#FEF08A', 28);
    updateHud();
  },
  triggerChapterPreview: (chapterIdx = 2) => {
    gameOverModal.classList.add('hidden');
    stageClearModal.classList.add('hidden');
    renderer.clearEffects();
    engine.state = 'playing';
    engine.chapterIndex = chapterIdx;
    renderer.chapterBlend = chapterIdx;
    engine.score = chapterIdx === 2 ? 42 : 22;
    engine.popCombo = 3;
    engine.comboTimer = 2.5;
    engine.feverActive = chapterIdx === 2;
    engine.feverTimer = 5.4;
    engine.bird.gliding = true;
    engine.bird.y = VIRTUAL_HEIGHT * 0.45;
    engine.bird.vy = -40;
    engine.hazards = [
      { id: 801, kind: 'wind_pinwheel', x: engine.birdX + 175, hubY: VIRTUAL_HEIGHT * 0.56, bladeRadius: 86, angle: 0.7, spinSpeed: 2.1, passed: false, shattered: false, shatterProgress: 0 },
      { id: 802, kind: 'crystal_spires', x: engine.birdX + 390, gapY: VIRTUAL_HEIGHT * 0.45, gapSize: 224, topBottomY: 310, botTopY: 534, islandWidth: 112, seed: 2.1, passed: false, shattered: false, shatterProgress: 0 },
    ];
    engine.bubbles = [
      { id: 803, x: engine.birdX + 120, y: VIRTUAL_HEIGHT * 0.34, radius: 24, kind: 'crystal_orb', phase: 0.3, popped: false },
      { id: 804, x: engine.birdX + 265, y: VIRTUAL_HEIGHT * 0.38, radius: 23, kind: 'bubble', phase: 1.1, popped: false },
    ];
    showChapterBanner(chapterIdx);
    updateHud();
  },
  triggerStageClearPreview: () => {
    gameOverModal.classList.add('hidden');
    engine.state = 'stageclear';
    engine.bubblesPopped = 8;
    engine.maxPopCombo = 4;
    showStageClearModal({ stage: getStageDef(1), stars: 3, reward: 75, pops: 8, maxCombo: 4 });
    updateHud();
  },
  forceCrashForQa: () => {
    stageClearModal.classList.add('hidden');
    engine.shieldTimer = 0;
    engine.shieldGraceTimer = 0;
    engine.state = 'playing';
    engine.bird.y = 420;
    engine.bird.vy = 0;
    engine.invulnTimer = 0;
    const pin = { id: 999, kind: 'wind_pinwheel', x: engine.birdX + 26, hubY: engine.bird.y + 8, bladeRadius: 86, hitboxRadius: 68, angle: 0.5, spinSpeed: 1.8, passed: false, shattered: false, shatterProgress: 0 };
    engine.hazards = [pin];
    engine.step(0.016);
    processEngineEvents();
    updateHud();
  },
  placeShieldSmashHazards: () => {
    engine.hazards = [
      {
        id: 9901, kind: 'wind_pinwheel', x: engine.birdX + 26, gapY: engine.bird.y,
        hubY: engine.bird.y, bladeRadius: 56, hitboxRadius: 42, angle: 0, spinSpeed: 1.5,
        passed: false, shattered: false, killedPlayer: false,
      },
      {
        id: 9902, kind: 'wind_pinwheel', x: engine.birdX + 76, gapY: engine.bird.y,
        hubY: engine.bird.y, bladeRadius: 56, hitboxRadius: 42, angle: 0.7, spinSpeed: -1.5,
        passed: false, shattered: false, killedPlayer: false,
      },
    ];
    engine.bird.vy = 0;
  },
  getShieldSmashCounts: () => ({
    shattered: engine.hazards.filter((h) => h.id >= 9901 && h.shattered).length,
    shieldTimer: engine.shieldTimer,
    shieldGraceTimer: engine.shieldGraceTimer,
    state: engine.state,
  }),
  advanceShieldNearExpiry: () => {
    if (engine.shieldTimer > 0.25) engine.shieldTimer = 0.25;
  },
  measureInstantRestartMs: () => instantRestart(),
};
