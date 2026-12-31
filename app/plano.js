// El plano de la ciudad. Las calles están dentro de la app (carpeta plano/) y se dibujan en un lienzo normal: sin tarjeta gráfica, sin servidores de fuera y también sin cobertura.
import * as L from '../lib/leaflet.mjs';
import { CIU, li } from './ciudad.js';
// OpenStreetMap trae los nombres de Londres en español: para quien usa croata o inglés, los de allí
const RO = { Londres: 'London', 'Ciudad de Westminster': 'City of Westminster', 'City de Londres': 'City of London', 'Isla de los Perros': 'Isle of Dogs', 'Barrio de Ealing': 'Ealing', 'península de Greenwich': 'Greenwich Peninsula', 'suburbio de Hampstead Garden': 'Hampstead Garden Suburb', 'Plaza Brunswick': 'Brunswick Square', 'Estaciones de Bank y Monument': 'Bank and Monument', 'Estación de la Plaza Russell': 'Russell Square' };
const rot = s => li && CIU.id === 'londres' ? RO[s] || s.replace(/^(estación|apeadero)( de tren| ferroviaria)?( de)? /i, '') : s;
const N64 = new Uint8Array(128); [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].forEach((c, i) => { N64[c.charCodeAt(0)] = i; });
// cada camino es una lista de pasos cortos; un espacio separa un camino del siguiente
function caminos(s) { const R = []; let i = 0; const n = s.length; while (i < n) { const P = []; let x = 0, y = 0, k = 0; while (i < n && s.charCodeAt(i) !== 32) { let v = 0, b = 0, d; do { d = N64[s.charCodeAt(i++)]; v |= (d & 31) << b; b += 5; } while (d & 32); v = v & 1 ? -(v + 1) / 2 : v / 2; if (k++ & 1) { y += v; P.push(x, y); } else x += v; } R.push(P); i++; } return R; }
const trazo = s => { const p = new Path2D(); for (const P of caminos(s)) { p.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) p.lineTo(P[i], P[i + 1]); } return p; }; // sin closePath: al rellenar se cierra solo, y llamarlo miles de veces congelaba el mapa

const DIR = CIU.plano, FIN = 14, vivas = new Map(); let INDICE = null, fallos = 0; export const fallan = () => fallos;
const baja = u => fetch(DIR + u, { signal: AbortSignal.timeout?.(15000) }).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
export const prepara = () => baja('indice.json').then(j => { INDICE = Object.fromEntries(Object.entries(j).map(([z, a]) => [z, new Set(a)])); });
// el trozo más detallado que tenemos para ese hueco: si no hay, el de más arriba
function trozo(z, x, y) { let d = Math.min(z, FIN); x >>= z - d; y >>= z - d; while (d > 0 && !INDICE[d]?.has(`${x}-${y}`)) { d--; x >>= 1; y >>= 1; } return { z: d, x, y, k: `${d}/${x}-${y}` }; }
function carga(k) { let t = vivas.get(k); if (t) { vivas.delete(k); vivas.set(k, t); return t; } t = { p: {}, d: null }; t.va = baja(k + '.json').then(d => { t.d = d; return t; }, e => { vivas.delete(k); fallos++; throw e; }); vivas.set(k, t); if (vivas.size > 90) vivas.delete(vivas.keys().next().value); return t; }

const EXP = (z, P) => { if (z <= P[0]) return P[1]; for (let i = 2; i < P.length; i += 2) if (z <= P[i]) { const a = P[i - 2], f = (1.5 ** (z - a) - 1) / (1.5 ** (P[i] - a) - 1); return P[i - 1] + (P[i + 1] - P[i - 1]) * f; } return P.at(-1); };
const MEN = [12, 0.6, 13, 1.1, 16, 7, 19, 36], MENB = [13, 1.8, 16, 9.4, 19, 40], GOR = [9, 1, 13, 3.4, 16, 12, 19, 56], GORB = [9, 1.7, 13, 5, 16, 15, 19, 60];
// clave de los datos, color, ancho según el acercamiento, desde qué acercamiento
const LINEAS = [['r', '#a6dcff', [10, 1.2, 14, 3, 18, 9], 9], ['x', '#d3d9e2', GOR, 12, [2, 2]], ['1', '#d3d9e2', MENB, 14, 0, 0.62], ['2', '#d0d6e0', MENB, 13], ['2t', '#d0d6e0', MENB, 13, 0, 1.12], ['3', '#c5ccd8', GORB, 11, 0, 0.88], ['4', '#bcc4d2', GORB, 9], ['5', '#b3bccc', GORB, 7],
  ['f', '#ffffff', [14, 0.7, 17, 3, 19, 6], 14], ['q', '#ffffff', [14, 1.6, 17, 8, 19, 26], 14], ['1', '#ffffff', MEN, 14, 0, 0.62], ['2', '#ffffff', MEN, 12], ['2t', '#ffffff', MEN, 12, 0, 1.12], ['3', '#ffffff', GOR, 10, 0, 0.88], ['4', '#ffffff', GOR, 9], ['5', '#ffffff', GOR, 7], ['t', '#aeb5c1', [11, 0.7, 16, 2.2], 11]];
