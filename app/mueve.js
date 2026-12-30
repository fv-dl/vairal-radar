// Las pantallas no se cambian: se desmontan por piezas y se montan otra vez. La onda sale de donde habéis tocado, como en un radar.
// El cambio de verdad es inmediato. Lo que se va son copias que nadie puede tocar; lo que llega ya funciona mientras se coloca.
import { camina, llegaA } from './duo.js';
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, $ = id => document.getElementById(id);
const LLEGA = 'cubic-bezier(0.2, 1.2, 0.36, 1)', VA = 'cubic-bezier(0.3, 0.7, 0.2, 1)', SALE = 'cubic-bezier(0.5, 0, 0.9, 0.6)', ORDEN = ['v-radar', 'v-especiales', 'v-planes', 'v-guardados'];
let dentro = false, callado = 0, toque = { x: 0, y: 0, t: -9e9 };
addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });
export const vivo = () => !quieto() && !callado && !document.hidden && !!Element.prototype.animate;
export const enSilencio = f => { callado++; try { return f(); } finally { callado--; } };
const mueve = (e, K, duration, o = {}) => e.animate(K, { duration, easing: LLEGA, fill: 'backwards', ...o });

// ---------- piezas de una pantalla ----------
const ENTERA = '.quien button > span:last-child, .globo, .col, .ab, .pide, .ctl, .seg, .campo, .campo--g, .paso, .croquis, .med, .mesaS, .lim, .nivel, .enr, .sino, .estado, .sellos, table, dl > div, li, button, a, p, h1, h2, h3, label, textarea, select, svg, .bar', NADA = '.oculto, .lienzo, .espera, .cred, .papel, .aquib, .tarj, iframe, .an', PRINCIPAL = '.duop > .mun, .saludo > .mun, .quien .mun, .dice > .mun';
const DATO = ['l', 's', 'c', 'b', 'canal', 't', 'f', 'ant', 'plan', 'vista', 'con', 'med', 'traje', 'di', 'q', 'qui', 'w', 'z'], clave = e => { if (e.id) return '#' + e.id; const k = DATO.map(k => k in e.dataset ? k + e.dataset[k] : '').join(''); return k || e.className + '|' + e.textContent.slice(0, 80); };
export function saca(raiz) {
  const P = new Map(), M = {}, B = [], alto = innerHeight, ancho = innerWidth; if (!raiz) return { raiz, P, M, B };
  const mira = (x, n, pa) => { for (const e of x.children) { if (e.matches(NADA)) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 40 || r.top > alto || r.right < 0 || r.left > ancho) continue;
    if (e.matches(PRINCIPAL)) { M[e.classList.contains('nus') ? 'n' : 'p'] ??= { e, r, pa }; continue; } if (e.matches('.duo, .saludo, .quien, .dice')) B.push({ e, r });
    if (e.classList.contains('mapaR')) { mira(e, n + 1, [e, ...pa]); continue; } if ((e.matches(ENTERA) && !e.querySelector('.quien .mun, .saludo')) && !(e.parentElement.matches('.quien')) || !e.children.length || n > 7) { const k = clave(e); if (!P.has(k)) P.set(k, { e, r, t: e.id ? e.textContent : '', h: e.matches('#cabH, #sub, #ojo') ? e.innerHTML : '', pa }); } else mira(e, n + 1, [e, ...pa]); } };
  mira(raiz, 0, [raiz]); return { raiz, P, M, B, mapa: raiz.id === 'v-radar' ? $('mapa').getBoundingClientRect() : null };
}
// ---------- copias que se van ----------
function humo(z) { let h = $('humo'); if (!h) { h = document.createElement('div'); h.id = 'humo'; h.setAttribute('aria-hidden', 'true'); h.inert = true; document.body.append(h); } h.style.zIndex = z; return h; }
function copia({ e, r, h, pa = [] }, z = 15) { // la copia lleva encima a sus padres, vacíos, para que las reglas de estilo le sigan valiendo
  let c = e.cloneNode(true); if (h) c.innerHTML = h; for (const x of [c, ...c.querySelectorAll('[id]')]) x.removeAttribute('id'); c.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;`; const yo = c;
  for (const p of pa) { const q = p.cloneNode(false); q.removeAttribute('id'); q.removeAttribute('hidden'); q.style.cssText = 'display:contents !important'; q.append(c); c = q; } humo(z).append(c); return [yo, () => c.remove()]; }
const vete = (o, K, ms, delay, z) => { const [c, fin] = copia(o, z), a = c.animate(K, { duration: ms, delay, easing: SALE, fill: 'both' }); a.onfinish = a.oncancel = fin; };

// ---------- montar y desmontar ----------
const origen = () => performance.now() - toque.t < 1500 ? toque : { x: innerWidth / 2, y: innerHeight * 0.2 };
const partes = (e, d) => { // cada pieza se arma por dentro: cae el dibujo, entra el texto, llega la cifra
  const Q = [...e.querySelectorAll('.q, .rombo, .num, .env .i')].slice(0, 7); if (e.matches('.q')) Q.push(e); Q.forEach((q, i) => mueve(q, [{ transform: 'scale(0.2) rotate(-40deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 460, { delay: d + 70 + i * 40 }));
  if (e.matches('li, .col, .para')) { const x = e.querySelector('.tx, :scope > .ab > b'), l = e.querySelector('.lado, :scope > i'); if (x) mueve(x, [{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { delay: d + 60, easing: VA }); if (l) mueve(l, [{ transform: 'translateX(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { delay: d + 150, easing: VA }); }
  if (e.matches('.el')) [...e.querySelectorAll('.lista > li, .sugs > *, .comp')].slice(0, 9).forEach((x, i) => mueve(x, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { delay: d + 160 + i * 55 })); };
function monta(A, B, z) {
  const otra = A.raiz !== B.raiz, o = origen(), diag = Math.hypot(innerWidth, innerHeight), dir = otra && A.raiz ? Math.sign(ORDEN.indexOf(B.raiz.id) - ORDEN.indexOf(A.raiz.id)) || 1 : 0, onda = r => Math.min(1, Math.hypot(r.left + r.width / 2 - o.x, r.top + r.height / 2 - o.y) / diag); let n = 0;
  if (otra) for (const { r } of A.B) { const c = document.createElement('div'); c.className = 'banda'; c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform-origin:${dir > 0 ? 0 : 100}% 50%`; humo(z || 15).append(c); const a = c.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 300, easing: SALE, fill: 'both' }); a.onfinish = a.oncancel = () => c.remove(); }
  for (const [k, a] of A.P) if (!B.P.has(k) && !(otra && A.mapa && a.e.closest('.mapaR')) && n++ < 42) vete(a, [{ transform: 'none', opacity: 1 }, { transform: `translate(${-dir * 40}px, ${otra ? 14 : -8}px) rotate(${(n % 2 ? 1 : -1) * (otra ? 2.4 : 0.6)}deg) scale(0.9)`, opacity: 0 }], 210, otra ? onda(a.r) * 110 : Math.min(n * 9, 90), z);
  n = 0; for (const [k, b] of B.P) { const a = A.P.get(k), d = (A.raiz ? 60 : 0) + (otra ? onda(b.r) * 260 : Math.min(n * 24, 260));
    if (a) { const dx = a.r.left - b.r.left, dy = a.r.top - b.r.top; if (Math.abs(dx) + Math.abs(dy) > 2) mueve(b.e, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], 460, { easing: VA }); if (b.h && a.t !== b.t) { if (!otra) vete(a, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-12px)', opacity: 0 }], 170, 0, z); mueve(b.e, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, { delay: 60, easing: VA }); } continue; }
    if (n++ > 44) break; const nube = b.e.matches('.globo'), K = nube ? `translateY(8px) scale(0.7)` : b.e.matches('.yo') ? 'translate(30px, 24px) scale(0.8)' : `translate(${dir * 26}px, 22px) scale(0.95)`;
    mueve(b.e, [{ transform: K, opacity: 0 }, { opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], 480, { delay: d + (nube && otra ? 130 : 0) }); partes(b.e, d); }
  for (const { e } of B.B) if (otra) mueve(e, [{ backgroundSize: '0% 100%', backgroundPosition: `${dir < 0 ? 0 : 100}% 0` }, { backgroundSize: '100% 100%', backgroundPosition: `${dir < 0 ? 0 : 100}% 0` }], 460, { easing: VA });
  // Pip y Nuska no desaparecen: van andando de una pantalla a la otra
  for (const q of 'pn') { const a = A.M[q], b = B.M[q]; if (a && b) camina(b.e, a.r, b.r); else if (b && otra) llegaA(b.e, b.r, q === 'p' ? -1 : 1); else if (a && otra) vete(a, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(12px) scale(0.8)', opacity: 0 }], 200, 0, z); }
  if (otra && A.mapa) cierraMapa(A); if (otra && B.mapa) abreMapa();
}
// El mapa se abre y se cierra en círculo, como la pantalla de un radar
// Safari deja en blanco un lienzo que ha estado oculto, aunque conserve el dibujo: basta con tocar un punto para que lo pinte
export function despierta(caja) { for (const cv of caja?.querySelectorAll('canvas') || []) { const x = cv.width && cv.getContext('2d'); if (!x) continue; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1, 1); x.restore(); } }
let cerrando = null; const redondo = r => { const m = $('mapa').getBoundingClientRect(), o = origen(); return `circle(${r}% at ${Math.max(0, Math.min(100, (o.x - m.left) / m.width * 100)).toFixed(1)}% ${Math.max(0, Math.min(100, (o.y - m.top) / m.height * 100)).toFixed(1)}%)`; };
export function abreMapa() { cerrando?.(); if (!vivo()) return; $('mapa').animate([{ clipPath: redondo(0) }, { clipPath: redondo(150) }], { duration: 620, easing: 'cubic-bezier(0.45, 0.1, 0.4, 1)' }); }
function cierraMapa({ raiz, mapa: r }) { if (r.bottom < 60) return; cerrando?.(); raiz.classList.add('fuera'); despierta($('lienzo')); Object.assign(raiz.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' }); const a = $('mapa').animate([{ clipPath: redondo(150) }, { clipPath: redondo(0) }], { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.6, 1)', fill: 'forwards' }); cerrando = () => { cerrando = null; a.onfinish = null; a.cancel(); raiz.classList.remove('fuera'); raiz.removeAttribute('style'); }; a.onfinish = cerrando; }

const abiertaH = () => $('capa').classList.contains('abierta'), pantalla = () => document.querySelector('.v:not([hidden])');
// Hace el cambio y anima la diferencia: lo que sigue, se desliza; lo que sobra, se desmonta; lo nuevo, se monta
export function cambia(f) { cerrando?.(); if (dentro || !vivo() || abiertaH()) return f(); dentro = true; let r, A; try { A = saca(pantalla()); r = f(); } finally { dentro = false; } if (!abiertaH()) monta(A, saca(pantalla())); return r; }
export function construye() { if (vivo()) monta({ P: new Map(), M: {}, B: [] }, saca(pantalla())); }

// ---------- la hoja de cada sitio: su dibujo viaja desde la lista ----------
let de = null; const dibujoDe = id => { const L = [...document.querySelectorAll(`.v:not([hidden]) [data-s="${id}"] .q, .sg[data-s="${id}"] .q`)].map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width && x.r.bottom > 50 && x.r.top < innerHeight - 30); return L.sort((a, b) => Math.hypot(a.r.left - toque.x, a.r.top - toque.y) - Math.hypot(b.r.left - toque.x, b.r.top - toque.y))[0]; };
const vuela = (e, a, b, ms, fin) => { const c = e.cloneNode(true); c.style.cssText = `position:fixed;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;margin:0;transform-origin:0 0;`; humo(45).append(c); const x = c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1)', fill: 'both' }); x.onfinish = x.oncancel = () => { c.remove(); fin?.(); }; };
export function abreHoja(id, antes) { // antes: lo que había en la hoja si ya estaba abierta
  if (!vivo()) return; const c = $('hojac'); if (antes) return monta(antes, saca(c), 45); const h = $('hoja').getBoundingClientRect(), dy = innerWidth >= 640 ? 24 : h.height, q = c.querySelector('.lomo > .q'), o = id && q && dibujoDe(id);
  if (o) { const r = q.getBoundingClientRect(); vuela(q, o.r, { left: r.left, top: r.top - dy, width: r.width, height: r.height }, 420, () => { q.style.opacity = ''; }); q.style.opacity = 0; de = id; } else de = null;
  const L = [...c.children].flatMap(e => e.matches('.gordos, .tira, .fila, .redes, .lista, ol') ? [...e.children] : [e]).slice(0, 26); L.forEach((e, i) => { mueve(e, [{ transform: `translateY(${26 + i * 5}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: 60 + i * 26 }); if (!e.matches('.lomo')) partes(e, 60 + i * 26); });
  const m = c.querySelector('.dice > .mun'); if (m) llegaA(m, m.getBoundingClientRect(), -1, 240); }
export function cierraHoja() { if (!vivo()) return; const c = $('hojac'), q = c.querySelector('.lomo > .q'), o = de && q && dibujoDe(de), r = q?.getBoundingClientRect(); if (o && r.bottom > 0 && r.top < innerHeight) { vuela(q, r, o.r, 340, () => { o.e.style.opacity = ''; }); o.e.style.opacity = 0; q.style.opacity = 0; } de = null; [...c.children].slice(0, 9).forEach((e, i) => e.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${40 + i * 14}px)`, opacity: 0 }], { duration: 200, easing: SALE, fill: 'forwards' })); }
// Tirar de la hoja hacia abajo con el dedo la cierra
export function tirador(cierra) { const h = $('hoja'); let y0 = 0, x0 = 0, d = 0, t0 = 0, va = 0; const suelta = () => { if (va !== 1) { va = 0; return; } va = 0; const v = d / Math.max(1, performance.now() - t0); h.style.transition = ''; if (d > 130 || (v > 0.55 && d > 40)) { h.style.transform = ''; cierra(); } else h.style.transform = ''; };
  h.addEventListener('touchstart', e => { if (va === 1) { h.style.transition = ''; h.style.transform = ''; } va = e.touches.length === 1 && h.scrollTop <= 0 && innerWidth < 640 && !e.target.closest('textarea, input, select, iframe') ? 2 : 0; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; d = 0; t0 = performance.now(); }, { passive: true });
  h.addEventListener('touchmove', e => { if (!va) return; const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0); if (va === 2) { if (dy < -4 || dx > 12) { va = 0; return; } if (dy < 8) return; va = 1; h.style.transition = 'none'; } e.preventDefault(); d = Math.max(0, dy - 8); h.style.transform = `translateY(${d}px)`; }, { passive: false });
  h.addEventListener('touchend', suelta); h.addEventListener('touchcancel', () => { d = 0; suelta(); }); }

// ---------- panel de búsqueda, avisos y tarjeta del mapa ----------
export function abrePanel(desde) { if (!vivo()) return; const b = $('bp'); b.classList.remove('fuera'); b.animate([{ opacity: 0 }, { opacity: 1 }], 160); const c = b.querySelector('.campo'), r = c.getBoundingClientRect(); if (desde) mueve(c, [{ transform: `translate(${desde.left - r.left}px, ${desde.top - r.top}px)` }, { transform: 'none' }], 360, { easing: VA }); [...$('sug').querySelectorAll('h3, .ficha, .sg')].slice(0, 26).forEach((e, i) => mueve(e, [{ transform: 'translateY(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { delay: 50 + i * 17 })); }
export function cierraPanel() { const b = $('bp'); if (b.hidden) return; b.hidden = true; if (!vivo()) return; b.classList.add('fuera'); const a = b.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(26px)' }], { duration: 170, easing: SALE }); a.onfinish = a.oncancel = () => b.classList.remove('fuera'); }
export const sube = (e, ms = 380) => { if (vivo()) mueve(e, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], ms); };
