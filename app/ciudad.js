// La ciudad y el idioma. Lo que cambia de una ciudad a otra sale de aquí, de londres.js y de sus datos.
const lee = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, dir = new URLSearchParams(globalThis.location?.search);
// ---------- idioma: 0 español, 1 croata, 2 inglés. Cada texto de la app es una lista en este orden ----------
export const LENGUAS = [['es', 'Español', 'es-ES'], ['hr', 'Hrvatski', 'hr-HR'], ['en', 'English', 'en-GB']];
const delMovil = () => { const l = (navigator.language || '').toLowerCase(); return /^(hr|bs|sr)/.test(l) ? 'hr' : /^(es|ca|gl|eu)/.test(l) ? 'es' : 'en'; };
const volvemos = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward' && !!dir.get('lang') && !!lee('lon-lang'), pidL = volvemos ? lee('lon-lang') : dir.get('lang'); /* al volver atrás manda el último idioma elegido, no el que traía aquella dirección */ if (LENGUAS.some(x => x[0] === pidL)) try { localStorage.setItem('lon-lang', pidL); } catch {} const guardada = LENGUAS.some(x => x[0] === pidL) ? pidL : lee('lon-lang'); export const lang = LENGUAS.some(x => x[0] === guardada) ? guardada : delMovil(), li = LENGUAS.findIndex(x => x[0] === lang), loc = LENGUAS[li][2]; if (volvemos && dir.get('lang') !== lang) { const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(history.state, '', u); }
export const hablaEn = l => { try { localStorage.setItem('lon-lang', l); } catch {} const u = new URL(location.href); if (u.searchParams.has('lang') || lee('lon-lang') !== l) { u.searchParams.set('lang', l); history.replaceState(history.state, '', u); } location.reload(); };
// ---------- ciudades ----------
export const CIUDADES = { __proto__: null,
  madrid: { id: 'madrid', n: ['Madrid', 'Madrid', 'Madrid'], en: ['en Madrid', 'u Madridu', 'in Madrid'], tz: 'Europe/Madrid', ll: [40.4169, -3.7035], z: 'Sol', caja: [[38.6, -6.6], [42.3, -1.4]], mon: '€', datos: 'datos/madrid', cifras: 'datos/cifras-madrid.json', rasgos: 'datos/rasgos.json', preguntas: 'datos/preguntas', plano: 'plano/', pip: 'p', traje: 'chulapo', voz: 'es-ES', cierran: /-(01-01|01-06|12-25)$/, busca: 'Madrid' },
  londres: { id: 'londres', n: ['Londres', 'London', 'London'], en: ['en Londres', 'u Londonu', 'in London'], tz: 'Europe/London', ll: [51.5137, -0.1337], z: 'Soho', caja: [[50, -3], [53, 2]], mon: '£', datos: 'datos/londres', rasgos: 'datos/rasgos-londres.json', preguntas: 'datos/preguntas-londres', plano: 'plano/londres/', pip: 'l', traje: 'chaqueta', voz: 'en-GB', cierran: /-(01-01|12-25|12-26)$/, busca: 'London' },
};
// La del enlace, la elegida o, la primera vez, la del reloj del móvil. No se pide la ubicación para esto
const zona = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } }, pedida = dir.get('ciudad') || globalThis.history?.state?.c, puesta = lee('vr-ciudad');
const cual = CIUDADES[pedida] ? pedida : CIUDADES[puesta] ? puesta : zona() === 'Europe/London' ? 'londres' : 'madrid';
if (CIUDADES[pedida] && pedida !== puesta) try { localStorage.setItem('vr-ciudad', pedida); } catch {}
export const CIU = CIUDADES[cual], LON = cual === 'londres', nom = CIU.n[li], TITULO = 'vAIral Radar ' + nom;
export const vaA = id => { if (!CIUDADES[id] || id === cual) return; try { localStorage.setItem('vr-ciudad', id); } catch {} location.href = location.pathname + '?ciudad=' + id + (lee('lon-lang') === lang ? '' : '&lang=' + lang); };
// La dirección de esta página para compartir: siempre dice la ciudad
const PUB = 'https://fv-dl.github.io/vairal-radar/'; // dentro de la app de iOS la dirección propia no la abre nadie
export const base = () => (/^https?:$/.test(location.protocol) ? location.origin + location.pathname : PUB) + '?ciudad=' + cual;
// Lo guardado de cada ciudad va aparte; el idioma y los permisos, no
export const llave = k => LON ? k + '-lon' : k;
export const euros = n => CIU.mon.repeat(n);
// Horas de diferencia con el meridiano ese día, con el cambio de hora
export const desfase = d => +(new Intl.DateTimeFormat('en', { timeZone: CIU.tz, timeZoneName: 'shortOffset' }).formatToParts(d).find(x => x.type === 'timeZoneName').value.match(/[+-]\d+/)?.[0] ?? 0);
