# La IA local de vAIral Radar

Una red neuronal pequeña que funciona entera en el móvil. Lee lo que se escribe en español, croata o inglés y lo compara por significado con cada sitio. Nada de lo escrito sale del teléfono: solo se descargan los pesos y los vectores de los sitios.

## Qué hay

| Archivo | Para qué |
|---|---|
| `app/ia.js` | el motor, sin dependencias: lector, buscador y sitios parecidos |
| `app/ia/lector.bin`, `lector.json` | los pesos del lector y los trozos de palabra que conoce |
| `datos/ia-madrid.bin`, `ia-londres.bin` | cinco vectores de 128 números por sitio |
| `datos/ia-madrid.json`, `ia-londres.json` | el orden de los sitios, una huella de sus textos y la suma que dice que van juntos |
| `herramientas/ia.mjs` | recalcula lo anterior cuando cambian los datos |

## Cada semana

Después de actualizar los sitios y sus rasgos:

    node herramientas/ia.mjs          calcula solo los sitios nuevos o cambiados
    node herramientas/ia.mjs --mira   comprueba que los archivos corresponden a los datos

Los archivos `ia-*.json` y `ia-*.bin` se guardan siempre juntos: el móvil comprueba que son de la misma semana y, si no, los pide otra vez o se queda sin IA. Calcularlo todo desde cero tarda dos minutos; una semana normal, segundos.

No hacen falta Python, el maestro ni conexión. Si un sitio cierra, desaparece de los archivos.

## Cómo es el lector

- Cada palabra se parte en la palabra entera y sus trozos de 3, 4 y 5 letras (24.000 trozos, 64 números cada uno, en 4 bits). Por eso aguanta erratas, tildes que faltan y terminaciones croatas.
- Dos capas de atención de 128 números y media ponderada. Salen 128 números que dicen qué significa la frase, y otra salida con los 48 rasgos (busca y evita) y los 35 tipos de sitio.
- Se entrena por destilación: el maestro, all-MiniLM-L6-v2, lee la frase en inglés, y el alumno tiene que dar lo mismo con la frase en español, en croata y en inglés. Además tiene que ordenar igual que el maestro las frases parecidas, y acertar los rasgos en las frases que los llevan puestos.
- Para los rasgos, la mitad la pone la red y la otra mitad las veinte frases de entrenamiento más parecidas.
- Lo que se rechaza («nada de museos», «bez sushija», «not a bar») se lee aparte y se resta. Si es una clase entera de sitios, se quita la clase.
- Si una frase no se parece a ningún sitio ni a ninguna frase conocida («asdfgh qwerty»), `rasgos()` lo dice en `dudosa` y el buscador no enseña nada.

## El olfato

Se probó a adivinar la nota viral de un sitio sin mirar sus vídeos, con los 970 sitios de Madrid que tienen cifras. Diez partes, con las marcas y los vídeos repetidos siempre juntos, y sin frases que hablen de redes, vídeos o colas:

| Método | Orden (Spearman) | Error medio |
|---|---|---|
| al azar | 0,00 | 18,8 |
| media del tipo de sitio | 0,19 | 18,1 |
| quince vecinos por texto | 0,21 | 17,9 |
| texto, tipo, precio, rasgos y edad | 0,25 a 0,28 | 17,5 |
| receta elegida sin ver el examen | 0,30 (de 0,24 a 0,36) | 17,5 |

No basta para dar una nota: la app no enseña ninguna. Para los sitios sin cifras tampoco dice entre qué notas se mueven los parecidos, porque no es una pista:

- El 60 % central de los quince más parecidos acierta con la nota de verdad 59 de cada 100 veces, con 34 puntos de ancho. Una horquilla fija para todos, de 3 a 25, acierta 60 de cada 100 con 22 puntos.
- La nota de un sitio se separa 22 puntos de la de cada parecido, más que de la media de todos, que son 19.

El estudio está en `olfato.mjs`, `olfato_base.py`, `olfato_estudio.py` y `horquilla.mjs`. La app no usa nada de eso.

El estudio de la tabla quitó las frases que hablan de redes, vídeos y colas. Los parecidos que se publican salen de los textos enteros, que en 137 sitios de Madrid las llevan. No se nota: un sitio con esas frases no tiene más vecinos con ellas que los demás.

El número de cuentas (`vc`) no se pudo usar: solo lo tienen los sitios sin nota.

## Volver a entrenar

Hace falta Python 3.11 o más con `numpy jax optax onnxruntime tokenizers scipy scikit-learn spacy`, el maestro en `maestro/x/onnx/` (`model.onnx` y `tokenizer.json` de all-MiniLM-L6-v2 en formato ONNX) y tres descargas más:

