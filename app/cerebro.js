// El motor que recomienda y aprende. Funciona entero en el móvil: ni la frase ni los gustos salen de él.
// Entiende: lo hace la red neuronal de ia.js, en español, en croata y en inglés. De una frase salen los rasgos que se piden, los que no, la clase de sitio y su significado entero.
// Aprende: cada sitio tiene hasta 48 rasgos (tranquilo, castizo, con vistas...). Lo que guardáis, puntuáis y abrís inclina los vuestros, y con el tiempo se va olvidando.
import { creaIA } from './ia.js';
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
// Cuánto encaja un sitio con lo entendido. Q: rasgos del sitio, de 0 a 1
export function encaja(E, Q, tipo) { if (!E.v) { const a = E.si.map(x => x > 0.12 ? x : 0), b = E.no.map(x => x > 0.25 ? x : 0), n = Math.max(Math.hypot(...a), 0.3), c = Math.max(...E.ti, 0.35); E.v = { w: a.map((x, i) => (x - 0.7 * b[i]) / n), t: Object.fromEntries(E.TI.map((x, i) => [x, 0.55 * E.ti[i] / c])) }; } let s = E.v.t[tipo] || 0; if (Q) for (let i = 0; i < Q.length; i++) s += E.v.w[i] * Q[i]; return s; }
export const abreRasgos = J => { const n = J.rasgos.length, R = new Map(); for (const id in J.r) { const v = new Float32Array(n), s = J.r[id]; for (let i = 0; i < s.length; i += 2) v[AZ.indexOf(s[i])] = +s[i + 1] / 3; R.set(id, v); } return R; };
// Lo que contaron en el cuestionario, dicho en rasgos
const DICHO = { pareja: { romantico: 2, acogedor: 1 }, amigos: { grupo: 2, animado: 2 }, ninos: { ninos: 3 }, solo: { solo: 2, tranquilo: 1 }, cafes: { cafe: 3, acogedor: 1 }, dulces: { dulce: 3 }, comer: { contundente: 1, carne: 1 }, copas: { coctel: 2, noche: 2, vino: 1 }, ropa: { moda: 3 }, zapatos: { moda: 2 }, relojes: { coleccion: 1, lujo: 1 }, belleza: { regalo: 1, bonito: 1 }, friki: { friki: 3, coleccion: 1 }, regalos: { regalo: 2, artesano: 1 }, museos: { arte: 3, aprender: 1 }, fotos: { vistas: 3, bonito: 1 }, unico: { raro: 2, wow: 2 }, siglo: { historia: 3, castizo: 2 }, escondido: { secreto: 3 }, lujo: { lujo: 2, elegante: 3 }, nuevo: { moderno: 2 }, barato: { barato: 3 }, capricho: { lujo: 2, elegante: 1 } };
const RIVAL = ['lujo barato', 'tranquilo animado', 'moderno castizo', 'rapido largo', 'manana noche', 'grupo solo', 'relax aventura'].map(x => x.split(' ')); // no se dicen los dos a la vez
const VIDA = 45; // días en que un gusto pierde la mitad
export function creaCerebro({ li, ciudad = 'madrid', D, hoy, mem, guarda, FAV, VIS, VAL, pf, nombres }) {
  const IA = creaIA({ ciudad, li }), M = IA.mente, enc = (E, p) => encaja(E, R.get(p.id), p.t) + IA.extra(E, p.id); let R = new Map(), K = [], med, des, U = null, G = { m: {}, n: 0, f: '' }; const g0 = mem?.(); if (g0 && typeof g0 === 'object' && g0.m && typeof g0.m === 'object') { G.f = /^\d{4}-\d\d-\d\d$/.test(g0.f) ? g0.f : ''; G.n = Math.min(400, Math.max(0, +g0.n || 0)); for (const k in g0.m) if (Number.isFinite(+g0.m[k])) G.m[k] = Math.max(-9, Math.min(9, +g0.m[k])); }
  const dias = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / 864e5) || 0, zDe = new Map(), z = id => { let v = zDe.get(id); if (v === undefined) { const x = R.get(id); zDe.set(id, v = x ? x.map((y, i) => Math.max(-1.5, Math.min(2.5, (y - med[i]) / des[i]))) : null); } return v; };
  function abre(J) { K = J.rasgos; R = abreRasgos(J); const n = R.size || 1; med = new Float32Array(K.length); des = new Float32Array(K.length); for (const v of R.values()) v.forEach((x, i) => { med[i] += x / n; }); for (const v of R.values()) v.forEach((x, i) => { des[i] += (x - med[i]) ** 2 / n; }); des = des.map(x => Math.sqrt(x) + 0.12); zDe.clear(); U = null; }
  // los gustos de ahora: guardados, notas, cuestionario y lo que han ido tocando
  function gustos() { if (U) return U; const u = new Float32Array(K.length), ty = {}; let n = 0; const mas = (id, w) => { const v = z(id), p = D().find(p => p.id === id); if (!v || !p) return; v.forEach((x, i) => { u[i] += x * w; }); ty[p.t] = (ty[p.t] || 0) + w; n += Math.abs(w); }; for (const id of FAV) mas(id, 1); for (const id of VIS) mas(id, { 1: -1.6, 2: 0.4, 3: 1.6 }[VAL[id]] ?? 0.2);
    const f = pf?.(); if (f && !f.no) for (const o of [f.con, f.gusta, f.estilo, f.pr].flat()) if (DICHO[o]) { for (const k in DICHO[o]) { const i = K.indexOf(k); if (i >= 0) u[i] += DICHO[o][k] * 0.7; } n += 0.7; }
    const q = G.f ? 0.5 ** (dias(G.f, hoy()) / VIDA) : 1; for (const k in G.m) { const i = K.indexOf(k); if (i >= 0) u[i] += G.m[k] * q; } n += G.n * q; return U = { u, ty, m: Math.hypot(...u) || 1, c: 1 - Math.exp(-n / 2.5) }; }
  const toca = () => { U = null; };
  function apunta(f, n) { const h = hoy(), q = G.f ? 0.5 ** (dias(G.f, h) / VIDA) : 1; for (const k in G.m) { G.m[k] *= q; if (Math.abs(G.m[k]) < 0.05) delete G.m[k]; } f((k, x) => { G.m[k] = Math.max(-9, Math.min(9, (G.m[k] || 0) + x)); }); G.n = Math.min(400, G.n * q + n); G.f = h; toca(); guarda({ m: Object.fromEntries(Object.entries(G.m).map(([k, v]) => [k, +v.toFixed(2)])), n: +G.n.toFixed(2), f: h }); }
  // Lo que falta para que la mente esté lista. Si no hay red, se sigue sin ella
  let voz = null; const trae = () => voz ||= M.carga(li).then(() => true, () => { voz = null; return false; });
  const API = {
    abre, trae, toca, get lista() { return M.listo && !!voz; }, get hay() { return R.size > 0; },
    entiende(q) { try { return M.piensa(q, li); } catch { return null; } },
    conoce: w => M.conoce(w, li), encaja: enc, ia: IA,
    // de más a menos encaje, y a igualdad, lo que diga la nota de fuera
    elige(E, L, nota = () => 0) { let mx = 0; const X = L.map(p => { const e = enc(E, p); if (e > mx) mx = e; return [p, e]; }); return X.map(([p, e]) => { p.en = mx > 0 ? e / mx : 0; return [p, p.en * 100 + nota(p)]; }).sort((a, b) => b[1] - a[1]).map(x => x[0]); },
    gusto(p) { if (!R.size) return 0; const { u, ty, m, c } = gustos(), v = z(p.id); if (!v || c < 0.02) return 0; let s = 0, n = 0; v.forEach((x, i) => { s += x * u[i]; n += x * x; }); return Math.max(-24, Math.min(24, (34 * s / (m * (Math.sqrt(n) || 1)) + 5 * Math.tanh((ty[p.t] || 0) / 2)) * c)); },
    // por qué se propone: los dos rasgos que más suman
    porque(p) { if (!R.size) return []; const { u, c } = gustos(), v = z(p.id), x = R.get(p.id); if (!v || c < 0.15) return []; return [...v].map((y, i) => [y * u[i], i]).filter(([s, i]) => s > 0.8 && u[i] > 0 && x[i] > 0.6).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => nombres[K[i]]).filter(Boolean); },
    // lo entendido, en palabras
    dicho(E) { const op = (V, i) => RIVAL.some(([a, b]) => (E.K[i] === a && V[E.K.indexOf(b)] >= V[i]) || (E.K[i] === b && V[E.K.indexOf(a)] > V[i])), f = (V, m) => [...V].map((x, i) => [x, i]).filter(x => x[0] > m && !op(V, x[1])).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => nombres[E.K[i]]).filter(Boolean); const no = f(E.no, 0.4); return { si: f(E.si, 0.3).filter(x => !no.includes(x)), no }; },
    parecido(a, b) { const x = z(a.id), y = z(b.id); if (!x || !y) return 0; let s = 0, n = 0, m = 0; for (let i = 0; i < x.length; i++) { s += x[i] * y[i]; n += x[i] ** 2; m += y[i] ** 2; } return s / (Math.sqrt(n * m) || 1); },
    aprende(p, w) { const v = R.get(p.id) && z(p.id); if (v) apunta(mas => v.forEach((x, i) => { if (Math.abs(x) > 0.7) mas(K[i], x * w); }), Math.abs(w)); },
    escucha(E) { apunta(mas => { E.K.forEach((k, i) => { if (E.si[i] > 0.3) mas(k, E.si[i] * 0.5); if (E.no[i] > 0.4) mas(k, -E.no[i] * 0.5); }); }, 0.3); },
    olvida() { G = { m: {}, n: 0, f: '' }; toca(); guarda(null); },
    rasgo: (p, k) => R.get(p.id)?.[K.indexOf(k)] || 0, resumen: () => { if (!R.size) return []; const { u, c } = gustos(); return c < 0.15 ? [] : [...u].map((x, i) => [x, i]).filter(x => x[0] > 0.9).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, i]) => nombres[K[i]]).filter(Boolean); },
  }; return API;
}
