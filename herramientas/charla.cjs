// Prueba de la conversación con Pip: node herramientas/charla.cjs [url]
// Cada grupo es una charla nueva: [idioma, [[frase, lo que debe salir, lo que no debe salir], ...]]
const { chromium } = require('playwright');
const URL0 = process.argv[2] || 'http://localhost:8767/', NADA = /No tengo nada|Nemam ništa/, FALLO = /undefined|NaN|\bde el\b|\ba el\b|\.\./;
const P = [
  ['es', [['helado', /./], ['¿abre el Prado el 1 de enero?', /^Museo del Prado/], ['a qué hora abre el Prado el 2 de enero', /^Museo del Prado/]]],
  ['es', [['helado', /./], ['cómo llego al Bernabéu', /^Tour Bernabéu/], ['cómo se reserva el Bernabéu', /^Tour Bernabéu/], ['cómo llego a Chueca', /^Chueca/]]],
  ['es', [['qué ver en Madrid', /./], ['qué hacemos en Nochevieja', /./, /Ahora mismo/], ['dónde desayunar mañana', /mañana/], ['el segundo', /./, /última lista|un sitio/]]],
  ['es', [['quiero un café', /./], ['no, no quiero eso', /./, /más parecido/], ['no me apetece', /./], ['más cerca', /./], ['no quiero hamburguesa, quiero pizza', /./]]],
  ['es', [['no quiero sushi', /eso no/], ['soy vegano', /vegana/], ['cenar sin gluten', /./], ['olvida mis gustos', /olvidado/], ['compara el Prado y el Reina Sofía', /^Me quedo con/]]],
  ['hr', [['gdje doručkovati', /./], ['gdje doručkovati sutra', /sutra/], ['što posjetiti', /./], ['što ima za jesti u blizini', /./]]],
  ['hr', [['sladoled', /./], ['radno vrijeme drugog', /./], ['kako doći do Bernabeua', /^Tour Bernabéu/], ['radi li Prado 1. siječnja?', /^Museo del Prado/], ['neću to', /./], ['što raditi na staru godinu', /./]]],
  ['es', [['¿es difícil reservar en Caja de Cerillas?', /^Caja de Cerillas/], ['por qué es especial Lhardy', /^Lhardy/], ['un restaurante fácil de reservar', /./], ['ropa de chico', /./], ['dónde es imposible conseguir mesa', /./]]],
  ['es n', [['un regalo elegante', /./], ['¿abre el Prado mañana?', /^Museo del Prado/], ['ropa de chica', /./], ['un sitio único', /./]]],
  ['hr n', [['muška odjeća', /./], ['je li teško rezervirati Caja de Cerillas', /^Caja de Cerillas/], ['zašto je Lhardy poseban', /^Lhardy/], ['nešto otmjeno za večeru', /./]]],
];
(async () => {
  const b = await chromium.launch(); let mal = 0, n = 0;
  await Promise.all(P.map(async ([lq, F]) => { const [l, con] = lq.split(' ');
    const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.on('pageerror', e => { mal++; console.log('ERROR', e.message); });
    await p.goto(URL0 + '#pip'); await p.waitForSelector('#cq'); if (l === 'hr') { await p.click('[data-lang=hr]'); await p.waitForSelector('#cq'); }
    if (con) { await p.click(`[data-con="${con}"]`); await p.waitForTimeout(150); }
    for (const [q, si, no] of F) {
      const a = await p.locator('#charla > li.yo').count(); await p.fill('#cq', q); await p.press('#cq', 'Enter'); await p.waitForFunction(a => document.querySelectorAll('#charla > li.yo').length > a && !document.querySelector('.pens'), a);
      const r = await p.locator('#charla > li:last-child p').first().textContent(); n++; if (!si.test(r) || no?.test(r) || NADA.test(r) || FALLO.test(r)) { mal++; console.log(`MAL [${lq}] ${q}\n    ${r}`); } if (process.env.VER) console.log(`[${lq}] ${q}\n    ${r}`);
    } await c.close();
  }));
  await b.close(); console.log(mal ? `Fallos: ${mal} de ${n}` : `Todo bien: ${n} frases`); process.exit(mal ? 1 : 0);
})();
