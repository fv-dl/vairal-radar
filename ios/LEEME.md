# vAIral Radar para iPhone y iPad

La misma app de la web, dentro de una app de Apple. La web entera va guardada dentro, así que abre sin conexión. No lleva ningún kit de terceros en el código de iOS. La web sí lleva piezas de otros (el mapa, las coordenadas, la letra, Leaflet y la red de la IA), con su licencia en Créditos, que se abre dentro de la app.

No lleva las cifras de TikTok: `copia-web.sh` las quita. El ranking va por cuántas cuentas distintas enseñan cada sitio.

## Qué hay

| Archivo | Para qué |
| --- | --- |
| `vAIralRadar.xcodeproj` | El proyecto. Se abre con Xcode |
| `Firma.xcconfig` | Lo que hay que cambiar: identificador, equipo y versión |
| `vAIralRadar/` | La app. Solo lo que la web no puede hacer: ubicación, brújula, vibración, calendario, compartir y archivos |
| `puente.js` | La parte de la página que habla con el iPhone |
| `copia-web.sh` | Copia la web de la raíz del repositorio al compilar |
| `vAIralRadarUITests/` | Un paseo automático por la app, con fotos |
| `resultado.py` | Resume ese paseo en los avisos de GitHub |
| `icono-app.svg` | El dibujo del icono. El icono de la app es este mismo a 1024 píxeles |
| `tienda/` | Los textos de la App Store en español, croata e inglés |

La app baja los datos nuevos (`datos/*.json`) de la web pública, así que los sitios se ponen al día sin enviar otra versión. El código no se baja nunca. Si cambiáis pantallas o textos de la web, hay que enviar una versión nueva. Si cambia la forma de los datos, no quitéis partes que use la versión que ya está en la tienda.

## Abrirla

Hace falta un Mac con Xcode 26 o más nuevo.

1. Abrid `vAIralRadar.xcodeproj`.
2. Elegid un iPhone del simulador y pulsad Comando R.
3. Para el paseo automático, Comando U.

Sin Mac, GitHub la compila y la prueba: en Actions, iOS, Run workflow. El resultado sale en los avisos y las fotos se descargan de la misma página. Eso no la sube a la tienda.

## Qué hay que cambiar

En `Firma.xcconfig`:

- `VAIRAL_BUNDLE_ID`. El que hay es de ejemplo. Una vez subida la app ya no se puede cambiar.
- `DEVELOPMENT_TEAM`. El de vuestra cuenta. También se puede elegir en Xcode, en Signing & Capabilities.

## Hasta TestFlight

