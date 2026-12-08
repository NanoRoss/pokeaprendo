/* global window, speechSynthesis, SpeechSynthesisUtterance, PA_AUDIO */
/**
 * El audio sale de MP3 ya grabados (español de Argentina).
 * La voz del navegador es solo un repuesto si falta un archivo.
 * El primer play() tiene que ocurrir en un toque: lo abre la pantalla
 * «Tocá para empezar».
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
  let lastUrls = [];
  let heldUtterance = null;
  let player = null;
  let unlocked = false;
  let queued = null;

  function pad(id) {
    return String(id).padStart(3, '0');
  }

  function setSpeaking(on) {
    document.body.classList.toggle('is-speaking', !!on);
  }

  function audioKey(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFC')
      .replace(/[¡!¿?.,;:«»"'’]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lookup(text) {
    const map = window.PA_AUDIO || {};
    const key = audioKey(text);
    if (key && map[key]) return map[key];
    if (/^[a-zñ]$/.test(key)) {
      return 'audio/letters/' + (key === 'ñ' ? 'enie' : key) + '.mp3';
    }
    return '';
  }

  function letterUrl(ch) {
    const c = String(ch || '').toUpperCase();
    if (c === 'Ñ') return 'audio/letters/enie.mp3';
    if (/^[A-Z]$/.test(c)) return 'audio/letters/' + c.toLowerCase() + '.mp3';
    return lookup(ch);
  }

  function urlOf(part) {
    if (part && typeof part === 'object') {
      if (part.pokemonId) return 'audio/pokemon/' + pad(part.pokemonId) + '.mp3';
      if (part.letter) return letterUrl(part.letter);
      if (part.audio) return part.audio;
      return '';
    }
    return lookup(part);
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

  function currentVoice() {
    try {
      if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
      const voices = window.speechSynthesis.getVoices() || [];
      for (let tier = 0; tier < TIERS.length; tier += 1) {
        const group = voices.filter((voice) => {
          const lang = String(voice.lang || '').replace(/_/g, '-');
          return TIERS[tier].some((pattern) => pattern.test(lang));
        });
        if (group.length) return group[0];
      }
    } catch (error) {
      /* sin voces */
    }
    return null;
  }

  function speakWeb(text) {
    const spoken = String(text || '').trim();
    if (!spoken || !unlocked) return;
    lastText = spoken;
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
    utterance.rate = 0.92;
    utterance.pitch = 1.05;
    utterance.volume = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    try {
      synth.cancel();
    } catch (error) {
      /* sin cola */
    }
    try {
      synth.speak(utterance);
    } catch (error) {
      setSpeaking(false);
    }
  }

  function playChain(urls, fallbackText) {
    const mine = ++token;
    const list = (urls || []).filter(Boolean);
    lastUrls = list.slice();
    lastText = fallbackText || lastText;
    if (!list.length) {
      if (fallbackText) speakWeb(fallbackText);
      return;
    }
    const audio = ensurePlayer();
    let index = 0;
    let clip = 0;

    function step() {
      if (mine !== token) return;
      if (index >= list.length) {
        setSpeaking(false);
        return;
      }
      const url = list[index];
      index += 1;
      clip += 1;
      const mineClip = clip;
      audio.onended = () => {
        if (mine === token && audio.dataset.clip === String(mineClip)) step();
      };
      audio.onerror = () => {
        if (mine !== token || audio.dataset.clip !== String(mineClip)) return;
        if (index >= list.length && fallbackText) speakWeb(fallbackText);
        else step();
      };
      audio.dataset.clip = String(mineClip);
      if (audio.getAttribute('data-src') === url) {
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
        if (fallbackText) speakWeb(fallbackText);
        return;
      }
      if (pending && typeof pending.catch === 'function') {
        pending.catch((error) => {
          if (mine !== token) return;
          if (error && error.name === 'AbortError') return;
          if (fallbackText && index >= list.length) speakWeb(fallbackText);
          else setSpeaking(false);
        });
      }
    }

    step();
  }

  function speakParts(parts) {
    const list = Array.isArray(parts) ? parts : [parts];
    if (!unlocked) {
      queued = list;
      return;
    }
    const urls = [];
    const missing = [];
    list.forEach((part) => {
      if (part == null || part === '') return;
      const url = urlOf(part);
      if (url) urls.push(url);
      else if (typeof part === 'string') missing.push(part);
    });
    const spoken = list.map((part) => (typeof part === 'string' ? part : '')).filter(Boolean).join(' ');
    if (spoken) lastText = spoken;
    playChain(urls, missing.join(' '));
  }

  function speak(text, options) {
    const opts = options || {};
    if (opts.pokemonId) {
      playChain(['audio/pokemon/' + pad(opts.pokemonId) + '.mp3'], opts.spoken || text || '');
      return;
    }
    if (opts.letter) {
      const url = letterUrl(opts.letter);
      if (url) playChain([url], String(opts.letter));
      else speakWeb(String(opts.letter));
      return;
    }
    if (opts.audio) {
      playChain([opts.audio], opts.spoken || text || '');
      return;
    }
    speakParts(text);
  }

  function playLetter(ch) {
    speak('', { letter: ch });
  }

  function playPokemon(id, name) {
    speak(name || '', { pokemonId: id, spoken: name || '' });
  }

  function repeat() {
    if (lastUrls.length) playChain(lastUrls, '');
    else if (lastText) speakWeb(lastText);
  }

  function unlock() {
    unlocked = true;
    ensurePlayer();
    if (window.PASfx) window.PASfx.unlock();
  }

  function takeQueued() {
    const pending = queued;
    queued = null;
    return pending;
  }

  function init() {
    ensurePlayer();
  }

  window.PokeSpeech = {
    init: init,
    unlock: unlock,
    takeQueued: takeQueued,
    speak: speak,
    speakParts: speakParts,
    stop: stop,
    repeat: repeat,
    playLetter: playLetter,
    playPokemon: playPokemon,
    audioKey: audioKey,
  };
})();
