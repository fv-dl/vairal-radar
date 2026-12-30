import { T, TIPOS, CATS, MURO, GRUPOS, IDEAS, EJEMPLOS, FRASES, ETIQ, TRAJES } from './textos.js';
import { TIPO3, DIB3, im3, mon3, tramo } from './arte.js';
import { creaRadar, ALCANCES, rumbo } from './radar.js';
import { plano, prepara, entiende, sinTrozo, puntos, porNombre, sugiere } from './busca.js';
import { montaPip } from './pip.js';
import { ahora, estado, masDias, entre, diaDe, ponFestivos, deDia } from './horas.js';
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let lang = ''; try { lang = localStorage.getItem('lon-lang') || ''; } catch {} if (lang !== 'es' && lang !== 'hr') lang = /^(hr|bs|sr)/i.test(navigator.language || '') ? 'hr' : 'es';
const li = lang === 'hr' ? 1 : 0; document.documentElement.lang = lang;
const t = (k, o) => { let s = T[k][li]; if (o) for (const x in o) s = s.replace(`{${x}}`, o[x]); return li ? s : s.replace(/\blas (?=0?1:\d\d)/g, 'la '); }, tx = v => Array.isArray(v) ? (v[li] || v[0] || '') : (v || '');
const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`, icT = p => im3(TIPO3[p.t]), nomT = p => TIPOS[p.t][li + 1];
const fecha = f => new Intl.DateTimeFormat(lang === 'hr' ? 'hr-HR' : 'es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(f + 'T12:00:00Z'));
const metros = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371000; };
const andar = m => Math.max(1, Math.round(m * 1.25 / 78)), dist = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',')} km`;
const eur = n => Array(n).fill('€').join('\u2060');
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let PIP = null, D = [], META = {}, HOY = ahora(), A = HOY, mapa = null, RP = { ll: [40.4169, -3.7035], n: 'Sol', gps: false }, aviso = 0;
const S0 = () => ({ k: '', t: '', c: '', q: '', b: '', A: false, V: false, N: false, L: false, G: false, R: false, e: [], pr: [], o: 0, w: 0, wf: '', n: 20, ru: [] }), S = S0();
const CATN = Object.fromEntries([...CATS, ...MURO].map(c => [c.id, c])), IDN = Object.fromEntries(IDEAS.map(c => [c.id, c])), catDe = p => CATS.find(c => c.t.includes(p.t)) || CATS[0], dib = n => im3(DIB3[n] || n);
const ancho = () => matchMedia('(min-width: 900px)').matches;
let sinVis = false, HECHO = null; const mem = lee('vr-mad', {}) || {}, lis = x => Array.isArray(x) ? x.filter(y => typeof y === 'string') : [], FAV = new Set(lis(mem.fav)), VIS = new Set(lis(mem.vis)), NOTA = mem.nota && typeof mem.nota === 'object' ? mem.nota : {}, guarda = () => pon('vr-mad', { ...lee('vr-mad', {}), fav: [...FAV], vis: [...VIS], nota: NOTA });

// ---------- enlaces ----------
const enc = encodeURIComponent, sitio = p => enc(`${p.n}, ${p.a}`), busq = p => enc(p.n + (/madrid/i.test(p.n) || p.z ? '' : ' Madrid'));
const ruta = (p, modo) => `https://www.google.com/maps/dir/?api=1&destination=${sitio(p)}${modo ? '&travelmode=' + modo : ''}`, modoDe = p => p.m < 2200 ? 'walking' : 'transit';
const uber = p => `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff%5Blatitude%5D=${p.ll[0]}&dropoff%5Blongitude%5D=${p.ll[1]}&dropoff%5Bnickname%5D=${enc(p.n)}&dropoff%5Bformatted_address%5D=${enc(p.a)}`;
const vidId = p => (p.tk || '').match(/\/video\/(\d+)/)?.[1];
const LINK = { tiktok: p => p.tk || `https://www.tiktok.com/search?q=${busq(p)}`, insta: p => p.ig ? `https://www.instagram.com/${enc(p.ig)}/` : `https://www.instagram.com/explore/search/keyword/?q=${busq(p)}`, youtube: p => `https://www.youtube.com/results?search_query=${busq(p)}`, resenas: p => `https://www.google.com/maps/search/?api=1&query=${sitio(p)}` };

// ---------- horario ----------
function lineaH(p) {
  const e = estado(p, A), d = A === HOY;
  if (e.e === 'siempre') return ['ok', t('siempre')]; if (e.e === 'nose') return ['nc', t(e.fest ? 'festS' : 'sinH')]; if (e.fest && e.e !== 'cerrado') return ['nc', t((e.visp ? 'visp' : 'fest') + (e.e === 'abierto' ? 'A' : 'P'), { h: e.hasta || e.abre })]; if (e.noche) return ['ok', t('noche')];
  if (e.e === 'abierto') return ['ok', t(d && e.q <= 45 ? 'prontoC' : e.visp && A.min + e.q > 900 ? 'vispB' : 'hasta', { h: e.hasta })]; if (e.e === 'pronto') return ['hab', t('abre', { h: e.abre })];
  if (e.en && e.festM) return ['nc', t('festM', { d: e.en === 1 && d ? T.manana[li] : T.diasA[li][e.d], h: e.abre })]; if (e.en) return ['no', t('abreD', { d: e.en === 1 && d ? T.manana[li] : T.diasA[li][e.d], h: e.abre })]; return ['no', t(e.hoy && d ? 'cerradoHoy' : 'cerrado')];
}
const abierto = p => ['abierto', 'siempre'].includes(estado(p, A).e);


// ---------- filtros y búsqueda ----------
const deK = (p, k) => k[0] === 'g' && k.length === 2 ? CATS.some(c => c.g === +k[1] && c.t.includes(p.t)) : CATN[k].t.includes(p.t);
const EN = (...x) => p => x.includes(p.t);
const DEC = {
  desayunar: p => EN('cafe', 'brunch', 'pasteleria')(p) || p.et?.includes('desayuno'), comer: p => CATN.comer.t.includes(p.t) || EN('callejera', 'mercado')(p) && p.k === 'food', merendar: EN('pasteleria', 'helado', 'cafe', 'matcha'), cenar: p => CATN.comer.t.includes(p.t), copas: EN('copas'),
  viral: p => p.v, nuevo: p => p.nv, limitada: p => p.sp, acaba: p => p.un && entre(HOY.f, p.un) <= 45, dos: p => p.et?.includes('cita'), lluvia: p => p.et?.includes('lluvia') || EN('museo', 'centro')(p), gratis: p => p.k === 'spot' && /^(entrada( y aparcamiento)? )?(gratis|gratuit)/.test(plano(p.p?.[0])),
};
const ORD = [(a, b) => a.m - b.m, (a, b) => (b.vm?.[0] ?? -1) - (a.vm?.[0] ?? -1) || (b.v || 0) - (a.v || 0) || a.m - b.m, (a, b) => (b.op || '').localeCompare(a.op || '') || a.m - b.m, (a, b) => ((a.pr || 2.5) - (b.pr || 2.5)) || a.m - b.m, (a, b) => a.n.localeCompare(b.n, lang)];
// Junta lo elegido con botones y lo entendido en el texto
function suma() { const I = entiende(S.q), f = I.f; return { I, pals: I.pals, k: S.k || f.k || '', t: S.t || f.t || '', c: S.c || f.c || '', b: S.b || f.b || '', A: S.A || !!f.A, V: S.V || !!f.V, N: S.N || !!f.N, L: S.L || !!f.L, G: S.G || !!f.G, R: S.R, e: [...new Set([...S.e, ...(f.e || [])])], pr: S.pr.length ? S.pr : f.pr || [], w: S.w || (f.d !== undefined ? 4 : f.w || 0), wf: S.w || f.d === undefined ? S.wf : `${masDias(HOY.f, (f.d - HOY.dia + 7) % 7)}T${f.w === 1 || f.c === 'cenar' ? '21:30' : f.k === 'copas' || f.c === 'copas' ? '22:30' : '12:00'}` }; }
function momento(w = S.w, wf = S.wf) { HOY = ahora(); const m = masDias(HOY.f, 1), x = (f, min) => ({ f, min, dia: diaDe(f) });
  A = w === 1 ? x(HOY.f, Math.max(HOY.min, 1290)) : w === 2 ? x(m, 660) : w === 3 ? x(m, 1080) : w === 5 ? x(m, 1290) : w === 4 && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(wf) ? x(wf.slice(0, 10), +wf.slice(11, 13) * 60 + +wf.slice(14, 16)) : HOY; }
