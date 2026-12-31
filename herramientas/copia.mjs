// Escribe en sw.js la lista de archivos que se guardan para usar la app sin cobertura.
//   node herramientas/copia.mjs          la pone al día
//   node herramientas/copia.mjs --sube   además sube el número de la copia (cada vez que se publica algo)
//   node herramientas/copia.mjs --mira   no escribe: falla si la lista se ha quedado vieja
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname, hay = d => readdirSync(R + d).sort().map(f => d + f), si = (d, r) => hay(d).filter(f => r.test(f));
const fotos = c => si(`app/img/${c}/`, /\.webp$/), datos = r => si('datos/', r);
const fijo = ['./', ...si('app/', /\.(js|css)$/), ...si('app/letra/', /\.woff2$/), ...si('lib/', /\.(css|mjs|js)$/), 'plano/indice.json', 'app/img/p/pip-hola.webp', 'app/img/l/pip-hola.webp', 'icono.svg', 'manifest.webmanifest', 'vairal-180.png', 'vairal-192.png', 'privacidad/', 'privacidad/estilo.css', 'privacidad/idioma.js', 'creditos/'];
const segun = {
  madrid: [...fotos('p'), ...datos(/\/(madrid|cifras-madrid|preguntas|rasgos|popups-madrid)\.json$/)],
  'madrid-en': datos(/\/(madrid|preguntas)-en\.json$/),
  londres: [...fotos('l'), ...si('app/img/p/', /nus-/), ...datos(/\/(londres|preguntas-londres|rasgos-londres|popups-londres)\.json$/), ...(existsSync(R + 'plano/londres/indice.json') ? ['plano/londres/indice.json'] : [])],
  'londres-en': datos(/\/(londres|preguntas-londres)-en\.json$/),
};
// las calles del centro de cada ciudad, de lejos a cerca
const losa = (z, [la, lo]) => { const n = 2 ** z, r = la * Math.PI / 180; return [Math.floor((lo + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };
const centro = (d, ll) => [8, 9, 10, 11, 12, 13, 14].flatMap(z => { const [x, y] = losa(z, ll), L = []; for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) if (existsSync(`${R}${d}${z}/${i}-${j}.json`)) L.push(`${d}${z}/${i}-${j}.json`); return L; });
const calles = { madrid: centro('plano/', [40.4169, -3.7035]), londres: centro('plano/londres/', [51.5137, -0.1337]) };
let s = readFileSync(R + 'sw.js', 'utf8'); const antes = s, q = L => '[' + L.map(x => `'${x}'`).join(', ') + ']';
s = s.replace(/^const FIJO = .*$/m, () => `const FIJO = ${q(fijo)};`).replace(/^const CENTRO = .*$/m, () => `const CENTRO = { ${Object.entries(calles).map(([k, v]) => `${k}: ${q(v)}`).join(', ')} };`).replace(/^const SEGUN = .*$/m, () => `const SEGUN = { ${Object.entries(segun).map(([k, v]) => `'${k}': ${q(v)}`).join(', ')} };`);
if (process.argv.includes('--mira')) { if (s !== antes) { console.log('sw.js no está al día: node herramientas/copia.mjs'); process.exit(1); } console.log('sw.js al día'); process.exit(0); }
if (process.argv.includes('--sube')) s = s.replace(/CAJA = 'radar-(\d+)'/, (_, n) => `CAJA = 'radar-${+n + 1}'`);
writeFileSync(R + 'sw.js', s); console.log(s.match(/CAJA = '[^']+'/)[0], fijo.length, 'archivos siempre;', Object.entries(segun).map(([k, v]) => `${k}: ${v.length}`).join(', '), 'calles', calles.madrid.length, calles.londres.length);
