# Cómo se actualiza el radar cada semana

El radar de Madrid es una página fija. Todo lo que enseña sale de `datos/madrid.json`. Actualizar es cambiar ese archivo, comprobarlo y subirlo a `main`: GitHub Pages lo publica solo.

## Qué se hace cada semana

1. **Preparar.** `git pull`. Mirar la fecha con `date`. La semana nueva lleva en `actualizado` la fecha de hoy.
2. **Quitar lo que ya no vale.** Fuera los sitios con `un` (fecha de fin) anterior a hoy, los días de `hx` ya pasados y los `ex` con `xu` pasado. Buscar si alguno ha cerrado o se ha mudado: cada semana se repasa una cuarta parte de la lista, por orden de `id`, y siempre los que abrieron hace menos de un año.
3. **Buscar lo nuevo.** Búsquedas en la web, en español, de los últimos 10 días:
   - cafeterías, comida, pastelerías, restaurantes y copas que acaban de abrir o que se mueven en TikTok e Instagram;
   - tiendas y colecciones: relojes, ropa inglesa y clásica, Barbour, colaboraciones y ediciones limitadas, streetwear, marcas japonesas, montaña, bolsos, perfumes, Pokémon, Dragon Ball, videojuegos, cámaras y gadgets, joyería pequeña, cosas bonitas;
   - planes: exposiciones, pop-ups, mercados, eventos, sitios para fotos.
   Al menos 10 sitios nuevos si los hay de verdad. Nada de relleno.
4. **Comprobar cada sitio nuevo** en otra fuente: que está abierto, la calle y el número, el horario por días y que el vídeo de TikTok y la cuenta de Instagram son de ese sitio. Lo que no se encuentra se deja vacío. Nunca se inventa. Los vídeos, con `python3 herramientas/tiktok.py URL`: vale si sale `"ok": true` y la descripción o el lugar hablan de ese sitio.
5. **Situarlo:** `node herramientas/situar.mjs "Calle del Pez 38" Madrid`. Mirar que el resultado está en Madrid y con el mismo código postal: hay calles con el mismo nombre en otros pueblos. Una consulta por segundo como mucho.
6. **Escribirlo** en los dos idiomas (abajo).
7. **Comprobar:** `node herramientas/comprobar.mjs` debe acabar con `Errores: 0`. Después `node herramientas/frases.mjs` (lo que Pip entiende, en los dos idiomas) y `python3 -m http.server 8767` en la carpeta y `node herramientas/probar.cjs`, que usa la página como una persona, en los dos idiomas y en móvil y ordenador. Debe acabar en «Todo bien».
8. **Subir** a `main` con un mensaje como «Madrid: 14 sitios nuevos, 3 cerrados».
9. **Contarlo** en pocas líneas: qué hay nuevo que les pueda gustar, qué ha cerrado y qué se acaba pronto.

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
| `kw` | de 3 a 8 palabras para el buscador, separadas por comas: platos, productos y marcas que no salen en el nombre |
| `v` | `1` solo si hay vídeos o prensa que lo digan |
| `pr`, `et` | nivel de precio de 1 a 4 y etiquetas, de la lista `ETIQ` |
| `op`, `un`, `ad` | mes de apertura (`2026-11`), último día si es temporal, y día en que se añadió. Lo añadido esta semana sale en verde |
| `z` | `1` si está fuera de la ciudad |

## Estilo de los textos

Español de España, de vosotros, frases cortas y concretas. Croata estándar, de vi. Sin exclamaciones, sin emojis, sin puntos medios, sin guiones largos y sin palabras de anuncio. Nada personal: la página y este repositorio son públicos.
