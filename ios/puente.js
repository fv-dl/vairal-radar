// Puente entre la página y el iPhone. La app lo mete en la página antes de que empiece a cargar.
// Todo lo que se pide va por un solo sitio y vuelve como promesa: pide('ubicacion', { plazo: 9000 })
(() => {
  const PUBLICA = 'https://fv-dl.github.io/vairal-radar/', BASE = location.origin + '/';
  const pide = (que, datos) => webkit.messageHandlers.vairal.postMessage({ que, ...datos });
  const pon = (donde, que, valor) => Object.defineProperty(donde, que, { configurable: true, get: () => valor });

  // Ubicación: la pide la app una sola vez, no la página
  const fallo = code => ({ code, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  const punto = d => ({ timestamp: d.t, coords: { latitude: d.lat, longitude: d.lon, accuracy: d.pre, altitude: null, altitudeAccuracy: null, heading: d.rum, speed: d.vel } });
  const reparte = (d, si, no) => { if (d?.error || !d) no?.(fallo(d?.error || 2)); else si(punto(d)); };
  const siguen = new Map(); let ultimo = 0;
  pon(Navigator.prototype, 'geolocation', {
    getCurrentPosition(si, no, op) { pide('ubicacion', { edad: op?.maximumAge || 0, plazo: Number.isFinite(op?.timeout) ? op.timeout : 20000 }).then(d => reparte(d, si, no), () => no?.(fallo(2))); },
    watchPosition(si, no) { siguen.set(++ultimo, [si, no]); pide('sigue', { si: true }); return ultimo; },
    clearWatch(id) { if (siguen.delete(id) && !siguen.size) pide('sigue', { si: false }); },
  });
  pon(window, 'vairalPunto', d => { for (const [si, no] of [...siguen.values()]) reparte(d, si, no); }); // la llama la app cada vez que os movéis

  addEventListener('pageshow', e => { if (e.persisted && siguen.size) pide('sigue', { si: true }); }); // al volver de los créditos o la privacidad, la app había dejado de seguiros

  const permisos = navigator.permissions, pregunta = permisos?.query.bind(permisos);
  pon(Navigator.prototype, 'permissions', { query: d => d?.name === 'geolocation' ? pide('permiso').then(state => ({ name: d.name, state, onchange: null, addEventListener() {}, removeEventListener() {} })) : pregunta ? pregunta(d) : Promise.reject(new TypeError()) });

  // Vibración, que Safari no tiene
  Navigator.prototype.vibrate = p => { pide('vibra', { ms: [p].flat().filter((_, i) => !(i % 2)).reduce((a, x) => a + (+x || 0), 0) }); return true; };

  // Lo que se comparte o se copia lleva la dirección pública, no la de dentro de la app
  const fuera = s => String(s).split(BASE).join(PUBLICA), limpia = d => d?.url === undefined ? d : { ...d, url: fuera(new URL(d.url, BASE).href) };
  for (const f of ['share', 'canShare']) if (navigator[f]) { const antes = navigator[f].bind(navigator); Navigator.prototype[f] = d => antes(limpia(d)); }
  const papeles = navigator.clipboard; if (papeles) { const antes = papeles.writeText.bind(papeles); papeles.writeText = s => antes(fuera(s)); }

  // El micrófono de la página pediría dos permisos más. El teclado del iPhone ya tiene dictado
  for (const f of ['SpeechRecognition', 'webkitSpeechRecognition']) if (f in window) pon(window, f, undefined);

  // Cuando se ve la primera pantalla, la app quita la portada
  addEventListener('DOMContentLoaded', () => { const c = document.getElementById('cuerpo'), mira = () => { if (c?.hidden) return; o.disconnect(); requestAnimationFrame(() => pide('lista')); }, o = new MutationObserver(mira); if (c) o.observe(c, { attributes: true, attributeFilter: ['hidden'] }); mira(); });
})();
