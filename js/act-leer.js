/* global window, PAWords, PAUi, PARewards */
/** Leé la palabra y tocá el dibujo. El parlante ayuda, sin castigo. */
(function () {
  function poolFor(level) {
    if (level <= 1) return PAWords.forLevels([1, 2]);
    if (level === 2) return PAWords.forLevels([3]);
    return PAWords.forLevels([4, 5]);
  }

  function pictureKey(item) {
    return item.pokemon ? 'p' + item.pokemon : item.emoji;
  }

  function choices(correct, pool) {
    const out = [correct];
    const used = new Set([correct.id, pictureKey(correct)]);
    function take(list, strict) {
      PAUi.shuffle(list).forEach((item) => {
        if (out.length >= 3) return;
        const key = pictureKey(item);
        if (item.id === correct.id) return;
        if (strict && (used.has(item.id) || used.has(key))) return;
        if (used.has(item.id)) return;
        used.add(item.id);
        used.add(key);
        out.push(item);
      });
    }
    take(pool, true);
    if (out.length < 3) take(PAWords.all, false);
    return PAUi.shuffle(out);
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    const session = { n: 0 };
    let recent = [];

    host.replaceChildren();
    const play = PAUi.el('div', 'play');
    const wordEl = PAUi.el('p', 'read-word');
    const grid = PAUi.el('div', 'choices-3');
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    play.append(wordEl, grid, next);
    host.appendChild(play);

    function unmount() {
      alive = false;
      roundToken += 1;
      PAUi.setHelp(null);
    }

    function round() {
      const token = ++roundToken;
      const bag = poolFor(level).filter((item) => recent.indexOf(item.id) === -1);
      const word = PAUi.pick(bag.length ? bag : poolFor(level));
      recent.push(word.id);
      if (recent.length > 4) recent.shift();
      let misses = 0;
      let firstTry = true;
      let busy = false;
      next.hidden = true;
      wordEl.textContent = word.word;
      grid.replaceChildren();

      choices(word, poolFor(level)).forEach((item) => {
        const btn = PAUi.el('button', 'choice-pic');
        btn.type = 'button';
        btn.dataset.id = item.id;
        btn.setAttribute('aria-label', item.word);
        btn.appendChild(PAUi.picture(item, 'choice-emoji'));
        btn.addEventListener('click', () => choose(item, btn));
        grid.appendChild(btn);
      });

      function help() {
        PAUi.say(word.say);
      }
      PAUi.setHelp(help);
      if (firstRound) {
        firstRound = false;
        PAUi.say(level <= 1 ? 'Leé y tocá el dibujo. ' + word.say : 'Leé y tocá el dibujo.');
      } else if (level <= 1) {
        PAUi.say(word.say);
      }

      async function solve() {
        busy = true;
        const result = await PARewards.grant({
          activity: 'leer',
          level: level,
          firstTry: firstTry,
          anchor: wordEl,
          detail: word.say,
        });
        if (!alive || token !== roundToken) return;
        await PAUi.finish(session, result, () => {
          if (alive && token === roundToken) round();
        });
      }

      function choose(item, btn) {
        if (busy) return;
        if (item.id === word.id) {
          btn.classList.add('is-ok');
          solve();
          return;
        }
        firstTry = false;
        misses += 1;
        btn.classList.remove('is-bad');
        void btn.offsetWidth;
        btn.classList.add('is-bad');
        if (misses >= 2) {
          const good = grid.querySelector('[data-id="' + word.id + '"]');
          if (good) good.classList.add('is-hint');
          PAUi.fail('Es esta. ' + word.say);
        } else {
          PAUi.fail(PAUi.oops());
        }
      }
    }

    round();
    return unmount;
  }

  window.PALeer = { mount: mount };
})();