async function dibuja(cv, z, x, y, lado) {
  const g = trozo(z, x, y), t = carga(g.k), casas = z >= 15 && g.z === FIN ? carga(g.k + 'e').va.catch(() => null) : null; await t.va; const c = await casas;
  const e = Math.min(2, devicePixelRatio || 1), ctx = cv.getContext('2d'); cv.width = cv.height = lado * e; if (!ctx) throw new Error('lienzo');
  const q = 2 ** (z - g.z), k = lado * e * q / 4096, dx = (x - g.x * q) * lado * e, dy = (y - g.y * q) * lado * e; ctx.fillStyle = '#e6e9ee'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(k, 0, 0, k, -dx, -dy); ctx.lineCap = ctx.lineJoin = 'round';
  const de = (T, n) => T.d[n] && (T.p[n] ||= trazo(T.d[n]));
  for (const [n, color] of [['g', '#d8e8da'], ['p', '#cfe5d2'], ['a', '#a6dcff']]) { const p = de(t, n); if (p) { ctx.fillStyle = color; ctx.fill(p, 'evenodd'); } }
  if (c) { const p = de(c, 'e'); if (p) { ctx.fillStyle = '#d9dee6'; ctx.fill(p, 'evenodd'); } }
  for (const [n, color, w, min, raya, f = 1] of LINEAS) { if (z < min) continue; const p = de(t, n); if (!p) continue; const a = EXP(z, w) * f * e / k; ctx.setLineDash(raya ? raya.map(v => v * a) : []); ctx.strokeStyle = color; ctx.lineWidth = a; ctx.stroke(p); }
}
// Un trozo quieto alrededor de un punto, solo en blanco: la cabecera de cada ficha pone debajo su color
export async function recorte(cv, [la, lo], z = 15) {
  if (!INDICE) await prepara(); const w = cv.clientWidth, h = cv.clientHeight, e = Math.min(2, devicePixelRatio || 1), ctx = cv.getContext('2d'), n = 2 ** z, L1 = 512, r = la * Math.PI / 180; if (!w || !ctx) return; cv.width = w * e; cv.height = h * e;
  const cx = (lo + 180) / 360 * n, cy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n, x0 = Math.floor(cx - w / 2 / L1), x1 = Math.floor(cx + w / 2 / L1), y0 = Math.floor(cy - h / 2 / L1), y1 = Math.floor(cy + h / 2 / L1);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const g = trozo(z, x, y), t = carga(g.k), c = g.z === FIN ? await carga(g.k + 'e').va.catch(() => null) : null; try { await t.va; } catch { continue; } if (!cv.isConnected) return;
    const q = 2 ** (z - g.z), k = L1 * e * q / 4096, px = ((x - cx) * L1 + w / 2) * e, py = ((y - cy) * L1 + h / 2) * e, de = (T, m) => T?.d[m] && (T.p[m] ||= trazo(T.d[m])); ctx.save(); ctx.beginPath(); ctx.rect(Math.floor(px), Math.floor(py), Math.ceil(L1 * e) + 1, Math.ceil(L1 * e) + 1); ctx.clip(); ctx.setTransform(k, 0, 0, k, px - (x - g.x * q) * L1 * e, py - (y - g.y * q) * L1 * e); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(255,255,255,.22)'; for (const m of ['g', 'p', 'a']) { const p = de(t, m); if (p) ctx.fill(p, 'evenodd'); } const p = de(c, 'e'); if (p) { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(p, 'evenodd'); }
    ctx.strokeStyle = '#fff'; for (const [m, , a, min, , f = 1] of LINEAS.slice(8)) { const p = m !== 't' && z >= min && de(t, m); if (!p) continue; ctx.lineWidth = EXP(z, a) * f * e / k; ctx.stroke(p); } ctx.restore(); }
}
const LADO = 512;
export const Calles = L.GridLayer.extend({ options: { tileSize: LADO, minZoom: 1, maxZoom: 20, keepBuffer: 1, updateWhenIdle: false, updateWhenZooming: false }, createTile(c, listo) { const cv = document.createElement('canvas'); cv.style.width = cv.style.height = LADO + 'px'; dibuja(cv, c.z - 1, c.x, c.y, LADO).then(() => { listo(null, cv); this.fire('hecho'); }, e => { listo(e, cv); this.fire('falla'); }); return cv; },
  // si el móvil ha tirado algún trozo para ahorrar memoria, se dibuja otra vez
  repasa() { for (const k in this._tiles) { const t = this._tiles[k], cv = t.el; if (t.loaded && cv.width && cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data[3] === 0) dibuja(cv, t.coords.z - 1, t.coords.x, t.coords.y, LADO).then(() => { cv.classList.add('leaflet-tile-loaded'); cv.style.opacity = 1; this.fire('hecho'); }, () => this.fire('falla')); } },
});

