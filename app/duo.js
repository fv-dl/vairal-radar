// Pip contra Nuska: cada uno propone un sitio de la lista que se está viendo. Pip tira a lo barato y divertido; Nuska, a lo elegante.
const DE = { p: new Set(['callejera', 'pasteleria', 'helado', 'mercado', 'friki', 'gadgets', 'fotos', 'secreto', 'parque', 'vintage', 'streetwear', 'hamburguesa', 'asiatico', 'libros', 'cafe', 'pizza', 'montana', 'mirador']), n: new Set(['joyas', 'relojes', 'bolsas', 'perfume', 'belleza', 'restaurante', 'copas', 'museo', 'ropa', 'zapatos', 'experiencia', 'brunch', 'matcha', 'espanola', 'regalos', 'evento']) };
export const deQuien = p => (p.pr >= 3 || (p.dif?.[0] ?? 0) >= 3 || (DE.n.has(p.t) && !(p.pr === 1))) ? 'n' : 'p';
export function elige(L, q, { abierto, gusto, visto, vuelta = 0, menos }) {
  const nota = p => (p.esp?.[0] ?? 1) * 16 + (p.vm?.[0] ?? 26) * 0.22 + (abierto(p) ? 26 : 0) + (gusto?.(p) || 0) - (visto(p.id) ? 40 : 0) - Math.min(40, p.m / 90) + (DE[q].has(p.t) ? 14 : 0) + (q === 'n' ? (p.pr >= 3 ? 18 : p.pr === 1 ? -18 : 0) + ((p.dif?.[0] ?? 0) >= 3 ? 8 : 0) : (p.pr >= 3 ? -24 : p.pr === 1 ? 12 : 0));
  const Y = L.filter(p => p.id !== menos).map(p => [nota(p), p]).sort((a, b) => b[0] - a[0]); return Y.length ? Y[vuelta % Math.min(Y.length, 12)][1] : null;
}
// Los personajes parpadean y mueven la boca al hablar. Sin animaciones se quedan quietos.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function vida() {
  setInterval(() => { if (document.hidden || quieto()) return; for (const e of document.querySelectorAll('.mun.pip')) if (e.offsetParent && Math.random() < 0.6) { e.classList.add('gu'); setTimeout(() => e.classList.remove('gu'), 140); } }, 2900);
}
export function habla(e, ms = 1300) { if (!e || quieto()) return; let n = 0; const T = Math.round(ms / 130), k = setInterval(() => { e.classList.toggle('ha'); if (++n >= T || !e.isConnected) { clearInterval(k); e.classList.remove('ha'); } }, 130); }
