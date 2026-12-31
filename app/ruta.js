// Monta una ruta a pie: prueba muchas combinaciones y se queda con la que junta más sitios virales, abiertos a la hora de llegar y cerca entre sí
import { estado, masDias, diaDe } from './horas.js';
const R0 = Math.PI / 180, metros = (a, b) => Math.hypot((b[1] - a[1]) * R0 * Math.cos((a[0] + b[0]) / 2 * R0), (b[0] - a[0]) * R0) * 6371000;
export const MIN = { restaurante: 70, asiatico: 60, espanola: 60, pizza: 50, hamburguesa: 45, cafe: 35, brunch: 50, matcha: 25, pasteleria: 20, helado: 15, callejera: 20, copas: 50, mercado: 35, centro: 45, museo: 75, experiencia: 60, evento: 40, parque: 30, fotos: 15, mirador: 20, secreto: 15 };
const COMIDA = ['restaurante', 'asiatico', 'espanola', 'pizza', 'hamburguesa'], VER = ['fotos', 'mirador', 'secreto', 'parque'];
export const queda = p => MIN[p.t] || 20, viaje = m => m < 2600 ? Math.max(1, Math.round(m * 1.25 / 78)) : Math.round(12 + m / 400), aPie = m => m < 2600;
export const momentoEn = (A, min) => { const d = Math.floor(min / 1440); return { f: d ? masDias(A.f, d) : A.f, min: ((min % 1440) + 1440) % 1440, dia: diaDe(d ? masDias(A.f, d) : A.f) }; };

