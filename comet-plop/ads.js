// ---------------------------------------------------------------------------
// Comet Plop Ads module — Capacitor 9 Google AdMob (@capacitor-community/admob ^9.1.0)
//  * Native iOS: real Google AdMob via window.Capacitor.Plugins.AdMob.
//    HTML placeholder cards are NEVER shown on native iOS; if an ad isn't ready it skips.
//  * Remove Ads IAP permanently disables interstitials while keeping opt-in rewarded ads.
//  * Drop in live Comet Plop unit IDs (pub-8642308061772821) + set USE_LIVE_ADS = true
//    right after creating the app & units in AdMob.
// ---------------------------------------------------------------------------

export const TEST_AD_UNITS = {
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  isTesting: true,
};

// Replace with live Comet Plop unit IDs under publisher pub-8642308061772821 before TestFlight.
export const LIVE_AD_UNITS = {
  interstitial: 'ca-app-pub-8642308061772821/5199910535',
  rewarded: 'ca-app-pub-8642308061772821/4482917207',
  isTesting: false,
};

const USE_LIVE_ADS = true;

export const ADMOB_IOS = {
  ...(USE_LIVE_ADS ? LIVE_AD_UNITS : TEST_AD_UNITS),
  maxAdContentRating: 'ParentalGuidance',
};

// §16 Monetization Cadence Sweet Spot (Dec 19, 2026) — interstitials.
export const INTERSTITIAL_COOLDOWN_MS = 120_000;
export const FIRST_SESSION_MIN_RUNS = 3;
export const FIRST_SESSION_MIN_MS = 180_000;
export const RETURNING_SESSION_WARMUP_MS = 75_000; // within the 60-90 s studio window
export const MAX_INTERSTITIALS_PER_SESSION = 3;
export const POST_REWARDED_COOLDOWN_MS = 120_000;
export const POST_REWARDED_RUNS = 2;
export const INTERSTITIAL_EVERY_N_RUNS = 3;
export const CADENCE_STORAGE_KEY = 'comet_plop_ad_cadence_v1';

const CONFIG = {
  nativeLoadTimeoutMs: 15000,
  nativeShowTimeoutMs: 180000,
};

/**
 * Pure §16 interstitial cadence policy (unit-testable with an injected clock + storage).
 *  - First session: >= 3 completed runs AND >= 180 s since the first-ever launch (persisted).
 *  - Later sessions: >= 75 s warm-up from session start.
 *  - >= 120 s between interstitials, >= 3 completed runs since the last interstitial,
 *    <= 3 interstitials per session.
 *  - >= 120 s AND >= 2 completed runs after any rewarded ad.
 *  - Only at a finalized run-end transition the player leaves (Play Again / Home), never mid-run,
 *    never while the Revive sheet is unresolved, never for Remove Ads owners.
 */
