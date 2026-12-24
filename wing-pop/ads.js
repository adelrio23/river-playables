// ---------------------------------------------------------------------------
// Wing Pop: Tap & Fly — Ads Module (Capacitor 9 Google AdMob ^9.1.0)
//  * Live Wing Pop AdMob IDs wired (USE_LIVE_ADS = true). Google's official
//    test IDs remain only in the unused TEST_AD_UNITS dev fallback constant.
//  * Remove Ads IAP permanently disables interstitials while keeping opt-in
//    rewarded ads (Second Chance, 2x Coins, Free Shop Coins) available.
//  * NEVER show HTML placeholder ads on native iOS; if not ready, skip cleanly.
// ---------------------------------------------------------------------------

export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  isTesting: true,
};

// Live Wing Pop iOS ad unit IDs (publisher pub-8642308061772821).
export const LIVE_AD_UNITS = {
  interstitial: 'ca-app-pub-8642308061772821/7220761183',
  rewarded: 'ca-app-pub-8642308061772821/1911081414',
  isTesting: false,
};

export const USE_LIVE_ADS = true;

export const ADMOB_IOS = {
  ...(USE_LIVE_ADS ? LIVE_AD_UNITS : TEST_AD_UNITS),
  maxAdContentRating: 'ParentalGuidance',
};

// Studio KB §16: Data-backed interstitial pacing sweet spot
export const AD_PACING = {
  interstitialEveryNRuns: 3,            // max 1 interstitial per 3 completed runs
  minSecondsBetweenInterstitials: 120,  // §16: 120s cooldown between interstitials
  firstSessionMinRuns: 3,               // §16: first session requires >= 3 runs
  firstSessionGraceSec: 180,            // §16: first session requires >= 3 min (180s) grace
  laterSessionWarmupSec: 75,            // §16: later sessions 60-90s warm-up (75s)
  maxInterstitialsPerSession: 3,        // §16: max 3 interstitials per session
  postRewardedCooldownSec: 120,         // §16: 120s cooldown after any rewarded ad finishes
  nativeLoadTimeoutMs: 15000,
  nativeShowTimeoutMs: 180000,
};

const SESSION_COUNT_KEY = 'wingpop_session_count_v1';
function detectFirstSession() {
  try {
    if (typeof localStorage === 'undefined') return true;
    const prev = Number(localStorage.getItem(SESSION_COUNT_KEY) || '0');
    localStorage.setItem(SESSION_COUNT_KEY, String(prev + 1));
    return prev === 0;
  } catch {
    return true;
  }
}

/**
 * Pure §16 gating helper (tested directly in test/sim.mjs).
 */
export function shouldShowInterstitial({
  adsRemoved,
  isFirstSession = true,
  completedRuns = 0,
  runsSinceLastInterstitial = 0,
  interstitialsThisSession = 0,
  sessionElapsedSec = 0,
  secSinceLastInterstitial = Infinity,
  secSinceLastRewarded = Infinity,
}) {
  if (adsRemoved) return false;
  if (interstitialsThisSession >= AD_PACING.maxInterstitialsPerSession) return false;
  if (isFirstSession) {
    if (completedRuns < AD_PACING.firstSessionMinRuns) return false;
    if (sessionElapsedSec < AD_PACING.firstSessionGraceSec) return false;
  } else {
    if (sessionElapsedSec < AD_PACING.laterSessionWarmupSec) return false;
  }
  if (runsSinceLastInterstitial < AD_PACING.interstitialEveryNRuns) return false;
  if (secSinceLastInterstitial < AD_PACING.minSecondsBetweenInterstitials) return false;
  if (secSinceLastRewarded < AD_PACING.postRewardedCooldownSec) return false;
  return true;
}

const isFirstSession = detectFirstSession();
let completedRuns = 0;
let runsSinceLastInterstitial = 0;
let interstitialsThisSession = 0;
const sessionStartedAt = Date.now();
let lastInterstitialAt = -1e9;
let lastRewardedAt = -1e9;
let busy = false;
let adsRemoved = false;
const busyListeners = [];
const setBusy = (b) => { busy = b; busyListeners.forEach((fn) => fn(b)); };

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const isNative = () => {
  try {
    const c = cap();
    return !!(c && c.isNativePlatform && c.isNativePlatform());
  } catch {
    return false;
  }
};
const admob = () => {
  const c = cap();
  return c && c.Plugins && c.Plugins.AdMob;
};

const withTimeout = (p, ms, label) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(label + ' timed out')), ms);
  Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

