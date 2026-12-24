// ---------------------------------------------------------------------------
// Word Bloom: Crossword Garden — Google AdMob (@capacitor-community/admob ^9.1.0)
//  * Native iOS: real Google AdMob via window.Capacitor.Plugins.AdMob.
//  * NEVER shows HTML placeholder ads on native iOS; skips cleanly if not ready.
//  * Remove Ads IAP permanently disables interstitials while keeping opt-in rewarded ads.
//  * Default uses Google's official iOS test IDs until Word Bloom's own live units
//    under pub-8642308061772821 are created in AdMob and swapped into LIVE_AD_UNITS.
// ---------------------------------------------------------------------------

export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  isTesting: true,
};

// Live Word Bloom iOS ad units under publisher pub-8642308061772821 (created Dec 19, 2026).
export const LIVE_AD_UNITS = {
  interstitial: 'ca-app-pub-8642308061772821/2516063567',
  rewarded: 'ca-app-pub-8642308061772821/3995153425',
  isTesting: false,
};

const USE_LIVE_ADS = true;

export const ADMOB_IOS = {
  ...(USE_LIVE_ADS ? LIVE_AD_UNITS : TEST_AD_UNITS),
  maxAdContentRating: 'ParentalGuidance',
};

// §16 Monetization Cadence Sweet Spot (Dec 19, 2026)
export const CONFIG = {
  interstitialEveryNLevels: 3,
  minSecondsBetweenInterstitials: 120,
  firstSessionMinCompletedLevels: 3,
  firstSessionGraceSec: 180,
  returningSessionWarmupSec: 75,
  maxInterstitialsPerSession: 3,
  postRewardedCooldownSec: 120,
  nativeLoadTimeoutMs: 15000,
  nativeShowTimeoutMs: 180000,
};

const SESSION_COUNT_KEY = 'wb_session_count';
function detectFirstSession() {
  try {
    if (typeof localStorage === 'undefined') return true;
    const n = Number(localStorage.getItem(SESSION_COUNT_KEY) || 0);
    localStorage.setItem(SESSION_COUNT_KEY, String(n + 1));
    return n === 0;
  } catch {
    return true;
  }
}

let completedLevels = 0;
const sessionStartedAt = Date.now();
let isFirstSession = detectFirstSession();
let interstitialsThisSession = 0;
let lastInterstitialAt = -1e9; // seconds
let lastRewardedAt = -1e9; // seconds

// Pure §16 decision function (unit-tested in test/ads.test.mjs). All times in seconds.
export function interstitialDecision(s) {
  if (s.adsRemoved || s.busy) return { show: false, reason: 'gated' };
  if (s.interstitialsThisSession >= CONFIG.maxInterstitialsPerSession) return { show: false, reason: 'session_cap' };
  const elapsed = s.nowSec - s.sessionStartedSec;
  if (s.isFirstSession) {
    if (s.completedLevels < CONFIG.firstSessionMinCompletedLevels) return { show: false, reason: 'first_session_levels' };
    if (elapsed < CONFIG.firstSessionGraceSec) return { show: false, reason: 'first_session_time' };
  } else if (elapsed < CONFIG.returningSessionWarmupSec) {
    return { show: false, reason: 'returning_warmup' };
  }
  if (s.completedLevels % CONFIG.interstitialEveryNLevels !== 0) return { show: false, reason: 'every_n' };
  if (s.nowSec - s.lastInterstitialSec < CONFIG.minSecondsBetweenInterstitials) return { show: false, reason: 'cooldown' };
  if (s.nowSec - s.lastRewardedSec < CONFIG.postRewardedCooldownSec) return { show: false, reason: 'post_rewarded' };
  return { show: true, reason: 'ok' };
}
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
    if (!A) return;
    this.loadingInterstitial = withTimeout(
      A.prepareInterstitial({ adId: ADMOB_IOS.interstitial, isTesting: ADMOB_IOS.isTesting }),
      CONFIG.nativeLoadTimeoutMs,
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
    if (!A) return;
    this.loadingRewarded = withTimeout(
      A.prepareRewardVideoAd({ adId: ADMOB_IOS.rewarded, isTesting: ADMOB_IOS.isTesting }),
      CONFIG.nativeLoadTimeoutMs,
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
    const A = admob();
    if (!A || !this.initialized || !this.interstitialReady) {
      this.preloadInterstitial();
      return false;
    }
    setBusy(true);
    try {
      this.interstitialReady = false;
      await withTimeout(A.showInterstitial(), CONFIG.nativeShowTimeoutMs, 'showInterstitial');
      lastInterstitialAt = Date.now() / 1000;
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
      this.preloadInterstitial();
    }
  },

  async showRewarded() {
    const A = admob();
    if (!A || !this.initialized || !this.rewardedReady) {
      this.preloadRewarded();
      return false;
    }
    setBusy(true);
    try {
      this.rewardedReady = false;
      const res = await withTimeout(A.showRewardVideoAd(), CONFIG.nativeShowTimeoutMs, 'showRewardVideoAd');
      lastRewardedAt = Date.now() / 1000;
      return !!(res && (res.amount > 0 || res.type));
    } catch {
      return false;
    } finally {
      setBusy(false);
      this.preloadRewarded();
    }
  },
};

export const ads = {
  init() {
    if (isNative()) native.init().catch(() => {});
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

  async maybeShowInterstitialOnLevelComplete() {
    completedLevels += 1;
    const decision = interstitialDecision({
      adsRemoved,
      busy,
      completedLevels,
      isFirstSession,
      sessionStartedSec: sessionStartedAt / 1000,
      nowSec: Date.now() / 1000,
      lastInterstitialSec: lastInterstitialAt,
      lastRewardedSec: lastRewardedAt,
      interstitialsThisSession,
    });
    if (!decision.show) return false;

    if (isNative()) {
      const shown = await native.showInterstitial();
      if (shown) {
        interstitialsThisSession += 1;
        lastInterstitialAt = Date.now() / 1000;
      }
      return shown;
    }
    return false;
  },

  // Test/QA hook
  _debugState() {
    return { completedLevels, isFirstSession, interstitialsThisSession };
  },

  async showRewardedAd() {
    if (busy) return false;
    if (isNative()) {
      return native.showRewarded();
    }
    // Web / Playwright preview simulation (never used on native iOS)
    setBusy(true);
    await new Promise((r) => setTimeout(r, 220));
    setBusy(false);
    lastRewardedAt = Date.now() / 1000;
    return true;
  },
};
