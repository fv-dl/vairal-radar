// Prueba de horarios con sitios inventados, sin navegador:  node herramientas/fechas.mjs
// Cada caso fue un fallo de verdad. Los sitios son de mentira para que la prueba no caduque cuando se quita una feria de la guía
globalThis.location ??= { hostname: '', search: '' }; // horas.js mira la dirección de la página
const { estado, deDia, ponFestivos, diaDe } = await import(new URL('../app/horas.js', import.meta.url));
ponFestivos({ '2027-01-01': ['Año Nuevo'], '2027-01-06': ['Reyes'] });
const cada = h => Array(7).fill(h), en = (p, cuando) => { const [f, h] = cuando.split('T'), [H, M] = h.split(':'); return estado(p, { f, min: H * 60 + +M, dia: diaDe(f) }); };
let mal = 0; const di = (que, hay, si) => { const ok = JSON.stringify(hay) === JSON.stringify(si); if (!ok) { mal++; console.log(`MAL ${que}: sale ${JSON.stringify(hay)} y debía ser ${JSON.stringify(si)}`); } };
// una feria que acaba el 5 de enero: ni ese horario después, ni antes de empezar
const feria = { k: 'spot', h: cada('10:00-20:00'), de: '2026-12-20', un: '2027-01-05' };
di('feria, último día', deDia(feria, '2027-01-05'), '10:00-20:00'); di('feria acabada', deDia(feria, '2027-01-06'), 'cerrado'); di('feria sin empezar', deDia(feria, '2026-12-19'), 'cerrado'); di('feria acabada, estado', en(feria, '2027-01-06T12:00').e, 'cerrado');
// solo se saben los días especiales, sin semana normal
const suelto = { k: 'spot', hx: { '2026-12-31': '11:00-17:30', '2027-01-01': 'cerrado', '2027-01-02': '10:00-22:00' } }, S = en(suelto, '2026-12-31T14:00');
di('día especial sin semana', [S.e, S.hasta], ['abierto', '17:30']); di('día especial cerrado', en(suelto, '2027-01-01T12:00').e, 'cerrado'); di('día especial cerrado, cuándo abre', en(suelto, '2027-01-01T12:00').abre, '10:00'); di('día sin saber', en(suelto, '2027-01-12T12:00').e, 'nose');
// una noche que cierra a la 01:30 y al día siguiente abre las 24 horas: no cierra
const noche = { k: 'food', h: cada('07:00-01:30') }; noche.h[diaDe('2027-01-15')] = '00:00-24:00';
di('la víspera de un día entero', en(noche, '2027-01-14T22:00').hasta === '01:30', false); di('pasada la medianoche', en(noche, '2027-01-15T00:30').hasta === '01:30', false); di('una noche normal', en(noche, '2027-01-12T23:00').hasta, '01:30'); di('una noche normal, ya de madrugada', en(noche, '2027-01-13T00:30').hasta, '01:30');
// en los festivos grandes las tiendas no se dan por abiertas
di('tienda en Año Nuevo', en({ k: 'shop', h: cada('10:00-20:00') }, '2027-01-01T12:00').e, 'nose'); di('siempre abierto', en({ k: 'spot', h: cada('00:00-24:00') }, '2027-01-01T12:00').e, 'siempre'); di('sin horario', en({ k: 'food' }, '2027-01-13T12:00').e, 'nose');
console.log(mal ? `Fallos: ${mal}` : 'Todo bien'); process.exit(mal ? 1 : 0);
