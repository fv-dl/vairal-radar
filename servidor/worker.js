// Votos de vAIral Radar: un Worker de Cloudflare atiende y un único objeto con SQLite (la urna) hace las cuentas.
// Sin dependencias. Qué guarda, qué no y cómo se pone en marcha: LEEME.md
const ORIGENES = 'https://fv-dl.github.io,vairal://app';
const LISTA_IDS = 'https://fv-dl.github.io/vairal-radar/datos/ids.json';
const RUTAS = { '/v1/votos': 'GET', '/v1/voto': 'POST', '/v1/borra': 'POST' };
const JSON_UTF8 = { 'Content-Type': 'application/json; charset=utf-8' };
const MAX_CUERPO = 512, HORA = 3600e3, DIA = 24 * HORA;
const ID = /^[a-z0-9][a-z0-9_-]{0,79}$/i, QUIEN = /^[0-9a-f]{32}$/i;

// Topes. Por conexión: votos por hora, borrados por hora y teléfonos distintos que votan un mismo sitio en un día.
const TOPE = { votos: 40, borrados: 20, telefonos: 6 };
// En IPv6 una sola casa tiene miles de direcciones: se cuenta por bloque /56 y, con más margen, por /48.
const TOPE_48 = { votos: 200, borrados: 100, telefonos: 30 };
const VOTOS_POR_TELEFONO = 200; // al día

// ---------- Lo que se atiende desde fuera ----------

export default {
  async fetch(peticion, env) {
    const ruta = new URL(peticion.url).pathname, metodo = Object.hasOwn(RUTAS, ruta) ? RUTAS[ruta] : null;
    const origen = peticion.headers.get('Origin');
    const permitido = !!origen && (env.ORIGENES || ORIGENES).split(',').some(o => o.trim() === origen);
    // La lista de votos es pública y la puede leer cualquiera; para escribir hay que venir de la app
    const cors = metodo !== 'POST' ? { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'ETag' }
      : permitido ? { 'Access-Control-Allow-Origin': origen, 'Access-Control-Expose-Headers': 'Retry-After', Vary: 'Origin' }
        : { Vary: 'Origin' };
    const di = (estado, cuerpo, cabeceras) => new Response(cuerpo, {
      status: estado,
      headers: { ...(cuerpo && JSON_UTF8), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', ...cors, ...cabeceras }
    });
    const no = (estado, error, cabeceras) => di(estado, JSON.stringify({ error }), cabeceras);
    try {
      if (!metodo) return no(404, 'ruta');
      const admite = metodo === 'GET' ? 'GET, HEAD, OPTIONS' : 'POST, OPTIONS';
      if (!admite.split(', ').includes(peticion.method)) return no(405, 'metodo', { Allow: admite });
      if (metodo === 'POST' && !permitido) return no(403, 'origen');
      if (peticion.method === 'OPTIONS') return di(204, null, { 'Access-Control-Allow-Methods': admite, 'Access-Control-Allow-Headers': 'Content-Type, If-None-Match', 'Access-Control-Max-Age': '86400' });
      if (metodo === 'GET') return await publica(peticion, env, di);

      if (!/^application\/json\s*(;|$)/i.test(peticion.headers.get('Content-Type') || '')) return no(415, 'tipo');
      const cuerpo = await lee(peticion);
      if (cuerpo === null) return no(413, 'grande');
      let datos;
      try { datos = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(cuerpo)); } catch { return no(400, 'json'); }
      const vale = ruta === '/v1/voto'
        ? campos(datos, 'id', 'voto', 'quien') && texto(datos.id, ID) && [1, -1, 0].includes(datos.voto) && texto(datos.quien, QUIEN)
        : campos(datos, 'quien') && texto(datos.quien, QUIEN);
      if (!vale) return no(400, 'datos');
      const [estado, respuesta, espera] = await urna(env, ruta.slice(4), { ...datos, quien: datos.quien.toLowerCase(), ip: peticion.headers.get('CF-Connecting-IP') || '' });
      return di(estado, JSON.stringify(respuesta), espera && { 'Retry-After': String(espera) });
    } catch (e) {
      console.error('fallo en', metodo, ruta.slice(0, 20), e?.message);
      return no(500, 'interno');
    }
  }
};

const texto = (x, forma) => typeof x === 'string' && forma.test(x);
const campos = (o, ...nombres) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === nombres.length && nombres.every(n => Object.hasOwn(o, n));

