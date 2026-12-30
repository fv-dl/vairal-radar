# vAIral Radar

Cafés, comida, tiendas y planes que merecen la pena en Madrid, ordenados por lo que tenéis más cerca. En español y croata.

- **Madrid** es la página principal. Se actualiza cada semana. **Londres** sigue en [`londres/`](londres/).
- **Radar** encima del mapa de Madrid, de 500 m a 10 km. Enseña lo especial; lo normal, solo si se pide. Siete canales: todo, comer, café y dulce, copas, ropa, tiendas, y ver y hacer.
- **Pip y Nuska** eligen un sitio cada uno para la hora que es y explican por qué merece la pena. Pip tira a lo barato y divertido; Nuska, a lo elegante y difícil.
- **Ropa de chico o de chica**, en la lista, en los filtros y en el buscador.
- **Conseguir mesa**: de fácil a casi imposible, con consejo, y tres sitios parecidos y más fáciles si no hay. Sale de lo que cuenta la prensa o el propio sitio; cuando es una estimación, lo dice. Sin dato no se enseña nada.
- **Especiales**: colecciones (no hay otro igual, difícil conseguir mesa, con más de cien años, escondidos, hecho a mano, se acaba pronto, si llueve...) y barrios.
- **Viralómetro**: nota de 0 a 100 con las cifras públicas del vídeo de TikTok de cada sitio (vistas, me gusta, guardados y fecha). Sin vídeo comprobado no hay nota.
- **Reservas**: enlace directo a la página de reservas o entradas de cada sitio que la tiene. La reserva la hacéis vosotros en su web. La cita se puede guardar en el calendario.
- El buscador entiende frases: «café en Malasaña abierto ahora», «ropa de chico en Salamanca», «restaurante fácil de reservar».
- **Pip y Nuska** contestan preguntas, comparan sitios, recuerdan vuestros gustos y preparan rutas con sitios abiertos a la hora de llegar. Funcionan con reglas y con los datos comprobados, no son una inteligencia artificial: si algo no lo saben, lo dicen.
- La ruta se juega: sello en cada sitio (dorado si estáis allí de verdad), misiones, preguntas sobre Madrid, medallas, niveles, retos del día y trajes para Pip. Se guarda solo en el móvil.
- La ubicación se pide solo si pulsáis «Mi ubicación» y no sale del móvil. Los sitios guardados tampoco.
- Los horarios se comprueban al añadir cada sitio, pero cambian: en días especiales, llamad antes.
- Sin cookies ni seguimiento.

El tiempo de ahora sale de [Open-Meteo](https://open-meteo.com), para la Puerta del Sol: no se envía dónde estáis. Pip y Nuska son modelos 3D propios. Letras Archivo y Young Serif, con licencia libre (`app/letra/LICENCIA-OFL.txt`).

Los sitios están en `datos/madrid.json` y las preguntas del juego en `datos/preguntas.json`. Cómo se actualiza: [ACTUALIZAR.md](ACTUALIZAR.md).

Mapa: las calles están dentro de la app, en `plano/`, y se dibujan en un lienzo normal con [Leaflet](https://leafletjs.com). No pide nada a servidores de fuera ni usa la tarjeta gráfica, así que carga en cualquier móvil y también sin cobertura. Se rehacen con `herramientas/plano/` a partir de las teselas de [OpenFreeMap](https://openfreemap.org), esquema © OpenMapTiles, datos © colaboradores de OpenStreetMap.
