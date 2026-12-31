# Licencias

Qué hay en este repositorio que no es nuestro, con qué licencia y dónde está su texto. Comprobado en las fuentes oficiales el 31 de diciembre de 2026: los archivos de GitHub, leídos enteros; las webs de OpenStreetMap, Open-Meteo y OpenFreeMap, con lo que enseña de ellas un buscador. En la app, lo mismo en corto está en [`creditos/`](creditos/index.html).

## Lo que viene de fuera

| Qué | Dónde está | De quién | Licencia | Fuente |
|---|---|---|---|---|
| Calles, agua, parques y nombres del mapa | `plano/` | © colaboradores de OpenStreetMap | ODbL 1.0 | [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright), [texto](https://opendatacommons.org/licenses/odbl/1-0/) |
| Esquema de las teselas | `plano/` | © OpenMapTiles | CC BY 4.0 el diseño, BSD de tres cláusulas el código | [LICENSE.md](https://github.com/openmaptiles/openmaptiles/blob/master/LICENSE.md) |
| Teselas de las que sale el mapa | no se guardan aquí | OpenFreeMap | el crédito es voluntario, se lo damos | [openfreemap.org](https://openfreemap.org), [condiciones](https://openfreemap.org/tos/) |
| Parte de las coordenadas de los sitios | campo `ll` de `datos/madrid.json` y `datos/londres.json` | © colaboradores de OpenStreetMap, con Nominatim | ODbL 1.0 | [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright) |
| El tiempo de ahora | se pide al abrir la app | Open-Meteo.com | CC BY 4.0. El servicio gratuito es para uso no comercial | [open-meteo.com/en/licence](https://open-meteo.com/en/licence), [condiciones](https://open-meteo.com/en/terms) |
| Con qué aprendió la IA: parejas de palabras | `app/ia/` (los pesos de la red) | ConceptNet Numberbatch 19.08, de Robyn Speer, Joshua Chin y Catherine Havasi (Luminoso Technologies). Para el croata, también `hr_core_news_lg`, de spaCy (Explosion) | CC BY-SA 4.0. La red que salió de ahí, también | [README](https://github.com/commonsense/conceptnet-numberbatch#license-and-attribution), [spacy-models](https://github.com/explosion/spacy-models), `app/ia/LICENCIA.txt` |
| Con qué aprendió la IA: el modelo al que imita | no se guarda aquí | all-MiniLM-L6-v2, de sentence-transformers | Apache 2.0 | [modelo](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) |
| Con qué aprendió la IA: qué palabras son frecuentes | no se guarda aquí | wordfreq, de Robyn Speer | código Apache 2.0, datos CC BY-SA 4.0 | [wordfreq](https://github.com/rspeer/wordfreq) |
| Letra Archivo | `app/letra/archivo*.woff2` | © 2020 The Archivo Project Authors | SIL Open Font License 1.1 | [OFL.txt](https://github.com/Omnibus-Type/Archivo/blob/master/OFL.txt), `app/letra/LICENCIA-OFL.txt` |
| Leaflet 1.9.4 | `lib/` | © 2010-2023 Volodymyr Agafonkin, © 2010-2011 CloudMade | BSD de dos cláusulas | [LICENSE](https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE), `lib/LICENSE-leaflet.txt` |

Los vídeos de TikTok no están en el repositorio. Solo hay enlaces, y se ven en el reproductor oficial. Son de sus autores.

## Lo que hay que respetar

- **El mapa lleva siempre a la vista** «© OpenMapTiles © OpenStreetMap», con sus enlaces, en todas las pantallas donde se dibujan calles.
- **`plano/` se comparte con ODbL.** Quien use esos archivos puede hacerlo con las condiciones de `plano/LICENCIA.txt`. Ese archivo va siempre con ellos, también si se vuelve a hacer el mapa.
- **`app/ia/lector.bin` y `lector.json` se comparten con CC BY-SA 4.0.** Lo mismo si se vuelve a entrenar. `app/ia/LICENCIA.txt` va siempre con ellos.
- **El tiempo lleva un enlace a Open-Meteo.** Hoy la app no enseña el tiempo, solo lo usa para ordenar los sitios, y el enlace está en los créditos. Si se enseña en una pantalla, el enlace va al lado. Si algún día la app gana dinero, hace falta uno de sus planes de pago.
- Al bajar mapa, `herramientas/plano/baja.py` hace como mucho cuatro peticiones a la vez y dice quién es.

## Lo que es nuestro

El código, los textos, Pip, Nuska, el logotipo, los iconos y los dibujos son de la persona dueña de vAIral Radar. No se ha dado ninguna licencia para usarlos: mientras aquí no diga otra cosa, todos los derechos están reservados.

Los nombres y las marcas de los sitios son de sus dueños. Se usan solo para decir de qué sitio se habla, y la guía no tiene relación con ellos.
