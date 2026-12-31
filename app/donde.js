// Guarda en el móvil un archivo hecho por la página (la cita para el calendario)
export async function descarga(nombre, blob) {
  // abierta desde la pantalla de inicio del iPhone no hay descargas: se comparte
  if (navigator.standalone) try { const f = new File([blob], nombre, { type: blob.type }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return true; } } catch (e) { if (e.name === 'AbortError') return true; }
  const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = nombre; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); return true; }
