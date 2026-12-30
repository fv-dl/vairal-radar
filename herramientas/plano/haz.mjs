// 2. Convierte raw/ en plano/ (hace falta «npm i @mapbox/vector-tile pbf» en la carpeta npm/ junto a este fichero):  node herramientas/plano/haz.mjs plano
// Teselas de OpenFreeMap (pbf) -> JSON pequeños para dibujar el mapa sin WebGL ni servidores de fuera
import fs from 'fs'; import { createRequire } from 'module'; const req = createRequire(new URL('./npm/', import.meta.url));
const { VectorTile } = await import(req.resolve('@mapbox/vector-tile')); const Pbf = (await import(req.resolve('pbf'))); const P = Pbf.PbfReader || Pbf.default;
const out = process.argv[2]; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const num = v => { let n = v < 0 ? -v * 2 - 1 : v * 2, s = ''; do { let d = n & 31; n = n >>> 5; if (n) d |= 32; s += A[d]; } while (n); return s; };
const enc = L => { let x = 0, y = 0, s = ''; for (const q of L) { s += num(q.x - x) + num(q.y - y); x = q.x; y = q.y; } return s; };
const simp = (L, t) => { if (L.length < 3) return L; const k = new Uint8Array(L.length); k[0] = k[L.length - 1] = 1; const st = [[0, L.length - 1]];
  while (st.length) { const [a, b] = st.pop(), p = L[a], q = L[b], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy); let m = 0, mi = -1; for (let i = a + 1; i < b; i++) { const d = l ? Math.abs(dy * (L[i].x - p.x) - dx * (L[i].y - p.y)) / l : Math.hypot(L[i].x - p.x, L[i].y - p.y); if (d > m) { m = d; mi = i; } } if (m > t) { k[mi] = 1; st.push([a, mi], [mi, b]); } }
  return L.filter((_, i) => k[i]); };
const area = L => { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += L[j].x * L[i].y - L[i].x * L[j].y; return Math.abs(s / 2); };
const redondo = L => { const r = []; for (const q of L) { const x = Math.round(q.x), y = Math.round(q.y), u = r.at(-1); if (!u || u.x !== x || u.y !== y) r.push({ x, y }); } return r; };
// une trozos que se tocan por los extremos
const une = Ls => { const m = new Map(), key = q => q.x + ',' + q.y, vivos = new Set(); const pon = L => { vivos.add(L); for (const e of [L[0], L.at(-1)]) { const k = key(e); (m.get(k) || m.set(k, new Set()).get(k)).add(L); } }, quita = L => { vivos.delete(L); for (const e of [L[0], L.at(-1)]) m.get(key(e))?.delete(L); };
  for (let L of Ls) { let hay = true; while (hay) { hay = false; for (const fin of [1, 0]) { const e = fin ? L.at(-1) : L[0], c = [...(m.get(key(e)) || [])]; if (c.length === 1 && c[0] !== L) { let O = c[0]; quita(O); if (fin) { if (key(O[0]) !== key(e)) O = [...O].reverse(); L = [...L, ...O.slice(1)]; } else { if (key(O.at(-1)) !== key(e)) O = [...O].reverse(); L = [...O.slice(0, -1), ...L]; } hay = true; break; } } } pon(L); } return [...vivos]; };
