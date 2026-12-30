// Para las pruebas que no van del cuestionario del principio: deja dicho que ya se ha saltado
module.exports = () => { try { const m = JSON.parse(localStorage.getItem('vr-mad') || '{}') || {}; if (!m.pf) { m.pf = { no: 1 }; localStorage.setItem('vr-mad', JSON.stringify(m)); } } catch {} };
