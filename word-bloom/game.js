// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Interactive UI & Wheel Controller
//  * 1:1 instant drag-to-connect letter wheel + tap-to-spell fallback
//  * Level 1 animated guided drag spotlight (auto-clears on first word)
//  * Authoritative returnToMenu() + guarded modal-close state machine
//  * Live StoreKit 2 IAP + Google AdMob + Web Audio + Haptics
// ---------------------------------------------------------------------------

import { WordBloomEngine, THEMES, ECONOMY, CHAPTERS } from './engine.js';
import { GardenBackdrop } from './backdrop.js';
import { sound } from './audio.js';
import { ads } from './ads.js';
import { iap } from './iap.js';

const engine = new WordBloomEngine(typeof localStorage !== 'undefined' ? localStorage : null);
const backdrop = new GardenBackdrop(document.getElementById('garden-canvas'));

// DOM refs
const $ = (id) => document.getElementById(id);
const homeScreen = $('home-screen');
const gameScreen = $('game-screen');
const crosswordGrid = $('crossword-grid');
const wheelEl = $('letter-wheel');
const wheelNodesEl = $('wheel-nodes');
const trailLine = $('wheel-trail-line');
const guideLine = $('wheel-guide-line');
const guideOrb = $('wheel-guide-orb');
const previewPill = $('word-preview-pill');
const previewText = $('word-preview-text');
const tapActions = $('tap-actions');
const firstTip = $('first-swipe-tip');
const floatPop = $('float-pop');
const FIRST_SWIPE_KEY = 'wb_seen_first_swipe_tip';

// Interactive input state
let selectedIndices = [];
let isDragging = false;
let dragMoved = false;
let dragPointerId = null;
let pointerLocal = null; // { x, y } in 260x260 SVG coords
let tapMode = false;
let nodeCoords = [];     // [{ x, y, ch, el }] in 260x260 SVG coords
let guideRaf = null;
let popTimeout = null;
let winDoubleClaimed = false;

// ---- Init native services ----
ads.onBusyChange((b) => sound.setMutedByAd(b));
ads.setAdsRemoved(engine.save.adsRemoved);
ads.init();

iap.onEntitlements((ids) => {
  for (const id of ids) {
    engine.grantProduct(id, { isRestore: true });
  }
  ads.setAdsRemoved(engine.save.adsRemoved);
  renderAll();
});
iap.init();

backdrop.setTheme(engine.save.activeTheme);
backdrop.start();

// ---- Authoritative Screen & Modal Management (Dec 19 Lesson) ----
function closeAllModals() {
  document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
}

function openModal(id) {
  releaseInputState();
  closeAllModals();
  const el = $(id);
  if (el) el.classList.add('open');
}

function closeModalGuarded(id) {
  const el = $(id);
  if (el) el.classList.remove('open');
  // Never leave a terminal 'won' state with no visible modal!
  if (engine.mode === 'won') {
    $('modal-win').classList.add('open');
  }
}

function releaseInputState() {
  isDragging = false;
  dragMoved = false;
  dragPointerId = null;
  pointerLocal = null;
  selectedIndices = [];
  tapMode = false;
  updateWheelSelectionVisuals();
}

function clearTimers() {
  if (popTimeout) { clearTimeout(popTimeout); popTimeout = null; }
  hidePop();
  if (guideRaf) { cancelAnimationFrame(guideRaf); guideRaf = null; }
}

function returnToMenu() {
  clearTimers();
  releaseInputState();
  closeAllModals();
  engine.returnToMenu();
  gameScreen.classList.remove('active');
  homeScreen.classList.add('active');
  backdrop.setBloomMultiplier(1);
  renderHome();
}

function enterGame({ daily = false, forceFresh = false } = {}) {
  clearTimers();
  releaseInputState();
  closeAllModals();
  winDoubleClaimed = false;
  declinedBoosterSheets.clear(); // §15: declined shortfall sheets reset each new level/run
  engine.startLevel(engine.save.currentLevel, { daily, forceFresh });
  homeScreen.classList.remove('active');
  gameScreen.classList.add('active');
  renderGame(true);
  updateFirstSwipeTip();
}

