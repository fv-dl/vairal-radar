// Los votos del ranking. El vuestro se guarda en este móvil; si hay servidor (carpeta servidor/), se suma al de los demás.
// Sin servidor no se enseña ninguna cuenta: solo lo que habéis votado vosotros. Aquí no se inventa ningún número.
// Al poner la dirección hay que añadirla también a connect-src en index.html
export const SERVIDOR = '';
const K = 'vr-votos', ID = /^[a-z0-9][a-z0-9_-]{0,79}$/i, HEX = /^[0-9a-f]{32}$/;
const mapa = x => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => ID.test(k) && (v === 1 || v === -1)));

export function creaVotos({ lee, pon, cambia, aviso, url = SERVIDOR }) {
  const g = lee(K, null) || {}, M = { q: HEX.test(g.q) ? g.q : '', v: mapa(g.v), s: mapa(g.s) }; // v: lo votado; s: lo que ya sabe el servidor
  let todos = null, yendo = false, pausa = 0;
  const guarda = () => pon(K, M), mio = id => M.v[id] || 0;
  // Los votos de todos, con el vuestro ya contado aunque todavía no haya llegado
  const cuenta = id => { if (!todos) return null; const [si, no] = todos[id] || [0, 0], a = M.s[id] || 0, b = mio(id); return [Math.max(0, si + (b === 1) - (a === 1)), Math.max(0, no + (b === -1) - (a === -1))]; };
  const saldo = id => { const c = cuenta(id); return c ? c[0] - c[1] : mio(id); };
  const manda = (ruta, datos) => fetch(url + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos), referrerPolicy: 'origin', credentials: 'omit', signal: AbortSignal.timeout(8000) });
  async function envia() {
    if (!url || yendo || Date.now() < pausa) return; yendo = true;
    try {
      for (const id of new Set([...Object.keys(M.v), ...Object.keys(M.s)])) {
        const voto = mio(id); if (voto === (M.s[id] || 0)) continue;
        const r = await manda('/v1/voto', { id, voto, quien: M.q });
        if (r.status === 429) { pausa = Date.now() + Math.min(864e5, (+r.headers.get('Retry-After') || 600) * 1000); aviso?.('limite'); break; }
        if (!r.ok) { if (r.status === 404) continue; break; } // un sitio recién publicado puede tardar una hora en admitir votos
        const x = await r.json(); if (voto) M.s[id] = voto; else delete M.s[id]; if (todos && Number.isFinite(x.si) && Number.isFinite(x.no)) todos[id] = [x.si, x.no]; guarda();
      }
    } catch {} finally { yendo = false; }
    cambia?.();
  }
  return {
    hay: () => !!todos, conServidor: !!url, mio, cuenta, saldo, votados: () => Object.keys(M.v).length,
    // Repetir el mismo voto lo quita
    vota(id, x) { if (!ID.test(id)) return 0; const n = mio(id) === x ? 0 : x; if (n) M.v[id] = n; else delete M.v[id];
      if (!url) { if (n) M.s[id] = n; else delete M.s[id]; } else if (!M.q) M.q = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); // el número al azar nace con el primer voto
      guarda(); envia(); return n; },
    async trae() { if (!url) return false; try { const r = await fetch(url + '/v1/votos', { credentials: 'omit', referrerPolicy: 'origin', cache: 'no-cache', signal: AbortSignal.timeout?.(6000) }), j = r.ok ? await r.json() : null; if (!j?.s || typeof j.s !== 'object') return false; todos = Object.fromEntries(Object.entries(j.s).filter(([k, v]) => ID.test(k) && Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0))); cambia?.(); envia(); return true; } catch { return false; } },
    // Borra lo votado, también en el servidor
    async borra() { const q = M.q; M.v = {}; M.s = {}; M.q = ''; try { localStorage.removeItem(K); } catch {} if (!url || !q) return true; try { return (await manda('/v1/borra', { quien: q })).ok; } catch { return false; } }
  };
}
