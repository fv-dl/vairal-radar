// Vídeos: un sitio por pantalla y se pasa con el dedo. Siempre es el reproductor oficial de TikTok; mientras llega se ve el cartel del sitio.
const CASA = 'https://www.tiktok.com', ESPERA = 6500, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function montaVideos({ caja, t, esc, ic, dibujo, datos, vidId, alVer, alLista, enlace }) {
  let L = [], T = 0, llave = '', i = -1, resto = 0, hechos = new Map(), reloj = 0, parado = false, mira = null;
  const url = (p, solo) => `${CASA}/player/v1/${vidId(p)}?autoplay=${solo ? 1 : 0}&muted=1&loop=1&rel=0&description=0&music_info=0&controls=1`;
  const slide = n => caja.children[n], di = (f, type, value) => f?.contentWindow?.postMessage({ type, value, 'x-tiktok-player': true }, CASA);
  const hoja = (p, n) => { const d = datos(p); return `<article class="vid k${d.k}" data-n="${n}" data-l="${p.id}" aria-label="${esc(t('vidT', { n: p.n, i: n + 1, t: L.length }))}"><div class="esc"><div class="tele"><span class="cartel">${dibujo(p)}<a href="${esc(p.tk)}" target="_blank" rel="noopener" class="btn">${ic('video')}${t('tkF')}</a><i>${t('sinRed')}</i></span><button type="button" class="capa" data-vpara aria-label="${t('vPara')}"></button></div>
    <div class="lat"><button type="button" data-fav="${p.id}" aria-pressed="${d.fav}">${ic('corazon')}<span>${t(d.fav ? 'guardado' : 'guardar')}</span></button><a href="${esc(enlace(p))}" target="_blank" rel="noopener">${ic('ruta')}<span>${t('llegarB')}</span></a><button type="button" data-s="${p.id}">${ic('listado')}<span>${t('ficB')}</span></button><button type="button" data-vsig>${ic('atras')}<span>${t('sigB')}</span></button></div></div>
    <button type="button" class="pieV" data-s="${p.id}"><b>${esc(p.n)}</b><span class="pq">${esc(d.pq)}</span><span class="${d.c}">${d.h}</span><small>${esc(d.donde)}</small><small>${t('vDe', { c: (/\/(@[\w.]+)\//.exec(p.tk) || [])[1] || 'TikTok' })}</small></button></article>`; };
  const fin = () => `<article class="vid fin" data-n="${L.length}">${`<p>${L.length ? resto > 1 ? t('sinV', { n: resto }) : resto ? t('sinV1') : t('sinV0') : t('sinTk')}</p>`}<button type="button" class="btn btn--p" data-m="">${ic('listado')}${t('verLista')}</button></article>`;

  // se preparan de 60 en 60: el resto llega al acercarse al final
  const mas = () => { const a = T; T = Math.min(L.length, T + 60); caja.lastElementChild.insertAdjacentHTML('beforebegin', L.slice(a, T).map((p, j) => hoja(p, a + j)).join('')); for (let n = a; n < T; n++) mira?.observe(slide(n)); };

  function quita(n) { const x = hechos.get(n); if (!x) return; clearTimeout(x.t); x.f.remove(); hechos.delete(n); slide(n)?.classList.remove('va', 'mal', 'libre'); }
  function trae(n, solo) { const p = L[n], s = slide(n); if (!p || !s) return; if (hechos.has(n)) { const x = hechos.get(n); if (solo) { x.solo = true; if (x.listo) arranca(x); } return; }
    if (!navigator.onLine) return s.classList.add('red'); s.classList.remove('red'); const f = document.createElement('iframe'); f.src = url(p, solo && !quieto()); f.title = `TikTok: ${p.n}`; f.allow = 'autoplay; fullscreen; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    const x = { f, n, solo, listo: false, va: false, t: 0 }; hechos.set(n, x); s.querySelector('.tele').prepend(f); x.t = setTimeout(() => { if (!x.listo) s.classList.add('mal'); }, ESPERA); }
  // Si el móvil no deja que empiece solo, se quita la capa y se toca directamente el vídeo
  function arranca(x) { if (parado) return; const s = slide(x.n); if (quieto()) return s.classList.add('libre'); di(x.f, 'mute'); di(x.f, 'play'); clearTimeout(x.t); x.t = setTimeout(() => { if (!x.va) s.classList.add('libre'); }, 2600); }
  addEventListener('message', e => { if (e.origin !== CASA) return; let m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch { return; } } if (!m || !m['x-tiktok-player']) return; const x = [...hechos.values()].find(x => x.f.contentWindow === e.source), s = x && slide(x.n); if (!s) return;
    if (m.type === 'onPlayerReady') { x.listo = true; clearTimeout(x.t); s.classList.remove('mal'); s.classList.add('va'); if (x.n === i) arranca(x); }
    else if (m.type === 'onStateChange') { x.va = m.value === 1; if (m.value === 1) { clearTimeout(x.t); s.classList.add('va'); if (x.n === i) trae(i + 1, false); else di(x.f, 'pause'); } }
    else if (m.type === 'onPlayerError' || m.type === 'onError') { clearTimeout(x.t); s.classList.remove('va'); s.classList.add('mal', 'libre'); } });
  function pone(n) { if (n === i) return; const a = hechos.get(i); if (a) { di(a.f, 'pause'); slide(i)?.classList.remove('libre'); } i = n; parado = false; if (T < L.length && n > T - 6) mas(); for (const k of [...hechos.keys()]) if (k !== n && k !== n + 1) quita(k); clearTimeout(reloj); reloj = setTimeout(() => trae(n, true), 120); alVer?.(L[n]); }
  function vigila() { mira?.disconnect(); mira = new IntersectionObserver(E => { for (const e of E) if (e.isIntersecting && e.intersectionRatio > 0.6 && !caja.hidden) pone(+e.target.dataset.n); }, { root: caja, threshold: [0.61] }); for (const s of caja.children) mira.observe(s); }
  const ve = (n, suave) => slide(n)?.scrollIntoView({ block: 'start', behavior: suave && !quieto() ? 'smooth' : 'auto' });
  caja.addEventListener('click', e => { if (e.target.closest('[data-vsig]')) { e.stopPropagation(); return ve(i + 1, true); } if (e.target.closest('[data-vpara]')) { e.stopPropagation(); const x = hechos.get(i); if (x) { di(x.f, 'pause'); slide(i).classList.add('libre'); } } });
  caja.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[e.key]; if (d && slide(i + d)) { e.preventDefault(); ve(i + d, true); } });
  addEventListener('online', () => { if (i >= 0 && !caja.hidden) trae(i, true); }); document.addEventListener('visibilitychange', () => document.hidden ? para() : sigue());
  function para() { parado = true; di(hechos.get(i)?.f, 'pause'); } function sigue() { if (caja.hidden || !parado) return; parado = false; const x = hechos.get(i); if (x?.listo) arranca(x); }
  return {
    pon(lista, faltan, desde) { const k = lista.map(p => p.id).join(); const igual = k === llave; if (!igual) { for (const n of [...hechos.keys()]) quita(n); L = lista; resto = faltan; llave = k; i = -1; T = Math.min(L.length, 60); caja.innerHTML = L.slice(0, T).map(hoja).join('') + fin(); vigila(); }
      const n = desde ? L.findIndex(p => p.id === desde) : -1; while (T < L.length && n > T - 6) mas(); if (n >= 0 && n !== i || !igual) { ve(Math.max(0, n)); requestAnimationFrame(() => { if (i < 0) pone(Math.max(0, n)); }); } else if (i >= 0 && !hechos.has(i)) trae(i, true); },
    fuera() { for (const n of [...hechos.keys()]) quita(n); clearTimeout(reloj); llave = ''; i = -1; caja.innerHTML = ''; }, para, sigue, get actual() { return L[i]?.id || ''; },
  };
}
