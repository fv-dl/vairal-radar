// Iconos: cada dibujo es un símbolo de index.html dentro de un cuadrado de color. El color dice a qué canal pertenece.
import { CANALES } from './textos.js';
import { CIU } from './ciudad.js';
const ICO = { cafes: 'taza', dulces: 'dulce', comer: 'comida', rapido: 'bocata', mercados: 'mercado', copas: 'copa', museos: 'museo', planes: 'entrada', fotos: 'sitio', belleza: 'labial', nuevo: 'c-nuevo', fuego: 'viral', limitada: 'limitada', dos: 'c-dos', lluvia: 'c-lluvia', gratis: 'c-gratis', reloj2: 'c-reloj2', barrios: 'pin', cafeteros: 'taza', compras: 'bolsas', dorada: 'sol', frikis: 'friki', golosos: 'dulce', listos: 'estrella', noche: 'copa', primera: 'ruta', tapas: 'comida', tres: 'ruta' };
export const im3 = (n, c = '') => `<span class="q ${c}" aria-hidden="true"><svg class="i"><use href="#i-${ICO[n] || n}"/></svg></span>`;
const CN = CANALES.filter(c => c.id !== 'U'); export const canalDe = t => CN.findIndex(c => c.t?.includes(t));
// El color de cada tipo: el de su canal. Lo de ver y hacer se reparte en tres: museos, vistas y planes
const VER = { museo: 6, fotos: 7, mirador: 7, secreto: 7, parque: 7, experiencia: 8, evento: 8 }; export const kDe = t => VER[t] || canalDe(t);
export const COLOR = { cafes: 2, dulces: 2, comer: 1, rapido: 1, mercados: 1, copas: 3, ropa: 4, zapatos: 4, relojes: 5, friki: 5, regalos: 5, belleza: 5, museos: 6, planes: 8, fotos: 7, entrada: 8,
  taza: 2, dulce: 2, huevo: 2, bocata: 1, comida: 1, paella: 1, pizza: 1, bol: 1, taco: 1, hoja: 5, copa: 3, mesa: 1, bolsas: 4, vintage: 4, perfume: 3, joyas: 5, cable: 5, libro: 5, museo: 6, mirador: 7, centro: 5, gema: 2, viral: 1, siglo: 2, llave: 5, estrella: 3, nuevo: 5, corazon: 1, limitada: 2, pasos: 4, ruta: 4, calen: 4, fecha: 4, reloj2: 6, pin: 1, dos: 3, lluvia: 6, gratis: 6 };
// El timbre de los barrios: un sello con el borde picado y las tres primeras letras
const PICOS = (() => { const L = (n, dx, dy) => Array.from({ length: n }, () => { const p = (dx || dy) > 0 ? 1 : -1, u = 64 / 10, h = 44 / 7, k = dx ? u : h, r = 1.7, a = (k / 2 - r) * p, b = 2 * r * p, m = x => dx ? `h${x.toFixed(2)}` : `v${x.toFixed(2)}`; return `${m(a)}a${r} ${r} 0 0 0 ${dx ? `${b.toFixed(2)} 0` : `0 ${b.toFixed(2)}`}${m(a)}`; }).join(''); return `M0 0${L(10, 1, 0)}${L(7, 0, 1)}${L(10, -1, 0)}${L(7, 0, -1)}z`; })();
export const mon3 = (b, c = '') => `<svg class="timbre ${c}" viewBox="-1 -1 66 46" aria-hidden="true"><path d="${PICOS}"/><rect x="6" y="6" width="52" height="32"/><text x="32" y="28" text-anchor="middle">${String(b).replace(/^(El|La|Las|Los) /, '').slice(0, 3)}</text></svg>`;
// Personajes en peluche. Dos imágenes encima: la segunda sale al parpadear o al hablar.
const PIPS = new Set(['calma', 'habla', 'blink', 'feliz', 'hola', 'mapa', 'movil', 'piensa']);
export const pip = (pose = 'calma', c = '', alt = '') => `<span class="mun pip ${c}">${pose === 'calma' ? foto('pip-calma', alt) + foto('pip-habla', '', 'hab') + foto('pip-blink', '', 'gui') : foto(PIPS.has(pose) ? 'pip-' + pose : 't-' + pose, alt)}</span>`;
export const nuska = (pose = 'calma', c = '', alt = '') => `<span class="mun nus ${c}">${foto('nus-' + pose, alt)}${pose === 'calma' ? foto('nus-habla', '', 'hab') : ''}</span>`;
const TAM = { pip: [420, 412], nus: [398, 520], t: [420, 400] };
// Pip lleva la ropa de cada ciudad; Nuska es la misma en todas
export const DE = n => /^(?:a-)?(?:pip|t)-/.test(n) ? CIU.pip : 'p';
export const foto = (n, alt = '', c = '') => { const [w, h] = TAM[n.split('-')[0]]; return `<img class="${c}" src="app/img/${DE(n)}/${n}.webp" alt="${alt}" width="${w}" height="${h}" decoding="async">`; };
export const TRAMOS = [0, 20, 40, 60, 75];
export const tramo = n => TRAMOS.filter(x => n >= x).length - 1;
// El crédito de las calles, en cada dibujo que las lleva: lo pide su licencia
export const CRED = '<p class="cred cred--d">© <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p>';
