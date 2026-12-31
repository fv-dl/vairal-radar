// Pip contra Nuska: cada uno propone un sitio de la lista que se está viendo. Pip tira a lo barato y divertido; Nuska, a lo elegante.
const DE = { p: new Set(['callejera', 'pasteleria', 'helado', 'mercado', 'friki', 'gadgets', 'fotos', 'secreto', 'parque', 'vintage', 'streetwear', 'hamburguesa', 'asiatico', 'libros', 'cafe', 'pizza', 'montana', 'mirador']), n: new Set(['joyas', 'relojes', 'bolsas', 'perfume', 'belleza', 'restaurante', 'copas', 'museo', 'ropa', 'zapatos', 'experiencia', 'brunch', 'matcha', 'espanola', 'regalos', 'evento']) };
export const deQuien = p => (p.pr >= 3 || (p.dif?.[0] ?? 0) >= 3 || (DE.n.has(p.t) && !(p.pr === 1))) ? 'n' : 'p';
import { DE as DE_ } from './arte.js';
export function elige(L, q, { abierto, gusto, visto, vuelta = 0, menos }) {
  const nota = p => (p.esp?.[0] ?? 1) * 16 + (p.vx ?? 26) * 0.22 + (abierto(p) ? 26 : 0) + (gusto?.(p) || 0) - (visto(p.id) ? 40 : 0) - Math.min(40, p.m / 90) + (DE[q].has(p.t) ? 14 : 0) + (q === 'n' ? (p.pr >= 3 ? 18 : p.pr === 1 ? -18 : 0) + ((p.dif?.[0] ?? 0) >= 3 ? 8 : 0) : (p.pr >= 3 ? -24 : p.pr === 1 ? 12 : 0));
  const Y = L.filter(p => p.id !== menos).map(p => [nota(p), p]).sort((a, b) => b[0] - a[0]); return Y.length ? Y[vuelta % Math.min(Y.length, 12)][1] : null;
}
// ---------- Pip y Nuska se mueven ----------
// Cada movimiento es una tira de fotogramas del mismo muñeco. Con otro traje no hay tira y Pip da saltitos.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIRA = { 'pip-anda': 8, 'pip-saluda': 4, 'pip-vuelta': 12, 'pip-vuela': 4, 'nus-anda': 8, 'nus-saluda': 3, 'nus-gafas': 4, 'nus-vuelta': 12 }, traidas = {};
const trae = n => traidas[n] ||= (() => { const i = new Image(); i.src = `app/img/${DE_('a-' + n)}/a-${n}.webp`; return i.decode().then(() => n, e => { delete traidas[n]; throw e; }); })();
const quien = e => e.classList.contains('nus') ? 'nus' : 'pip', conTira = e => quien(e) === 'nus' ? !!e.querySelector('[src*="nus-calma"], [src*="nus-bolsas"]') : !!e.querySelector('[src*="/pip-"]');
// F: orden de los fotogramas. ms: lo que dura cada uno
async function tira(e, n, F, ms, { espejo, veces = 1 } = {}) {
  if (!e || quieto() || !conTira(e)) return; const yo = e.turno = (e.turno || 0) + 1, t0 = performance.now(), k = `${quien(e)}-${n}`, N = TIRA[k], total = F.length * ms * veces; try { await trae(k); } catch { return; } const queda = total - (performance.now() - t0); if (!e.isConnected || e.turno !== yo || queda < ms) return;
  const c = document.createElement('span'), i = new Image(); i.src = `app/img/${DE_('a-' + k)}/a-${k}.webp`; await i.decode().catch(() => {}); if (!e.isConnected || e.turno !== yo) return; e.querySelector('.an')?.remove(); c.className = 'an'; i.alt = ''; i.style.width = N * 100 + '%'; if (espejo) c.style.transform = 'scaleX(-1)'; c.append(i); e.append(c); e.classList.add('mov');
  const K = F.map((f, j) => ({ transform: `translateX(${-f / N * 100}%)`, offset: j / F.length, easing: 'steps(1, end)' })); K.push({ transform: `translateX(${-F.at(-1) / N * 100}%)`, offset: 1 });
  try { await i.animate(K, { duration: F.length * ms, iterations: Math.max(0.1, queda / (F.length * ms)) }).finished; } catch {} if (c.isConnected) c.remove(); if (e.turno === yo) e.classList.remove('mov');
}
const PASOS = [0, 1, 2, 3, 4, 5, 6, 7];
export const saluda = e => tira(e, 'saluda', quien(e) === 'nus' ? [0, 1, 2, 1, 0, 1, 2, 1, 0] : [0, 1, 2, 3, 2, 1, 2, 3, 2, 1, 0], 85);
const gafas = e => tira(e, 'gafas', [0, 1, 2, 3, 3, 3, 3, 3, 3, 3, 2, 1, 0], 90);
export const salta = (e, n = 1) => { if (e && !quieto()) e.animate([{ transform: 'none' }, { transform: 'scale(1.08, 0.88)', offset: 0.18 }, { transform: 'translateY(-16%) scale(0.95, 1.07)', offset: 0.5 }, { transform: 'scale(1.06, 0.92)', offset: 0.8 }, { transform: 'none' }], { duration: 480, iterations: n, easing: 'ease-in-out' }); };
const ladea = e => e.animate([{ transform: 'none' }, { transform: 'rotate(-4deg)', offset: 0.25 }, { transform: 'rotate(-4deg)', offset: 0.6 }, { transform: 'rotate(3deg)', offset: 0.8 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' });
// El chotis se baila girando sin salirse de una baldosa
export function chotis(...E) { for (const e of E) if (e) { tira(e, 'vuelta', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 80, { veces: 2 }); if (!quieto()) e.animate([{ transform: 'none' }, { transform: 'translateY(-5%)' }, { transform: 'none' }], { duration: 480, iterations: 4, easing: 'ease-in-out' }); } }
// Va de donde estaba a donde toca. Si el salto es hacia arriba o hacia abajo, Pip vuela
export function camina(e, a, b) {
  const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.bottom - b.bottom, l = Math.hypot(dx, dy); if (l < 5 || quieto()) return; const ms = Math.min(950, 420 + l * 0.9), ave = quien(e) === 'pip' && Math.abs(dy) > Math.abs(dx) * 0.8, alto = ave ? -26 : 0;
  tira(e, ave ? 'vuela' : 'anda', ave ? [0, 1, 2, 3, 2, 1] : PASOS, ave ? 45 : 60, { espejo: dx > 0, veces: 9 }).catch(() => {}); e.classList.add('viaja');
  const s = a.width / b.width, x = e.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + alto}px) scale(${(s + 1) / 2})`, offset: 0.5 }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.45, 0.1, 0.4, 1)' }); x.onfinish = x.oncancel = () => { e.classList.remove('viaja'); para(e); }; }
const para = e => { e.turno = (e.turno || 0) + 1; e.querySelector('.an')?.remove(); e.classList.remove('mov'); };
// Entra andando desde el borde y saluda
export function llegaA(e, r, lado, espera = 60) { if (quieto()) return; const dx = lado < 0 ? -r.right - 10 : innerWidth - r.left + 10, largo = Math.min(Math.abs(dx), 190) * lado, ms = 620; e.classList.add('viaja'); setTimeout(() => tira(e, 'anda', PASOS, 60, { espejo: lado > 0, veces: 9 }), espera);
  const x = e.animate([{ transform: `translateX(${largo}px)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], { duration: ms, delay: espera, easing: 'cubic-bezier(0.3, 0.6, 0.4, 1)', fill: 'backwards' }); x.onfinish = () => { e.classList.remove('viaja'); para(e); saluda(e); }; x.oncancel = () => { e.classList.remove('viaja'); para(e); }; }
