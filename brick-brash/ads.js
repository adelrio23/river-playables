// ---------------------------------------------------------------------------
// Brick Brash — Ads Module (Capacitor 9 Google AdMob ^9.1.0)
//  * Publisher account: pub-8642308061772821.
//  * Live iOS ad unit IDs under pub-8642308061772821.
//  * Enforces Studio KB §16 Interstitial Cadence:
//      - First session grace: >= 3 completed runs AND >= 180s (3 min) elapsed
//      - Returning session warm-up: >= 75s (within 60-90s sweet spot)
//      - Frequency: max 1 interstitial per 3 runs AND >= 120s cooldown
//      - Session cap: max 3 interstitials per session
//      - Never before Revive / Game Over resolution or mid-run
//      - 120s + 2 runs cooldown after any completed Rewarded Ad
//  * NEVER show HTML placeholder ads on native iOS; if not ready, skip cleanly.
// ---------------------------------------------------------------------------

export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  isTesting: true,
};

export const LIVE_AD_UNITS = {
  interstitial: 'ca-app-pub-8642308061772821/7928172342',
  rewarded: 'ca-app-pub-8642308061772821/9191639782',
  isTesting: false,
};

export const USE_LIVE_ADS = true;

export const ADMOB_IOS = {
  ...(USE_LIVE_ADS ? LIVE_AD_UNITS : TEST_AD_UNITS),
  maxAdContentRating: 'ParentalGuidance',
};

export const AD_PACING = {
  interstitialEveryNRuns: 3,
  minSecondsBetweenInterstitials: 120,
  postRewardedCooldownSec: 120,
  postRewardedMinRuns: 2,
  firstSessionMinRuns: 3,
  firstSessionMinSec: 180,
  returningSessionWarmupSec: 75,
  maxInterstitialsPerSession: 3,
  nativeLoadTimeoutMs: 15000,
  nativeShowTimeoutMs: 180000,
};

const SESSION_COUNT_KEY = 'brick_brash_session_count';

function bumpSessionCount() {
  try {
    if (typeof localStorage === 'undefined') return 1;
    const prev = parseInt(localStorage.getItem(SESSION_COUNT_KEY) || '0', 10);
    const next = (Number.isFinite(prev) && prev > 0 ? prev : 0) + 1;
    localStorage.setItem(SESSION_COUNT_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export function shouldShowInterstitial({
  adsRemoved = false,
  isFirstSession = true,
  completedRuns = 0,
  runsSinceLastInterstitial = 0,
  runsSinceLastRewarded = 999,
  interstitialsThisSession = 0,
  sessionElapsedSec = 0,
  secSinceLastInterstitial = 9999,
  secSinceLastRewarded = 9999,
  placement = 'post_win',
}) {
  if (adsRemoved) return false;
  // §16: Never before Revive / on Game Over open or mid-run
  if (placement === 'gameover_revive' || placement === 'mid_run') return false;
  // §16: Max 3 interstitials per session
  if (interstitialsThisSession >= AD_PACING.maxInterstitialsPerSession) return false;
  // §16: First session grace (3 completed runs AND 3 min elapsed) vs Returning session warm-up (75s)
  if (isFirstSession) {
    if (completedRuns < AD_PACING.firstSessionMinRuns) return false;
    if (sessionElapsedSec < AD_PACING.firstSessionMinSec) return false;
  } else {
    if (sessionElapsedSec < AD_PACING.returningSessionWarmupSec) return false;
  }
  // §16: At most 1 interstitial per 3 completed runs
  if (runsSinceLastInterstitial < AD_PACING.interstitialEveryNRuns) return false;
  // §16: 120s cooldown between interstitials
  if (secSinceLastInterstitial < AD_PACING.minSecondsBetweenInterstitials) return false;
  // §16: 120s + 2 runs cooldown after any rewarded ad
  if (secSinceLastRewarded < AD_PACING.postRewardedCooldownSec) return false;
  if (runsSinceLastRewarded < AD_PACING.postRewardedMinRuns) return false;
  return true;
}

let sessionCount = 1;
let sessionCountInitialized = false;
let completedRuns = 0;
let runsSinceLastInterstitial = 0;
let runsSinceLastRewarded = 999;
let interstitialsThisSession = 0;
const sessionStartedAt = Date.now();
let lastInterstitialAt = -1e12;
let lastRewardedAt = -1e12;
let busy = false;
let adsRemoved = false;
const adLog = [];
const busyListeners = [];
const setBusy = (b) => {
  busy = b;
  busyListeners.forEach((fn) => fn(b));
};

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const isNative = () => {
  try {
    const c = cap();
    return !!(c && c.isNativePlatform && c.isNativePlatform());
  } catch {
    return false;
  }
};
const admob = () => cap()?.Plugins?.AdMob;

const withTimeout = (p, ms, label) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(label + ' timed out')), ms);
    Promise.resolve(p).then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); }
    );
  });

