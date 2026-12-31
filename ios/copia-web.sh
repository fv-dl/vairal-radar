#!/bin/sh
# Fase de compilación: copia la web de la raíz del repositorio dentro de la app, en la carpeta "web".
# Van solo los archivos que la app usa. No van sw.js, londres/, herramientas/, servidor/, ios/ ni los .md.
# Tampoco las cifras de TikTok (datos/cifras-*.json): Apple puede pedir el permiso de TikTok para enseñarlas. Sin ellas, el ranking va por cuántas cuentas enseñan cada sitio.
set -eu
RAIZ="$SRCROOT/.."
RECURSOS="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"
WEB="$RECURSOS/web"

rm -rf "$WEB"
mkdir -p "$WEB"
for carpeta in app lib plano datos creditos privacidad; do
  cp -R "$RAIZ/$carpeta" "$WEB/"
done
for archivo in index.html manifest.webmanifest icono.svg vairal-180.png vairal-192.png vairal-512.png vairal-cubre-512.png; do
  cp "$RAIZ/$archivo" "$WEB/"
done
find "$WEB" -type f \( -name '*.md' -o -name '.*' -o -name 'cifras-*.json' \) -delete
cp "$SRCROOT/puente.js" "$RECURSOS/puente.js"

# Sin estos la app se abriría en blanco: mejor que falle aquí
for archivo in index.html app/app.js app/app.css datos/madrid.json plano/indice.json creditos/index.html privacidad/index.html app/letra/LICENCIA-OFL.txt lib/LICENSE-leaflet.txt plano/LICENCIA.txt app/ia/LICENCIA.txt; do
  test -s "$WEB/$archivo" || { echo "error: falta $archivo en la copia de la web"; exit 1; }
done
echo "Web copiada: $(find "$WEB" -type f | wc -l | tr -d ' ') archivos"
