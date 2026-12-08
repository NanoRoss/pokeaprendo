/* global window, PAWords, PAUi, PARewards */
/** Escuchá la palabra y tocá la letra o la sílaba del principio. */
(function () {
  function poolFor(level) {
    if (level <= 1) return PAWords.forLevels([1, 2]);
    if (level === 2) return PAWords.forLevels([3, 4]);
    return PAWords.forLevels([2, 3, 4, 5]);
  }

  function optionsFor(word, level) {
    if (level >= 3) {
      const answer = word.syllables[0];
      const pool = PAWords.syllables(Math.max(word.level, 2)).filter((syl) => syl !== answer);
      return { answer: answer, options: PAUi.shuffle([answer].concat(PAUi.shuffle(pool).slice(0, 3))) };
    }
    const answer = [...word.word][0];
    const bank = level === 1
      ? ['M', 'P', 'L', 'S', 'T', 'A', 'E', 'O', 'U']
      : ['M', 'P', 'L', 'S', 'T', 'N', 'B', 'D', 'C', 'R', 'F', 'G', 'V', 'J', 'A', 'E', 'I', 'O', 'U'];
    const pool = bank.filter((ch) => ch !== answer);
    return { answer: answer, options: PAUi.shuffle([answer].concat(PAUi.shuffle(pool).slice(0, 3))) };
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    const session = { n: 0 };
    let recent = [];

    host.replaceChildren();
    const play = PAUi.el('div', 'play');
    const row = PAUi.el('div', 'letra-row');
    const choices = PAUi.el('div', 'letter-choices');
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    play.append(row, choices, next);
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
      if (recent.length > 5) recent.shift();
      const built = optionsFor(word, level);
      let misses = 0;
      let firstTry = true;
      let busy = false;
      play.dataset.word = word.word;
      play.dataset.answer = built.answer;
      next.hidden = true;

      row.replaceChildren();
      const picBtn = PAUi.el('button', 'prompt-hit');
      picBtn.type = 'button';
      picBtn.setAttribute('aria-label', 'ESCUCHAR');
      picBtn.appendChild(PAUi.picture(word, 'prompt-pic'));
      row.appendChild(picBtn);

      choices.replaceChildren();
      choices.classList.toggle('is-syl', level >= 3);
      built.options.forEach((option) => {
        const btn = PAUi.el('button', 'choice-letter', option);
        btn.type = 'button';
        btn.dataset.choice = option;
        btn.addEventListener('click', () => choose(option, btn));
        choices.appendChild(btn);
      });

      function spoken() {
        return word.say;
      }
      function help() {
        const ask = level >= 3 ? '¿Con qué sílaba empieza? ' : '¿Con qué letra empieza? ';
        PAUi.say(ask + spoken());
      }
      picBtn.onclick = help;
      PAUi.setHelp(help);
      if (firstRound) {
        firstRound = false;
        help();
      } else {
        PAUi.say(spoken());
      }

      async function solve() {
        busy = true;
        const detail = level >= 3
          ? 'Empieza con ' + built.answer.toLowerCase()
          : 'Es la ' + built.answer.toLowerCase();
        const result = await PARewards.grant({
          activity: 'letra',
          level: level,
          firstTry: firstTry,
          anchor: choices,
          detail: detail,
        });
        if (!alive || token !== roundToken) return;
        await PAUi.finish(session, result, () => {
          if (alive && token === roundToken) round();
        });
      }

      function choose(option, btn) {
        if (busy) return;
        if (option === built.answer) {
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
          const good = choices.querySelector('[data-choice="' + built.answer + '"]');
          if (good) good.classList.add('is-hint');
          PAUi.fail('Mirá la que brilla. ' + spoken());
        } else {
          PAUi.fail('Casi. Escuchá otra vez. ' + spoken());
        }
      }
    }

    round();
    return unmount;
  }

  window.PALetra = { mount: mount };
})();