1. Daos de alta en el [Apple Developer Program](https://developer.apple.com/programs/). Es de pago y cada año.
2. En [App Store Connect](https://appstoreconnect.apple.com), Apps, botón de añadir, Nueva app. Plataforma iOS, idioma principal español e identificador el de `Firma.xcconfig`.
3. En Xcode, arriba, elegid Any iOS Device. Después Product, Archive.
4. En la ventana que se abre, Distribute App, App Store Connect.
5. A los pocos minutos la versión sale en TestFlight. Añadid a los que la van a probar.
6. Probadla en un iPhone de verdad: ubicación, brújula, un vídeo, añadir una cita al calendario y todo sin conexión.

Para cada envío nuevo, subid uno `CURRENT_PROJECT_VERSION`.

## Hasta la App Store

1. Textos: están en `tienda/`. Leedlos antes. Si alguna función no está en esa versión, quitad su línea.
2. Capturas, al menos una de cada: iPhone mediano con Dynamic Island (1206 × 2622) e iPad de 13 pulgadas (2064 × 2752). Las fotos del paseo de GitHub ya tienen la medida del iPhone. No saquéis a Nuska con los zapatos de suela roja ni a Pip con el forro de cuadros: recuerdan a marcas conocidas.
3. Política de privacidad: una dirección pública, obligatoria. El enlace tiene que estar también dentro de la app.
4. Dirección de ayuda: una página pública donde os puedan escribir.
5. Privacidad: lo de abajo.
6. Edad: la app habla de bares y copas. Decid que hay referencias a alcohol poco frecuentes, y saldrá 13+. Decid también que hay contenido de usuarios, por los vídeos de TikTok. Navegación libre por internet, no.
7. Derechos de contenido: decid que usa contenido de terceros y que tenéis derecho a usarlo. El mapa y las coordenadas son de OpenStreetMap (ODbL) y CartoCiudad (CC BY 4.0), la letra es Archivo (OFL), el mapa se mueve con Leaflet (BSD) y la IA aprendió con ConceptNet Numberbatch (CC BY-SA 4.0). Los vídeos se ven en el reproductor oficial de TikTok. Dejad públicas las carpetas `plano/` y `app/ia/` del repositorio mientras la app esté en la tienda.
8. Comerciante (Ley de Servicios Digitales de la Unión Europea): si la app es parte de un negocio, Apple enseña vuestra dirección, teléfono y correo en la ficha. Si es una afición, normalmente no.
9. Elegid la versión, pegad la nota para Apple y enviad.

## App Privacy: qué contestar

| Dato | Se recoge | Por qué |
| --- | --- | --- |
| Ubicación | No | Se usa en el móvil y no sale de él. El tiempo se pide siempre para el centro de la ciudad |
| Favoritos, rutas, puntos | No | Se quedan en el móvil |
| Votos | Sí. Otro contenido del usuario | Funcionalidad de la app. No va unido a la identidad. No es para rastrear |
| Código al azar del voto | Sí. ID de usuario | Lo mismo |
| Vídeos de TikTok | Sí. Interacción con el producto e ID del dispositivo | Apple cuenta como vuestro lo que recoge una página metida dentro de la app |

Los votos solo se recogen si el servidor de votos está puesto. Sin él, quitad las dos filas, y también la lista de `PrivacyInfo.xcprivacy`.

El reproductor de TikTok es lo más delicado. Apple pide un permiso aparte si lo que va dentro de la app sirve para rastrear, y eso depende de TikTok. La app avisa antes del primer vídeo y no carga nada de TikTok hasta que aceptáis. Si Apple lo pide de todas formas, lo más limpio es abrir los vídeos fuera, en TikTok, y contestar que no se recoge nada con ellos.

## Qué puede decir Apple

**Que es una web metida en una app (norma 4.2).** Es el riesgo principal. Lo que ayuda: mapa y sitios sin conexión, distancia y brújula del iPhone, citas en el calendario, compartir con la hoja del sistema, vibración, juegos y ninguna barra de navegador. No hay garantía. Contadlo en la nota.

**Que usáis vídeos o el nombre de TikTok sin permiso (5.2).** Se usa su reproductor oficial y no se descarga nada. El nombre no va en el título, en el subtítulo ni en las palabras clave. No lo pongáis en las capturas.

**Que ya hay otra app con ese nombre.** «Viral Radar» existe en la App Store. Reservad pronto «vAIral Radar» en App Store Connect y mirad antes el nombre en [TMview](https://www.tmdn.org/tmview/), el buscador de marcas europeo.

**Que «viral» es una promesa.** En la app de iPhone el orden sale de cuántas cuentas distintas enseñan cada sitio en los vídeos que la app enlaza, y la app lo explica.

**Que os falta permiso para enseñar contenido de otros (5.2.2 y 5.2.3).** Mandad el enlace a la página del reproductor oficial, https://developers.tiktok.com/doc/embed-player, y decid que la app no baja vídeos ni enseña cifras de TikTok.

### Nota para Apple, en inglés

> The app is a city guide for Madrid and London. It needs no account. All places, maps and games are stored inside the app and work offline. Turn on airplane mode to check it.
>
> Native features: distance and direction to each place with Core Location and the compass, calendar events with the system editor, the share sheet, and haptics. To test them, tap the location button on the first screen, open a place, then tap directions, calendar or share.
>
> The app downloads only place data in JSON. It never downloads code. Videos play only in the official TikTok embed player (https://developers.tiktok.com/doc/embed-player) and load only after the person agrees. The app does not download or store videos and shows no TikTok statistics. Credits and licences are inside the app: open "Your data" on the first screen, then "Credits".

## Lo que no hace

- El micrófono de la charla no sale. El teclado del iPhone ya tiene dictado, y así la app no pide dos permisos más.