function pasa(E) {
  let X = D.filter(p => (!E.k || deK(p, E.k)) && (!E.t || p.t === E.t) && (!E.c || DEC[E.c](p)) && (!E.b || p.b === E.b) && (!E.V || p.v) && (!E.N || p.nv) && (!E.L || p.sp) && (!E.G || FAV.has(p.id)) && (!E.R || p.rs) && E.e.every(e => p.et?.includes(e) || (e === 'barato' && p.pr === 1)) && (!E.pr.length || E.pr.includes(p.pr)) && (!E.A || abierto(p)) && !(sinVis && VIS.has(p.id) && !E.G));
  if (E.pals.length) { X.forEach(p => { p.s = puntos(p, E.pals); }); X = X.filter(p => p.s >= (E.flojo ? 1 : 20)); } return X;
}
// Busca y, si no sale nada, va quitando condiciones y lo cuenta
function resuelve() {
  const E = suma(); momento(E.w, E.wf); D.forEach(p => { p.m = metros(RP.ll, p.ll); p.s = 0; }); if (S.ru.length) return { L: S.ru.map(id => D.find(p => p.id === id)).filter(Boolean), E, av: '' }; let X = pasa(E), av = '';
  const nom = S.q && E.pals.length && !S.k && !S.c ? (Z => porNombre(S.q).filter(p => Z.has(p) && !X.includes(p)))(new Set(pasa({ ...E, pals: [], k: '', t: '', c: '' }))) : [];
  if (!X.length && !nom.length) for (const [c, t1] of [[{ A: false }, 'sinA'], [{ pals: [] }, 'sinT'], [{ A: false, pals: [] }, 'sinT'], [{ A: false, e: [], pr: [], V: false, N: false, L: false, R: false }, 'sinE'], [{ A: false, e: [], pr: [], b: '' }, 'sinB'], [{ A: false, e: [], pr: [], b: '', k: '', t: '', c: '' }, 'sinP'], [{ A: false, e: [], pr: [], b: '', k: '', t: '', c: '', flojo: true }, 'sinP']]) {
    if (t1 === 'sinT' && !(E.pals.length && (E.k || E.t || E.c)) || t1 === 'sinA' && !E.A || t1 === 'sinB' && !E.b || t1 === 'sinP' && !E.pals.length) continue; const Y = pasa({ ...E, ...c }); if (Y.length) { X = Y; av = t(t1 === 'sinT' ? 'sinP' : t1, { b: E.b }); break; } }
  if (E.pals.length && !S.o) X.sort((a, b) => Math.round((b.s - a.s) / 3) || a.m - b.m); else X.sort(ORD[S.o]); if (E.b && av && !S.o) { const c = D.filter(p => p.b === E.b), g = [c.reduce((a, p) => a + p.ll[0], 0) / c.length, c.reduce((a, p) => a + p.ll[1], 0) / c.length]; if (c.length) X.sort((a, b) => metros(g, a.ll) - metros(g, b.ll)); }
  return { L: [...nom, ...X], E, av };
}
// ---------- viralómetro ----------
const cifra = n => { const f = (x, d) => x.toFixed(d).replace(/\.0$/, '').replace('.', ','); return n >= 995000 ? t(n < 1050000 ? 'mill1' : 'mill', { n: f(n / 1e6, n < 9.95e6 ? 1 : 0) }) : n >= 1000 ? t('miles', { n: f(n / 1000, 0) }) : String(n); };
const mesDe = m => new Intl.DateTimeFormat(lang === 'hr' ? 'hr-HR' : 'es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(m + '-15T12:00:00Z'));
const vmB = p => p.vm ? `<span class="vm v${tramo(p.vm[0])}">${ic('viral')}<span class="oculto">${t('vmL')} </span>${p.vm[0]}</span>` : '';
const arco = (a, b) => { const P = x => { const q = Math.PI * (1 - x / 100); return `${(100 + 76 * Math.cos(q)).toFixed(1)} ${(100 - 76 * Math.sin(q)).toFixed(1)}`; }; return `M${P(a)}A76 76 0 0 1 ${P(b)}`; };
const medidor = p => { if (!p.vm) return `<section class="med no"><div class="esf">${im3('antena')}</div><div><h3>${t('vmH')}</h3><p><b>${t('vmNo')}</b></p><p>${t('vmNoP')}</p></div></section>`; const [n, v, l, g, , f] = p.vm, k = tramo(n), d = p.va === undefined ? 0 : n - p.va;
  return `<section class="med"><svg viewBox="0 0 200 118" role="img" aria-label="${t('vmDe', { n })}">${[[0, 19], [21, 39], [41, 59], [61, 74], [76, 100]].map(([a, b], i) => `<path class="a${i}" d="${arco(a, b)}"/>`).join('')}<path class="ag" style="--g:${(n * 1.8 - 90).toFixed(1)}deg" d="M93 100 100 34l7 66z"/><circle cx="100" cy="100" r="11"/></svg><div><h3>${t('vmH')}</h3><p class="vmn"><b>${n}</b> <span class="vmt v${k}">${T.vmT[li][k]}</span></p><p>${t('vmC', { v: cifra(v), l: cifra(l), g: cifra(g) }).replace(/\.\./g, '.')}</p><p>${t('vmF', { f: mesDe(f) }).replace('..', '.')}${d ? ' ' + t(d > 0 ? 'vmS' : 'vmBj', { n: Math.abs(d) }) : ''}</p></div><details><summary>${t('vmQ')}</summary><p>${t('vmE')}</p></details></section>`; };

const lejosT = p => p.m < 2400 ? `${andar(p.m)} ${t('min')}` : dist(p.m);
const fila = (p, num, fij) => { const [c, h] = lineaH(p), et = [nomT(p), p.b, p.pr ? eur(p.pr) : ''].filter(Boolean).join(', ');
  return `<li class="${VIS.has(p.id) ? 'vis' : ''}${fij ? ' fijado' : ''}" data-l="${p.id}"><button type="button" class="ab" data-s="${p.id}">${num ? `<span class="num">${num}</span>` : ''}${icT(p)}<span class="tx"><b>${esc(p.n)}</b><small>${p.nv ? `<i class="nue">${t('nuevo')}</i>` : ''}${esc(et)}</small><small class="${c}">${ic('h-' + c)}${h}</small>${p.un ? `<small>${ic('fecha')}${t('hastaF', { f: fecha(p.un) })}</small>` : ''}</span><span class="lado">${vmB(p)}<span>${lejosT(p)}</span></span></button></li>`; };
const nomRs = p => t(p.k === 'spot' ? 'entradasB' : 'reservar');
const zn = () => RP.gps ? RP.n[0].toLowerCase() + RP.n.slice(1) : RP.n;
const cuantos = n => n === 1 ? t('n1') : t('nSi', { n });
function titulo(E) { const q = E.pals.length ? `«${E.pals.join(' ')}»` : ''; const c = E.t ? TIPOS[E.t][li + 1] : E.c ? IDN[E.c].n[li] : E.k ? (E.k[0] === 'g' && E.k.length === 2 ? GRUPOS[E.k[1]][li] : CATN[E.k].n[li]) : E.G ? t('guarH') : ''; return [c, q, E.b].filter(Boolean).join(', ') || (E.V ? t('viral') : E.N ? t('novH') : E.L ? t('limH') : t('todoM')); }
const nF = () => S.e.length + S.pr.length + (S.w ? 1 : 0) + (S.o ? 1 : 0) + (S.b ? 1 : 0) + (S.L ? 1 : 0) + (sinVis ? 1 : 0);

// ---------- pantalla de resultados ----------
const chip = (x, d) => `<button type="button" class="ficha quit" data-qui='${esc(JSON.stringify(d))}' aria-label="${esc(t('quitaX', { x }))}">${esc(x)}${ic('cierra')}</button>`;
function pinta(encaja) {
  if (V === 'inicio') return inicio(); if (V === 'explora') return explora(); const R = HECHO = resuelve(), { L, E, av } = R; const ti = S.ru.length ? t('rutaH') : titulo(E);
  $('tit').textContent = ti; $('sub').textContent = `${cuantos(L.length)}. ${t('de', { z: zn() })}`; $('qt').textContent = S.q || t('queB'); $('qt').classList.toggle('lleno', !!S.q); $('qx').hidden = !S.q;
  $('lista').innerHTML = L.length ? L.slice(0, S.n).map((p, i) => fila(p, S.ru.length && i + 1)).join('') : `<li class="vacio"><p>${t('ninguno')}</p></li>`; $('mas').hidden = L.length <= S.n; $('azar').hidden = L.length < 3;
  const cor = E.I.cor.length ? t('quizas', { q: E.I.cor.join(' ') }) : ''; $('ojo').hidden = !av && !cor; $('ojo').textContent = [cor && cor + '.', av].filter(Boolean).join(' ');
  // lo entendido y lo elegido, para quitarlo con un toque
  const C = []; for (const x of E.I.trozos) { const [k, v] = Object.entries(x.v)[0]; if ('AVN'.includes(k)) continue; const n = k === 'b' ? v : k === 't' ? TIPOS[v][li + 1] : k === 'k' ? (/^g\d$/.test(v) ? GRUPOS[+v[1]][li] : CATN[v].n[li]) : k === 'c' ? IDN[v].n[li] : k === 'e' ? ETIQ[v][li] : k === 'w' ? T.cuandos[li][v] : k === 'd' ? T.dias[li][v] : k === 'pr' ? '€€€' : t('f' + k); C.push(chip(n, { z: x.txt })); }
  if (S.ru.length) C.push(chip(t('rutaH'), { ru: [] })); if (S.b) C.push(chip(S.b, { b: '' })); S.e.forEach(e => C.push(chip(ETIQ[e][li], { e }))); if (S.pr.length) C.push(chip([...S.pr].sort().map(n => '€'.repeat(n)).join(', '), { pr: [] })); if (S.w) C.push(chip(S.w === 4 ? `${fecha(A.f)}, ${S.wf.slice(11, 16)}` : T.cuandos[li][S.w], { w: 0, A: false })); if (S.L) C.push(chip(t('fL'), { L: false })); if (S.G) C.push(chip(t('fG'), { G: false }));
  $('puestos').hidden = !C.length; $('puestos').innerHTML = C.join('');
  const c = S.k && S.k.length > 2 ? CATN[S.k] : null, nn = {}; if (c) D.forEach(p => { if (c.t.includes(p.t)) nn[p.t] = (nn[p.t] || 0) + 1; }); const ts = c ? c.t.filter(x => nn[x]) : []; $('tipos').hidden = ts.length < 2; $('tipos').innerHTML = ts.length < 2 ? '' : ts.map(k => `<button type="button" class="ficha" data-t="${k}" aria-pressed="${k === S.t}">${im3(TIPO3[k])}${TIPOS[k][li + 1]} <i>${nn[k]}</i></button>`).join('');
  document.querySelector('.filt').hidden = S.ru.length > 0; document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', !!E[b.dataset.f])); $('fAt').textContent = t(E.w ? 'fAw' : 'fA'); const n = nF(); $('nf').textContent = n || ''; $('nf').hidden = !n; document.title = ti + ', vAIral Radar'; if (V === 'mapa' && !H && (av || !L.length)) tostada(av || t('ninguno'));
  avisoDia(); mapa?.pon(L, VIS, S.ru.length > 0); if (encaja) aEncajar = true; if (aEncajar && mapa && seVe($('mapa'))) { aEncajar = false; const X = L.slice(0, 25); mapa.encaja(X.length && !S.q && !S.b && RP.gps ? [...X, { ll: RP.ll }] : X); } tarjeta('');
}
let aEncajar = false; const seVe = e => !!e.offsetParent || getComputedStyle(e).position === 'fixed';
const avisoDe = f => { const fe = META.festivos?.[f], av = META.avisos?.[f]; return av ? tx(av) : fe ? t(f === HOY.f ? 'festivo' : 'festivoD', { d: fecha(f), n: tx(fe) }) : ''; };
function avisoDia() { const x = avisoDe(A.f); document.querySelectorAll('.aviso').forEach(e => { e.hidden = !x; e.textContent = x; }); }

// ---------- radar ----------
const RA = { k: '', a: 1000, auto: true, L: [], sel: '', mano: false }; let radar = null, giroB = null;
const gusto = p => PIP?.gusto?.(p) || 0, rango = p => (p.vm?.[0] ?? (p.v ? 45 : 26)) + (p.ab ? 34 : 0) + (p.nv ? 6 : 0) + (p.sp ? 4 : 0) + gusto(p) - (VIS.has(p.id) ? 30 : 0) - p.m / RA.a * 18;
function inicio() {
  momento(0); D.forEach(p => { p.m = metros(RP.ll, p.ll); p.ab = abierto(p); }); { const L5 = RP.gps ? [...D].sort((a, b) => a.m - b.m).slice(0, 5) : [], n = {}; L5.forEach(p => { n[p.b] = (n[p.b] || 0) + 1; }); const b = L5[0]?.m < 1500 && L5.map(p => p.b).sort((x, y) => n[y] - n[x])[0]; $('estais').textContent = t(b ? 'estaisC' : 'estaisB'); $('zona').textContent = b || (RP.gps ? RP.n.toLowerCase() : RP.n); } $('gps').setAttribute('aria-pressed', RP.gps); document.title = 'vAIral Radar Madrid'; avisoDia();
  const X = RA.k ? D.filter(p => deK(p, RA.k)) : D, hay = X.some(p => p.ab && p.m <= 3000); if (RA.auto) RA.a = ALCANCES.find(a => X.filter(p => p.m <= a && (p.ab || !hay)).length >= 8) || ALCANCES.at(-1);
  RA.L = X.filter(p => p.m <= RA.a).sort((a, b) => rango(b) - rango(a)); if (!RA.mano || !RA.L.some(p => p.id === RA.sel)) { RA.mano = false; RA.sel = RA.L[0]?.id || ''; }
  $('canales').innerHTML = [{ id: '', n: [T.todo[0], T.todo[1]] }, ...MURO].map(c => `<button type="button" data-canal="${c.id}" aria-pressed="${c.id === RA.k}">${im3(c.id ? c.d : 'diana')}<span>${c.c?.[li] || c.n[li]}</span></button>`).join('');
  $('leyenda').innerHTML = $('leyenda2').innerHTML = ['<circle cx="6" cy="6" r="4.2"/>', '<path d="M2 2h8v8H2z"/>', '<path d="M6 1.4l5 9H1z"/>', '<circle class="hu" cx="6" cy="6" r="4"/>', '<circle class="or" cx="6" cy="6" r="4.200"/>'].map((d, i) => `<span><svg viewBox="0 0 12 12" aria-hidden="true">${d}</svg>${T.ley[li][i]}</span>`).join('');
  $('alcance').innerHTML = ALCANCES.map(a => `<button type="button" data-alc="${a}" aria-pressed="${a === RA.a}">${a < 1000 ? a + ' m' : a / 1000 + ' km'}</button>`).join('');
  radar ||= creaRadar($('scope'), { alFijar: id => fija(id, true), cardinales: T.card[li], distancia: ALCdist }); radar.pon(RA.L, RP.ll, RA.a); radar.fija(RA.sel); $('scope').setAttribute('aria-label', t('scopeL', { n: RA.L.length, d: ALCdist(RA.a) }));
  $('contH').textContent = t(RA.L.length === 1 ? 'cont1' : 'contN', { n: RA.L.length, d: ALCdist(RA.a) }); $('verL').querySelector('span').textContent = t('verLista'); $('verL').parentNode.hidden = !RA.L.length; blanco(); PIP?.tarjeta();
}
const ALCdist = a => a < 1000 ? a + ' m' : String(a / 1000).replace('.', ',') + ' km', RUM = r => T.rumbos[li][Math.round(r / (Math.PI / 4)) % 8];
function haciaD(p) { const r = rumbo(RP.ll, p.ll); if (giroB === null) return RUM(r); const d = ((r - giroB) * 180 / Math.PI + 540) % 360 - 180; return T.lados[li][Math.abs(d) < 25 ? 0 : Math.abs(d) > 150 ? 3 : d > 0 ? 1 : 2]; }
function blanco() { const p = RA.L.find(x => x.id === RA.sel), i = RA.L.indexOf(p); $('cercaL').innerHTML = RA.L.slice(0, 6).map((x, k) => fila(x, k + 1, x.id === RA.sel)).join('');
  if (!p) { $('blanco').innerHTML = `<div class="nadaR">${im3('prismaticos')}<p>${t('radarN')}</p></div>`; return; } const [c, h] = lineaH(p);
  $('blanco').innerHTML = `<div class="blc">${icT(p)}<div class="tx"><h2>${esc(p.n)}</h2><p>${esc([nomT(p), p.b, p.pr ? eur(p.pr) : ''].filter(Boolean).join(', '))}</p><p class="estado ${c}">${ic('h-' + c)}${h}</p></div>${p.vm ? `<div class="vmg v${tramo(p.vm[0])}"><b>${p.vm[0]}</b><span>${T.vmT[li][tramo(p.vm[0])]}</span></div>` : ''}</div>
  <p class="rum"><b>${dist(p.m)}</b> <span id="hacia" aria-live="off">${haciaD(p)}</span>${p.m < 2400 ? `, ${t('aPie', { m: andar(p.m) })}` : ''}</p>
  <div class="fila"><a class="btn btn--p" href="${esc(ruta(p, modoDe(p)))}" target="_blank" rel="noopener">${ic('ruta')}${t('irAhi')}</a><button type="button" class="btn" data-s="${p.id}">${t('verFicha')}</button>${p.rs ? `<a class="btn" href="${esc(p.rs)}" target="_blank" rel="noopener">${ic('fecha')}${nomRs(p)}</a>` : ''}</div>
  <div class="mueve"><button type="button" class="x" data-mueve="-1" aria-label="${t('antes')}">${ic('atras')}</button><span>${t('nDeN', { i: i + 1, n: RA.L.length })}</span><button type="button" class="x sig" data-mueve="1" aria-label="${t('despues')}">${ic('atras')}</button></div>`; }
function fija(id, mano) { RA.sel = id; RA.mano = !!mano; radar?.fija(id); radar?.pon(RA.L, RP.ll, RA.a); blanco(); }
// Brújula: el radar gira con el móvil
let oyeB = null; async function brujula() {
  const b = $('brujula'); if (oyeB) { removeEventListener('deviceorientationabsolute', oyeB); removeEventListener('deviceorientation', oyeB); oyeB = null; giroB = null; radar?.gira(0); b.setAttribute('aria-pressed', 'false'); return blanco(); }
  try { if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return tostada(t('brujNo')); } catch { return tostada(t('brujNo')); }
  let ult = 0; oyeB = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h === null || h === undefined) return; giroB = (h + (screen.orientation?.angle || 0)) * Math.PI / 180; radar?.gira(giroB); if (Date.now() - ult > 400) { ult = Date.now(); const p = RA.L.find(x => x.id === RA.sel); if (p && $('hacia')) $('hacia').textContent = haciaD(p); } };
  addEventListener('deviceorientationabsolute', oyeB); addEventListener('deviceorientation', oyeB); b.setAttribute('aria-pressed', 'true'); setTimeout(() => { if (oyeB && giroB === null) { brujula(); tostada(t('brujSin')); } }, 1800); }

