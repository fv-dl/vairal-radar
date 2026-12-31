// Guarda en el móvil un archivo hecho por la página (la cita para el calendario)
export async function descarga(nombre, blob) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = nombre; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); return true; }
