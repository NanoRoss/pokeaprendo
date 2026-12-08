/* global window, POKEBAUTI */
(function () {
  const data = window.POKEBAUTI;
  if (!data || !data.pokemon) return;
  const map = new Map(data.pokemon.map((pokemon) => [pokemon.id, pokemon]));
  const types = new Map((data.types || []).map((type) => [type.id, type]));

  window.PADex = {
    list: data.pokemon,
    total: data.pokemon.length,
    byId: function (id) {
      return map.get(Number(id)) || null;
    },
    typeColor: function typeColor(pokemon) {
      if (!pokemon || !pokemon.types || !pokemon.types.length) return '#3d7dca';
      const type = types.get(pokemon.types[0]);
      return type ? type.color : '#3d7dca';
    },
    pad: function pad(id) {
      return String(id).padStart(3, '0');
    },
  };
})();
