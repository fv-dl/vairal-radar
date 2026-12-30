// Iconos: cada dibujo es un símbolo de index.html dentro de un cuadrado de color. El color dice a qué canal pertenece.
import { CANALES } from './textos.js';
const ICO = { cafes: 'taza', dulces: 'dulce', comer: 'comida', rapido: 'bocata', mercados: 'mercado', copas: 'copa', museos: 'museo', planes: 'entrada', fotos: 'sitio', belleza: 'labial', nuevo: 'c-nuevo', fuego: 'viral', limitada: 'chispa', dos: 'c-dos', lluvia: 'c-lluvia', gratis: 'c-gratis', reloj2: 'c-reloj2', barrios: 'pin', cafeteros: 'taza', compras: 'bolsas', dorada: 'chispa', frikis: 'friki', golosos: 'dulce', listos: 'estrella', noche: 'copa', primera: 'ruta', tapas: 'comida', tres: 'ruta' };
export const im3 = (n, c = '') => `<span class="q ${c}" aria-hidden="true"><svg class="i"><use href="#i-${ICO[n] || n}"/></svg></span>`;
export const canalDe = t => CANALES.findIndex(c => c.t?.includes(t));
export const COLOR = { cafes: 2, dulces: 2, comer: 1, rapido: 1, mercados: 1, copas: 3, ropa: 4, zapatos: 4, relojes: 5, friki: 5, regalos: 5, belleza: 5, museos: 6, planes: 6, fotos: 6 };
// El rombo de los barrios, como los carteles de las estaciones
export const mon3 = (b, c = '') => `<svg class="rombo ${c}" viewBox="0 0 64 44" aria-hidden="true"><path d="M32 3 61 22 32 41 3 22z"/><rect x="0" y="15" width="64" height="14"/><text x="32" y="26" text-anchor="middle">${String(b).replace(/^(El|La|Las|Los) /, '').slice(0, 3)}</text></svg>`;
// Personajes en peluche. Dos imágenes encima: la segunda sale al parpadear o al hablar.
const PIPS = new Set(['calma', 'habla', 'blink', 'feliz', 'hola', 'mapa', 'movil', 'piensa']);
export const pip = (pose = 'calma', c = '', alt = '') => `<span class="mun pip ${c}">${pose === 'calma' ? foto('pip-calma', alt) + foto('pip-habla', '', 'hab') + foto('pip-blink', '', 'gui') : foto(PIPS.has(pose) ? 'pip-' + pose : 't-' + pose, alt)}</span>`;
export const nuska = (pose = 'calma', c = '', alt = '') => `<span class="mun nus ${c}">${foto('nus-' + pose, alt)}${pose === 'calma' ? foto('nus-habla', '', 'hab') : ''}</span>`;
const TAM = { pip: [420, 412], nus: [398, 520], t: [420, 400] };
export const foto = (n, alt = '', c = '') => { const [w, h] = TAM[n.split('-')[0]]; return `<img class="${c}" src="app/img/p/${n}.webp" alt="${alt}" width="${w}" height="${h}" decoding="async">`; };
export const TRAMOS = [0, 20, 40, 60, 75];
export const tramo = n => TRAMOS.filter(x => n >= x).length - 1;
