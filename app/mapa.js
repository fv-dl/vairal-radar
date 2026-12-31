// El radar encima del plano de Madrid: anillos a 5, 10 y 20 minutos a pie, barrido y los sitios. Los ocho primeros, con su nombre; los 24 siguientes, con su dibujo; el resto, puntos.
import { L, Calles, Rotulos, prepara, fallan } from './plano.js';
import { vivo, despierta } from './mueve.js';
import { CIU } from './ciudad.js';
const VUELTA = 6400, MED = [15, 11, 5], VEINTE = 1248; // lo que tarda el barrido en dar una vuelta, medio lado de cada tamaño y los metros que se andan en veinte minutos
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const Pin = L.Marker.extend({ options: { interactive: false, keyboard: false }, initialize(el, ll, medio) { L.Marker.prototype.initialize.call(this, ll, { icon: { options: {}, createIcon: () => el, createShadow: () => null } }); this.medio(medio, el); }, medio(m, el = this._icon) { el.style.marginLeft = el.style.marginTop = -m + 'px'; } });

export async function crearMapa(caja, { centro, textos, icono, clase, alTocar, alGrupo, alMover, alFondo }) {
  await prepara(); await Promise.race([document.fonts?.load('700 12px Archivo').catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
  const map = L.map(caja, { center: centro, zoom: 15.4, minZoom: 8, maxZoom: 20, zoomSnap: 0, zoomDelta: 1, wheelPxPerZoomLevel: 90, zoomControl: false, attributionControl: false, bounceAtZoomLimits: false, maxBounds: CIU.caja, maxBoundsViscosity: 0.6 });
  caja.setAttribute('role', 'region'); caja.setAttribute('aria-label', textos.mapa); map.createPane('rotulos').style.zIndex = 300; map.getPane('rotulos').style.pointerEvents = 'none'; map.createPane('radar').style.zIndex = 500; map.getPane('radar').style.pointerEvents = 'none';
  const calles = new Calles(), nombres = new Rotulos(); calles.on('tileunload', e => { if (e.tile?.getContext) e.tile.width = e.tile.height = 0; }); /* Safari tarda en soltar los lienzos */ let primera; const lista1 = new Promise(r => { primera = r; }); calles.on('hecho', () => { nombres.pronto(); primera(); }); let tF = 0, nF = 0; const otraVez = () => { clearTimeout(tF); tF = setTimeout(() => { nF++; if (caja.isConnected) calles.repasa(); }, Math.min(60000, 4000 * 2 ** nF)); }; /* las calles que no han llegado se piden otra vez, cada vez más tarde */ calles.on('falla', otraVez); addEventListener('online', () => { nF = 0; otraVez(); }); calles.on('load', () => primera()); calles.addTo(map); nombres.addTo(map);
  let T = [], num = false, pintados = new Map(), sel = '', yo = centro, alc = VEINTE, casa = false, margen = { top: 40, bottom: 190, left: 40, right: 84 }; const vistos = { set: new Set() };
  const px = ll => map.latLngToContainerPoint(ll), an = s => quieto() || !s ? { animate: false } : { animate: true, duration: s };

  // ---------- radar: va fijo en vuestra posición, así crece y encoge con el mapa ----------
  const rad = document.createElement('div'); rad.className = 'rad'; rad.setAttribute('aria-hidden', 'true');
  rad.innerHTML = '<div class="radi"><i class="cono"></i><svg viewBox="-100 -100 200 200"><circle r="99.6"/><circle r="50"/><circle r="25"/></svg><b style="left:0">20 min</b><b style="left:25%">10 min</b><b style="left:37.5%">5 min</b></div>';
  const radM = new Pin(rad, centro, 0); radM.options.pane = 'radar'; radM.addTo(map); const radi = rad.firstChild, cono = radi.firstChild;
  const punto = document.createElement('div'); punto.className = 'aqui'; punto.innerHTML = '<i hidden></i>'; const yoM = new Pin(punto, centro, 12).addTo(map);
  const giro = cono.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: VUELTA, iterations: 4 }); if (quieto()) giro.cancel(); // cuatro vueltas y descansa; vuelve a girar al mover el mapa o al buscar
  const barre = () => { if (quieto() || giro.playState === 'running') return; giro.play(); cono.style.opacity = 1; }; cono.style.transition = 'opacity 0.42s linear'; giro.onfinish = () => { cono.style.opacity = 0; }; rad.style.visibility = 'hidden'; const luce = () => { rad.style.visibility = ''; };
  let z0 = -1, r0 = 1; const radio = z => alc / (40075016.7 * Math.cos(yo[0] * Math.PI / 180) / (256 * 2 ** z)), mide = f => { const z = map.getZoom(); if (z === z0 && !f) return; z0 = z; const r = r0 = radio(z); radi.style.width = radi.style.height = `${(r * 2).toFixed(1)}px`; radi.style.margin = `${(-r).toFixed(1)}px 0 0 ${(-r).toFixed(1)}px`; radi.style.transform = 'none'; rad.classList.toggle('lejos', r > 2600 || r < 34); rad.classList.toggle('mini', r < 110); rad.classList.toggle('medio', r < 300); rad.classList.toggle('corto', r < 200); };
  map.on('zoom', () => mide()); map.on('zoomanim', e => { radi.style.transform = `scale(${radio(e.zoom) / r0})`; });
  // el barrido ilumina cada sitio al pasar por encima
  let ant = 0; setInterval(() => { if (document.hidden || quieto() || !caja.offsetParent || giro.playState !== 'running') return; const v = giro.playbackRate || 1, a = (giro.currentTime % VUELTA) / VUELTA * TAU, b = (a + 200 * v / VUELTA * TAU) % TAU, falta = x => (x - a + TAU) % TAU / TAU * VUELTA / v; // se mira lo que tocará en los próximos 200 ms y se deja encargado para su momento
    for (const m of pintados.values()) if (ant < b ? m.ang > ant && m.ang <= b : m.ang > ant || m.ang <= b) { const d = falta(m.ang); m.q?.animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: 0.3 }, { transform: 'none' }], { duration: 420, delay: d > VUELTA / 2 ? 0 : d, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' }); } ant = b; }, 100);

  let kT = ''; let conNota = null; // cuando manda el viralómetro, los sitios con nota salen con su número y los demás, como puntos
  const boton = g => {
    const n = g.l.length, p = g.l[0], el = document.createElement('button'); el.type = 'button';
    if (num) { el.className = 'mk nu'; el.innerHTML = `<span class="q">${T.indexOf(p) + 1}</span>`; el.setAttribute('aria-label', `${T.indexOf(p) + 1}. ${p.n}`); }
    else if (n > 1) { el.className = `mk gr m1 ${g.l.every(x => /(^| )cer/.test(clase(x))) ? 'cer' : ''}`; el.innerHTML = `<span class="q cu">${n}</span>`; el.setAttribute('aria-label', textos.mismo.replace('{n}', n)); el.title = g.l.slice(0, 6).map(x => x.n).join(', '); }
    else { el.className = `mk m${g.t} ${clase(p)}`; el.innerHTML = icono(p); el.setAttribute('aria-label', p.n); }
    el.tabIndex = -1; // con el teclado se va por la lista, que tiene los mismos sitios
    el.addEventListener('click', e => { e.stopPropagation(); if (map.dragging.moved()) return; if (n === 1) return alTocar(p); alGrupo(g.l); });
    return el;
  };
  // Los sitios nacen en onda desde vuestra posición. Al acercar, cada uno sale del grupo donde estaba; al alejar, vuelve a él
  const MUELLE = 'cubic-bezier(0.3, 1.25, 0.5, 1)', nace = (m, de, d) => { if (!de && m.el.classList.contains('m2')) return; /* los puntos ya están: solo nacen los que tienen dibujo o número */ const x = [...m.el.children]; if (de) { const k = `translate(${de.x.toFixed(1)}px, ${de.y.toFixed(1)}px)`; x.forEach(e => e.classList.contains('nm') ? 0 : e.animate([{ transform: k + ' scale(0.8)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)' })); } else x.forEach(e => e.classList.contains('nm') ? e.animate([{ opacity: 0 }, {}], { duration: 160, delay: d + 140, fill: 'backwards' }) : e.animate([{ transform: 'scale(0.3)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: d, easing: MUELLE, fill: 'backwards' })); };
  const muere = (m, a) => { const e = m.el; e.style.pointerEvents = 'none'; e.setAttribute('aria-hidden', 'true'); e.tabIndex = -1; e.classList.add('ido'); const k = a ? `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) scale(0.8)` : 'scale(0)'; let f; for (const x of e.children) f = x.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: k, opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }); const fin = () => m.mk.remove(); if (f) f.onfinish = f.oncancel = fin; else fin(); };
  const pinta = (nuevos) => {
    const w = caja.clientWidth, h = caja.clientHeight, G = [], NM = []; if (!w) return;
    // Por orden de la lista: cada sitio se queda con el tamaño más grande que le toca y que cabe. Los que comparten portal van en un cuadro con su número
    const cupo = conNota ? (casa ? [7, 12, 40] : [16, 28, 60]) : casa ? [0, 9, 26] : [8, 24, 70], choca = (a, b, m) => Math.abs(a.x - b.x) < m + MED[b.t] + 2 && Math.abs(a.y - b.y) < m + MED[b.t] + 2, elegido = T.find(p => p.id === sel), orden = elegido && !num ? [elegido, ...T.filter(p => p !== elegido)] : T;
    const y0 = px(yo), rot = [0.5, 0.25].map(f => y0.x - r0 * f); // los puntos no tapan los minutos del radar
    for (const p of orden) { const q = px(p.ll); if (q.x < -20 || q.y < -20 || q.x > w + 20 || q.y > h + 20) continue; if (num) { let dx = 0; while (G.some(o => Math.abs(o.y - q.y) < 30 && Math.abs(o.x + (o.dx || 0) - q.x - dx) < 34)) dx += 36; G.push({ x: q.x, y: q.y, dx, l: [p], t: 0 }); continue; }
      const j = G.find(g => Math.abs(g.l[0].ll[0] - p.ll[0]) < 0.00007 && Math.abs(g.l[0].ll[1] - p.ll[1]) < 0.00009); if (j && p.id !== sel && j.l[0].id !== sel && !casa) { if (j.l.length === 1 && j.t > 1) { if (G.some(g => g !== j && choca(j, g, MED[1]))) continue; j.t = 1; } j.l.push(p); continue; }
      const g = { x: q.x, y: q.y, l: [p] }; for (let n = p.id === sel ? 0 : conNota && !conNota(p) ? 2 : cupo[0] > 0 ? 0 : cupo[1] > 0 ? 1 : 2; n < 3; n++) if ((cupo[n] > 0 || p.id === sel) && !G.some(o => choca(g, o, MED[n]))) { g.t = n; break; } if (g.t === undefined) { if (p.id === sel) g.t = 0; else continue; } if (g.t > 0 && Math.abs(q.y - y0.y) < 17 && rot.some(x => Math.abs(q.x - x) < 34)) continue; cupo[g.t]--; G.push(g); }
    const quedan = new Map(), c0 = px(yo), va = vivo(), antes = new Map(), ahora = new Map(), diag = Math.hypot(w, h), salen = nuevos || pintados; if (va) for (const [k, m] of salen) if (m.ll) { const q = px(m.ll); for (const id of k.split(' ')) if (id[0] !== '~') antes.set(id, q); }
    for (const g of G) { const k = g.l.map(p => p.id).join(' ') + (g.l.length > 1 || num ? '' : ' ~' + g.t + (conNota?.(g.l[0]) ? 'n' : '')); let m = pintados.get(k);
      if (!m) { const el = boton(g), mk = new Pin(el, g.l[0].ll, num ? 17 : MED[g.t]).addTo(map); m = { el, q: el.querySelector('.q'), mk, nace: va && !(nuevos && nuevos.has(k)) }; }
      else pintados.delete(k); m.el.style.marginLeft = -(num ? 17 : MED[g.t]) + (g.dx || 0) + 'px'; quedan.set(k, m); m.ll = g.l[0].ll; const q = px(m.ll); if (va) for (const x of g.l) ahora.set(x.id, q); m.ang = (Math.atan2(q.x - c0.x, c0.y - q.y) + TAU) % TAU; const p = g.l[0], uno = g.l.length === 1;
      m.el.classList.toggle('sel', g.l.some(x => x.id === sel)); m.el.classList.toggle('vis', uno && vistos.set.has(p.id));
      const an = Math.min(150, p.n.length * 6.6) + 6, entra = g.x + (g.dx || 0) + 22 + an < w - (w < 700 && g.y < 220 ? 66 : 4), cabe = entra && !G.some(o => { if (o === g) return false; const r = num ? 15 : MED[o.t]; return Math.abs(o.y - g.y) < r + 9 && o.x + (o.dx || 0) + r > g.x + (g.dx || 0) + 15 && o.x + (o.dx || 0) - r < g.x + (g.dx || 0) + 20 + an; }) && !NM.some(b => Math.abs(b[1] - g.y) < 17 && b[0] < g.x + 20 + an && b[0] + b[2] > g.x + 20), libre = uno && !casa && (num || g.t === 0) && (cabe || entra && p.id === sel); if (libre) NM.push([g.x + 20, g.y, an]); let nm = m.el.querySelector('.nm');
      if (libre && !nm) { nm = document.createElement('span'); nm.className = 'nm'; nm.setAttribute('aria-hidden', 'true'); nm.textContent = p.n; m.el.append(nm); } else if (!libre && nm) nm.remove();
      if (m.nace) { m.nace = false; const v = g.l.map(x => antes.get(x.id)).find(Boolean), de = v && { x: v.x - q.x - (g.dx || 0), y: v.y - q.y }; if (de && Math.hypot(de.x, de.y) < 4) continue; nace(m, de && Math.hypot(de.x, de.y) < 420 ? de : null, nuevos || !antes.size ? Math.hypot(q.x - c0.x, q.y - c0.y) / diag * 260 : Math.random() * 60); } }
    for (const [k, m] of salen) if (!quedan.has(k) || nuevos) { const id = k.split(' ').find(x => ahora.has(x)), a = ahora.get(id), b = va && m.ll && px(m.ll); if (!va || quedan.has(k) || !b) m.mk.remove(); else muere(m, a && { x: a.x - b.x, y: a.y - b.y }); } pintados = quedan;
  };
  const vuela = (b, m, mz, s = 0.6) => { map.stop(); const o = { paddingTopLeft: [m.left, m.top], paddingBottomRight: [m.right, m.bottom], maxZoom: mz }; if (quieto() || !caja.clientWidth) map.fitBounds(b, { ...o, animate: false }); else map.flyToBounds(b, { ...o, duration: s }); };
  const centroDe = () => { const c = map.getCenter(); return [c.lat, c.lng]; };
  let mano = false; const toca = () => { mano = true; }; map.on('dragstart', toca); map.on('dragstart click', barre); caja.addEventListener('wheel', toca, { passive: true }); caja.addEventListener('touchmove', toca, { passive: true }); caja.addEventListener('dblclick', toca); caja.addEventListener('keydown', toca);
  // si el gesto se corta a medias (una llamada, un aviso), el mapa se vuelve a dibujar igual
  for (const e of ['touchend', 'touchcancel']) caja.addEventListener(e, () => setTimeout(() => { if (caja.isConnected && !map._animatingZoom && nombres._zoom !== map.getZoom()) map.fire('moveend'); }, 600), { passive: true });
  map.on('moveend', () => { pinta(); if (mano && !map._animatingZoom) { mano = false; alMover(centroDe()); } }); map.on('resize', () => pinta()); map.on('click', () => alFondo?.());
  let raya = null; const pintaRaya = () => { raya?.remove(); raya = num ? L.polyline(T.map(p => p.ll), { color: '#1f4fd8', weight: 5, dashArray: '1 10', lineCap: 'round', interactive: false, className: 'raya' }).addTo(map) : null; };
  await Promise.race([lista1, new Promise(r => setTimeout(r, 7000))]); if (fallan() && !caja.querySelector('.leaflet-tile-loaded')) { map.remove(); throw new Error('sin calles'); }
  return {
    pon(lista, vis, ruta, enCasa, esNota) { const k = lista.slice(0, 12).map(p => p.id).join(); if (k !== kT) { kT = k; barre(); } T = lista; conNota = esNota || null; num = !!ruta; casa = !!enCasa; pintaRaya(); vistos.set = vis; const v = pintados; pintados = new Map(); pinta(v); },
    marca(id) { id = id || ''; if (id === sel) return; sel = id; pinta(); },
    radar(ll) { yo = ll; radM.setLatLng(ll); yoM.setLatLng(ll); mide(true); pinta(); },
    // En la portada caben los diez minutos de alto; los veinte asoman por los lados
    portada() { luce(); const w = caja.clientWidth, h = caja.clientHeight; if (!w) return; map.stop(); const mpp = VEINTE / Math.max(h * 0.8, Math.min(w, 900) * 0.34), z = Math.log2(40075016.7 * Math.cos(yo[0] * Math.PI / 180) / 256 / mpp); map.setView(yo, z, { animate: false }); map.panBy([0, 0], { animate: false }); },
    mueve(si) { for (const x of ['dragging', 'touchZoom', 'doubleClickZoom', 'scrollWheelZoom', 'boxZoom', 'keyboard']) map[x]?.[si ? 'enable' : 'disable'](); caja.inert = !si; },
    // el sitio que hay debajo de un toque
    en(x, y) { let b = null, d0 = 30; for (const m of pintados.values()) { const r = m.el.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y); if (d < d0) { d0 = d; b = [...pintados].find(([, v]) => v === m)[0].split(' ')[0]; } } return b; },
    margen(m) { margen = { ...margen, ...m }; },
    ve(ll, z) { map.stop(); z = z ? z + 1 : Math.max(map.getZoom(), 16.4); if (quieto()) map.setView(ll, z, { animate: false }); else map.flyTo(ll, z, { duration: 0.7 }); },
    encaja(lista, conYo) { luce(); if (lista.length) vuela(L.latLngBounds([...lista.map(p => p.ll), ...(conYo ? [yo] : [])]), margen, 17.6, 0.7); },
    rumbo(g) { const i = punto.firstChild; i.hidden = g === null; if (g !== null) i.style.transform = `rotate(${g}deg)`; },
    giraRapido() { if (quieto()) return 0; barre(); giro.playbackRate = 7; setTimeout(() => { giro.playbackRate = 1; }, 1100); return 950; },
    mide(vuelta) { map.invalidateSize({ animate: false, pan: false }); mide(true); if (vuelta) calles.repasa(); despierta(caja); },
    centro: centroDe, get roto() { return fallan(); }, get radio() { return r0; }, get puestos() { return [...pintados.values()].length; },
    // lo que usa el resto de la app, con las mismas medidas de siempre
    map: { project: ([x, y]) => px([y, x]), panBy(d, o = {}, e) { if (e?.originalEvent) mano = true; map.panBy(d, an((o.duration ?? 250) / 1000)); }, easeTo({ zoom, duration = 200 }) { map.setZoom(zoom + 1, an(duration / 1000)); }, getZoom: () => map.getZoom() - 1, leaflet: map },
  };
}
