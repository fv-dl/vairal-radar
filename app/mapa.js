// Mapa: MapLibre con calles de OpenFreeMap, con los colores del radar. Los sitios son botones encima.
const F = ['Noto Sans Regular'], FB = ['Noto Sans Bold'], nombre = ['coalesce', ['get', 'name:es'], ['get', 'name']];
const linea = (id, clases, color, w, extra = {}) => ({ id, type: 'line', source: 'm', 'source-layer': 'transportation', filter: ['match', ['get', 'class'], clases, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], ...w] }, ...extra });
const ESTILO = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { m: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#f3efe6' } },
    { id: 'verde', type: 'fill', source: 'm', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false], paint: { 'fill-color': '#d3e4c4' } },
    { id: 'parque', type: 'fill', source: 'm', 'source-layer': 'park', paint: { 'fill-color': '#c7ddb5', 'fill-opacity': 0.8 } },
    { id: 'agua', type: 'fill', source: 'm', 'source-layer': 'water', paint: { 'fill-color': '#a9d8f2' } },
    { id: 'rio', type: 'line', source: 'm', 'source-layer': 'waterway', paint: { 'line-color': '#a9d8f2', 'line-width': 2 } },
    { id: 'casas', type: 'fill', source: 'm', 'source-layer': 'building', minzoom: 15, paint: { 'fill-color': '#e6dfd0' } },
    linea('b1', ['minor', 'service', 'tertiary'], '#d8d0bf', [13, 1, 16, 9, 19, 40], { minzoom: 13 }), linea('b2', ['motorway', 'trunk', 'primary', 'secondary'], '#d9b765', [9, 1.6, 13, 5, 16, 15, 19, 60]),
    linea('peaton', ['path', 'pedestrian'], '#ffffff', [14, 1, 17, 5], { minzoom: 14 }), linea('c1', ['minor', 'service', 'tertiary'], '#ffffff', [12, 0.6, 13, 1, 16, 7, 19, 36], { minzoom: 12 }), linea('c2', ['motorway', 'trunk', 'primary', 'secondary'], '#fde9b4', [9, 1, 13, 3.6, 16, 12, 19, 56]),
    linea('tren', ['rail'], '#b9b2a4', [11, 0.8, 16, 2.4]),
    { id: 'calles', type: 'symbol', source: 'm', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': nombre, 'text-font': F, 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 18, 14] }, paint: { 'text-color': '#3d4667', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } },
    { id: 'metro', type: 'symbol', source: 'm', 'source-layer': 'poi', minzoom: 14.5, filter: ['match', ['get', 'subclass'], ['subway', 'station'], true, false], layout: { 'text-field': nombre, 'text-font': FB, 'text-size': 11, 'text-max-width': 7 }, paint: { 'text-color': '#1c45a5', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } },
    { id: 'zonas', type: 'symbol', source: 'm', 'source-layer': 'place', filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter', 'town', 'village', 'city'], true, false], maxzoom: 15.5, layout: { 'text-field': nombre, 'text-font': FB, 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 14, 14], 'text-max-width': 8 }, paint: { 'text-color': '#16204a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } },
  ],
};
const LADO = 41; // separación mínima en píxeles antes de juntar sitios