// ---------- explorar ----------
let todosB = false;
function explora() {
  momento(0); D.forEach(p => { p.m = metros(RP.ll, p.ll); }); document.title = t('exploraH') + ', vAIral Radar'; const h = HOY.min / 60, hh = h < 5 ? h + 24 : h;
  const I = IDEAS.map(x => ({ x, L: D.filter(DEC[x.id]), y: x.h ? (hh >= x.h[0] && hh < x.h[1] ? 0 : 9) : 1 })).filter(o => o.y < 9 && o.L.length > 2 && o.x.id !== 'viral').sort((a, b) => a.y - b.y);
  $('ideas').innerHTML = I.map(({ x, L }) => { const ab = x.h ? L.filter(abierto).length : 0; return `<button type="button" class="idea" data-c="${x.id}">${dib(x.d)}<b>${x.n[li]}</b><small>${ab ? t(ab === 1 ? 'nAb1' : 'nAb', { n: ab }) : cuantos(L.length)}</small></button>`; }).join('');
  $('muro').innerHTML = GRUPOS.map((g, i) => `<div><h2>${g[li]}</h2><div class="muro">${MURO.filter(c => c.g === i).map(c => `<button type="button" data-k="${c.id}">${im3(c.d)}<span>${c.n[li]}</span><i>${D.filter(p => c.t.includes(p.t)).length}</i></button>`).join('')}</div></div>`).join('');
  $('topL').innerHTML = D.filter(p => p.vm).sort(ORD[1]).slice(0, 5).map((p, i) => fila(p)).join('');
  const n = {}; D.forEach(p => { if (!p.z) n[p.b] = (n[p.b] || 0) + 1; }); const B = Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)); $('barrios').innerHTML = (todosB ? B : B.slice(0, 8)).map(b => rotulo(b, n[b])).join(''); $('masB').textContent = t(todosB ? 'menosB' : 'todosB'); $('masB').hidden = B.length <= 8;
}
const rotulo = (b, n) => `<button type="button" data-b="${esc(b)}">${mon3(b)}<span>${esc(b)}</span><i>${n}</i></button>`;
function guardados() {
  D.forEach(p => { p.m = metros(RP.ll, p.ll); }); momento(0); const cer = (a, b) => a.m - b.m, gu = D.filter(p => FAV.has(p.id)).sort(cer), vi = D.filter(p => VIS.has(p.id)).sort(cer);
  $('guarN').hidden = !!gu.length; $('guarL').innerHTML = gu.map(p => fila(p)).join(''); $('guarB').hidden = !gu.length; $('visL').innerHTML = vi.map(p => fila(p)).join(''); $('visN').hidden = !!vi.length;
}

