# Cómo se actualiza el radar cada semana

El radar de Madrid es una página fija. Todo lo que enseña sale de `datos/madrid.json`. Actualizar es cambiar ese archivo, comprobarlo y subirlo a `main`: GitHub Pages lo publica solo.

## Qué se hace cada semana

1. **Preparar.** `git pull`. Mirar la fecha con `date`. La semana nueva lleva en `actualizado` la fecha de hoy.
2. **Quitar lo que ya no vale.** Fuera los sitios con `un` (fecha de fin) anterior a hoy, los días de `hx` ya pasados y los `ex` con `xu` pasado. Buscar si alguno ha cerrado o se ha mudado: cada semana se repasa una cuarta parte de la lista, por orden de `id`, y siempre los que abrieron hace menos de un año.
3. **Buscar lo nuevo.** Búsquedas en la web, en español, de los últimos 10 días:
   - cafeterías, comida, pastelerías, restaurantes y copas que acaban de abrir o que se mueven en TikTok e Instagram;
   - tiendas y colecciones: relojes, ropa inglesa y clásica, Barbour, colaboraciones y ediciones limitadas, streetwear, marcas japonesas, montaña, bolsos, perfumes, Pokémon, Dragon Ball, videojuegos, cámaras y gadgets, joyería pequeña, cosas bonitas;
   - planes: exposiciones, pop-ups, mercados, eventos, sitios para fotos.
   Al menos 10 sitios nuevos si los hay de verdad. Nada de relleno. La página es para encontrar sitios especiales: antes de añadir uno, hay que poder decir en una frase qué tiene que no tengan los demás.
4. **Comprobar cada sitio nuevo** en otra fuente: que está abierto, la calle y el número, el horario por días y que el vídeo de TikTok y la cuenta de Instagram son de ese sitio. Lo que no se encuentra se deja vacío. Nunca se inventa. Los vídeos, con `python3 herramientas/tiktok.py URL`: vale si sale `"ok": true` y la descripción o el lugar hablan de ese sitio.
   El enlace para reservar o comprar entrada (`rs`) se busca en la web oficial del sitio: el botón «Reservar» o «Entradas» lleva a CoverManager, TheFork, SevenRooms, Resy, Fever, la taquilla del museo o la propia web. Solo se copia la dirección. No se reserva nada ni se rellena ningún formulario. Si no hay enlace de ese local, se deja vacío: la ficha enseña el teléfono.
5. **Situarlo:** `node herramientas/situar.mjs "Calle del Pez 38" Madrid`. Mirar que el resultado está en Madrid y con el mismo código postal: hay calles con el mismo nombre en otros pueblos. Una consulta por segundo como mucho.
   En los restaurantes, mirar también lo difícil que es conseguir mesa (`dif`): con cuántos días hay que reservar, si no se reserva y hay cola, a qué hora se entra. Se repasan cada semana los de nivel 3 y 4 y los que más suben en el viralómetro.
6. **Escribirlo** en los dos idiomas (abajo), con su nivel de especial (`esp`) y, en la ropa, para quién es (`gen`).
7. **Viralómetro:** `python3 herramientas/viral.py` lee las cifras de cada vídeo de TikTok y pone la nota de 0 a 100. Tarda unos 3 segundos por vídeo: va en segundo plano, se puede cortar y sigue donde iba. Al final dice qué vídeos ya no existen: buscar otro o quitar el `tk`. Las notas no se escriben a mano. Si un sitio no tiene vídeo comprobado, no lleva nota.
8. **Comprobar:** `node herramientas/comprobar.mjs` debe acabar con `Errores: 0`. Después `node herramientas/frases.mjs` (las rutas que Pip entiende, en los dos idiomas). Con `python3 -m http.server 8767` en la carpeta, `node herramientas/atras.cjs`, `node herramientas/recarga.cjs`, `node herramientas/guia.cjs` (el cuestionario, la ruta con preguntas y los sitios únicos), `node herramientas/charla.cjs` (lo que contesta en la charla) y `node herramientas/probar.cjs`, que usa la página como una persona, en los dos idiomas y en móvil y ordenador. Es larga: se puede partir con `node herramientas/probar.cjs http://127.0.0.1:8767/ 1/8` (hasta `8/8`), y tres trozos a la vez van bien. Todas deben acabar en «Todo bien». Si se ha tocado el código, también `node herramientas/claude.cjs` (la conexión con Claude, con un servidor de mentira) `node herramientas/jugar.cjs` (los juegos, con ubicación simulada) y `node herramientas/repaso.cjs` (fallos ya arreglados que no deben volver). Mirad también que los museos y los sitios más conocidos tengan `hx` en los festivos y vísperas que vienen: es donde más fallan los horarios.
9. **Subir** a `main` con un mensaje como «Madrid: 14 sitios nuevos, 3 cerrados».
10. **Contarlo** en pocas líneas: qué hay nuevo que les pueda gustar, qué sube más en el viralómetro, qué ha cerrado y qué se acaba pronto.

`festivos` y `avisos`, en la cabecera del archivo, llevan los festivos de Madrid y los días raros. Se mantienen al menos dos meses por delante.

`datos/preguntas.json` son las preguntas del juego. Cada una lleva `id`, `b` (barrio), `q` (pregunta), `o` (tres respuestas; la primera es la buena, la página las baraja), `f` (dato curioso) y `src` (de dónde sale). No hace falta tocarlas cada semana. Si se añade alguna, con dos fuentes y sin que se pueda discutir la respuesta.

