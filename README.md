# vAIral Radar

Cafés, comida, tiendas y planes que merecen la pena en Madrid, ordenados por lo que tenéis más cerca. En español y croata.

- **Madrid** es la página principal. Se actualiza cada semana. **Londres** sigue en [`londres/`](londres/).
- **Tres pasos**: qué, dónde y cuándo. Ocho categorías con el número de sitios que hay cerca, y la lista enseña primero lo que está abierto.
- **La misma búsqueda, de tres formas**: lista, vídeos de TikTok (con el reproductor oficial) y mapa con el radar encima. La tarjeta y el punto del mapa van siempre juntos.
- **Pip y Nuska** eligen un sitio cada uno para la hora que es y explican por qué merece la pena. Pip tira a lo barato y divertido; Nuska, a lo elegante y difícil.
- **Ropa de chico o de chica**, en la lista, en los filtros y en el buscador.
- **Conseguir mesa**: de fácil a casi imposible, con consejo, y tres sitios parecidos y más fáciles si no hay. Sale de lo que cuenta la prensa o el propio sitio; cuando es una estimación, lo dice. Sin dato no se enseña nada.
- **Especiales**: colecciones (no hay otro igual, difícil conseguir mesa, con más de cien años, escondidos, hecho a mano, se acaba pronto, si llueve...) y barrios.
- **Viralómetro**: nota de 0 a 100 con las cifras públicas del vídeo de TikTok de cada sitio (vistas, me gusta, guardados y fecha). Sin vídeo comprobado no hay nota.
- **Reservas**: enlace directo a la página de reservas o entradas de cada sitio que la tiene. La reserva la hacéis vosotros en su web. La cita se puede guardar en el calendario.
- El buscador entiende frases, erratas, metros, calles, días y horas: «café en Malasaña abierto ahora», «comer mañana a las 15:00», «metro Tribunal», «crosant».
- **Pip y Nuska** contestan preguntas, comparan sitios, recuerdan vuestros gustos y preparan rutas con sitios abiertos a la hora de llegar. De entrada contestan con reglas y con los datos comprobados, también sin cobertura: si algo no lo saben, lo dicen.
- **Con Claude** (opcional) entienden cualquier pregunta, siguen la conversación y piensan planes con horas. Solo recomiendan sitios de esta guía. Cada uno pone su propia clave de la API de Anthropic en la página. La clave se guarda en ese navegador y solo se envía a Anthropic. Nunca se escribe una clave en este repositorio.
- **Jugar**: cita a ciegas (un sitio secreto y una flecha), paseo con avisos (el móvil avisa al pasar cerca de algo especial) y elegid a dos (cada uno dice sí o no y salen las coincidencias).
- **Vuestra nota**: después de ir, decís si volveríais. Pip y Nuska aprenden de eso. Con los sitios visitados se hace una postal.
- Las pantallas se desmontan y se montan por piezas, y Pip y Nuska van andando de una a otra. Con «reducir movimiento» activado en el móvil no se mueve nada.
- La ruta se juega: sello en cada sitio (dorado si estáis allí de verdad), misiones, preguntas sobre Madrid, medallas, niveles, retos del día y trajes para Pip. Se guarda solo en el móvil.
- La ubicación se pide solo si pulsáis «Mi ubicación» y no sale del móvil. Los sitios guardados tampoco.
- Los horarios se comprueban al añadir cada sitio, pero cambian: en días especiales, llamad antes.
- Sin cookies ni seguimiento.

El tiempo de ahora sale de [Open-Meteo](https://open-meteo.com), para la Puerta del Sol: no se envía dónde estáis. Pip y Nuska son modelos 3D propios. Letras Archivo y Young Serif, con licencia libre (`app/letra/LICENCIA-OFL.txt`).

Los sitios están en `datos/madrid.json` y las preguntas del juego en `datos/preguntas.json`. Cómo se actualiza: [ACTUALIZAR.md](ACTUALIZAR.md).

Mapa: las calles están dentro de la app, en `plano/`, y se dibujan en un lienzo normal con [Leaflet](https://leafletjs.com). No pide nada a servidores de fuera ni usa la tarjeta gráfica, así que carga en cualquier móvil y también sin cobertura. Se rehacen con `herramientas/plano/` a partir de las teselas de [OpenFreeMap](https://openfreemap.org), esquema © OpenMapTiles, datos © colaboradores de OpenStreetMap.