const native = {
  initialized: false,
  interstitialReady: false,
  rewardedReady: false,

  async init() {
    if (this.initialized) return;
    const A = admob();
    if (!A) return;
    this.initialized = true;
    try {
      const consent = await A.requestConsentInfo().catch(() => null);
      if (consent?.isConsentFormAvailable) {
        await A.showConsentForm().catch(() => {});
      }
      await A.requestTrackingAuthorization().catch(() => {});
      await A.initialize({
        initializeForTesting: ADMOB_IOS.isTesting,
        maxAdContentRating: ADMOB_IOS.maxAdContentRating,
      });
      this.preloadInterstitial();
      this.preloadRewarded();
    } catch {}
  },

  async preloadInterstitial() {
    const A = admob();
    if (!A || adsRemoved) return;
    try {
      await withTimeout(
        A.prepareInterstitial({ adId: ADMOB_IOS.interstitial, isTesting: ADMOB_IOS.isTesting }),
        AD_PACING.nativeLoadTimeoutMs,
        'prepareInterstitial'
      );
      this.interstitialReady = true;
    } catch {
      this.interstitialReady = false;
    }
  },

  async preloadRewarded() {
    const A = admob();
    if (!A) return;
    try {
      await withTimeout(
        A.prepareRewardVideoAd({ adId: ADMOB_IOS.rewarded, isTesting: ADMOB_IOS.isTesting }),
        AD_PACING.nativeLoadTimeoutMs,
        'prepareRewardVideoAd'
      );
      this.rewardedReady = true;
    } catch {
      this.rewardedReady = false;
    }
  },
};

export const ads = {
  init(removed = false) {
    adsRemoved = !!removed;
    if (!sessionCountInitialized) {
      sessionCountInitialized = true;
      sessionCount = bumpSessionCount();
    }
    if (isNative()) native.init();
  },
  setAdsRemoved(removed) {
    adsRemoved = !!removed;
  },
  onBusyChange(fn) {
    busyListeners.push(fn);
  },
  isBusy() {
    return busy;
  },
  getState() {
    const now = Date.now();
    return {
      sessionCount,
      isFirstSession: sessionCount <= 1,
      completedRuns,
      runsSinceLastInterstitial,
      runsSinceLastRewarded,
      interstitialsThisSession,
      sessionElapsedSec: (now - sessionStartedAt) / 1000,
      secSinceLastInterstitial: (now - lastInterstitialAt) / 1000,
      secSinceLastRewarded: (now - lastRewardedAt) / 1000,
      adLog: [...adLog],
    };
  },
  recordRunComplete() {
    completedRuns++;
    runsSinceLastInterstitial++;
    runsSinceLastRewarded++;
  },
  async maybeShowInterstitial(placement = 'post_win') {
    const now = Date.now();
    const ok = shouldShowInterstitial({
      adsRemoved,
      isFirstSession: sessionCount <= 1,
      completedRuns,
      runsSinceLastInterstitial,
      runsSinceLastRewarded,
      interstitialsThisSession,
      sessionElapsedSec: (now - sessionStartedAt) / 1000,
      secSinceLastInterstitial: (now - lastInterstitialAt) / 1000,
      secSinceLastRewarded: (now - lastRewardedAt) / 1000,
      placement,
    });
    if (!ok || !isNative() || !native.interstitialReady || busy) return false;
    const A = admob();
    if (!A) return false;
    setBusy(true);
    try {
      await withTimeout(A.showInterstitial(), AD_PACING.nativeShowTimeoutMs, 'showInterstitial');
      runsSinceLastInterstitial = 0;
      interstitialsThisSession++;
      lastInterstitialAt = Date.now();
      adLog.push({ type: 'interstitial', placement, at: lastInterstitialAt });
      return true;
    } catch {
      return false;
    } finally {
      native.interstitialReady = false;
      setBusy(false);
      native.preloadInterstitial();
    }
  },
  async onRoundComplete(placement = 'post_win') {
    this.recordRunComplete();
    if (placement === 'gameover_revive') return false;
    return this.maybeShowInterstitial(placement);
  },
  async showRewarded(placement = 'revive') {
    if (busy) return false;
    if (!isNative()) {
      // Web / Playwright QA preview grants reward immediately (never shown on native iOS)
      lastRewardedAt = Date.now();
      runsSinceLastRewarded = 0;
      adLog.push({ type: 'rewarded', placement, at: lastRewardedAt });
      return true;
    }
    const A = admob();
    if (!A) return false;
    setBusy(true);
    try {
      if (!native.rewardedReady) {
        await native.preloadRewarded();
      }
      if (!native.rewardedReady) return false;
      const res = await withTimeout(A.showRewardVideoAd(), AD_PACING.nativeShowTimeoutMs, 'showRewardVideoAd');
      const granted = !!(res && (res.amount > 0 || res.type));
      if (granted) {
        lastRewardedAt = Date.now();
        runsSinceLastRewarded = 0;
        adLog.push({ type: 'rewarded', placement, at: lastRewardedAt });
      }
      return granted;
    } catch {
      return false;
    } finally {
      native.rewardedReady = false;
      setBusy(false);
      native.preloadRewarded();
    }
  },
};
