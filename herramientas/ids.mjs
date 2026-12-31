// La lista de todos los sitios que existen, para el servidor de votos (servidor/worker.js), que no admite otros: node herramientas/ids.mjs
// Sale de los datos de las dos ciudades y de los pop-ups. Hay que volver a hacerla cada vez que se añade o se quita un sitio; comprobar.mjs avisa si se olvida.
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const D = new URL('../datos/', import.meta.url), lee = f => { const u = new URL(f, D); return fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : null; };
export const lista = () => [...new Set(['madrid', 'londres'].flatMap(c => [c, 'popups-' + c]).flatMap(f => { const x = lee(f + '.json'); return (x?.sitios || (Array.isArray(x) ? x : [])).filter(p => !p.si).map(p => p.id); }))].sort();
// Uno por línea, para que se vea bien qué cambia
export const escribe = L => '[\n' + L.map(x => JSON.stringify(x)).join(',\n') + '\n]\n';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const L = lista(); fs.writeFileSync(new URL('ids.json', D), escribe(L)); console.log(`datos/ids.json: ${L.length} sitios`); }