// los nombres van en un lienzo aparte, para que ninguno quede cortado ni pise a otro
export const Rotulos = L.Renderer.extend({
  options: { padding: 0.35, pane: 'rotulos' },
  onAdd() { this._layers = {}; L.Renderer.prototype.onAdd.call(this); }, _updatePaths() {}, _initContainer() { this._container = document.createElement('canvas'); }, _destroyContainer() { this._container.remove(); delete this._container; },
  pronto() { clearTimeout(this._t); this._t = setTimeout(() => this._map && !this._map._animatingZoom && this._pinta(), 70); },
  _update() { if (this._map._animatingZoom && this._bounds) return; L.Renderer.prototype._update.call(this); const b = this._bounds, s = b.getSize(), e = Math.min(2, devicePixelRatio || 1), c = this._container; L.DomUtil.setPosition(c, b.min); c.width = e * s.x; c.height = e * s.y; c.style.width = s.x + 'px'; c.style.height = s.y + 'px'; this._pinta(); },
  _pinta() {
    const m = this._map, b = this._bounds, c = this._container, ctx = c.getContext('2d'), e = c.width / Math.max(1, b.getSize().x), Z = m.getZoom(), z = Z - 1, o = m.getPixelOrigin(), dz = Math.max(0, Math.min(FIN, Math.round(z))), W = 256 * 2 ** Z, n = 2 ** dz; if (!INDICE || !c.width) return;
    ctx.setTransform(e, 0, 0, e, -b.min.x * e, -b.min.y * e); ctx.clearRect(b.min.x, b.min.y, b.getSize().x, b.getSize().y); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const K = new Map(), a = b.min.add(o), f = b.max.add(o); for (let x = Math.floor(a.x / W * n); x <= Math.floor(f.x / W * n); x++) for (let y = Math.floor(a.y / W * n); y <= Math.floor(f.y / W * n); y++) { const g = trozo(dz, x, y), t = vivas.get(g.k); if (t?.d) K.set(g.k, [g, t]); }
    const cajas = [], cabe = (x, y, w, h) => { if (cajas.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2)) return false; cajas.push([x, y, w, h]); return true; };
    const letra = (peso, px) => { ctx.font = `${peso} ${px}px Archivo, "Helvetica Neue", Arial, sans-serif`; }, pon = (s, x, y, color, h = 3.4) => { ctx.lineWidth = h; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y); };
    const P = [], M = [], C = []; for (const [g, t] of K.values()) { const kx = W / 2 ** g.z, ox = g.x * kx - o.x, oy = g.y * kx - o.y, q = kx / 4096; for (const [s, x, y, k] of t.d.z || []) P.push([k, rot(s), ox + x * q, oy + y * q]); if (z >= 14.4) for (const [s, x, y, k] of t.d.m || []) M.push([k, rot(s), ox + x * q, oy + y * q]); if (z >= 13.4) for (const r of t.d.n || []) if (r[1] > 1 || z >= 14.3) C.push([r, ox, oy, q]); }
    // barrios y pueblos: ciudad, pueblo, aldea, distrito, barrio
    const VE = [[0, 12.4], [8.5, 14.5], [10.5, 15], [11, 14.6], [12.6, 16], [13.6, 16.2]]; P.sort((a, b) => a[0] - b[0]); for (const [k, s, x, y] of P) { if (z < VE[k][0] || z > VE[k][1]) continue; const px = k === 0 ? 17 : k < 4 ? 13.5 : 12.5; letra(800, px); const T = s.length > 14 && s.includes(' ') ? parte(s) : [s], w = Math.max(...T.map(r => ctx.measureText(r).width)); if (!cabe(x, y, w + 16, T.length * px * 1.1 + 10)) continue; T.forEach((r, i) => pon(r, x, y + (i - (T.length - 1) / 2) * px * 1.12, '#14161c', 4)); }
    M.sort((a, b) => a[0] - b[0]); const yaM = new Set(); letra(700, 11.5); for (const [, s, x, y] of M) { if (yaM.has(s)) continue; const w = ctx.measureText(s).width; if (!cabe(x, y + 5, w + 12, 28)) continue; yaM.add(s); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 5.5, y - 5.5, 11, 11); ctx.fillStyle = '#1f4fd8'; ctx.fillRect(x - 4, y - 4, 8, 8); pon(s, x, y + 13, '#1f4fd8'); }
    // calles: el nombre sigue la calle, en su tramo más recto
    const ya = {}; C.sort((a, b) => b[0][1] - a[0][1]); for (const [r, ox, oy, q] of C) { const px = Math.min(14, 10.5 + (z - 14) * 0.9) + (r[1] > 1 ? 1 : 0); letra(r[1] > 1 ? 650 : 520, px); const w = ctx.measureText(r[0]).width; r[3] ||= caminos(r[2]);
      for (const S of r[3]) { const D = [0]; for (let i = 2; i < S.length; i += 2) D.push(D.at(-1) + Math.hypot(S[i] - S[i - 2], S[i + 1] - S[i - 1]) * q); const l = D.at(-1); if (l < w + 14) continue; const en = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const f = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [ox + (S[i * 2 - 2] + (S[i * 2] - S[i * 2 - 2]) * f) * q, oy + (S[i * 2 - 1] + (S[i * 2 + 1] - S[i * 2 - 1]) * f) * q]; };
        const v = Math.max(1, Math.round(l / 420)); for (let i = 0; i < v; i++) { let mejor = null; for (const s of [0, -0.2, 0.2, -0.36, 0.36]) { const d = Math.min(l - w / 2 - 4, Math.max(w / 2 + 4, l * (i + 0.5 + s) / v)), A = en(d - w / 2), B = en(d + w / 2), M2 = en(d), dr = Math.abs((B[0] - A[0]) * (A[1] - M2[1]) - (A[0] - M2[0]) * (B[1] - A[1])) / (Math.hypot(B[0] - A[0], B[1] - A[1]) || 1), rec = Math.hypot(B[0] - A[0], B[1] - A[1]) / w; if (dr < 4 && rec > 0.96 && (!mejor || dr < mejor.dr)) { mejor = { dr, A, B }; if (dr < 1.2) break; } }
          if (!mejor) continue; const { A, B } = mejor, x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2; if (x < b.min.x || y < b.min.y || x > b.max.x || y > b.max.y || ya[r[0]]?.some(p => Math.hypot(p[0] - x, p[1] - y) < 300)) continue; let an = Math.atan2(B[1] - A[1], B[0] - A[0]); if (an > Math.PI / 2) an -= Math.PI; else if (an < -Math.PI / 2) an += Math.PI; const cw = Math.abs(Math.cos(an)) * w + Math.abs(Math.sin(an)) * px + 4, ch = Math.abs(Math.sin(an)) * w + Math.abs(Math.cos(an)) * px + 4; if (!cabe(x, y, cw, ch)) continue; (ya[r[0]] ||= []).push([x, y]); ctx.save(); ctx.translate(x, y); ctx.rotate(an); pon(r[0], 0, 0.5, '#465063', 3); ctx.restore(); } } }
  },
});
const parte = s => { const p = s.split(' '); let m = [s], d = 99; for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), x = Math.abs(a.length - b.length); if (x < d) { d = x; m = [a, b]; } } return m; };
export { L };
