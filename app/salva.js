// Si un archivo del programa no llega, se dice y se puede probar otra vez
const AV = () => { let l = new URLSearchParams(location.search).get('lang') || ''; try { l ||= localStorage.getItem('lon-lang') || ''; } catch {} l ||= navigator.language || ''; const n = /^(es|ca|gl|eu)/.test(l) ? 0 : /^(hr|bs|sr)/.test(l) ? 1 : 2, c = document.getElementById('carga'), b = document.createElement('button'); if (!c || document.getElementById('otra') || !(document.getElementById('cuerpo')?.hidden ?? true)) return; c.hidden = false; c.textContent = ['La app no ha llegado entera. Mirad la conexión y probad otra vez. ', 'Aplikacija se nije učitala do kraja. Provjerite vezu i pokušajte ponovno. ', "The app didn't load completely. Check your connection and try again. "][n]; b.type = 'button'; b.className = 'btn btn--w'; b.id = 'otra'; b.textContent = ['Probar otra vez', 'Pokušaj ponovno', 'Try again'][n]; b.onclick = () => location.reload(); c.append(b); addEventListener('online', () => location.reload(), { once: true }); };
addEventListener('error', e => { if (e.target?.tagName === 'SCRIPT') AV(); }, true);
// Si un archivo nuevo se junta con otro viejo de la copia, la app no arranca. Entonces se tira la copia y se vuelve a cargar, una sola vez
addEventListener('error', async () => {
  const c = document.getElementById('cuerpo'); if (c && !c.hidden || !navigator.onLine) return;
  try {
    if (sessionStorage.getItem('vr-salva')) return; sessionStorage.setItem('vr-salva', 1);
    for (const k of await caches.keys()) if (/^(radar|modelo)-\d+$/.test(k)) await caches.delete(k);
    for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) if (r.scope.startsWith(location.origin + location.pathname)) await r.unregister();
    location.reload();
  } catch {}
});
