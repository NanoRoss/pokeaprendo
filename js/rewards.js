/* global window, PAStore, PAUi, PASfx, PokeSpeech, PADex */
(function () {
  let showing = false;

  function wait(ms) {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  }

  function ball() {
    const node = PAUi.el('div', 'pball');
    node.appendChild(PAUi.el('div', 'pball-top'));
    node.appendChild(PAUi.el('div', 'pball-bot'));
    node.appendChild(PAUi.el('div', 'pball-line'));
    node.appendChild(PAUi.el('div', 'pball-btn'));
    return node;
  }

  async function showReveal(id) {
    if (showing || !id) return;
    const mon = PADex.byId(id);
    if (!mon) {
      PAStore.clearPending();
      return;
    }
    showing = true;
    const rare = PAStore.rarity(id);
    try {
      const closed = PAUi.openModal('is-reveal', (modal, done) => {
        const wrap = PAUi.el('div', 'reveal');
        const stage = PAUi.el('div', 'reveal-stage');
        stage.appendChild(ball());
        const card = PAUi.el('div', 'reveal-card');
        card.style.borderColor = PADex.typeColor(mon);
        const img = document.createElement('img');
        img.alt = '';
        img.src = mon.image;
        img.draggable = false;
        img.addEventListener('click', () => {
          PokeSpeech.playPokemon(mon.id, mon.name);
        });
        card.appendChild(img);
        card.appendChild(PAUi.el('p', 'reveal-kicker', '¡ATRAPASTE A'));
        card.appendChild(PAUi.el('p', 'reveal-name', mon.name));
        if (rare === 'legendario') card.appendChild(PAUi.el('p', 'reveal-tag', '¡LEGENDARIO!'));
        else if (rare === 'raro') card.appendChild(PAUi.el('p', 'reveal-tag', '¡RARO!'));
        const ok = PAUi.el('button', 'big-btn', '¡GENIAL!');
        ok.type = 'button';
        ok.addEventListener('click', () => done('ok'));
        card.appendChild(ok);
        wrap.append(stage, card);
        modal.appendChild(wrap);
        window.setTimeout(() => wrap.classList.add('is-shake'), 30);
        window.setTimeout(() => {
          wrap.classList.add('is-open');
          PAUi.confetti();
        }, 1100);
      });
      PASfx.wobble();
      const why = await closed;
      if (why === 'ok') PAStore.clearPending();
    } finally {
      showing = false;
    }
  }

  async function grant(options) {
    const opts = options || {};
    const result = PAStore.success(opts.activity, opts.level, !!opts.firstTry);
    if (result.caught) PASfx.fanfare();
    else PASfx.success();
    if (result.bonus) PASfx.bonus();
    PAUi.confetti();
    if (opts.anchor) PAUi.flyBalls(opts.anchor, result.gained);
    const parts = [opts.praise || PAUi.praise()];
    if (result.bonus) parts.push('¡Racha! Una pokébola más.');
    if (result.unlockedNew) parts.push('Se abrió un nivel nuevo.');
    if (Array.isArray(opts.detail)) parts.push.apply(parts, opts.detail);
    else if (opts.detail) parts.push(opts.detail);
    if (result.caught) parts.push('¡Atrapaste a!', { pokemonId: result.caught });
    PAUi.say(parts);
    if (result.caught) {
      await wait(650);
      await showReveal(result.caught);
    }
    return result;
  }

  function bootReveal() {
    const id = PAStore.state.pendingReveal;
    if (id) return showReveal(id);
    return Promise.resolve();
  }

  window.PARewards = {
    grant: grant,
    showReveal: showReveal,
    bootReveal: bootReveal,
  };
})();
