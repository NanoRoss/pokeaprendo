/* global window, PADex */
/** Progreso en este iPad. Las equivocaciones no sacan pokébolas. */
(function () {
  const KEY = 'pokeaprendo-v1';
  const NEED = 5;
  const LEVELS = {
    palabras: 5,
    sumas: 3,
    escribir: 4,
    letra: 3,
    leer: 3,
    decir: 2,
  };

  const LEGENDARY = new Set([
    144, 145, 146, 150, 151,
    243, 244, 245, 249, 250, 251,
    377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
    494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721,
    785, 786, 787, 788, 789, 790, 791, 792, 800, 801, 802, 807, 808, 809,
    888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898,
    1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024, 1025,
  ]);
  const ULTRA = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);
  const RARE = new Set([...LEGENDARY, ...ULTRA]);
  const POPULAR = [
    25, 1, 4, 7, 133, 39, 52, 54, 143, 6, 3, 9, 26, 94, 131, 130, 149,
    35, 37, 58, 59, 63, 65, 66, 68, 74, 76, 113, 115, 129, 132, 134, 135, 136,
    147, 148, 16, 19, 43, 60, 77, 81, 92, 95, 104, 111, 123, 127, 137, 172, 175,
    196, 197, 470, 471, 700, 448, 445, 373, 376, 282, 230,
  ];

  let state = blank();
  const listeners = [];

  function blankActivity() {
    return { unlocked: 1, wins: [] };
  }

  function blank() {
    const activities = {};
    Object.keys(LEVELS).forEach((id) => {
      activities[id] = blankActivity();
    });
    return {
      v: 1,
      balls: 0,
      owned: [],
      lastId: 0,
      pendingReveal: 0,
      streak: 0,
      hinted: false,
      trimTo3Done: true,
      activities: activities,
    };
  }

  function emit() {
    listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (error) {
        /* un oyente no corta el juego */
      }
    });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
      /* modo privado: se juega igual, sin guardar */
    }
    emit();
  }

  function load() {
    state = blank();
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return state;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1) return state;
      state.balls = clamp(data.balls, 0, 10);
      state.owned = Array.isArray(data.owned) ? data.owned.map(Number).filter((id) => id > 0) : [];
      state.lastId = Number(data.lastId) || 0;
      state.pendingReveal = Number(data.pendingReveal) || 0;
      state.streak = clamp(data.streak, 0, 99);
      state.hinted = !!data.hinted;
      state.trimTo3Done = !!data.trimTo3Done;
      Object.keys(LEVELS).forEach((id) => {
        const item = data.activities && data.activities[id];
        if (!item) return;
        state.activities[id].unlocked = clamp(item.unlocked || 1, 1, LEVELS[id]);
        state.activities[id].wins = Array.isArray(item.wins) ? item.wins.map((n) => clamp(n, 0, 999)) : [];
      });
      // Una sola vez: colecciones viejas se quedan con los 3 primeros, en el orden en que se atraparon.
      if (!data.trimTo3Done) {
        state.owned = [...new Set(state.owned)];
        const trimmed = state.owned.length > 3;
        if (trimmed) state.owned = state.owned.slice(0, 3);
        state.lastId = state.owned.length ? state.owned[state.owned.length - 1] : 0;
        if (trimmed) state.pendingReveal = 0;
        state.trimTo3Done = true;
        save();
      }
    } catch (error) {
      state = blank();
    }
    return state;
  }

  function clamp(value, min, max) {
    const n = Number(value);
    if (!n && n !== 0) return min;
    return Math.max(min, Math.min(max, n));
  }

  function choice(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function range(from, to) {
    const out = [];
    for (let id = from; id <= to; id += 1) out.push(id);
    return out;
  }

  function available(ids, owned) {
    const dex = window.PADex;
    return ids.filter((id) => !owned.has(id) && dex && dex.byId(id));
  }

  function pickPokemon(ownedList) {
    const owned = new Set(ownedList);
    const count = owned.size;
    if (!owned.has(25) && count === 0) return 25;
    if (count < 6) {
      const popular = available(POPULAR, owned);
      if (popular.length && Math.random() < 0.82) return choice(popular);
    }
    const rareChance = count < 8 ? 0 : Math.min(0.05, 0.012 + count / 900);
    if (Math.random() < rareChance) {
      const rares = available([...RARE], owned);
      if (rares.length) return choice(rares);
    }
    const late = count >= 20;
    const buckets = [
      { ids: range(1, 151), w: late ? 28 : 50 },
      { ids: range(152, 386), w: 24 },
      { ids: range(387, 721), w: 16 },
      { ids: range(722, 1025), w: late ? 32 : 10 },
    ];
    const pool = [];
    buckets.forEach((bucket) => {
      available(bucket.ids, owned).forEach((id) => {
        if (!RARE.has(id)) pool.push({ id: id, w: bucket.w });
      });
    });
    if (!pool.length) {
      const rest = available(range(1, 1025), owned);
      return rest.length ? choice(rest) : 0;
    }
    let total = 0;
    pool.forEach((item) => {
      total += item.w;
    });
    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].w;
      if (roll <= 0) return pool[i].id;
    }
    return pool[pool.length - 1].id;
  }

  function rarity(id) {
    if (LEGENDARY.has(id)) return 'legendario';
    if (ULTRA.has(id)) return 'raro';
    return '';
  }

  function activity(id) {
    if (!state.activities[id]) state.activities[id] = blankActivity();
    return state.activities[id];
  }

  function winsAt(id, level) {
    const item = activity(id);
    return item.wins[level - 1] || 0;
  }

  /**
   * Suma pokébolas. Con 10, guarda un Pokémon nuevo.
   * firstTry en racha de 3 da una bola extra.
   */
  function success(activityId, level, firstTry) {
    const item = activity(activityId);
    const max = LEVELS[activityId] || 1;
    let unlockedNew = false;
    if (level === item.unlocked && item.unlocked < max) {
      item.wins[level - 1] = winsAt(activityId, level) + 1;
      if (item.wins[level - 1] >= NEED) {
        item.unlocked += 1;
        unlockedNew = true;
      }
    } else {
      item.wins[level - 1] = winsAt(activityId, level) + 1;
    }

    let bonus = 0;
    if (firstTry) {
      state.streak += 1;
      if (state.streak % 3 === 0) bonus = 1;
    } else {
      state.streak = 0;
    }

    const gained = 1 + bonus;
    let total = state.balls + gained;
    let caught = 0;
    if (total >= 10) {
      caught = pickPokemon(state.owned);
      if (caught) {
        total -= 10;
        state.owned.push(caught);
        state.lastId = caught;
        state.pendingReveal = caught;
      } else {
        total = 10;
      }
    }
    state.balls = total;
    save();
    return {
      gained: gained,
      bonus: bonus,
      caught: caught,
      unlockedNew: unlockedNew,
      streak: state.streak,
      balls: displayBalls(),
    };
  }

  function breakStreak() {
    if (!state.streak) return;
    state.streak = 0;
    save();
  }

  function markHinted() {
    if (state.hinted) return;
    state.hinted = true;
    save();
  }

  function clearPending() {
    if (!state.pendingReveal) return;
    state.pendingReveal = 0;
    save();
  }

  function reset() {
    state = blank();
    save();
  }

  function displayBalls() {
    return state.pendingReveal ? 10 : state.balls;
  }

  function on(fn) {
    listeners.push(fn);
  }

  window.PAStore = {
    KEY: KEY,
    NEED: NEED,
    LEVELS: LEVELS,
    load: load,
    save: save,
    reset: reset,
    on: on,
    get state() {
      return state;
    },
    activity: activity,
    winsAt: winsAt,
    success: success,
    breakStreak: breakStreak,
    markHinted: markHinted,
    clearPending: clearPending,
    displayBalls: displayBalls,
    rarity: rarity,
    pickPokemon: pickPokemon,
  };
})();
