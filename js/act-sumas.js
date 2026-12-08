/* global window, PAUi, PADex, PokeSpeech, PARewards */
/** Sumas con Pokémon. El teclado es de la pantalla, nunca el del sistema. */
(function () {
  const CAST = [25, 4, 7, 1, 133, 39, 52, 54, 143, 35, 37, 172, 113, 94];

  function problem(level) {
    let counts;
    if (level <= 1) {
      let a;
      let b;
      do {
        a = 1 + Math.floor(Math.random() * 4);
        b = 1 + Math.floor(Math.random() * 4);
      } while (a + b > 5);
      counts = [a, b];
    } else if (level === 2) {
      let a;
      let b;
      do {
        a = 1 + Math.floor(Math.random() * 8);
        b = 1 + Math.floor(Math.random() * 8);
      } while (a + b > 10 || a + b < 4);
      counts = [a, b];
    } else {
      let a;
      let b;
      let c;
      do {
        a = 1 + Math.floor(Math.random() * 4);
        b = 1 + Math.floor(Math.random() * 4);
        c = 1 + Math.floor(Math.random() * 3);
      } while (a + b + c > 10 || a + b + c < 3);
      counts = [a, b, c];
    }
    const ids = PAUi.shuffle(CAST).slice(0, counts.length);
    const answer = counts.reduce((sum, n) => sum + n, 0);
    return { counts: counts, ids: ids, answer: answer };
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    const session = { n: 0 };

    host.replaceChildren();
    const play = PAUi.el('div', 'play');
    const layout = PAUi.el('div', 'sum-layout');
    const eq = PAUi.el('div', 'eq');
    const pad = PAUi.el('div', 'pad');
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    layout.appendChild(eq);
    play.append(layout, pad, next);
    host.appendChild(play);

    function unmount() {
      alive = false;
      roundToken += 1;
      PAUi.setHelp(null);
    }

    function round() {
      const token = ++roundToken;
      const item = problem(level);
      let typed = '';
      let misses = 0;
      let firstTry = true;
      let busy = false;
      play.dataset.answer = String(item.answer);
      next.hidden = true;
      eq.replaceChildren();

      item.counts.forEach((count, index) => {
        if (index) eq.appendChild(PAUi.el('span', 'eq-op', '+'));
        const group = PAUi.el('div', 'sum-group');
        const mon = PADex.byId(item.ids[index]);
        for (let n = 0; n < count; n += 1) {
          const img = document.createElement('img');
          img.className = 'sum-mon';
          img.alt = '';
          img.src = mon.image;
          img.draggable = false;
          img.addEventListener('click', () => PokeSpeech.playPokemon(mon.id, mon.name));
          group.appendChild(img);
        }
        eq.appendChild(group);
      });
      eq.appendChild(PAUi.el('span', 'eq-op', '='));
      const answer = PAUi.el('div', 'sum-answer', '?');
      answer.setAttribute('aria-live', 'polite');
      eq.appendChild(answer);

      pad.replaceChildren();
      function paint() {
        answer.textContent = typed || '?';
        answer.classList.toggle('is-filled', !!typed);
      }
      function pushDigit(digit) {
        if (busy) return;
        if (typed.length >= 2) return;
        typed += String(digit);
        paint();
        PAUi.say(PAUi.countWord(Number(digit)));
      }
      for (let n = 1; n <= 9; n += 1) {
        const key = PAUi.el('button', 'pad-key', String(n));
        key.type = 'button';
        key.dataset.digit = String(n);
        key.addEventListener('click', () => pushDigit(n));
        pad.appendChild(key);
      }
      const zero = PAUi.el('button', 'pad-key', '0');
      zero.type = 'button';
      zero.addEventListener('click', () => pushDigit(0));
      const erase = PAUi.el('button', 'pad-key is-muted', 'BORRAR');
      erase.type = 'button';
      erase.addEventListener('click', () => {
        if (busy) return;
        typed = typed.slice(0, -1);
        paint();
      });
      const ok = PAUi.el('button', 'pad-key is-go', 'LISTO');
      ok.type = 'button';
      ok.addEventListener('click', submit);
      pad.append(zero, erase, ok);

      function onKey(event) {
        if (!alive || token !== roundToken || busy) return;
        if (event.key >= '0' && event.key <= '9') pushDigit(Number(event.key));
        else if (event.key === 'Backspace') {
          typed = typed.slice(0, -1);
          paint();
        } else if (event.key === 'Enter') submit();
      }
      document.addEventListener('keydown', onKey);
      const prevUnmount = unmount;
      /* el teclado físico es solo un extra; en el iPad se usa el pad */

      const intro = firstRound ? 'Contá y tocá el número.' : 'Contá.';
      firstRound = false;
      PAUi.say(intro);
      PAUi.setHelp(() => PAUi.say('Contá las figuras y tocá el número.'));

      async function countAloud() {
        const imgs = eq.querySelectorAll('.sum-mon');
        const spoken = ['Contemos juntos.'];
        for (let n = 1; n <= imgs.length; n += 1) spoken.push(PAUi.countWord(n));
        PAUi.say(spoken);
        let n = 0;
        for (let i = 0; i < imgs.length; i += 1) {
          if (!alive || token !== roundToken) return;
          n += 1;
          imgs[i].classList.add('is-count');
          await wait(650);
          imgs[i].classList.remove('is-count');
        }
      }

      async function submit() {
        if (busy || !alive || token !== roundToken) return;
        if (!typed) {
          PAUi.say('Tocá el número.');
          return;
        }
        const value = Number(typed);
        if (value === item.answer) {
          busy = true;
          document.removeEventListener('keydown', onKey);
          answer.classList.add('is-ok');
          const result = await PARewards.grant({
            activity: 'sumas',
            level: level,
            firstTry: firstTry,
            anchor: answer,
            detail: ['Son', PAUi.countWord(item.answer)],
          });
          if (!alive || token !== roundToken) return;
          await PAUi.finish(session, result, () => {
            if (alive && token === roundToken) round();
          });
          return;
        }
        firstTry = false;
        misses += 1;
        answer.classList.remove('is-bad');
        void answer.offsetWidth;
        answer.classList.add('is-bad');
        typed = '';
        paint();
        if (misses >= 2) {
          window.PAStore.breakStreak();
          window.PASfx.gentle();
          busy = true;
          await countAloud();
          busy = false;
        } else {
          PAUi.fail('Casi. Contá otra vez.');
        }
      }

      const baseUnmount = unmount;
      host._keyOff = () => document.removeEventListener('keydown', onKey);
      void prevUnmount;
      void baseUnmount;
    }

    const realUnmount = unmount;
    function wrapped() {
      if (host._keyOff) host._keyOff();
      realUnmount();
    }
    round();
    return wrapped;
  }

  window.PASumas = { mount: mount };
})();
