/* global window, speechSynthesis, SpeechSynthesisUtterance */
/**
 * Voz en español. Las letras y los nombres de Pokémon salen de un MP3
 * (los nombres, grabados en español de Argentina). Las sílabas y las
 * palabras las dice la voz del navegador, con preferencia es-AR / es-MX / es-ES.
 * El audio arranca en el mismo toque, para que iPhone y iPad lo dejen sonar.
 */
(function () {
  const TIERS = [
    [/^es-ar\b/i],
    [/^es-419\b/i],
    [/^es-us\b/i],
    [/^es-mx\b/i],
    [/^es-es\b/i],
    [/^es\b/i, /^es-/i],
  ];

  let token = 0;
  let lastText = '';
  let lastUrl = '';
  let heldUtterance = null;
  let player = null;

  function isIOS() {
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function pad(id) {
    return String(id).padStart(3, '0');
  }

  function setSpeaking(on) {
    document.body.classList.toggle('is-speaking', !!on);
  }

  function normalizeLang(lang) {
    return String(lang || '').replace(/_/g, '-');
  }

  function quality(voice) {
    const name = String(voice.name || '').toLowerCase();
    let score = 0;
    if (/enhanced|premium|natural|neural/.test(name)) score += 50;
    if (/google/.test(name)) score += 30;
    if (/microsoft/.test(name)) score += 24;
    return score;
  }

  function rankVoices(voices) {
    const list = voices || [];
    for (let tier = 0; tier < TIERS.length; tier += 1) {
      const patterns = TIERS[tier];
      const group = list.filter((voice) => patterns.some((pattern) => pattern.test(normalizeLang(voice.lang))));
      if (!group.length) continue;
      group.sort((a, b) => quality(b) - quality(a));
      return group[0];
    }
    return null;
  }

  function currentVoice() {
    try {
      if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
      return rankVoices(window.speechSynthesis.getVoices());
    } catch (error) {
      return null;
    }
  }

  function ensurePlayer() {
    if (player) return player;
    player = document.getElementById('voice');
    if (!player) {
      player = document.createElement('audio');
      player.id = 'voice';
      document.body.appendChild(player);
    }
    player.setAttribute('playsinline', '');
    player.setAttribute('webkit-playsinline', '');
    player.playsInline = true;
    player.preload = 'auto';
    return player;
  }

  function stopSynth() {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (error) {
      /* sin voz */
    }
  }

  function stop() {
    token += 1;
    stopSynth();
    const audio = player || document.getElementById('voice');
    if (audio) {
      try {
        audio.pause();
      } catch (error) {
        /* todavía no suena */
      }
    }
    setSpeaking(false);
  }

  function speakWeb(text, rate) {
    const spoken = String(text || '').trim();
    if (!spoken) return;
    lastText = spoken;
    lastUrl = '';
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return;

    const utterance = new SpeechSynthesisUtterance(spoken);
    heldUtterance = utterance;
    const voice = currentVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || 'es-AR';
    } else {
      utterance.lang = 'es-AR';
    }
    utterance.rate = rate || 0.92;
    utterance.pitch = 1.05;
    utterance.volume = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    const start = () => {
      try {
        if (synth.paused) synth.resume();
      } catch (error) {
        /* sin cola */
      }
      try {
        synth.speak(utterance);
        synth.resume();
      } catch (error) {
        setSpeaking(false);
      }
    };

    if (synth.speaking || synth.pending) {
      try {
        synth.cancel();
      } catch (error) {
        /* ignorar */
      }
      if (isIOS()) start();
      else window.setTimeout(start, 60);
    } else {
      start();
    }
  }

  function playUrl(url, fallback) {
    const mine = ++token;
    lastUrl = url;
    if (fallback) lastText = fallback;
    stopSynth();
    const audio = ensurePlayer();
    audio.onended = () => {
      if (mine === token) setSpeaking(false);
    };
    audio.onerror = () => {
      if (mine !== token) return;
      if (fallback) speakWeb(fallback);
      else setSpeaking(false);
    };
    const same = audio.getAttribute('data-src') === url;
    if (same) {
      try {
        audio.currentTime = 0;
      } catch (error) {
        audio.src = url;
      }
    } else {
      audio.src = url;
      audio.setAttribute('data-src', url);
    }
    setSpeaking(true);
    let pending;
    try {
      pending = audio.play();
    } catch (error) {
      if (fallback) speakWeb(fallback);
      return;
    }
    if (pending && typeof pending.then === 'function') {
      pending.catch((error) => {
        if (mine !== token) return;
        if (error && error.name === 'AbortError') return;
        if (fallback) speakWeb(fallback);
        else setSpeaking(false);
      });
    }
  }

  function letterFile(ch) {
    const c = String(ch || '').toUpperCase();
    if (c === 'Ñ') return 'enie';
    if (!/^[A-Z]$/.test(c)) return '';
    return c.toLowerCase();
  }

  function playLetter(ch) {
    const file = letterFile(ch);
    const say = String(ch || '');
    if (!file) {
      speakWeb(say);
      return;
    }
    playUrl('audio/letters/' + file + '.mp3', say);
  }

  function playPokemon(id, name) {
    playUrl('audio/pokemon/' + pad(id) + '.mp3', name || '');
  }

  function speak(text, options) {
    const opts = options || {};
    if (opts.pokemonId) {
      playPokemon(opts.pokemonId, opts.spoken || text);
      return;
    }
    if (opts.letter) {
      playLetter(opts.letter);
      return;
    }
    if (opts.audio) {
      playUrl(opts.audio, opts.spoken || text);
      return;
    }
    speakWeb(text, opts.rate);
  }

  function repeat() {
    if (lastUrl) playUrl(lastUrl, lastText);
    else if (lastText) speakWeb(lastText);
  }

  function init() {
    ensurePlayer();
    try {
      if (window.speechSynthesis && window.speechSynthesis.getVoices) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => currentVoice();
      }
    } catch (error) {
      /* la voz del sistema es un extra */
    }
  }

  window.PokeSpeech = {
    init: init,
    speak: speak,
    stop: stop,
    repeat: repeat,
    playLetter: playLetter,
    playPokemon: playPokemon,
    isIOS: isIOS,
  };
})();
