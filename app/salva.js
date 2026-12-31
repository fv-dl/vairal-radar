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
