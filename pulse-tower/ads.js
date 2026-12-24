// ---------------------------------------------------------------------------
// Stack Pulse: Tower Drop — Ads Module (Capacitor 9 Google AdMob ^9.1.0)
//  * Live Stack Pulse AdMob IDs placeholder (pub-8642308061772821) with
//    USE_LIVE_ADS = true and isTesting = false. Drop in the 3 live IDs as
//    soon as the Stack Pulse iOS app & ad units are created in AdMob.
//  * Remove Ads IAP permanently disables interstitials while keeping opt-in
//    rewarded ads (Revive, 2x Coins, Free Shop Coins) available.
//  * NEVER show HTML placeholder ads on native iOS; if not ready, skip cleanly.
// ---------------------------------------------------------------------------

export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  isTesting: true,
};

// Live Stack Pulse iOS ad unit IDs (publisher pub-8642308061772821).
export const LIVE_AD_UNITS = {
  interstitial: 'ca-app-pub-8642308061772821/6134231608',
  rewarded: 'ca-app-pub-8642308061772821/4190915349',
  isTesting: false,
};

export const USE_LIVE_ADS = true;

export const ADMOB_IOS = {
  ...(USE_LIVE_ADS ? LIVE_AD_UNITS : TEST_AD_UNITS),
  maxAdContentRating: 'ParentalGuidance',
};

export const AD_PACING = {
  interstitialEveryNRuns: 3,          // §16.2: at most 1 interstitial per 3 completed runs
  minSecondsBetweenInterstitials: 120, // §16.2: >= 120 s between interstitials
  firstSessionMinRuns: 3,             // §16.2 first-ever: 3 runs AND 3 minutes
  firstSessionMinSec: 180,
  laterSessionWarmupSec: 75,          // §16.2 later sessions: 60-90 s warm-up
  maxInterstitialsPerSession: 3,      // §16.2 session cap
  postRewardedCooldownSec: 120,       // §16.2 no interstitial within 120 s of a rewarded ad
  firstSessionStorageKey: 'stackpulse_first_session_done_v1',
  nativeLoadTimeoutMs: 15000,
  nativeShowTimeoutMs: 180000,
};

/**
 * Pure §16 gating helper (unit-tested in test/sim.mjs).
 * reviveResolved must be true: interstitials only fire after the player leaves the
 * Game Over screen (Play Again / Menu), never while the Revive choice is open.
 */
export function shouldShowInterstitial({
  adsRemoved,
  isFirstSession,
  completedRuns,
  runsSinceLastInterstitial,
  sessionElapsedSec,
  secSinceLastInterstitial,
  secSinceLastRewarded,
  sessionInterstitials,
  reviveResolved = true,
}) {
  if (adsRemoved) return false;
  if (!reviveResolved) return false;
  if (sessionInterstitials >= AD_PACING.maxInterstitialsPerSession) return false;
  if (isFirstSession) {
    if (completedRuns < AD_PACING.firstSessionMinRuns) return false;
    if (sessionElapsedSec < AD_PACING.firstSessionMinSec) return false;
  } else if (sessionElapsedSec < AD_PACING.laterSessionWarmupSec) {
    return false;
  }
  if (runsSinceLastInterstitial < AD_PACING.interstitialEveryNRuns) return false;
  if (secSinceLastInterstitial < AD_PACING.minSecondsBetweenInterstitials) return false;
  if (secSinceLastRewarded < AD_PACING.postRewardedCooldownSec) return false;
  return true;
}

let completedRuns = 0;            // runs completed this session
let runsSinceLastInterstitial = 0;
const sessionStartedAt = Date.now();
let lastInterstitialAt = -1e9;
let lastRewardedAt = -1e9;
let sessionInterstitials = 0;
let reviveResolved = true;
let busy = false;
let adsRemoved = false;
let isFirstSession = true;
try {
  isFirstSession = localStorage.getItem(AD_PACING.firstSessionStorageKey) !== '1';
  if (isFirstSession) localStorage.setItem(AD_PACING.firstSessionStorageKey, '1');
} catch {}
const interstitialLog = [];
const busyListeners = [];
const setBusy = (b) => {
  busy = b;
  busyListeners.forEach((fn) => fn(b));
};