// ---- §9 Once-Ever Floating First-Swipe Tip ----
// Shown only on the player's very first-ever play, as an absolute overlay (never in flow),
// dismissed permanently on the first touch of the letter wheel, persisted in localStorage.
function firstSwipeTipSeen() {
  try { return localStorage.getItem(FIRST_SWIPE_KEY) === '1'; } catch { return false; }
}

function updateFirstSwipeTip() {
  const show = engine.mode === 'playing' && engine.level && engine.level.id === 1
    && !engine.isDaily && engine.foundWords.size === 0 && !firstSwipeTipSeen();
  firstTip.hidden = !show;
}

function dismissFirstSwipeTip() {
  if (firstSwipeTipSeen() && firstTip.hidden) return;
  try { localStorage.setItem(FIRST_SWIPE_KEY, '1'); } catch {}
  firstTip.hidden = true;
}

// ---- Floating reward pop (absolute overlay; never a recurring tip banner) ----
function hidePop() {
  if (!floatPop) return;
  floatPop.hidden = true;
  floatPop.textContent = '';
}

function showPop(msg, { tone = 'normal', durationMs = 1600 } = {}) {
  if (popTimeout) { clearTimeout(popTimeout); popTimeout = null; }
  if (!msg || !firstTip.hidden) { hidePop(); return; }
  floatPop.textContent = msg;
  floatPop.className = 'float-pop' + (tone === 'golden' ? ' golden' : '');
  floatPop.hidden = false;
  popTimeout = setTimeout(() => hidePop(), durationMs);
}

// ---- Render Home ----
function renderHome() {
  const s = engine.save;
  $('home-streak-val').textContent = String(s.winStreak);
  $('home-coins-val').textContent = String(s.coins);
  const lvId = s.currentLevel;
  const chIdx = Math.floor(((lvId - 1) % 60) / 10);
  const ch = CHAPTERS[chIdx] || CHAPTERS[0];
  $('home-chapter-badge').textContent = `Chapter ${ch.id} • ${ch.name}`;
  const hasResume = !!(s.inProgress && s.inProgress.levelId === lvId && s.inProgress.foundWords && s.inProgress.foundWords.length > 0);
  $('btn-play-label').textContent = hasResume ? `RESUME LEVEL ${lvId}` : `PLAY LEVEL ${lvId}`;

  const today = new Date().toISOString().slice(0, 10);
  const doneToday = s.dailyCompletedDates.includes(today);
  $('btn-daily-label').textContent = doneToday ? 'DAILY GARDEN (DONE)' : 'DAILY GARDEN';
}

// ---- Render Gameplay Board & Wheel ----
function renderGame(rebuildBoard = false) {
  const snap = engine.getSnapshot();
  if (!snap.level) return;

  // HUD
  $('hud-level-text').textContent = snap.isDaily ? 'Daily Garden' : `Level ${snap.level.id}`;
  $('hud-chapter-text').textContent = snap.isDaily ? snap.level.dailyDate : snap.level.chapterName;
  $('hud-coins-val').textContent = String(snap.save.coins);

  // Bloom Multiplier Meter
  const meter = $('bloom-meter');
  meter.dataset.mult = String(snap.bloomMultiplier);
  $('bloom-label').textContent = snap.bloomLabel;
  backdrop.setBloomMultiplier(snap.bloomMultiplier);
  const pips = $('bloom-pips').children;
  for (let i = 0; i < pips.length; i++) {
    pips[i].classList.toggle('on', i < Math.min(5, snap.bloomStreak));
  }

  // Dock badges
  $('jar-badge').textContent = `${snap.save.bonusJarCount}/${ECONOMY.bonusJarTarget}`;
  $('hint-badge').textContent = snap.save.hints > 0 ? String(snap.save.hints) : String(ECONOMY.hintCost);
  $('sunbeam-badge').textContent = snap.save.sunbeams > 0 ? String(snap.save.sunbeams) : String(ECONOMY.sunbeamCost);
  $('magnet-badge').textContent = snap.save.magnets > 0 ? String(snap.save.magnets) : String(ECONOMY.magnetCost);

  if (rebuildBoard) {
    buildCrosswordDOM(snap);
    buildWheelDOM(snap);
  } else {
    updateCrosswordCells(snap);
    updateGuidedOverlay();
  }
}

