// ¿La pregunta va de otra cosa? Si va de cuentas, chistes, política o alarmas, Pip dice que no lo sabe en vez de enseñar un sitio al azar.
// Dos señales: 2, palabras de cultura general o de encargos al móvil. 1, la IA local no reconoce nada de lo suyo en la frase.
const LETRA = 'chistes?|adivinanzas?|poemas?|poesia|cuentos?|cancion|carta|redaccion|vic|viceve|pjesm\\w*|pric\\w|mail|pismo|sastavak|jokes?|riddles?|poems?|story|song|letter|essay|email';
const SOBRE = new RegExp([
  '^ (?:cuanto (?:es|son)|koliko je|what is|whats|how much is) \\d+ (?:\\w+ )?\\d+ ', ' \\d+ (?:mas|menos|por|entre|plus|minus|times|puta) \\d+ ', ' (?:la capital de|glavni grad|capital (?:city )?of) ',
  '^ (?:y |pero |a |and |i |so )?(?:quien (?:es|son|era|fue|gano|gana|va ganando|pinto|escribio|invento|descubrio|canta|manda)|tko (?:je|su|igra|pjeva|vodi)|who (?:is|are|was|were|won|wins|painted|wrote|invented|discovered|sings|sang|plays|killed)|whos) ',
  ` (?:cuenta\\w*|dime|dinos|escrib\\w*|inventa\\w*|haz(?:me|nos)?|redacta\\w*|ispricaj\\w*|reci|napisi\\w*|smisli\\w*|tell|write|make|give) (?:\\w+ ){0,2}(?:${LETRA}) `,
  ' (?:temporizador|recordatorio|recuerdame|despiertame|podsjeti\\w*|probudi me|remind me|wake me|(?:pon\\w*|postavi|set) (?:\\w+ )?(?:alarma?|timer|reminder)) ', ' (?:llama(?:d|me)? a (?:mi|mis|un|una)|nazovi (?:mi|moj\\w*|mog\\w*)|call (?:me|my)) ',
  ' (?:manda\\w*|envia\\w*|posalji\\w*|send) (?:\\w+ ){0,3}(?:correos?|mensajes?|whatsapp|emails?|mail|poruk\\w*|message|text) ', ' (?:que significa|que quiere decir|sto znaci|meaning of|what does \\w+(?: \\w+)? mean|sentido de la vida|smisao zivota) ',
  ' (?:presidente|presidenta|predsjedni\\w*|prime minister|elecciones|izbori|matematikom|python|javascript|acciones de|dionice|shares|election|bitcoin\\w*|deberes|domac\\w+ zadac\\w*|homework) ', ' (?:opin\\w*|piensas|mislis|think) (?:\\w+ ){0,3}(?:politic\\w*|guerra|rat[au]?|war|religi\\w*) ', ' (?:que hora es|koliko je sati|what time is it|whats the time) (?:en|u|in) ',
  ' (?:cuantos anos tienes|koliko imas godina|how old are you|tienes novi\\w|imas (?:decka|curu)|te quiero|volim te|i love you|marry me|(?:tu|tvoj\\w*|your) (?:madre|padre|novi\\w|hermano|mama|tata|mother|father|brother|name)|kako ti se zove) ',
  '^ (?:por que (?:el|la|los|las) (?:cielo|mar|luna|sol|gente|agua|hojas|gatos|perros)|zasto (?:je|su) (?:nebo|more|mjesec|sunce|ljudi|voda|lisce|macke|psi)|why (?:is|are|do|does) (?:the (?:sky|sea|moon|sun)|people|cats|dogs|leaves)) ',
  ' (?:cuanto mide|a que distancia esta la luna|koliko je visok\\w?|how tall is|how far is the moon) ', ' (?:como (?:hago|cocino|arreglo|se (?:escribe|cocina|arregla))|kako se (?:pise|veze|kuha|popravi\\w*)|how (?:do|can) (?:i|you|we) (?:make|tie|cook|fix|spell|write|bake)) ',
].join('|'));
// Preguntas de saber («cuántos», «cuál es el», «when will») que no nombran un sitio, una comida ni un plan: solo si tampoco hay tema
const DATO = /^ (?:y |and |a )?(?:cuant[oa]s|cuando|cual(?:es)? (?:es|son) (?:el|la|los|las)|que edad|donde nacio|how many|how old|when|what (?:is|are) the|where was|koliko|kada|koj[aei] (?:je|su)|gdje je roden\w?) /, LUGAR = / (sitios?|lugar(?:es)?|mejor(?:es)?|planes?|place|places|spot|best|plan|plans|mjest\w*|najbolj\w*|ir|visitar|comer|cenar|go|visit|eat|ici|otici|jesti) /;
const NORMAL = / (reserv\w*|rezerv\w*|book\w*|mesa|entradas?|tickets?|restaurante|restoran|bar|cafe|museo?|muzej|tienda|trgovina|shop|taller|curso|clases?|class|workshop|aprender|learn|radionic\w*|tecaj) /;
export const ajena = (n, E, conoce) => {
  if (SOBRE.test(n) && !NORMAL.test(n)) return 2; if (DATO.test(n) && !NORMAL.test(n) && !LUGAR.test(n)) return 1; if (!E) return 0; const t = Math.max(...E.ti), m = Math.max(...E.si), W = n.trim().split(' ').filter(w => w.length > 2);
  return t < 0.33 && m < 0.3 || t < 0.65 && m < 0.65 && W.length > 0 && !W.some(conoce) ? 1 : 0;
};
