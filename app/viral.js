// El viralómetro a la vista. El símbolo es un vídeo que suena y cinco ondas de radar: cuantas más encendidas, más viral.
// La nota y sus cinco partes se calculan en herramientas/viral.py; aquí solo se enseñan. Las cifras van aparte, en datos/cifras-CIUDAD.json.
// Si ese archivo no está (Londres, la app de iPhone), no hay notas: el ranking y las ondas salen de cuántas cuentas distintas enseñan cada sitio (p.vc).
export const CIF = { hay: false, dia: '' };
export const conCifras = (S, X) => { const V = X?.vistas || {}; CIF.hay = false; for (const p of S) { const c = X?.sitios?.[p.id]; if (Array.isArray(c?.vm) && c.vm.length === 6) { p.vm = c.vm.map((x, i) => i < 5 ? +x || 0 : String(x)); for (const k of ['vp', 'vn', 'vi', 'va']) if (c[k] !== undefined) p[k] = c[k]; delete p.vc; CIF.hay = true; } if (p.tkv && p.tk) p.tkv[0] = +V[vid(p.tk)] || 0; for (const x of p.tks || []) x[1] = +V[vid(x[0])] || 0; } CIF.dia = CIF.hay && /^\d{4}-\d\d-\d\d$/.test(X.leidas) ? X.leidas : ''; };
const vid = u => u.match(/\/video\/(\d+)/)?.[1] || '';
const NIV = [0, 20, 38, 55]; // la quinta onda es solo para los virales de verdad (p.vi)
export const nivel = p => !p.vm ? -1 : p.vi ? 4 : Math.min(3, NIV.filter(x => p.vm[0] >= x).length - 1);
const A = 44 * Math.PI / 180, arcoO = r => { const x = (7 + r * Math.cos(A)).toFixed(1), d = r * Math.sin(A); return `M${x} ${(24 - d).toFixed(1)}A${r} ${r} 0 0 1 ${x} ${(24 + d).toFixed(1)}`; };
const ARCOS = [12.5, 18.5, 24.5, 30.5, 36.5].map(arcoO);
// Sitios que enseñan varias cuentas pero de los que no se han leído las cifras: p.vc = [cuentas, mes del último]. No llevan nota, solo ondas huecas
export const nivelE = p => p.vm || !p.vc ? -1 : p.ve ? Math.min(3, 1 + (p.vc[0] > 2) + (p.vc[0] > 4)) : p.vc[0] > 1 ? 1 : 0;
// Cuánto suena un sitio, para ordenar y recomendar. Sin cifras nunca llega a lo que pesa un viral de verdad
export const suena = p => p.vm ? p.vm[0] : p.vc ? [18, 32, 44, 54][nivelE(p)] : undefined;
// n: cuántas ondas encendidas (de 0 a 5)
export const onda = (n, c = '') => `<svg class="onda ${c}" viewBox="0 0 48 48" aria-hidden="true"><path class="oP" d="M3 16.500v15L14.500 24z"/>${ARCOS.map((d, i) => `<path class="oA${i < n ? ' si' : ''}" style="--i:${i}" d="${d}"/>`).join('')}</svg>`;
export const ondaDe = (p, c) => onda(nivel(p) + 1, c);
// Todos los vídeos de un sitio, del más visto al menos: [dirección, vistas, mes]
export const videosDe = p => { const L = [...(p.tk ? [[p.tk.split('?')[0], p.tk0 || 0, p.tkm || '']] : []), ...(p.tks || [])], ya = new Set(); return L.filter(x => { const i = vid(x[0]); if (!i || ya.has(i)) return false; ya.add(i); return true; }); };

