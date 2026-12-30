// El radar encima del plano de Madrid: anillos de distancia reales, barrido y los sitios como botones cuadrados.
import { L, Calles, Rotulos, prepara, fallan } from './plano.js';
const LADO = 38, VUELTA = 6400; // separación mínima en píxeles antes de juntar sitios y milisegundos que tarda el barrido en dar una vuelta
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const dist = m => m < 1000 ? `${m} m` : `${String(m / 1000).replace('.', ',')} km`;
const Pin = L.Marker.extend({ options: { interactive: false, keyboard: false }, initialize(el, ll, medio) { L.Marker.prototype.initialize.call(this, ll, { icon: { options: {}, createIcon: () => el, createShadow: () => null } }); this.medio(medio, el); }, medio(m, el = this._icon) { el.style.marginLeft = el.style.marginTop = -m + 'px'; } });

export async function crearMapa(caja, { centro, textos, icono, clase, alTocar, alGrupo, alMover, alFondo }) {
  await prepara(); await Promise.race([document.fonts?.load('700 12px Archivo').catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
  const map = L.map(caja, { center: centro, zoom: 15.4, minZoom: 8, maxZoom: 20, zoomSnap: 0, zoomDelta: 1, wheelPxPerZoomLevel: 90, zoomControl: false, attributionControl: false, bounceAtZoomLimits: false, maxBounds: [[38.6, -6.6], [42.3, -1.4]], maxBoundsViscosity: 0.6 });
  caja.setAttribute('role', 'region'); caja.setAttribute('aria-label', textos.mapa); map.createPane('rotulos').style.zIndex = 300; map.getPane('rotulos').style.pointerEvents = 'none'; map.createPane('radar').style.zIndex = 500; map.getPane('radar').style.pointerEvents = 'none';
  const calles = new Calles(), nombres = new Rotulos(); let primera; const lista1 = new Promise(r => { primera = r; }); calles.on('hecho', () => { nombres.pronto(); primera(); }); calles.on('falla', () => { if (fallan() > 3) primera(); }); calles.addTo(map); nombres.addTo(map);
  let T = [], num = false, pintados = new Map(), sel = '', yo = centro, alc = 1000, margen = { top: 110, bottom: 30, left: 14, right: 60 }; const vistos = { set: new Set() };
  const px = ll => map.latLngToContainerPoint(ll), an = s => quieto() || !s ? { animate: false } : { animate: true, duration: s };

  // ---------- radar: va fijo en vuestra posición, así crece y encoge con el mapa ----------
  const rad = document.createElement('div'); rad.className = 'rad'; rad.setAttribute('aria-hidden', 'true');
  rad.innerHTML = '<div class="radi"><i class="cono"></i><svg viewBox="-100 -100 200 200"><circle r="99.4"/><circle r="66.6"/><circle r="33.3"/><path d="M-100 0H100M0-100V100"/></svg><b></b></div>';
  const radM = new Pin(rad, centro, 0); radM.options.pane = 'radar'; radM.addTo(map); const radi = rad.firstChild, cono = radi.firstChild;
  const punto = document.createElement('div'); punto.className = 'aqui'; punto.innerHTML = '<i hidden></i>'; const yoM = new Pin(punto, centro, 12).addTo(map);
  const giro = cono.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: VUELTA, iterations: Infinity }); if (quieto()) giro.cancel();
  let z0 = -1, r0 = 1; const radio = z => alc / (40075016.7 * Math.cos(yo[0] * Math.PI / 180) / (256 * 2 ** z)), mide = f => { const z = map.getZoom(); if (z === z0 && !f) return; z0 = z; const r = r0 = radio(z); radi.style.width = radi.style.height = `${(r * 2).toFixed(1)}px`; radi.style.margin = `${(-r).toFixed(1)}px 0 0 ${(-r).toFixed(1)}px`; radi.style.transform = 'none'; rad.classList.toggle('lejos', r > 1500 || r < 34); rad.classList.toggle('mini', r < 80); };
  map.on('zoom', () => mide()); map.on('zoomanim', e => { radi.style.transform = `scale(${radio(e.zoom) / r0})`; });
  // el barrido ilumina cada sitio al pasar por encima
  let ant = 0; setInterval(() => { if (document.hidden || quieto() || !caja.offsetParent || giro.playState !== 'running') return; const a = (giro.currentTime % VUELTA) / VUELTA * TAU;
    for (const m of pintados.values()) if (ant < a ? m.ang > ant && m.ang <= a : m.ang > ant || m.ang <= a) m.q?.animate([{ transform: 'none' }, { transform: 'scale(1.22)', offset: 0.25 }, { transform: 'none' }], { duration: 650, easing: 'ease-out' }); ant = a; }, 90);

  const boton = g => {
    const n = g.l.length, p = g.l[0], el = document.createElement('button'); el.type = 'button';
    if (n > 1) { const cer = g.l.every(x => / ?cer/.test(clase(x))); el.className = `mk gr ${clase(p).replace('cer', '')} ${cer ? 'cer' : ''}`; el.innerHTML = `${icono(p)}<b class="cu">${n}</b>`; el.setAttribute('aria-label', textos.mismo.replace('{n}', n)); el.title = g.l.slice(0, 6).map(x => x.n).join(', '); }
    else if (num) { el.className = 'mk nu'; el.innerHTML = `<span class="q">${T.indexOf(p) + 1}</span>`; el.setAttribute('aria-label', `${T.indexOf(p) + 1}. ${p.n}`); }
    else { el.className = `mk ${clase(p)}`; el.innerHTML = icono(p); el.setAttribute('aria-label', p.n); }
    el.addEventListener('click', e => { e.stopPropagation(); if (map.dragging.moved()) return; if (n === 1) return alTocar(p);
      const b = L.latLngBounds(g.l.map(x => x.ll)), a = px(b.getSouthWest()), c = px(b.getNorthEast());
      if (map.getZoom() >= 18.5 || Math.hypot(a.x - c.x, a.y - c.y) < 6) alGrupo(g.l); else vuela(b, { top: 130, bottom: 70, left: 50, right: 70 }, 19, 0.7); });
    return el;
  };
  const pinta = () => {
    const w = caja.clientWidth, h = caja.clientHeight, z = map.getZoom() - 1, G = []; if (!w) return;
    for (const p of T) { const q = px(p.ll); if (q.x < -40 || q.y < -40 || q.x > w + 40 || q.y > h + 40) continue;
      const g = !num && G.find(g => Math.abs(g.x - q.x) < LADO && Math.abs(g.y - q.y) < LADO); if (g) g.l.push(p); else G.push({ x: q.x, y: q.y, l: [p] }); }
    if (num) for (let i = 1; i < G.length; i++) { const g = G[i]; let k = 0; g.dx = 0; while (k++ < 6 && G.slice(0, i).some(o => Math.abs(o.x + (o.dx || 0) - g.x - g.dx) < 30 && Math.abs(o.y - g.y) < 30)) g.dx += 34; } // en una ruta se ven todas las paradas, aunque compartan edificio
    const quedan = new Map(), c0 = px(yo);
    for (const g of G) { const k = g.l.map(p => p.id).join(' '); let m = pintados.get(k);
      if (!m) { const el = boton(g), mk = new Pin(el, g.l[0].ll, 17).addTo(map); m = { el, q: el.querySelector('.q'), mk }; }
      else pintados.delete(k); m.el.style.marginLeft = -17 + (g.dx || 0) + 'px'; quedan.set(k, m); const q = px(g.l[0].ll); m.ang = (Math.atan2(q.x - c0.x, c0.y - q.y) + TAU) % TAU; const p = g.l[0], uno = g.l.length === 1;
      m.el.classList.toggle('sel', g.l.some(x => x.id === sel)); m.el.classList.toggle('vis', uno && vistos.set.has(p.id));
      const libre = uno && z >= (num ? 13.5 : 15.4) && !G.some(o => o !== g && Math.abs(o.y - g.y) < 24 && o.x + (o.dx || 0) > g.x + (g.dx || 0) && o.x + (o.dx || 0) - g.x - (g.dx || 0) < 40 + Math.min(150, p.n.length * 7)); let nm = m.el.querySelector('.nm');
      if (libre && !nm) { nm = document.createElement('span'); nm.className = 'nm'; nm.setAttribute('aria-hidden', 'true'); nm.textContent = p.n; m.el.append(nm); } else if (!libre && nm) nm.remove(); }
    for (const m of pintados.values()) m.mk.remove(); pintados = quedan;
  };
  const vuela = (b, m, mz, s = 0.6) => { map.stop(); const o = { paddingTopLeft: [m.left, m.top], paddingBottomRight: [m.right, m.bottom], maxZoom: mz }; if (quieto() || !caja.clientWidth) map.fitBounds(b, { ...o, animate: false }); else map.flyToBounds(b, { ...o, duration: s }); };
  const centroDe = () => { const c = map.getCenter(); return [c.lat, c.lng]; };
  let mano = false; const toca = () => { mano = true; }; map.on('dragstart', toca); caja.addEventListener('wheel', toca, { passive: true }); caja.addEventListener('touchmove', toca, { passive: true }); caja.addEventListener('dblclick', toca); caja.addEventListener('keydown', toca);
  // si el gesto se corta a medias (una llamada, un aviso), el mapa se vuelve a dibujar igual
  for (const e of ['touchend', 'touchcancel']) caja.addEventListener(e, () => setTimeout(() => { if (caja.isConnected && !map._animatingZoom && nombres._zoom !== map.getZoom()) map.fire('moveend'); }, 600), { passive: true });
  map.on('moveend', () => { pinta(); if (mano && !map._animatingZoom) { mano = false; alMover(centroDe()); } }); map.on('resize', pinta); map.on('click', () => alFondo?.());
  let raya = null; const pintaRaya = () => { raya?.remove(); raya = num ? L.polyline(T.map(p => p.ll), { color: '#1f4fd8', weight: 5, dashArray: '1 10', lineCap: 'round', interactive: false, className: 'raya' }).addTo(map) : null; };
  const caja0 = () => { const k = alc / 111320, x = k / Math.cos(yo[0] * Math.PI / 180); return [[yo[0] - k, yo[1] - x], [yo[0] + k, yo[1] + x]]; };
  await Promise.race([lista1, new Promise(r => setTimeout(r, 7000))]); if (fallan() > 3 && !caja.querySelector('.leaflet-tile-loaded')) { map.remove(); throw new Error('sin calles'); }
  return {
    pon(lista, vis, ruta) { T = lista; num = !!ruta; pintaRaya(); vistos.set = vis; for (const m of pintados.values()) m.mk.remove(); pintados = new Map(); pinta(); },
    marca(id) { sel = id || ''; pinta(); },
    radar(ll, m, encaja) { yo = ll; alc = m; radM.setLatLng(ll); yoM.setLatLng(ll); radi.lastChild.textContent = dist(m); mide(true); if (encaja) vuela(caja0(), margen, 18, 0.8); else pinta(); },
    margen(m) { margen = { ...margen, ...m }; },
    ve(ll, z) { map.stop(); z = z ? z + 1 : Math.max(map.getZoom(), 16.4); if (quieto()) map.setView(ll, z, { animate: false }); else map.flyTo(ll, z, { duration: 0.7 }); },
    encaja(lista) { if (lista.length) vuela(L.latLngBounds(lista.map(p => p.ll)), { top: margen.top + 14, bottom: margen.bottom + 14, left: 34, right: 64 }, 17, 0.7); },
    rumbo(g) { const i = punto.firstChild; i.hidden = g === null; if (g !== null) i.style.transform = `rotate(${g}deg)`; },
    giraRapido() { if (quieto()) return 0; giro.playbackRate = 7; setTimeout(() => { giro.playbackRate = 1; }, 1100); return 950; },
    mide() { map.invalidateSize({ animate: false, pan: false }); mide(true); },
    centro: centroDe, get roto() { return fallan(); }, get radio() { return r0; },
    // lo que usa el resto de la app, con las mismas medidas de siempre
    map: { project: ([x, y]) => px([y, x]), panBy(d, o = {}, e) { if (e?.originalEvent) mano = true; map.panBy(d, an((o.duration ?? 250) / 1000)); }, easeTo({ zoom, duration = 200 }) { map.setZoom(zoom + 1, an(duration / 1000)); }, getZoom: () => map.getZoom() - 1, leaflet: map },
  };
}