function buildCrosswordDOM(snap) {
  const { rows, cols, cells } = snap.level.layout;
  const cellLookup = new Map(cells.map((c) => [c.r + ',' + c.c, c]));

  // Compute optimal square tile size so grid fits comfortably on both iPhone 6.9" and iPad 13"
  const stageW = Math.min(window.innerWidth - 64, 560);
  const stageH = Math.max(170, Math.min(window.innerHeight * 0.34, 340));
  const gap = 6;
  const maxTileW = Math.floor((stageW - gap * (cols - 1)) / cols);
  const maxTileH = Math.floor((stageH - gap * (rows - 1)) / rows);
  const tileSize = Math.max(36, Math.min(62, maxTileW, maxTileH));
  const fontSize = Math.round(tileSize * 0.56);

  crosswordGrid.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
  crosswordGrid.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;
  crosswordGrid.innerHTML = '';

  const revealedSet = new Set(snap.revealedCells);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ck = r + ',' + c;
      const meta = cellLookup.get(ck);
      const div = document.createElement('div');
      if (!meta) {
        div.className = 'cw-spacer';
      } else {
        const isRev = revealedSet.has(ck);
        div.className = 'cw-cell' + (meta.isGolden ? ' golden' : '') + (isRev ? ' revealed' : '');
        div.dataset.cell = ck;
        div.style.fontSize = fontSize + 'px';
        div.textContent = isRev ? meta.ch : '';
      }
      crosswordGrid.appendChild(div);
    }
  }
}

function updateCrosswordCells(snap, newlyRevealed = []) {
  const revealedSet = new Set(snap.revealedCells);
  const newSet = new Set(newlyRevealed);
  const cellLookup = new Map(snap.level.layout.cells.map((c) => [c.r + ',' + c.c, c]));

  crosswordGrid.querySelectorAll('.cw-cell').forEach((el) => {
    const ck = el.dataset.cell;
    const meta = cellLookup.get(ck);
    if (!meta) return;
    const isRev = revealedSet.has(ck);
    el.classList.toggle('revealed', isRev);
    el.textContent = isRev ? meta.ch : '';
    if (newSet.has(ck)) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      const rect = el.getBoundingClientRect();
      backdrop.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, {
        golden: meta.isGolden,
        count: meta.isGolden ? 24 : 12,
      });
    }
  });
}

function buildWheelDOM(snap) {
  wheelNodesEl.innerHTML = '';
  nodeCoords = [];
  const letters = snap.wheelOrder;
  const n = letters.length;
  const cx = 130;
  const cy = 130;
  const radius = 84;

  letters.forEach((ch, i) => {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / n;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;

    const btn = document.createElement('div');
    btn.className = 'wheel-node';
    btn.dataset.index = String(i);
    btn.textContent = ch;
    btn.style.left = ((x / 260) * 100) + '%';
    btn.style.top = ((y / 260) * 100) + '%';
    wheelNodesEl.appendChild(btn);
    nodeCoords.push({ x, y, ch, el: btn });
  });

  updateWheelSelectionVisuals();
  updateGuidedOverlay();
}

