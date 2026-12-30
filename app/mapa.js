// El radar encima del mapa de Madrid: calles de OpenFreeMap (MapLibre), anillos de distancia reales, barrido y los sitios como botones cuadrados.
const F = ['Noto Sans Regular'], FB = ['Noto Sans Bold'], nombre = ['coalesce', ['get', 'name:es'], ['get', 'name']];
const linea = (id, clases, color, w, extra = {}) => ({ id, type: 'line', source: 'm', 'source-layer': 'transportation', filter: ['match', ['get', 'class'], clases, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], ...w] }, ...extra });
const ESTILO = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { m: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#e4e7ec' } },
    { id: 'verde', type: 'fill', source: 'm', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false], paint: { 'fill-color': '#cde3cd' } },
    { id: 'parque', type: 'fill', source: 'm', 'source-layer': 'park', paint: { 'fill-color': '#c3dfc4', 'fill-opacity': 0.9 } },
    { id: 'agua', type: 'fill', source: 'm', 'source-layer': 'water', paint: { 'fill-color': '#a9d0ea' } },
    { id: 'rio', type: 'line', source: 'm', 'source-layer': 'waterway', paint: { 'line-color': '#a9d0ea', 'line-width': 2 } },
    { id: 'casas', type: 'fill', source: 'm', 'source-layer': 'building', minzoom: 15, paint: { 'fill-color': '#d9dde4' } },
    linea('b1', ['minor', 'service', 'tertiary'], '#c6ccd6', [13, 1, 16, 9, 19, 40], { minzoom: 13 }), linea('b2', ['motorway', 'trunk', 'primary', 'secondary'], '#c9bd9d', [9, 1.6, 13, 5, 16, 15, 19, 60]),
    linea('peaton', ['path', 'pedestrian'], '#ffffff', [14, 1, 17, 5], { minzoom: 14 }), linea('c1', ['minor', 'service', 'tertiary'], '#ffffff', [12, 0.6, 13, 1, 16, 7, 19, 36], { minzoom: 12 }), linea('c2', ['motorway', 'trunk', 'primary', 'secondary'], '#fbf0d6', [9, 1, 13, 3.6, 16, 12, 19, 56]),
    linea('tren', ['rail'], '#b3b9c4', [11, 0.8, 16, 2.4]),
    { id: 'calles', type: 'symbol', source: 'm', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': nombre, 'text-font': F, 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 18, 14] }, paint: { 'text-color': '#4b5261', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } },
    { id: 'metro', type: 'symbol', source: 'm', 'source-layer': 'poi', minzoom: 14.5, filter: ['match', ['get', 'subclass'], ['subway', 'station'], true, false], layout: { 'text-field': nombre, 'text-font': FB, 'text-size': 11, 'text-max-width': 7 }, paint: { 'text-color': '#1f4fd8', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } },
    { id: 'zonas', type: 'symbol', source: 'm', 'source-layer': 'place', filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter', 'town', 'village', 'city'], true, false], maxzoom: 15.5, layout: { 'text-field': nombre, 'text-font': FB, 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 14, 14], 'text-max-width': 8 }, paint: { 'text-color': '#14161c', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } },
  ],
};
const LADO = 38, VUELTA = 6400; // separación mínima en píxeles antes de juntar sitios y milisegundos que tarda el barrido en dar una vuelta
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const dist = m => m < 1000 ? `${m} m` : `${String(m / 1000).replace('.', ',')} km`;

