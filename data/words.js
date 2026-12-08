/* global window */
/**
 * Banco de palabras en imprenta mayúscula.
 * Sílabas directas (y dígrafos CH, LL, Ñ al final), al estilo del método silábico.
 * MAMÁ y PAPÁ se arman MA+MA y PA+PA, como en la cartilla; el acento aparece en la palabra entera.
 */
(function () {
  function w(id, level, word, syllables, emoji, clue) {
    return {
      id: id,
      level: level,
      word: word,
      syllables: syllables,
      emoji: emoji,
      pokemon: 0,
      say: word.toLowerCase(),
      clue: clue || word.toLowerCase(),
    };
  }

  function pk(id, level, word, syllables, pokemonId, clue) {
    const item = w(id, level, word, syllables, '', clue);
    item.pokemon = pokemonId;
    return item;
  }

  const all = [
    w('mama', 1, 'MAMÁ', ['MA', 'MA'], '👩', 'mamá'),
    w('papa', 1, 'PAPÁ', ['PA', 'PA'], '👨', 'papá'),
    w('mapa', 1, 'MAPA', ['MA', 'PA'], '🗺️', 'mapa'),
    w('puma', 1, 'PUMA', ['PU', 'MA'], '🐆', 'puma'),
    w('pepe', 1, 'PEPE', ['PE', 'PE'], '🧑', 'Pepe'),
    w('pepa', 1, 'PEPA', ['PE', 'PA'], '👩‍🦰', 'Pepa'),
    w('pomo', 1, 'POMO', ['PO', 'MO'], '🧴', 'el pomo'),
    w('mopa', 1, 'MOPA', ['MO', 'PA'], '🧹', 'la mopa'),
    w('mimo', 1, 'MIMO', ['MI', 'MO'], '🤗', 'un mimo'),

    w('lupa', 2, 'LUPA', ['LU', 'PA'], '🔍', 'la lupa'),
    w('lola', 2, 'LOLA', ['LO', 'LA'], '👱‍♀️', 'Lola'),
    w('sopa', 2, 'SOPA', ['SO', 'PA'], '🍲', 'la sopa'),
    w('sapo', 2, 'SAPO', ['SA', 'PO'], '🐸', 'el sapo'),
    w('mesa', 2, 'MESA', ['ME', 'SA'], '🍽️', 'la mesa'),
    w('pato', 2, 'PATO', ['PA', 'TO'], '🦆', 'el pato'),
    w('lata', 2, 'LATA', ['LA', 'TA'], '🥫', 'la lata'),
    w('moto', 2, 'MOTO', ['MO', 'TO'], '🏍️', 'la moto'),
    w('mate', 2, 'MATE', ['MA', 'TE'], '🧉', 'el mate'),
    w('seta', 2, 'SETA', ['SE', 'TA'], '🍄', 'la seta'),
    w('piso', 2, 'PISO', ['PI', 'SO'], '🧱', 'el piso'),
    w('palo', 2, 'PALO', ['PA', 'LO'], '🪵', 'el palo'),
    w('tela', 2, 'TELA', ['TE', 'LA'], '🧵', 'la tela'),
    w('suma', 2, 'SUMA', ['SU', 'MA'], '➕', 'una suma'),
    w('mula', 2, 'MULA', ['MU', 'LA'], '🐎', 'la mula'),
    w('paso', 2, 'PASO', ['PA', 'SO'], '👣', 'un paso'),
    w('loto', 2, 'LOTO', ['LO', 'TO'], '🪷', 'el loto'),
    w('lomo', 2, 'LOMO', ['LO', 'MO'], '🥩', 'el lomo'),
    w('lima', 2, 'LIMA', ['LI', 'MA'], '🍋', 'la lima'),
    w('tele', 2, 'TELE', ['TE', 'LE'], '📺', 'la tele'),
    w('oso', 2, 'OSO', ['O', 'SO'], '🐻', 'el oso'),
    w('ola', 2, 'OLA', ['O', 'LA'], '🌊', 'la ola'),

    w('paloma', 3, 'PALOMA', ['PA', 'LO', 'MA'], '🕊️', 'la paloma'),
    w('tomate', 3, 'TOMATE', ['TO', 'MA', 'TE'], '🍅', 'el tomate'),
    w('pelota', 3, 'PELOTA', ['PE', 'LO', 'TA'], '⚽', 'la pelota'),
    w('maleta', 3, 'MALETA', ['MA', 'LE', 'TA'], '🧳', 'la maleta'),
    w('masita', 3, 'MASITA', ['MA', 'SI', 'TA'], '🧁', 'la masita'),
    w('paleta', 3, 'PALETA', ['PA', 'LE', 'TA'], '🍭', 'la paleta'),
    w('patito', 3, 'PATITO', ['PA', 'TI', 'TO'], '🐥', 'el patito'),
    w('mesita', 3, 'MESITA', ['ME', 'SI', 'TA'], '🪑', 'la mesita'),
    w('sopita', 3, 'SOPITA', ['SO', 'PI', 'TA'], '🍜', 'la sopita'),
    w('tapita', 3, 'TAPITA', ['TA', 'PI', 'TA'], '🫙', 'la tapita'),
    w('mapita', 3, 'MAPITA', ['MA', 'PI', 'TA'], '🗺️', 'el mapita'),
    w('latita', 3, 'LATITA', ['LA', 'TI', 'TA'], '🥫', 'la latita'),
    w('motito', 3, 'MOTITO', ['MO', 'TI', 'TO'], '🏍️', 'el motito'),
    w('pasito', 3, 'PASITO', ['PA', 'SI', 'TO'], '👣', 'un pasito'),
    w('pomelo', 3, 'POMELO', ['PO', 'ME', 'LO'], '🍊', 'el pomelo'),

    w('mano', 4, 'MANO', ['MA', 'NO'], '✋', 'la mano'),
    w('mono', 4, 'MONO', ['MO', 'NO'], '🐒', 'el mono'),
    w('nene', 4, 'NENE', ['NE', 'NE'], '🧒', 'el nene'),
    w('nena', 4, 'NENA', ['NE', 'NA'], '👧', 'la nena'),
    w('nido', 4, 'NIDO', ['NI', 'DO'], '🪺', 'el nido'),
    w('pino', 4, 'PINO', ['PI', 'NO'], '🌲', 'el pino'),
    w('lana', 4, 'LANA', ['LA', 'NA'], '🧶', 'la lana'),
    w('nota', 4, 'NOTA', ['NO', 'TA'], '🎵', 'la nota'),
    w('luna', 4, 'LUNA', ['LU', 'NA'], '🌙', 'la luna'),
    w('boca', 4, 'BOCA', ['BO', 'CA'], '👄', 'la boca'),
    w('bola', 4, 'BOLA', ['BO', 'LA'], '⚾', 'la bola'),
    w('bebe', 4, 'BEBÉ', ['BE', 'BÉ'], '👶', 'el bebé'),
    w('bata', 4, 'BATA', ['BA', 'TA'], '🧥', 'la bata'),
    w('dado', 4, 'DADO', ['DA', 'DO'], '🎲', 'el dado'),
    w('dedo', 4, 'DEDO', ['DE', 'DO'], '👆', 'el dedo'),
    w('casa', 4, 'CASA', ['CA', 'SA'], '🏠', 'la casa'),
    w('cama', 4, 'CAMA', ['CA', 'MA'], '🛏️', 'la cama'),
    w('copa', 4, 'COPA', ['CO', 'PA'], '🏆', 'la copa'),
    w('cubo', 4, 'CUBO', ['CU', 'BO'], '🧊', 'el cubo'),
    w('foca', 4, 'FOCA', ['FO', 'CA'], '🦭', 'la foca'),
    w('foto', 4, 'FOTO', ['FO', 'TO'], '📷', 'la foto'),
    w('faro', 4, 'FARO', ['FA', 'RO'], '🗼', 'el faro'),
    w('foco', 4, 'FOCO', ['FO', 'CO'], '💡', 'el foco'),
    w('rama', 4, 'RAMA', ['RA', 'MA'], '🌿', 'la rama'),
    w('rosa', 4, 'ROSA', ['RO', 'SA'], '🌹', 'la rosa'),
    w('pera', 4, 'PERA', ['PE', 'RA'], '🍐', 'la pera'),
    w('loro', 4, 'LORO', ['LO', 'RO'], '🦜', 'el loro'),
    w('toro', 4, 'TORO', ['TO', 'RO'], '🐂', 'el toro'),
    w('ropa', 4, 'ROPA', ['RO', 'PA'], '👕', 'la ropa'),
    w('gato', 4, 'GATO', ['GA', 'TO'], '🐱', 'el gato'),
    w('gota', 4, 'GOTA', ['GO', 'TA'], '💧', 'la gota'),
    w('mago', 4, 'MAGO', ['MA', 'GO'], '🧙', 'el mago'),
    w('vaca', 4, 'VACA', ['VA', 'CA'], '🐄', 'la vaca'),
    w('vaso', 4, 'VASO', ['VA', 'SO'], '🥤', 'el vaso'),
    w('vela', 4, 'VELA', ['VE', 'LA'], '🕯️', 'la vela'),
    w('uva', 4, 'UVA', ['U', 'VA'], '🍇', 'la uva'),
    w('ojo', 4, 'OJO', ['O', 'JO'], '👁️', 'el ojo'),
    w('caja', 4, 'CAJA', ['CA', 'JA'], '📦', 'la caja'),
    w('jugo', 4, 'JUGO', ['JU', 'GO'], '🧃', 'el jugo'),
    w('nube', 4, 'NUBE', ['NU', 'BE'], '☁️', 'la nube'),
    w('bote', 4, 'BOTE', ['BO', 'TE'], '🚤', 'el bote'),
    w('dama', 4, 'DAMA', ['DA', 'MA'], '👑', 'la dama'),
    w('banana', 4, 'BANANA', ['BA', 'NA', 'NA'], '🍌', 'la banana'),
    w('camino', 4, 'CAMINO', ['CA', 'MI', 'NO'], '🛤️', 'el camino'),
    w('gusano', 4, 'GUSANO', ['GU', 'SA', 'NO'], '🐛', 'el gusano'),
    w('moneda', 4, 'MONEDA', ['MO', 'NE', 'DA'], '🪙', 'la moneda'),
    w('batata', 4, 'BATATA', ['BA', 'TA', 'TA'], '🍠', 'la batata'),

    pk('pikachu', 5, 'PIKACHU', ['PI', 'KA', 'CHU'], 25, 'Pikachu'),
    w('coche', 5, 'COCHE', ['CO', 'CHE'], '🚗', 'el coche'),
    w('leche', 5, 'LECHE', ['LE', 'CHE'], '🥛', 'la leche'),
    w('noche', 5, 'NOCHE', ['NO', 'CHE'], '🌃', 'la noche'),
    w('ducha', 5, 'DUCHA', ['DU', 'CHA'], '🚿', 'la ducha'),
    w('pina', 5, 'PIÑA', ['PI', 'ÑA'], '🍍', 'la piña'),
    w('mono2', 5, 'MOÑO', ['MO', 'ÑO'], '🎀', 'el moño'),
    w('pollo', 5, 'POLLO', ['PO', 'LLO'], '🍗', 'el pollo'),
    w('llama', 5, 'LLAMA', ['LLA', 'MA'], '🦙', 'la llama'),
    w('gallo', 5, 'GALLO', ['GA', 'LLO'], '🐓', 'el gallo'),
    w('queso', 5, 'QUESO', ['QUE', 'SO'], '🧀', 'el queso'),
    w('calle', 5, 'CALLE', ['CA', 'LLE'], '🛣️', 'la calle'),
    w('galleta', 5, 'GALLETA', ['GA', 'LLE', 'TA'], '🍪', 'la galleta'),
    w('caballo', 5, 'CABALLO', ['CA', 'BA', 'LLO'], '🐴', 'el caballo'),
    w('mariposa', 5, 'MARIPOSA', ['MA', 'RI', 'PO', 'SA'], '🦋', 'la mariposa'),
  ];

  const base = ['MA', 'ME', 'MI', 'MO', 'MU', 'PA', 'PE', 'PI', 'PO', 'PU'];
  const lvl2 = base.concat(['LA', 'LE', 'LI', 'LO', 'LU', 'SA', 'SE', 'SI', 'SO', 'SU', 'TA', 'TE', 'TI', 'TO', 'TU']);
  const lvl4 = lvl2.concat(['NA', 'NE', 'NI', 'NO', 'NU', 'BA', 'BE', 'BI', 'BO', 'BU', 'DA', 'DE', 'DI', 'DO', 'DU', 'FA', 'FE', 'FI', 'FO', 'FU', 'RA', 'RE', 'RI', 'RO', 'RU', 'CA', 'CO', 'CU', 'GA', 'GO', 'GU', 'VA', 'VE', 'VI', 'VO', 'VU', 'JA', 'JO', 'JU']);
  const lvl5 = lvl4.concat(['CHA', 'CHE', 'CHI', 'CHO', 'CHU', 'ÑA', 'ÑE', 'ÑI', 'ÑO', 'ÑU', 'LLA', 'LLE', 'LLI', 'LLO', 'LLU', 'KA', 'QUE', 'QUI']);

  const SYL = { 1: base, 2: lvl2, 3: lvl2, 4: lvl4, 5: lvl5 };

  function forLevels(levels) {
    const set = new Set(levels);
    return all.filter((item) => set.has(item.level));
  }

  window.PAWords = {
    all: all,
    forLevels: forLevels,
    syllables: function syllables(level) {
      return SYL[level] || lvl5;
    },
  };
})();
