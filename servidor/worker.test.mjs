// Pruebas del servicio de votos. No hace falta instalar nada: node --test servidor/worker.test.mjs
// La base de datos es SQLite de verdad (node:sqlite); solo se imita el envoltorio de Cloudflare.
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomInt } from 'node:crypto';
import servicio, { Urna } from './worker.js';

const APP = 'https://fv-dl.github.io', HORA = 3600e3, DIA = 24 * HORA, INICIO = Date.UTC(2027, 0, 13, 9, 10);
const SITIOS = ['bar-uno', 'bar-dos', 'cafe-tres', ...Array.from({ length: 300 }, (_, i) => 'sitio-' + i)];
const telefono = () => randomBytes(16).toString('hex');
let mundo;

// Una nube de mentira con un solo objeto. reinicia() es lo que hace Cloudflare al dormirlo: la memoria se pierde y el disco no
function crea(variables = {}) {
  const db = new DatabaseSync(':memory:'), m = { db, alarma: null, pedidas: 0, ids: () => Response.json(SITIOS), rompe: null };
  const ctx = {
    storage: {
      sql: { exec(orden, ...v) { if (m.rompe?.(orden)) throw new Error('disk I/O error: detalle interno'); const filas = db.prepare(orden).all(...v); return { toArray: () => filas }; } },
      transactionSync(f) { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
      async setAlarm(t) { m.alarma = t; }
    }
  };
  m.reinicia = () => { m.urna = new Urna(ctx, m.env); };
  const urnas = { idFromName: n => n, get: () => ({ fetch: (u, o) => m.urna.fetch(new Request(u, o)) }), jurisdiction: z => { assert.equal(z, 'eu'); return urnas; } };
  m.env = { URNA: urnas, ...variables };
  m.reinicia();
  return m;
}
beforeEach(() => {
  mock.restoreAll(); mock.timers.reset(); mock.timers.enable({ apis: ['Date'], now: INICIO });
  mock.method(console, 'error', () => { });
  mundo = crea();
  globalThis.fetch = async u => { assert.equal(String(u), 'https://fv-dl.github.io/vairal-radar/datos/ids.json'); mundo.pedidas++; return mundo.ids(); };
});

const pide = (ruta, opciones = {}) => servicio.fetch(new Request('https://votos.ejemplo' + ruta, { duplex: 'half', ...opciones }), mundo.env);
const manda = (ruta, datos, { ip = '203.0.113.5', origen = APP, tipo = 'application/json', cabeceras = {} } = {}) => pide(ruta, {
  method: 'POST', body: typeof datos === 'string' || datos instanceof ReadableStream || datos instanceof Uint8Array ? datos : JSON.stringify(datos),
  headers: { ...(origen && { Origin: origen }), ...(tipo && { 'Content-Type': tipo }), 'CF-Connecting-IP': ip, ...cabeceras }
});
const vota = (id, voto, quien, mas) => manda('/v1/voto', { id, voto, quien }, mas);
const lista = async () => (await (await pide('/v1/votos')).json()).s;
const otraIp = () => [randomInt(1, 223), randomInt(256), randomInt(256), randomInt(1, 255)].join('.');
async function es(respuesta, estado, cuerpo) {
  const r = await respuesta, t = await r.text();
  assert.equal(r.status, estado, t); assert.deepEqual(JSON.parse(t), cuerpo); return r;
}
// Los totales publicados tienen que ser siempre los votos guardados, contados uno a uno
async function cuadra() {
  const contados = Object.fromEntries(mundo.db.prepare('SELECT sitio, sum(voto = 1) si, sum(voto = -1) no FROM votos GROUP BY sitio ORDER BY sitio').all().map(f => [f.sitio, [f.si, f.no]]));
  assert.deepEqual(await lista(), contados);
  mundo.reinicia(); assert.deepEqual(await lista(), contados, 'tras reiniciar');
}

test('lista vacía, con caché de un minuto y etiqueta', async () => {
  const r = await es(pide('/v1/votos'), 200, { v: 1, s: {} });
  assert.equal(r.headers.get('Cache-Control'), 'public, max-age=60');
  assert.match(r.headers.get('ETag'), /^"[0-9a-f]{32}"$/);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(r.headers.get('Content-Type'), /^application\/json/);
});

test('votar, repetir, cambiar y quitar', async () => {
  const a = telefono(), b = telefono();
  await es(vota('bar-uno', 1, a), 200, { id: 'bar-uno', si: 1, no: 0 });
  await es(vota('bar-uno', 1, a), 200, { id: 'bar-uno', si: 1, no: 0 });
  await es(vota('bar-uno', 1, a.toUpperCase()), 200, { id: 'bar-uno', si: 1, no: 0 });
  await es(vota('bar-uno', -1, b), 200, { id: 'bar-uno', si: 1, no: 1 });
  await es(vota('bar-dos', -1, b), 200, { id: 'bar-dos', si: 0, no: 1 });
  await es(vota('bar-uno', -1, a), 200, { id: 'bar-uno', si: 0, no: 2 });
  assert.deepEqual(await lista(), { 'bar-uno': [0, 2], 'bar-dos': [0, 1] });
  await es(vota('bar-uno', 0, a), 200, { id: 'bar-uno', si: 0, no: 1 });
  await es(vota('bar-uno', 0, a), 200, { id: 'bar-uno', si: 0, no: 1 });
  await es(vota('bar-uno', 0, b), 200, { id: 'bar-uno', si: 0, no: 0 });
  assert.deepEqual(await lista(), { 'bar-dos': [0, 1] }, 'un sitio sin votos sale de la lista');
  await cuadra();
});

test('la etiqueta cambia con los votos y evita mandar la lista otra vez', async () => {
  const e1 = (await pide('/v1/votos')).headers.get('ETag');
  await vota('bar-uno', 1, telefono());
  const e2 = (await pide('/v1/votos')).headers.get('ETag');
  assert.notEqual(e1, e2);
  for (const v of [e2, 'W/' + e2, `"x", ${e2}`, '*']) {
    const r = await pide('/v1/votos', { headers: { 'If-None-Match': v } });
    assert.equal(r.status, 304); assert.equal(await r.text(), ''); assert.equal(r.headers.get('ETag'), e2);
  }
  assert.equal((await pide('/v1/votos', { headers: { 'If-None-Match': e1 } })).status, 200);
  mundo.reinicia();
  assert.equal((await pide('/v1/votos')).headers.get('ETag'), e2, 'la misma lista da la misma etiqueta tras reiniciar');
  const h = await pide('/v1/votos', { method: 'HEAD' });
  assert.equal(h.status, 200); assert.equal(await h.text(), '');
});

test('datos malos: 400 y no se apunta nada', async () => {
  const q = telefono(), bien = { id: 'bar-uno', voto: 1, quien: q };
  for (const t of ['', '{', 'hola', '{"id":"bar-uno",}', new Uint8Array([0x7b, 0xff, 0x7d])]) await es(manda('/v1/voto', t), 400, { error: 'json' });
  const malos = [null, 1, 'x', [], [bien], {}, { id: 'bar-uno', voto: 1 }, { ...bien, extra: 1 }, `{"id":"bar-uno","voto":1,"quien":"${q}","__proto__":{}}`,
    ...[2, -2, 0.5, '1', true, null, [1], {}].map(voto => ({ ...bien, voto })),
    ...[null, 7, '', ' bar-uno', 'bar uno', '../x', 'bar-uno\n', 'ñ', '__proto__', 'a'.repeat(81), ['bar-uno']].map(id => ({ ...bien, id })),
    ...[null, 0, '', q.slice(1), q + '0', q.slice(1) + 'g', q + '\n', [q]].map(quien => ({ ...bien, quien }))];
  for (const m of malos) await es(manda('/v1/voto', typeof m === 'string' && m[0] !== '{' ? JSON.stringify(m) : m), 400, { error: 'datos' });
  for (const m of [null, {}, [], { quien: 1 }, { quien: 'x' }, { quien: q, id: 'bar-uno' }]) await es(manda('/v1/borra', m), 400, { error: 'datos' });
  assert.deepEqual(await lista(), {});
  assert.equal(mundo.db.prepare('SELECT count(*) n FROM cuentas').get().n, 0);
});

test('tipo de contenido y tamaño', async () => {
  const bien = { id: 'bar-uno', voto: 1, quien: telefono() };
  for (const tipo of [null, 'text/plain', 'application/x-www-form-urlencoded', 'application/jsonx', 'text/plain; application/json']) await es(manda('/v1/voto', bien, { tipo }), 415, { error: 'tipo' });
  await es(manda('/v1/voto', bien, { tipo: 'application/json; charset=utf-8' }), 200, { id: 'bar-uno', si: 1, no: 0 });
  const justo = JSON.stringify(bien).padEnd(512, ' ');
  assert.equal((await manda('/v1/voto', justo)).status, 200, '512 justos');
  await es(manda('/v1/voto', justo + ' '), 413, { error: 'grande' });
  await es(manda('/v1/voto', bien, { cabeceras: { 'Content-Length': '513' } }), 413, { error: 'grande' });
  // Sin decir el tamaño y sin fin: se corta en cuanto pasa del tope
  let trozos = 0;
  const sinFin = new ReadableStream({ pull(c) { trozos++; c.enqueue(new Uint8Array(100).fill(32)); } });
  await es(manda('/v1/voto', sinFin), 413, { error: 'grande' });
  assert.ok(trozos < 10, 'ha leído ' + trozos);
});

test('rutas y métodos', async () => {
  for (const r of ['/', '/v1', '/v1/votos/', '/v1/voto/x', '/V1/votos', '/favicon.ico', '/constructor', '/v1/votos%00']) await es(pide(r), 404, { error: 'ruta' });
  await es(manda('/v2/voto', {}), 404, { error: 'ruta' });
  assert.equal((await es(pide('/v1/voto', { headers: { Origin: APP } }), 405, { error: 'metodo' })).headers.get('Allow'), 'POST, OPTIONS');
  assert.equal((await es(manda('/v1/votos', {}), 405, { error: 'metodo' })).headers.get('Allow'), 'GET, HEAD, OPTIONS');
  await es(pide('/v1/borra', { method: 'DELETE', headers: { Origin: APP } }), 405, { error: 'metodo' });
});

test('CORS: la web y la app de iPhone pueden; los demás, no', async () => {
  for (const o of [APP, 'vairal://app']) {
    const p = await pide('/v1/voto', { method: 'OPTIONS', headers: { Origin: o, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
    assert.equal(p.status, 204); assert.equal(await p.text(), '');
    assert.equal(p.headers.get('Access-Control-Allow-Origin'), o); assert.equal(p.headers.get('Vary'), 'Origin');
    assert.match(p.headers.get('Access-Control-Allow-Methods'), /POST/); assert.match(p.headers.get('Access-Control-Allow-Headers'), /Content-Type/);
    const r = await vota('bar-uno', 1, telefono(), { origen: o });
    assert.equal(r.status, 200); assert.equal(r.headers.get('Access-Control-Allow-Origin'), o);
  }
  const antes = await lista();
  for (const origen of [null, 'null', 'https://malo.example', 'http://fv-dl.github.io', APP + '/', APP + '.malo.example', 'https://xfv-dl.github.io', APP.toUpperCase(), 'vairal://app2', '*', `${APP},vairal://app`]) {
    for (const [ruta, datos] of [['/v1/voto', { id: 'bar-uno', voto: 1, quien: telefono() }], ['/v1/borra', { quien: telefono() }]]) {
      const r = await es(manda(ruta, datos, { origen }), 403, { error: 'origen' });
      assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
    }
    const p = await pide('/v1/voto', { method: 'OPTIONS', headers: { ...(origen && { Origin: origen }), 'Access-Control-Request-Method': 'POST' } });
    assert.equal(p.status, 403); assert.equal(p.headers.get('Access-Control-Allow-Origin'), null);
  }
  assert.deepEqual(await lista(), antes);
  assert.equal((await pide('/v1/votos', { method: 'OPTIONS', headers: { Origin: 'https://otro.example' } })).status, 204);
  // Los errores de la app también llevan permiso: si no, el móvil no podría leer el motivo
  assert.equal((await manda('/v1/voto', '{')).headers.get('Access-Control-Allow-Origin'), APP);
});

test('ORIGENES cambia quién puede votar', async () => {
  mundo = crea({ ORIGENES: 'https://una.example , https://otra.example' });
  assert.equal((await vota('bar-uno', 1, telefono(), { origen: 'https://otra.example' })).status, 200);
  assert.equal((await vota('bar-uno', 1, telefono())).status, 403);
});

test('sitios: solo los que publica la app, con copia de una hora', async () => {
  const q = telefono();
  await es(vota('no-existe', 1, q), 404, { error: 'sitio' });
  await es(vota('no-existe', 0, q), 404, { error: 'sitio' });
  await Promise.all(Array.from({ length: 10 }, () => vota('bar-uno', 1, q)));
  mundo.reinicia(); await vota('bar-uno', 1, q);
  assert.equal(mundo.pedidas, 1, 'una sola petición, también tras reiniciar');
  mundo.ids = () => Response.json(['nuevo']);
  await es(vota('nuevo', 1, q), 404, { error: 'sitio' });
  mock.timers.tick(HORA);
  await es(vota('nuevo', 1, q), 200, { id: 'nuevo', si: 1, no: 0 });
  assert.equal(mundo.pedidas, 2);
  await es(vota('bar-uno', -1, q), 404, { error: 'sitio' });
  await es(vota('bar-uno', 0, q), 200, { id: 'bar-uno', si: 0, no: 0 }); // un voto a un sitio retirado se puede quitar
});

test('sitios: si la lista falla vale la última buena; sin ninguna, solo los que ya tienen votos', async () => {
  const fallos = [() => { throw new TypeError('sin red'); }, () => new Response('no', { status: 404 }), () => new Response('<html>'), () => Response.json([]), () => Response.json({ a: 1 }), () => Response.json(['bar-uno', 5]), () => Response.json(['<b>'])];
  await vota('bar-uno', 1, telefono());
  for (const f of fallos) {
    mundo.ids = f; mock.timers.tick(HORA); mundo.reinicia();
    assert.equal((await vota('bar-dos', 1, telefono(), { ip: otraIp() })).status, 200);
    await es(vota('no-existe', 1, telefono(), { ip: otraIp() }), 404, { error: 'sitio' });
  }
  const n = mundo.pedidas; await vota('bar-dos', 1, telefono(), { ip: otraIp() }); assert.equal(mundo.pedidas, n, 'tras un fallo espera cinco minutos');
  mock.timers.tick(DIA);
  mundo.db.exec("DELETE FROM ajustes WHERE clave = 'ids'"); mundo.reinicia();
  await es(vota('cafe-tres', 1, telefono()), 404, { error: 'sitio' });
  await es(vota('bar-uno', 1, telefono()), 200, { id: 'bar-uno', si: 2, no: 0 });
  await cuadra();
});

test('tope por conexión: 40 votos por hora', async () => {
  const q = telefono();
  for (let i = 0; i < 40; i++) assert.equal((await vota('sitio-' + i, 1, q)).status, 200);
  const r = await es(vota('sitio-40', 1, q), 429, { error: 'limite' });
  assert.equal(r.headers.get('Retry-After'), String(50 * 60)); // son las 9:10
  assert.equal(r.headers.get('Access-Control-Expose-Headers'), 'Retry-After');
  mundo.reinicia();
  await es(vota('sitio-41', 1, telefono()), 429, { error: 'limite' }); // ni reiniciando ni con otro teléfono
  assert.equal((await vota('sitio-41', 1, telefono(), { ip: '203.0.113.6' })).status, 200, 'otra conexión sí');
  assert.equal(Object.keys(await lista()).length, 41);
  mock.timers.tick(50 * 60e3);
  assert.equal((await vota('sitio-41', 1, q)).status, 200, 'a la hora siguiente, sí');
  await cuadra();
});

test('tope por conexión y sitio: seis teléfonos al día', async () => {
  const qs = Array.from({ length: 6 }, telefono);
  for (const q of qs) await vota('bar-uno', 1, q);
  const r = await es(vota('bar-uno', 1, telefono()), 429, { error: 'limite' });
  assert.equal(r.headers.get('Retry-After'), String((14 * 60 + 50) * 60));
  await es(vota('bar-uno', -1, qs[0]), 200, { id: 'bar-uno', si: 5, no: 1 }); // los seis pueden cambiar
  await es(vota('bar-uno', 0, qs[1]), 200, { id: 'bar-uno', si: 4, no: 1 });
  await es(vota('bar-uno', 1, telefono()), 429, { error: 'limite' }); // quitar un voto no deja hueco para otro teléfono
  assert.equal((await vota('bar-dos', 1, telefono())).status, 200);
  mock.timers.tick(15 * HORA);
  await es(vota('bar-uno', 1, telefono()), 200, { id: 'bar-uno', si: 5, no: 1 });
  await cuadra();
});

test('tope por teléfono: 200 votos al día aunque cambie de conexión', async () => {
  const q = telefono();
  for (let i = 0; i < 200; i++) assert.equal((await vota('sitio-' + i, 1, q, { ip: '198.51.100.' + (i % 100) })).status, 200);
  await es(vota('sitio-200', 1, q, { ip: '192.0.2.1' }), 429, { error: 'limite' });
  assert.equal((await vota('sitio-200', 1, telefono(), { ip: '192.0.2.1' })).status, 200);
  await cuadra();
});

test('IPv6: las direcciones de una misma casa cuentan juntas', async () => {
  for (let i = 0; i < 6; i++) assert.equal((await vota('bar-uno', 1, telefono(), { ip: `2001:db8:1:20${i}::${i + 1}` })).status, 200);
  assert.equal((await vota('bar-uno', 1, telefono(), { ip: '2001:db8:1:2ff:aaaa:bbbb:cccc:dddd' })).status, 429);
  assert.equal((await vota('bar-uno', 1, telefono(), { ip: '2001:DB8:1:300::1' })).status, 200, 'otro /56');
  assert.equal((await vota('bar-uno', 1, telefono(), { ip: '::ffff:192.0.2.77' })).status, 200);
  assert.equal(mundo.db.prepare('SELECT count(*) n FROM telefonos WHERE sitio = ?').get('bar-uno').n, 15); // 7 por dos bloques y 1 en IPv4
});

test('un programa desde una sola conexión no puede romper los totales', async () => {
  for (let i = 0; i < 9; i++) await vota('bar-uno', 1, telefono(), { ip: otraIp() });
  // Mil teléfonos inventados contra un sitio, con IPv4 fija
  for (let i = 0; i < 1000; i++) { await vota('bar-uno', -1, telefono(), { ip: '203.0.113.9' }); if (i % 100 === 99) mock.timers.tick(HORA); }
  assert.deepEqual(await lista(), { 'bar-uno': [9, 6] });
  // Y saltando por los 65.536 bloques de un /48 entero
  for (let i = 0; i < 1000; i++) await vota('bar-dos', 1, telefono(), { ip: `2001:db8:7:${randomInt(65536).toString(16)}::1` });
  assert.ok((await lista())['bar-dos'][0] <= 30);
  // Votar y borrar en bucle tampoco suma
  for (let i = 0; i < 60; i++) { const q = telefono(); await vota('cafe-tres', 1, q, { ip: '203.0.113.10' }); await manda('/v1/borra', { quien: q }, { ip: '203.0.113.10' }); }
  assert.ok(((await lista())['cafe-tres'] || [0])[0] <= 6);
  await cuadra();
});

test('inyección de SQL: no pasa la validación y, si pasara, son solo datos', async () => {
  const q = telefono(), malos = ["' OR 1=1 --", "x'; DROP TABLE votos; --", 'bar-uno" --', "bar-uno' UNION SELECT valor,1 FROM ajustes --", '1);DELETE FROM votos;--', "%27%20OR%201=1", '\u0000', "bar-uno'/**/OR/**/'1'='1"];
  await vota('bar-uno', 1, q);
  for (const m of malos) {
    await es(vota(m, 1, q), 400, { error: 'datos' });
    await es(vota('bar-uno', 1, m), 400, { error: 'datos' });
    await es(vota('bar-uno', m, q), 400, { error: 'datos' });
    await es(manda('/v1/borra', { quien: m }), 400, { error: 'datos' });
    assert.equal((await pide('/v1/votos?s=' + encodeURIComponent(m))).status, 200);
  }
  // Por la única cabecera que llega a la base y directamente a la urna, saltándose al portero
  for (const m of malos.filter(x => x !== '\u0000')) assert.equal((await vota('bar-uno', 1, q, { ip: m })).status, 200);
  for (const m of malos) assert.deepEqual(await mundo.urna.vota({ id: m, voto: 1, quien: m, ip: m }), [404, { error: 'sitio' }]);
  mundo.ids = () => Response.json(SITIOS); mundo.urna.ids = { hasta: Infinity, lista: new Set(malos) };
  for (const m of malos) assert.deepEqual(await mundo.urna.vota({ id: m, voto: 1, quien: m, ip: '192.0.2.8' }), [200, { id: m, si: 1, no: 0 }]);
  assert.equal(mundo.db.prepare('SELECT count(*) n FROM votos').get().n, 1 + malos.length);
  assert.equal(mundo.db.prepare("SELECT count(*) n FROM sqlite_master WHERE type = 'table'").get().n, 5);
});

test('muchos a la vez: ningún voto se pierde ni se cuenta dos veces', async () => {
  const gente = Array.from({ length: 300 }, () => [telefono(), otraIp()]);
  const rs = await Promise.all(gente.map(([q, ip], i) => vota('bar-uno', i % 3 ? 1 : -1, q, { ip })));
  assert.ok(rs.every(r => r.status === 200));
  assert.deepEqual(await lista(), { 'bar-uno': [200, 100] });
  // El mismo teléfono diez veces a la vez sigue siendo un voto
  const q = telefono(); await Promise.all(Array.from({ length: 10 }, () => vota('bar-dos', 1, q)));
  assert.deepEqual((await lista())['bar-dos'], [1, 0]);
  // Todo mezclado: votos, cambios, borrados y listas
  await Promise.all(Array.from({ length: 1500 }, async (_, i) => {
    const [q, ip] = gente[randomInt(300)], x = randomInt(20);
    const r = x === 0 ? await manda('/v1/borra', { quien: q }, { ip }) : x === 1 ? await pide('/v1/votos') : await vota(SITIOS[randomInt(12)], [1, -1, 0][randomInt(3)], q, { ip });
    assert.equal(r.status, 200, 'petición ' + i);
  }));
  await cuadra();
});

test('muchos a la vez contra los topes: el tope es exacto', async () => {
  const rs = await Promise.all(Array.from({ length: 100 }, (_, i) => vota('sitio-' + i, 1, telefono())));
  assert.equal(rs.filter(r => r.status === 200).length, 40); assert.equal(rs.filter(r => r.status === 429).length, 60);
  const rs2 = await Promise.all(Array.from({ length: 30 }, () => vota('bar-uno', 1, telefono(), { ip: '192.0.2.50' })));
  assert.equal(rs2.filter(r => r.status === 200).length, 6);
  await cuadra();
});

test('borrar todo lo de un teléfono', async () => {
  const a = telefono(), b = telefono();
  for (let i = 0; i < 30; i++) await vota('sitio-' + i, i % 2 ? 1 : -1, a);
  await vota('sitio-0', 1, b, { ip: otraIp() });
  await es(manda('/v1/borra', { quien: a }), 200, { borrados: 30 });
  assert.deepEqual(await lista(), { 'sitio-0': [1, 0] });
  await es(manda('/v1/borra', { quien: a.toUpperCase() }), 200, { borrados: 0 });
  await cuadra();
  for (let i = 0; i < 18; i++) await manda('/v1/borra', { quien: telefono() });
  const r = await es(manda('/v1/borra', { quien: b }), 429, { error: 'limite' });
  assert.ok(+r.headers.get('Retry-After') > 0);
  await es(manda('/v1/borra', { quien: b }, { ip: otraIp() }), 200, { borrados: 1 });
});

const volcado = () => ['ajustes', 'votos', 'totales', 'cuentas', 'telefonos'].map(t => JSON.stringify(mundo.db.prepare('SELECT * FROM ' + t).all())).join('\n');
test('no se guarda ni el código del teléfono ni la dirección, y al día siguiente no queda rastro de los topes', async () => {
  const q = telefono();
  await vota('bar-uno', 1, q, { ip: '203.0.113.200' }); await vota('bar-uno', 1, telefono(), { ip: '2001:db8:abcd:1234::9' });
  const v = volcado();
  for (const x of [q, '203.0.113', '2001:db8', '20010db8', 'abcd12']) assert.ok(!v.includes(x), x);
  const fila = mundo.db.prepare('SELECT telefono FROM telefonos').all().map(f => f.telefono), votantes = mundo.db.prepare('SELECT quien FROM votos').all().map(f => f.quien);
  assert.ok(votantes.every(y => /^[0-9a-f]{32}$/.test(y) && !fila.includes(y)), 'el mismo teléfono tiene un nombre en los votos y otro en los topes');
  const clave1 = JSON.parse(mundo.urna.ajuste('dia')).clave;
  assert.equal(mundo.alarma, Date.UTC(2027, 0, 14, 0, 1));
  await mundo.urna.alarm(); assert.ok(mundo.urna.ajuste('dia'), 'antes de hora la alarma no hace nada');
  mock.timers.setTime(mundo.alarma); await mundo.urna.alarm();
  assert.equal(mundo.urna.ajuste('dia'), undefined);
  for (const t of ['cuentas', 'telefonos']) assert.equal(mundo.db.prepare('SELECT count(*) n FROM ' + t).get().n, 0);
  await cuadra();
  await vota('bar-uno', -1, q, { ip: '203.0.113.200' });
  assert.notEqual(JSON.parse(mundo.urna.ajuste('dia')).clave, clave1);
  assert.deepEqual(await lista(), { 'bar-uno': [1, 1] }, 'el voto de ayer se sigue pudiendo cambiar hoy');
});

test('cambio de día sin alarma: el primer voto limpia lo de ayer', async () => {
  await vota('bar-uno', 1, telefono());
  mock.timers.tick(DIA); mundo.reinicia();
  await vota('bar-dos', 1, telefono());
  assert.deepEqual(mundo.db.prepare('SELECT DISTINCT sitio FROM telefonos').all().map(f => f.sitio), ['bar-dos']);
});

test('medianoche en mitad de un voto: se apunta en el día nuevo y con la clave nueva', async () => {
  const q = telefono(), firma = crypto.subtle.sign; let hecho = false;
  mock.method(crypto.subtle, 'sign', async function (...a) {
    if (!hecho) { hecho = true; mock.timers.tick(DIA); await mundo.urna.hoy(Date.now()); }
    return firma.apply(crypto.subtle, a);
  });
  await es(vota('bar-uno', 1, q), 200, { id: 'bar-uno', si: 1, no: 0 });
  await es(vota('bar-uno', -1, q), 200, { id: 'bar-uno', si: 0, no: 1 });
  assert.ok(hecho);
  assert.equal(mundo.db.prepare('SELECT count(*) n FROM telefonos').get().n, 1);
  // Una petición con el reloj atrasado no resucita el día anterior
  const dia = mundo.urna.dia; await mundo.urna.hoy(Date.now() - DIA); assert.equal(mundo.urna.dia, dia);
  await cuadra();
});

test('dos servicios nunca comparten secreto y el secreto no cambia al reiniciar', async () => {
  const s = mundo.urna.secreto; mundo.reinicia(); assert.equal(mundo.urna.secreto, s); assert.match(s, /^[0-9a-f]{64}$/);
  assert.notEqual(crea().urna.secreto, s);
});

test('si la base de datos falla a medias no se apunta nada y no se cuentan detalles', async () => {
  await vota('bar-uno', 1, telefono());
  mundo.rompe = o => o.startsWith('INSERT INTO totales');
  const r = await es(vota('bar-uno', 1, telefono()), 500, { error: 'interno' });
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), APP);
  mundo.rompe = null;
  assert.deepEqual(await lista(), { 'bar-uno': [1, 0] });
  await cuadra();
});

test('si la urna no contesta: última lista buena; y un corte pasajero se reintenta una vez', async () => {
  const { default: otro } = await import('./worker.js?limpio'), env = { URNA: { ...mundo.env.URNA } }, get = () => otro.fetch(new Request('https://x/v1/votos'), env);
  env.URNA.jurisdiction = () => env.URNA;
  const bien = env.URNA.get, cae = mas => () => ({ fetch: async () => { throw Object.assign(new Error('caída'), mas); } });
  env.URNA.get = cae(); await es(get(), 500, { error: 'interno' });
  await vota('bar-uno', 1, telefono());
  let veces = 0; env.URNA.get = () => (veces++ ? bien() : cae({ retryable: true })()); await es(get(), 200, { v: 1, s: { 'bar-uno': [1, 0] } }); assert.equal(veces, 2);
  veces = 0; env.URNA.get = () => { veces++; return cae({ retryable: true, overloaded: true })(); }; await es(get(), 200, { v: 1, s: { 'bar-uno': [1, 0] } }); assert.equal(veces, 1);
});
