// Horarios y fechas, siempre en la hora de la ciudad
import { CIU } from './ciudad.js';
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: CIU.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const prueba = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('ahora'); // solo para pruebas: ?ahora=2027-01-06T12:00
export function ahora() {
  let f, h, m;
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(prueba || '')) { f = prueba.slice(0, 10); [h, m] = prueba.slice(11).split(':').map(Number); }
  else { const p = Object.fromEntries(FMT.formatToParts(new Date()).map(x => [x.type, x.value])); f = `${p.year}-${p.month}-${p.day}`; h = +p.hour; m = +p.minute; }
  return { f, min: h * 60 + m, dia: diaDe(f) };
}
export const diaDe = f => (new Date(f + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = lunes
const MD = new Map(); export const masDias = (f, n) => { const k = f + n; let r = MD.get(k); if (!r) { if (MD.size > 900) MD.clear(); MD.set(k, r = new Date(Date.parse(f + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)); } return r; };
export const entre = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const aMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
// "10:00-14:00, 17:00-20:30" -> [[600,840],[1020,1230]]; cerrado -> []; vacío -> null
export function tramos(s) {
  if (!s) return null; if (s === 'cerrado') return [];
  return s.split(',').map(x => { const [a, b] = x.trim().split('-').map(aMin); return [a, b <= a ? b + 1440 : b]; });
}
const hh = m => { m %= 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// Festivos: { fecha: nombre }. En los grandes las tiendas cierran salvo que se sepa otra cosa (p.hx)
let FEST = {}; export const ponFestivos = f => { FEST = f || {}; };
const grande = f => CIU.cierran.test(f) && !!FEST[f];
// Horario de un día concreto, contando los días especiales
export const deDia = (p, f) => p.de > f || p.un && f > p.un ? 'cerrado' : p.hx?.[f] ?? p.h?.[diaDe(f)];
// Estado de un sitio ahora: {e:'abierto'|'pronto'|'cerrado'|'siempre'|'nose', hasta, abre, en}
export function estado(p, A) {
  if (p.un && A.f > p.un) return { e: 'cerrado' };
  if (p.de > A.f) { const t = tramos(deDia(p, p.de)); return { e: 'cerrado', hoy: true, de: p.de, ...(t?.length ? { en: entre(A.f, p.de), f: p.de, d: diaDe(p.de), abre: hh(t[0][0]) } : {}) }; } // aún no ha empezado
  const H0 = p.h; if (!H0?.some(Boolean) && !p.hx?.[A.f]) return { e: 'nose' }; if (H0?.every(x => x === '00:00-24:00') && !p.hx) return { e: 'siempre' };
  const visp = /-12-(24|31)$/.test(A.f) && p.hx?.[A.f] === undefined, [tC, tA] = p.k === 'spot' ? [840, 900] : [1020, 1080], fest = !!FEST[A.f] && p.hx?.[A.f] === undefined; // Nochebuena y Nochevieja: por la tarde nada es seguro, y los museos cierran antes
  if (fest && grande(A.f) && p.k === 'shop') return { e: 'nose', fest }; const vt = visp && p.k === 'shop'; // las tiendas cierran antes en Nochebuena y Nochevieja
  const fa = masDias(A.f, -1), ayD = p.hx?.[fa] === undefined && (/-12-(24|31)$/.test(fa) || !!FEST[fa]);
  const de = i => tramos(deDia(p, masDias(A.f, i))); // cada fecha con sus días especiales, también dentro de semanas
  const sigue = b => { let q = b; const m = b > 1440 && (de(1) || []).find(([a, z]) => a <= b - 1440 && z > b - 1440); if (m) q = 1440 + m[1]; for (let i = 1; q % 1440 === 0 && i < 7; i++) { const s = (de(i) || [])[0]; if (!s || s[0] !== 0) break; q = i * 1440 + s[1]; } return q; }; // abierto de un día para otro
  const ay = de(-1) || [], hoy = de(0);
  for (const [, b] of ay) if (b > 1440 && A.min < b - 1440 && !hoy?.some(([a, z]) => A.min >= a && z > b - 1440)) return { e: 'abierto', hasta: hh(b), q: b - 1440 - A.min, fest: ayD, visp: ayD && /-12-(24|31)$/.test(fa) };
  if (hoy) { if (vt && A.min >= 1140 && hoy.some(([a, b]) => A.min < b)) return { e: 'nose', fest: true, visp };
    for (const [a, b] of hoy) if (A.min >= a && A.min < b) { const c = sigue(b); return { e: 'abierto', hasta: hh(c), q: c - A.min, noche: c !== b, fest: fest || visp && A.min >= tC, visp }; }
    const s = hoy.find(([a]) => a > A.min); if (s) return { e: 'pronto', abre: hh(s[0]), q: s[0] - A.min, fest: fest || visp && s[0] >= tA, visp };
  } else return { e: 'nose' };
  for (let i = 1; i < (p.hx ? 60 : 8); i++) { const f = masDias(A.f, i); if (p.un && f > p.un) break; if (grande(f) && p.k === 'shop' && p.hx?.[f] === undefined) continue; const t = de(i); if (t === null) return { e: 'cerrado', hoy: !hoy.length }; if (t.length) return { e: 'cerrado', hoy: !hoy.length, en: i, f, d: (A.dia + i) % 7, abre: hh(t[0][0]), festM: !!FEST[f] && p.hx?.[f] === undefined }; }
  return { e: 'cerrado', hoy: !hoy.length };
}
// Los datos llegan de un archivo y acaban en la página: aquí pierden cualquier carácter que pueda pasar por código
const MALO = /[<>`\\\u200b-\u200f\u202a-\u202e\u2060-\u2069]/; // si el archivo no trae nada raro no hace falta repasarlo texto a texto
export const limpio = s => !MALO.test(s) ? JSON.parse(s) : JSON.parse(s, (k, v) => typeof v === 'string' ? v.replace(/[<>"`\\\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '') : v);
export const deLey = (u, web) => { try { const x = new URL(u); return (x.protocol === 'https:' || web && x.protocol === 'http:') && !x.username && !x.password ? x.href.replace(/["'<>]/g, '') : ''; } catch { return ''; } };