// ---- Animated Level 1 Guided Drag Spotlight ----
function updateGuidedOverlay() {
  if (guideRaf) { cancelAnimationFrame(guideRaf); guideRaf = null; }
  nodeCoords.forEach((n) => n.el.classList.remove('guided'));
  const guided = engine.getGuidedWheelIndices();
  if (!guided || engine.mode !== 'playing') {
    guideLine.setAttribute('points', '');
    guideOrb.classList.remove('active');
    return;
  }

  const pts = guided.indices.map((i) => nodeCoords[i]).filter(Boolean);
  if (pts.length < 2) return;
  pts.forEach((p) => p.el.classList.add('guided'));
  guideLine.setAttribute('points', pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  guideOrb.classList.add('active');

  const startTime = performance.now();
  const loopMs = 1900;
  const animateOrb = (now) => {
    if (!engine.getGuidedWheelIndices() || engine.mode !== 'playing') {
      guideOrb.classList.remove('active');
      guideLine.setAttribute('points', '');
      return;
    }
    const p = ((now - startTime) % loopMs) / loopMs;
    const segs = pts.length - 1;
    const scaled = Math.min(segs - 0.0001, p * segs);
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    if (!a || !b) return;
    const ox = a.x + (b.x - a.x) * frac;
    const oy = a.y + (b.y - a.y) * frac;
    guideOrb.setAttribute('cx', ox.toFixed(1));
    guideOrb.setAttribute('cy', oy.toFixed(1));
    guideRaf = requestAnimationFrame(animateOrb);
  };
  guideRaf = requestAnimationFrame(animateOrb);
}

// ---- Wheel Selection, 1:1 Drag & Tap-to-Spell ----
function clientToWheelSvg(clientX, clientY) {
  const rect = wheelEl.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 260,
    y: ((clientY - rect.top) / rect.height) * 260,
  };
}