// o: { D, ll, A, temas, n, total, tope, orden, primero, corto, barrio, centro: { n, ll }, gusto(p), pref, pr, fav, vis, fuera, no(p), vale(p, tema), punt(p, tema), justo(p, tema), azar }
export function arma(o) {
  const { D, ll, A, temas, n } = o, memo = new Map();
  const est = (p, min) => { min = Math.floor(min); const k = p.id + '|' + min; let e = memo.get(k); if (!e) memo.set(k, e = estado(p, momentoEn(A, min))); return e; };
  const val = p => (p.v ? 4 : 0) + ((p.esp?.[0] ?? 1) - 1) * 4 + (p.tk ? 2 : 0) + (p.sp ? 3 : 0) + (p.nv ? 2.5 : 0) + (o.fav.has(p.id) ? 4 : 0) + (p.lp ? -1 : 0) - (o.antes?.has(p.id) ? 5 : 0) + (o.pref || []).reduce((s, e) => s + (p.et?.includes(e) ? 6 : 0), 0) + (o.pr?.length ? (o.pr.includes(p.pr) ? 3 : p.pr ? -7 : -2) : 0) + (o.gusto ? Math.max(-60, Math.min(10, o.gusto(p) * 0.6)) : 0) + (Math.random() * (o.azar || 3));
  const cen = o.centro, enB = o.barrio && !cen ? D.filter(p => p.b === o.barrio) : [], ini = cen ? cen.ll : enB.length ? [enB.reduce((s, p) => s + p.ll[0], 0) / enB.length, enB.reduce((s, p) => s + p.ll[1], 0) / enB.length] : ll, sale = (cen ? metros(ll, ini) > 350 : enB.length && metros(ll, ini) > 700) ? ini : ll, viene = sale === ll ? 0 : viaje(metros(ll, sale)), T0 = A.min + (o.luego ? 0 : viene);
  const falta = [], parecidos = [], S = [], pool = D.filter(p => !o.vis.has(p.id) && !o.no?.(p) && !(p.z && metros(sale, p.ll) > 6000)), libre = pool.filter(p => !o.fuera.has(p.id));
  const vaB = p => o.justoP ? o.justoP(p) : true;
  function algunaHora(p, desde = T0) { for (let m = desde; m <= Math.max(T0 + o.total, desde + 30); m += 30) { const e = est(p, m); if ((e.e === 'abierto' && e.q >= hueco(p)) || e.e === 'siempre' || (e.e === 'pronto' && e.q <= 25) || (e.e === 'nose' && VER.includes(p.t) && deDiaClaro(m))) return true; } return false; }
  // candidatos de un tema: primero los que lo cumplen todo en el barrio pedido, luego cada vez más lejos y al final lo más parecido
  const halla = (X, tm) => {
    const si = X.filter(p => algunaHora(p, tm.cena ? Math.max(T0, tm.cena) : T0)), J = si.filter(p => o.justo(p, tm)), a = (L, r) => L.filter(p => metros(ini, p.ll) < r); if (enB.length) { const B = J.filter(p => p.b === o.barrio); if (B.length) return { C: B, bien: true }; }
    for (const r of cen ? [600, 900, 1400, 2200, 4000, 9000] : o.corto ? [900, 1500, 3000] : [1500, 2600, 5000, 9000]) { const C = a(J, r); if (C.length > 2 || (C.length && r > (cen ? 1000 : 2000))) return { C, bien: true }; } if (J.length && tm.nombre) return { C: J, bien: true };
    const Z = o.alterna ? a(pool.filter(p => o.alterna(p, tm) && algunaHora(p, tm.cena || T0)), 5000) : []; if (Z.length) return { C: Z, bien: false }; // sin gluten o vegano: antes otra cocina que lo tenga
    const P = a(si, o.corto ? 3000 : 5000), B = P.filter(p => p.b === o.barrio); return { C: B.length ? B : P, bien: false };
  };
  for (const tm of temas) {
    let H = tm.nombre ? halla(D.filter(p => o.vale(p, tm)), tm) : halla(libre.filter(p => o.vale(p, tm)), tm); if (!H.bien && !tm.nombre && o.fuera.size) { const H2 = halla(pool.filter(p => o.vale(p, tm)), tm); if (H2.bien || !H.C.length) H = H2; }
    if (!H.C.length) { falta.push(tm); continue; } if (!H.bien) parecidos.push(tm);
    S.push({ tm, C: H.C.map(p => ({ p, v: val(p) + Math.min(18, (o.punt(p, tm) - 20) * 1.4) })).sort((a, b) => b.v - metros(ini, b.p.ll) / 220 - a.v + metros(ini, a.p.ll) / 220).slice(0, 36) }); }
  // huecos libres: sorpresas de Pip
  const extra = Math.max(0, n - S.length), usados = new Set(S.flatMap(s => s.C.slice(0, 1).map(c => c.p.t))), cerca = p => cen ? metros(ini, p.ll) < 700 : o.barrio ? p.b === o.barrio || metros(ini, p.ll) < 450 : metros(ini, p.ll) < (o.corto ? 900 : 1700);
  const segura = p => { for (let m = T0; m <= T0 + o.total; m += 30) { const e = est(p, m); if (!e.fest && (e.e === 'siempre' || e.e === 'abierto' && e.q >= hueco(p)) || e.e === 'nose' && VER.includes(p.t) && deDiaClaro(m)) return true; } return false; };
  if (extra) { const C0 = libre.filter(p => (p.esp?.[0] > 1 || p.v || p.sp || p.nv) && vaB(p) && cerca(p) && algunaHora(p)), Cs = C0.filter(segura), C = (temas.length || Cs.length >= extra * 2 ? Cs : C0) // lo que añade Pip por su cuenta, solo con el horario confirmado
    .map(p => ({ p, v: val(p) + Math.random() * 8 - (usados.has(p.t) ? 3 : 0) + (VER.includes(p.t) ? 2 : 0) - 2 })).sort((a, b) => b.v - metros(ini, b.p.ll) / 220 - a.v + metros(ini, a.p.ll) / 220).slice(0, 60); for (let i = 0; i < extra && C.length; i++) S.push({ tm: null, C }); }
  if (!S.length) return { R: [], falta, parecidos, fueraB: [] }; const N = S.length, fijo = S.findIndex(s => !s.tm), nT = fijo < 0 ? N : fijo, cierra = o.orden || temas.some(x => (x.cena && T0 < x.cena - 45) || (x.desde > 1000 && T0 < x.desde - 45)), iD = S.findIndex(s => s.tm?.desa); // tras la cena o el final pedido no se añade nada, salvo si se sale ya de noche
  let H = [{ q: sale, T: T0, u: 0, k: 0, L: [], s: 0 }], mejor = null;
  for (let paso = 0; paso < N; paso++) { const G = [];
    for (const h of H) for (let i = 0; i < N; i++) {
      if (h.u >> i & 1) continue; if (i > nT && !(h.u >> (i - 1) & 1)) continue; if (o.orden && i < nT && i > 0 && !(h.u >> (i - 1) & 1)) continue; if (i >= nT && nT && ((cierra && h.k === nT) || (o.primero && !h.k))) continue; const c = [], tm = S[i].tm, cita = tm?.cena || tm?.desde || 0; if (tm?.rep && S[i - 1]?.tm?.rep && !(h.u >> (i - 1) & 1)) continue;
      for (const { p, v } of S[i].C) { if (h.L.some(x => x.p === p)) continue; const m = metros(h.q, p.ll), dur = viaje(m); let llega = h.T + dur, ex = iD >= 0 && i !== iD && !(h.u >> iD & 1) ? -20 : 0; if (cita && llega < cita) { const w = cita - llega; if (w > 80 && (o.orden ? h.k < i : h.k < nT - 1)) continue; ex -= w / 15; llega = cita; } if (tm?.desde && !tm.cena && tm.desde < 900) ex -= Math.max(0, llega - 915) / 4; if (tm?.tienda || tm?.rep) ex -= h.L.filter(x => x.p.t === p.t).length * 4; if (tm?.cena) ex -= Math.max(0, llega - tm.cena - (tm.fija ? 10 : 45)) / 2; let e = est(p, llega); if (e.e === 'pronto' && e.q <= 25) { llega += e.q; ex -= 2; } else if (e.e === 'abierto' ? e.q < hueco(p) : e.e === 'nose' ? !(VER.includes(p.t) && deDiaClaro(llega)) && !e.fest : e.e !== 'siempre') continue; if (e.e === 'nose') ex -= 4; if (e.fest) ex -= 7;
        const u = h.L.at(-1)?.p, hh = (llega / 60) % 24; if (u && u.t === p.t) ex -= tm ? 1 : 6; if (COMIDA.includes(p.t)) { ex -= (hh >= 13 && hh < 16) || hh >= 20 || hh < 1 ? 0 : tm ? 5 : 14; if (h.L.some(x => COMIDA.includes(x.p.t))) ex -= 9; } if (p.t === 'copas' && hh < 17 && hh > 5) ex -= tm ? 5 : 14; if (u && u.k === 'food' && p.k === 'food') ex -= 4; if (p.t === 'mirador' && hh >= 16.5 && hh < 19) ex += 3; if (!tm && h.L.filter(x => x.p.k === p.k).length > 1) ex -= 4;
        c.push({ p, llega, m, s: v + ex - Math.min(tm ? 28 : 99, m * (o.corto ? 0.017 : 0.009) + (m > 2600 ? 8 : 0)), i }); }
      c.sort((a, b) => b.s - a.s); for (const x of c.slice(0, 7)) { const fin = x.llega + queda(x.p); if (fin - T0 > o.total + 45 && !tm) continue; if (o.tope && fin > o.tope + 20) continue; G.push({ q: x.p.ll, T: fin, u: h.u | 1 << i, k: h.k + (tm ? 1 : 0), L: [...h.L, { p: x.p, llega: x.llega, m: x.m, i, tm }], s: h.s + x.s + (tm ? 30 : 6) }); } }
    if (!G.length) break; G.sort((a, b) => b.s - a.s); const pesa = g => g.k * 200 + g.s; for (const g of G) if (!mejor || pesa(g) > pesa(mejor)) mejor = g; const ya = new Set(); H = G.filter(g => !(nT && g.k === nT && nT < N && cierra)).filter(g => { const k = g.L.map(x => x.p.id).sort().join() + g.L.at(-1).p.id; return !ya.has(k) && ya.add(k); }); if (H.length > 90) H = [...new Set([...H.slice(0, 80), ...[...H].sort((a, b) => pesa(b) - pesa(a)).slice(0, 20)])]; if (!H.length) break; }
  if (!mejor) return { R: [], falta: [...falta, ...S.filter(s => s.tm).map(s => s.tm)], parecidos: [], fueraB: [] };
  S.forEach((s, i) => { if (s.tm && !(mejor.u >> i & 1)) falta.push(s.tm); }); for (let i = falta.length; i--;) if (falta[i].rep) falta.splice(i, 1); return { R: mejor.L, falta, parecidos: parecidos.filter(t => mejor.L.some(x => x.tm === t)), fueraB: cen ? mejor.L.filter(x => x.tm && metros(ini, x.p.ll) > 1500).map(x => x.tm) : o.barrio ? mejor.L.filter(x => x.tm && x.p.b !== o.barrio).map(x => x.tm) : [], sale, T0, viene, fin: mejor.T };
}
const deDiaClaro = m => m % 1440 >= 480 && m % 1440 < 1290;
// Minutos que tienen que quedar antes del cierre para que merezca la pena entrar
export const hueco = p => COMIDA.includes(p.t) || ['museo', 'experiencia', 'brunch'].includes(p.t) ? 45 : Math.min(25, queda(p));
// Vuelve a contar horas y metros después de cambiar una parada. La cena espera a su hora
export function cuenta(R, ll, T0, A) { let q = ll, T = T0; for (const x of R) { x.m = metros(q, x.p.ll); let y = T + viaje(x.m); if (x.tm?.cena || x.tm?.desde) y = Math.max(y, x.tm.cena || x.tm.desde); if (A) { const e = estado(x.p, momentoEn(A, y)); if (e.e === 'pronto' && e.q <= 30) y += e.q; } x.llega = y; T = y + queda(x.p); q = x.p.ll; } return T; }