export function creaViral({ T, t, li, esc, cifra, mesDe, dia = () => '' }) {
  const nom = p => T.vmT[li][nivel(p)], pct = p => { const [, v, , g, s] = p.vm; return v ? (g + s) / v * 100 : 0; };
  const cuantosDe = p => { const x = pct(p), n = x >= 0.95 ? Math.round(x) : 0; return n ? t('vmG', { n }) : x >= 0.1 ? t('vmGm', { n: Math.round(x * 10) }) : ''; };
  const grado = x => x >= 80 ? 4 : x >= 58 ? 3 : x >= 36 ? 2 : x >= 15 ? 1 : 0;
  // En la fila: la nota y las ondas. Al tocarla se abre el vídeo
  const breve = n => n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', li === 2 ? '.' : ',')}${li === 2 ? 'M' : ' M'}` : n >= 1e3 ? `${Math.round(n / 1e3)}${[' mil', ' tis.', 'K'][li]}` : String(n);
  const boton = (p, si, attr = '', vistas) => { const k = nivel(p); if (k < 0 && p.vc) { const e = nivelE(p), den = `${onda(e + 1, 'hueca')}<small>${t(p.vc[0] === 1 ? 'vc1' : 'vcN', { n: p.vc[0] })}</small>`; return si ? `<button type="button" class="nota-v est v${e}" ${attr} aria-label="${esc(`${t('verVN', { n: p.n })}. ${CIF.hay ? t('vcA') : t(p.vc[0] === 1 ? 'vc1' : 'vcN', { n: p.vc[0] })}`)}">${den}</button>` : `<span class="nota-v est v${e}">${den}</span>`; } if (k < 0) return ''; const dentro = `${ondaDe(p)}<b>${p.vm[0]}</b>${vistas ? `<small aria-hidden="true">${breve(p.vm[1])}</small>` : ''}`; return si ? `<button type="button" class="nota-v v${k}" ${attr} aria-label="${esc(`${t('verVN', { n: p.n })}. ${t('vmDe', { n: p.vm[0] })}. ${t('vistasN', { n: cifra(p.vm[1]) })}`)}">${dentro}</button>` : `<span class="nota-v v${k}"><span class="oculto">${t('vmDe', { n: p.vm[0] })}</span>${dentro}</span>`; };
  const frase = p => { const [, v] = p.vm, [n, c] = p.vn || [1, 1]; return [t(n < 2 ? 'vmV1' : c < 2 ? 'vmVu' : 'vmVn', { v: cifra(v), n, c }), cuantosDe(p)].filter(Boolean).join(' ').replace(/\.\./g, '.').replace(/^./, x => x.toUpperCase()); };
  const panel = (p, dentro = '') => { if (!p.vm && p.vc) { const e = nivelE(p), V = videosDe(p), m = p.vc[1] ? mesDe(p.vc[1]) : ''; return `<section class="viral v${e}" id="viralS"><h3>${t('vmH')}</h3><div class="viC">${onda(e + 1, 'onda--g hueca')}<div><p class="viT">${t(CIF.hay ? 'vcT' : 'vcTs')}</p><p>${t(p.vc[0] === 1 ? 'vcP1' : 'vcPN', { n: p.vc[0], m })}</p></div></div>${lista(p, V)}<div id="tkv">${dentro}</div><p class="nota">${t(CIF.hay ? 'vcQ' : 'vcQs')}</p></section>`; }
    if (!p.vm) return `<p class="sinV" id="viralS">${t('vmNo')}</p>`;
    const k = nivel(p), n = p.vm[0], d = p.va === undefined ? 0 : n - p.va, V = videosDe(p);
    return `<section class="viral v${k}" id="viralS"><h3>${t('vmH')}</h3><div class="viC">${ondaDe(p, 'onda--g')}<div><p class="viN" role="img" aria-label="${t('vmDe', { n })}">${n}</p><p class="viT">${nom(p)}</p>${d > 1 || d < -1 ? `<p class="nota">${t(d > 0 ? 'vmS' : 'vmBj', { n: Math.abs(d) })}</p>` : ''}</div></div><p>${frase(p)}</p>
    ${lista(p, V)}<div id="tkv">${dentro}</div>
    <details class="viD"><summary>${t('vmQ')}</summary>${p.vp ? `<dl class="viB">${p.vp.map((x, i) => `<div><dt>${T.vmP[li][i]}</dt><dd><i style="--x:${(x / 100).toFixed(2)}" role="img" aria-label="${T.vmGr[li][grado(x)]}"></i></dd></div>`).join('')}</dl>` : ''}<p class="nota">${t('vmE')}${dia() ? ` ${t('vmFe', { f: dia() })}` : ''}</p></details></section>`; };
  const quien = u => (/\/(@[\w.]+)\//.exec(u) || [])[1] || 'TikTok'; // la cuenta que lo ha hecho, siempre a la vista
  const lista = (p, V) => V.length ? `<ul class="viV">${V.map(([u, v, m], i) => `<li><button type="button" data-tkv="${p.id}" data-vid="${vid(u)}"${V.length > 1 ? ` aria-label="${t('vmVi', { n: i + 1 })}, ${quien(u)}${m ? ', ' + mesDe(m) : ''}"` : ''}><svg class="i" aria-hidden="true"><use href="#i-video"/></svg><span><b>${V.length > 1 ? quien(u) : t('verV')}</b>${v || m || V.length < 2 ? `<small>${[V.length < 2 && quien(u), v && t('vistasN', { n: cifra(v) }), m && mesDe(m)].filter(Boolean).join(', ')}</small>` : ''}</span></button></li>`).join('')}</ul>` : '';
  return { boton, panel, nom, frase, grado };
}