// El cuerpo, o null si pasa del tope. No se fía de Content-Length: cuenta lo que llega y deja de leer
async function lee(peticion) {
  if (+peticion.headers.get('Content-Length') > MAX_CUERPO) return null;
  const todo = new Uint8Array(MAX_CUERPO);
  let n = 0;
  for await (const parte of peticion.body || []) {
    if (n + parte.length > MAX_CUERPO) return null;
    todo.set(parte, n); n += parte.length;
  }
  return todo.subarray(0, n);
}

// La única urna, dentro de la Unión Europea. wrangler dev no sabe de zonas: ahí se usa la normal
function objeto(urnas) {
  try { const europa = urnas.jurisdiction('eu'); return europa.get(europa.idFromName('votos')); }
  catch { return urnas.get(urnas.idFromName('votos'), { locationHint: 'weur' }); }
}

// Repetir un voto o un borrado da lo mismo que hacerlo una vez, así que un corte pasajero se reintenta
async function urna(env, que, datos) {
  for (let intento = 0; ; intento++) {
    try {
      const r = await objeto(env.URNA).fetch('https://urna/' + que, { method: 'POST', body: JSON.stringify(datos) });
      if (!r.ok) throw new Error('la urna responde ' + r.status);
      return await r.json();
    } catch (e) { if (intento || !e.retryable || e.overloaded) throw e; }
  }
}

let ultima; // última lista buena: si la urna no contesta (por ejemplo, cupo del día gastado) se sigue enseñando
async function publica(peticion, env, di) {
  try { ultima = await urna(env, 'votos', {}); } catch (e) { if (!ultima) throw e; }
  const [cuerpo, etiqueta] = ultima, cabeceras = { 'Cache-Control': 'public, max-age=60', ETag: etiqueta };
  const tiene = (peticion.headers.get('If-None-Match') || '').split(',').map(x => x.trim().replace(/^W\//, ''));
  if (tiene.includes(etiqueta) || tiene.includes('*')) return di(304, null, cabeceras);
  return di(200, peticion.method === 'HEAD' ? null : cuerpo, { ...cabeceras, ...JSON_UTF8 });
}

// ---------- La urna ----------

const TROZOS = 32; // los totales van en 32 filas y no en una por sitio: despertar la urna lee 32 filas y no miles
const trozoDe = id => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % TROZOS; };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const azar = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const enBytes = t => new TextEncoder().encode(t);
async function hmac(clave, dato) {
  const k = await crypto.subtle.importKey('raw', enBytes(clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enBytes(dato))).slice(0, 32);
}

// Las conexiones a las que se apunta una dirección, cada una con sus topes
function redesDe(ip) {
  const v4 = /^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4 || !ip.includes(':')) return [{ red: v4 ? v4[1] : ip, tope: TOPE }];
  const [a, b] = ip.toLowerCase().split('::'), izq = a ? a.split(':') : [], der = b ? b.split(':') : [];
  const grupos = [...izq, ...Array(Math.max(0, 8 - izq.length - der.length)).fill('0'), ...der];
  const bits = grupos.slice(0, 4).map(g => g.padStart(4, '0')).join('');
  return [{ red: bits.slice(0, 14) + '/56', tope: TOPE }, { red: bits.slice(0, 12) + '/48', tope: TOPE_48 }];
}