function findNodeAtSvg(sx, sy, hitRadius = 38) {
  let best = -1;
  let bestDist = hitRadius;
  for (let i = 0; i < nodeCoords.length; i++) {
    const dx = sx - nodeCoords[i].x;
    const dy = sy - nodeCoords[i].y;
    const d = Math.hypot(dx, dy);
    if (d <= bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function updateWheelSelectionVisuals() {
  const selSet = new Set(selectedIndices);
  nodeCoords.forEach((n, i) => n.el.classList.toggle('selected', selSet.has(i)));

  const pts = selectedIndices.filter((i) => nodeCoords[i]).map((i) => `${nodeCoords[i].x.toFixed(1)},${nodeCoords[i].y.toFixed(1)}`);
  if (isDragging && pointerLocal && selectedIndices.length > 0) {
    pts.push(`${pointerLocal.x.toFixed(1)},${pointerLocal.y.toFixed(1)}`);
  }
  trailLine.setAttribute('points', pts.join(' '));

  const word = selectedIndices.map((i) => nodeCoords[i]?.ch || '').join('');
  previewText.textContent = word;
  previewPill.classList.toggle('visible', word.length > 0);
  tapActions.hidden = !(tapMode && word.length > 0);
}

function submitCurrentSelection() {
  if (selectedIndices.length === 0) return;
  const word = selectedIndices.filter((i) => nodeCoords[i]).map((i) => nodeCoords[i].ch).join('');
  const result = engine.submitWord(word);

  selectedIndices = [];
  pointerLocal = null;
  tapMode = false;
  updateWheelSelectionVisuals();
  updateFirstSwipeTip();

  if (result.outcome === 'found') {
    sound.playWordFound(result.multiplier);
    if (result.goldenTriggered && result.goldenTriggered.length > 0) {
      sound.playGoldenDewdrop();
      showPop(`Golden Dewdrop! +${result.totalGain} • +${result.scoreGain} pts`, { tone: 'golden' });
    } else {
      showPop(`${result.word}! +${result.totalGain} • +${result.scoreGain} pts`);
    }
    renderGame(false);
    updateCrosswordCells(engine.getSnapshot(), result.newlyRevealed);

    if (result.levelComplete && result.winSummary) {
      setTimeout(() => showWinModal(result.winSummary), 480);
    }
  } else if (result.outcome === 'bonus') {
    sound.playBonusWord();
    showPop(result.message, { tone: 'golden' });
    renderGame(false);
  } else if (result.outcome === 'duplicate' || result.outcome === 'bonus_duplicate') {
    sound.playTap();
    showPop(result.message);
  } else if (result.outcome === 'too_short' || result.outcome === 'invalid') {
    sound.playInvalid();
    previewText.textContent = word;
    previewPill.classList.add('visible', 'shake');
    // §9: invalid words get shake + soft sound only — no repeated text nag banners.
    renderGame(false);
    setTimeout(() => {
      previewPill.classList.remove('shake', 'visible');
      previewText.textContent = '';
    }, 360);
  }
}

wheelEl.addEventListener('pointerdown', (e) => {
  if (engine.mode !== 'playing') return;
  if (e.target.closest('#btn-shuffle')) return;
  dismissFirstSwipeTip();
  const pt = clientToWheelSvg(e.clientX, e.clientY);
  const idx = findNodeAtSvg(pt.x, pt.y);
  if (idx === -1) return;

  e.preventDefault();
  try { wheelEl.setPointerCapture(e.pointerId); } catch {}
  isDragging = true;
  dragMoved = false;
  dragPointerId = e.pointerId;
  pointerLocal = pt;

  if (tapMode) {
    // Tapping in tap-to-spell mode: if tapping last letter again with >=3 letters, submit!
    if (selectedIndices.length >= 3 && selectedIndices[selectedIndices.length - 1] === idx) {
      isDragging = false;
      submitCurrentSelection();
      return;
    }
    if (!selectedIndices.includes(idx)) {
      selectedIndices.push(idx);
      sound.playLetterStep(selectedIndices.length - 1);
    }
  } else {
    selectedIndices = [idx];
    sound.playLetterStep(0);
  }
  updateWheelSelectionVisuals();
});

wheelEl.addEventListener('pointermove', (e) => {
  if (!isDragging || e.pointerId !== dragPointerId) return;
  e.preventDefault();
  const pt = clientToWheelSvg(e.clientX, e.clientY);
  pointerLocal = pt;
  const idx = findNodeAtSvg(pt.x, pt.y, 35);

  if (idx !== -1) {
    const last = selectedIndices[selectedIndices.length - 1];
    const prev = selectedIndices[selectedIndices.length - 2];
    if (idx === prev) {
      // Backtrack cleanly to previous letter
      selectedIndices.pop();
      dragMoved = true;
      sound.playTap();
    } else if (idx !== last && !selectedIndices.includes(idx)) {
      selectedIndices.push(idx);
      dragMoved = true;
      tapMode = false;
      sound.playLetterStep(selectedIndices.length - 1);
    }
  }
  updateWheelSelectionVisuals();
});

function finishDrag(e) {
  if (!isDragging || (dragPointerId !== null && e.pointerId !== dragPointerId)) return;
  isDragging = false;
  dragPointerId = null;
  pointerLocal = null;

  if (dragMoved || selectedIndices.length >= 2) {
    if (tapMode && !dragMoved) {
      // Stay in tap-to-spell mode until user taps checkmark or submits
      updateWheelSelectionVisuals();
      return;
    }
    submitCurrentSelection();
  } else if (selectedIndices.length === 1) {
    // Single tap enters accessible tap-to-spell mode!
    tapMode = true;
    updateWheelSelectionVisuals();
  } else {
    updateWheelSelectionVisuals();
  }
}

wheelEl.addEventListener('pointerup', finishDrag);
wheelEl.addEventListener('pointercancel', () => releaseInputState());
window.addEventListener('blur', () => releaseInputState());
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseInputState(); });

// Tap-to-spell controls
$('btn-tap-submit').addEventListener('click', () => {
  sound.playTap();
  submitCurrentSelection();
});
$('btn-tap-clear').addEventListener('click', () => {
  sound.playTap();
  releaseInputState();
});

// ---- Win Modal ----
function showWinModal(summary) {
  sound.playLevelWin();
  winDoubleClaimed = false;
  $('win-title').textContent = summary.isDaily ? 'Daily Garden Bloomed!' : 'Garden Bloomed!';
  $('win-subtitle').textContent = summary.isDaily
    ? 'Daily Challenge Complete'
    : `Level ${summary.levelId} • ${summary.chapterName}`;
  $('win-coins').textContent = `+${summary.totalCoinsEarned}`;
  $('win-golden').textContent = String(summary.goldenDewdrops);
  $('win-streak').textContent = String(summary.winStreak);
  $('btn-next-label').textContent = summary.isDaily
    ? `PLAY LEVEL ${engine.save.currentLevel}`
    : `NEXT LEVEL (${summary.nextLevel})`;
  $('btn-win-double').disabled = false;
  $('btn-win-double').querySelector('span').textContent = 'Watch Ad for +35 Bonus Dewdrops';

  openModal('modal-win');
  backdrop.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, { golden: true, count: 36 });
  ads.maybeShowInterstitialOnLevelComplete().catch(() => {});
}

