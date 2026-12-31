# Votos de vAIral Radar

La web es estática y no puede sumar los votos de todos. Este servicio lo hace: recibe «merece la pena» o «no es para tanto» de cada móvil y publica los totales por sitio. Funciona gratis en Cloudflare. Si se para, la app sigue igual, solo que sin votos nuevos.

## Ponerlo en marcha (desde el móvil)

Antes: esta carpeta y `datos/ids.json` (la lista de sitios) tienen que estar publicadas en `main`. Sin esa lista no se acepta ningún voto.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/fv-dl/vairal-radar/tree/main/servidor)

1. Pulsad el botón y entrad en Cloudflare (o cread una cuenta gratis).
2. Conectad GitHub. Cloudflare crea allí un repositorio nuevo con una copia de esta carpeta. Dejad todos los campos como están y aceptad. No hay que escribir ninguna clave.
3. Al terminar sale una dirección parecida a `https://vairal-votos.vuestro-nombre.workers.dev`. Abridla con `/v1/votos` detrás. Tiene que verse `{"v":1,"s":{}}`.

**Lo que hay que enviar de vuelta: solo esa dirección.** Con ella se conecta la app. No enviéis contraseñas ni claves.

Si en vez de eso sale «Hello World», el botón ha fallado a medias (le pasa a veces a Cloudflare). Borrad ese Worker y hacedlo a mano: *Workers & Pages* → *Create application* → *GitHub* → `vairal-radar`, con directorio raíz `servidor` y nombre `vairal-votos`. Así, además, se actualiza solo cuando cambia esta carpeta. Con el botón, no: la copia va aparte.

## Qué guarda

- **Votos**: el sitio, el voto y un código cifrado del móvil. El móvil inventa un código al azar y aquí solo se guarda pasado por un secreto que el servicio crea la primera vez. Sin nombre, sin fecha y sin ubicación.
- **Totales** por sitio, que son públicos.
- **Cuentas para frenar abusos**: la dirección de internet nunca se guarda tal cual, solo cifrada con una clave que cambia cada día. Clave y cuentas se borran a las 00:01 (hora UTC).

Hay que saberlo: Cloudflare ve la dirección de cada visita, como cualquier servidor, y conserva hasta 30 días un historial para recuperar la base de datos. Quien entre en la cuenta de Cloudflare podría, con trabajo, sacar de ahí direcciones de esos días. Los registros de visitas están apagados en `wrangler.jsonc`: no los encendáis, porque guardan las direcciones.

Se pide que los datos estén en la Unión Europea.

## Límites

| Qué | Cuánto |
| --- | --- |
| Votos por conexión | 40 por hora |
| Móviles distintos que votan el mismo sitio desde una conexión | 6 al día |
| Votos por móvil | 200 al día |
| Borrados por conexión | 20 por hora |

En IPv6 cada casa tiene miles de direcciones, así que se cuentan juntas (bloque /56, y con más margen el /48: 200 votos por hora y 30 móviles por sitio).

Una sola conexión no puede hundir ni inflar un sitio de golpe: como mucho mueve 6 votos al día (30 con un bloque IPv6 entero). Quien insista durante semanas o tenga muchas conexiones sí puede sumar más. Sin cuentas de usuario eso no se puede evitar del todo.

**Plan gratis de Cloudflare**: da para unas 80.000 visitas y 8.000 votos al día. El tope es de 100.000 peticiones diarias para toda la cuenta; cada visita gasta una y cada voto, dos. Si se pasa, los votos dejan de funcionar hasta las 00:00 UTC y no se cobra nada. Alguien con mala idea también podría gastar ese cupo a base de peticiones.

## Borrarlo todo

- **Un móvil**: con la opción de borrar votos de la app (`POST /v1/borra`).
- **Todo**: en Cloudflare, *Workers & Pages* → `vairal-votos` → *Settings* → *Delete*. Se borran el servicio, los votos y el secreto, y no se pueden recuperar. Después borrad en GitHub el repositorio que creó el botón.

## Para quien toque el código

- `GET /v1/votos` → `{"v":1,"s":{"id-del-sitio":[sí,no]}}`
- `POST /v1/voto` con `{"id","voto":1|-1|0,"quien"}` → `{"id","si","no"}`. Con 0 se quita el voto.
- `POST /v1/borra` con `{"quien"}` → `{"borrados"}`
- Errores, `{"error":"…"}`: 400 `json` o `datos`, 403 `origen`, 404 `ruta` o `sitio`, 405 `metodo`, 413 `grande`, 415 `tipo`, 429 `limite` (con `Retry-After`), 500 `interno`.
- `ORIGENES`, en `wrangler.jsonc`: desde qué direcciones se puede votar.
- Pruebas, sin instalar nada (Node 22.13 o más nuevo): `node --test servidor/worker.test.mjs`
