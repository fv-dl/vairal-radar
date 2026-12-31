// El motor que entiende y aprende. Funciona entero en el móvil: ni la frase ni los gustos salen de él.
// Entiende: cada palabra es un punto de 96 números, en español, en croata y en inglés, en el mismo espacio. Una red pequeña y las veinte frases más parecidas del entrenamiento dicen qué se busca.
// Aprende: cada sitio tiene hasta 48 rasgos (tranquilo, castizo, con vistas...). Lo que guardáis, puntuáis y abrís inclina los vuestros, y con el tiempo se va olvidando.
// Vectores de partida: ConceptNet Numberbatch, CC BY-SA 4.0 (ver app/voz/LICENCIA.txt)
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', AB = 'abcdefghijklmnopqrstuvwxyz', CARP = new URL('./voz/', import.meta.url);
const llano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
// Lo que cambia de un idioma a otro va por posición: español, croata e inglés
const VOZ = ['es', 'hr', 'en'];
const NEG = ['sin no nada ni menos excepto tampoco evitar nunca odio aburre cansado cansada harto harta', 'bez ne nije nema ni nikako osim necu nemoj nemojte nista mrzim dosta nisam nismo nisu', 'no not nor never none nothing nobody nowhere neither without except avoid avoiding hate hates dislike dislikes less skip hardly minus'].map(x => new Set(x.split(' ')));
const CORTE = /[,.;:!?]| pero | ali | sino | nego | y que | i da /, CORTES = [CORTE, CORTE, /[,.;:!?]| but | though | although | instead | because | just | only | and (?=an? |the |some |good |great |nice |with |i |we |lots ) */];
// El inglés pega el «no» al verbo (don't), lo pone detrás (sugar free) o lo dice sin decirlo (sick of, too tired to walk), y gasta muchas palabras que no dicen nada: se arregla antes de mirarlas
const MUDAS = new Set('the an of to in on at by for from with and or as is are am be been being was were it its this that these those there here we you he she they them us me my our your his her their do does did doing done can could will would shall should may might must have has had having so if than then'.split(' '));
const INGLES = [[/[\u2018\u2019\u02bc`\u00b4]/g, "'"], [/\b(why |how come )?(do|does|is|are|can|could)n'?t (there|we|you)\b|\bwhy not\b/g, ' '], [/\b(ca|wo|do|does|did|is|are|was|were|has|have|had|would|should|could|ai)n'?t\b|\bcannot\b/g, ' not '], [/'(s|m|re|ve|ll|d)\b/g, ' '],
  // veces que un «no» no quita nada: nothing beats, never tried, can't find, don't mind
  [/\bnot +(mind|only|just|wait|sure|stop\w*)\b|\bno (idea|matter|problem)\b|\bnot +know (what|where|how|which|who)\b|\bnothing (but|beats|like|better than)\b|\b(not|never) +(ever +|yet +)?(tried|had|done|find|decide|think of)\b/g, ' '], [/\b(not|never) +(ever +)?been\b/g, ' first time '], [/\bnot +bad\b/g, ' good '], [/\b((no|not) +(more|less|later) than|less than)\b/g, ' under '], [/\bfor less\b/g, ' cheap '], [/\bnot +(too |very |so |that )?far (from|away)\b/g, ' near '],
  // el dinero y el tiempo
  [/\b(money|price|cost) +(is +|does +)?(no object|not +matter)\b|\bnot +care +(about +)?(the +)?(price|cost|money)\b/g, ' luxury '], [/\b(not +((too|very|so|that|really|overly) +)?|too +)(expensive|pricey|pricy|costly)\b|\b(not|without) +(want +to +)?(spend\w*|pay\w*|cost\w*) +(too +)?(much|a lot|a fortune|loads|anything)\b|\b(not|without) +break\w* +the bank\b|\b(no|not +(have +|got +)*(much|any|enough|a lot of)) +(money|cash|budget)\b/g, ' cheap '], [/\b(no|not +(have +|got +)*(much|any|enough|a lot of)) +time\b/g, ' quick '],
  // lo que sobra o cansa también es un «no»
  [/\b(anything|anywhere|everything|all) but\b/g, ' not '], [/\b(tired|sick|bored|fed up|enough|instead|free|allergic|alergic) (of|with|from|to)\b/g, ' $1 not '], [/\b(away|far|apart|escape|escaping|other|rather) (from|than|the)\b/g, ' not '], [/\b(not +)?too +(noisy|loud|crowded|busy|touristy|posh|fancy|spicy|sweet|big|modern)\b/g, ' not $2 '], [/\btoo (much|many)\b/g, ' not '], [/\btoo (\w+) (to|for)\b/g, ' too $1 not '], [/\bnon[- ](\w+)|\bun(touristy|crowded|pretentious|fussy)\b/g, ' not $1$2, '],
  [/\b(\w+)-free\b|\b(gluten|sugar|dairy|lactose|alcohol|smoke|meat|nut|wheat|egg|child|kid|stress|hassle|crowd|tourist|phone|guilt|queue) free\b/g, ' without $1$2, '], [/\b(i|we|you|really|might) fancy\b|\b(i|we|you|they) +not +fancy\b/g, (_, a, b) => a ? ' want ' : ' not want ']];
// palabras de la frase, y si van negadas
export function fichas(s, li) { const R = []; s = llano(s); if (li === 2) s = INGLES.reduce((x, [a, b]) => x.replace(a, b), s); for (const tr of ` ${s} `.split(CORTES[li])) { let n = 0; for (const w of tr.match(/[a-z0-9]{2,}/g) || []) { if (li === 2 && MUDAS.has(w)) continue; if (NEG[li].has(w)) { n = 4; R.push([w, 0]); continue; } R.push([w, n > 0 ? 1 : 0]); n--; } } return R; }
const sig = x => 1 / (1 + Math.exp(-x));
export function creaMente(lee) {
  let red = null; const VO = [null, null, null], pide = {}; const una = (k, f) => pide[k] ||= f().catch(e => { delete pide[k]; throw e; });
  const carga = li => Promise.all([una('red', async () => { const [M, B] = await Promise.all([lee('red.json', 1), lee('red.bin')]), T = {}; for (const k in M.t) { const [o, [a, b = 1], e] = M.t[k]; T[k] = k === 'F' ? { q: new Int8Array(B, o, a * b), n: a, e } : Float32Array.from(new Int8Array(B, o, a * b), x => x * e); } red = { ...M, T, par: new Uint8Array(B, M.pares[0], M.pares[1]) }; }),
    una('v' + li, async () => { const n = VOZ[li], [t, b] = await Promise.all([lee(n + '.txt', 2), lee(n + '.bin')]), K = t.split(' '), ix = new Map(K.map((k, i) => [k, i])), fr = new Uint8Array(b, 0, K.length), pre = new Map(), or = K.map((_, i) => i).sort((a, b) => fr[a] - fr[b] || a - b); for (const i of or) for (let m = 4; m < Math.min(K[i].length, 9); m++) { const p = K[i].slice(0, m), L = pre.get(p); L ? L.length < 12 && L.push(i) : pre.set(p, [i]); } VO[li] = { K, ix, fr, pre, q: new Int8Array(b, K.length) }; })]);
  // la palabra, o la más parecida: una letra de más, de menos o cambiada, o la misma raíz
  function halla(w, li) { const { K, ix, fr, pre } = VO[li]; if (ix.has(w)) return ix.get(w); if (w.length < 4 || /^\d+$/.test(w)) return -1; let P = -1;
    for (let n = Math.min(w.length, 8); n > 3 && n >= w.length - 3 && P < 0; n--) P = (pre.get(w.slice(0, n)) || []).find(i => Math.abs(K[i].length - w.length) < 4) ?? -1; if (P >= 0 && w.length < 6) return P;
    let m = -1; const ve = c => { const i = ix.get(c); if (i !== undefined && fr[i] < 209 && (m < 0 || fr[i] < fr[m])) m = i; }; for (let i = 1; i <= w.length; i++) { ve(w.slice(0, i) + w.slice(i + 1)); if (i < w.length - 1) ve(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)); for (const c of AB) { ve(w.slice(0, i) + c + w.slice(i + 1)); ve(w.slice(0, i) + c + w.slice(i)); } } return P >= 0 && m < 0 ? P : m; }
  function piensa(s, li) { if (!red || !VO[li]) return null; const { d, n: N, rasgos: K, tipos: TI } = red, nk = K.length, X = [], V = VO[li], dudas = [];
    for (const [w, neg] of fichas(s, li)) { if (X.length >= N) break; const i = halla(w, li); if (i < 0) { dudas.push(w); continue; } const x = new Float32Array(d + 3), o = i * d; let m = 0; for (let j = 0; j < d; j++) { const v = V.q[o + j]; x[j] = v; m += v * v; } m = Math.sqrt(m) + 1e-9; for (let j = 0; j < d; j++) x[j] /= m; x[d] = V.fr[i] / 255; x[d + 1 + neg] = 1; X.push(x); } if (!X.length) return null;
    const [Z, e0] = mira(X);
    // En inglés lo negado se mira también aparte: lo que pediría eso solo («meat» en «no meat») baja en lo que se quiere y sube en lo que no
    if (li === 2) { const Y = X.filter(x => x[d + 2]).map(x => { x = x.slice(); x[d + 1] = 1; x[d + 2] = 0; return x; }); if (Y.length) { const [y] = mira(Y); for (let k = 0; k < nk; k++) { const e = Math.max(0, y[k] - 0.15) / 0.85 * 0.7; Z[k] *= 1 - e; Z[nk + k] = Math.max(Z[nk + k], e); } } }
    return { si: Z.subarray(0, nk), no: Z.subarray(nk, 2 * nk), ti: Z.subarray(2 * nk), K, TI, cerca: e0, dudas, n: X.length }; }
  // de las palabras a lo que se pide, lo que no y la clase de sitio, todo seguido
  function mira(X) { const { d, H, T } = red, no = red.rasgos.length * 2 + red.tipos.length;
    // la red
    const me = new Float32Array(H), mx = new Float32Array(H).fill(-1), sal = new Float32Array(no); let sa = 0; for (const x of X) { let a = 0; for (let j = 0; j < d + 3; j++) a += x[j] * T.a[j]; a = Math.exp(Math.max(-4, Math.min(4, a))); sa += a; for (let h = 0; h < H; h++) { let z = T.b[h]; for (let j = 0; j < d + 3; j++) z += x[j] * T.W[j * H + h]; z = Math.tanh(z); me[h] += z * a; if (z > mx[h]) mx[h] = z; } for (let k = 0; k < no; k++) { let z = 0; for (let j = 0; j < d + 3; j++) z += x[j] * T.S[j * no + k]; sal[k] += z * a; } }
    const oc = new Float32Array(H); for (let h = 0; h < H; h++) { let z = T.c[h]; for (let j = 0; j < H; j++) z += me[j] / (sa + 0.5) * T.U[j * H + h] + mx[j] * T.U[(H + j) * H + h]; oc[h] = Math.max(0, z); } const Z = new Float32Array(no); for (let k = 0; k < no; k++) { let z = T.o[k] + sal[k] / (sa + 0.5) * 3; for (let h = 0; h < H; h++) z += oc[h] * T.O[h * no + k]; Z[k] = sig(z) / 2; }
    // las frases que más se parecen
    const v = new Float32Array(d); for (const x of X) { const w = (0.15 + x[d]) * (1 - 0.8 * x[d + 2]); for (let j = 0; j < d; j++) v[j] += x[j] * w; } let m = 0; for (const y of v) m += y * y; m = Math.sqrt(m) + 1e-9; const F = T.F, S = []; for (let i = 0; i < F.n; i++) { let z = 0; for (let j = 0, o = i * d; j < d; j++) z += F.q[o + j] * v[j]; S.push([z * F.e / m, i]); } S.sort((a, b) => b[0] - a[0]); const Q = S.slice(0, 20), e0 = Q[0][0]; let sw = 0; const w = Q.map(([z]) => { const y = Math.exp(14 * (z - e0)); sw += y; return y; });
    Q.forEach(([, i], j) => { for (let k = red.ini[i]; k < red.ini[i + 1]; k++) { const c = red.par[2 * k]; Z[c] += w[j] / sw * (red.par[2 * k + 1] / 3) / 2; } });
    return [Z, e0]; }
  return { carga, piensa, conoce: (w, li) => !!VO[li]?.ix.has(w), get listo() { return !!red; } };
}
// Cuánto encaja un sitio con lo entendido. Q: rasgos del sitio, de 0 a 1
export function encaja(E, Q, tipo) { if (!E.v) { const a = E.si.map(x => x > 0.12 ? x : 0), b = E.no.map(x => x > 0.25 ? x : 0), n = Math.max(Math.hypot(...a), 0.3), c = Math.max(...E.ti, 0.35); E.v = { w: a.map((x, i) => (x - 0.7 * b[i]) / n), t: Object.fromEntries(E.TI.map((x, i) => [x, 0.55 * E.ti[i] / c])) }; } let s = E.v.t[tipo] || 0; if (Q) for (let i = 0; i < Q.length; i++) s += E.v.w[i] * Q[i]; return s; }
export const abreRasgos = J => { const n = J.rasgos.length, R = new Map(); for (const id in J.r) { const v = new Float32Array(n), s = J.r[id]; for (let i = 0; i < s.length; i += 2) v[AZ.indexOf(s[i])] = +s[i + 1] / 3; R.set(id, v); } return R; };
export const deRed = async (n, como) => { const r = await fetch(new URL(n, CARP)); if (!r.ok) throw new Error(n); return como === 1 ? r.json() : como ? r.text() : r.arrayBuffer(); };
// Lo que contaron en el cuestionario, dicho en rasgos
const DICHO = { pareja: { romantico: 2, acogedor: 1 }, amigos: { grupo: 2, animado: 2 }, ninos: { ninos: 3 }, solo: { solo: 2, tranquilo: 1 }, cafes: { cafe: 3, acogedor: 1 }, dulces: { dulce: 3 }, comer: { contundente: 1, carne: 1 }, copas: { coctel: 2, noche: 2, vino: 1 }, ropa: { moda: 3 }, zapatos: { moda: 2 }, relojes: { coleccion: 1, lujo: 1 }, belleza: { regalo: 1, bonito: 1 }, friki: { friki: 3, coleccion: 1 }, regalos: { regalo: 2, artesano: 1 }, museos: { arte: 3, aprender: 1 }, fotos: { vistas: 3, bonito: 1 }, unico: { raro: 2, wow: 2 }, siglo: { historia: 3, castizo: 2 }, escondido: { secreto: 3 }, lujo: { lujo: 2, elegante: 3 }, nuevo: { moderno: 2 }, barato: { barato: 3 }, capricho: { lujo: 2, elegante: 1 } };
const RIVAL = ['lujo barato', 'tranquilo animado', 'moderno castizo', 'rapido largo', 'manana noche', 'grupo solo', 'relax aventura'].map(x => x.split(' ')); // no se dicen los dos a la vez
const VIDA = 45; // días en que un gusto pierde la mitad
export function creaCerebro({ li, D, hoy, mem, guarda, FAV, VIS, VAL, pf, nombres, lee = deRed }) {
  const M = creaMente(lee); let R = new Map(), K = [], med, des, U = null, G = { m: {}, n: 0, f: '' }; const g0 = mem?.(); if (g0 && typeof g0 === 'object' && g0.m && typeof g0.m === 'object') { G.f = /^\d{4}-\d\d-\d\d$/.test(g0.f) ? g0.f : ''; G.n = Math.min(400, Math.max(0, +g0.n || 0)); for (const k in g0.m) if (Number.isFinite(+g0.m[k])) G.m[k] = Math.max(-9, Math.min(9, +g0.m[k])); }
  const dias = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / 864e5) || 0, zDe = new Map(), z = id => { let v = zDe.get(id); if (v === undefined) { const x = R.get(id); zDe.set(id, v = x ? x.map((y, i) => Math.max(-1.5, Math.min(2.5, (y - med[i]) / des[i]))) : null); } return v; };
  function abre(J) { K = J.rasgos; R = abreRasgos(J); const n = R.size || 1; med = new Float32Array(K.length); des = new Float32Array(K.length); for (const v of R.values()) v.forEach((x, i) => { med[i] += x / n; }); for (const v of R.values()) v.forEach((x, i) => { des[i] += (x - med[i]) ** 2 / n; }); des = des.map(x => Math.sqrt(x) + 0.12); zDe.clear(); U = null; }
  // los gustos de ahora: guardados, notas, cuestionario y lo que han ido tocando
  function gustos() { if (U) return U; const u = new Float32Array(K.length), ty = {}; let n = 0; const mas = (id, w) => { const v = z(id), p = D().find(p => p.id === id); if (!v || !p) return; v.forEach((x, i) => { u[i] += x * w; }); ty[p.t] = (ty[p.t] || 0) + w; n += Math.abs(w); }; for (const id of FAV) mas(id, 1); for (const id of VIS) mas(id, { 1: -1.6, 2: 0.4, 3: 1.6 }[VAL[id]] ?? 0.2);
    const f = pf?.(); if (f && !f.no) for (const o of [f.con, f.gusta, f.estilo, f.pr].flat()) if (DICHO[o]) { for (const k in DICHO[o]) { const i = K.indexOf(k); if (i >= 0) u[i] += DICHO[o][k] * 0.7; } n += 0.7; }
    const q = G.f ? 0.5 ** (dias(G.f, hoy()) / VIDA) : 1; for (const k in G.m) { const i = K.indexOf(k); if (i >= 0) u[i] += G.m[k] * q; } n += G.n * q; return U = { u, ty, m: Math.hypot(...u) || 1, c: 1 - Math.exp(-n / 2.5) }; }
  const toca = () => { U = null; };
  function apunta(f, n) { const h = hoy(), q = G.f ? 0.5 ** (dias(G.f, h) / VIDA) : 1; for (const k in G.m) { G.m[k] *= q; if (Math.abs(G.m[k]) < 0.05) delete G.m[k]; } f((k, x) => { G.m[k] = Math.max(-9, Math.min(9, (G.m[k] || 0) + x)); }); G.n = Math.min(400, G.n * q + n); G.f = h; toca(); guarda({ m: Object.fromEntries(Object.entries(G.m).map(([k, v]) => [k, +v.toFixed(2)])), n: +G.n.toFixed(2), f: h }); }
  // Lo que falta para que la mente esté lista. Si no hay red, se sigue sin ella
  let voz = null; const trae = () => voz ||= M.carga(li).then(() => true, () => { voz = null; return false; });
  const API = {
    abre, trae, toca, get lista() { return M.listo && !!voz; }, get hay() { return R.size > 0; },
    entiende(q) { try { return M.piensa(q, li); } catch { return null; } },
    conoce: w => M.conoce(w, li), encaja: (E, p) => encaja(E, R.get(p.id), p.t),
    // de más a menos encaje, y a igualdad, lo que diga la nota de fuera
    elige(E, L, nota = () => 0) { let mx = 0; const X = L.map(p => { const e = encaja(E, R.get(p.id), p.t); if (e > mx) mx = e; return [p, e]; }); return X.map(([p, e]) => { p.en = mx > 0 ? e / mx : 0; return [p, p.en * 100 + nota(p)]; }).sort((a, b) => b[1] - a[1]).map(x => x[0]); },
    gusto(p) { if (!R.size) return 0; const { u, ty, m, c } = gustos(), v = z(p.id); if (!v || c < 0.02) return 0; let s = 0, n = 0; v.forEach((x, i) => { s += x * u[i]; n += x * x; }); return Math.max(-24, Math.min(24, (34 * s / (m * (Math.sqrt(n) || 1)) + 5 * Math.tanh((ty[p.t] || 0) / 2)) * c)); },
    // por qué se propone: los dos rasgos que más suman
    porque(p) { if (!R.size) return []; const { u, c } = gustos(), v = z(p.id), x = R.get(p.id); if (!v || c < 0.15) return []; return [...v].map((y, i) => [y * u[i], i]).filter(([s, i]) => s > 0.8 && u[i] > 0 && x[i] > 0.6).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => nombres[K[i]]).filter(Boolean); },
    // lo entendido, en palabras
    dicho(E) { const op = (V, i) => RIVAL.some(([a, b]) => (E.K[i] === a && V[E.K.indexOf(b)] >= V[i]) || (E.K[i] === b && V[E.K.indexOf(a)] > V[i])), f = (V, m) => [...V].map((x, i) => [x, i]).filter(x => x[0] > m && !op(V, x[1])).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => nombres[E.K[i]]).filter(Boolean); return { si: f(E.si, 0.3), no: f(E.no, 0.4) }; },
    parecido(a, b) { const x = z(a.id), y = z(b.id); if (!x || !y) return 0; let s = 0, n = 0, m = 0; for (let i = 0; i < x.length; i++) { s += x[i] * y[i]; n += x[i] ** 2; m += y[i] ** 2; } return s / (Math.sqrt(n * m) || 1); },
    aprende(p, w) { const v = R.get(p.id) && z(p.id); if (v) apunta(mas => v.forEach((x, i) => { if (Math.abs(x) > 0.7) mas(K[i], x * w); }), Math.abs(w)); },
    escucha(E) { apunta(mas => { E.K.forEach((k, i) => { if (E.si[i] > 0.3) mas(k, E.si[i] * 0.5); if (E.no[i] > 0.4) mas(k, -E.no[i] * 0.5); }); }, 0.3); },
    olvida() { G = { m: {}, n: 0, f: '' }; toca(); guarda(null); },
    rasgo: (p, k) => R.get(p.id)?.[K.indexOf(k)] || 0, resumen: () => { if (!R.size) return []; const { u, c } = gustos(); return c < 0.15 ? [] : [...u].map((x, i) => [x, i]).filter(x => x[0] > 0.9).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, i]) => nombres[K[i]]).filter(Boolean); },
  }; return API;
}