export class Urna {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    ctx.storage.transactionSync(() => {
      this.sql('CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL) WITHOUT ROWID');
      this.sql('CREATE TABLE IF NOT EXISTS votos (quien TEXT, sitio TEXT, voto INTEGER NOT NULL CHECK (voto IN (1, -1)), PRIMARY KEY (quien, sitio)) WITHOUT ROWID');
      this.sql('CREATE TABLE IF NOT EXISTS totales (trozo INTEGER PRIMARY KEY, datos TEXT NOT NULL)');
      // Solo para los topes. Se vacían enteras cada día
      this.sql('CREATE TABLE IF NOT EXISTS cuentas (clave TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID');
      this.sql('CREATE TABLE IF NOT EXISTS telefonos (red TEXT, sitio TEXT, telefono TEXT, PRIMARY KEY (red, sitio, telefono)) WITHOUT ROWID');
      this.secreto = this.ajuste('secreto');
      if (!this.secreto) this.pon('secreto', this.secreto = azar());
    });
    this.dia = JSON.parse(this.ajuste('dia') || 'null');
    this.totales = Array.from({ length: TROZOS }, () => new Map());
    for (const f of this.sql('SELECT trozo, datos FROM totales')) this.totales[f.trozo] = new Map(JSON.parse(f.datos));
  }

  sql(orden, ...valores) { return this.ctx.storage.sql.exec(orden, ...valores).toArray(); }
  ajuste(clave) { return this.sql('SELECT valor FROM ajustes WHERE clave = ?', clave)[0]?.valor; }
  pon(clave, valor) { this.sql('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor', clave, valor); }

  async fetch(peticion) {
    const que = new URL(peticion.url).pathname, datos = await peticion.json();
    return Response.json(que === '/voto' ? await this.vota(datos) : que === '/borra' ? await this.borra(datos) : await this.lista());
  }

  async vota({ id, voto, quien, ip }) {
    const ids = await this.sitios(), sesion = await this.abre(quien, ip);
    if (sesion.dia !== this.dia) return this.vota({ id, voto, quien, ip }); // ha cambiado el día mientras tanto
    // Desde aquí no hay esperas: comprobar y apuntar es un solo paso y dos votos a la vez no se pisan
    const { ahora, yo, telefono, redes } = sesion, conVotos = this.totales[trozoDe(id)].has(id);
    if (!(ids ? ids.has(id) || (voto === 0 && conVotos) : conVotos)) return [404, { error: 'sitio' }];
    const cuentas = [...redes.map(r => [r.clave('v', ahora), r.tope.votos, HORA]), ['t' + telefono, VOTOS_POR_TELEFONO, DIA]];
    const lleno = this.lleno(cuentas, ahora);
    if (lleno) return lleno;
    const nuevas = [];
    if (voto) for (const r of redes) {
      const han = this.sql('SELECT telefono FROM telefonos WHERE red = ? AND sitio = ?', r.red, id);
      if (han.some(f => f.telefono === telefono)) continue;
      if (han.length >= r.tope.telefonos) return [429, { error: 'limite' }, faltan(ahora, DIA)];
      nuevas.push(r.red);
    }
    const antes = this.sql('SELECT voto FROM votos WHERE quien = ? AND sitio = ?', yo, id)[0]?.voto ?? 0;
    this.apunta(antes === voto ? [] : [[id, antes, voto]], () => {
      this.suma(cuentas);
      for (const red of nuevas) this.sql('INSERT INTO telefonos (red, sitio, telefono) VALUES (?, ?, ?)', red, id, telefono);
      if (antes === voto) return;
      if (voto) this.sql('INSERT INTO votos (quien, sitio, voto) VALUES (?, ?, ?) ON CONFLICT (quien, sitio) DO UPDATE SET voto = excluded.voto', yo, id, voto);
      else this.sql('DELETE FROM votos WHERE quien = ? AND sitio = ?', yo, id);
    });
    const [si, no] = this.totales[trozoDe(id)].get(id) || [0, 0];
    return [200, { id, si, no }];
  }

  async borra({ quien, ip }) {
    const sesion = await this.abre(quien, ip);
    if (sesion.dia !== this.dia) return this.borra({ quien, ip });
    const { ahora, yo, redes } = sesion, cuentas = redes.map(r => [r.clave('b', ahora), r.tope.borrados, HORA]);
    const lleno = this.lleno(cuentas, ahora);
    if (lleno) return lleno;
    const suyos = this.sql('SELECT sitio, voto FROM votos WHERE quien = ?', yo);
    this.apunta(suyos.map(f => [f.sitio, f.voto, 0]), () => {
      this.suma(cuentas);
      if (suyos.length) this.sql('DELETE FROM votos WHERE quien = ?', yo);
    });
    return [200, { borrados: suyos.length }];
  }

  lista() {
    // La promesa se guarda entera: si entra un voto mientras se calcula la etiqueta, la siguiente lista empieza de cero
    return this.hecha ??= (async () => {
      const sitios = this.totales.flatMap(m => [...m]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const cuerpo = JSON.stringify({ v: 1, s: Object.fromEntries(sitios) });
      return [cuerpo, `"${hex(await crypto.subtle.digest('SHA-256', enBytes(cuerpo))).slice(0, 32)}"`];
    })();
  }

  // Cambia votos y totales en una sola transacción. cambios: [sitio, voto de antes, voto de ahora]
  apunta(cambios, escribe) {
    const nuevos = new Map();
    for (const [sitio, antes, ahora] of cambios) {
      const n = trozoDe(sitio);
      if (!nuevos.has(n)) nuevos.set(n, new Map(this.totales[n]));
      const m = nuevos.get(n), [si, no] = m.get(sitio) || [0, 0];
      const total = [si + (ahora === 1) - (antes === 1), no + (ahora === -1) - (antes === -1)];
      if (total[0] || total[1]) m.set(sitio, total); else m.delete(sitio);
    }
    this.ctx.storage.transactionSync(() => {
      escribe();
      for (const [n, m] of nuevos) this.sql('INSERT INTO totales (trozo, datos) VALUES (?, ?) ON CONFLICT (trozo) DO UPDATE SET datos = excluded.datos', n, JSON.stringify([...m]));
    });
    // La memoria solo cambia si la base de datos ha cambiado
    for (const [n, m] of nuevos) this.totales[n] = m;
    if (nuevos.size) this.hecha = null;
  }

  // ----- Topes -----

  // Quién vota y desde dónde, ya cifrado: el teléfono con el secreto fijo para sus votos, y teléfono y dirección
  // con la clave del día para los topes. Con la clave del día borrada, nada une una cosa con la otra.
  async abre(quien, ip) {
    const ahora = Date.now(), dia = await this.hoy(ahora);
    const [yo, telefono, ...redes] = await Promise.all([hmac(this.secreto, quien), hmac(dia.clave, 'q' + quien),
      ...redesDe(ip).map(async ({ red, tope }) => { const h = await hmac(dia.clave, 'i' + red); return { red: h, tope, clave: (tipo, t) => tipo + Math.floor(t / HORA) + h }; })]);
    return { ahora, dia, yo, telefono, redes };
  }

  // Clave de hoy. Al cambiar de día (hora UTC) se tiran la clave y las cuentas de ayer; la alarma lo hace aunque no vote nadie
  async hoy(ahora) {
    const n = Math.floor(ahora / DIA);
    if (!(this.dia?.n >= n)) { // solo hacia delante: una petición con el reloj de antes de medianoche no resucita el día pasado
      const dia = { n, clave: azar() };
      this.ctx.storage.transactionSync(() => { this.olvida(); this.pon('dia', JSON.stringify(dia)); });
      this.dia = dia;
      await this.ctx.storage.setAlarm((n + 1) * DIA + 60e3);
    }
    return this.dia;
  }
  async alarm() {
    if (!this.dia || this.dia.n >= Math.floor(Date.now() / DIA)) return;
    this.ctx.storage.transactionSync(() => { this.olvida(); this.sql("DELETE FROM ajustes WHERE clave = 'dia'"); });
    this.dia = null;
  }
  olvida() { this.sql('DELETE FROM cuentas'); this.sql('DELETE FROM telefonos'); }

  lleno(cuentas, ahora) {
    for (const [clave, tope, cada] of cuentas) if ((this.sql('SELECT n FROM cuentas WHERE clave = ?', clave)[0]?.n ?? 0) >= tope) return [429, { error: 'limite' }, faltan(ahora, cada)];
  }
  suma(cuentas) { for (const [clave] of cuentas) this.sql('INSERT INTO cuentas (clave, n) VALUES (?, 1) ON CONFLICT (clave) DO UPDATE SET n = n + 1', clave); }

  // ----- Sitios que existen -----

  // Los que publica la app, o null si nunca se han podido leer. Se piden como mucho una vez por hora
  async sitios() {
    if (!this.ids) {
      const { hasta, lista } = JSON.parse(this.ajuste('ids') || '{"hasta":0}');
      this.ids = { hasta, lista: lista ? new Set(lista) : null };
    }
    if (Date.now() >= this.ids.hasta) await (this.pidiendo ??= this.pide().finally(() => { this.pidiendo = null; }));
    return this.ids.lista;
  }
  async pide() {
    try {
      const r = await fetch(this.env.LISTA_IDS || LISTA_IDS, { signal: AbortSignal.timeout(4000) }), lista = r.ok ? await r.json() : null;
      if (!Array.isArray(lista) || !lista.length || lista.length > 20000 || !lista.every(x => texto(x, ID))) throw new Error('lista de sitios no válida, estado ' + r.status);
      const hasta = Date.now() + HORA;
      this.pon('ids', JSON.stringify({ hasta, lista }));
      this.ids = { hasta, lista: new Set(lista) };
    } catch (e) {
      console.error('ids.json:', e?.message);
      this.ids.hasta = Date.now() + HORA / 12; // sigue valiendo la última buena; se vuelve a probar en cinco minutos
    }
  }
}

const faltan = (ahora, cada) => Math.max(1, Math.ceil((cada - ahora % cada) / 1000)); // segundos hasta la hora o el día siguiente
