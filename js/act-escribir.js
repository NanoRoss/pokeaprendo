/* global window, PAWords, PAUi, PokeSpeech, PARewards */
/** Escribe la palabra, letra por letra, con un teclado en mayúscula. */
(function () {
  const LEARNED = {
    1: ['A', 'E', 'I', 'O', 'U', 'M', 'P'],
    2: ['A', 'E', 'I', 'O', 'U', 'M', 'P', 'L', 'S', 'T'],
    3: ['A', 'E', 'I', 'O', 'U', 'M', 'P', 'L', 'S', 'T'],
    4: ['A', 'E', 'I', 'O', 'U', 'M', 'P', 'L', 'S', 'T', 'N', 'B', 'D', 'F', 'R', 'C', 'G', 'V', 'J', 'H', 'Ñ', 'K', 'Q'],
  };
  const VOWELS = ['A', 'Á', 'E', 'É', 'I', 'Í', 'O', 'Ó', 'U', 'Ú'];

  function levelsFor(level) {
    if (level <= 1) return [1];
    if (level === 2) return [2];
    if (level === 3) return [3];
    return [4, 5];
  }

  function keysFor(word, level) {
    const learned = LEARNED[level] || LEARNED[4];
    const need = [...word];
    const set = new Set();
    if (level >= 4) {
      ['A', 'E', 'I', 'O', 'U'].forEach((vowel) => set.add(vowel));
      need.forEach((ch) => set.add(ch));
      PAUi.shuffle(learned.filter((ch) => !set.has(ch) && VOWELS.indexOf(ch) === -1)).slice(0, 4).forEach((ch) => set.add(ch));
    } else {
      learned.forEach((ch) => set.add(ch));
      need.forEach((ch) => set.add(ch));
    }
    const vowels = VOWELS.filter((vowel) => set.has(vowel));
    const rest = [...set].filter((ch) => VOWELS.indexOf(ch) === -1).sort();
    return vowels.concat(rest);
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    const session = { n: 0 };
    let recent = [];

    host.replaceChildren();
    const play = PAUi.el('div', 'play');
    const top = PAUi.el('div', 'write-top');
    const slots = PAUi.el('div', 'letter-slots');
    const keys = PAUi.el('div', 'keys');
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    play.append(top, slots, keys, next);
    host.appendChild(play);

    function unmount() {
      alive = false;
      roundToken += 1;
      PAUi.setHelp(null);
    }

    function pickWord() {
      const bag = PAWords.forLevels(levelsFor(level)).filter((item) => recent.indexOf(item.id) === -1);
      const list = bag.length ? bag : PAWords.forLevels(levelsFor(level));
      const word = PAUi.pick(list);
      recent.push(word.id);
      if (recent.length > 5) recent.shift();
      return word;
    }

    function round() {
      const token = ++roundToken;
      const word = pickWord();
      const letters = [...word.word];
      let cursor = 0;
      let misses = 0;
      let firstTry = true;
      let busy = false;
      play.dataset.word = word.word;
      next.hidden = true;

      top.replaceChildren();
      const picBtn = PAUi.el('button', 'prompt-hit');
      picBtn.type = 'button';
      picBtn.setAttribute('aria-label', 'ESCUCHAR');
      picBtn.appendChild(PAUi.picture(word, 'prompt-pic is-small'));
      top.appendChild(picBtn);

      function paint() {
        slots.replaceChildren();
        letters.forEach((ch, index) => {
          const slot = PAUi.el('div', 'letter-slot');
          if (index < cursor) {
            slot.textContent = ch;
            slot.classList.add('is-done');
          } else if (index === cursor) slot.classList.add('is-next');
          slots.appendChild(slot);
        });
        keys.querySelectorAll('.key').forEach((key) => key.classList.remove('is-hint'));
      }

      keys.replaceChildren();
      keysFor(word.word, level).forEach((ch) => {
        const key = PAUi.el('button', 'key', ch);
        key.type = 'button';
        key.dataset.key = ch;
        key.addEventListener('click', () => typeLetter(ch, key));
        keys.appendChild(key);
      });
      const erase = PAUi.el('button', 'key is-wide', 'BORRAR');
      erase.type = 'button';
      erase.addEventListener('click', () => {
        if (busy || cursor === 0) return;
        cursor -= 1;
        paint();
      });
      keys.appendChild(erase);
      paint();

      function help() {
        PAUi.say(word.say);
      }
      picBtn.onclick = help;
      PAUi.setHelp(help);
      const intro = firstRound ? 'Escuchá y escribí. ' + word.say : word.say;
      firstRound = false;
      PAUi.say(intro);

      function hint() {
        const nextLetter = letters[cursor];
        const key = keys.querySelector('[data-key="' + nextLetter + '"]');
        if (key) key.classList.add('is-hint');
        window.setTimeout(() => {
          if (alive && token === roundToken) PokeSpeech.playLetter(nextLetter);
        }, 700);
      }

      async function solve() {
        busy = true;
        const result = await PARewards.grant({
          activity: 'escribir',
          level: level,
          firstTry: firstTry,
          anchor: slots,
          detail: word.say,
        });
        if (!alive || token !== roundToken) return;
        await PAUi.finish(session, result, () => {
          if (alive && token === roundToken) round();
        });
      }

      function typeLetter(ch) {
        if (busy || cursor >= letters.length) return;
        if (ch === letters[cursor]) {
          cursor += 1;
          PokeSpeech.playLetter(ch);
          paint();
          if (cursor === letters.length) solve();
          return;
        }
        firstTry = false;
        misses += 1;
        slots.classList.remove('is-shake');
        void slots.offsetWidth;
        slots.classList.add('is-shake');
        PokeSpeech.playLetter(ch);
        PAStore_break();
        if (misses >= 2) hint();
      }

      function PAStore_break() {
        window.PAStore.breakStreak();
        window.PASfx.gentle();
      }
    }

    round();
    return unmount;
  }

  window.PAEscribir = { mount: mount };
})();
