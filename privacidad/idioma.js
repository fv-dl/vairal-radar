// Idioma de privacidad/ y creditos/. Sin este archivo las páginas también funcionan: salen en español, los tres enlaces de arriba cambian de idioma y se lee todo lo de los votos.
// Aquí solo se elige el que ya usáis en la app (o el del navegador) y se ponen bien el título y el idioma del documento. No guarda nada.
const LENGUAS = ['es', 'hr', 'en'], cual = () => LENGUAS.find(l => '#' + l === location.hash);
let l = ''; try { l = localStorage.getItem('lon-lang') || ''; } catch {}
if (!LENGUAS.includes(l)) { const n = (navigator.language || '').toLowerCase(); l = /^(hr|bs|sr)/.test(n) ? 'hr' : /^(es|ca|gl|eu)/.test(n) ? 'es' : 'en'; }
const pon = () => { const x = cual() || 'es'; document.documentElement.lang = x; document.title = document.getElementById(x).dataset.t; };
if (!cual()) location.replace('#' + l); pon(); addEventListener('hashchange', pon);
// Cambiar de idioma no llena el botón de atrás, y el teclado sigue en el mismo sitio
document.addEventListener('click', e => { const a = e.target.closest?.('.lenguas a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); location.replace(a.hash); document.querySelector(a.hash + ' .lenguas [aria-current]').focus({ preventScroll: true }); });
// Lo que se dice de los votos es lo que hace la app: si en app/votos.js no hay servidor, los votos no salen del móvil y esa parte no se enseña
if (document.body.dataset.votos) import('../app/votos.js').then(v => { if (v.SERVIDOR === '') document.body.dataset.votos = 'no'; }).catch(() => {});
