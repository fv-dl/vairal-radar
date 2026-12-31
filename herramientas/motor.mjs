// Examen del motor de Pip y Nuska en los tres idiomas, sin navegador:  node herramientas/motor.mjs
// Con «--peor» enseña las frases inglesas que peor salen; con una frase, lo que entiende:  node herramientas/motor.mjs "no meat please" en londres
// Cada frase lleva los rasgos que tocan (3 mucho, 1 algo), los que no se quieren y las clases de sitio. La nota mira si los tres primeros sitios son de los que mejor cumplen eso: 1 es perfecto.
// Ninguna frase del examen se usó para afinar los vectores: si se afina otra vez, que siga siendo así. Las propias se miraron mientras se hacían las reglas; las del final, no: esa es la nota más limpia.
import fs from 'node:fs'; const RAIZ = new URL('..', import.meta.url), abre = f => fs.readFileSync(new URL(f, RAIZ)), { creaMente, encaja, abreRasgos, fichas } = await import(new URL('app/cerebro.js', RAIZ));
const M = creaMente(async (n, c) => { const b = abre('app/voz/' + n); return c === 1 ? JSON.parse(b) : c ? b.toString() : b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }), VOZ = ['es', 'hr', 'en']; for (const l of [0, 1, 2]) await M.carga(l);
const { rasgos: K, tipos: TI } = JSON.parse(abre('app/voz/red.json')), C = Object.fromEntries([['madrid', 'rasgos'], ['londres', 'rasgos-londres']].map(([c, r]) => { const R = abreRasgos(JSON.parse(abre(`datos/${r}.json`))); return [c, { R, L: JSON.parse(abre(`datos/${c}.json`)).sitios.filter(p => R.has(p.id)) }]; }));
// frase|en inglés|lo que pide|lo que no quiere|clases de sitio
const ES = `
algo para quedar como un rey delante de mis suegros|somewhere that makes me look like royalty in front of my in-laws|elegante3 bonito2 tranquilo2 wow1|barato1 picante1|restaurante espanola
un plan que mis amigas no hayan visto ni en tiktok|a plan my friends haven't even seen on TikTok|raro3 secreto3 grupo2 wow2|primera2|secreto experiencia
no puedo dar ni un paso más, quiero sentarme|I can't take another step, I want to sit down|tranquilo3 relax2 acogedor2 largo1|aventura3|cafe parque
sitio para hablar de cosas serias con mi pareja|a place to talk about serious things with my partner|tranquilo3 romantico2 acogedor2|animado3 musica1|cafe restaurante
me ha dejado la novia, sácame de casa|my girlfriend dumped me, get me out of the house|animado2 dulce1 contundente2 solo2|romantico3|pasteleria evento cafe
hoy cobro y me lo quiero gastar en mí|I got paid today and I want to spend it on myself|lujo3 moda2 relax2|barato2|belleza ropa perfume relojes
quedan diez días para fin de mes y tengo 5 euros|ten days till payday and I've got five euros|barato3 rapido1|lujo3|callejera parque
cena tranquila donde no haya guiris|a quiet dinner with no tourists around|barrio3 tranquilo3 castizo1|primera3 animado1|restaurante espanola
mi hermano cumple 30 y ya tiene de todo|my brother is turning 30 and already has everything|regalo3 raro2 coleccion2||gadgets regalos friki
primera cita y soy muy tímido, que haya algo de lo que hablar|first date and I'm really shy, something that gives us something to talk about|romantico2 hacer2 arte2 tranquilo2|noche1|museo experiencia cafe
llueve a mares y los niños se suben por las paredes|it's pouring down and the kids are climbing the walls|ninos3 techo3 hacer2|noche2|museo experiencia
tengo un resacón del quince|I've got a massive hangover|contundente3 tranquilo2 relax1|animado2 coctel3|brunch hamburguesa cafe
con el perro, que no nos miren mal|with the dog, and nobody giving us funny looks|naturaleza3 barrio2 acogedor1|elegante2|parque cafe
me apetece algo que pique hasta llorar|I fancy something so spicy it makes me cry|picante3 asia2||asiatico callejera
no quiero museos ni iglesias, enséñame algo distinto|I don't want museums or churches, show me something different|raro3 secreto2|arte2|secreto experiencia
sitio donde llevar a mi abuela de 85 que anda despacito|somewhere to take my 85 year old gran who walks slowly|tranquilo3 castizo2 acogedor2 historia1|aventura3 noche2|cafe pasteleria restaurante
estoy sola en madrid y no conozco a nadie|I'm on my own in the city and don't know anyone|solo3 hacer2 animado2 acogedor1|romantico2|experiencia evento cafe
quiero sentirme en Tokio por un rato|I want to feel like I'm in Tokyo for a while|asia3 raro1 friki1||asiatico matcha friki
algo vonito q ver cuando cae el sol|somthing beutiful to look at when the sun goes down|vistas3 bonito3 romantico1||mirador fotos
hace un calor que te mueres, dónde me meto|it's boiling hot, where can I hide|techo3 tranquilo1||museo helado centro
antojo de algo dulce pero no empalagoso|craving something sweet but not sickly|dulce3 artesano1||pasteleria helado
un rincón para leer dos horas sin que me echen|a corner where I can read for two hours without being thrown out|tranquilo3 solo2 largo3 cafe2|animado3 rapido2|cafe libros
donde se ponía hasta arriba la gente en la movida|where people partied hard back in the eighties|noche3 historia2 alternativo3 musica2|elegante1|copas
quiero gritar y soltar adrenalina|I want to scream and get the adrenaline going|aventura3 hacer2|tranquilo2|experiencia
qé puedo acer gratis esta tarde|what can i do for free this afternon|barato3 naturaleza1|lujo3|parque museo mirador
algo que dé un poco de miedo|something a bit scary|raro3 secreto1 historia1|ninos1|secreto experiencia
mi padre es de los de caña y tapa de toda la vida|my dad is an old school beer and tapas kind of man|castizo3 vino3 barrio2|moderno3|espanola
una tienda de esas que ya no quedan|one of those shops that hardly exist any more|castizo3 historia3 artesano2|moderno3|regalos secreto
vestirme diferente sin arruinarme|dress differently without going broke|moda3 alternativo2 barato3|lujo3|vintage ropa
nesecito un regalo ya, el cumple es en dos horas|I need a present right now, the birthday is in two hours|regalo3 rapido3||regalos libros perfume
quiero pedirle matrimonio y que se quede sin palabras|I want to propose and leave her speechless|romantico3 wow3 bonito3 vistas2|animado2|mirador restaurante parque
comer hasta reventar por poco|eat until I burst for very little money|contundente3 barato3|elegante2 lujo2|callejera hamburguesa asiatico
somos ocho y hay que gritar mucho|there are eight of us and we need to be loud|grupo3 animado3|tranquilo3 romantico2|copas espanola
un sitio donde se me pare el tiempo|a place where time stops|tranquilo3 historia2 acogedor2 largo1|animado2|cafe secreto museo
necesito respirar aire puro, estoy harto de coches|I need fresh air, I'm sick of cars|naturaleza3 tranquilo2 relax1||montana parque
no bebo alcohol, a dónde voy un viernes por la noche|I don't drink alcohol, where do I go on a Friday night|noche3 animado1 hacer1|coctel3 vino3|experiencia evento
que sea cuco, de los de foto para instagram|somewhere cute, the kind you photograph for Instagram|bonito3 wow1||fotos cafe
enseñar Madrid a unos primos en una tarde|show some cousins the city in one afternoon|primera3 bonito2 historia1|secreto1|mirador fotos museo
algo que no salga en las guías|something that isn't in the guidebooks|secreto3 raro2 barrio2|primera3|secreto
domingo por la mañana con ganas de rebuscar cacharros|Sunday morning and I feel like rummaging through old junk|manana3 alternativo2 historia1|lujo1|mercado vintage
un capricho carísimo por una vez en la vida|a ridiculously expensive treat for once in my life|lujo3 elegante2 wow2|barato3|restaurante joyas relojes
estamos aburridísimos y no nos apetece beber|we're bored stiff and don't feel like drinking|hacer3 grupo2|vino3 coctel3|experiencia
mi hija de 6 quiere ser princesa por un día|my six year old daughter wants to be a princess for a day|ninos3 bonito2 historia1 dulce1|noche2|museo pasteleria experiencia
mi chico es un friki de los cartuchos viejos|my boyfriend is a geek about old game cartridges|friki3 coleccion2 regalo2||friki
quiero volver a casa con algo hecho con mis propias manos|I want to go home with something I made with my own hands|hacer3 artesano3 aprender2||experiencia
soy vegana y mi novio muy carnívoro, ayuda|I'm vegan and my boyfriend loves meat, help|verde3 carne2 romantico1||restaurante hamburguesa
sin gluten y sin tonterías, cenar bien|gluten free and no nonsense, a good dinner|verde1 noche1 acogedor1|lujo1|restaurante
desayunar como dios manda|a proper breakfast|manana3 contundente2 cafe2||brunch cafe pasteleria
tengo una hora muerta antes del tren|I've got an hour to kill before my train|rapido3 cafe1|largo3 aventura2|cafe centro
una copa en un sitio donde parezca que somos espías|a drink in a place where we look like spies|coctel3 secreto3 elegante2 noche2|barato1|copas
me duele la espalda de tanto currar|my back hurts from working so much|relax3 tranquilo2|aventura3|belleza
algo fresquito que echarme a la boca paseando|something cold to nibble while we walk|dulce2 rapido3||helado callejera
pescado del bueno, nada de congelado|good fish, nothing frozen|mar3 castizo1||restaurante espanola mercado
quiero escuchar guitarra en directo y emocionarme|I want to hear live guitar and get emotional|musica3 noche2 castizo2||evento
un plan de chicas elegante pero sin arruinarnos|a classy girls' night without breaking the bank|elegante2 grupo3 barato2|lujo2|brunch copas
dónde se esconde la gente de aquí para comer|where do the locals hide to eat|barrio3 secreto2 castizo1|primera3|espanola restaurante
quiero que mi sobrino adolescente despegue los ojos del móvil|I want my teenage nephew to take his eyes off his phone|hacer3 friki2 aventura2||experiencia friki
algo con historia pero que no sea un rollo|something with history that isn't a bore|historia3 raro2|largo1|secreto museo
las zapatillas que no tiene nadie más en el insti|the trainers nobody else at school has|moda3 coleccion3||zapatos streetwear
algo calentito que hace un frio que pela|something warm, it's freezing out there|techo3 acogedor2 contundente2|naturaleza2|cafe espanola asiatico
oler bien, pero no como todo el mundo|smell good, but not like everyone else|raro2 artesano2 moda1 lujo1||perfume
madrugo mucho, qué hay abierto que merezca la pena|I get up very early, what's open that's worth it|manana3 tranquilo1|noche3|cafe mercado parque
no quiero hacer cola ni que me empujen|I don't want to queue or get shoved around|tranquilo3 secreto2|animado3 primera2|secreto
sorprender a un madrileño que se lo sabe todo|surprise a local who knows it all|secreto3 raro3 historia1|primera3|secreto
donde ver Madriz desde arriva sin pagar|where can i see the city from above without paying|vistas3 barato3|lujo3|mirador
busco inspiración, estoy bloqueada con un cuadro|I'm looking for inspiration, I'm stuck on a painting|arte3 tranquilo2 solo1||museo libros
para celebrar un ascenso con los del curro|celebrate a promotion with people from work|grupo3 animado2 coctel2|romantico2|copas restaurante
que me hagan un moño bonito para una boda|someone to do my hair up nicely for a wedding|elegante2 bonito2 moda1||belleza
mi madre es muy pija y nada le gusta|my mum is very posh and doesn't like anything|elegante3 lujo3 bonito2|alternativo2 barato2|restaurante cafe joyas
cena sin ruido que mi padre oye fatal|dinner with no noise, my dad is hard of hearing|tranquilo3 acogedor1|animado3 musica3|restaurante
un sitio con velas y poca luz|a place with candles and low light|romantico3 acogedor3 noche2||restaurante copas
algo loco a las tres de la mañana|something crazy at three in the morning|noche3 animado2 raro2|manana2|copas
kiero algo rapido y guarro, con queso chorreando|i want something quick and filthy, dripping with cheese|rapido3 contundente3 carne2|verde2 elegante2|hamburguesa callejera pizza
que los críos corran y yo me tome algo|let the kids run around while I have a drink|ninos3 naturaleza2 vino1|elegante2|parque
aprender a cocinar algo sin quemar la casa|learn to cook something without burning the house down|aprender3 hacer3||experiencia
me siento gris, dame color|I feel grey, give me some colour|bonito3 arte2 animado1|tranquilo1|fotos museo
tarde de chicos sin fútbol|lads' afternoon without football|grupo3 hacer2 friki1||experiencia friki copas
algo para mirar al cielo y no pensar|something to look at the sky and not think|tranquilo3 naturaleza2 vistas2 solo1|animado2|parque mirador montana
que no sea una cadena, por favor|not a chain, please|artesano2 barrio3|primera1|cafe restaurante
un café de verdad, no agua sucia|a real coffee, not dirty water|cafe3 artesano2||cafe
algo verde, espeso y japonés de beber|that thick green Japanese drink|asia3 cafe2 dulce1||matcha
ir de compras pero huyendo de las tiendas de siempre|go shopping but well away from the usual shops|moda3 alternativo3|primera1|vintage ropa streetwear
aniversario número 25, algo a la altura|25th anniversary, something that lives up to it|romantico3 elegante3 lujo2 wow1|barato2|restaurante
vienen mis suegros de Murcia y no han estado nunca|my in-laws are visiting and have never been here before|primera3 castizo2 historia1|alternativo2|museo espanola fotos
plan tonto de martes por la tarde|a silly little plan for a Tuesday afternoon|tranquilo1 barrio2 barato2|lujo1|cafe parque libros
quiero ponerme guapo para una entrevista|I want to look sharp for a job interview|moda3 elegante3||ropa zapatos belleza
estudiar con enchufe y sin que me pongan mala cara|study with a plug socket and no dirty looks|tranquilo3 largo3 solo2 cafe2|animado3|cafe
una merienda como las de mi abuela|an afternoon tea like my gran used to make|dulce3 castizo3 acogedor2|moderno2|pasteleria cafe
donde haya gente rara como yo|where there are weird people like me|alternativo3 raro2 friki2|elegante2|friki copas vintage
un sitio que parezca de película|a place that looks like it's out of a film|bonito3 wow2 historia1||fotos secreto
cansado de andar pero no quiero volver al hotel|tired of walking but I don't want to go back to the hotel|relax2 tranquilo2 acogedor2 techo1|aventura3|cafe
somos cuatro abuelos marchosos|we're four pensioners who love a party|grupo2 animado3 castizo2 musica1|aventura2|espanola evento
algo típico, pero típico de verdad, no para turistas|something typical, but really typical, not for tourists|castizo3 barrio3|primera2 moderno2|espanola
me gustaría tener algo que solo existan cien en el mundo|I'd love to have something only a hundred of exist in the world|coleccion3 raro2 lujo1||relojes streetwear friki
probar comida que no sepa ni pronunciar|try food I can't even pronounce|raro3 asia2||asiatico restaurante
mi pareja está enfadada conmigo, tengo que arreglarlo|my partner is cross with me, I have to fix it|romantico3 regalo2 dulce1||pasteleria joyas restaurante
queremos andar un buen rato y ver bichos|we want a good long walk and to see some wildlife|naturaleza3 aventura2||montana parque
un vinito al sol y a no hacer nada|a glass of wine in the sun and doing nothing|vino3 relax2 tranquilo1|aventura2|espanola copas
salir de fiesta sin acabar en un garito cutre|a night out without ending up in a grotty dive|noche3 animado3 elegante2|barato1|copas
sitio pequeñito donde el dueño te llame por tu nombre|a tiny place where the owner knows you by name|acogedor3 barrio3 castizo1|lujo2|cafe espanola
un detaye para la profe del niño, no muy caro|a little somthing for my son's teacher, not too pricey|regalo3 barato2 artesano1|lujo3|regalos libros
algo que hacer mientras mi mujer se prueba ropa|something to do while my wife tries clothes on|rapido2 solo2||cafe libros gadgets
quedada con los del foro de rol|meet up with the role playing forum lot|friki3 grupo3 largo1||friki copas
estoi triste y quiero chocolte|im sad and i want choclate|dulce3 acogedor2 solo1|picante1|pasteleria cafe
donde nadie me encuentre|where nobody can find me|secreto3 tranquilo3 solo2|animado3 primera2|secreto parque
me encantan los edificios viejos con techos altos|I love old buildings with high ceilings|historia3 arte3 bonito2|moderno1|museo secreto
no me lleves a sitios pijos, que me conozco|don't take me to posh places, I know what I'm like|barrio3 barato2 castizo1|lujo3 elegante3|espanola callejera
cenamos tarde, sobre las doce, algo decente|we eat late, around midnight, something decent|noche3 contundente1|manana2|restaurante hamburguesa
fardar de sitio delante de mi ex|show off in front of my ex|wow3 elegante2 bonito2|barato1|copas restaurante
algo zen|something zen|tranquilo3 relax3 asia1|animado3|parque belleza matcha
mi hijo colecciona cartas y me trae loco|my son collects cards and he's driving me mad|friki3 coleccion3 ninos2|noche1|friki
sin móviles ni pantallas, algo para hacer en familia|no phones or screens, something to do as a family|hacer3 ninos3||experiencia parque
un sitio de copas que no parezca un sitio de copas|a cocktail bar that doesn't look like a cocktail bar|coctel3 secreto3 raro2 noche1||copas
quiero vailar aunque sea malisima|I want to dance even though I'm terible|musica3 animado3 noche2 hacer1|tranquilo2|copas experiencia
regalarme algo que brille|treat myself to something that sparkles|lujo2 moda2 bonito2 regalo1||joyas
picar algo de pie entre puestos|grab a bite standing up between market stalls|animado2 rapido2 castizo1||mercado
me voy mañana y aún no he visto nada|I leave tomorrow and I haven't seen anything yet|primera3 wow1|largo2|fotos museo mirador
algo distinto pa una despedida de soltera sin penes de plástico|something different for a hen do, no plastic willies|grupo3 hacer3 raro2 animado1||experiencia
quiero estar a gusto, sin más|I just want to be comfy, nothing more|acogedor3 tranquilo3|animado2|cafe
dónde llevo a un japonés de negocios|where do I take a Japanese businessman|elegante3 castizo2 tranquilo2|picante1|restaurante espanola
una tarde con mi mejor amiga a la que no veo hace un año|an afternoon with my best friend who I haven't seen for a year|tranquilo2 acogedor3 largo3|rapido2|cafe brunch
algo artístico pero gamberro|something arty but cheeky|arte3 alternativo3|elegante2|secreto museo fotos
chuletón y a dormir la siesta|a big steak and then a nap|carne3 contundente3|verde2|restaurante espanola
sin azúcar, sin fritos, que estoy a dieta|no sugar, nothing fried, I'm on a diet|verde3 tranquilo1|dulce3 contundente3|restaurante brunch
masa finita con mucho horno de leña|thin crust and a proper wood fired oven|artesano2 contundente1||pizza
unas gafas o un bolso que no lleve todo el barrio|sunglasses or a bag that not everybody round here has|moda3 raro1 coleccion1||bolsas vintage
algo para mi cuñado, que es un cacharrero|something for my brother-in-law who loves gadgets|regalo3 friki2||gadgets
plan para cuando no hay plan|a plan for when there is no plan|raro2 barato1 hacer1||secreto experiencia
queremos nieve y botas|we want snow and boots|naturaleza3 aventura3||montana
donde se note que es navidad pero sin agobios|somewhere that feels like Christmas but without the crush|bonito3 tranquilo2 acogedor1|animado2|evento pasteleria
algo que huela a libro viejo|something that smells of old books|historia2 arte3 tranquilo2|moderno2|libros
no me pongas nada con pescado, soy alergica|nothing with fish please, I'm alergic|carne2 contundente1|mar3|hamburguesa pizza restaurante
mi amigo va en silla de ruedas y quiere vistas|my friend is in a wheelchair and wants a view|vistas3 grupo1|aventura3|mirador
me aburro sola en casa, son las siete|I'm bored at home alone, it's seven o'clock|solo3 animado1 techo1||cafe libros evento
quiero aprender algo curioso en menos de una hora|I want to learn something curious in under an hour|aprender3 rapido2 raro2|largo2|secreto museo
desconectar del curro, tengo la cabeza como un bombo|switch off from work, my head is pounding|relax3 tranquilo3 naturaleza1|animado3|belleza parque
tenemos a la niña con mi madre hasta las once y hace siglos que no salimos los dos solos|our little girl is with my mum until eleven and it's been ages since the two of us went out|romantico3 noche2 elegante1|ninos3|restaurante copas
hemos discutido porque ella quiere campo y yo quiero cañas, a ver si hay algo que nos valga a los dos|we had a row because she wants the countryside and I want beers, is there anything that suits us both|naturaleza3 vino3||parque espanola
un sitio para llorar agusto|a place to have a good cry|tranquilo3 solo3 secreto1|animado3|parque cafe
que no aya que reservar ni arreglarse|no booking and no dressing up|barrio3 rapido1 barato1|elegante3 lujo2|espanola callejera
`, HR = `
nešto čime ću impresionirati svekrvu|something to impress my mother-in-law|elegante3 bonito2 tranquilo1|alternativo2|restaurante cafe
noge mi otpadaju, gdje mogu sjesti u miru|my legs are killing me, where can I sit in peace|tranquilo3 relax2 acogedor2|aventura3 animado2|cafe parque
mjesto za koje ne znaju ni Madriđani|a place even the locals don't know about|secreto3 raro2|primera3|secreto
večera u miru bez turista|dinner in peace with no tourists|tranquilo3 barrio3|primera3 animado2|restaurante espanola
pada kiša i ne da mi se šetati|it's raining and I can't be bothered to walk|techo3 acogedor2|naturaleza2 aventura2|cafe museo
prvi spoj, ne želim ispasti štreber|first date, I don't want to look like a nerd|romantico3 acogedor2|friki2|copas cafe restaurante
dečko mi ima rođendan, a obožava animee|it's my boyfriend's birthday and he loves anime|friki3 regalo3 asia2||friki
imam još samo dvadeset eura za cijeli vikend|I've only got twenty euros left for the whole weekend|barato3 naturaleza1|lujo3|parque callejera museo
što raditi s klincima da se umore|what to do with the kids so they get tired out|ninos3 aventura2 hacer2 naturaleza1|tranquilo1|parque experiencia
mamurna sam, spasi me|I'm hungover, save me|contundente3 tranquilo2 cafe1|coctel3 animado2|brunch cafe
želim nešto ljuto da mi suze krenu|I want something so hot it brings tears to my eyes|picante3 asia1||asiatico callejera
baka i djed prvi put u Madridu, sporo hodaju|gran and grandad visiting for the first time, they walk slowly|primera3 tranquilo2 historia1|aventura3 noche2|museo fotos cafe
sama putujem i ne volim gužve|I'm travelling alone and I don't like crowds|solo3 tranquilo3|animado3|cafe museo parque
gdje se zalijepi pogled kad sunce zalazi|where the view leaves you glued to the spot at sunset|vistas3 bonito2 romantico1||mirador
nešto slatko za utjehu|something sweet for comfort|dulce3 acogedor2||pasteleria helado
da se osjećam kao u starom filmu|to feel like I'm in an old film|historia3 bonito3 elegante1|moderno2|cafe secreto
ekipa nas je deset, hoćemo buku i pivo|there are ten of us, we want noise and beer|grupo3 animado3 vino3|tranquilo3 romantico2|copas espanola
nemoj mi muzeje molim te|no museums please|animado1 hacer2 raro1|arte3|experiencia mercado parque
poklon za brata koji već sve ima|a present for a brother who already has everything|regalo3 raro2 coleccion1||gadgets regalos friki
želim se izgubiti u šumi na par sati|I want to get lost in the woods for a couple of hours|naturaleza3 aventura2 tranquilo2||montana
nešto što se radi rukama, glina, drvo, bilo što|something you do with your hands, clay, wood, whatever|hacer3 artesano3 aprender1||experiencia
kava koja nije spaljena|coffee that isn't burnt|cafe3 artesano1||cafe
hladno mi je i gladan sam|I'm cold and hungry|techo2 contundente3 acogedor2||espanola asiatico
nesto ludo o cemu cu pricati doma|something mad to tell people about back home|wow3 raro3||secreto experiencia
tajanstveno mjesto s dobrim pićem|a mysterious place with good drinks|coctel3 secreto3 noche2||copas
krpice koje nitko u Zagrebu nema|clothes nobody back home has|moda3 alternativo2 raro1||vintage ropa streetwear
imamo sat vremena do aviona|we have an hour before the flight|rapido3 cafe1|largo3|cafe centro
dvadeset godina braka, mora biti posebno|twenty years of marriage, it has to be special|romantico3 elegante3 lujo1 wow1|barato1|restaurante
ne jedem ništa što je imalo oči|I don't eat anything that ever had eyes|verde3 moderno1|carne3 mar3|restaurante brunch
gdje domaći idu nedjeljom ujutro|where the locals go on a Sunday morning|barrio3 manana3 castizo2|primera2|mercado cafe
pas je s nama, treba mu trčati|the dog is with us, he needs to run|naturaleza3 aventura1|elegante1|parque
glava mi puca od posla, hoću tišinu|work is doing my head in, I want silence|tranquilo3 relax3|animado3 musica2|parque belleza cafe
hoću se dotjerati i popiti nešto fino|I want to dress up and drink something fancy|elegante3 coctel3 noche2|barato2|copas
gdje mogu čitati cijelo popodne|where can I read all afternoon|tranquilo3 largo3 solo2 cafe1|rapido2 animado2|cafe libros
nešto jeftino, masno i brzo|something cheap, greasy and quick|barato3 rapido3 contundente3|verde2 elegante2|callejera hamburguesa
curi treba nešto lijepo za godišnjicu, nemam pojma|the missus needs something nice for our anniversary, no idea what|regalo3 romantico2 bonito2||joyas perfume regalos
kao da sam u Koreji|as if I were in Korea|asia3 picante1||asiatico
zelim svirku uzivo, ne DJ-a|i want a live gig, not a DJ|musica3 noche2||evento copas
bez alkohola, ali da je veselo|no alcohol, but still fun|animado3 hacer1|coctel3 vino3|experiencia evento
šefica dolazi na ručak|my boss is coming to lunch|elegante3 tranquilo2|alternativo2 barato1|restaurante
mami treba odmor od svih nas|mum needs a break from all of us|relax3 tranquilo2 solo1|ninos2|belleza
nešto za dušu|something for the soul|tranquilo2 arte2 bonito2 acogedor1||museo cafe parque
stare ulice i priče o duhovima|old streets and ghost stories|historia3 raro2 secreto2||secreto experiencia
tenisice u ograničenoj seriji|limited edition trainers|coleccion3 moda3||zapatos streetwear
negdje gdje se vidi cijeli grad a da ne platim ulaz|somewhere you can see the whole city without paying to get in|vistas3 barato3|lujo2|mirador
sin je lud za kockicama i figuricama|my son is mad about building bricks and little figures|friki3 ninos2 coleccion2||friki
dosadno nam je, izmisli nešto|we're bored, come up with something|hacer2 raro3 grupo1||experiencia secreto
trebam mjesto za razgovor, ozbiljan|I need a place for a chat, a serious one|tranquilo3 acogedor2|animado3 musica2|cafe
romantika, ali bez kiča|romance, but nothing tacky|romantico3 elegante2 tranquilo1||restaurante copas
vruće je za popizdit, spašavaj|it's sweltering, rescue me|techo2 dulce1||helado museo centro
nešto malo i toplo gdje te gazda pozdravi|somewhere small and warm where the landlord says hello|acogedor3 barrio3|lujo2|cafe espanola
hoću jesti ono što jedu pravi Španjolci|I want to eat what real Spaniards eat|castizo3 barrio2|asia2|espanola mercado
djevojačka večer, ali s klasom|a hen night, but classy|grupo3 elegante3 coctel2 animado1||copas experiencia
ribe, školjke, sve iz mora|fish, shellfish, everything from the sea|mar3 vino1||restaurante espanola
danas častim sebe|today I'm treating myself|lujo3 relax1|barato2|belleza restaurante perfume
nesto za djecu kad je vani zima|something for the children when it's winter outside|ninos3 techo3 hacer1|naturaleza2|museo experiencia
gdje su umjetnici i čudaci|where are the artists and the oddballs|alternativo3 arte3 raro1|elegante2|vintage copas libros
kćeri tinejdžerki je sve glupo|my teenage daughter thinks everything is stupid|moda2 moderno2 wow2|historia2|matcha fotos streetwear
lagana večera, ne želim se prejesti|a light dinner, I don't want to overeat|verde3 tranquilo1|contundente3|restaurante asiatico
utorak navečer, svi rade, a meni se izlazi|Tuesday night, everyone is working and I want to go out|noche3 animado2 solo2||copas evento
želim zaprositi curu, pomozi|I want to propose to my girlfriend, help|romantico3 bonito3 vistas2 wow2|animado2|mirador parque restaurante
starinska trgovina s drvenim policama|an old fashioned shop with wooden shelves|castizo3 historia3 artesano1|moderno3|regalos secreto
kolač i dugi tračevi s prijateljicama|cake and a long gossip with my girlfriends|dulce3 largo3 acogedor2 grupo1|rapido2|cafe pasteleria
nisam za skupo ni za fensi|I'm not into expensive or fancy|barato3 barrio2|lujo3 elegante3|espanola callejera
neka me netko nauči kuhati|let someone teach me to cook|aprender3 hacer3||experiencia
miris koji nitko drugi neće imati|a scent nobody else will have|raro2 artesano2 lujo1||perfume
rano se budm, svi spavaju|I wake up early, everyone else is asleep|manana3 solo2 tranquilo1|noche3|cafe parque
zelim nesto japansko ali ne susi|i want something japanese but not sushi|asia3 cafe1|mar2|asiatico matcha
da mi srce luppa|something that gets my heart racing|aventura3 hacer2 wow1|relax2 tranquilo2|experiencia
mjesto za fotku od koje će svi puknuti|a spot for a photo that will blow everyone away|bonito3 wow3||fotos mirador
ručak s malom bebom, da nitko ne gunđa|lunch with a small baby and nobody moaning|ninos3 acogedor2|elegante2 noche1|restaurante brunch
imam dva sata i nikakvu ideju|I've got two hours and no ideas|raro1 bonito1 rapido1|largo1|secreto fotos cafe
tata voli stare satove|dad loves old watches|historia1 coleccion2 regalo2||relojes vintage
stara muzika, ploče, dobra atmosfera|old music, vinyl, a good atmosphere|musica3 alternativo3|moderno1|vintage copas
nešto mirno poslije sprovoda|something peaceful after a funeral|tranquilo3 acogedor2|animado3 musica2|cafe parque
velika porcija mesa i ništa salate|a big portion of meat and no salad|carne3 contundente3|verde3|restaurante hamburguesa
bilo što samo ne još jedan trgovački centar|anything but another shopping centre|raro2 secreto1 barrio1|moda1|secreto parque mercado
sitnica za kolegicu do deset eura|a small gift for a colleague, up to ten euros|regalo3 barato3|lujo3|regalos libros
kuda poslije ponoći kad smo još budni|where to go after midnight when we're still awake|noche3 animado2|manana2|copas callejera
nešto zeleno usred betona|something green in the middle of the concrete|naturaleza3 tranquilo2||parque
prijatelj arhitekt dolazi u posjet|an architect friend is coming to visit|arte3 moderno1 historia2||museo secreto
da nije dosadno mužu koji mrzi kupovinu|something that won't bore a husband who hates shopping|hacer2 vino1 friki1|moda3|experiencia gadgets espanola
sve sam već vidio, iznenadi me|I've seen it all already, surprise me|raro3 secreto3|primera3|secreto
božićni ugođaj bez guranja|Christmas atmosphere without the pushing and shoving|bonito3 acogedor2 tranquilo2|animado2|evento pasteleria
učim za ispit, trebam mir i struju|I'm studying for an exam, I need peace and electricity|tranquilo3 largo3 solo2 cafe1|animado3|cafe libros
piknik, al negdje ljepo|a picnic, but somewhere prety|naturaleza3 bonito3 relax1||parque
nešto hrskavo i toplo za usput|something crunchy and warm to take away|rapido3 contundente1||callejera pasteleria
gospodski doručak u krevetu, ali vani|a lordly breakfast in bed, only outside|manana3 elegante2 lujo2 acogedor1||brunch cafe
ne bih opet tapas, daj nešto drugo|not tapas again, give me something else|asia1 moderno2|castizo3|asiatico pizza restaurante
muž bi pio vino, a ja bih gledala ljude|my husband would have wine and I'd watch the people|vino3 animado2||espanola copas
zanima me povijest, ali me vodiči uspavljuju|I'm interested in history but guides send me to sleep|historia3 raro2|largo1|secreto
osjećam se usamljeno večeras|I feel lonely tonight|solo3 acogedor3 animado1 noche1|romantico3|cafe evento
puna mi je kapa starog grada, dajte nešto novo|I'm fed up with the old town, give me something new|moderno3 alternativo1|historia2 castizo2|museo restaurante centro
nešto kao kod bake na ručku|something like lunch at gran's|castizo2 contundente3 acogedor3|moderno2|espanola
kava s kolegom, ali da ispadnem kul|coffee with a colleague, but I want to look cool|moderno3 cafe3 bonito1||cafe
gdje se igraju odrasli|where do grown ups go to play|hacer3 grupo2 friki2|ninos1|experiencia friki
kupila bih torbu, ali ne kao svi|I'd like to buy a bag, but not like everyone else's|moda3 raro1 artesano2||bolsas vintage
hodali bismo po suncu i ništa ne trošili|we'd walk in the sun and not spend anything|barato3 naturaleza2|lujo2 techo1|parque mirador
želim si srediti nokte i zaboraviti na sve|I want to get my nails done and forget everything|relax3 bonito1||belleza
malo luksuza za malo novaca|a bit of luxury for not much money|elegante3 barato3|lujo1|cafe copas perfume
`;
// Solo en inglés: frase|lo que pide|lo que no quiere|clases de sitio. En la segunda lista, las que se escribieron al final, sin mirar antes qué salía
const EN = `
quiet place to read|tranquilo3 solo2 largo1|animado2|libros cafe
somewhere romantic but not expensive|romantico3 barato2|lujo3|restaurante cafe
kids and rain|ninos3 techo3||museo experiencia
not touristy|barrio3 secreto1|primera3|espanola
hidden bar|secreto3 coctel2 noche1||copas
something geeky|friki3||friki
cheap eats near me|barato3 rapido1|lujo2|callejera
best rooftop for sunset|vistas3 bonito1||mirador copas
a cosy cafe on a cold day|acogedor3 cafe3 techo1||cafe
live jazz tonight|musica3 noche2||copas evento
a fancy dinner for our anniversary|elegante3 romantico3 lujo2|barato1|restaurante
where can I take my parents, they don't like noise|tranquilo3 elegante1|animado3 musica2|restaurante
vegan burger|verde3 carne1 contundente1||hamburguesa restaurante
no meat please|verde3|carne3|restaurante
fresh oysters and white wine|mar3 vino3|carne1|restaurante mercado
Japanese stationery and cute pens|asia3 regalo2 bonito1||regalos
a proper pint in an old pub|vino3 castizo2 historia2|moderno2|copas
somewhere to dance until late|animado3 musica3 noche3|tranquilo2|copas
matcha latte|asia2 cafe3||matcha
the best brunch for a lazy Sunday|manana3 largo2 relax1|rapido1|brunch
second hand clothes and vinyl records|alternativo3 moda2 musica2|lujo2|vintage
a gift for my mum under twenty pounds|regalo3 barato2|lujo3|regalos
something handmade by a real craftsman|artesano3 regalo1||regalos secreto
pottery class with friends|hacer3 artesano3 grupo2 aprender1||experiencia
escape room for six people|hacer3 grupo3||experiencia
a long walk in the woods|naturaleza3 aventura2|techo1|montana parque
I'm exhausted, I need a massage|relax3 tranquilo2|aventura2|belleza
free museum on a rainy afternoon|barato3 techo3 arte3|lujo2|museo
modern art but not too crowded|arte3 moderno2 tranquilo2|animado2|museo
a secret garden in the middle of the city|secreto3 naturaleza3 tranquilo2 bonito1||parque secreto
Korean fried chicken|asia3 contundente2 carne2||asiatico
the spiciest noodles in town|picante3 asia3||asiatico
gelato for the children|dulce3 ninos2||helado
where do celebrities eat|lujo3 elegante2|barato2|restaurante
limited edition sneakers|coleccion3 moda3||zapatos streetwear
a shop full of manga and anime figures|friki3 asia2 coleccion2||friki
Pokemon cards|friki3 coleccion3||friki
vintage watch shop|coleccion2 historia1 lujo1||relojes vintage
a perfume nobody else wears|raro2 lujo1 artesano1||perfume
it's hot, somewhere cool inside|techo3|naturaleza1|museo centro
lunch in under twenty minutes|rapido3|largo3|callejera
stay for hours with my laptop|largo3 cafe2 tranquilo2|rapido2|cafe
where to go alone without feeling weird|solo3 acogedor1|grupo2|cafe museo
big group birthday dinner|grupo3 animado2|romantico1|restaurante
stunning place for photos|bonito3 wow2||fotos mirador
spooky history and ghosts|historia3 raro2||secreto experiencia
my first time in the city|primera3||mirador museo fotos
I've seen all the famous sights already, what else is there|secreto3 raro2|primera3|secreto
traditional food, no frills|castizo3 contundente1|elegante2 moderno1|espanola
hearty stew for a freezing night|contundente3 acogedor1||restaurante espanola
something light and healthy|verde3|contundente3|restaurante
I hate queues and crowds|tranquilo3 secreto1|animado3|
too tired to walk much|tranquilo2 relax2|aventura3|cafe
nothing posh, we're in jeans|barrio2 barato1|elegante3 lujo2|
cocktails with a view|coctel3 vistas3||copas mirador
no alcohol tonight|noche1|coctel3 vino3|
pancakes at eight in the morning|manana3 dulce2||brunch
churros with chocolate|dulce3 castizo2||pasteleria
kayaking or climbing, something with adrenaline|aventura3 hacer2|relax2|experiencia montana
handbags and jewellery for a special occasion|moda3 lujo2 elegante2||bolsas joyas
a bookshop with a cat|raro1 acogedor2 tranquilo2||libros
flea market finds|alternativo2 barato2||mercado vintage
a walk by the river with my dog|naturaleza3||parque
wow my friends|wow3||
learn something new without falling asleep|aprender3 hacer2||museo experiencia
a really good croissant|dulce3 manana1||pasteleria
strange little museum nobody talks about|raro3 secreto3|primera2|museo secreto
meat, meat and more meat|carne3 contundente2|verde2|restaurante hamburguesa
halal kebab late at night|carne2 noche3 rapido1||callejera
an evening with my wife without the children|romantico3 noche2|ninos3|restaurante
less noise, more plants|tranquilo3 naturaleza3|animado3|parque
gothic punk goths and tattoos|alternativo3|elegante1|vintage ropa
`, NUEVAS = `
a peaceful spot to write my diary|tranquilo3 solo2 acogedor1|animado2|cafe parque libros
no screaming kids, just a calm coffee|tranquilo3 cafe3|ninos3 animado2|cafe
we want a romantic picnic with a sunset|romantico3 naturaleza2 vistas3||parque mirador
a pub that hasn't changed in a hundred years|castizo3 historia3 vino2|moderno2|copas espanola
a museum that isn't boring for my ten year old|ninos3 hacer2 aprender2||museo experiencia
I can only spend ten pounds on food|barato3|lujo3|callejera restaurante
a bar where nobody is taking selfies|barrio3 tranquilo1|moderno1 primera2|copas
retro consoles and arcade machines|friki3 hacer2||friki copas experiencia
it's freezing, I want soup|contundente3 techo2 acogedor2|naturaleza2|restaurante asiatico
no seafood, my wife is allergic|carne1 contundente1|mar3|restaurante
the most over the top dessert in town|dulce3 wow3||pasteleria helado
a tasting menu worth saving up for|lujo3 elegante3 wow2|barato2|restaurante
where to buy a nice bottle of wine as a thank you|vino3 regalo3||mercado regalos
hunting for old postcards and coins|coleccion3 historia2||vintage mercado
a tailor who makes suits by hand|moda3 artesano3 elegante3||ropa
party until sunrise|animado3 noche3 musica2|tranquilo3|copas
breakfast by myself with a book|manana3 solo3 tranquilo2|grupo2|cafe brunch
a workshop where we both make a ring|hacer3 artesano3 romantico2||experiencia joyas
climb something high and see everything|aventura3 vistas3|techo2|montana mirador
somewhere cool in the shade when it's boiling|naturaleza2 relax2 techo1||parque museo
hot pot with the whole gang|asia3 grupo3 picante2 contundente1||asiatico
vegetarian tapas|verde3 castizo1|carne3|restaurante espanola
sour sweets and weird crisps from Japan|asia3 dulce2 raro2||regalos friki
a place that will blow my parents away|wow3 elegante1||restaurante mirador
not a chain, somewhere with character|barrio3 artesano1 raro1||restaurante cafe
silence please|tranquilo3|animado3|
rock bar with cheap beer|musica3 vino2 barato2 alternativo2|elegante2|copas
fossils and dinosaurs|ninos2 aprender3 historia1||museo
a present for a baby|regalo3 ninos2||regalos
quick coffee before my train|cafe3 rapido3|largo3|cafe
a street where people actually live|barrio3 castizo1|primera3|mercado secreto
candles, plants and pretty things for my flat|bonito3 regalo2||regalos
`;
// Lo que tiene que quedar negado, y nada más
const NIEGA = `
I don't want museums or churches, show me something different|want museums churches
no kids but fun|kids
anything but sushi|sushi
I'm sick of tapas|tapas
too many people here|people
gluten free pizza|gluten
free museum|
a kid-free evening|kid
non-touristy bar|touristy
not a tourist trap|tourist trap
less noise please|noise please
too noisy, somewhere else|noisy
too tired to walk|walk
I don’t drink|drink
dont want anything loud|want anything loud
away from the crowds|crowds
rather than tapas|tapas
hardly any people|any people
why don't we go dancing|
nothing beats a good burger|
I've never tried ramen|
can't find a present for dad|
not too expensive|
I don't mind walking|
I wouldn't mind a cocktail|
isn't there a quiet cafe|
can't wait to eat ramen|
not only burgers|
lunch in less than twenty minutes|
a gift for no more than ten pounds|
money's no object|
I haven't got much time|
I fancy a fancy dinner|
I don't fancy sushi|want sushi
`;
const saca = s => Object.fromEntries(s.split(' ').filter(Boolean).map(x => [x.slice(0, -1), +x.slice(-1)])), lista = s => s.trim().split('\n').map(l => l.split('|')), dos = (S, i) => lista(S).map(([q, e, a, b, c]) => ({ q: i ? e : q, si: saca(a), no: saca(b), ti: c.split(' ').filter(Boolean) })), una = S => lista(S).map(([q, a, b, c]) => ({ q, si: saca(a), no: saca(b), ti: c.split(' ').filter(Boolean) }));
const orden = V => [...V].map((x, i) => [x, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
if (process.argv[2] && process.argv[2] !== '--peor') { const [,, q, l = 'en', c = 'madrid'] = process.argv, E = M.piensa(q, VOZ.indexOf(l)); if (!E) console.log('No entiende nada'); else { const d = (V, N, u) => orden(V).filter(x => x[0] > u).slice(0, 5).map(([x, i]) => `${N[i]} ${x.toFixed(2)}`).join(', ') || 'nada'; console.log(`Quiere: ${d(E.si, K, 0.12)}\nNo quiere: ${d(E.no, K, 0.25)}\nClases: ${d(E.ti, TI, 0.2)}${E.dudas.length ? '\nNo conoce: ' + E.dudas.join(' ') : ''}`); C[c].L.map(p => [encaja(E, C[c].R.get(p.id), p.t), p.n]).sort((a, b) => b[0] - a[0]).slice(0, 6).forEach(x => console.log(x[0].toFixed(2), x[1])); } process.exit(0); }
// sitios: lo buenos que son los tres primeros, contra los tres mejores posibles. rasgos: cuántos de los que más tocan salen entre los cinco primeros. vetados: veces que asoma arriba algo que no se quería. azar: la nota de elegir sin entender
function nota(o, li, c) { const { L, R } = C[c], E = M.piensa(o.q, li), n = Math.max(Math.hypot(...Object.values(o.si)) / 3, 0.3), g = L.map(p => { const v = R.get(p.id); let s = o.ti.includes(p.t) ? 0.55 : 0; for (const k in o.si) s += o.si[k] / 3 / n * v[K.indexOf(k)]; for (const k in o.no) s -= 0.7 * o.no[k] / 3 / n * v[K.indexOf(k)]; return Math.max(0, s); }), m = [...g].sort((x, y) => y - x).slice(0, 3).reduce((x, y) => x + y) / 3, az = m ? g.reduce((x, y) => x + y) / g.length / m : 0; if (!E) return { q: o.q, s: 0, r: 0, v: 0, az, T: [] };
  const top = L.map((p, i) => [encaja(E, R.get(p.id), p.t), i]).sort((x, y) => y[0] - x[0]).slice(0, 3), T = orden(E.si).slice(0, 5).map(x => K[x[1]]), F = Object.keys(o.si).filter(k => o.si[k] > 1); return { q: o.q, s: m ? top.reduce((x, [, i]) => x + g[i], 0) / 3 / m : 0, r: F.length ? F.filter(k => T.includes(k)).length / F.length : 1, v: Object.keys(o.no).some(k => o.no[k] > 1 && T.slice(0, 3).includes(k)) ? 1 : 0, az, T, si: Object.keys(o.si) }; }
const mal = [], F = {}, fila = (n, L, li, c = 'madrid') => { const N = L.map(o => nota(o, li, c)), me = k => N.reduce((x, y) => x + y[k], 0) / N.length; F[n] = me('s'); console.log(n.padEnd(42), String(L.length).padStart(4), ...['s', 'r', 'v', 'az'].map(k => me(k).toFixed(3).padStart(8))); return N; };
console.log(' '.repeat(42), 'frases'.padStart(4), ' sitios  rasgos vetados    azar'); fila('Español', dos(ES), 0); fila('Croata', dos(HR), 1); fila('Inglés, las mismas del español', dos(ES, 1), 2); fila('Inglés, las mismas del croata', dos(HR, 1), 2); const P = [...fila('Inglés, frases propias', una(EN), 2), ...fila('Inglés, las escritas al final', una(NUEVAS), 2)]; fila('Inglés, propias y del final, en Londres', [...una(EN), ...una(NUEVAS)], 2, 'londres');
if (process.argv[2] === '--peor') { console.log(); P.sort((a, b) => a.s - b.s).slice(0, 25).forEach(x => console.log(x.s.toFixed(2), x.q, '| tocaba', x.si?.join(' '), '| sale', x.T.join(' '))); }
if (F['Inglés, las mismas del español'] < F.Español - 0.02) mal.push('el inglés entiende peor que el español las mismas frases'); if (F['Inglés, las mismas del croata'] < F.Croata - 0.02) mal.push('el inglés entiende peor que el croata las mismas frases');
for (const [q, x] of lista(NIEGA)) { const n = fichas(q, 2).filter(f => f[1]).map(f => f[0]).join(' '); if (n !== x) mal.push(`«${q}» niega «${n}» y tocaba «${x}»`); }
// El español y el croata no cambian al tocar el inglés: huella de los tres rasgos y la clase que salen primero en cada frase. Si se cambian a propósito, se apunta aquí la nueva
const HUELLA = '3ujeac'; { let h = 5381; for (const [S, li] of [[ES, 0], [HR, 1]]) for (const o of dos(S)) { const E = M.piensa(o.q, li); for (const c of E ? [...orden(E.si).slice(0, 3), ...orden(E.no).slice(0, 1), orden(E.ti)[0]].map(x => x[1]).join() : 'nada') h = (h * 33 ^ c.charCodeAt()) >>> 0; } const x = h.toString(36); if (x !== HUELLA) mal.push(`el español o el croata han cambiado: la huella es ${x} y era ${HUELLA}`); }
// Los vectores: tantas filas como palabras, y un tamaño parecido al del español
{ const t = l => abre(`app/voz/${l}.bin`).length, n = abre('app/voz/en.txt').toString().split(' '); if (t('en') !== n.length * 97) mal.push('en.bin y en.txt no cuadran'); if (t('en') > 1.5 * t('es')) mal.push('en.bin pesa demasiado'); if (new Set(n).size !== n.length) mal.push('hay palabras repetidas en en.txt'); }
console.log(mal.length ? '\nMAL\n' + mal.join('\n') : '\nTodo bien'); process.exit(mal.length ? 1 : 0);
