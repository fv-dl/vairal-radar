# vAIral Radar

Lo viral y lo único de Madrid: qué tenéis cerca, cuánto suena de verdad y cuándo ir. En español y croata.

- **Madrid** es la página principal. Se actualiza cada semana. **Londres** sigue en [`londres/`](londres/).
- **Tres pasos**: qué, dónde y cuándo. Ocho categorías con el número de sitios que hay cerca, y la lista enseña primero lo que está abierto.
- **La misma búsqueda, de tres formas**: lista, vídeos de TikTok (con el reproductor oficial) y mapa con el radar encima. La tarjeta y el punto del mapa van siempre juntos.
- **Pip y Nuska** eligen un sitio cada uno para la hora que es y explican por qué merece la pena. Pip tira a lo barato y divertido; Nuska, a lo elegante y difícil.
- **Ropa de chico o de chica**, en la lista, en los filtros y en el buscador.
- **Conseguir mesa**: de fácil a casi imposible, con consejo, y tres sitios parecidos y más fáciles si no hay. Sale de lo que cuenta la prensa o el propio sitio; cuando es una estimación, lo dice. Sin dato no se enseña nada.
- **Viralómetro**, en la portada y en el mapa: nota de 0 a 100. No mira si hay un vídeo, sino si la gente lo ve, lo guarda o lo manda, si se sale de lo normal para esa cuenta, si lo enseña más de uno y si es reciente. Los anuncios y los vídeos del propio sitio cuentan menos. «Viral» solo sale con nota de 70 o más, 400.000 vistas y dos cuentas ajenas. Las cifras son las públicas de TikTok del 30 y el 31 de diciembre de 2026. Los sitios sin cifras no llevan nota: dicen cuántas cuentas los enseñan.
- **Únicos**: solo lo que no hay en otra ciudad, con la razón escrita.
- **Cuándo ir**: el mejor día y la mejor hora de cada sitio, cuándo es mejor no ir y qué va bien ahora mismo. Dice si sale del propio sitio, de la prensa, de reseñas o de un cálculo por el tipo de sitio.
- **Reservas**: enlace directo a la página de reservas o entradas de cada sitio que la tiene. La reserva la hacéis vosotros en su web. La cita se puede guardar en el calendario.
- El buscador entiende frases, erratas, metros, calles, días y horas: «café en Malasaña abierto ahora», «comer mañana a las 15:00», «metro Tribunal», «crosant».
- **Hablar**: Pip y Nuska contestan preguntas, comparan sitios y recomiendan. Los piensa un motor pequeño que funciona dentro del móvil: palabras convertidas en números, una red neuronal pequeña que saca qué pide una frase («algo para quedar bien con mis suegros») y 48 rasgos por sitio. Aprende de lo que abrís, guardáis y visitáis. Nada de lo que escribís sale del móvil, y se puede olvidar todo con un toque. Si algo no lo saben, lo dicen.
- **Ruta**: con lo que os apetece, tres o cuatro preguntas y los horarios de cada sitio.
- **Jugar**: cita a ciegas (un sitio secreto y una flecha), paseo con avisos (el móvil avisa al pasar cerca de algo especial) y elegid a dos (cada uno dice sí o no y salen las coincidencias).
- **Vuestra nota**: después de ir, decís si volveríais. Pip y Nuska aprenden de eso. Con los sitios visitados se hace una postal.
- Las pantallas se desmontan y se montan por piezas, y Pip y Nuska van andando de una a otra. Con «reducir movimiento» activado en el móvil no se mueve nada.
- La ruta se juega: sello en cada sitio (dorado si estáis allí de verdad), misiones, preguntas sobre Madrid, medallas, niveles, retos del día y trajes para Pip. Se guarda solo en el móvil.
- La ubicación se pide solo si pulsáis el botón de ubicación o uno de los dos juegos que la usan, no se guarda y no sale del móvil. Los sitios guardados tampoco.
- Los horarios se comprueban al añadir cada sitio, pero cambian: en días especiales, llamad antes.
- Sin cookies propias, ni cuentas, ni seguimiento. Los vídeos vienen del reproductor de TikTok, que no se carga hasta que decís que sí: al verlos, TikTok recibe vuestra dirección de internet y puede usar cookies.

El tiempo de ahora sale de [Open-Meteo](https://open-meteo.com), para la Puerta del Sol: no se envía dónde estáis. Pip y Nuska son modelos 3D propios. Letras Archivo y Young Serif, con licencia libre (`app/letra/LICENCIA-OFL.txt`). Las palabras del motor salen de [ConceptNet Numberbatch](https://github.com/commonsense/conceptnet-numberbatch), CC BY-SA 4.0 (`app/voz/LICENCIA.txt`).

Los sitios están en `datos/madrid.json` y las preguntas del juego en `datos/preguntas.json`. Cómo se actualiza: [ACTUALIZAR.md](ACTUALIZAR.md).

Mapa: las calles están dentro de la app, en `plano/`, y se dibujan en un lienzo normal con [Leaflet](https://leafletjs.com). No pide nada a servidores de fuera ni usa la tarjeta gráfica, así que carga en cualquier móvil y también sin cobertura. Se rehacen con `herramientas/plano/` a partir de las teselas de [OpenFreeMap](https://openfreemap.org), esquema © OpenMapTiles, datos © colaboradores de OpenStreetMap.