export async function crearMapa(caja, { centro, textos, icono, clase, alTocar, alGrupo, alMover, alFondo }) {
  await new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/maplibre-gl.css'; l.onload = l.onerror = r; document.head.prepend(l); });
  const ml = await import('../lib/maplibre-gl.mjs');
  const map = new ml.Map({ container: caja, style: ESTILO, center: [centro[1], centro[0]], zoom: 14.4, minZoom: 7, maxZoom: 19, attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0, locale: { 'Map.Title': textos.mapa } });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation?.();
  let L = [], num = false, pintados = new Map(), sel = '', roto = 0, yo = centro, alc = 1000, margen = { top: 110, bottom: 30, left: 14, right: 60 }; const vistos = { set: new Set() };
  map.on('error', () => { roto++; });

  // ---------- radar: va dentro de un marcador fijo en vuestra posición, así crece y encoge con el mapa ----------
  const rad = document.createElement('div'); rad.className = 'rad'; rad.setAttribute('aria-hidden', 'true');
  rad.innerHTML = '<i class="cono"></i><svg viewBox="-100 -100 200 200"><circle r="99.4"/><circle r="66.6"/><circle r="33.3"/><path d="M-100 0H100M0-100V100"/></svg><b></b>';
  const radM = new ml.Marker({ element: rad }).setLngLat([centro[1], centro[0]]).addTo(map), cono = rad.firstChild;
  const punto = document.createElement('div'); punto.className = 'aqui'; punto.innerHTML = '<i hidden></i>'; const yoM = new ml.Marker({ element: punto }).setLngLat([centro[1], centro[0]]).addTo(map);
  const giro = cono.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: VUELTA, iterations: Infinity }); if (quieto()) giro.cancel();
  let z0 = -1; const mide = f => { const z = map.getZoom(); if (z === z0 && !f) return; z0 = z; const r = alc / (40075016.7 * Math.cos(yo[0] * Math.PI / 180) / (512 * 2 ** z)); rad.style.width = rad.style.height = `${(r * 2).toFixed(1)}px`; rad.classList.toggle('lejos', r > 1500 || r < 34); rad.classList.toggle('mini', r < 80); };
  map.on('move', () => mide());
  // el barrido ilumina cada sitio al pasar por encima
  let ant = 0; setInterval(() => { if (document.hidden || quieto() || !caja.offsetParent || giro.playState !== 'running') return; const a = (giro.currentTime % VUELTA) / VUELTA * TAU;
    for (const m of pintados.values()) if (ant < a ? m.ang > ant && m.ang <= a : m.ang > ant || m.ang <= a) m.q?.animate([{ transform: 'none' }, { transform: 'scale(1.22)', offset: 0.25 }, { transform: 'none' }], { duration: 650, easing: 'ease-out' }); ant = a; }, 90);

  const boton = g => {
    const n = g.l.length, p = g.l[0], el = document.createElement('button'); el.type = 'button';
    if (n > 1) { const cer = g.l.every(x => / ?cer/.test(clase(x))); el.className = `mk gr ${clase(p).replace('cer', '')} ${cer ? 'cer' : ''}`; el.innerHTML = `${icono(p)}<b class="cu">${n}</b>`; el.setAttribute('aria-label', textos.mismo.replace('{n}', n)); el.title = g.l.slice(0, 6).map(x => x.n).join(', '); }
    else if (num) { el.className = 'mk nu'; el.innerHTML = `<span class="q">${L.indexOf(p) + 1}</span>`; el.setAttribute('aria-label', `${L.indexOf(p) + 1}. ${p.n}`); }
    else { el.className = `mk ${clase(p)}`; el.innerHTML = icono(p); el.setAttribute('aria-label', p.n); }
    el.addEventListener('click', e => { e.stopPropagation(); if (n === 1) return alTocar(p);
      const b = new ml.LngLatBounds(); g.l.forEach(x => b.extend([x.ll[1], x.ll[0]])); const a = map.project(b.getSouthWest()), c = map.project(b.getNorthEast());
      if (map.getZoom() >= 17.5 || Math.hypot(a.x - c.x, a.y - c.y) < 6) alGrupo(g.l); else map.fitBounds(b, { padding: { top: 130, bottom: 70, left: 50, right: 70 }, maxZoom: 18, duration: quieto() ? 0 : 350 }); });
    return el;
  };
  const pinta = () => {
    const w = caja.clientWidth, h = caja.clientHeight, z = map.getZoom(), G = [];
    for (const p of L) { const q = map.project([p.ll[1], p.ll[0]]); if (q.x < -40 || q.y < -40 || q.x > w + 40 || q.y > h + 40) continue;
      const g = !num && G.find(g => Math.abs(g.x - q.x) < LADO && Math.abs(g.y - q.y) < LADO); if (g) g.l.push(p); else G.push({ x: q.x, y: q.y, l: [p] }); }
    if (num) for (let i = 1; i < G.length; i++) { const g = G[i]; let k = 0; g.dx = 0; while (k++ < 6 && G.slice(0, i).some(o => Math.abs(o.x + (o.dx || 0) - g.x - g.dx) < 30 && Math.abs(o.y - g.y) < 30)) g.dx += 34; } // en una ruta se ven todas las paradas, aunque compartan edificio
    const quedan = new Map(), c0 = map.project([yo[1], yo[0]]);
    for (const g of G) { const k = g.l.map(p => p.id).join(' '); let m = pintados.get(k);
      if (!m) { const el = boton(g); m = { el, q: el.querySelector('.q'), mk: new ml.Marker({ element: el }).setLngLat([g.l[0].ll[1], g.l[0].ll[0]]).addTo(map) }; }
      else pintados.delete(k); m.mk.setOffset([g.dx || 0, 0]); quedan.set(k, m); const q = map.project([g.l[0].ll[1], g.l[0].ll[0]]); m.ang = (Math.atan2(q.x - c0.x, c0.y - q.y) + TAU) % TAU; const p = g.l[0], uno = g.l.length === 1;
      m.el.classList.toggle('sel', g.l.some(x => x.id === sel)); m.el.classList.toggle('vis', uno && vistos.set.has(p.id));
      const libre = uno && z >= (num ? 13.5 : 15.4) && !G.some(o => o !== g && Math.abs(o.y - g.y) < 24 && o.x + (o.dx || 0) > g.x + (g.dx || 0) && o.x + (o.dx || 0) - g.x - (g.dx || 0) < 40 + Math.min(150, p.n.length * 7)); let nm = m.el.querySelector('.nm');
      if (libre && !nm) { nm = document.createElement('span'); nm.className = 'nm'; nm.setAttribute('aria-hidden', 'true'); nm.textContent = p.n; m.el.append(nm); } else if (!libre && nm) nm.remove(); }
    for (const m of pintados.values()) m.mk.remove(); pintados = quedan;
  };
  const centroDe = () => { const c = map.getCenter(); return [c.lat, c.lng]; };
  map.on('moveend', e => { pinta(); if (e.originalEvent) alMover(centroDe()); }); map.on('resize', pinta); map.on('click', () => alFondo?.());
  function raya() { const d = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: num ? L.map(p => [p.ll[1], p.ll[0]]) : [] } }, s = map.getSource('ruta'); if (s) return s.setData(d); if (!num) return; try { map.addSource('ruta', { type: 'geojson', data: d }); map.addLayer({ id: 'ruta', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1f4fd8', 'line-width': 5, 'line-dasharray': [1, 1.8] } }); } catch { map.once('styledata', raya); } }
  const caja0 = () => { const k = alc / 111320, x = k / Math.cos(yo[0] * Math.PI / 180); return [[yo[1] - x, yo[0] - k], [yo[1] + x, yo[0] + k]]; };
  await new Promise(r => { map.once('styledata', r); setTimeout(r, 4000); });
  return {
    pon(lista, vis, ruta) { L = lista; num = !!ruta; raya(); vistos.set = vis; for (const m of pintados.values()) m.mk.remove(); pintados = new Map(); pinta(); },
    marca(id) { sel = id || ''; pinta(); },
    radar(ll, m, encaja) { yo = ll; alc = m; radM.setLngLat([ll[1], ll[0]]); yoM.setLngLat([ll[1], ll[0]]); rad.lastChild.textContent = dist(m); mide(true); if (encaja) map.fitBounds(caja0(), { padding: margen, maxZoom: 17, duration: quieto() ? 0 : 500 }); else pinta(); },
    margen(m) { margen = { ...margen, ...m }; },
    ve(ll, z) { map.easeTo({ center: [ll[1], ll[0]], zoom: z ?? Math.max(map.getZoom(), 15.4), duration: quieto() ? 0 : 450, padding: { top: 0, bottom: 0, left: 0, right: 0 } }); },
    encaja(lista) { if (!lista.length) return; const b = new ml.LngLatBounds(); lista.forEach(p => b.extend([p.ll[1], p.ll[0]])); map.fitBounds(b, { padding: { top: margen.top + 14, bottom: margen.bottom + 14, left: 34, right: 64 }, maxZoom: 16, duration: quieto() ? 0 : 400 }); },
    rumbo(g) { const i = punto.firstChild; i.hidden = g === null; if (g !== null) i.style.transform = `rotate(${g}deg)`; },
    giraRapido() { if (quieto()) return 0; giro.playbackRate = 7; setTimeout(() => { giro.playbackRate = 1; }, 1100); return 950; },
    mide() { map.resize(); mide(true); },
    centro: centroDe, get roto() { return roto; }, get radio() { return parseFloat(rad.style.width) / 2; }, map,
  };
}
