// Prueba de la conversación con Pip: node herramientas/charla.cjs [url]
// Cada grupo es una charla nueva: [idioma, [[frase, lo que debe salir, lo que no debe salir], ...]]
const { chromium } = require('playwright');
const URL0 = process.argv[2] || 'http://127.0.0.1:8767/', NADA = /No tengo nada|Nemam ništa/, FALLO = /undefined|NaN|\bde el\b|\ba el\b|\.\./;
const P = [
  // con una alergia no se recomienda ningún plato: se dice que hay que preguntar en el sitio
  ['es', [['soy alérgico al marisco, ¿dónde ceno?', /alerg|sitio/i, /viralómetro|a \d+ min andando/], ['tengo alergia a los frutos secos', /alerg|sitio/i, /viralómetro|a \d+ min andando/]]],
  ['hr', [['alergična sam na plodove mora, gdje večerati', /alergi/i, /viralometr|\d+ min pješice/], ['imam alergiju na orašaste plodove', /alergi/i, /viralometr|\d+ min pješice/]]],
  // la ruta con preguntas: pregunta lo que falta y al final la monta donde y cuando han dicho
  ['es', [['mañana quiero desayunar e ir de shopping cerca de tribunal', /Qué desayuno os apetece/], ['churros con chocolate', /Qué queréis comprar/], ['ropa y vintage', /Para quién/], ['para los dos', /Cuánto rato/], ['un par de horas', /ruta de [2345] paradas para el /]]],
  ['hr', [['sutra želim doručkovati i ići u shopping blizu stanice Tribunal', /Kakav doručak/], ['svejedno', /Što želite kupiti/], ['satovi', /Koliko vremena/], ['pola dana', /Složio sam rutu za /]]],
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['un café', /./], ['¿abre el Prado mañana?', /^Museo del Prado/], ['hazme una ruta', /Qué os apetece hacer/], ['haz ya la ruta', /ruta de/]]],
  // respuestas cortas, a medias o fuera de sitio: se entienden, y si no, se repite la pregunta una vez
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['ir de compras', /Cuándo/], ['mañana', /Por qué zona/], ['asdfgh', /^No os he entendido. ¿Por qué zona/], ['por la tarde cerca de Gran Vía', /Qué queréis comprar/], ['ropa no, zapatos', /ruta de/]]],
  ['es', [['hazme una ruta mañana de ropa en Malasaña', /Para quién/], ['para mí', /^Decidme solo si es ropa/], ['para mi novia', /A qué hora/], ['por la mañana', /Cuánto rato|ruta de/], ['hacedla ya', /ruta de/]]],
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['no quiero museos', /Cuándo/], ['me da lo mismo', /Por qué zona/], ['donde queráis', /ruta de/]]], ['es', [['hazme una ruta', /Qué os apetece hacer/], ['déjalo', /^Vale, sin ruta/], ['hazme una ruta', /Qué os apetece hacer/], ['relojes', /Cuándo/], ['mañana a las 11, y desayunar cerca de la Puerta del Sol', /Qué desayuno/], ['café y churros', /Cuánto rato/], ['4 horas', /ruta de/]]],
  ['hr', [['složi mi rutu', /Što biste htjeli raditi/], ['šoping', /Kada/], ['danas', /U kojem dijelu/], ['blabla', /^To mi nije jasno/], ['kako hoćete', /Što želite kupiti/], ['odjeća', /Složio sam rutu/]]],
  ['hr', [['sutra bih doručkovala i išla u šoping kod Gran Vije', /Kakav doručak/], ['nije bitno', /Što želite kupiti/], ['samo složi', /Složio sam rutu/]]],
  ['es', [['quiero comer y luego copas en Chueca', /\?/], ['da igual', /./], ['da igual', /./], ['hacedla ya', /ruta/]]],
  ['es', [['helado', /./], ['¿abre el Prado el 1 de enero?', /^Museo del Prado/], ['a qué hora abre el Prado el 2 de enero', /^Museo del Prado/]]],
  ['es', [['helado', /./], ['cómo llego al Bernabéu', /^Tour Bernabéu/], ['cómo se reserva el Bernabéu', /^Tour Bernabéu/], ['cómo llego a Chueca', /^Chueca/]]],
  ['es', [['qué ver en Madrid', /./], ['qué hacemos en Nochevieja', /./, /Ahora mismo/], ['dónde desayunar mañana', /mañana/], ['el segundo', /./, /última lista|un sitio/]]],
  ['es', [['quiero un café', /./], ['no, no quiero eso', /./, /más parecido/], ['no me apetece', /./], ['más cerca', /./], ['no quiero hamburguesa, quiero pizza', /./]]],
  ['es', [['no quiero sushi', /eso no/], ['soy vegano', /vegana/], ['cenar sin gluten', /./], ['olvida mis gustos', /olvidado/], ['compara el Prado y el Reina Sofía', /^Me quedo con/]]],
  ['hr', [['gdje doručkovati', /./], ['gdje doručkovati sutra', /sutra/], ['što posjetiti', /./], ['što ima za jesti u blizini', /./]]],
  ['hr', [['sladoled', /./], ['radno vrijeme drugog', /./], ['kako doći do Bernabeua', /^Tour Bernabéu/], ['radi li Prado 1. siječnja?', /^Museo del Prado/], ['neću to', /./], ['što raditi na staru godinu', /./]]],
  ['es', [['¿es difícil reservar en Caja de Cerillas?', /^Caja de Cerillas/], ['por qué es especial Lhardy', /^Lhardy/], ['un restaurante fácil de reservar', /./], ['ropa de chico', /./], ['dónde es imposible conseguir mesa', /./]]],
  ['es n', [['un regalo elegante', /./], ['¿abre el Prado mañana?', /^Museo del Prado/], ['ropa de chica', /./], ['un sitio único', /./]]],
  ['es', [['¿se puede ir con niños al Prado?', /^Museo del Prado: la guía no lo dice/], ['un reloj antiguo para mi padre', /Reloj/], ['me duele la cabeza', /112/], ['dónde ver el atardecer', /./], ['mercadillos navideños', /Navid/], ['cenar mirando la ciudad', /./, /Mi Ciudad/]]],
  ['es', [['algo de Prada', /./, /^Museo del Prado/], ['dónde está la comisaría', /comisaría/], ['me queda una hora, un café', /./, /ruta de/], ['¿cuánto se tarda al Prado si tenemos una hora?', /^Museo del Prado/]]], ['hr', [['kako do Prada', /^Museo del Prado/], ['gdje je ljekarna', /112/], ['što nam preporučuješ za dva sata', /Što biste htjeli raditi/], ['složi odmah', /rutu/], ['za dva sata idemo na večeru', /./, /rutu/]]],
  ['es', [['tenemos dos horas libres', /Qué os apetece hacer/], ['café y ropa', /./], ['hacedla ya', /ruta de [234] paradas/]]], ['hr', [['ima li negdje božićni sajam', /Navid/], ['najbolja tortilja', /tortill/], ['gdje gledati zalazak sunca', /./], ['imamo sat vremena', /Što biste htjeli raditi/], ['složi odmah', /rutu/]]],
  ['es', [['¿abre el Prado el 31?', /^Museo del Prado.*31 de diciembre/], ['¿y mañana?', /^Museo del Prado/], ['¿cómo vamos al aeropuerto?', /aeropuerto|Barajas/i, /Prado/], ['cuánto es la propina', /propina/i], ['un bar de tapas', /./], ['¿podemos entrar al Prado gratis esta tarde?', /^Museo del Prado/], ['comer cerca del Prado', /andando de allí/], ['¿cuándo es la cabalgata de Reyes?', /5 de enero/]]],
  ['hr', [['radi li Kraljevska palača sutra?', /^Palacio Real/], ['složi mi rutu od 2 sata', /Što biste htjeli raditi/, /14:00/], ['gdje su božićna svjetla', /^Luces de Navidad/], ['kako do zračne luke?', /zračn/i], ['a sutra?', /./], ['restoran blizu Prada', /hoda odande/]]],
  ['hr n', [['muška odjeća', /./], ['je li teško rezervirati Caja de Cerillas', /^Caja de Cerillas/], ['zašto je Lhardy poseban', /^Lhardy/], ['nešto otmjeno za večeru', /./]]],
  // días, horas y sitios descartados, cambios de idea y retoques de la ruta
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['gracias', /^¿Qué os apetece hacer/], ['museo', /Cuándo/], ['mañana no', /^No os he entendido/], ['mañana no, el domingo', /Por qué zona/], ['cualquiera menos Sol', /A qué hora/], ['2 horas', /^Apuntado. ¿A qué hora/], ['por la mañana', /ruta de 3 paradas/], ['mejor por la tarde', /^Vale, lo cambio.*ruta de/], ['otra', /^Os he montado una ruta/], ['más larga', /^Vale, lo cambio/], ['en La Latina', /^Vale, lo cambio/]]],
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['comer', /Cuándo/], ['¿dónde está el Prado?', /^Museo del Prado/], ['mañana', /Por qué zona/], ['Sol', /Qué os apetece comer/], ['cualquier cosa', /ruta de/, /cualquier/]]],
  ['es', [['hazme una ruta', /Qué os apetece hacer/], ['museo', /Cuándo/], ['cambio de idea, mejor de compras', /^Vale, lo cambio. ¿Cuándo/], ['mañana', /Por qué zona/], ['Sol', /Qué queréis comprar/], ['olvídalo', /^Vale, sin ruta/]]],
  ['es', [['ropa en Malasaña', /./], ['en Salamanca', /./, /más parecido/], ['cenar en La Latina', /./], ['cerca de Tribunal', /./, /NODO/], ['en Gran Vía', /./, /Swatch/]]],
  ['hr', [['složi mi rutu', /Što biste htjeli raditi/], ['muzej i kava', /Kada/], ['2.1.', /U kojem dijelu/], ['samo ne Sol', /U koje doba/], ['pola 12', /Koliko vremena|Složio sam rutu za 2. siječnja/], ['kraća', /^U redu, mijenjam/]]],
  ['hr', [['kava i muzej sutra u jedanaest i pol kod Santa Ane, složi rutu', /Koliko vremena/, /pol/], ['sat i pol', /Složio sam rutu/]]],
  ['hr', [['radi li Prado 2.1.?', /^Museo del Prado/], ['kada radi Prado drugog siječnja', /^Museo del Prado/], ['odjeća u Chueci', /./], ['u četvrti Salamanca', /./, /najsličnije|manje mjesta/]]],
];
(async () => {
  const b = await chromium.launch(); let mal = 0, n = 0;
  await Promise.all(P.map(async ([lq, F]) => { const [l, con] = lq.split(' ');
    const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }); await c.addInitScript(require('./sinpreguntas.cjs')); await c.addInitScript(l => localStorage.setItem('lon-lang', l), l); const p = await c.newPage(); p.on('pageerror', e => { mal++; console.log('ERROR', e.message); });
    await p.goto(URL0 + '#pip'); await p.waitForSelector('#cq');
    if (con) { await p.click(`[data-con="${con}"]`); await p.waitForTimeout(150); }
    for (const [q, si, no] of F) {
      const a = await p.locator('#charla > li.yo').count(); await p.fill('#cq', q); await p.press('#cq', 'Enter'); await p.waitForFunction(a => document.querySelectorAll('#charla > li.yo').length > a && !document.querySelector('.pens'), a);
      const r = await p.locator('#charla > li:last-child p').first().textContent(); n++; if (!si.test(r) || no?.test(r) || NADA.test(r) || FALLO.test(r)) { mal++; console.log(`MAL [${lq}] ${q}\n    ${r}`); } if (process.env.VER) console.log(`[${lq}] ${q}\n    ${r}`);
    } await c.close();
  }));
  await b.close(); console.log(mal ? `Fallos: ${mal} de ${n}` : `Todo bien: ${n} frases`); process.exit(mal ? 1 : 0);
})();