// ---------- pantallas y botón de atrás ----------
let V = 'inicio', H = '', prof = 0; const Y = {}; history.scrollRestoration = 'manual';
const base = () => location.origin + location.pathname, foto = () => ({ v: V, s: { ...S, e: [...S.e], pr: [...S.pr], ru: [...S.ru] }, h: H, d: prof }), dir = () => H.startsWith('s:') ? '#s=' + H.slice(2) : H === 'recib' ? '#l=' + recibida.map(p => p.id).join('.') : V === 'planes' && PIP?.recibidas() ? '#r=' + PIP.recibidas().join('.') : V === 'inicio' ? location.pathname + location.search : '#' + V;
function va(v, s, encaja = true) { Y[V] = scrollY; const enHoja = !!H; if (H) escondeHoja(); if (s) Object.assign(S, S0(), { o: S.o === 1 && v !== 'inicio' ? S.o : 0 }, s); V = v; H = ''; if (!enHoja) prof++; history[enHoja ? 'replaceState' : 'pushState'](foto(), '', dir()); muestra(encaja); scrollTo(0, 0); titulo1(); }
function cambia(o, encaja) { Object.assign(S, o); S.n = 20; history.replaceState(foto(), '', dir()); conFoco(() => pinta(encaja)); }
const conFoco = f => { const a = document.activeElement, k = ['s', 't', 'k', 'c', 'b', 'qui'].find(x => a?.dataset && x in a.dataset), v = k && a.dataset[k], z = a?.closest('ol, .tira, .muro, .barrios, .puestos')?.id; f(); if (k && !a.isConnected) [...(z ? $(z) : document.querySelector('.v:not([hidden])'))?.querySelectorAll(`[data-${k}]`) || []].find(x => x.dataset[k] === v)?.focus({ preventScroll: true }); };
const muestra = encaja => conFoco(() => muestra0(encaja)), titulo1 = () => { const h = document.querySelector('.v:not([hidden]) h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
function muestra0(encaja) {
  document.body.dataset.v = V; $('v-inicio').hidden = V !== 'inicio'; $('v-explora').hidden = V !== 'explora'; $('v-busca').hidden = V !== 'lista' && V !== 'mapa'; $('v-planes').hidden = V !== 'planes'; $('v-guardados').hidden = V !== 'guardados'; document.querySelectorAll('[data-ir]').forEach(b => { const x = b.dataset.ir === V || (b.dataset.ir === 'explora' && (V === 'lista' || V === 'mapa')); if (x) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (V === 'guardados') { document.title = t('guarH') + ', vAIral Radar'; return guardados(); } if (V === 'planes') { document.title = t('nPlan') + ', vAIral Radar'; momento(0); return PIP.pinta(); } if (V !== 'inicio' && V !== 'explora') { ponMapa(); if (seVe($('mapa'))) mapa?.mide(); } pinta(encaja);
}
let cargaM = null;
function ponMapa() { if (cargaM || !seVe($('mapa'))) return; $('espera').hidden = false; $('espera').textContent = t('mapaCarga');
  cargaM = import('./mapa.js').then(m => m.crearMapa($('lienzo'), { centro: RP.ll, textos: { mismo: t('mismo'), mapa: t('mapa'), dedos: t('dedos'), rueda: t('rueda'), ruedaM: t('ruedaM') }, icono: icT, alTocar: p => ancho() ? ficha(p.id) : tarjeta(p.id), alGrupo: L => grupo(L), alMover: c => { $('aqui').hidden = metros(c, RP.ll) < 350; }, alFondo: () => tarjeta(''), nota: p => p.vm?.[0] })).then(m => { mapa = m; $('espera').hidden = true; mapa.yo(RP.ll); aEncajar = true; pinta(true); window.__mapa = m; }).catch(e => { console.warn('mapa', e); $('espera').textContent = t('mapaNo'); cargaM = null; }); }
function tarjeta(id) { const p = id && D.find(x => x.id === id); $('tarj').hidden = !p; mapa?.marca(p ? id : ''); if (!p) return; $('tarj').innerHTML = `<ol class="lista">${fila(p)}</ol>`; if (mapa) { const y = mapa.map.project([p.ll[1], p.ll[0]]).y, top = $('tarj').offsetTop; if (y > top - 24) mapa.map.panBy([0, y - top + 60], { duration: quieto() ? 0 : 250 }); } }

// ---------- ficha ----------
let foco = null;
function hoja(html, h, clase = '') { if ($('capa').hidden) foco = document.activeElement; $('hojac').innerHTML = html; $('hoja').className = 'hoja ' + clase; $('capa').hidden = false; document.body.classList.add('fijo'); $('hoja').scrollTop = 0; requestAnimationFrame(() => { $('capa').classList.add('abierta'); $('hoja').focus({ preventScroll: true }); }); const ya = !!H; H = h; if (!ya) prof++; history[ya ? 'replaceState' : 'pushState'](foto(), '', dir()); }
function escondeHoja() { H = ''; if ($('capa').hidden) return; $('capa').classList.remove('abierta'); document.body.classList.remove('fijo'); if ($('tarj').hidden) mapa?.marca(''); $('hojac').querySelector('iframe')?.remove(); setTimeout(() => { if (!$('capa').classList.contains('abierta')) $('capa').hidden = true; }, 220); (foco?.isConnected ? foco : foco?.dataset?.s && document.querySelector(`.v:not([hidden]) [data-s="${foco.dataset.s}"]`))?.focus?.({ preventScroll: true }); }
let volviendo = false;
function cierra() { if (!H) return; escondeHoja(); volviendo = true; history.back(); }
const cabeza = (icono, tit, nv) => `<div class="hojat">${icono}<h2 id="hojah">${esc(tit)}</h2><button type="button" class="x" data-x aria-label="${t('cerrar')}">${ic('cierra')}</button></div>`;
const bt = (href, icono, txt, c = '') => `<a class="btn ${c}" href="${esc(href)}" target="_blank" rel="noopener">${ic(icono)}${txt}</a>`;
const video = p => `<iframe class="tk" src="https://www.tiktok.com/player/v1/${vidId(p)}?rel=0&description=1" title="TikTok: ${esc(p.n)}" allow="fullscreen; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="nota">${t('tkN')}</p>`;
function ficha(id, verTk) {
  const p = D.find(x => x.id === id); if (!p) return; if (V !== 'lista' && V !== 'mapa') momento(0); mapa?.marca(id); p.m = metros(RP.ll, p.ll); const [c, h] = lineaH(p), dd = (k, v) => v ? `<div><dt>${t(k)}</dt><dd>${v}</dd></div>` : '', hayH = p.h?.some(Boolean) && !p.h.every(x => x === '00:00-24:00');
  const hor = x => x === 'cerrado' ? t('cerrado').toLowerCase() : esc(x.replace(/(\d\d:\d\d)-(\d\d:\d\d)/g, li ? '$1 do $2' : '$1 a $2')), esp = Object.keys(p.hx || {}).filter(f => f >= HOY.f && entre(HOY.f, f) < 15).sort();
  const sem = hayH ? `<table class="sem">${esp.map(f => `<tr class="hoy"><th scope="row">${fecha(f)}</th><td>${hor(p.hx[f])}</td></tr>`).join('')}${p.h.map((x, i) => `<tr class="${i === A.dia ? 'hoy' : ''}"><th scope="row">${T.dias[li][i]}</th><td>${x === 'cerrado' ? t('cerrado').toLowerCase() : x ? esc(x.replace(/(\d\d:\d\d)-(\d\d:\d\d)/g, li ? '$1 do $2' : '$1 a $2')) : t('sinH').toLowerCase()}</td></tr>`).join('')}</table><p class="nota">${t(p.hb === 'w' ? 'deWeb' : 'habitual')}</p>` : '';
  const cer = D.filter(x => x.id !== id && !VIS.has(x.id)).map(x => [metros(p.ll, x.ll), x]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([m, x]) => fila({ ...x, m })).join(''), f = FAV.has(id), v = VIS.has(id);
  const red = (k, icono, a) => `<a class="red" href="${esc(LINK[k](p))}" target="_blank" rel="noopener">${ic(icono)}<span>${t(a)}</span></a>`, hoyH = deDia(p, A.f), gor = (o, n, x, cl = '') => `<${o} class="gordo ${cl}">${ic(n)}<span>${x}</span></${o.split(' ')[0]}>`, fuera = u => `a href="${esc(u)}" target="_blank" rel="noopener"`;
  hoja(`<div class="lomo"><button type="button" class="x" data-x aria-label="${t('cerrar')}">${ic('cierra')}</button>${icT(p)}<div><h2 id="hojah">${esc(p.n)}</h2><p>${esc([nomT(p), p.b, p.pr ? eur(p.pr) : ''].filter(Boolean).join(', '))}</p></div></div>
  <p class="estado ${c}">${ic('h-' + c)}${h}</p>${p.un ? `<p class="estado">${ic('fecha')}${t('hastaF', { f: fecha(p.un) })}</p>` : ''}
  <div class="gordos">${gor(fuera(ruta(p, modoDe(p))), 'ruta', `${t('llegar')}<br><small>${lejosT(p)}</small>`, 'ppal')}${p.rs ? gor(fuera(p.rs), 'fecha', nomRs(p), 'ppal') : ''}${p.tel ? gor(`a href="tel:${esc(p.tel.replace(/[^+\d]/g, ''))}"`, 'tel', t('llamar')) : ''}${gor(`button type="button" data-fav="${id}" aria-pressed="${f}"`, 'corazon', t(f ? 'guardado' : 'guardar'))}${gor(`button type="button" data-vis="${id}" aria-pressed="${v}"`, 'visto', t(v ? 'visto' : 'vistoC'))}${gor(`button type="button" data-com="${id}"`, 'comparte', t('compartir'))}</div>
  <p class="por">${esc(tx(p.w))}</p>${p.nv || (p.et || []).length ? `<div class="sellos">${p.nv ? `<span class="sello n">${t('nuevo')}</span>` : ''}${(p.et || []).filter(e => ETIQ[e]).map(e => `<span class="sello">${ETIQ[e][li]}</span>`).join('')}</div>` : ''}${p.sp ? `<div class="lim">${im3('medalla')}<p><b>${t('limit')}</b>${esc(tx(p.sp))}</p></div>` : ''}${p.ex && !(p.xu < HOY.f) ? `<div class="lim">${im3('calendario')}<p><b>${t('ahoraH')}</b>${esc(tx(p.ex))}</p></div>` : ''}
  ${medidor(p)}${vidId(p) ? `<div id="tkv">${verTk ? video(p) : `<button type="button" class="btn btn--p btn--w" data-tkv="${id}">${ic('video')}${t('tkA')}</button>`}</div>` : ''}
  <dl class="datos">${dd('pedir', esc(tx(p.g)))}${dd('precio', esc(tx(p.p)))}${dd('reserva', esc(tx(p.bk)))}${sem ? `<div><dt>${t('horario')}</dt><dd>${hoyH ? `<b>${T.dias[li][A.dia]}: ${hoyH === 'cerrado' ? t('cerrado').toLowerCase() : esc(hoyH.replace(/-/g, li ? ' do ' : ' a '))}</b>` : ''}<details><summary>${t('horarioV')}</summary>${sem}</details></dd></div>` : ''}${dd('donde', esc(p.a))}${dd('metro', esc(p.m0))}${dd('tel', p.tel ? `<a href="tel:${esc(p.tel.replace(/[^+\d]/g, ''))}">${esc(p.tel)}</a>` : '')}</dl>
  <h3>${t('masF')}</h3><div class="redes">${red('tiktok', 'video', p.tk ? 'tkF' : 'tkB')}${red('insta', 'camara', p.ig ? 'insta' : 'igB')}${red('resenas', 'estrella', 'resen')}${p.web ? `<a class="red" href="${esc(p.web)}" target="_blank" rel="noopener">${ic('mundo')}<span>${t('web')}</span></a>` : red('youtube', 'video', 'yt')}<a class="red" href="${esc(ruta(p, 'transit'))}" target="_blank" rel="noopener">${ic('metro')}<span>${t('metroB')}</span></a><a class="red" href="${esc(uber(p))}" target="_blank" rel="noopener">${ic('coche')}<span>${t('uber')}</span></a></div>
  <h3><label for="nota">${t('nota')}</label></h3><textarea id="nota" data-nota="${id}" rows="2" maxlength="400" placeholder="${t('notaP')}">${esc(NOTA[id] || '')}</textarea><p class="nota">${t('notaG')}</p><h3>${t('cercaDe')}</h3><ol class="lista">${cer}</ol>`, 's:' + id, 'fic');
}
function grupo(L, tit, h = 'grupo') { L.forEach(p => { p.m = metros(RP.ll, p.ll); }); hoja(`${cabeza(im3('pin'), tit || t('mismo', { n: L.length }), L.some(p => p.nv))}<ol class="lista">${L.map(p => fila(p)).join('')}</ol>`, h); }

// ---------- hoja de filtros ----------
const ops = (n, X, vals, sel) => X.map((x, i) => `<button type="button" class="ficha" data-${n}="${esc(vals ? vals[i] : i)}" aria-pressed="${sel(vals ? vals[i] : i)}">${x}</button>`).join('');
const suelta = (...K) => entiende(S.q).trozos.forEach(x => { if (K.some(k => k in x.v)) S.q = sinTrozo(S.q, x.txt); });
function filtros() { const F = suma();
  const ne = {}, base = S.k && S.k.length > 2 ? CATN[S.k].t : null; D.forEach(p => { if (!base || base.includes(p.t)) p.et?.forEach(e => { ne[e] = (ne[e] || 0) + 1; }); }); const E = Object.keys(ETIQ).filter(e => ne[e] > 1 || F.e.includes(e)), nb = {}; D.forEach(p => { nb[p.b] = (nb[p.b] || 0) + 1; }); const B = Object.keys(nb).sort((a, b) => nb[b] - nb[a]);
  hoja(`<div class="hojat s"><h2 id="hojah">${t('filtrosB')}</h2><button type="button" class="x" data-x aria-label="${t('cerrar')}">${ic('cierra')}</button></div>
  <h3>${t('cuando')}</h3><div class="tira tira--w">${ops('w', [0, 1, 2, 3, 5, 4].map(i => T.cuandos[li][i]), [0, 1, 2, 3, 5, 4], i => i === F.w)}</div><label id="wf" class="wf" ${F.w === 4 ? '' : 'hidden'}><span>${t('diaHora')}</span><input type="datetime-local" id="wfi" value="${esc(F.wf)}"></label><label class="sino"><input type="checkbox" data-si="A" ${F.A ? 'checked' : ''}><span>${t('soloA')}</span></label>
  <h3>${t('orden')}</h3><div class="tira tira--w">${ops('o', T.ordenes[li], null, i => i === S.o)}</div>
  <h3>${t('precioN')}</h3><div class="tira tira--w">${ops('pr', ['€', '€€', '€€€', '€€€€'], [1, 2, 3, 4], i => F.pr.includes(i))}</div>
  ${E.length ? `<h3>${t('extras')}</h3><div class="tira tira--w">${ops('e', E.map(e => ETIQ[e][li]), E, e => F.e.includes(e))}</div>` : ''}
  <h3><label for="fb">${t('barrioF')}</label></h3><select id="fb"><option value="">${t('cualq')}</option>${B.map(b => `<option ${b === F.b ? 'selected' : ''} value="${esc(b)}">${esc(b)} (${nb[b]})</option>`).join('')}</select>
  <label class="sino"><input type="checkbox" data-si="L" ${F.L ? 'checked' : ''}><span>${t('limH')}</span></label><label class="sino"><input type="checkbox" data-si="vis" ${sinVis ? 'checked' : ''}><span>${t('ocultaV')}</span></label>
  <div class="pieh"><button type="button" class="btn" id="fq">${t('quitaF')}</button><button type="button" class="btn btn--p" data-x id="fv"></button></div>`, 'filtros', 'fil'); cuentaF();
}
function cuentaF() { const F = suma(), n = HECHO && !HECHO.av ? HECHO.L.length : 0, b = $('fv'); if (b) b.textContent = n ? t('verN', { n }).replace(/^(Ver) 1 sitios$/, '$1 1 sitio') : t('verN0'); document.querySelectorAll('.fil [data-w]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === F.w)); document.querySelectorAll('.fil [data-o]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.o === S.o)); document.querySelectorAll('.fil [data-pr]').forEach(b => b.setAttribute('aria-pressed', F.pr.includes(+b.dataset.pr))); document.querySelectorAll('.fil [data-e]').forEach(b => b.setAttribute('aria-pressed', F.e.includes(b.dataset.e))); if ($('wf')) $('wf').hidden = F.w !== 4; }
const alt = (L, x) => L.includes(x) ? L.filter(y => y !== x) : [...L, x];

// ---------- hoja de ubicación ----------
function zonas() { const op = z => `<button type="button" class="ficha" data-z="${esc(z[0])}" aria-pressed="${z[0] === RP.n}">${esc(z[0])}</button>`;
  hoja(`<div class="hojat s"><h2 id="hojah">${t('zonaH')}</h2><button type="button" class="x" data-x aria-label="${t('cerrar')}">${ic('cierra')}</button></div><button type="button" class="btn btn--p btn--w" data-gps>${ic('mira')}<span>${t(RP.gps ? 'ubicOn' : 'ubic')}</span></button><p class="nota" id="gpsn" role="status">${t('ubicN')}</p><h3>${t('elegir')}</h3><div class="tira tira--w">${META.zonas.filter(z => !z[3]).map(op).join('')}</div><h3>${t('fuera')}</h3><div class="tira tira--w">${META.zonas.filter(z => z[3]).map(op).join('')}</div>`, 'zona', 'zon'); }

// ---------- panel de búsqueda ----------
let RE = lee('vr-rec', []), focoP = null;
function panel(txt = S.q) { if ($('bp').hidden) focoP = document.activeElement; $('bp').hidden = false; document.body.classList.add('fijo'); const q = $('q'); q.value = txt; sugerencias(); q.focus(); q.setSelectionRange(q.value.length, q.value.length); if (H !== 'busca') { const ya = !!H; if (ya) escondeHoja(); H = 'busca'; if (!ya) prof++; history[ya ? 'replaceState' : 'pushState'](foto(), '', dir()); } }
function escondePanel() { if ($('bp').hidden) return; $('bp').hidden = true; document.body.classList.remove('fijo'); if (focoP?.checkVisibility?.()) focoP.focus({ preventScroll: true }); else $('q').blur(); H = ''; }
function busca(txt) { txt = txt.trim(); if (!txt) return; RE = [txt, ...RE.filter(x => plano(x) !== plano(txt))].slice(0, 6); pon('vr-rec', RE); escondePanel(); H = 'busca'; const v = V === 'mapa' ? 'mapa' : 'lista'; H = ''; Y[V] = scrollY; Object.assign(S, S0(), { q: txt }); V = v; history.replaceState(foto(), '', dir()); muestra(true); scrollTo(0, 0); titulo1(); }
function sugerencias() {
  const crudo = $('q').value, q = crudo.trim(), el = $('sug'); $('borra').hidden = !crudo; const fi = (d, icono, a, b = '') => `<li><button type="button" class="sg" ${d}>${icono}<span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span></button></li>`;
  if (q.length < 2) { const g = (ti, L) => L.length ? `<h3>${ti}</h3><div class="tira tira--w">${L.map(x => `<button type="button" class="ficha" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''; const ej = EJEMPLOS.map(x => x[li]).filter(x => { const I = entiende(x); return I.trozos.length || D.some(p => puntos(p, I.pals) >= 20); }).slice(0, 9);
    el.innerHTML = g(t('recientes'), RE) + g(t('popular'), ej) + `<h3>${t('frases')}</h3><ul>${FRASES.map(x => fi(`data-q="${esc(x[li])}"`, ic('busca'), esc(x[li]))).join('')}</ul>`; return; }
  D.forEach(p => { p.m = metros(RP.ll, p.ll); }); momento(0); const n = (() => { const g = { ...S }; Object.assign(S, S0(), { q }); const r = resuelve(); Object.assign(S, g); return r; })(), I = n.E.I, S1 = sugiere(q, li).slice(0, 5), P = [...new Set([...porNombre(q), ...n.L])].slice(0, 7);
  const que = I.cor.length ? sustituye(q, I) : q;
  el.innerHTML = `<ul>${fi(`data-q="${esc(q)}"`, ic('busca'), esc(t('buscaQ', { q: que })), cuantos(n.L.length))}${S1.map(x => x.tipo === 'b' ? fi(`data-b="${esc(x.id)}"`, mon3(x.id, 'd3'), esc(x.n), t('barrioF')) : x.tipo === 'k' ? fi(`data-k="${x.id}"`, dib(x.id), x.n) : x.tipo === 't' ? fi(`data-kt="${x.id}"`, dib((CATS.find(c => c.t.includes(x.id)) || CATS[0]).id), x.n) : fi(`data-c="${x.id}"`, dib(IDN[x.id].d), IDN[x.id].n[li])).join('')}</ul>${P.length ? `<h3>${t('sitiosH')}</h3><ul>${P.map(p => fi(`data-s="${p.id}"`, icT(p), esc(p.n), esc(`${nomT(p)}, ${p.b}, ${dist(p.m)}`))).join('')}</ul>` : ''}`;
}
const sustituye = (q, I) => I.trozos.length ? q : I.pals.join(' ');
function tostada(s) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(aviso); aviso = setTimeout(() => { e.hidden = true; }, 2600); }
const comparte = (titulo, texto, u) => { if (navigator.share) navigator.share({ title: titulo, text: texto, url: u }).catch(() => {}); else navigator.clipboard?.writeText(u).then(() => tostada(t('copiado')), () => prompt('', u)); };

// ---------- ubicación ----------
let aMano = false;
function pos(ll, n, gps, callado) { // callado: el GPS se ha movido solo. Se ponen al día las distancias y no se toca lo que se está mirando
  aMano = !gps; RP = { ll, n, gps: !!gps }; mapa?.yo(ll); pon('vr-pos', gps ? null : { ll, n }); if (callado) { if (V === 'planes') return PIP.situa(); const y = scrollY; if (V === 'guardados') guardados(); else pinta(); return scrollTo(0, y); }
  S.n = 20; if (V === 'guardados') guardados(); else if (V === 'planes') PIP.zona(); else pinta(); }
function gps(callado) { const di = k => { if ($('gpsn')) $('gpsn').textContent = t(k); if (!callado && k !== 'ubicB' && k !== 'ubicN' && !$('gpsn')) tostada(t(k)); }; if (!navigator.geolocation) return di('ubicErr'); const B = document.querySelectorAll('#gps, [data-gps]'); di('ubicB'); B.forEach(b => { b.disabled = true; b.classList.add('pensando'); });
  const fin = () => B.forEach(b => { b.disabled = false; b.classList.remove('pensando'); });
  navigator.geolocation.getCurrentPosition(r => { fin(); if (callado && aMano) return; const ll = [r.coords.latitude, r.coords.longitude]; const era = RP.gps; if (callado && H && H !== 'zona') { RP = { ll, n: t('aqui'), gps: true }; aMano = false; return mapa?.yo(ll); } pos(ll, t('aqui'), true, callado); if (!callado || (!era && V !== 'planes' && !S.ru.length)) mapa?.ve(ll, 15.4); if (H === 'zona') cierra(); }, x => { fin(); di(x.code === 1 ? 'ubicNo' : 'ubicErr'); if (!callado && !H) zonas(); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: callado ? 30000 : 0 }); }
const reinicia = () => { cambia({ ...S0(), k: '', q: '' }, true); };

function monta() {
  new ResizeObserver(() => document.documentElement.style.setProperty('--mandos', document.querySelector('.mandos').offsetHeight + 'px')).observe(document.querySelector('.mandos'));
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); }); document.querySelectorAll('[data-ia]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.ia)); });
  $('q').placeholder = t('buscarP'); $('cuenta').textContent = t('cuenta', { n: D.length, f: fecha(META.actualizado) });
  PIP = montaPip({ url: () => history.replaceState(foto(), '', dir()), aviso: f => avisoDe(f), $, esc, ic, dib, li, t, fecha, metros, andar, dist, hoja, cierra, comparte, tostada, quieto, lineaH, ruta, rotulo, zn, lee, pon, guarda, base, D: () => D, RP: () => RP, V: () => V, VIS, FAV, titulo: titulo1, traje: () => PIP?.elegido() || 'chulapo', mon3, vmB, fila, estadoDe: p => lineaH(p), abierto: p => abierto(p), momento: (w = 0, wf = '') => momento(w, wf), A: () => A, META: () => META, HOY: () => HOY, cifra, mesDe, andaT: p => lejosT(p), nomRs, eur, busca: q => { S.q = ''; busca(q); }, irA: s => va(ancho() ? 'lista' : 'lista', s), ponZona: z => pos([z[1], z[2]], z[0]), vaPip: () => va('planes', null), resuelve: (q, h) => { const B = { ...S }, sv = sinVis; sinVis = false; Object.assign(S, S0(), { q }, h); try { return resuelve(); } finally { Object.assign(S, B); sinVis = sv; } }, fijaR: id => { RA.k = ''; RA.auto = true; RA.sel = id; RA.mano = true; va('inicio', null); }, cumple: (p, v) => v.k ? deK(p, v.k) : v.t ? p.t === v.t : DEC[v.c](p), enMapa: ids => va(ancho() ? 'lista' : 'mapa', { ru: ids }) }); 
  document.addEventListener('click', e => { const g = s => e.target.closest(s); let b;
    if (b = g('[data-s]')) { const s = b.dataset.s, tk = b.dataset.tk; if (!$('bp').hidden) { $('bp').hidden = true; } return ficha(s, tk); } if (g('[data-x]') || g('#velo')) return cierra(); if (b = g('[data-tkv]')) { $('tkv').innerHTML = video(D.find(x => x.id === b.dataset.tkv)); return; }
    if (b = g('[data-q]')) return busca(b.dataset.q); const enP = !$('bp').hidden, irA = s => { if (enP) { $('bp').hidden = true; document.body.classList.remove('fijo'); } va(ancho() || V !== 'mapa' ? 'lista' : 'mapa', s); };
    if (b = g('[data-k]')) return irA({ k: b.dataset.k }); if (b = g('[data-kt]')) return irA({ k: (CATS.find(c => c.t.includes(b.dataset.kt)) || CATS[0]).id, t: b.dataset.kt }); if (b = g('[data-c]')) return irA({ c: b.dataset.c, A: !!IDN[b.dataset.c].h, o: { nuevo: 2, viral: 1 }[b.dataset.c] || 0 }); if (b = g('[data-b]')) return irA({ b: b.dataset.b });
    if (b = g('[data-t]')) return cambia({ t: S.t === b.dataset.t ? '' : b.dataset.t }, true); if (b = g('[data-f]')) { const f = b.dataset.f, z = entiende(S.q).trozos.find(x => x.v[f] || (f === 'A' && (x.v.w || x.v.d !== undefined))); return z && !S[f] ? cambia({ q: sinTrozo(S.q, z.txt) }) : cambia({ [f]: !S[f] }); }
    if (b = g('[data-qui]')) { const d = JSON.parse(b.dataset.qui); if (d.z) return cambia({ q: sinTrozo(S.q, d.z) }, true); if (d.e) return cambia({ e: S.e.filter(x => x !== d.e) }); return cambia(d, 'b' in d || 'ru' in d); }
    if (b = g('.fil [data-w]')) { const w = +b.dataset.w; suelta('w', 'A', 'd'); cambia({ w, A: w ? true : S.w ? false : S.A, wf: w === 4 && !S.wf ? `${HOY.f}T20:00` : S.wf }); if ($('wfi')) $('wfi').value = S.wf; const a = document.querySelector('[data-si="A"]'); if (a) a.checked = S.A; return cuentaF(); } if (b = g('.fil [data-o]')) { cambia({ o: +b.dataset.o }); return cuentaF(); } if (b = g('.fil [data-pr]')) { const F = suma().pr; suelta('pr'); cambia({ pr: alt(F, +b.dataset.pr) }); return cuentaF(); } if (b = g('.fil [data-e]')) { const F = suma().e; suelta('e'); cambia({ e: alt(F, b.dataset.e) }); return cuentaF(); }
    if (g('#fq')) { sinVis = false; suelta('w', 'd', 'A', 'b', 'e', 'pr', 'V', 'N', 'L'); const { k, t: tt, q, c } = S; cambia({ ...S0(), k, t: tt, q, c }); return filtros(); } if (b = g('[data-z]')) { const z = META.zonas.find(x => x[0] === b.dataset.z); pos([z[1], z[2]], z[0]); mapa?.ve([z[1], z[2]], z[3] ? 13 : 15); return cierra(); } if (g('[data-gps]') || g('#gps')) return gps();
    if (b = g('[data-canal]')) { RA.k = b.dataset.canal; RA.auto = true; RA.mano = false; inicio(); const n = document.querySelector(`[data-canal="${RA.k}"]`); n?.focus({ preventScroll: true }); return n?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }); } if (b = g('[data-alc]')) { RA.a = +b.dataset.alc; RA.auto = false; RA.mano = false; inicio(); return document.querySelector(`[data-alc="${RA.a}"]`)?.focus({ preventScroll: true }); }
    if (b = g('[data-mueve]')) { const d = +b.dataset.mueve, i = RA.L.findIndex(p => p.id === RA.sel); fija(RA.L[(i + d + RA.L.length) % RA.L.length].id, true); return document.querySelector(`[data-mueve="${d}"]`)?.focus({ preventScroll: true }); } if (g('#brujula')) return brujula(); if (g('#verL')) return va('lista', { k: RA.k }); if (g('#verM')) return va(ancho() ? 'lista' : 'mapa', { k: RA.k });
    if (g('#rutaG')) return PIP.deGuardados([...FAV]); if (g('[data-buscar]')) return panel(); if (g('[data-zona]')) return zonas(); if (g('[data-filtros]')) return filtros();
    if (b = g('[data-ir]')) { const v = b.dataset.ir; if (v === 'mapa' && ancho()) return V === 'lista' ? null : va('lista', {}); if (v === V) return scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); if ((v === 'mapa' && V === 'lista') || (v === 'lista' && V === 'mapa')) return va(v, null); return va(v, v === 'mapa' ? {} : null); }
    if (b = g('[data-fav],[data-vis]')) { const x = 'fav' in b.dataset, id = b.dataset.fav || b.dataset.vis, C = x ? FAV : VIS; C.has(id) ? C.delete(id) : C.add(id); guarda(); if (!x) PIP.marca(id, C.has(id)); b.setAttribute('aria-pressed', C.has(id)); b.querySelector('span').textContent = t(x ? (C.has(id) ? 'guardado' : 'guardar') : (C.has(id) ? 'visto' : 'vistoC')); return V === 'guardados' ? guardados() : V === 'planes' ? PIP.pinta() : pinta(); }
    if (b = g('[data-com]')) { const p = D.find(x => x.id === b.dataset.com); return comparte(p.n, `${p.n}, ${p.a}`, base() + '#s=' + p.id); }
    if (g('#recibG')) { recibida.forEach(p => FAV.add(p.id)); guarda(); escondeHoja(); va('guardados', null); return tostada(t('recibOk')); } });
  document.addEventListener('input', e => { const id = e.target.dataset?.nota; if (!id) return; const v = e.target.value.trim(); if (v) NOTA[id] = v; else delete NOTA[id]; guarda(); });
  document.addEventListener('change', e => { const x = e.target; if (x.dataset?.si) { if (x.dataset.si === 'vis') { sinVis = x.checked; cambia({}); } else { const k = x.dataset.si, F = suma(); if (k === 'A' && !x.checked && F.w && !S.w) Object.assign(S, { w: F.w, wf: F.wf }); suelta(k, ...(k === 'A' ? ['w', 'd'] : [])); cambia({ [k]: x.checked }); } cuentaF(); } else if (x.id === 'fb') { suelta('b'); cambia({ b: x.value }, true); cuentaF(); } else if (x.id === 'wfi') { cambia({ wf: x.value }); cuentaF(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('bp').hidden) { escondePanel(); history.back(); } else if (H) cierra(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !$('bp').hidden) { const F = [$('q'), ...$('sug').querySelectorAll('button')], i = F.indexOf(document.activeElement), n = i + (e.key === 'ArrowDown' ? 1 : -1); if (F[n]) { e.preventDefault(); F[n].focus(); } }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !H) { e.preventDefault(); panel(); }
    const caja = !$('bp').hidden ? $('bp') : !$('capa').hidden ? $('hoja') : null; if (e.key === 'Tab' && caja) { const F = [...caja.querySelectorAll('a,button,textarea,input,select,summary')].filter(x => x.offsetParent), a = F[0], z = F.at(-1); if (e.shiftKey && (document.activeElement === a || document.activeElement === caja)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
  addEventListener('popstate', e => { const s = e.state; if (!s) { if (H === 'busca') escondePanel(); else if (H) escondeHoja(); return enlace(); } const otra = s.v !== V; if (otra) Y[V] = scrollY; prof = s.d || 0; const cerrando = (H || volviendo) && !otra; volviendo = false; V = s.v; if (!cerrando) Object.assign(S, S0(), s.s); const h = s.h || ''; if (h !== H) { if (H === 'busca') escondePanel(); else if (H) escondeHoja(); } if (h === 'busca') { history.back(); return; } if (cerrando) history.replaceState(foto(), '', dir()); muestra(); if (otra) scrollTo(0, Y[V] || 0); if (h && h !== H) { H = h; if (h.startsWith('s:')) ficha(h.slice(2)); else if (h === 'filtros') filtros(); else if (h === 'zona') zonas(); else { H = ''; history.replaceState(foto(), '', dir()); } } });
  $('mas').addEventListener('click', () => { S.n += 30; pinta(); }); $('masB').addEventListener('click', () => { todosB = !todosB; explora(); }); $('qx').addEventListener('click', () => cambia({ q: '' }, true)); document.querySelectorAll('[data-atras]').forEach(b => b.addEventListener('click', () => { if (prof > 0) history.back(); else va('explora', {}); }));
  $('azar').addEventListener('click', () => { const X = HECHO.L, c = X.filter(p => p.m < Math.max(2500, X[0].m * 2)), Z = c.filter(p => p.v || p.nv || p.sp), M = Z.length > 3 ? Z : c; ficha(M[Math.floor(Math.random() * M.length)].id); });
  $('enviar').addEventListener('click', () => comparte('vAIral Radar Madrid', t('enviarT'), base() + '#l=' + [...FAV].join('.')));
  let pend = 0; $('busca').addEventListener('submit', e => { e.preventDefault(); clearTimeout(pend); busca($('q').value); }); $('q').addEventListener('input', () => { clearTimeout(pend); pend = setTimeout(sugerencias, 90); }); $('borra').addEventListener('click', () => { $('q').value = ''; sugerencias(); $('q').focus(); }); $('bpx').addEventListener('click', () => { escondePanel(); history.back(); }); $('bp').addEventListener('click', e => { if (e.target === $('bp')) { escondePanel(); history.back(); } });
  $('mz1').addEventListener('click', () => mapa?.zoom(1)); $('mz2').addEventListener('click', () => mapa?.zoom(-1)); $('mg').addEventListener('click', () => { if (RP.gps) mapa?.ve(RP.ll, 15.4); gps(); }); $('aqui').addEventListener('click', () => { $('aqui').hidden = true; const c = mapa.centro(); pos(c, META.zonas.map(z => [metros(c, [z[1], z[2]]), z[0]]).sort((a, b) => a[0] - b[0])[0][1]); });
  $('lista').addEventListener('mouseover', e => { if (ancho()) mapa?.marca(e.target.closest('[data-l]')?.dataset.l || ''); }); matchMedia('(min-width: 900px)').addEventListener('change', () => muestra(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (RP.gps) gps(true); if (!H && ahora().min !== HOY.min && (V !== 'planes' || PIP.enMarcha())) { const y = scrollY; muestra(); scrollTo(0, y); } });
  setInterval(() => { if (!document.hidden && !H && !S.w && ahora().min !== HOY.min && ahora().min % 5 === 0) V === 'guardados' ? guardados() : V === 'planes' ? PIP.enMarcha() && muestra() : pinta(); }, 30000);
}
addEventListener('storage', e => { if (e.key !== 'vr-mad') return; const m = lee('vr-mad', {}); FAV.clear(); lis(m.fav).forEach(x => FAV.add(x)); VIS.clear(); lis(m.vis).forEach(x => VIS.add(x)); for (const k in NOTA) delete NOTA[k]; Object.assign(NOTA, m.nota); PIP?.lee(m.j); if (D.length && !H) muestra(); });
let recibida = [];
function recibe(s) { recibida = s.split('.').map(id => D.find(p => p.id === id)).filter(Boolean); if (!recibida.length) return; grupo(recibida, t(recibida.length === 1 ? 'recib1' : 'recib', { n: recibida.length }), 'recib'); $('hojac').querySelector('.hojat').insertAdjacentHTML('afterend', `<button type="button" class="btn btn--p btn--w" id="recibG">${ic('corazon')}${t(recibida.length === 1 ? 'guardar' : 'recibG')}</button>`); }
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
async function arranca() {
  $('carga').hidden = false; $('carga').textContent = T.cargando[li];
  try { const r = await fetch('datos/madrid.json', { cache: 'no-cache' }); if (!r.ok) throw 0; META = await r.json(); ponFestivos(META.festivos); } catch { $('carga').innerHTML = `${esc(T.errD[li])} <button type="button" class="btn btn--w" id="otra">${T.otra[li]}</button>`; $('otra').addEventListener('click', arranca); return; }
  D = META.sitios.filter(p => TIPOS[p.t] && p.ll && (!p.un || p.un >= HOY.f)); const tope = masDias(META.actualizado, -120).slice(0, 7), sem = masDias(META.actualizado, -8);
  D.forEach(p => { p.m0 = p.m; p.nv = (p.ad > META.primera && p.ad >= sem) || (p.op || '') >= tope; if (p.vm) p.v = p.vm[0] >= 50 ? 1 : 0; /* con cifras, «viral» es lo que dice el viralómetro */ });
  prepara(D, li); $('carga').hidden = true; $('cuerpo').hidden = false; monta(); const gu = lee('vr-pos', null); if (gu?.ll && !T.zonaMapa.includes(gu.n)) { RP = { ...gu, gps: false }; aMano = true; } enlace();
  navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') gps(true); }).catch(() => {});
}
// Enlaces: #s=sitio, #l=lista, #r=ruta, #lista, #mapa, #explora, #planes (o #pip), #guardados
function enlace() { const m = location.hash.match(/^#(s|l|r)=(.+)$/), v = location.hash.slice(1); H = ''; V = m?.[1] === 'r' ? 'planes' : ['lista', 'mapa', 'planes', 'guardados', 'explora'].includes(v) ? v : v === 'pip' ? 'planes' : 'inicio'; if (m?.[1] === 'r') PIP.recibe(m[2].split('.')); else PIP.recupera(); if (V === 'mapa' && ancho()) V = 'lista'; const g = history.state; if (!m && g?.s && g.v === V) { Object.assign(S, S0(), g.s); prof = g.d || 0; } history.replaceState(foto(), '', dir()); muestra(true); if (m?.[1] === 's' && D.some(p => p.id === m[2])) ficha(m[2]); else if (m?.[1] === 'l') recibe(m[2]); }
document.querySelectorAll('[data-lang]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.lang === lang); b.addEventListener('click', () => { if (b.dataset.lang === lang) return; try { localStorage.setItem('lon-lang', b.dataset.lang); } catch {} location.reload(); }); });
arranca();