export class InterstitialCadence {
  constructor({ now = () => Date.now(), storage = undefined } = {}) {
    this.now = now;
    this.storage = storage !== undefined ? storage : (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })();
    this.sessionStartedAt = now();
    const saved = this._load();
    this.firstLaunchAt = saved.firstLaunchAt ?? this.sessionStartedAt;
    this.lifetimeRuns = saved.lifetimeRuns || 0;
    this.firstSessionDone = !!saved.firstSessionDone;
    // A session is the "first session" until the first-session grace has been satisfied.
    this.isFirstSession = !this.firstSessionDone;
    this.sessionInterstitials = 0;
    this.runsSinceInterstitial = 0;
    this.lastInterstitialAt = -Infinity;
    this.lastRewardedAt = -Infinity;
    this.runsSinceRewarded = Infinity;
    this.reviveUnresolved = false;
    this.runEndPending = false; // a finalized Game Over the player has not yet left
    this._persist();
  }

  _load() {
    try { return JSON.parse(this.storage && this.storage.getItem(CADENCE_STORAGE_KEY)) || {}; } catch { return {}; }
  }

  _persist() {
    try {
      this.storage && this.storage.setItem(CADENCE_STORAGE_KEY, JSON.stringify({
        firstLaunchAt: this.firstLaunchAt,
        lifetimeRuns: this.lifetimeRuns,
        firstSessionDone: this.firstSessionDone,
      }));
    } catch {}
  }

  /** Revive / continue sheet opened: interstitials are blocked until the run is finalized. */
  onReviveOffered() { this.reviveUnresolved = true; }

  /** A run reached its final Game Over (revive declined / unavailable). */
  onRunFinalized() {
    this.reviveUnresolved = false;
    this.runEndPending = true;
    this.lifetimeRuns += 1;
    this.runsSinceInterstitial += 1;
    if (this.runsSinceRewarded !== Infinity) this.runsSinceRewarded += 1;
    const t = this.now();
    if (!this.firstSessionDone && this.lifetimeRuns >= FIRST_SESSION_MIN_RUNS && t - this.firstLaunchAt >= FIRST_SESSION_MIN_MS) {
      this.firstSessionDone = true;
    }
    this._persist();
  }

  /** Any rewarded ad (revive, 2x run coins, shop coins, free booster) completed. */
  onRewardedWatched() {
    this.lastRewardedAt = this.now();
    this.runsSinceRewarded = 0;
  }

  /** Returns null when eligible, otherwise the blocking §16 rule. transition = 'play_again' | 'home'. */
  blockReason(transition) {
    const t = this.now();
    if (this.reviveUnresolved) return 'revive_unresolved';
    if (!this.runEndPending) return 'not_run_end_transition';
    if (transition !== 'play_again' && transition !== 'home') return 'not_run_end_transition';
    if (this.isFirstSession) {
      if (this.lifetimeRuns < FIRST_SESSION_MIN_RUNS) return 'first_session_runs';
      if (t - this.firstLaunchAt < FIRST_SESSION_MIN_MS) return 'first_session_time';
    } else if (t - this.sessionStartedAt < RETURNING_SESSION_WARMUP_MS) {
      return 'session_warmup';
    }
    if (this.sessionInterstitials >= MAX_INTERSTITIALS_PER_SESSION) return 'session_cap';
    if (this.runsSinceInterstitial < INTERSTITIAL_EVERY_N_RUNS) return 'runs_since_interstitial';
    if (t - this.lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return 'interstitial_cooldown';
    if (t - this.lastRewardedAt < POST_REWARDED_COOLDOWN_MS) return 'post_rewarded_cooldown';
    if (this.runsSinceRewarded < POST_REWARDED_RUNS) return 'post_rewarded_runs';
    return null;
  }

  canShow(transition) { return this.blockReason(transition) === null; }

  /** Player leaves the finalized Game Over via Play Again / Home. Consumes the pending transition. */
  onRunEndTransition(transition) {
    const reason = this.blockReason(transition);
    if (transition === 'play_again' || transition === 'home') this.runEndPending = false;
    return reason === null;
  }

  onInterstitialShown() {
    this.lastInterstitialAt = this.now();
    this.sessionInterstitials += 1;
    this.runsSinceInterstitial = 0;
  }
}

export const cadence = new InterstitialCadence();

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
      cadence.onInterstitialShown();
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
      cadence.onRewardedWatched(); // §16: 120 s post-rewarded interstitial cooldown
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
    if (isNative()) {
      native.init().catch(() => {});
    }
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

  noteReviveOffered() { cadence.onReviveOffered(); },
  noteRunFinalized() { cadence.onRunFinalized(); },

  /** §16: called only when the player leaves a finalized Game Over (Play Again / Home). */
  async maybeShowInterstitialOnRunEndTransition(transition) {
    if (!cadence.onRunEndTransition(transition)) return false;
    if (adsRemoved || busy) return false;
    if (isNative()) {
      return native.showInterstitial();
    }
    // Web preview: never disrupt local gameplay with an intrusive modal; count it for QA logs.
    cadence.onInterstitialShown();
    try { (window.__COMET_PLOP_INTERSTITIALS__ ||= []).push({ at: Date.now(), transition }); } catch {}
    return false;
  },

  async showRewardedVideo(reason = 'reward') {
    if (busy) return false;
    if (isNative()) {
      // NEVER show HTML placeholder ads on native iOS
      return native.showRewarded();
    }
    // Browser / Playwright QA preview: instant simulated rewarded watch
    setBusy(true);
    await new Promise((r) => setTimeout(r, 260));
    cadence.onRewardedWatched();
    setBusy(false);
    return true;
  },
};
