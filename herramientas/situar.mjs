// Busca coordenadas de una dirección: node herramientas/situar.mjs "Calle del Pez 38" Madrid, o "Lamb's Conduit Street 51" London gb
// Usa Nominatim (OpenStreetMap, ODbL): como mucho cuatro consultas por minuto, de una en una. Normas: https://operations.osmfoundation.org/policies/nominatim/
const [calle, ciudad = 'Madrid', pais = 'es'] = process.argv.slice(2), u = new URL('https://nominatim.openstreetmap.org/search');
for (const [k, v] of Object.entries({ format: 'json', limit: 3, countrycodes: pais, addressdetails: 1, street: calle.replace(/^(.*?)[ ,]+(\d+)$/, '$2 $1'), city: ciudad })) u.searchParams.set(k, v);
const r = await (await fetch(u, { headers: { 'User-Agent': 'vairal-radar/1.0' } })).json();
for (const x of r) console.log(`[${(+x.lat).toFixed(6)}, ${(+x.lon).toFixed(6)}]  número ${x.address.house_number || 'NO ENCONTRADO'}  ${x.display_name}`); if (!r.length) console.log('sin resultados');
