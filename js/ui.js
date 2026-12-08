/* global window, PokeSpeech, PASfx, PAStore, PADex */
(function () {
  const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Bárbaro!', '¡Eso!', '¡Qué bien!', '¡Sos un crack!'];
  const OOPS = ['Casi. Probá otra vez.', 'Uy, no era. Dale de nuevo.', 'Tranqui, intentá otra vez.', 'No pasa nada. Otra vez.'];
  const NUM = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'];
  const COLORS = ['#ffcb05', '#8ecdff', '#ff9eb5', '#9ae6b4', '#e0b0ff', '#ffd0a1'];

  let helpFn = null;
  let modalResolve = null;

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function say(input) {
    const parts = Array.isArray(input) ? input : [input];
    const live = document.getElementById('live');
    const text = parts.map((part) => (typeof part === 'string' ? part : '')).filter(Boolean).join(' ');
    if (live) live.textContent = text;
    if (parts.some((part) => part)) PokeSpeech.speakParts(parts);
  }

  function fail(speech) {
    PAStore.breakStreak();
    PASfx.gentle();
    say(speech || pick(OOPS));
  }

  function praise() {
    return pick(PRAISE);
  }

  function oops() {
    return pick(OOPS);
  }

  function setHelp(fn) {
    helpFn = fn;
  }

  function help() {
    if (helpFn) helpFn();
  }

  function picture(word, className) {
    const box = el('div', className || 'prompt-pic');
    if (word.pokemon) {
      const mon = PADex.byId(word.pokemon);
      const img = document.createElement('img');
      img.alt = '';
      img.src = mon ? mon.image : '';
      img.draggable = false;
      box.appendChild(img);
    } else {
      box.textContent = word.emoji || '⭐';
    }
    return box;
  }

  function miniBall() {
    return el('span', 'mini-ball');
  }

  function flyBalls(anchor, count) {
    const target = document.getElementById('counter');
    if (!anchor || !target || !count) return;
    const from = anchor.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    for (let i = 0; i < count; i += 1) {
      const ball = el('span', 'fly-ball');
      ball.style.left = (from.left + from.width / 2 - 18) + 'px';
      ball.style.top = (from.top + from.height / 2 - 18) + 'px';
      document.body.appendChild(ball);
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const anim = ball.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: 'translate(' + (dx * 0.5) + 'px, ' + (dy * 0.35 - 40) + 'px) scale(1.25)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.45)', opacity: 0.2 },
      ], { duration: 700, delay: i * 140, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      anim.onfinish = () => ball.remove();
    }
  }

  function confetti() {
    const layer = el('div', 'confetti');
    const colors = ['#ffcb05', '#dc0a2d', '#3d7dca', '#fff', '#69db7c', '#ff9eb5'];
    for (let i = 0; i < 42; i += 1) {
      const bit = el('i');
      bit.style.left = Math.random() * 100 + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = Math.random() * 0.25 + 's';
      bit.style.animationDuration = (0.7 + Math.random() * 0.35) + 's';
      bit.style.transform = 'rotate(' + Math.floor(Math.random() * 80) + 'deg)';
      if (i % 5 === 0) bit.className = 'is-ball';
      layer.appendChild(bit);
    }
    document.querySelectorAll('.confetti').forEach((node) => node.remove());
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 1200);
  }

  function modalNode() {
    return document.getElementById('modal');
  }

  function closeModal(value) {
    const resolve = modalResolve;
    modalResolve = null;
    const modal = modalNode();
    if (modal) {
      modal.hidden = true;
      modal.className = '';
      modal.replaceChildren();
    }
    if (resolve) resolve(value);
  }

  function openModal(className, build) {
    if (modalResolve) closeModal('replace');
    const modal = modalNode();
    return new Promise((resolve) => {
      modalResolve = resolve;
      modal.className = className || '';
      modal.hidden = false;
      modal.replaceChildren();
      build(modal, (value) => closeModal(value));
    });
  }

  function hold(ms) {
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => resolve('time'), ms);
      const btn = document.querySelector('.next-round');
      if (!btn) return;
      btn.hidden = false;
      btn.onclick = () => {
        window.clearTimeout(timer);
        resolve('tap');
      };
    });
  }

  async function finish(session, result, again) {
    if (result && result.caught) {
      session.n = 0;
      if (again) again();
      return;
    }
    session.n += 1;
    if (session.n >= 5) {
      await new Promise((resolve) => window.setTimeout(resolve, 800));
      const choice = await breakTime();
      session.n = 0;
      if (choice !== 'go') {
        if (location.hash !== '#/') location.hash = '#/';
        return;
      }
    } else {
      await hold(1200);
    }
    if (again) again();
  }

  function breakTime() {
    say('¡Buen trabajo! ¿Seguimos?');
    return openModal('is-sheet', (modal, done) => {
      const card = el('div', 'sheet');
      card.appendChild(el('p', 'sheet-kicker', '¡BUEN TRABAJO!'));
      card.appendChild(el('p', 'sheet-title', '¿SEGUIMOS?'));
      const row = el('div', 'sheet-actions');
      const go = el('button', 'big-btn', 'SEGUIR');
      go.type = 'button';
      go.addEventListener('click', () => done('go'));
      const home = el('button', 'big-btn is-blue', 'INICIO');
      home.type = 'button';
      home.addEventListener('click', () => done('home'));
      row.append(go, home);
      card.appendChild(row);
      modal.appendChild(card);
    });
  }

  function backIcon() {
    const wrap = el('span', 'icon-slot');
    wrap.innerHTML = '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M28 6 10 24l18 18v-10h16V16H28V6z"/></svg>';
    return wrap;
  }

  function speakerIcon() {
    const wrap = el('span', 'icon-slot');
    wrap.innerHTML = '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M7 18h8l11-9v30L15 30H7z"/><path fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" d="M32 16.5c4 3 4 12 0 15M37.5 11c6.5 5 6.5 21 0 26"/></svg>';
    return wrap;
  }

  function countWord(n) {
    if (n >= 0 && n <= 10) return NUM[n];
    return String(n);
  }

  window.PAUi = {
    COLORS: COLORS,
    NUM: NUM,
    pick: pick,
    shuffle: shuffle,
    el: el,
    say: say,
    fail: fail,
    praise: praise,
    oops: oops,
    setHelp: setHelp,
    help: help,
    picture: picture,
    miniBall: miniBall,
    flyBalls: flyBalls,
    confetti: confetti,
    closeModal: closeModal,
    openModal: openModal,
    hold: hold,
    finish: finish,
    breakTime: breakTime,
    backIcon: backIcon,
    speakerIcon: speakerIcon,
    countWord: countWord,
  };
})();