export async function crearMapa(caja, { centro, textos, icono, alTocar, alGrupo, alMover, alFondo }) {
  await new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/maplibre-gl.css'; l.onload = l.onerror = r; document.head.prepend(l); });
  const ml = await import('../lib/maplibre-gl.mjs');
  const map = new ml.Map({ container: caja, style: ESTILO, center: [centro[1], centro[0]], zoom: 14.6, minZoom: 7, maxZoom: 19, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false, padding: { top: 0, bottom: 0 }, fadeDuration: 0,
    locale: { 'Map.Title': textos.mapa, 'CooperativeGesturesHandler.WindowsHelpText': textos.rueda, 'CooperativeGesturesHandler.MacHelpText': textos.ruedaM, 'CooperativeGesturesHandler.MobileHelpText': textos.dedos } });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation?.();
  map.addControl(new ml.AttributionControl({ compact: false }), 'bottom-left');
  let L = [], num = false, pintados = new Map(), sel = '', yo = null, roto = 0; const vistos = { set: new Set() };
  map.on('error', () => { roto++; });
  const boton = g => {
    const n = g.l.length, p = g.l[0], el = document.createElement('button'); el.type = 'button';
    if (n > 1) { const nv = g.l.filter(x => x.nv).length; el.className = `mk ${nv === n ? 'nv' : nv ? 'mx' : ''}`; el.textContent = n; el.setAttribute('aria-label', textos.mismo.replace('{n}', n)); el.title = g.l.slice(0, 6).map(x => x.n).join(', '); }
    else if (num) { el.className = 'mk nu'; el.textContent = L.indexOf(p) + 1; el.setAttribute('aria-label', `${L.indexOf(p) + 1}. ${p.n}`); }
    else { el.className = `mk ${p.nv ? 'nv' : ''}`; el.innerHTML = icono(p) + (p.sp ? '<svg class="es" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke-width="2" d="M12 1.5l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3z"/></svg>' : ''); el.setAttribute('aria-label', p.n); }
    el.addEventListener('click', e => { e.stopPropagation(); if (n === 1) return alTocar(p);
      const b = new ml.LngLatBounds(); g.l.forEach(x => b.extend([x.ll[1], x.ll[0]])); const a = map.project(b.getSouthWest()), c = map.project(b.getNorthEast());
      if (map.getZoom() >= 17.5 || Math.hypot(a.x - c.x, a.y - c.y) < 6) alGrupo(g.l); else map.fitBounds(b, { padding: 70, maxZoom: 18, duration: 350 }); });
    return el;
  };
  const pinta = () => {
    const w = caja.clientWidth, h = caja.clientHeight, z = map.getZoom(), G = [];
    for (const p of L) { const q = map.project([p.ll[1], p.ll[0]]); if (q.x < -40 || q.y < -40 || q.x > w + 40 || q.y > h + 40) continue;
      const g = !num && G.find(g => Math.abs(g.x - q.x) < LADO && Math.abs(g.y - q.y) < LADO); if (g) g.l.push(p); else G.push({ x: q.x, y: q.y, l: [p] }); }
    if (num) for (let i = 1; i < G.length; i++) { const g = G[i]; let k = 0; g.dx = 0; while (k++ < 6 && G.slice(0, i).some(o => Math.abs(o.x + (o.dx || 0) - g.x - g.dx) < 30 && Math.abs(o.y - g.y) < 30)) g.dx += 34; } // en una ruta se ven todas las paradas, aunque compartan edificio
    const quedan = new Map();
    for (const g of G) { const k = g.l.map(p => p.id).join(' '); let m = pintados.get(k);
      if (!m) { const el = boton(g); m = { el, mk: new ml.Marker({ element: el }).setLngLat([g.l[0].ll[1], g.l[0].ll[0]]).addTo(map) }; }
      else pintados.delete(k); m.mk.setOffset([g.dx || 0, 0]); quedan.set(k, m); const p = g.l[0], uno = g.l.length === 1;
      m.el.classList.toggle('sel', g.l.some(x => x.id === sel)); m.el.classList.toggle('vis', uno && vistos.set.has(p.id));
      const libre = uno && z >= (num ? 13.5 : 15.6) && !G.some(o => o !== g && Math.abs(o.y - g.y) < 24 && o.x + (o.dx || 0) > g.x + (g.dx || 0) && o.x + (o.dx || 0) - g.x - (g.dx || 0) < 40 + Math.min(150, p.n.length * 7)); let nm = m.el.querySelector('.nm');
      if (libre && !nm) { nm = document.createElement('span'); nm.className = 'nm'; nm.setAttribute('aria-hidden', 'true'); nm.textContent = p.n; m.el.append(nm); } else if (!libre && nm) nm.remove(); }
    for (const m of pintados.values()) m.mk.remove(); pintados = quedan;
  };
  map.on('moveend', e => { pinta(); if (e.originalEvent || e.mano) alMover(centroDe()); }); map.on('resize', pinta); map.on('click', () => alFondo?.());
  function raya() { const d = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: num ? L.map(p => [p.ll[1], p.ll[0]]) : [] } }, s = map.getSource('ruta'); if (s) return s.setData(d); if (!num) return; try { map.addSource('ruta', { type: 'geojson', data: d }); map.addLayer({ id: 'ruta', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1c45a5', 'line-width': 5, 'line-dasharray': [1.6, 1.6] } }); } catch { map.once('load', raya); } }
  const centroDe = () => { const c = map.getCenter(); return [c.lat, c.lng]; };
  await new Promise(r => { map.once('styledata', r); setTimeout(r, 4000); });
  return {
    pon(lista, vis, ruta) { L = lista; num = !!ruta; raya(); vistos.set = vis; for (const m of pintados.values()) m.mk.remove(); pintados = new Map(); pinta(); },
    marca(id) { sel = id || ''; pinta(); },
    ve(ll, z) { map.easeTo({ center: [ll[1], ll[0]], zoom: z ?? Math.max(map.getZoom(), 14.6), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450 }); },
    encaja(lista) { if (!lista.length) return; const b = new ml.LngLatBounds(); lista.forEach(p => b.extend([p.ll[1], p.ll[0]])); map.fitBounds(b, { padding: 56, maxZoom: 16, duration: 350 }); },
    yo(ll) { if (!ll) { yo?.remove(); yo = null; return; } if (!yo) { const e = document.createElement('div'); e.className = 'yo'; yo = new ml.Marker({ element: e }).setLngLat([ll[1], ll[0]]).addTo(map); } else yo.setLngLat([ll[1], ll[0]]); },
    zoom(d) { map.easeTo({ zoom: map.getZoom() + d, duration: 200 }, { mano: true }); },
    mide() { map.resize(); },
    centro: centroDe, get roto() { return roto; }, map,
  };
}
