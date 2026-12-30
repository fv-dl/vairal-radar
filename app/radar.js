// Pantalla de radar: anillos de distancia, barrido con estela y contactos con su posición real.
// La forma dice qué es (círculo comida, cuadrado tiendas, triángulo para ver), el dorado es viral y el número es el de la lista de abajo.
export const ALCANCES = [500, 1000, 3000, 10000];
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), TAU = Math.PI * 2;
export const rumbo = (a, b) => { const k = Math.cos(a[0] * Math.PI / 180), x = (b[1] - a[1]) * k, y = b[0] - a[0]; return (Math.atan2(x, y) + TAU) % TAU; };
export function creaRadar(lienzo, { alFijar, cardinales, distancia }) {
  const g = lienzo.getContext('2d'), C = { fondo: css('--r-fondo'), anillo: css('--r-anillo'), luz: css('--r-luz'), medio: css('--r-medio'), oro: css('--r-oro'), hueso: css('--blanco'), esfera: css('--blanco'), tinta: css('--tinta'), marca: css('--carmesi') };
  let W = 0, dpr = 1, P = [], alc = 1000, sel = '', giro = 0, meta = 0, t0 = performance.now(), vivo = false, raf = 0, ult = 0, entra = 0; const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, K = 0.8;
  const xy = (p, R) => { const a = p.ang - giro, r = Math.min(1, p.m / alc) * R; return [W / 2 + Math.sin(a) * r, W / 2 - Math.cos(a) * r]; };
  const linea = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }, aro = r => { g.beginPath(); g.arc(W / 2, W / 2, r, 0, TAU); g.stroke(); };
  const forma = (k, x, y, r) => { g.beginPath(); if (k === 'food') g.arc(x, y, r, 0, TAU); else if (k === 'shop') g.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8); else { g.moveTo(x, y - r * 1.15); g.lineTo(x + r * 1.1, y + r * .85); g.lineTo(x - r * 1.1, y + r * .85); g.closePath(); } };
  function dibuja(t) {
    if (!W) return; const q = quieto(), b = q ? null : ((t - t0) / 5200 * TAU) % TAU, dif = ((meta - giro + Math.PI * 3) % TAU) - Math.PI, c = W / 2, R = c * K; giro = q || Math.abs(dif) < 0.004 ? meta : giro + dif * 0.18;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); 
    // esfera blanca de reloj, con sus marcas negras
    g.clearRect(0, 0, W, W); g.fillStyle = C.tinta; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill(); g.fillStyle = C.esfera; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill(); g.strokeStyle = C.tinta;
    for (let i = 0; i < 60; i++) { if (!(i % 15)) continue; const a = i * TAU / 60 - giro, m = i % 5 === 0; g.lineWidth = m ? W / 90 : 1; linea(c + Math.sin(a) * c * (m ? .855 : .9), c - Math.cos(a) * c * (m ? .855 : .9), c + Math.sin(a) * c * .95, c - Math.cos(a) * c * .95); }
    g.fillStyle = C.tinta; g.beginPath(); g.arc(c, c, R + 4, 0, TAU); g.fill(); g.fillStyle = C.fondo; g.beginPath(); g.arc(c, c, R + 2, 0, TAU); g.fill(); g.lineWidth = 1;
    // barrido con estela
    if (b !== null) { const e = g.createConicGradient(b - Math.PI / 2, c, c); e.addColorStop(0, 'transparent'); e.addColorStop(0.72, 'transparent'); e.addColorStop(1, C.luz); g.globalAlpha = 0.3; g.fillStyle = e; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill(); g.globalAlpha = 1; }
    // anillos, retícula y grados
    g.strokeStyle = C.anillo; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 - giro; g.globalAlpha = i % 3 ? 0.45 : 0.9; linea(c + Math.sin(a) * R * .06, c - Math.cos(a) * R * .06, c + Math.sin(a) * R, c - Math.cos(a) * R); } g.globalAlpha = 1; for (const k of [0.25, 0.5, 0.75]) aro(R * k); g.strokeStyle = C.medio; aro(R);
    if (b !== null) { g.strokeStyle = C.luz; g.lineWidth = 1.5; linea(c, c, c + Math.sin(b) * R, c - Math.cos(b) * R); }
    // cuántos metros es cada anillo
    const fz = Math.max(14, W / 24); g.font = `700 ${fz}px "Grenze"`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.medio; for (const k of [0.5, 1]) { const x = c + Math.sin(2.75) * R * k, y = c - Math.cos(2.75) * R * k, s = distancia(alc * k), w = g.measureText(s).width; if (k < 1) { g.fillStyle = C.fondo; g.fillRect(x - w / 2 - 3, y - fz * .7, w + 6, fz * 1.4); g.fillStyle = C.luz; g.fillText(s, x - w / 2, y); } }
    // contactos: la luz sube al pasar el barrido y baja despacio, sin parpadear. Los seis primeros llevan disco y número
    const f = P.find(p => p.id === sel), r0 = Math.max(2.6, W / 135), D = W / 30; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.n || p === f) continue; const [x, y] = xy(p, R), d = b === null ? 2 : ((b - (p.ang - giro)) % TAU + TAU) % TAU, col = p.vm >= 60 ? C.oro : C.luz; g.globalAlpha = p.ab ? 0.42 + 0.4 * Math.max(0, 1 - d / 4) : 0.26; forma(p.k, x, y, r0); if (p.ab) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.lineWidth = 1; g.stroke(); } } g.globalAlpha = 1;
    // cada número va en su sitio; si dos se tapan, el segundo se aparta y una línea lo une con su punto
    const S = [[c, c, 9]], sitio = p => { const [x, y] = xy(p, R), libre = (u, v) => Math.hypot(u - c, v - c) < R - D * .4 && !S.some(o => Math.hypot(o[0] - u, o[1] - v) < o[2] + D + 1); if (libre(x, y)) return [x, y, x, y]; for (const k of [1.7, 2.5, 3.4]) for (let i = 0; i < 8; i++) { const a = p.ang - giro + i * TAU / 8, u = x + Math.sin(a) * D * k, v = y - Math.cos(a) * D * k; if (libre(u, v)) return [u, v, x, y]; } return null; };
    const disco = (p, z, fo, ti) => { const [u, v, x, y] = z; if (u !== x || v !== y) { g.strokeStyle = fo; g.lineWidth = 1.5; linea(u, v, x, y); forma(p.k, x, y, r0); g.fillStyle = fo; g.fill(); } g.beginPath(); g.arc(u, v, D, 0, TAU); g.fillStyle = fo; g.fill(); g.strokeStyle = C.fondo; g.lineWidth = 2; g.stroke(); g.fillStyle = ti; g.textAlign = 'center'; g.font = `700 ${D * 1.5}px "Grenze"`; g.fillText(p.n, u, v + D * .06); };
    const L1 = [...(f ? [f] : []), ...P.filter(p => p.n && p !== f)].map(p => { const z = p.n ? sitio(p) : null; if (z) S.push([z[0], z[1], D]); return [p, z]; });
    for (const [p, z] of L1.reverse()) if (z && p !== f) disco(p, z, C.hueso, C.tinta);
    // puntos cardinales
    g.font = `700 ${Math.round(W / 14)}px "Grenze"`; g.textAlign = 'center'; cardinales.forEach((x, i) => { const a = i * TAU / 4 - giro, r = c * .903; g.fillStyle = i ? C.tinta : C.marca; g.fillText(x, c + Math.sin(a) * r, c - Math.cos(a) * r + 1); });
    // vosotros, en el centro
    g.strokeStyle = C.hueso; g.lineWidth = 1.5; linea(c - 7, c, c + 7, c); linea(c, c - 7, c, c + 7); 
    // objetivo fijado
    if (f) { const [x, y] = xy(f, R), z = L1.find(o => o[0] === f)[1], [u, v] = z || [x, y], L = W / 19 + (q ? 0 : 12 * Math.max(0, 1 - (t - entra) / 260)); g.strokeStyle = C.oro; g.lineWidth = 1.5; g.setLineDash([4, 5]); linea(c, c, u, v); g.setLineDash([]); if (z) disco(f, z, C.oro, C.tinta); else { forma(f.k, x, y, r0 * 1.8); g.fillStyle = C.oro; g.fill(); } g.strokeStyle = C.oro; g.lineWidth = 2.5; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(u + a * L, v + d * L * .45); g.lineTo(u + a * L, v + d * L); g.lineTo(u + a * L * .45, v + d * L); g.stroke(); } }
  }
  function bucle(t) { raf = 0; if (!vivo) return; if (t - ult > 32) { ult = t; dibuja(t); } raf = requestAnimationFrame(bucle); }
  let seVe = false; const anda = () => { const va = seVe && !document.hidden && !quieto(); if (va === vivo) return va || dibuja(performance.now()); vivo = va; if (vivo) { if (!raf) raf = requestAnimationFrame(bucle); } else dibuja(performance.now()); };
  new IntersectionObserver(E => { seVe = E.at(-1).isIntersecting; anda(); }).observe(lienzo); document.addEventListener('visibilitychange', anda); matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', anda);
  new ResizeObserver(() => { const w = lienzo.clientWidth; if (!w) return; W = w; dpr = Math.min(3, devicePixelRatio || 1); lienzo.width = lienzo.height = Math.round(w * dpr); dibuja(performance.now()); }).observe(lienzo); document.fonts?.load('700 20px "Grenze"').then(() => dibuja(performance.now()));
  lienzo.addEventListener('click', e => { const r = lienzo.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * W / r.height; let m = 40, z = null; for (const p of P) { const o = xy(p, W / 2 * K), d = Math.hypot(o[0] - x, o[1] - y) - (p.n ? 10 : 0); if (d < m) { m = d; z = p; } } if (z) alFijar(z.id); });
  return { pon(L, ll, a) { alc = a; P = L.map((p, i) => ({ id: p.id, k: p.k, m: p.m, n: i < 6 ? i + 1 : 0, ang: rumbo(ll, p.ll), vm: p.vm?.[0] ?? -1, ab: p.ab })); dibuja(performance.now()); }, fija(id) { if (sel === id) return; sel = id; entra = performance.now(); if (!vivo) dibuja(entra); }, gira(r) { meta = r; if (!vivo) dibuja(performance.now()); }, get giro() { return meta; } };
}