export function vida() {
  const van = () => [...document.querySelectorAll('.duop > .mun, .saludo > .mun, .quien .mun, .dice > .mun')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 60 && r.top < innerHeight - 40 && !e.matches('.mov, .viaja, .ha'); });
  let n = 0; setInterval(() => { if (document.hidden || quieto()) return; const L = van(); for (const e of L) if (e.classList.contains('pip') && Math.random() < 0.6) { e.classList.add('gu'); setTimeout(() => e.classList.remove('gu'), 140); }
    if (++n % 4 === 0 && L.length) { const e = L[Math.floor(Math.random() * L.length)], x = Math.random(); if (quien(e) === 'nus') x < 0.5 ? gafas(e) : ladea(e); else x < 0.4 ? salta(e) : x < 0.7 ? ladea(e) : saluda(e); } }, 2900);
  (window.requestIdleCallback || (f => setTimeout(f, 1800)))(() => { for (const k of ['pip-anda', 'nus-anda', 'pip-saluda', 'nus-saluda', 'pip-vuela']) trae(k).catch(() => {}); setTimeout(() => { for (const k of ['nus-gafas', 'pip-vuelta', 'nus-vuelta']) trae(k).catch(() => {}); }, 4000); });
  document.addEventListener('click', e => { const m = e.target.closest('.duop > .mun, .saludo > .mun, .dice > .mun'); if (!m) return; const D = m.closest('.duo'); chotis(...(D ? D.querySelectorAll('.mun') : [m])); });
}
export function habla(e, ms = 1300) { if (!e || quieto()) return; let n = 0; const T = Math.round(ms / 130), k = setInterval(() => { e.classList.toggle('ha'); if (++n >= T || !e.isConnected) { clearInterval(k); e.classList.remove('ha'); } }, 130); }
