/* YouTube Playables SDK Bridge
 * Loaded immediately after https://www.youtube.com/game_api/v1 in <head>,
 * before any game code runs.
 */
(function () {
  'use strict';

  var yt = typeof window !== 'undefined' ? window.ytgame : null;
  var state = {
    inPlayablesEnv: !!(yt && yt.IN_PLAYABLES_ENV),
    audioEnabled: true,
    paused: false,
    firstFrameSent: false,
    gameReadySent: false,
  };
  window.__ytPlayableState = state;

  // Read initial audio state from YouTube Playables SDK if available
  try {
    if (yt && yt.system && typeof yt.system.isAudioEnabled === 'function') {
      state.audioEnabled = !!yt.system.isAudioEnabled();
    }
  } catch (e) {}

  // Track Web Audio API AudioContexts so YouTube mute/pause always silences audio
  var trackedContexts = new Set();
  var origResumeMap = new WeakMap();

  function syncAudioContext(ctx) {
    if (!ctx) return;
    try {
      if (!state.audioEnabled || state.paused) {
        if (ctx.state === 'running' && typeof ctx.suspend === 'function') {
          ctx.suspend().catch(function () {});
        }
      } else {
        var origResume = origResumeMap.get(ctx);
        if (ctx.state === 'suspended' && typeof origResume === 'function') {
          origResume.call(ctx).catch(function () {});
        }
      }
    } catch (e) {}
  }

  function syncAllAudio() {
    trackedContexts.forEach(syncAudioContext);
    try {
      var media = document.querySelectorAll('audio, video');
      for (var i = 0; i < media.length; i++) {
        media[i].muted = !state.audioEnabled || state.paused;
        if (state.paused && !media[i].paused) {
          media[i].pause();
        }
      }
    } catch (e) {}
  }

  function wrapAudioContext(Ctor) {
    if (!Ctor || Ctor.__ytWrapped) return Ctor;
    var Wrapped = function () {
      var ctx = new Ctor();
      trackedContexts.add(ctx);
      if (typeof ctx.resume === 'function') {
        var origResume = ctx.resume.bind(ctx);
        origResumeMap.set(ctx, origResume);
        ctx.resume = function () {
          if (!state.audioEnabled || state.paused) {
            return Promise.resolve();
          }
          return origResume();
        };
      }
      if (!state.audioEnabled || state.paused) {
        try {
          if (typeof ctx.suspend === 'function') ctx.suspend().catch(function () {});
        } catch (e) {}
      }
      return ctx;
    };
    Wrapped.prototype = Ctor.prototype;
    Wrapped.__ytWrapped = true;
    return Wrapped;
  }

  if (typeof window.AudioContext === 'function') {
    window.AudioContext = wrapAudioContext(window.AudioContext);
  }
  if (typeof window.webkitAudioContext === 'function') {
    window.webkitAudioContext = wrapAudioContext(window.webkitAudioContext);
  }

  // Pause-aware requestAnimationFrame queue so onPause freezes game loops cleanly
  var origRAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
  var pausedRAFQueue = [];
  if (origRAF) {
    window.requestAnimationFrame = function (cb) {
      if (state.paused) {
        pausedRAFQueue.push(cb);
        return 0;
      }
      return origRAF(cb);
    };
  }

  function flushPausedRAF() {
    if (!origRAF || pausedRAFQueue.length === 0) return;
    var queue = pausedRAFQueue.slice();
    pausedRAFQueue.length = 0;
    for (var i = 0; i < queue.length; i++) {
      origRAF(queue[i]);
    }
  }

  // Register YouTube Playables system callbacks
  try {
    if (yt && yt.system) {
      if (typeof yt.system.onAudioEnabledChange === 'function') {
        yt.system.onAudioEnabledChange(function (isAudioEnabled) {
          state.audioEnabled = !!isAudioEnabled;
          syncAllAudio();
          try {
            window.dispatchEvent(new CustomEvent('ytgame:audioChange', { detail: { enabled: state.audioEnabled } }));
          } catch (e) {}
        });
      }
      if (typeof yt.system.onPause === 'function') {
        yt.system.onPause(function () {
          state.paused = true;
          syncAllAudio();
          try {
            window.dispatchEvent(new CustomEvent('ytgame:pause'));
            window.dispatchEvent(new Event('blur'));
          } catch (e) {}
        });
      }
      if (typeof yt.system.onResume === 'function') {
        yt.system.onResume(function () {
          state.paused = false;
          syncAllAudio();
          flushPausedRAF();
          try {
            window.dispatchEvent(new CustomEvent('ytgame:resume'));
            window.dispatchEvent(new Event('focus'));
          } catch (e) {}
        });
      }
    }
  } catch (e) {}

  // Lifecycle signaling: firstFrameReady() then gameReady()
  function sendFirstFrameReady() {
    if (state.firstFrameSent) return;
    state.firstFrameSent = true;
    try {
      var g = window.ytgame && window.ytgame.game;
      if (g && typeof g.firstFrameReady === 'function') {
        g.firstFrameReady();
      }
    } catch (e) {}
  }

  function sendGameReady() {
    if (!state.firstFrameSent) sendFirstFrameReady();
    if (state.gameReadySent) return;
    state.gameReadySent = true;
    try {
      var g = window.ytgame && window.ytgame.game;
      if (g && typeof g.gameReady === 'function') {
        g.gameReady();
      }
    } catch (e) {}
  }

  function scheduleLifecycle() {
    var raf = origRAF || function (fn) { return setTimeout(fn, 16); };
    // First painted frame
    raf(function () {
      raf(function () {
        sendFirstFrameReady();
        if (document.readyState === 'complete') {
          raf(sendGameReady);
        } else {
          window.addEventListener('load', function () {
            raf(sendGameReady);
          }, { once: true });
          // Safety fallback in case load already fired or stalls
          setTimeout(sendGameReady, 2500);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleLifecycle, { once: true });
  } else {
    scheduleLifecycle();
  }
})();