## Campos de un sitio

| Campo | Qué es |
|---|---|
| `id` | nombre en minúsculas y con guiones; no cambia nunca, porque los guardados del móvil dependen de él |
| `n`, `a`, `b`, `m` | nombre, dirección con número y código postal, barrio (usar los que ya hay) y metro |
| `k`, `t` | clase (`food`, `shop`, `spot`) y tipo, de la lista `TIPOS` de `app/textos.js` |
| `ll` | latitud y longitud |
| `w`, `g`, `p`, `bk`, `sp` | por qué, qué pedir, precio, reserva o cola, edición limitada. Siempre `[español, croata]` |
| `h` | siete días, de lunes a domingo: `"10:00-14:00, 17:00-20:30"`, `"cerrado"` o `""` si no se sabe. Siempre abierto: `"00:00-24:00"` |
| `hx` | días con horario especial: `{"2026-12-31": "10:00-15:00", "2027-01-01": "cerrado"}`. Manda sobre `h`. Solo si lo dice el sitio o la prensa |
| `ex`, `xu` | en los planes, lo que hay ahora (una exposición, un belén), `[español, croata]`, y su último día. Pasado ese día deja de salir |
| `lp` | `1` si solo se sabe la calle y no el número |
| `hb` | `"w"` si el horario sale de su web o perfil, `"l"` si sale de un listado |
| `tel`, `web`, `rs` | teléfono, web y enlace para reservar |
| `ig`, `tk` | cuenta de Instagram sin @ y enlace completo a un vídeo de TikTok |
| `vm`, `va` | los pone `viral.py`: `[nota, vistas, me gusta, guardados, compartidos, mes del vídeo]` y la nota de la revisión anterior, para decir si sube o baja |
| `kw` | de 3 a 8 palabras para el buscador, separadas por comas: platos, productos y marcas que no salen en el nombre |
| `v` | `1` solo si hay vídeos o prensa que lo digan. Con nota de 50 o más, la página lo da por viral sola |
| `pr`, `et` | nivel de precio de 1 a 4 y etiquetas, de la lista `ETIQ` |
| `op`, `un`, `ad` | mes de apertura (`2026-11`), último día si es temporal, y día en que se añadió. Lo añadido esta semana sale en verde |
| `esp` | qué tiene de especial: `[3, español, croata]` si no hay otro igual, `[2, español, croata]` si merece el viaje, `[1]` si es un buen sitio normal. La frase es un hecho concreto (el año, la técnica, el premio), sin punto final y de menos de 70 letras. Lo normal no sale en el radar hasta que se pide. En la duda, `[1]` |
| `gen` | en las tiendas con ropa o zapatos: `m` de chico, `f` de chica, `mf` de los dos. Solo si se ha visto en su web o su perfil |
| `dif` | en los restaurantes: `[nivel, origen, español, croata, enlace]`. Nivel 1 fácil, 2 normal, 3 difícil, 4 casi imposible. Origen `f` si lo cuenta esa página, `t` si sale de `bk` o de `g`, `e` si es una estimación (la página lo dice). El texto es un consejo útil: cuándo reservar o a qué hora ir. Sin datos, no se pone |
| `z` | `1` si está fuera de la ciudad |

Fuera de los sitios, `metros` es la lista de estaciones `[nombre, latitud, longitud]` y `zonas` la de barrios y excursiones. Con ellas se entiende «cerca de Tribunal». Las calles y rincones conocidos están en `app/busca.js` (`RINCON`). Las preguntas del principio y las de la ruta, en `app/guia.js`.

## Aspecto

Hermano del radar de Londres: papel frío, bordes de tinta de 2 píxeles, esquinas rectas, azul cielo arriba, cobalto para la acción principal, ámbar para la ubicación y los premios. Cada tipo de sitio lleva su icono en un cuadrado del color de su canal. La estrella dorada es para lo que no hay en otro sitio (`esp` 3). Colores y letras, solo con los nombres de `app/tokens.css`.

Pip y Nuska están en `app/img/p/`: poses (`pip-*`, `nus-*`) y trajes de Pip (`t-*`). Sus caras no se tocan. Un tipo nuevo usa un icono de los que ya hay (`TIPOS` en `app/textos.js`). `a-pip-*` y `a-nus-*` son tiras de fotogramas de los mismos muñecos (andar, volar, saludar, girar): el número de fotogramas está en `TIRA`, en `app/duo.js`. Los cambios de pantalla están en `app/mueve.js`. Al tocar archivos de la página, subir el número de `CAJA` en `sw.js` y, si hay archivos nuevos, añadirlos a su lista.

Safari borra lo dibujado en un lienzo que ha estado oculto: después de volver a enseñar el mapa hay que llamar a `despierta` (`app/mueve.js`), o las calles no salen.

## Versión para claude.ai

`node herramientas/privada.cjs carpeta` prepara una copia de la página para publicarla como página privada de claude.ai. Allí Pip y Nuska usan la cuenta de Claude de quien la abre, sin clave. No tiene ubicación, ni vídeos dentro de la ficha, ni los dos juegos que necesitan ubicación. Se prueba con `node herramientas/privada-prueba.cjs carpeta`. El enlace no se escribe en este repositorio.

## Estilo de los textos

Español de España, de vosotros, frases cortas y concretas. Croata estándar, de vi. Sin exclamaciones, sin emojis, sin puntos medios, sin guiones largos y sin palabras de anuncio. Nada personal: la página y este repositorio son públicos.
