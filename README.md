# vAIral Radar

Los sitios virales y los que no hay en otra ciudad, por lo cerca que están: qué tenéis al lado, cuánto suena de verdad y cuándo ir. Es una página web que se usa sobre todo en el móvil y que también funciona sin cobertura.

- **Dos ciudades**: Madrid y Londres. Se cambia arriba, en la cabecera.
- **Tres idiomas**: español, croata e inglés. La primera vez usa el del navegador.
- **Sin cuentas, sin anuncios y sin contar visitas.** Lo que guardáis se queda en el móvil. Está explicado en [`privacidad/`](privacidad/index.html).

## Qué hace

- **Buscar en tres pasos**: qué, dónde y cuándo. La lista enseña primero lo que está abierto. El resultado se ve en lista, en vídeos de TikTok o en el mapa.
- **Entender frases**: «café en Malasaña abierto ahora», «comer mañana a las 15:00», «metro Tribunal», y también con erratas.
- **Viralómetro**: una nota de 0 a 100. Cuenta si la gente ve, guarda y manda el vídeo, si se sale de lo normal para esa cuenta, si lo enseña más de una y si es reciente. Las cifras van aparte, en `datos/cifras-madrid.json`: un sitio sin cifras no lleva nota, y sin ese archivo Madrid se ordena por cuántas cuentas distintas enseñan cada sitio, como Londres.
- **Ranking viral**: los diez primeros de la ciudad, por la nota del viralómetro. En Londres, que aún no tiene notas, por cuántas cuentas distintas enseñan el sitio.
- **Votos**: a favor o en contra de cada sitio. Se quedan en el móvil mientras `SERVIDOR` esté vacío en `app/votos.js`. Con servidor, se suman a los de los demás.
- **Pop-ups de la semana**: lo que abre solo unos días, con su fecha de cierre cuando se sabe.
- **Únicos**: solo lo que no hay en otra ciudad, con la razón escrita.
- **Cuándo ir**: el mejor día y la mejor hora de cada sitio, y de dónde sale el consejo.
- **Reservas**: el enlace a la página de reservas o entradas del sitio. La reserva la hacéis vosotros en su web.
- **Hablar**: Pip, un petirrojo, y Nuska, una ardilla, contestan preguntas, comparan y recomiendan. Nada de lo que escribís sale del móvil.
- **IA local**: una red neuronal pequeña (1,6 MB), entrenada para esta guía, que entiende por el significado en español, croata e inglés. Sirve al buscador, a la charla y a la ruta, encuentra los sitios que se parecen a otro y aprende de lo que abrís y guardáis. Cómo está hecha y qué tal acierta: `herramientas/ia/LEEME.md`.
- **Ruta y juegos**: una ruta a vuestra medida con los horarios de cada sitio, y juegos para descubrir sitios andando.

Los horarios se comprueban al añadir cada sitio, pero cambian: en días especiales, llamad antes.

## Cómo se pone en marcha

No hay nada que instalar ni que compilar. Es HTML, CSS y módulos de JavaScript. Hace falta un servidor, porque los módulos no se cargan abriendo el archivo a mano:

```
python3 -m http.server 8767
```

Después abrid `http://127.0.0.1:8767/`. Para probar cosas concretas:

| Dirección | Qué hace |
|---|---|
| `?ciudad=londres` o `?ciudad=madrid` | elige la ciudad |
| `?lang=es`, `?lang=hr` o `?lang=en` | elige el idioma |
| `?ahora=2027-01-13T12:00` | pone el reloj en ese momento |
| `#especiales`, `#hablar`, `#ruta`, `#jugar`, `#guardados` | abre esa pantalla |
| `#s=ID` | abre la ficha de un sitio |

## Cómo se prueba

Con Node 22 o más nuevo, sin nada más:

```
node herramientas/comprobar.mjs     # los datos: tiene que acabar en «Errores: 0»
node herramientas/frases.mjs        # lo que entienden Pip y Nuska
node --test servidor/worker.test.mjs   # el servicio que cuenta los votos
```

Con Playwright y Chromium instalados, y el servidor de antes en marcha:

```
node herramientas/probar.cjs        # usa la página como una persona. Es larga: se parte con  URL 1/8 ... URL 8/8
node herramientas/guia.cjs          # el cuestionario y la ruta con preguntas
node herramientas/charla.cjs        # lo que se contesta en la charla
node herramientas/atras.cjs         # el botón de atrás
node herramientas/recarga.cjs       # recargar a medias
node herramientas/jugar.cjs         # los juegos, con ubicación simulada
node herramientas/repaso.cjs        # fallos ya arreglados que no deben volver
```

Todas deben acabar en «Todo bien».

## Qué hay en cada carpeta

| Carpeta o archivo | Qué es |
|---|---|
| `index.html`, `app/` | la app. Los colores y las letras están en `app/tokens.css` y los textos, en `app/textos.js` y `app/textos-pip.js` |
| `app/ciudad.js` | las dos ciudades y los tres idiomas |
| `datos/` | los sitios, las preguntas del juego, los rasgos y lo que la IA local sabe de cada sitio, por ciudad |
| `plano/` | las calles de las dos ciudades, ya dibujables. No se pide mapa a ningún servidor de fuera |
| `lib/` | [Leaflet](https://leafletjs.com), que mueve el mapa |
| `sw.js` | guarda una copia para usar la app sin cobertura |
| `servidor/` | el servicio que cuenta los votos, para Cloudflare. Cómo se pone en marcha: [servidor/LEEME.md](servidor/LEEME.md) |
| `ios/` | la misma app para iPhone y iPad. Cómo se compila: [ios/LEEME.md](ios/LEEME.md) |
| `londres/` | la dirección antigua de la guía de Londres: abre la app con Londres elegido |
| `privacidad/`, `creditos/`, `404.html` | lo que rodea a la app |
| `herramientas/` | comprobaciones, pruebas y lo que hace el mapa |

Cómo se ponen al día los sitios: [ACTUALIZAR.md](ACTUALIZAR.md).

## Privacidad y seguridad

- La ubicación solo se pide al tocar un botón que la necesita, no sale del móvil y la posición exacta no se guarda.
- El tiempo se pide a [Open-Meteo](https://open-meteo.com) para el centro de la ciudad, nunca para el sitio donde estáis.
- Los votos, si hay servidor, van con el sitio y un número al azar. Sin nombre y sin ubicación.
- No se carga nada de TikTok hasta que se acepta. Desde ese momento, TikTok recibe la dirección de internet y puede usar cookies.
- Una política de seguridad (CSP) limita de dónde puede cargar cosas la página, y no deja ejecutar código escrito dentro del HTML.
- En este repositorio no va nada personal: ni nombres, ni correos, ni claves.

Si cambia lo que la app guarda o envía, hay que cambiar también `privacidad/index.html`, en los tres idiomas y con la fecha nueva.

## Licencias

El mapa es de los colaboradores de OpenStreetMap, con licencia ODbL, y lleva el esquema de OpenMapTiles. Todo lo que viene de fuera, con su licencia y su fuente, está en [LICENCIAS.md](LICENCIAS.md). Entre lo de fuera están el mapa, las coordenadas, la letra, Leaflet y la red de la IA, y todo ello tiene licencia libre. Las cifras de TikTok, no: LICENCIAS.md cuenta cómo quitarlas. El código, los textos, Pip, Nuska y el logotipo son propios y no tienen licencia de uso: todos los derechos están reservados ([LICENSE](LICENSE)).