// ---- Shop Modal ----
function renderShop() {
  const list = $('shop-list');
  list.innerHTML = '';
  const catalog = iap.getCatalog();
  [].forEach((p) => { // YT Playables build: real-money IAP cards removed
    const owned = (p.id.endsWith('.remove_ads') && engine.save.adsRemoved)
      || (p.id.endsWith('.starter_pack') && engine.save.starterPackPurchased);
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML = `
      <div class="shop-item-info">
        ${p.badge ? `<span class="shop-badge">${p.badge}</span>` : ''}
        <strong>${p.title}</strong>
        <p>${p.subtitle}</p>
      </div>
      <button class="price-pill ${owned ? 'owned' : ''}" type="button" ${owned ? 'disabled' : ''}>
        ${owned ? 'OWNED' : p.price}
      </button>
    `;
    const btn = row.querySelector('button');
    if (!owned) {
      btn.addEventListener('click', async () => {
        sound.playTap();
        $('shop-status').textContent = 'Connecting to App Store...';
        const res = await iap.purchase(p.id);
        if (res.status === 'purchased') {
          const granted = engine.grantProduct(p.id);
          ads.setAdsRemoved(engine.save.adsRemoved);
          $('shop-status').textContent = granted.label || 'Purchase complete!';
          sound.playGoldenDewdrop();
          renderAll();
          renderShop();
        } else if (res.status === 'cancelled') {
          $('shop-status').textContent = 'Purchase cancelled.';
        } else {
          $('shop-status').textContent = res.message || 'Could not complete purchase.';
        }
      });
    }
    list.appendChild(row);
  });
}

