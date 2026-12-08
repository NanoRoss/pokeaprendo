/* global window, PAStore, PADex, PAUi, PASfx, PokeSpeech, PARewards, PAPalabras, PASumas, PAEscribir, PALetra, PALeer, PADecir */
(function () {
  const ACTS = [
    { id: 'palabras', title: 'ARMAR PALABRAS', speak: 'Armar palabras', hue: 'hue-gold', emoji: '🧩', mod: function () { return window.PAPalabras; } },
    { id: 'sumas', title: 'SUMAS', speak: 'Sumas', hue: 'hue-red', emoji: '➕', mod: function () { return window.PASumas; } },
    { id: 'escribir', title: 'ESCRIBIR', speak: 'Escribir', hue: 'hue-blue', emoji: '✏️', mod: function () { return window.PAEscribir; } },
    { id: 'letra', title: '¿QUÉ LETRA?', speak: '¿Con qué letra empieza?', hue: 'hue-green', emoji: '🔤', mod: function () { return window.PALetra; } },
    { id: 'leer', title: 'LEER', speak: 'Leer y elegir', hue: 'hue-purple', emoji: '👀', mod: function () { return window.PALeer; } },
    { id: 'decir', title: 'DECIR', speak: 'Decir la palabra', hue: 'hue-pink', emoji: '🎤', mod: function () { return window.PADecir; }, optional: true },
  ];

  const INSTR = {
    palabras: 'ARRASTRÁ LAS SÍLABAS',
    sumas: 'CONTÁ Y TOCÁ EL NÚMERO',
    escribir: 'ESCUCHÁ Y ESCRIBÍ',
    letra: '¿CON QUÉ LETRA EMPIEZA?',
    leer: 'LEÉ Y TOCÁ EL DIBUJO',
    decir: 'DECÍ LA PALABRA',
  };

  const view = document.getElementById('view');
  let currentUnmount = null;
  let onProgress = null;
  let lensTimer = null;

  function teardown() {
    document.querySelectorAll('.confetti').forEach((node) => node.remove());
    if (currentUnmount) currentUnmount();
    currentUnmount = null;
    onProgress = null;
    PAUi.setHelp(null);
  }

  function paintCounter() {
    const n = PAStore.displayBalls();
    const num = document.getElementById('ball-num');
    const fill = document.getElementById('ball-fill');
    const streak = document.getElementById('streak');
    const btn = document.getElementById('counter');
    if (!num) return;
    num.textContent = n + '/10';
    fill.style.width = Math.max(0, Math.min(100, n * 10)) + '%';
    const value = PAStore.state.streak || 0;
    streak.hidden = value < 2;
    streak.textContent = String(value);
    btn.setAttribute('aria-label', n + ' DE 10 POKÉBOLAS');
  }

  function speakBalls() {
    const n = PAStore.displayBalls();
    if (PAStore.state.pendingReveal || n >= 10) {
      PAUi.say('Diez pokébolas. ¡Un Pokémon!');
      return;
    }
    const have = n === 1 ? 'Una' : PAUi.countWord(n);
    const left = 10 - n;
    const falta = left === 1 ? 'Te falta una' : 'Te faltan ' + PAUi.countWord(left);
    const capital = have.charAt(0).toUpperCase() + have.slice(1);
    PAUi.say(capital + ' de diez pokébolas. ' + falta + ' para un Pokémon.');
  }

  function goHome() {
    const hash = location.hash || '';
    if (hash === '' || hash === '#' || hash === '#/') {
      PAUi.say('Poke Aprendo');
      renderHome();
      return;
    }
    location.hash = '#/';
  }

  function visibleActs() {
    return ACTS.filter((act) => {
      if (!act.optional) return true;
      const mod = act.mod();
      return mod && mod.supported && mod.supported();
    });
  }

  function renderHome() {
    teardown();
    document.body.dataset.screen = 'home';
    view.replaceChildren();
    const home = PAUi.el('div', 'home');
    const grid = PAUi.el('div', 'home-grid');
    visibleActs().forEach((act) => {
      const card = PAUi.el('div', 'game-card ' + act.hue);
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.dataset.act = act.id;
      card.setAttribute('aria-label', act.title);
      const icon = PAUi.el('span', 'card-emoji', act.emoji);
      const title = PAUi.el('span', 'card-title', act.title);
      const level = PAStore.activity(act.id).unlocked;
      const meta = PAUi.el('span', 'card-meta', 'NIVEL ' + level);
      const speak = PAUi.el('button', 'card-speak');
      speak.type = 'button';
      speak.setAttribute('aria-label', 'ESCUCHAR ' + act.title);
      speak.appendChild(PAUi.speakerIcon());
      speak.addEventListener('click', (event) => {
        event.stopPropagation();
        PAUi.say(act.speak);
      });
      card.append(icon, title, meta, speak);
      card.addEventListener('click', () => {
        location.hash = '#/jugar/' + act.id;
      });
      grid.appendChild(card);
    });

    const dex = PAUi.el('button', 'game-card card-dex');
    dex.type = 'button';
    const owned = uniqueOwned();
    dex.appendChild(PAUi.el('span', 'card-title', 'MIS POKÉMON'));
    dex.appendChild(PAUi.el('span', 'card-meta', owned.length + ' / ' + PADex.total));
    const preview = PAUi.el('span', 'card-preview');
    owned.slice(-3).reverse().forEach((id) => {
      const mon = PADex.byId(id);
      if (!mon) return;
      const img = document.createElement('img');
      img.src = mon.image;
      img.alt = '';
      preview.appendChild(img);
    });
    if (!owned.length) preview.appendChild(PAUi.el('span', 'mini-ball'));
    dex.appendChild(preview);
    dex.addEventListener('click', () => {
      location.hash = '#/pokemon';
    });
    grid.appendChild(dex);
    home.appendChild(grid);
    view.appendChild(home);
  }

  function uniqueOwned() {
    return [...new Set(PAStore.state.owned.map(Number))].filter((id) => PADex.byId(id));
  }

  function renderCollection() {
    teardown();
    document.body.dataset.screen = 'dex';
    view.replaceChildren();
    const page = PAUi.el('div', 'collection');
    const owned = uniqueOwned().sort((a, b) => a - b);
    const head = PAUi.el('div', 'dex-head');
    head.appendChild(PAUi.el('h1', 'dex-title', 'MIS POKÉMON'));
    head.appendChild(PAUi.el('p', 'dex-count', owned.length + ' / ' + PADex.total));
    const bar = PAUi.el('div', 'dex-bar');
    const fill = PAUi.el('span', 'dex-bar-fill');
    fill.style.width = Math.min(100, (owned.length / PADex.total) * 100) + '%';
    bar.appendChild(fill);
    head.appendChild(bar);
    page.appendChild(head);

    if (!owned.length) {
      const empty = PAUi.el('div', 'empty');
      empty.appendChild(PAUi.el('span', 'mini-ball big-ball'));
      empty.appendChild(PAUi.el('p', 'empty-text', 'TODAVÍA NO TENÉS POKÉMON. JUGÁ Y JUNTÁ POKÉBOLAS.'));
      page.appendChild(empty);
      PAUi.say('Todavía no tenés Pokémon. Jugá y juntá pokébolas.');
    } else {
      const grid = PAUi.el('div', 'dex-grid');
      owned.forEach((id) => {
        const mon = PADex.byId(id);
        const card = PAUi.el('button', 'dex-card' + (id === PAStore.state.lastId ? ' is-new' : ''));
        card.type = 'button';
        card.setAttribute('aria-label', mon.name);
        const img = document.createElement('img');
        img.alt = '';
        img.src = mon.image;
        img.loading = 'lazy';
        img.decoding = 'async';
        const name = PAUi.el('span', 'nm', mon.name);
        card.append(img, name);
        card.addEventListener('click', () => {
          card.classList.add('is-flash');
          window.setTimeout(() => card.classList.remove('is-flash'), 280);
          PokeSpeech.playPokemon(mon.id, mon.name);
        });
        grid.appendChild(card);
      });
      page.appendChild(grid);
      const total = owned.length;
      if (total === 1) PAUi.say('Tenés un Pokémon.');
      else if (total <= 20) PAUi.say(['Tenés', PAUi.countWord(total), 'Pokémon']);
      else PAUi.say('Mirá tus Pokémon.');
    }
    view.appendChild(page);
  }

  function instrText(id, level) {
    if (id === 'letra' && level >= 3) return '¿CON QUÉ SÍLABA EMPIEZA?';
    return INSTR[id] || '';
  }

  function renderActivity(id) {
    const act = ACTS.find((item) => item.id === id);
    const mod = act && act.mod();
    if (!act || !mod || (act.optional && mod.supported && !mod.supported())) {
      location.hash = '#/';
      return;
    }
    teardown();
    document.body.dataset.screen = 'play';
    view.replaceChildren();
    const shell = PAUi.el('div', 'activity');
    const top = PAUi.el('div', 'play-top');
    const back = PAUi.el('button', 'back');
    back.type = 'button';
    back.setAttribute('aria-label', 'INICIO');
    back.appendChild(PAUi.backIcon());
    back.addEventListener('click', () => {
      location.hash = '#/';
    });
    const instr = PAUi.el('p', 'instr', instrText(id, PAStore.activity(id).unlocked));
    const help = PAUi.el('button', 'mini-speak');
    help.type = 'button';
    help.setAttribute('aria-label', 'ESCUCHAR');
    help.appendChild(PAUi.speakerIcon());
    help.addEventListener('click', () => PAUi.help());
    top.append(back, instr, help);

    const levels = PAUi.el('div', 'levels');
    const dots = PAUi.el('div', 'dots');
    const host = PAUi.el('div', 'play-host');
    shell.append(top, levels, dots, host);
    view.appendChild(shell);

    let level = PAStore.activity(id).unlocked;

    function paintPills() {
      const item = PAStore.activity(id);
      const max = PAStore.LEVELS[id] || 1;
      instr.textContent = instrText(id, level);
      levels.replaceChildren();
      for (let n = 1; n <= max; n += 1) {
        const pill = PAUi.el('button', 'level-pill', String(n));
        pill.type = 'button';
        pill.setAttribute('aria-label', 'NIVEL ' + n);
        if (n === level) pill.classList.add('is-on');
        if (n > item.unlocked) {
          pill.classList.add('is-locked');
          pill.textContent = '🔒';
          pill.setAttribute('aria-label', 'NIVEL ' + n + ' CERRADO');
        }
        pill.addEventListener('click', () => {
          if (n > PAStore.activity(id).unlocked) {
            PAUi.say('Todavía no. Seguí jugando.');
            return;
          }
          if (n === level) return;
          open(n);
        });
        levels.appendChild(pill);
      }
      dots.replaceChildren();
      const frontier = item.unlocked;
      const shown = Math.min(PAStore.NEED, PAStore.winsAt(id, Math.min(level, frontier)) || 0);
      const done = level < frontier;
      for (let i = 0; i < PAStore.NEED; i += 1) {
        const dot = PAUi.el('i', 'dot' + ((done || i < shown) ? ' is-on' : ''));
        dots.appendChild(dot);
      }
    }

    function open(nextLevel) {
      if (currentUnmount) currentUnmount();
      currentUnmount = null;
      level = nextLevel;
      host.replaceChildren();
      paintPills();
      currentUnmount = mod.mount(host, level);
    }

    onProgress = paintPills;
    open(level);
  }

  function route() {
    const hash = location.hash || '#/';
    if (hash === '#/pokemon') renderCollection();
    else if (hash.indexOf('#/jugar/') === 0) renderActivity(hash.slice('#/jugar/'.length));
    else renderHome();
  }

  function onHash() {
    teardown();
    PAUi.closeModal('nav');
    route();
    window.setTimeout(() => {
      if (PAStore.state.pendingReveal) PARewards.bootReveal();
    }, 40);
  }

  function openReset() {
    PAUi.say('Solo para grandes.');
    PAUi.openModal('is-sheet', (modal, done) => {
      const card = PAUi.el('div', 'sheet');
      card.appendChild(PAUi.el('p', 'sheet-kicker', 'SOLO PARA GRANDES'));
      card.appendChild(PAUi.el('p', 'sheet-text', 'ESTO BORRA LAS POKÉBOLAS Y LOS POKÉMON DE ESTE IPAD.'));
      const back = PAUi.el('button', 'big-btn', 'VOLVER');
      back.type = 'button';
      back.addEventListener('click', () => done('back'));
      const danger = PAUi.el('button', 'big-btn is-danger', 'MANTENÉ PARA BORRAR');
      danger.type = 'button';
      let timer = null;
      function start(event) {
        if (event.button && event.button !== 0) return;
        danger.classList.add('is-holding');
        timer = window.setTimeout(() => {
          timer = null;
          PAStore.reset();
          done('reset');
          if (location.hash && location.hash !== '#/') location.hash = '#/';
          else renderHome();
        }, 1600);
      }
      function cancel() {
        if (!timer) return;
        window.clearTimeout(timer);
        timer = null;
        danger.classList.remove('is-holding');
        danger.textContent = 'MANTENÉ MÁS TIEMPO';
      }
      danger.addEventListener('pointerdown', start);
      danger.addEventListener('pointerup', cancel);
      danger.addEventListener('pointerleave', cancel);
      danger.addEventListener('pointercancel', cancel);
      card.append(back, danger);
      modal.appendChild(card);
    });
  }

  function bindLens() {
    const lens = document.getElementById('lens');
    lens.addEventListener('pointerdown', (event) => {
      if (event.button && event.button !== 0) return;
      if (lensTimer) window.clearTimeout(lensTimer);
      lensTimer = window.setTimeout(() => {
        lensTimer = null;
        openReset();
      }, 2000);
    });
    lens.addEventListener('pointerup', () => {
      if (!lensTimer) return;
      window.clearTimeout(lensTimer);
      lensTimer = null;
      goHome();
    });
    lens.addEventListener('pointerleave', () => {
      if (!lensTimer) return;
      window.clearTimeout(lensTimer);
      lensTimer = null;
    });
    lens.addEventListener('pointercancel', () => {
      if (!lensTimer) return;
      window.clearTimeout(lensTimer);
      lensTimer = null;
    });
    document.getElementById('logo').addEventListener('click', goHome);
  }

  function armGate() {
    const gate = document.getElementById('gate');
    if (!gate) return;
    let started = false;
    gate.addEventListener('pointerup', (event) => {
      if (started || (event.button && event.button !== 0)) return;
      started = true;
      PASfx.unlock();
      PokeSpeech.unlock();
      gate.hidden = true;
      const pending = PAStore.state.pendingReveal;
      const waiting = PokeSpeech.takeQueued();
      if (pending) {
        PokeSpeech.speakParts(['¡Atrapaste a!', { pokemonId: pending }]);
        PARewards.showReveal(pending);
      } else if (waiting) {
        PokeSpeech.speakParts(waiting);
      } else {
        PokeSpeech.speakParts(['Hola. Elegí un juego.']);
      }
    });
  }

  function boot() {
    if (!window.PADex || !window.PAStore || !window.PAWords) {
      view.textContent = 'NO SE PUDO ABRIR';
      return;
    }
    PAStore.load();
    PokeSpeech.init();
    PASfx.init();
    armGate();
    bindLens();
    document.getElementById('counter').addEventListener('click', speakBalls);
    document.getElementById('replay').addEventListener('click', () => PokeSpeech.repeat());
    document.addEventListener('pointerdown', () => {
      PASfx.unlock();
      PokeSpeech.unlock();
    }, { capture: true });
    PAStore.on(() => {
      paintCounter();
      if (onProgress) onProgress();
    });
    paintCounter();
    window.addEventListener('hashchange', onHash);
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
