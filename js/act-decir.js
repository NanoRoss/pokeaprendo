/* global window, PAWords, PAUi, PARewards */
/**
 * Decir la palabra en voz alta. Solo si el navegador tiene SpeechRecognition.
 * En el Safari del iPad casi nunca está: el juego no se muestra y no hace falta.
 */
(function () {
  function supported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function fold(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ñ/g, 'n')
      .replace(/[^a-z]/g, '');
  }

  function matches(heard, target) {
    const spoken = fold(heard);
    const want = fold(target);
    return !!want && spoken.indexOf(want) !== -1;
  }

  function poolFor(level) {
    if (level <= 1) return PAWords.forLevels([1, 2]);
    return PAWords.forLevels([3, 4, 5]);
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    let rec = null;
    const session = { n: 0 };

    host.replaceChildren();
    const play = PAUi.el('div', 'play decir');
    const pic = PAUi.el('div', 'decir-pic');
    const wordEl = PAUi.el('p', 'read-word');
    const status = PAUi.el('p', 'decir-status', 'TOCÁ EL MICRÓFONO');
    const mic = PAUi.el('button', 'mic', '');
    mic.type = 'button';
    mic.setAttribute('aria-label', 'HABLAR');
    mic.appendChild(PAUi.speakerIcon());
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    play.append(pic, wordEl, mic, status, next);
    host.appendChild(play);

    function stopRec() {
      if (!rec) return;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch (error) {
        /* ya estaba cerrado */
      }
      rec = null;
    }

    function unmount() {
      alive = false;
      roundToken += 1;
      stopRec();
      PAUi.setHelp(null);
    }

    function round() {
      const token = ++roundToken;
      stopRec();
      const word = PAUi.pick(poolFor(level));
      let firstTry = true;
      let busy = false;
      let listening = false;
      next.hidden = true;
      pic.replaceChildren(PAUi.picture(word, 'prompt-pic'));
      wordEl.textContent = word.word;
      status.textContent = 'TOCÁ EL MICRÓFONO';
      mic.classList.remove('is-on');

      function help() {
        PAUi.say(['Decí', word.say]);
      }
      PAUi.setHelp(help);
      if (firstRound) {
        firstRound = false;
        PAUi.say(['Decí esta palabra.', word.say]);
      } else {
        PAUi.say(word.say);
      }

      function setListening(on) {
        listening = on;
        mic.classList.toggle('is-on', on);
        status.textContent = on ? 'TE ESCUCHO' : 'TOCÁ EL MICRÓFONO';
      }

      async function solve() {
        busy = true;
        setListening(false);
        const result = await PARewards.grant({
          activity: 'decir',
          level: level,
          firstTry: firstTry,
          anchor: mic,
            detail: ['Dijiste', word.say],
        });
        if (!alive || token !== roundToken) return;
        await PAUi.finish(session, result, () => {
          if (alive && token === roundToken) round();
        });
      }

      mic.onclick = () => {
        if (busy || listening) return;
        const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Rec) {
          status.textContent = 'ESTE APARATO NO ESCUCHA';
          PAUi.say('Este aparato no puede escuchar.');
          return;
        }
        stopRec();
        rec = new Rec();
        rec.lang = 'es-AR';
        rec.maxAlternatives = 5;
        rec.interimResults = false;
        rec.continuous = false;
        const timer = window.setTimeout(() => {
          try {
            rec.stop();
          } catch (error) {
            /* se cerró solo */
          }
        }, 6000);
        rec.onresult = (event) => {
          window.clearTimeout(timer);
          if (!alive || token !== roundToken) return;
          let heard = '';
          const result = event.results && event.results[0];
          if (result) {
            for (let i = 0; i < result.length; i += 1) heard += ' ' + result[i].transcript;
          }
          if (matches(heard, word.say)) solve();
          else {
            firstTry = false;
            setListening(false);
            PAUi.fail(['Casi. Decí otra vez.', word.say]);
          }
        };
        rec.onerror = (event) => {
          window.clearTimeout(timer);
          if (!alive || token !== roundToken) return;
          setListening(false);
          const code = event && event.error;
          if (code === 'aborted') return;
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            status.textContent = 'PEDILE EL MICRÓFONO A UN GRANDE';
            PAUi.say('Pedile a un grande el micrófono.');
          } else if (code === 'no-speech') {
            PAUi.say('No te escuché. Probá otra vez.');
          } else {
            PAUi.say('No se pudo escuchar. Probá otra vez.');
          }
        };
        rec.onend = () => {
          if (alive && token === roundToken && !busy) setListening(false);
        };
        try {
          setListening(true);
          rec.start();
        } catch (error) {
          setListening(false);
          PAUi.say('No se pudo escuchar. Probá otra vez.');
        }
      };
    }

    round();
    return unmount;
  }

  window.PADecir = { mount: mount, supported: supported };
})();
