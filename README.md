# PokeAprendo

Juegos para que Bauti lea, escriba y sume. Es una página sola: no hace falta instalar nada ni prender un servidor para usarla. En el iPad se puede dejar en la pantalla de inicio.

Todo lo que lee el nene está en **imprenta mayúscula**. Las consignas están en español rioplatense y, además, se escuchan.

## Cómo abrirla

Hacé doble clic en `index.html`, o desde esta carpeta:

```bash
python3 -m http.server 8080
```

y abrí http://localhost:8080 en Safari o Chrome.

En el iPad, con Safari:

1. Tocá Compartir.
2. Elegí **Agregar a inicio**.
3. Se abre a pantalla completa, como una aplicación.

El zoom está trabado a propósito: si no, al arrastrar las sílabas el iPad agranda la página sin querer.

Para publicarla en GitHub Pages, el contenido de esta carpeta va en la raíz del sitio (por ejemplo `https://nanoross.github.io/pokeaprendo/`). Los caminos son relativos, así que también anda en una subcarpeta.

## Cómo se juega

Arriba se ve siempre el marcador de pokébolas, **0/10** hasta la próxima. Cada ejercicio bien resuelto suma **1**. Si acierta de una, tres veces seguidas, suma **una más**. Equivocarse no saca pokébolas: se puede volver a intentar.

Con **10 pokébolas** se abre una pokébola y aparece un Pokémon que todavía no tenía. El primero es Pikachu. Después salen más seguido los de Kanto y los más conocidos. Los legendarios y los ultraentes son raros: recién pueden tocar después de varios atrapados.

**Mis Pokémon** muestra los que ya ganó, con el nombre y la foto, y el avance (por ejemplo 12 / 1025). Tocá uno y se escucha el nombre.

### Juegos

1. **Armar palabras.** Hay un dibujo y casilleros. Se arrastran las sílabas (MA + MA = MAMÁ). Tocar una ficha la dice en voz alta. El nivel 1 usa M y P, sin fichas de más. Después entran L, S y T, palabras de tres sílabas, y más consonantes, con fichas que sobran.
2. **Sumas.** Por ejemplo 2 Pikachu + 3 Charmander. Se tocan los números grandes de la pantalla (no aparece el teclado del iPad). Primero las cuentas dan hasta 5, después hasta 10, y al final hay tres grupos.
3. **Escribir.** Se escucha la palabra, se ve el dibujo y se escribe letra por letra con un teclado en mayúscula.
4. **¿Qué letra?** Se escucha la palabra y se elige la letra del principio. En el nivel 3, la sílaba del principio.
5. **Leer.** Se lee la palabra y se toca el dibujo. El botón del parlante la dice si hace falta.
6. **Decir.** Si el navegador puede escuchar (Chrome a veces sí; el Safari del iPad, casi nunca), se dice la palabra en voz alta. Si no se puede, el juego no aparece.

Cada nivel se abre con **5 ejercicios** bien hechos en el nivel anterior. A los 5 de una sesión, pregunta si seguimos o volvemos al inicio.

El logo o la luz azul (un toque corto) vuelven al inicio. En cada juego, el parlante de la actividad vuelve a decir la consigna o la palabra.

## Cómo borrar el progreso

Los datos quedan en este aparato (`localStorage`), no en un servidor. Un nene no los borra con un toque.

Para un adulto: **mantené apretada la luz azul** de arriba unos dos segundos. Se abre un cartel que dice «solo para grandes». **Volver** cierra sin borrar. Para borrar hay que **mantener apretado** el botón rojo.

## Sonido

Al abrirla hay que tocar **TOCÁ PARA EMPEZAR**. Ese toque prende el audio: en el iPad, Safari no deja sonar nada antes.

Las consignas, las sílabas, las palabras, los números y los festejos son archivos ya grabados, en español de Argentina. Las letras y los nombres de los Pokémon también. Si faltara un archivo, recién ahí se usa la voz del aparato. Con la llave de silencio del costado, el iPad no deja sonar a la página.

## De dónde salen las cosas

El aspecto, las fuentes (Fredoka, Lilita One, Press Start 2P), los íconos, los efectos, las letras grabadas, los 1025 nombres y las ilustraciones vienen de PokeBauti. Las fotos son el arte oficial de [PokeAPI sprites](https://github.com/PokeAPI/sprites).

Pokémon es una marca de Nintendo, Game Freak y Creatures. Esto es un proyecto personal, no es oficial.
