// Pip contra Nuska: cada uno propone un sitio de la lista que se está viendo. Pip tira a lo barato y divertido; Nuska, a lo elegante.
const DE = { p: new Set(['callejera', 'pasteleria', 'helado', 'mercado', 'friki', 'gadgets', 'fotos', 'secreto', 'parque', 'vintage', 'streetwear', 'hamburguesa', 'asiatico', 'libros', 'cafe', 'pizza', 'montana', 'mirador']), n: new Set(['joyas', 'relojes', 'bolsas', 'perfume', 'belleza', 'restaurante', 'copas', 'museo', 'ropa', 'zapatos', 'experiencia', 'brunch', 'matcha', 'espanola', 'regalos', 'evento']) };
export const deQuien = p => (p.pr >= 3 || (p.dif?.[0] ?? 0) >= 3 || (DE.n.has(p.t) && !(p.pr === 1))) ? 'n' : 'p';
import { DE as DE_ } from './arte.js';
export function elige(L, q, { abierto, gusto, visto, vuelta = 0, menos }) {
  const nota = p => (p.esp?.[0] ?? 1) * 16 + (p.vx ?? 26) * 0.22 + (abierto(p) ? 26 : 0) + (gusto?.(p) || 0) - (visto(p.id) ? 40 : 0) - Math.min(40, p.m / 90) + (DE[q].has(p.t) ? 14 : 0) + (q === 'n' ? (p.pr >= 3 ? 18 : p.pr === 1 ? -18 : 0) + ((p.dif?.[0] ?? 0) >= 3 ? 8 : 0) : (p.pr >= 3 ? -24 : p.pr === 1 ? 12 : 0));
  const Y = L.filter(p => p.id !== menos).map(p => [nota(p), p]).sort((a, b) => b[0] - a[0]); return Y.length ? Y[vuelta % Math.min(Y.length, 12)][1] : null;
}
// ---------- Pip y Nuska se mueven ----------
// Un gesto es una lista de pasos: [tira, fotograma, milisegundos, al revés]. Cada fotograma va en su celda y se funde con el siguiente, así que no hay saltos.
// Todo gesto sale de la postura de reposo y vuelve a ella. Con otra postura u otro traje no hay tira: ahí dan saltitos.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, FUNDE = 90;
const TIRA = { 'pip-anda': 8, 'pip-saluda': 4, 'pip-vuelta': 12, 'pip-vuela': 4, 'nus-anda': 8, 'nus-saluda': 3, 'nus-gafas': 4, 'nus-vuelta': 12 }, traidas = {}, fuente = k => `app/img/${DE_('a-' + k)}/a-${k}.webp`;
const trae = k => traidas[k] ||= (() => { const i = new Image(); i.src = fuente(k); return i.decode().then(() => k, e => { delete traidas[k]; throw e; }); })();
const quien = e => e.classList.contains('nus') ? 'nus' : 'pip', conTira = e => !!e.querySelector(`:scope > [src*="/${quien(e)}-calma."]`), pasos = (n, F, ms, rev) => F.map(f => [n, f, ms, rev]);
// La respiración se para durante un gesto y sigue desde el reposo
const respira = e => e.getAnimations?.().find(a => a.animationName === 'respira'), aguanta = e => { const r = respira(e); if (r) { r.pause(); r.currentTime = 0; } return () => r?.play(); };
async function gesto(e, G, fin) {
  if (!e || quieto() || !conTira(e)) return; const yo = e.turno = (e.turno || 0) + 1, q = quien(e); try { await Promise.all([...new Set(G.map(g => g[0]))].map(n => trae(`${q}-${n}`))); } catch { return; } if (!e.isConnected || e.turno !== yo) return;
  // si las imágenes han tardado, se dan solo los pasos que caben
  if (fin) { let r = fin - performance.now(); G = G.filter(g => (r -= g[2]) > 0); } if (!G.length) return; e.querySelectorAll('.an').forEach(x => x.remove());
  const T = G.reduce((s, g) => s + g[2], 0) + FUNDE, caja = document.createElement('span'), C = new Map(), reposo = { K: [[0, 1]] }, pon = (c, t, o) => c.K.push([t, o]); caja.className = 'an'; // una tira por personaje, con sus fotogramas dentro
  for (const [n, f, , rev] of G) { const k = n + f + (rev ? 'r' : ''); if (C.has(k)) continue; const c = document.createElement('span'), i = new Image(), N = TIRA[`${q}-${n}`]; c.className = 'fo'; i.alt = ''; i.src = fuente(`${q}-${n}`); c.style.cssText = 'position:absolute;inset:0;overflow:hidden'; i.style.cssText = `height:100%;max-width:none;width:${N * 100}%;transform:translateX(${-f / N * 100}%)`; if (rev) c.style.transform = 'scaleX(-1)'; c.style.opacity = 0; c.append(i); C.set(k, { c, i, z: C.size, K: [[0, 0]] }); }
  await Promise.all([...C.values()].map(x => x.i.decode().catch(() => {}))); if (!e.isConnected || e.turno !== yo) return; let t = 0, va = { ...reposo, z: -1, K: reposo.K };
  const pasa = (b, ms) => { if (b === va) return; if (b.z > va.z) { pon(b, t, 0); pon(b, t + ms, 1); pon(va, t + ms, 1); pon(va, t + ms, 0); } else { pon(b, t, 0); pon(b, t, 1); pon(va, t, 1); pon(va, t + ms, 0); } va = b; }; const R = va; // el de encima se funde; el de debajo ya está entero: nunca se transparentan
  for (const [n, f, ms, rev] of G) { pasa(C.get(n + f + (rev ? 'r' : '')), Math.min(va === R ? FUNDE : 48, ms * 0.6)); t += ms; } pasa(R, FUNDE); e.append(caja); e.classList.add('ges');
  const anima = (x, K) => x.animate([...K, [T, K.at(-1)[1]]].map(([t, o]) => ({ opacity: o, offset: Math.min(1, t / T) })), T), A = [...C.values()].map(x => { caja.append(x.c); return anima(x.c, x.K); }); e.tira = [anima(e.querySelector(':scope > img'), R.K), ...A];
  try { await Promise.all(e.tira.map(a => a.finished)); } catch {} caja.remove(); if (e.turno === yo) { e.classList.remove('ges'); e.tira = null; }
}
// Deja el gesto a medias sin dar un salto: lo que se ve se funde con el reposo
const para = e => { e.turno = (e.turno || 0) + 1; const V = [...e.querySelectorAll('.an')].flatMap(t => [...t.children].map(c => [c, +getComputedStyle(c).opacity])); e.tira?.forEach(a => a.cancel()); e.tira = null; e.classList.remove('ges'); for (const [c, o] of V) if (o < 0.05) c.remove(); else { const x = document.createElement('span'); x.className = 'an'; x.append(c); e.append(x); const a = c.animate([{ opacity: o }, { opacity: 0 }], FUNDE); a.onfinish = a.oncancel = () => x.remove(); } };
const conPausa = (e, G) => { const sigue = aguanta(e); return gesto(e, G).finally(sigue); };
export const saluda = e => e && conPausa(e, quien(e) === 'nus' ? pasos('saluda', [0, 1, 2, 2, 1, 0, 1, 2, 2, 1, 0], 90) : pasos('saluda', [0, 1, 2, 3, 3, 2, 1, 2, 3, 3, 2, 1, 0], 78));
const gafas = e => conPausa(e, [['gafas', 1, 90], ['gafas', 2, 90], ['gafas', 3, 780], ['gafas', 2, 90], ['gafas', 1, 90]]);
const mira = e => conPausa(e, quien(e) === 'nus' ? [['vuelta', 1, 1100]] : [['vuelta', 1, 900], ['vuelta', 0, 260], ['vuelta', 11, 700]]); // una mirada a un lado y, si es Pip, al otro
// Un salto por muestras: sube y baja como algo que pesa, y se aplasta un poco al apoyarse
const SALTO = [[0, 0, 1], [0.16, 0, 0.92], [0.32, 0.62, 1.05], [0.5, 1, 1.01], [0.68, 0.62, 1.04], [0.84, 0, 0.94], [1, 0, 1]].map(([offset, y, s]) => ({ offset, transform: `translateY(${(-13 * y).toFixed(1)}%) scale(${(2 - s).toFixed(3)}, ${s})`, easing: 'ease-in-out' }));
export const salta = (e, n = 1) => { if (!e || quieto()) return; if (e.matches('.i')) return late(e); const sigue = aguanta(e), a = e.animate(SALTO, { duration: 420, iterations: n }); a.onfinish = a.oncancel = sigue; };
// Al guardar un sitio el corazón late y suelta unas chispas cuadradas
function late(e) {
  e.animate([{ transform: 'none' }, { transform: 'scale(0.74)', offset: 0.22, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' }, { transform: 'scale(1.24)', offset: 0.55 }, { transform: 'scale(0.96)', offset: 0.8 }, { transform: 'none' }], { duration: 380, easing: 'ease-in-out' }); const r = e.getBoundingClientRect(); if (!r.width) return;
  const c = document.createElement('div'); c.className = 'chispas'; c.setAttribute('aria-hidden', 'true'); c.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`; c.innerHTML = '<i></i>'.repeat(7); document.body.append(c); [...c.children].forEach((x, i) => { const a = (i / 7 + 0.04) * Math.PI * 2, d = i % 2 ? 30 : 23, a1 = x.animate([{ transform: 'translate(0, 0) scale(0.4)' }, { transform: `translate(${(Math.cos(a) * d).toFixed(1)}px, ${(Math.sin(a) * d).toFixed(1)}px) scale(1) rotate(40deg)`, offset: 0.55 }, { transform: `translate(${(Math.cos(a) * d * 1.25).toFixed(1)}px, ${(Math.sin(a) * d * 1.25).toFixed(1)}px) scale(0) rotate(90deg)` }], { duration: 400, delay: 70, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'both' }); if (!i) a1.onfinish = a1.oncancel = () => c.remove(); }); }
const ladea = e => { const sigue = aguanta(e), a = e.animate([{ transform: 'none' }, { transform: 'rotate(-3deg)', offset: 0.28 }, { transform: 'rotate(-3deg)', offset: 0.56 }, { transform: 'rotate(1.6deg)', offset: 0.8 }, { transform: 'none' }], { duration: 1700, easing: 'cubic-bezier(0.45, 0, 0.4, 1)' }); a.onfinish = a.oncancel = sigue; };
// El chotis se baila girando sin salirse de una baldosa
export function chotis(...E) { for (const e of E) if (e && !quieto()) { gesto(e, pasos('vuelta', [...Array(24).keys()].map(i => i % 12), 80)); const sigue = aguanta(e), a = e.animate([{ transform: 'none' }, { transform: 'translateY(-4%)' }, { transform: 'none' }], { duration: 480, iterations: 4, easing: 'ease-in-out' }); a.onfinish = a.oncancel = sigue; } }
// Los pasos de un viaje: se gira hacia donde va, anda y acaba de frente. dx: hacia dónde mira
const andando = (e, izq, ms) => { const v = izq ? 11 : quien(e) === 'nus' ? 2 : 1, n = Math.max(2, Math.round((ms - 130) / 56)); return [['vuelta', v, 70], ...pasos('anda', [...Array(n).keys()].map(i => i % 8), 56, izq), ['vuelta', v, 60]]; }, volando = ms => pasos('vuela', [...Array(Math.max(4, Math.round(ms / 42))).keys()].map(i => (i + 3) % 4), 42);
export const aletea = (e, ms) => gesto(e, volando(ms), performance.now() + ms);
// El camino se calcula en doce puntos, con su arco, y se deja al navegador: ni un cálculo por fotograma
const suave = p => p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; export const camino = (dx, dy, s, alto, giro, botes) => Array.from({ length: 13 }, (_, i) => { const p = i / 12, q = 1 - suave(p), arco = botes ? Math.abs(Math.sin(p * Math.PI * botes)) : Math.sin(p * Math.PI); return { transform: i === 12 ? 'none' : `translate(${(dx * q).toFixed(1)}px, ${(dy * q - alto * arco).toFixed(1)}px) rotate(${(giro * Math.sin(p * Math.PI)).toFixed(1)}deg) scale(${(1 + (s - 1) * q).toFixed(3)})` }; });
// Va de donde estaba a donde toca. Pip vuela si sube, baja o tiene que ir lejos; Nuska anda
export function camina(e, a, b) {
  const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.bottom - b.bottom, l = Math.hypot(dx, dy); if (l < 3 || quieto()) return; const ms = Math.round(Math.min(420, 240 + l * 0.7)), T = conTira(e) && l > 34, ave = T && quien(e) === 'pip' && (Math.abs(dy) > Math.abs(dx) * 0.6 || l > 170), sigue = aguanta(e);
  if (ave) gesto(e, volando(ms), performance.now() + ms); else if (T) gesto(e, andando(e, dx > 0, ms), performance.now() + ms); e.classList.add('viaja');
  const x = e.animate(camino(dx, dy, a.width / b.width || 1, ave ? 22 : l > 34 ? 5 : 0, ave ? (dx > 0 ? -7 : 7) : 0, ave ? 0 : Math.max(2, Math.round(ms / 110))), { duration: ms }); x.onfinish = () => { e.classList.remove('viaja'); sigue(); }; x.oncancel = () => { e.classList.remove('viaja'); para(e); sigue(); }; return x; }
// Entra por su lado y, si hace un rato que no saluda, saluda
let hola = -9e9;
export function llegaA(e, r, lado, espera = 60) {
  if (quieto()) return; const ms = 420, ave = quien(e) === 'pip', T = conTira(e), sigue = aguanta(e), K = camino(lado * Math.min(96, lado < 0 ? r.right + 10 : innerWidth - r.left + 10), ave ? -26 : 0, 1, ave ? 14 : 4, ave ? -lado * 6 : 0, ave ? 0 : 4); K[0].opacity = 0; K[3].opacity = 1; K[12].opacity = 1; e.classList.add('viaja');
  if (T) setTimeout(() => gesto(e, ave ? volando(ms) : andando(e, lado > 0, ms), performance.now() + ms), espera); const x = e.animate(K, { duration: ms, delay: espera, fill: 'backwards' });
  x.onfinish = () => { e.classList.remove('viaja'); sigue(); if (T && performance.now() - hola > 12000) { hola = performance.now(); setTimeout(() => { if (e.isConnected && libre(e)) saluda(e); }, 260); } }; x.oncancel = () => { e.classList.remove('viaja'); para(e); sigue(); }; return x; }
const libre = e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.bottom > 60 && r.top < innerHeight - 40 && !e.matches('.ges, .viaja, .ha'); };
// Con la app quieta respiran (app.css), Pip parpadea y de vez en cuando uno de los dos hace algo
export function vida() {
  const van = () => { const c = document.getElementById('capa'); return [...(c && !c.hidden ? c : document).querySelectorAll('.duop > .mun, .saludo > .mun, .quien .mun, .dice > .mun, .decoB > .mun')].filter(libre); }, azar = (a, b) => a + Math.random() * (b - a), puede = () => !document.hidden && !quieto();
  const guino = e => { e.classList.add('gu'); setTimeout(() => e.classList.remove('gu'), 130); }, ojos = () => { if (puede()) for (const e of van()) if (quien(e) === 'pip' && Math.random() < 0.75) { guino(e); if (Math.random() < 0.2) setTimeout(() => guino(e), 280); } setTimeout(ojos, azar(2600, 5200)); };
  // el gesto espera a que la respiración pase por el reposo
  const haz = () => { setTimeout(haz, azar(7000, 13000)); if (!puede()) return; const L = van(), e = L[Math.floor(Math.random() * L.length)]; if (!e) return; const r = respira(e), d = r?.effect.getComputedTiming().duration * 2, x = Math.random(), f = quien(e) === 'nus' ? x < 0.4 ? gafas : x < 0.7 ? mira : ladea : x < 0.45 ? mira : x < 0.7 ? ladea : x < 0.88 ? saluda : salta; setTimeout(() => { if (puede() && e.isConnected && libre(e)) f === mira && !conTira(e) ? ladea(e) : f(e); }, r ? Math.min(7800, d - r.currentTime % d) : 0); };
  setTimeout(ojos, 2400); setTimeout(haz, 5200);
  (window.requestIdleCallback || (f => setTimeout(f, 1800)))(() => { for (const k of ['pip-vuela', 'pip-anda', 'nus-anda', 'pip-vuelta', 'nus-vuelta']) trae(k).catch(() => {}); setTimeout(() => { for (const k of ['pip-saluda', 'nus-saluda', 'nus-gafas']) trae(k).catch(() => {}); }, 3000); });
  document.addEventListener('click', e => { const m = e.target.closest('.duop > .mun, .saludo > .mun, .dice > .mun'); if (!m) return; const D = m.closest('.duo'); for (const x of D ? D.querySelectorAll('.mun') : [m]) if (!x.matches('.ges, .viaja')) conTira(x) ? chotis(x) : salta(x, 2); });
}
export function habla(e, ms = 1300) { if (!e || quieto()) return; const fin = performance.now() + ms, abre = () => { if (!e.isConnected || performance.now() > fin) return e.classList.remove('ha'); e.classList.toggle('ha'); setTimeout(abre, e.classList.contains('ha') ? 90 + Math.random() * 70 : 60 + Math.random() * 90); }; abre(); }
