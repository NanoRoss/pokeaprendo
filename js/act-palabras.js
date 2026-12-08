/* global window, PAWords, PAUi, PASfx, PAStore, PARewards */
/** Rompecabezas de sílabas. Se arrastra con el dedo (pointer events). */
(function () {
  function extrasFor(level) {
    if (level <= 1) return 0;
    if (level <= 3) return 1;
    return 2;
  }

  function mount(host, level) {
    let alive = true;
    let roundToken = 0;
    let firstRound = true;
    const session = { n: 0 };

    host.replaceChildren();
      const play = PAUi.el('div', 'play');
      play.dataset.game = 'palabras';
    const stage = PAUi.el('div', 'stage');
    const prompt = PAUi.el('div', 'prompt');
    const picBtn = PAUi.el('button', 'prompt-hit');
    picBtn.type = 'button';
    picBtn.setAttribute('aria-label', 'ESCUCHAR');
    const scroll = PAUi.el('div', 'puzzle-scroll');
    const row = PAUi.el('div', 'puzzle-row');
    const banner = PAUi.el('p', 'solved-banner');
    banner.hidden = true;
    const tray = PAUi.el('div', 'tray');
    const next = PAUi.el('button', 'big-btn next-round', 'SIGUIENTE');
    next.type = 'button';
    next.hidden = true;
    scroll.appendChild(row);
    stage.append(prompt, scroll, banner);
    play.append(stage, tray, next);
    host.appendChild(play);

    function unmount() {
      alive = false;
      roundToken += 1;
      PAUi.setHelp(null);
    }

    function round() {
      const token = ++roundToken;
      const bag = PAWords.forLevels([level]);
      const word = PAUi.pick(bag);
      let misses = 0;
      let firstTry = true;
      let busy = false;
      const slots = [];

      play.dataset.word = word.word;
      banner.hidden = true;
      banner.textContent = '';
      next.hidden = true;
      row.className = 'puzzle-row n-' + word.syllables.length;
      row.replaceChildren();
      tray.replaceChildren();
      prompt.replaceChildren();
      picBtn.replaceChildren();
      picBtn.appendChild(PAUi.picture(word, 'prompt-pic'));
      prompt.appendChild(picBtn);

      word.syllables.forEach((syl, index) => {
        const slot = PAUi.el('div', 'slot');
        slot.dataset.i = String(index);
        slot.dataset.expect = syl;
        slot.style.zIndex = String(10 - index);
        row.appendChild(slot);
        slots.push(slot);
      });

      const used = new Set(word.syllables);
      const pool = PAWords.syllables(level).filter((syl) => !used.has(syl));
      const pieces = word.syllables.slice();
      PAUi.shuffle(pool).slice(0, extrasFor(level)).forEach((syl) => pieces.push(syl));

      PAUi.shuffle(pieces).forEach((syl, index) => {
        const piece = PAUi.el('div', 'piece');
        piece.tabIndex = 0;
        piece.setAttribute('role', 'button');
        piece.setAttribute('aria-label', 'SÍLABA ' + syl);
        piece.dataset.syl = syl;
        piece.style.setProperty('--c', PAUi.COLORS[index % PAUi.COLORS.length]);
        piece.appendChild(PAUi.el('span', 'hole'));
        piece.appendChild(PAUi.el('span', 'syl', syl));
        piece.appendChild(PAUi.el('span', 'knob'));
        if (!PAStore.state.hinted && index === 0) piece.classList.add('is-hint-move');
        piece.addEventListener('pointerdown', onDown, { passive: false });
        tray.appendChild(piece);
      });

      const intro = firstRound ? ['Arrastrá las sílabas.', word.say] : word.say;
      firstRound = false;
      PAUi.say(intro);
      function help() {
        if (misses >= 2) PAUi.say(['Escuchá.'].concat(word.syllables.map((part) => part.toLowerCase())));
        else PAUi.say(word.say);
      }
      PAUi.setHelp(help);
      picBtn.onclick = help;

      function slotAt(x, y) {
        const stack = document.elementsFromPoint
          ? document.elementsFromPoint(x, y)
          : [document.elementFromPoint(x, y)];
        for (let i = 0; i < stack.length; i += 1) {
          const node = stack[i];
          if (!node || !node.closest) continue;
          const slot = node.closest('.slot');
          if (slot && row.contains(slot)) return slot;
        }
        return null;
      }

      function highlight(slot) {
        slots.forEach((item) => item.classList.toggle('is-over', item === slot));
      }

      function clearDrag(piece) {
        piece.classList.remove('is-dragging');
        piece.style.position = '';
        piece.style.left = '';
        piece.style.top = '';
        piece.style.width = '';
        piece.style.height = '';
        piece.style.zIndex = '';
        piece.style.margin = '';
        piece.style.pointerEvents = '';
        if (piece._ph) {
          piece._ph.remove();
          piece._ph = null;
        }
      }

      function toTray(piece) {
        clearDrag(piece);
        piece.classList.remove('fit-start', 'fit-end');
        tray.appendChild(piece);
      }

      function place(piece, slot) {
        const existing = slot.querySelector('.piece');
        if (existing && existing !== piece) toTray(existing);
        clearDrag(piece);
        slot.appendChild(piece);
        slot.classList.add('is-filled');
        const index = Number(slot.dataset.i);
        piece.classList.toggle('fit-start', index === 0);
        piece.classList.toggle('fit-end', index === slots.length - 1);
        PASfx.snap();
        check();
      }

      function check() {
        const placed = slots.map((slot) => slot.querySelector('.piece'));
        if (placed.some((piece) => !piece)) return;
        const got = placed.map((piece) => piece.dataset.syl).join('|');
        if (got === word.syllables.join('|')) {
          solve(placed);
          return;
        }
        misses += 1;
        firstTry = false;
        busy = true;
        row.classList.remove('is-shake');
        void row.offsetWidth;
        row.classList.add('is-shake');
        const speech = misses >= 2
          ? ['Escuchá.'].concat(word.syllables.map((part) => part.toLowerCase()))
          : PAUi.oops();
        PAUi.fail(speech);
        window.setTimeout(() => {
          if (!alive || token !== roundToken) return;
          row.classList.remove('is-shake');
          placed.forEach((piece) => {
            if (piece) toTray(piece);
          });
          slots.forEach((slot) => slot.classList.remove('is-filled'));
          busy = false;
        }, 720);
      }

      async function solve() {
        if (!alive || token !== roundToken) return;
        busy = true;
        row.classList.add('is-joined', 'is-solved');
        banner.hidden = false;
        banner.textContent = word.word;
        const result = await PARewards.grant({
          activity: 'palabras',
          level: level,
          firstTry: firstTry,
          anchor: banner,
          detail: word.say,
        });
        if (!alive || token !== roundToken) return;
        await PAUi.finish(session, result, () => {
          if (alive && token === roundToken) round();
        });
      }

      function onDown(event) {
        if (busy || (event.button != null && event.button !== 0)) return;
        event.preventDefault();
        const piece = event.currentTarget;
        const pointerId = event.pointerId;
        const origin = piece.getBoundingClientRect();
        const grabX = event.clientX - origin.left;
        const grabY = event.clientY - origin.top;
        let dragging = false;
        try {
          piece.setPointerCapture(pointerId);
        } catch (error) {
          /* el dedo igual mueve la ficha */
        }

        function move(ev) {
          if (ev.pointerId !== pointerId || busy) return;
          const dx = ev.clientX - event.clientX;
          const dy = ev.clientY - event.clientY;
          if (!dragging) {
            if (Math.hypot(dx, dy) < 12) return;
            dragging = true;
            piece.classList.remove('is-hint-move');
            PAStore.markHinted();
            if (piece.parentElement && piece.parentElement.classList.contains('tray')) {
              const ph = document.createElement('div');
              ph.className = 'piece-ph';
              ph.style.width = origin.width + 'px';
              ph.style.height = origin.height + 'px';
              piece.parentElement.insertBefore(ph, piece);
              piece._ph = ph;
            }
            const from = piece.closest('.slot');
            if (from) from.classList.remove('is-filled');
            piece.classList.add('is-dragging');
            piece.classList.remove('fit-start', 'fit-end');
            piece.style.width = origin.width + 'px';
            piece.style.height = origin.height + 'px';
            piece.style.position = 'fixed';
            piece.style.margin = '0';
            piece.style.zIndex = '80';
            piece.style.pointerEvents = 'none';
            document.body.appendChild(piece);
          }
          piece.style.left = (ev.clientX - grabX) + 'px';
          piece.style.top = (ev.clientY - grabY) + 'px';
          highlight(slotAt(ev.clientX, ev.clientY));
        }

        function up(ev) {
          if (ev.pointerId !== pointerId) return;
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          highlight(null);
          if (!dragging) {
            PAUi.say(piece.dataset.syl.toLowerCase());
            return;
          }
          const slot = slotAt(ev.clientX, ev.clientY);
          if (slot && !busy) place(piece, slot);
          else toTray(piece);
        }

        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      }
    }

    round();
    return unmount;
  }

  window.PAPalabras = { mount: mount };
})();