- `palabras/nb.txt.gz`: las líneas en español, serbocroata e inglés de Numberbatch 19.08.
- `palabras/hrm/hr_core_news_lg/`: el modelo croata de spaCy, versión 3.8.0.
- `frec/es_full.txt`, `frec/hr_full.txt` y `frec/en_full.txt`: las listas de 2018 de FrequencyWords.

Todo desde esta carpeta:

    python palabras/lee_nb.py       lee Numberbatch (es.npy, en.npy y sh.npy en palabras/)
    python palabras/alinea.py       añade palabras croatas (hr.npy)
    python lexico.py                cada palabra, con sus vecinas en inglés
    python prepara.py               junta frases, plantillas y textos con los vectores del maestro
    python alumno.py a1 pasos=6000 d=128 ff=384
    python alumno.py b1 desde=a1.pkl pasos=5000 lr=1.5e-3 pr=3 q4=1 d=128 ff=384
    python alumno.py b2 desde=b1.pkl pasos=5000 lr=1.2e-3 pr=4 q4=1 semilla=2 d=128 ff=384
    python frases.py b2.pkl && python exporta.py b2.pkl 1
    node ../ia.mjs

`alumno.py` guarda cada mil pasos y dice cuánto acierta con las frases de ajuste. En cuatro núcleos compartidos tarda entre 20 y 35 minutos por vuelta. `ejes.npy` (los 128 ejes del maestro) se calcula una vez: si se borra, hay que empezar de cero o pasar `rota.py`.

Para medir: `node mia.mjs prueba`, `node kapa.mjs prueba`, `node rechazo.mjs`, `node rasgos240.mjs` y `node horquilla.mjs`. Las frases de `pruebas/` no entran nunca en el entrenamiento: `prepara.py` quita las iguales y las que comparten siete de cada diez palabras. No las uséis para decidir nada: para eso están las de `ajuste.tsv`.

## Cuánto acierta

Con 150 peticiones que la red no ha visto (50 significados en tres idiomas). Las respuestas buenas las marcó, ficha por ficha, la misma IA que hizo la red, no una persona de fuera. Son las cifras de la red que se reparte, medidas con `node mia.mjs prueba` y `node kapa.mjs prueba`:

| Motor | Uno bueno entre los cinco primeros | MRR |
|---|---|---|
| palabras (`busca.js`) | 0,81 | 0,75 |
| lector solo | 0,90 | 0,83 |
| lector y rasgos, lo que usa Pip | 0,94 | 0,89 |

En el examen de 240 frases en español y croata, los rasgos aciertan 0,731 (`node rasgos240.mjs`). El motor de antes de la red daba 0,638.

Las 150 se miraron varias veces mientras se hacía la primera red, y parte de las respuestas buenas se marcó viendo ya lo que contestaba. El peso del significado frente a los rasgos (`PESO` en `app/ia.js`) se eligió mirando las frases de ajuste y también el examen de 240. Así que ninguno de los dos exámenes es del todo ciego.

### El cambio de wordfreq a FrequencyWords

La primera red usaba wordfreq y la de ahora, FrequencyWords. Para saber si se perdía algo se compararon con 285 frases nuevas (95 significados en tres idiomas), en la app entera y con las respuestas mezcladas para no saber de cuál venían. Dos jueces por respuesta, también IA:

| La app entera | con wordfreq | la de ahora |
|---|---|---|
| uno bueno entre los cinco primeros | 0,916 | 0,905 |
| buenos entre los cinco primeros | 0,728 | 0,722 |
| MRR | 0,835 | 0,815 |

La diferencia es menor que el margen de error, unos cuatro puntos.

## De dónde sale y con qué licencia

- **all-MiniLM-L6-v2**, de sentence-transformers. Apache 2.0. Solo se usa para entrenar; no se reparte.
- **ConceptNet Numberbatch 19.08**, de Robyn Speer, Joshua Chin y Catherine Havasi. CC BY-SA 4.0. Da las parejas de palabras entre idiomas. Para las palabras croatas que faltan se alinearon los vectores de `hr_core_news_lg` de spaCy, también CC BY-SA 4.0.
- **FrequencyWords**, de Hermit Dave: listas de palabras de OpenSubtitles 2018. Código MIT, listas CC BY-SA 4.0. Dice qué palabras son frecuentes. Las primeras redes usaban wordfreq; se cambió porque su repositorio pide que los programas de IA no lo usen.
- Las frases de `frases/` y `pruebas/` están escritas para este proyecto. No hay ninguna de usuarios.

Por Numberbatch, `app/ia/lector.bin` y `lector.json` se comparten con la licencia CC BY-SA 4.0. Está escrito en `app/ia/LICENCIA.txt`.
