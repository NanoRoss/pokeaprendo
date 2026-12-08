/* global window */
/** Sonidos cortos. Los MP3 vienen de PokeBauti; los tonos salen del navegador. */
(function () {
  let ctx = null;
  let fx = null;

  function context() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function unlock() {
    context();
  }

  function tone(freq, dur, type, gainValue, when) {
    const audio = context();
    if (!audio) return;
    const start = audio.currentTime + (when || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue || 0.06, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function playFile(url) {
    fx = fx || document.getElementById('fx');
    if (!fx) return;
    try {
      fx.pause();
    } catch (error) {
      /* todavía no hay clip */
    }
    if (fx.getAttribute('data-src') !== url) {
      fx.src = url;
      fx.setAttribute('data-src', url);
    } else {
      try {
        fx.currentTime = 0;
      } catch (error) {
        fx.src = url;
      }
    }
    const pending = fx.play();
    if (pending && pending.catch) pending.catch(() => {});
  }

  function success() {
    tone(523, 0.09, 'triangle', 0.05, 0);
    tone(659, 0.09, 'triangle', 0.05, 0.08);
    tone(784, 0.14, 'triangle', 0.06, 0.16);
  }

  function gentle() {
    tone(196, 0.16, 'sine', 0.04, 0);
  }

  function snap() {
    tone(640, 0.06, 'square', 0.03, 0);
  }

  function wobble() {
    tone(160, 0.08, 'sine', 0.05, 0);
    tone(140, 0.08, 'sine', 0.05, 0.22);
    tone(180, 0.08, 'sine', 0.05, 0.44);
    tone(150, 0.1, 'sine', 0.05, 0.66);
  }

  function fanfare() {
    playFile('audio/sfx/win.mp3');
  }

  function bonus() {
    playFile('audio/sfx/super.mp3');
  }

  function init() {
    fx = document.getElementById('fx');
  }

  window.PASfx = {
    init: init,
    unlock: unlock,
    success: success,
    gentle: gentle,
    snap: snap,
    wobble: wobble,
    fanfare: fanfare,
    bonus: bonus,
  };
})();
