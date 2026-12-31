// Cuándo ir a cada sitio: el mejor día y la mejor hora, y si ahora mismo es un buen momento.
// cu = { d: días (0 es lunes; vacío, cualquiera), a, b: de qué hora a qué hora, t: por qué, n: cuándo no, p: con cuánto tiempo reservar, k: de dónde sale (o oficial, r reseñas, p prensa, e cálculo nuestro), sol: al atardecer }
import { deDia, tramos, masDias, diaDe, estado } from './horas.js';
import { CIU, desfase } from './ciudad.js';
const min = h => +h.slice(0, 2) * 60 + +h.slice(3, 5), LV = [0, 1, 2, 3], ENT = [1, 2, 3], TODOS = [];
// Lo que suele ir bien a cada clase de sitio cuando no hay nada mejor. Es un cálculo, y así se dice
const GEN = [
  [['cafe', 'brunch', 'matcha'], LV.concat(4), '09:30', '11:30', 'gCafe'], [['pasteleria'], TODOS, '09:30', '11:30', 'gDulce'], [['helado'], LV.concat(4), '16:30', '18:30', 'gHelado'], [['restaurante', 'asiatico', 'espanola', 'pizza', 'hamburguesa'], LV, '13:15', '14:15', 'gComer'], [['callejera'], LV.concat(4), '12:30', '13:45', 'gRapido'], [['mercado'], [1, 2, 3, 4], '11:00', '13:00', 'gMercado'],
  [['copas'], [2, 3], '19:30', '21:30', 'gCopas'], [['museo', 'experiencia'], ENT.concat(4), '10:00', '12:00', 'gMuseo'], [['evento'], LV, '', '', 'gEvento'], [['fotos', 'secreto', 'parque'], LV.concat(4), '10:00', '12:00', 'gFuera'], [['centro', 'ropa', 'vintage', 'streetwear', 'zapatos', 'relojes', 'joyas', 'perfume', 'bolsas', 'friki', 'gadgets', 'regalos', 'libros', 'montana', 'belleza'], ENT, '11:00', '13:00', 'gTienda']];
const DE = {}; for (const [T, d, a, b, k] of GEN) for (const t of T) DE[t] = { d, a, b, g: k, k: 'e' };
DE.mirador = { d: LV, a: '', b: '', g: 'gVistas', k: 'e', sol: 1 };
export const cuDe = p => p.cu || DE[p.t] || null;
// A qué hora se pone el sol en la ciudad un día (minutos desde medianoche, con el cambio de hora). Error de un par de minutos
export function ocaso(f, ll = CIU.ll) {
  const d0 = new Date(f + 'T12:00:00Z'), n = Math.round((d0 - Date.UTC(d0.getUTCFullYear(), 0, 1, 12)) / 864e5) + 1, R = Math.PI / 180, g = 2 * Math.PI / 365 * (n - 1 + 0.25), eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)), de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * R) / (Math.cos(ll[0] * R) * Math.cos(de)) - Math.tan(ll[0] * R) * Math.tan(de)) / R, utc = 720 - 4 * (ll[1] - ha) - eq, z = desfase(d0); return Math.round(utc + z * 60); }
// La franja buena de un día concreto: [desde, hasta] en minutos, o null si ese día no toca
export function franja(p, f) { const c = cuDe(p); if (!c) return null; const dia = diaDe(f); if (c.d?.length && !c.d.includes(dia)) return null; let a, b; if (c.sol) { const o = ocaso(f); a = o - 50; b = o + 15; } else if (c.a && c.b) { a = min(c.a); b = min(c.b); if (b <= a) b += 1440; } else return null;
  const H = tramos(deDia(p, f)); if (H?.length) { const x = H.find(([x0, x1]) => a < x1 - 10 && b > x0); if (!x) return null; a = Math.max(a, x[0]); b = Math.min(b, x[1]); } else if (deDia(p, f) === 'cerrado') return null; return b - a < 10 ? null : [a, b]; }