// ---- Themes Modal ----
function renderThemes() {
  const list = $('themes-list');
  list.innerHTML = '';
  THEMES.forEach((t) => {
    const unlocked = engine.save.unlockedThemes.includes(t.id);
    if (t.starterExclusive && !unlocked) return; // YT Playables: no Starter Pack
    const active = engine.save.activeTheme === t.id;
    const row = document.createElement('div');
    row.className = 'theme-row' + (active ? ' active' : '');
    row.dataset.theme = t.id;
    row.innerHTML = `
      <div class="theme-swatches">
        ${t.swatch.map((c) => `<span class="swatch-dot" style="background:${c}"></span>`).join('')}
      </div>
      <div class="theme-info">
        <strong>${t.name}</strong>
        <span>${t.subtitle}</span>
      </div>
      <button class="price-pill ${active ? 'owned' : ''}" type="button">
        ${active ? 'ACTIVE' : unlocked ? 'USE' : t.starterExclusive ? 'STARTER PACK' : t.price}
      </button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      sound.playTap();
      const res = engine.selectOrBuyTheme(t.id);
      if (res.ok) {
        backdrop.setTheme(t.id);
        renderAll();
        renderThemes();
      } else {
        // §15: never jump to the Shop from a locked theme. Show inline feedback on the row instead.
        const btn = row.querySelector('button');
        const label = res.reason === 'starter_exclusive' ? 'Starter Pack exclusive' : `Need ${t.price} Dewdrops`;
        btn.dataset.orig = btn.dataset.orig || btn.textContent.trim();
        btn.textContent = label;
        btn.classList.add('need-badge');
        row.classList.remove('wiggle');
        void row.offsetWidth;
        row.classList.add('wiggle');
        sound.playInvalid();
        clearTimeout(Number(btn.dataset.timer || 0));
        btn.dataset.timer = String(setTimeout(() => {
          btn.textContent = btn.dataset.orig;
          btn.classList.remove('need-badge');
          row.classList.remove('wiggle');
        }, 1800));
      }
    });
    list.appendChild(row);
  });
}

// ---- Bonus Jar Modal ----
function renderBonusModal() {
  const words = [...engine.bonusWords];
  $('bonus-jar-desc').textContent = `Jar Progress: ${engine.save.bonusJarCount}/${ECONOMY.bonusJarTarget} words (+2 Dewdrops when full)`;
  const box = $('bonus-words-chips');
  box.innerHTML = words.length
    ? words.map((w) => `<span class="bonus-chip">${w}</span>`).join('')
    : '<p class="modal-sub">Spell extra valid English words not on the grid to collect Bonus Dewdrops!</p>';
}

function renderAll() {
  renderHome();
  if (engine.mode === 'playing') renderGame(false);
}

// ---- Button Wiring ----
$('btn-play').addEventListener('click', () => { sound.playTap(); enterGame({ daily: false }); });
$('btn-daily').addEventListener('click', () => { sound.playTap(); enterGame({ daily: true }); });
$('btn-home-themes').addEventListener('click', () => { sound.playTap(); renderThemes(); openModal('modal-themes'); });
$('btn-home-shop').addEventListener('click', () => { sound.playTap(); $('shop-status').textContent = ''; renderShop(); openModal('modal-shop'); });
$('home-coins-btn').addEventListener('click', () => { sound.playTap(); $('shop-status').textContent = ''; renderShop(); openModal('modal-shop'); });
$('btn-home-help').addEventListener('click', () => { sound.playTap(); openModal('modal-help'); });

$('btn-menu').addEventListener('click', () => { sound.playTap(); returnToMenu(); });
$('hud-coins-btn').addEventListener('click', () => { sound.playTap(); $('shop-status').textContent = ''; renderShop(); openModal('modal-shop'); });
$('btn-help').addEventListener('click', () => { sound.playTap(); openModal('modal-help'); });
$('btn-bonus-jar').addEventListener('click', () => { sound.playTap(); renderBonusModal(); openModal('modal-bonus'); });

$('btn-shuffle').addEventListener('click', () => {
  sound.playShuffle();
  releaseInputState();
  engine.shuffleWheel();
  buildWheelDOM(engine.getSnapshot());
});

let pendingBooster = null; // 'hint' | 'sunbeam' | 'magnet'
const declinedBoosterSheets = new Set(); // §15: boosters whose shortfall sheet was closed this level/run
const BOOSTER_BTN = { hint: 'btn-hint', sunbeam: 'btn-sunbeam', magnet: 'btn-magnet' };

function wiggleBooster(kind) {
  const btn = $(BOOSTER_BTN[kind]);
  if (!btn) return;
  btn.classList.remove('wiggle');
  void btn.offsetWidth;
  btn.classList.add('wiggle');
  setTimeout(() => btn.classList.remove('wiggle'), 500);
  sound.playInvalid();
}

const BOOSTERS = {
  hint: { label: 'Petal Hint', use: (free) => engine.usePetalHint({ free }) },
  sunbeam: { label: 'Sunbeam Reveal', use: (free) => engine.useSunbeam({ free }) },
  magnet: { label: 'Dewdrop Magnet', use: (free) => engine.useDewdropMagnet({ free }) },
};

function openBoosterShortfall(kind, needed) {
  pendingBooster = kind;
  const b = BOOSTERS[kind];
  $('booster-title').textContent = `Need ${needed} Dewdrops`;
  $('booster-desc').textContent = `Watch a short video to use ${b.label} for free, or get more Dewdrops in the Shop.`;
  $('booster-ad-label').textContent = `Watch Ad for Free ${b.label}`;
  openModal('modal-booster');
}

function tryBooster(kind) {
  if (declinedBoosterSheets.has(kind)) {
    // Player already closed this booster's shortfall sheet this run: quiet wiggle only, never re-prompt.
    const res = BOOSTERS[kind].use(false);
    if (!res.ok && res.reason === 'insufficient_coins') { wiggleBooster(kind); return; }
    handlePowerupResult(res, kind);
    return;
  }
  sound.playTap();
  handlePowerupResult(BOOSTERS[kind].use(false), kind);
}

function handlePowerupResult(res, kind) {
  if (!res.ok) {
    if (res.reason === 'insufficient_coins') {
      sound.playInvalid();
      openBoosterShortfall(kind, res.needed);
    }
    return;
  }
  sound.playHint();
  if (res.goldenTriggered && res.goldenTriggered.length > 0) sound.playGoldenDewdrop();
  renderGame(false);
  updateCrosswordCells(engine.getSnapshot(), res.revealedKeys);
  if (res.levelComplete && res.winSummary) {
    setTimeout(() => showWinModal(res.winSummary), 480);
  }
}

$('btn-booster-ad').addEventListener('click', async () => {
  const kind = pendingBooster;
  if (!kind) return;
  sound.playTap();
  $('btn-booster-ad').disabled = true;
  const ok = await ads.showRewardedAd();
  $('btn-booster-ad').disabled = false;
  if (ok) {
    closeAllModals();
    handlePowerupResult(BOOSTERS[kind].use(true), kind);
    pendingBooster = null;
  } else {
    $('booster-desc').textContent = 'Video not ready yet — try again shortly, or visit the Shop.';
  }
});

$('btn-booster-shop').addEventListener('click', () => {
  sound.playTap();
  if (pendingBooster) { declinedBoosterSheets.add(pendingBooster); pendingBooster = null; }
  $('shop-status').textContent = '';
  renderShop();
  openModal('modal-shop');
});

$('btn-hint').addEventListener('click', () => tryBooster('hint'));
$('btn-sunbeam').addEventListener('click', () => tryBooster('sunbeam'));
$('btn-magnet').addEventListener('click', () => tryBooster('magnet'));

$('btn-free-hint').addEventListener('click', async () => {
  sound.playTap();
  const ok = await ads.showRewardedAd();
  if (ok) {
    handlePowerupResult(engine.usePetalHint({ free: true }), 'hint');
    showPop('Free Petal Hint!', { tone: 'golden' });
  } else {
    showPop('Ad loading — try again soon');
  }
});

$('btn-next-level').addEventListener('click', () => {
  sound.playTap();
  enterGame({ daily: false, forceFresh: true });
});

$('btn-win-menu').addEventListener('click', () => {
  sound.playTap();
  returnToMenu();
});

$('btn-win-double').addEventListener('click', async () => {
  if (winDoubleClaimed) return;
  sound.playTap();
  const ok = await ads.showRewardedAd();
  if (ok) {
    winDoubleClaimed = true;
    engine.grantRewardedCoins(ECONOMY.rewardedCoinsAmount);
    $('btn-win-double').disabled = true;
    $('btn-win-double').querySelector('span').textContent = '+35 Bonus Dewdrops Claimed!';
    sound.playGoldenDewdrop();
    renderAll();
  }
});

$('btn-shop-free-coins').addEventListener('click', async () => {
  sound.playTap();
  const ok = await ads.showRewardedAd();
  if (ok) {
    engine.grantRewardedCoins(ECONOMY.rewardedCoinsAmount);
    $('shop-status').textContent = '+35 Free Dewdrops added!';
    sound.playGoldenDewdrop();
    renderAll();
  } else {
    $('shop-status').textContent = 'Video not ready yet — try again shortly.';
  }
});

$('btn-restore-iap').addEventListener('click', async () => {
  sound.playTap();
  $('shop-status').textContent = 'Checking Apple App Store purchases...';
  const res = await iap.restorePurchases();
  if (res.status === 'restored') {
    $('shop-status').textContent = res.productIds.length > 0
      ? `Restored ${res.productIds.length} purchase(s)!`
      : 'No previous non-consumable purchases found.';
    renderAll();
    renderShop();
  } else {
    $('shop-status').textContent = res.message || 'Restore failed.';
  }
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playTap();
    if (btn.dataset.closeModal === 'modal-booster' && pendingBooster) {
      declinedBoosterSheets.add(pendingBooster);
      pendingBooster = null;
    }
    closeModalGuarded(btn.dataset.closeModal);
  });
});

// Expose debug handle for automated Playwright QA verification
window.__WORD_BLOOM__ = { engine, enterGame, returnToMenu, FIRST_SWIPE_KEY };

// Initial render
renderHome();
