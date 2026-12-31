// Examen de 240 frases sin navegador: con los rasgos que entiende cada motor se eligen tres sitios, y se comparan con los que elegiría quien puso las etiquetas
import fs from 'fs'; import { join } from 'path'; import { TA, D, RAS, encaja, piensa } from './motores.mjs';
export const T240 = fs.readFileSync(join(TA, 'pruebas/fra-test.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
const DR = D.filter(p => RAS.get(p.id)), K = JSON.parse(fs.readFileSync(join(TA, '../../datos/rasgos.json'))).rasgos, R = DR.map(p => RAS.get(p.id));
const oro = o => { const a = new Float32Array(K.length), b = new Float32Array(K.length); for (const k in o.si) a[K.indexOf(k)] = o.si[k] / 3; for (const k in o.no || {}) b[K.indexOf(k)] = o.no[k] / 3; const n = Math.max(Math.hypot(...a), 0.3), m = Math.max(Math.hypot(...b), 0.3); return DR.map((p, i) => { let s = (o.tipos || []).includes(p.t) ? 0.55 : 0; for (let j = 0; j < K.length; j++) s += R[i][j] * (a[j] / n - 0.7 * b[j] / m); return Math.max(0, s); }); };
const OR = new Map(T240.map(o => [o.q, oro(o)]));
// elige(q, li) -> ids
export function examen(nom, elige) { const r = { es: [], hr: [] }; let vac = 0; for (const o of T240) { const g = OR.get(o.q), m = [...g].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 3, L = elige(o.q, o.l === 'es' ? 0 : 1).slice(0, 3).map(id => DR.findIndex(p => p.id === id)).filter(i => i >= 0); if (!L.length) vac++; r[o.l].push(m > 0 ? L.reduce((s, i) => s + g[i], 0) / 3 / m : 0); } const me = x => (x.reduce((a, b) => a + b, 0) / x.length).toFixed(3); console.log(nom.padEnd(34), 'es', me(r.es), 'hr', me(r.hr), 'todo', me([...r.es, ...r.hr]), 'sin respuesta', vac); }
export const porRasgos = E => E ? DR.map((p, i) => [p.id, encaja(E, R[i], p.t)]).sort((a, b) => b[1] - a[1]).map(x => x[0]) : [];
if (process.argv[1].endsWith('rasgos240.mjs')) { examen('cerebro de ahora', (q, li) => porRasgos(piensa(q, li))); }