// ¿Es buen momento? Solo si está abierto y hay un dato propio del sitio, no el cálculo general
export const buen = (p, A) => { if (!p.cu) return false; const x = franja(p, A.f); if (!x || A.min < x[0] || A.min > x[1] - 5) return false; const e = estado(p, A); return (e.e === 'abierto' || e.e === 'siempre') && !e.fest; };
// El próximo rato bueno, desde el momento A: { f, a, b, n: dentro de cuántos días, ya }
export function proximo(p, A) { for (let i = 0; i < 12; i++) { const f = masDias(A.f, i); if (p.un && f > p.un) return null; const x = franja(p, f); if (!x) continue; if (i === 0 && A.min > x[1] - 20) continue; if (estado(p, { f, min: x[0] + 5, dia: diaDe(f) }).fest) continue; return { f, a: x[0], b: x[1], n: i, ya: i === 0 && A.min >= x[0] }; } return null; }
// ---------- a la vista ----------
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function creaCuando({ T, t, li, esc, tx, fecha }) {
  const dia = (A, f, n) => n === 0 ? T.hoyM[li][0].toLowerCase() : n === 1 ? T.hoyM[li][1].toLowerCase() : n < 7 ? T.diasA[li][diaDe(f)] : ['el ', '', 'on '][li] + fecha(f);
  const rato = (p, A) => { const x = proximo(p, A); return !x ? '' : x.ya ? t('cuHas', { b: hm(x.b) }) : t('cuDe', { d: dia(A, x.f, x.n), a: hm(x.a), b: hm(x.b) }); };
  // La semana en siete columnas: la franja oscura es cuando abre y la encendida, cuando conviene ir (de 8:00 a 2:00)
  const semana = (p, A) => { let c0 = null; const y = m => (Math.max(0, Math.min(1080, m - 480)) / 1080 * 64).toFixed(1); let s = '';
    for (let i = 0; i < 7; i++) { const f = masDias(A.f, i), w = franja(p, f), X = 26 + i * 28, H = tramos(deDia(p, f)) || []; c0 ||= w; s += `<rect class="cuF" x="${X}" y="0" width="24" height="64"/>${H.map(([a, b]) => `<rect class="cuA" x="${X}" y="${y(a)}" width="24" height="${Math.max(0, y(b) - y(a)).toFixed(1)}"/>`).join('')}${w ? `<rect class="cuB" x="${X}" y="${y(w[0])}" width="24" height="${Math.max(3, y(w[1]) - y(w[0])).toFixed(1)}"/>` : ''}<text x="${X + 12}" y="78"${i ? '' : ' class="hoy"'}>${T.diaL[li][diaDe(f)]}</text>`; }
    return `<svg class="cuS" viewBox="0 0 222 82" role="img" aria-label="${t('cuSem')}">${[12, 16, 20].map(h => `<text class="cuX" x="20" y="${(+y(h * 60) + 3).toFixed(1)}">${h}:00</text><path class="cuR" d="M24 ${y(h * 60)}H222"/>`).join('')}${s}</svg><p class="cuL" aria-hidden="true"><i class="cuA"></i>${t('cuA')} <i class="cuB"></i>${t('cuB')}${c0 ? `, ${hm(c0[0])} a ${hm(c0[1])}`.replace(' a ', [' a ', ' do ', ' to '][li]) : ''}</p>`; };
  const panel = (p, A) => { const c = cuDe(p); if (!c || p.un && p.un < A.f) return ''; const x = proximo(p, A), sol = c.sol && ocaso(A.f), G = c.g && T.cuG[c.g]; if (G && !c.t && c.a && !x) return ''; const mejor = tx(c.t) || G?.[li] || '', no = tx(c.n) || G?.[li + 3] || '';
    return `<section class="cua"><h3>${t('cuH')}</h3>${x ? `<p class="cuT${x.ya ? ' ya' : ''}">${x.ya ? t('cuYa', { b: hm(x.b) }) : t('cuPr', { d: dia(A, x.f, x.n), a: hm(x.a), b: hm(x.b) })}</p>` : ''}${mejor ? `<p>${esc(mejor.replace(/\.$/, ''))}.</p>` : ''}${x ? semana(p, A) : ''}
    ${sol ? `<p><b>${t('cuSo')}</b> ${t('cuSol', { h: hm(sol) })}</p>` : ''}${no ? `<p><b>${t('cuNo')}</b> ${esc(no.replace(/\.$/, '').replace(/^([^:]{2,40}): /, (_, a) => (li === 2 ? a : a[0].toLowerCase() + a.slice(1)) + ', '))}.</p>` : ''}${c.p ? `<p><b>${t('cuRe')}</b> ${esc(tx(c.p).replace(/\.$/, ''))}.</p>` : ''}<p class="nota">${t('cuK' + c.k)}</p></section>`; };
  return { panel, rato };
}
