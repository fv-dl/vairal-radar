// Dónde se abre la app: en su página pública o en la versión privada de claude.ai (la que hace herramientas/privada.cjs).
// Allí la página va en un marco: sin GPS, sin vídeos de otras webs y sin descargas directas, pero con Claude, su voz y su dictado.
export const PUBLICA = 'https://fv-dl.github.io/vairal-radar/', DENTRO = document.documentElement.dataset.en === 'claude';
const N = {}, usa = async k => { try { return await window.claude?.use?.(k) || null; } catch { return null; } }; if (DENTRO) for (const k of ['tts', 'dictation', 'downloads']) usa(k).then(x => { N[k] = x; });
export const voz = () => N.tts, dictado = () => N.dictation;
// Guarda un archivo donde se pueda. Devuelve si se ha ofrecido
export async function descarga(nombre, blob) { if (DENTRO) { if (!N.downloads) return false; try { await N.downloads.save({ filename: nombre, data: blob }); return true; } catch (e) { return e?.code === 'declined'; } }
  const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = nombre; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); return true; }
// En claude.ai una versión nueva recarga la página: se vuelve a la misma pantalla con lo que estaba escrito
export const recuerda = f => { try { window.claude?.hot?.snapshot?.(f); return window.claude?.hot?.data || null; } catch { return null; } };