const G = new Set(['motorway', 'trunk', 'primary', 'secondary']), MEN = new Set(['minor', 'service', 'tertiary']);
const nom = p => p['name:es'] || p.name || p['name:latin'] || '';
let tot = 0, mx = 0; const I = {}; const pes = {};
for (const f of fs.readdirSync('raw')) {
  const [z, x, y] = f.replace('.pbf', '').split('-').map(Number), b = fs.readFileSync('raw/' + f); if (!b.length) continue;
  const T = new VectorTile(new P(b)), o = {}, t = z >= 14 ? 1.6 : 4;
  const cada = (capa, fn) => { const l = T.layers[capa]; if (l) for (let i = 0; i < l.length; i++) { const q = l.feature(i); fn(q, q.properties); } };
  const pol = (k, q, min) => { for (const r of q.loadGeometry()) { const L = simp(redondo(r), t); if (L.length > 3 && area(L) > min) (o[k] ||= []).push(enc(L)); } };
  const lin = {}, ln = (k, q) => { for (const r of q.loadGeometry()) { const L = redondo(r); if (L.length > 1) (lin[k] ||= []).push(L); } };
  cada('landcover', (q, p) => { if (p.class === 'grass' || p.class === 'wood') pol('g', q, z >= 14 ? 300 : 900); });
  cada('park', (q, p) => { if (q.type === 3) pol('p', q, 900); });
  cada('water', (q, p) => pol('a', q, z >= 14 ? 60 : 300));
  cada('waterway', (q, p) => { if (p.class === 'river' || p.class === 'canal' || z >= 13 && p.class === 'stream' && !p.brunnel) ln('r', q); });
  if (z >= 14) cada('building', (q, p) => pol('e', q, 90));
  cada('transportation', (q, p) => { if (q.type !== 2) return; const c = p.class;
    if (G.has(c)) return ln(p.brunnel === 'tunnel' ? 'x' : (c === 'secondary' ? '3' : c === 'primary' || c === 'trunk' ? '4' : '5'), q);
    if (MEN.has(c)) { if (c === 'service' && (p.service || z < 14) || z < 12) return; return ln(c === 'service' ? '1' : c === 'tertiary' ? '2t' : '2', q); }
    if (z >= 14 && (c === 'path' || c === 'pedestrian')) return ln(p.subclass === 'pedestrian' || c === 'pedestrian' ? 'q' : 'f', q);
    if (c === 'rail' && !p.service && p.brunnel !== 'tunnel') ln('t', q); });
  for (const k in lin) o[k] = une(lin[k]).map(L => simp(L, t)).filter(L => L.length > 1 && (k !== 'f' || L.length > 2 || Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) > 24)).map(enc);
  if (z >= 13) { const N = {}; cada('transportation_name', (q, p) => { const n = nom(p); if (!n || q.type !== 2) return; const c = G.has(p.class) ? 2 : MEN.has(p.class) || p.subclass === 'pedestrian' ? 1 : 0; if (z < 14 && c < 2 || !c) return; for (const r of q.loadGeometry()) { const L = redondo(r); if (L.length > 1) ((N[c + n] ||= []).push(L)); } });
    const S = Object.entries(N).flatMap(([k, L]) => { const J = une(L).map(l => simp(l, 3)).filter(l => l.reduce((s, q, i) => i ? s + Math.hypot(q.x - l[i - 1].x, q.y - l[i - 1].y) : 0, 0) > 130); return J.length ? [[k.slice(1), +k[0], J.map(enc).join(' ')]] : []; }); if (S.length) o.n = S; }
  const pts = (k, q, n, c) => { const g = q.loadGeometry()[0][0]; if (g.x < 0 || g.y < 0 || g.x > 4096 || g.y > 4096) return; (o[k] ||= []).push([n, g.x, g.y, c]); };
  if (z >= 14) cada('poi', (q, p) => { if ((p.subclass === 'subway' || p.subclass === 'station' && p.class === 'railway') && nom(p)) pts('m', q, nom(p), p.subclass === 'subway' ? 1 : 2); });
  cada('place', (q, p) => { const c = ['city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood'].indexOf(p.class); if (c >= 0 && nom(p)) pts('z', q, nom(p), c); });
  for (const k in o) if (Array.isArray(o[k]) && typeof o[k][0] === 'string') o[k] = o[k].join(' ');
  for (const k in o) pes[k] = (pes[k] || 0) + JSON.stringify(o[k]).length;
  fs.mkdirSync(`${out}/${z}`, { recursive: true }); if (o.e) { fs.writeFileSync(`${out}/${z}/${x}-${y}e.json`, JSON.stringify({ e: o.e })); delete o.e; } const s = JSON.stringify(o); fs.writeFileSync(`${out}/${z}/${x}-${y}.json`, s); (I[z] ||= []).push(x + '-' + y); tot += s.length; mx = Math.max(mx, s.length);
}
fs.writeFileSync(out + '/indice.json', JSON.stringify(I)); console.log('MB', (tot / 1e6).toFixed(1), 'max', mx, pes);
