// Comprueba datos/madrid.json antes de publicar: node herramientas/comprobar.mjs
import fs from 'node:fs';
const raiz = new URL('..', import.meta.url), D = JSON.parse(fs.readFileSync(new URL('datos/madrid.json', raiz)));
const { TIPOS, ETIQ } = await import(new URL('app/textos.js', raiz));
const TR = x => /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-4]):[0-5]\d$/.test(x);
const mal = [], ojo = [], ids = new Set(), S = D.sitios, FE = /^\d{4}-\d\d-\d\d$/;
const pl = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const m = (a, b) => Math.hypot((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 111195;
if (!FE.test(D.actualizado) || !FE.test(D.primera)) mal.push('fechas de la cabecera');
for (const p of S) {
  const e = x => mal.push(`${p.id}: ${x}`), v = x => ojo.push(`${p.id}: ${x}`);
  if (!/^[a-z0-9-]+$/.test(p.id || '') || ids.has(p.id)) e('id repetido o raro'); ids.add(p.id);
  if (!p.n || !p.a || !p.b) e('falta nombre, dirección o barrio'); if (!TIPOS[p.t]) e('tipo ' + p.t); if (!['food', 'shop', 'spot'].includes(p.k)) e('clase ' + p.k);
  if (!Array.isArray(p.ll) || p.ll[0] < 39.7 || p.ll[0] > 41.3 || p.ll[1] < -4.8 || p.ll[1] > -2.5) e('coordenadas ' + p.ll);
  if (!Array.isArray(p.w) || !p.w[0]) e('sin texto'); for (const k of ['w', 'g', 'p', 'bk', 'sp', 'ex']) if (p[k]) { if (!p[k][1]) v('sin croata en ' + k); for (const s of p[k]) { if (/[!¡•·—–“”]/.test(s.replace(/Yu-Gi-Oh!/g, ''))) v(`estilo en ${k}: ${s.slice(0, 60)}`); if (/undefined|null|https?:/.test(s)) e('texto roto en ' + k); } }
  if (p.h) { if (p.h.length !== 7) e('horario sin 7 días'); for (const h of p.h) if (h && h !== 'cerrado' && !h.split(', ').every(TR)) e('horario ' + h); }
  if (p.hx) for (const [d, h] of Object.entries(p.hx)) { if (!FE.test(d)) e('día especial ' + d); if (d < D.actualizado) v('día especial ya pasado: ' + d); if (h && h !== 'cerrado' && !h.split(', ').every(TR)) e('horario especial ' + h); }
  if ((p.h || []).some(h => h && h !== 'cerrado' && h.split(', ').some(x => { const [a, b] = x.split('-'); return a === b; }))) e('horario que empieza y acaba a la misma hora');
  if (/\b280\d\d\b/.test(p.a) && m([40.4169, -3.7035], p.ll) > 17000) e('código postal de Madrid y posición lejos'); if (!p.z && m([40.4169, -3.7035], p.ll) > 17000) v('lejos de Madrid sin la marca z');
  if (p.ex && !p.xu) v('«ahora hay» sin último día (xu)'); if (p.xu && (!FE.test(p.xu) || p.xu < D.actualizado)) v('lo que hay ahora ya terminó: ' + p.xu);
  if (p.un && (!FE.test(p.un) || p.un < D.actualizado)) e('caducado el ' + p.un); if (p.op && !/^\d{4}-\d\d$/.test(p.op)) e('apertura ' + p.op); if (!FE.test(p.ad || '') || p.ad > D.actualizado) e('fecha de alta ' + p.ad);
  for (const k of ['web', 'rs']) if (p[k] && !/^https?:\/\/[^\s"<>]+$/.test(p[k])) e('enlace ' + p[k]); if (p.tk && !/^https:\/\/www\.tiktok\.com\/@[\w.-]+\/(video|photo)\/\d{15,21}$/.test(p.tk)) e('tiktok ' + p.tk); if (p.ig && !/^[\w.]{1,30}$/.test(p.ig)) e('instagram ' + p.ig);
  const dos = (x, k, i) => { for (const j of [i, i + 1]) if (typeof x[j] !== 'string' || !x[j] || /undefined|null|https?:/.test(x[j])) e('texto de ' + k); else if (/[!¡•·—–“”’]/.test(x[j])) v(`estilo en ${k}: ${x[j].slice(0, 60)}`); };
  if (!Array.isArray(p.esp) || ![1, 2, 3].includes(p.esp[0])) e('sin nivel de especial (esp)'); else if (p.esp[0] > 1) dos(p.esp, 'esp', 1); if (p.gen && (!['m', 'f', 'mf'].includes(p.gen) || p.k !== 'shop')) e('gen ' + p.gen);
  if (p.dif) { if (![1, 2, 3, 4].includes(p.dif[0]) || !['t', 'f', 'e'].includes(p.dif[1]) || p.k !== 'food') e('dif ' + p.dif.slice(0, 2)); dos(p.dif, 'dif', 2); if (p.dif[4] && !/^https?:\/\/[^\s"<>]+$/.test(p.dif[4])) e('enlace de dif'); if (p.dif[1] === 'f' && !p.dif[4]) e('dif con fuente y sin enlace'); }
  if (p.pr && ![1, 2, 3, 4].includes(p.pr)) e('nivel de precio'); for (const x of p.et || []) if (!ETIQ[x]) e('etiqueta ' + x); if (p.tel && !/^[+\d ()-]{6,20}$/.test(p.tel)) e('teléfono ' + p.tel);
}
for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (pl(S[i].n) === pl(S[j].n) && m(S[i].ll, S[j].ll) < 400) mal.push(`repetidos: ${S[i].id} y ${S[j].id}`);
// Posible duplicado con otro nombre: mismo teléfono o misma cuenta y casi en el mismo sitio.
for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j], c = x => (x.tel || '').replace(/\D/g, '').slice(-9); if (m(a.ll, b.ll) < 50 && pl(a.n) !== pl(b.n) && (c(a) && c(a) === c(b) || a.ig && a.ig === b.ig)) ojo.push(`¿el mismo sitio? ${a.id} y ${b.id}`); }
// Lejos de los demás de su barrio: suele ser una calle con el mismo nombre en otra parte.
const BA = {}; S.forEach(p => (BA[p.b] ||= []).push(p)); const med = L => L.slice().sort((x, y) => x - y)[L.length >> 1];
for (const L of Object.values(BA)) if (L.length > 4) { const c = [med(L.map(p => p.ll[0])), med(L.map(p => p.ll[1]))], r = Math.max(1800, 4 * med(L.map(p => m(c, p.ll)))); L.forEach(p => { if (m(c, p.ll) > r) ojo.push(`${p.id}: a ${Math.round(m(c, p.ll))} m del centro de ${p.b}`); }); }
// Preguntas del juego: la primera respuesta es la buena.
const Q = JSON.parse(fs.readFileSync(new URL('datos/preguntas.json', raiz))), qi = new Set(); for (const q of Q) { const e = x => mal.push(`pregunta ${q.id}: ${x}`), T = [q.q, ...(q.o || []), q.f]; if (!q.id || qi.has(q.id)) e('id repetido'); qi.add(q.id); if (q.o?.length !== 3) e('no tiene tres respuestas'); if (T.some(t => !Array.isArray(t) || !t[0] || !t[1])) e('falta un idioma'); else { for (const l of [0, 1]) if (new Set(q.o.map(o => pl(o[l]))).size < 3) e('respuestas iguales'); if (T.flat().some(s => /[!¡•·—–“”]/.test(s))) e('estilo'); } if (!q.src?.length) e('sin fuente'); }
const n = f => S.filter(f).length;
console.log(`${S.length} sitios. Con horario ${n(p => p.h?.some(Boolean))}, TikTok ${n(p => p.tk)}, Instagram ${n(p => p.ig)}, web ${n(p => p.web)}, croata ${n(p => p.w?.[1])}, virales ${n(p => p.v)}, limitadas ${n(p => p.sp)}, únicos ${n(p => p.esp?.[0] === 3)}, especiales ${n(p => p.esp?.[0] === 2)}, ropa de chico ${n(p => p.gen?.includes('m'))} y de chica ${n(p => p.gen?.includes('f'))}, con dificultad de mesa ${n(p => p.dif)} (difícil o más ${n(p => p.dif?.[0] > 2)}), con fecha de fin ${n(p => p.un)}, con días especiales ${n(p => p.hx)}, situados solo por la calle ${n(p => p.lp)}. Preguntas ${Q.length}.`);
console.log(`Avisos: ${ojo.length}`); ojo.slice(0, process.argv.includes('--todo') ? 999 : 25).forEach(x => console.log('  ' + x)); console.log(`Errores: ${mal.length}`); mal.slice(0, 40).forEach(x => console.log('  ' + x)); process.exit(mal.length ? 1 : 0);
