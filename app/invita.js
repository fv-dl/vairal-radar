// La invitación de la portada: Pip de pie en el borde de un bloque ámbar pregunta «¿Queréis jugar?» y deja contestar ahí mismo la pregunta del día.
// Con una cita a medias enseña la flecha y los metros. Se puede cerrar hasta mañana, y se va sola cuando ya habéis jugado hoy.
import { pip } from './arte.js';
import { llave } from './ciudad.js';
import { pregunta } from './jugar.js';
import { saluda, salta } from './duo.js';
const X = {
  h: ['¿Queréis jugar?', 'Hoćete li igrati?', 'Fancy a game?'], cita: ['Tenéis una cita a medias', 'Spoj vam je ostao na pola', 'You have a date in progress'], citaP: ['Seguid la flecha.', 'Pratite strelicu.', 'Follow the arrow.'],
  bien: ['Bien visto', 'Dobro oko', 'Good eye'], casi: ['Casi', 'Skoro', 'Nearly'], bienP: ['Racha: 1. ¿Seguís?', 'Niz: 1. Idemo dalje?', 'Streak: 1. Keep going?'], casiP: ['Hay más preguntas.', 'Čeka vas još pitanja.', 'There are more questions.'], sigue: ['Seguir', 'Nastavi', 'Continue'], juega: ['Jugar', 'Igraj', 'Play'], cierra: ['Hoy no', 'Danas ne', 'Not today'],
  nada: ['Cita a ciegas', 'Spoj naslijepo', 'Blind date'], nadaP: ['Un sitio secreto, una flecha y los metros.', 'Tajno mjesto, strelica i metri.', 'A secret place, an arrow and the metres.'],
};
const CAJON = llave('vr-inv');
// caja: el hueco de la portada. hoy(): el día de la app. abre(): cambia a la pantalla Jugar. PIP: lo que devuelve montaPip
export function montaInvita({ caja, PIP, lee, pon, esc, ic, li, hoy, abre }) {
  const t = k => X[k][li]; let puesto = null, E = null, dado = false; if (!caja) return () => {};
  const leido = () => { const g = lee(CAJON, {}); return g && typeof g === 'object' && g.f === hoy() ? g : { f: hoy() }; };
  const globo = (b, s) => `<button type="button" class="globo" data-inv="ir"><span><b>${b}</b><small>${s}</small></span>${ic('atras', 'sig')}</button>`;
  function cuerpo(g) {
    if (E.cita) return [globo(t('h'), t('cita')), `<div class="invB uno"><p class="fle"><svg viewBox="0 0 44 44" aria-hidden="true" style="transform:rotate(${Math.round(E.cita.a)}deg)"><path d="M22 2 38 40 22 31 6 40z"/></svg>${E.cita.m ? `<b>${esc(E.cita.m)}</b>` : `<span>${t('citaP')}</span>`}</p><button type="button" class="btn" data-inv="ci">${t('sigue')}</button></div>`];
    const q = E.q; if (!q) return [globo(t('h'), t('nada')), `<div class="invB uno"><p>${t('nadaP')}</p><button type="button" class="btn" data-inv="ci">${t('juega')}</button></div>`];
    if (g.v === undefined) return [globo(t('h'), esc(pregunta(q, li))), `<div class="invB">${q.p.map((p, n) => `<button type="button" class="btn" data-inv="${n}">${esc(p.n)}</button>`).join('')}</div>`];
    const ok = g.v === q.ok; return [globo(t(ok ? 'bien' : 'casi'), t(ok ? 'bienP' : 'casiP')), `<div class="invB uno" role="status"><p>${[q.ok, 1 - q.ok].map((n, i) => i ? esc(`${q.p[n].n}, ${q.txt[n]}`) : `<b>${esc(`${q.p[n].n}, ${q.txt[n]}`)}</b>`).join('')}</p><button type="button" class="btn" data-inv="sabe">${t('sigue')}</button></div>`]; }
  function pinta() {
    const g = leido(); E = g.x ? null : PIP.invita(); if (E?.ya && !E.cita) E = null; const k = E ? JSON.stringify([hoy(), E.cita, E.q?.p.map(p => p.id), E.q?.txt, g.v]) : ''; if (k === puesto) return; puesto = k; caja.hidden = !E; if (!E) { caja.innerHTML = ''; return; }
    const [a, b] = cuerpo(g); caja.innerHTML = `<section class="inv" aria-label="${t('h')}">${pip('hola')}${a}<button type="button" class="x" data-inv="x" aria-label="${t('cierra')}">${ic('cierra')}</button>${b}</section>`; }
  // Saluda una vez, cuando se le ve
  const ve = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { if (!e.isIntersecting || dado) return; dado = true; ve.disconnect(); setTimeout(() => saluda(caja.querySelector('.mun')), 700); }, { threshold: 0.9 }) : null; ve?.observe(caja);
  caja.addEventListener('click', e => { const b = e.target.closest('[data-inv]'), k = b?.dataset.inv; if (!k) return; e.stopPropagation(); const g = leido();
    if (k === 'x') { pon(CAJON, { ...g, x: 1 }); const s = caja.nextElementSibling?.querySelector('button, a') || document.querySelector('.len button'); pinta(); return s?.focus({ preventScroll: true }); }
    if (k === 'ir') { PIP.abreJ(''); return abre(); } if (k === 'ci') { PIP.abreJ('ci'); return abre(); } if (k === 'sabe') { PIP.abreJ('sabe', g.v === E.q?.ok ? 1 : 0); return abre(); }
    if (g.v !== undefined || !E?.q) return; pon(CAJON, { ...g, v: +k }); const ok = +k === E.q.ok; pinta(); navigator.vibrate?.(ok ? 30 : [20, 50, 20]); if (ok) salta(caja.querySelector('.mun'), 2); caja.querySelector('.invB .btn')?.focus({ preventScroll: true }); });
  return pinta;
}