function noteRewarded() {
  lastRewardedAt = Date.now();
}

function gateSnapshot(now) {
  return {
    adsRemoved,
    isFirstSession,
    completedRuns,
    runsSinceLastInterstitial,
    sessionElapsedSec: (now - sessionStartedAt) / 1000,
    secSinceLastInterstitial: (now - lastInterstitialAt) / 1000,
    secSinceLastRewarded: (now - lastRewardedAt) / 1000,
    sessionInterstitials,
    reviveResolved,
  };
}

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
  Promise.resolve(p).then(
    (v) => { clearTimeout(t); resolve(v); },
    (e) => { clearTimeout(t); reject(e); }
  );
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
    if (!A || !ADMOB_IOS.interstitial || ADMOB_IOS.interstitial.includes('PENDING_')) return;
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
    if (!A || !ADMOB_IOS.rewarded || ADMOB_IOS.rewarded.includes('PENDING_')) return;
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
    if (!this.initialized || !this.interstitialReady) {
      this.preloadInterstitial();
      return false;
    }
    const A = admob();
    if (!A) return false;
    this.interstitialReady = false;
    setBusy(true);
    try {
      await withTimeout(A.showInterstitial(), AD_PACING.nativeShowTimeoutMs, 'showInterstitial');
      lastInterstitialAt = Date.now();
      sessionInterstitials += 1;
      runsSinceLastInterstitial = 0;
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
      this.preloadInterstitial();
    }
  },

  async showRewarded() {
    if (!this.initialized) return { rewarded: false, unavailable: true };
    if (!this.rewardedReady) {
      this.preloadRewarded();
      return { rewarded: false, unavailable: true };
    }
    const A = admob();
    if (!A) return { rewarded: false, unavailable: true };
    this.rewardedReady = false;
    setBusy(true);
    try {
      const reward = await withTimeout(
        A.showRewardVideoAd(),
        AD_PACING.nativeShowTimeoutMs,
        'showRewardVideoAd'
      );
      const ok = !!(reward && (reward.amount > 0 || reward.type));
      if (ok) noteRewarded();
      return { rewarded: ok };
    } catch {
      return { rewarded: false };
    } finally {
      setBusy(false);
      this.preloadRewarded();
    }
  },
};

export const ads = {
  init() {
    if (isNative()) {
      native.init().catch(() => {});
    }
  },

  setAdsRemoved(val) {
    adsRemoved = !!val;
  },

  isBusy() {
    return busy;
  },

  onBusyChange(fn) {
    busyListeners.push(fn);
  },

  // Called once per Game Over. Only records the completed run; the interstitial
  // decision happens later in onGameOverExit(), after Revive is resolved (§16.2).
  onRunComplete() {
    completedRuns += 1;
    runsSinceLastInterstitial += 1;
    reviveResolved = false;
  },

  markRevived() {
    reviveResolved = true;
  },

  // Called when the player leaves Game Over via Play Again or Menu (Revive declined).
  async onGameOverExit() {
    reviveResolved = true;
    const now = Date.now();
    const snap = gateSnapshot(now);
    const ok = shouldShowInterstitial(snap);
    interstitialLog.push({ at: now, allowed: ok, ...snap });
    if (!ok) return false;
    if (isNative()) {
      return native.showInterstitial();
    }
    // Web preview: record pacing decision, never block with a placeholder ad
    lastInterstitialAt = now;
    sessionInterstitials += 1;
    runsSinceLastInterstitial = 0;
    return false;
  },

  getCadenceState() {
    return { ...gateSnapshot(Date.now()), interstitialLog: interstitialLog.slice() };
  },

  async showRewarded() {
    if (isNative()) {
      return native.showRewarded();
    }
    // Browser / Playwright QA preview: grant reward immediately
    noteRewarded();
    return { rewarded: true, preview: true };
  },
};