const native = {
  initialized: false,
  interstitialReady: false,
  rewardedReady: false,
  loadingInterstitial: null,
  loadingRewarded: null,

  async init() {
    if (this.initialized) return;
    const A = admob();
    if (!A) return;
    try {
      const consent = await A.requestConsentInfo().catch(() => null);
      if (consent && consent.isConsentFormAvailable && consent.status === 'REQUIRED') {
        await A.showConsentForm().catch(() => {});
      }
    } catch {}
    try {
      await A.requestTrackingAuthorization();
    } catch {}
    await A.initialize({
      initializeForTesting: ADMOB_IOS.isTesting,
      maxAdContentRating: ADMOB_IOS.maxAdContentRating,
    });
    this.initialized = true;
    this.preloadInterstitial();
    this.preloadRewarded();
  },

  preloadInterstitial() {
    if (!this.initialized || adsRemoved || this.interstitialReady || this.loadingInterstitial) return;
    const A = admob();
    if (!A || !ADMOB_IOS.interstitial) return;
    this.loadingInterstitial = withTimeout(
      A.prepareInterstitial({ adId: ADMOB_IOS.interstitial, isTesting: ADMOB_IOS.isTesting }),
      AD_PACING.nativeLoadTimeoutMs,
      'prepareInterstitial'
    ).then(() => {
      this.interstitialReady = true;
    }).catch(() => {
      this.interstitialReady = false;
    }).finally(() => {
      this.loadingInterstitial = null;
    });
  },

  preloadRewarded() {
    if (!this.initialized || this.rewardedReady || this.loadingRewarded) return;
    const A = admob();
    if (!A || !ADMOB_IOS.rewarded) return;
    this.loadingRewarded = withTimeout(
      A.prepareRewardVideoAd({ adId: ADMOB_IOS.rewarded, isTesting: ADMOB_IOS.isTesting }),
      AD_PACING.nativeLoadTimeoutMs,
      'prepareRewardVideoAd'
    ).then(() => {
      this.rewardedReady = true;
    }).catch(() => {
      this.rewardedReady = false;
    }).finally(() => {
      this.loadingRewarded = null;
    });
  },

  async showInterstitial() {
    if (adsRemoved) return false;
    const A = admob();
    if (!A || !this.initialized) return false;
    if (!this.interstitialReady) {
      this.preloadInterstitial();
      return false; // Never show HTML fallback on native iOS
    }
    this.interstitialReady = false;
    try {
      await withTimeout(A.showInterstitial(), AD_PACING.nativeShowTimeoutMs, 'showInterstitial');
      return true;
    } catch {
      return false;
    } finally {
      this.preloadInterstitial();
    }
  },

  async showRewarded() {
    const A = admob();
    if (!A || !this.initialized) return false;
    if (!this.rewardedReady) {
      if (this.loadingRewarded) {
        await this.loadingRewarded.catch(() => {});
      } else {
        this.preloadRewarded();
        await (this.loadingRewarded || Promise.resolve()).catch(() => {});
      }
      if (!this.rewardedReady) return false;
    }
    this.rewardedReady = false;
    try {
      const reward = await withTimeout(A.showRewardVideoAd(), AD_PACING.nativeShowTimeoutMs, 'showRewardVideoAd');
      return Boolean(reward);
    } catch {
      return false;
    } finally {
      this.preloadRewarded();
    }
  },
};

export const Ads = {
  init(removed = false) {
    adsRemoved = Boolean(removed);
    if (isNative()) {
      native.init().catch(() => {});
    }
  },

  setAdsRemoved(removed) {
    adsRemoved = Boolean(removed);
  },

  isAdsRemoved() {
    return adsRemoved;
  },

  onBusyChange(fn) {
    busyListeners.push(fn);
  },

  isBusy() {
    return busy;
  },

  async maybeShowInterstitialAfterRun() {
    completedRuns++;
    runsSinceLastInterstitial++;
    const now = Date.now();
    const ok = shouldShowInterstitial({
      adsRemoved,
      isFirstSession,
      completedRuns,
      runsSinceLastInterstitial,
      interstitialsThisSession,
      sessionElapsedSec: (now - sessionStartedAt) / 1000,
      secSinceLastInterstitial: (now - lastInterstitialAt) / 1000,
      secSinceLastRewarded: (now - lastRewardedAt) / 1000,
    });
    if (!ok) return false;
    if (!isNative()) {
      // In browser QA, record pacing without blocking instant restart
      runsSinceLastInterstitial = 0;
      interstitialsThisSession++;
      lastInterstitialAt = now;
      return false;
    }
    if (busy) return false;
    setBusy(true);
    try {
      const shown = await native.showInterstitial();
      if (shown) {
        runsSinceLastInterstitial = 0;
        interstitialsThisSession++;
        lastInterstitialAt = Date.now();
      }
      return shown;
    } finally {
      setBusy(false);
    }
  },

  async showRewarded(placement = 'reward') {
    if (busy) return false;
    // Rewarded ads remain opt-in even if Remove Ads is owned
    if (!isNative()) {
      // Clean browser preview grant for Playwright QA
      lastRewardedAt = Date.now();
      return true;
    }
    setBusy(true);
    try {
      const earned = await native.showRewarded(placement);
      if (earned) {
        lastRewardedAt = Date.now(); // §16: 120s post-rewarded cooldown
      }
      return earned;
    } finally {
      setBusy(false);
    }
  },
};
