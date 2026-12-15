#!/usr/bin/env node
// scripts/ciudades-prueba.mjs
// ============================================================
// Verifica el buscador de lugares (src/lib/ciudades.ts) con los datos reales de public/ciudades/:
//   · Todos los ficheros: JSON válido, nombre de fichero = dos primeras letras de cada nombre, orden por población,
//     coordenadas y husos válidos, «cerca de» solo en nombres repetidos, tamaño razonable.
//   · Cobertura: ciudades, pueblos y aldeas de todos los continentes (con su huso).
//   · Búsqueda: sin tildes, nombres tradicionales (Roma, Múnich), «pueblo, país», el nombre exacto primero,
//     lista vacía para lo que no existe y `null` solo cuando falla la red.
// Uso: node scripts/ciudades-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATOS = path.join(RAIZ, 'public', 'ciudades')

let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra !== '' ? '  → ' + extra : ''}`)
}

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'ciudades-'))
const salida = path.join(carpeta, 'ciudades.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/ciudades.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const C = await import(pathToFileURL(salida).href)

// El navegador pide /ciudades/xx.json: aquí se sirve desde public/ (y se puede simular un fallo de red)
let modoRed = 'normal'
globalThis.fetch = async url => {
  if (modoRed === 'caida') throw new TypeError('network')
  if (modoRed === 'html') return new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } })
  if (modoRed === 'error500') return new Response('x', { status: 500 })
  const f = path.join(DATOS, path.basename(String(url)))
  if (!fs.existsSync(f)) return new Response('no', { status: 404 })
  return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': 'application/json' } })
}

// ═══ 1. Los ficheros ═══
console.log('\n── Los ficheros de public/ciudades ──')
const ficheros = fs.readdirSync(DATOS).filter(f => f.endsWith('.json'))
let total = 0, mayor = 0, malClave = 0, malOrden = 0, malCoord = 0, malZona = 0, malCerca = 0, malTipo = 0, malPartido = 0, partidos = 0
const paises = new Set()
const zonasProbadas = new Map()
const datos = new Map()
for (const f of ficheros) datos.set(f.replace('.json', ''), JSON.parse(fs.readFileSync(path.join(DATOS, f), 'utf8')))
const clavesDe = fila => fila[0]
const repetidasEnFichero = new Map() // nombre normalizado + país → veces, para comprobar «cerca de» en todo el conjunto
for (const [, d] of datos) if (!d.d) for (const fila of d.c) { const k = `${fila[1]}|${C.normalizarBusqueda(fila[0])}`; repetidasEnFichero.set(k, (repetidasEnFichero.get(k) ?? 0) + 1) }
for (const f of ficheros) mayor = Math.max(mayor, fs.statSync(path.join(DATOS, f)).size)
for (const [clave, d] of datos) {
  let previa = Infinity
  for (const fila of d.c) {
    if (!d.d) total++
    const [nombre, pais, lat, lon, z, miles, cerca] = fila
    paises.add(pais)
    if (C.ficheroDeBusqueda(C.normalizarBusqueda(nombre), clave.length) !== clave) malClave++
    if (typeof clavesDe(fila) !== 'string' || !/^[A-Z]{2}$/.test(pais) || typeof miles !== 'number' || (cerca !== undefined && typeof cerca !== 'string')) malTipo++
    if (miles > previa + 1e-9) malOrden++
    previa = miles
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) malCoord++
    const zona = d.z[z]
    if (zona === undefined) malZona++
    else if (!zonasProbadas.has(zona)) zonasProbadas.set(zona, C.zonaValida(zona))
    // «cerca de» solo en nombres repetidos dentro del mismo país (el fichero de tres letras trae todas las repeticiones)
    if (cerca !== undefined && !d.d && (repetidasEnFichero.get(`${pais}|${C.normalizarBusqueda(nombre)}`) ?? 0) < 2) malCerca++
  }
  if (d.d) {
    partidos++
    // Un fichero partido apunta a otro con una letra más, y ese otro trae todo lo que el primero anuncia
    if (d.d !== clave.length + 1) malPartido++
    for (const fila of d.c) {
      const hijo = datos.get(C.ficheroDeBusqueda(C.normalizarBusqueda(fila[0]), d.d))
      if (!hijo || !hijo.c.some(x => x[0] === fila[0] && x[1] === fila[1] && x[2] === fila[2] && x[3] === fila[3])) malPartido++
    }
  }
}
ok(ficheros.length > 300, 'Hay cientos de ficheros (uno por cada par de letras, partidos si hace falta)', String(ficheros.length))
ok(total >= 190000, 'Cerca de 200 000 nombres de lugar (GeoNames desde 500 habitantes)', String(total))
ok(paises.size >= 230, 'Hay lugares de más de 230 países y territorios', String(paises.size))
ok(mayor < 260 * 1024, 'Ningún fichero pasa de 260 KB sin comprimir (≈ 80 KB comprimidos)', `${(mayor / 1024).toFixed(0)} KB`)
ok(malClave === 0, 'Cada nombre está en el fichero de sus primeras letras (generador y buscador normalizan igual)', String(malClave))
ok(partidos >= 3 && malPartido === 0, 'Los ficheros partidos (sa → san → sant) apuntan a uno con una letra más que trae lo que anuncian', `${partidos} partidos, ${malPartido} defectos`)
ok(malTipo === 0, 'Cada fila tiene nombre, país de dos letras y población numérica', String(malTipo))
ok(malOrden === 0, 'Dentro de cada fichero, de más a menos poblado', String(malOrden))
ok(malCoord === 0, 'Latitudes y longitudes dentro de rango', String(malCoord))
ok(malZona === 0 && [...zonasProbadas.values()].every(Boolean), 'Todos los husos existen en este navegador', `${zonasProbadas.size} husos distintos`)
ok(malCerca === 0, '«Cerca de» solo aparece en nombres repetidos del mismo país', String(malCerca))

// ═══ 2. Cobertura: de la megalópolis a la aldea ═══
console.log('\n── Cobertura ──')
const buscar = async (q, max = 8) => (await C.buscarCiudades(q, max)) ?? []
const primero = async (q, pais) => (await buscar(q, 30)).find(c => !pais || c.pais === pais)
const LUGARES = [
  ['Tokyo', 'JP', 35.7, 139.7, 'Asia/Tokyo'],
  ['Cercedilla', 'ES', 40.74, -4.06, 'Europe/Madrid'],           // pueblo de la sierra de Madrid
  ['Cangas de Onís', 'ES', 43.35, -5.13, 'Europe/Madrid'],       // villa asturiana
  ['Ushuaia', 'AR', -54.8, -68.3, 'America/Argentina/Ushuaia'],  // GeoNames da el huso propio de Ushuaia, no el de Punta Arenas
  ['Tromsø', 'NO', 69.65, 18.96, 'Europe/Oslo'],
  ['Longyearbyen', 'SJ', 78.22, 15.63, 'Arctic/Longyearbyen'],
  ['Nuuk', 'GL', 64.18, -51.72, ['America/Nuuk', 'America/Godthab']],
  ['Cusco', 'PE', -13.52, -71.97, 'America/Lima'],
  ['Hanga Roa', 'CL', -27.15, -109.43, 'Pacific/Easter'],
  ['Alice Springs', 'AU', -23.7, 133.88, 'Australia/Darwin'],
  ['Kathmandu', 'NP', 27.7, 85.32, 'Asia/Kathmandu'],
  ['Timbuktu', 'ML', 16.77, -3.0, 'Africa/Bamako'],
  ['Chefchaouen', 'MA', 35.17, -5.27, 'Africa/Casablanca'],
  ['Hallstatt', 'AT', 47.56, 13.65, 'Europe/Vienna'],             // menos de 1 000 habitantes
  ['Zermatt', 'CH', 46.02, 7.75, 'Europe/Zurich'],
  ['Hobart', 'AU', -42.88, 147.33, 'Australia/Hobart'],
  ['Reykjavik', 'IS', 64.14, -21.9, 'Atlantic/Reykjavik'],
]
for (const [nombre, pais, lat, lon, zona] of LUGARES) {
  const c = await primero(nombre, pais)
  const bien = c && Math.abs(c.latitud - lat) < 0.5 && Math.abs(c.longitud - lon) < 0.5
  ok(!!c && bien && [].concat(zona).includes(c.zona), `${nombre} (${pais}) está, bien situada y con su huso`, c ? `${c.latitud}, ${c.longitud}, ${c.zona}` : 'no aparece')
}

// ═══ 3. Búsqueda ═══
console.log('\n── Búsqueda ──')
const nombres = async (q, max) => (await buscar(q, max)).map(c => `${c.nombre}|${c.pais}`)
let r = await buscar('Cordoba')
ok(r.some(c => c.pais === 'ES') && r.some(c => c.pais === 'AR'), '«Cordoba» sin tilde encuentra Córdoba de España y de Argentina', r.map(c => c.pais).join(' '))
r = await buscar('múnich')
ok(r[0]?.pais === 'DE' && /^M[uü]n/.test(r[0].nombre), 'El nombre tradicional «Múnich» llega a Alemania', r[0]?.nombre)
r = await buscar('Roma')
ok(r[0]?.nombre === 'Roma' && r[0].pais === 'IT', '«Roma» da Roma (Italia) la primera, antes que otras Roma o Romans', `${r[0]?.nombre} ${r[0]?.pais}`)
r = await buscar('ciudad de mexico')
ok(r[0]?.pais === 'MX', '«Ciudad de México» sin tildes', r[0]?.nombre)
r = await buscar('sao paulo')
ok(r[0]?.pais === 'BR', '«São Paulo» sin tilde ni cedilla', r[0]?.nombre)
r = await buscar('Koln')
ok(r.some(c => c.pais === 'DE'), '«Koln» encuentra Köln', r.map(c => c.nombre).join(', '))
r = await buscar('washington')
ok(r[0]?.pais === 'US' && r[0].miles > 500 && !r[0].cerca, '«Washington»: la capital va la primera y sin «cerca de» (es la ciudad principal de ese nombre)', `${r[0]?.nombre} ${r[0]?.miles} ${r[0]?.cerca}`)
r = await buscar('santa cruz', 30)
ok(new Set(r.map(c => c.pais)).size > 3, '«Santa Cruz» sale de varios países', [...new Set(r.map(c => c.pais))].join(' '))
r = await buscar('Santa Cruz, Bolivia', 30)
ok(r.length > 0 && r.every(c => c.pais === 'BO'), '«Santa Cruz, Bolivia» solo da Bolivia', [...new Set(r.map(c => c.pais))].join(' '))
r = await buscar('Santa Cruz, bo', 30)
ok(r.length > 0 && r.every(c => c.pais === 'BO'), '«Santa Cruz, bo» (código de país) también', String(r.length))
r = await C.buscarCiudades('Santa Cruz, Bolivia', 30, 'en')
ok(r && r.length > 0 && r.every(c => c.pais === 'BO'), 'El país se reconoce en el idioma elegido («Bolivia» en inglés)', String(r?.length))
r = await C.buscarCiudades('Paris, Francia', 8, 'es')
ok(r && r[0]?.pais === 'FR', '«Paris, Francia»: el país en español', r?.[0]?.nombre)
r = await C.buscarCiudades('Paris, Germany', 8, 'en')
ok(r !== null && r.every(c => c.pais === 'DE'), '«Paris, Germany» no mezcla otros países', String(r?.length))
r = await buscar('San Miguel', 50)
const repetidas = r.filter(c => c.cerca)
ok(r.length === 50, '«San Miguel» llena la lista (hay cientos)', String(r.length))
ok(repetidas.length > 5 && repetidas.every(c => typeof c.cerca === 'string' && c.cerca.length > 1), 'Los «San Miguel» repetidos de un mismo país traen «cerca de» para distinguirlos', `${repetidas.length} de ${r.length}`)
const unicas = new Set(r.filter(c => c.pais === 'MX').map(c => `${c.nombre}|${c.cerca}`))
ok(unicas.size === r.filter(c => c.pais === 'MX').length, 'Dos «San Miguel» de México nunca se muestran idénticos', String(unicas.size))
ok((await buscar('a')).length === 0, 'Con un solo carácter no se busca nada')
ok((await buscar('  ')).length === 0, 'Con espacios no se busca nada')
ok((await buscar('Madrid, ')).length >= 0, 'Una coma sin país no rompe la búsqueda')
r = await C.buscarCiudades('zzzzqq')
ok(Array.isArray(r) && r.length === 0, 'Un nombre que no existe da una lista vacía, no un fallo', String(r))
r = await C.buscarCiudades('qx')
ok(Array.isArray(r) && r.length === 0, 'Un par de letras sin fichero (404) da una lista vacía', String(r))
r = await C.buscarCiudades('Madrid', 3)
ok(r.length === 3, 'Respeta el máximo pedido', String(r.length))
const exactoDespues = await buscar('Madrid', 8)
ok(exactoDespues[0].nombre === 'Madrid' && exactoDespues[0].pais === 'ES', 'El nombre exacto va antes que los que solo empiezan igual', exactoDespues.map(c => c.nombre).join(', '))

r = await buscar('san j', 8)
ok(r.length > 0 && r.every(c => /^san j/i.test(c.nombre)) && !r.some(c => /'/.test(c.nombre)), '«san j» da San José, San Juan… sin transliteraciones raras', r.map(c => c.nombre).join(', '))
for (const [q, pais] of [['La Habana', 'CU'], ['Calcuta', 'IN'], ['Oporto', 'PT'], ['Tesalonica', 'GR'], ['Kioto', 'JP'], ['Nueva York', 'US'], ['Londres', 'GB'], ['Pekin', 'CN'], ['Estambul', 'TR'], ['Ciudad de Panama', 'PA'], ['Marrakech', 'MA'], ['Munique', 'DE'], ['Francoforte', 'DE'], ['Wien', 'AT'], ['Genf', 'CH']]) {
  r = await buscar(q)
  ok(r[0]?.pais === pais, `El nombre tradicional «${q}» lleva a ${pais}`, `${r[0]?.nombre} ${r[0]?.pais}`)
}
r = await buscar('led')
ok(!r.some(c => c.nombre === 'LED'), 'Los códigos de aeropuerto de GeoNames (LED, MEX…) no se cuelan como nombres')
r = await buscar('Roma', 20)
ok(new Set(r.map(c => `${c.pais}|${c.latitud}|${c.longitud}`)).size === r.length, 'Un mismo lugar con varios nombres (Roma, Rome, Rom) sale una sola vez', String(r.length))
r = await buscar('Santa Cruz de la Sierra')
ok(r[0]?.pais === 'BO' && r[0].nombre === 'Santa Cruz de la Sierra' || r[0]?.nombre === 'Santa Cruz de la Sierra', 'Entre sus nombres, el oficial va antes que los alias', r[0]?.nombre)

// Fallos de red: `null` (para avisar a la persona), sin quedarse guardado
modoRed = 'caida'
ok((await C.buscarCiudades('Valparaiso')) === null, 'Sin red, la búsqueda devuelve null para avisar')
modoRed = 'error500'
ok((await C.buscarCiudades('Valparaiso')) === null, 'Un error del servidor también')
modoRed = 'html'
r = await C.buscarCiudades('Valparaiso')
ok(Array.isArray(r) && r.length === 0, 'Si el servidor responde con la página de la app, no hay fichero (lista vacía)', String(r))
modoRed = 'normal'
r = await C.buscarCiudades('Valparaiso')
ok(r !== null && r[0]?.pais === 'CL', 'Al volver la red, el fallo no se quedó guardado y se encuentra Valparaíso', r?.[0]?.nombre)

// ═══ 4. Ayudas ═══
console.log('\n── Ayudas ──')
ok(C.leerGrados('40,4168', 90) === 40.4168 && C.leerGrados('−3,7', 180) === null && C.leerGrados('-3,7038°', 180) === -3.7038, 'leerGrados admite coma, ° y signo', '')
ok(C.leerGrados('91', 90) === null && C.leerGrados('abc', 90) === null && C.leerGrados('', 90) === null, 'leerGrados rechaza lo fuera de rango y lo que no es un número')
const co = C.ciudadDeCoordenadas(40.4168, -3.7038, 'Europe/Madrid')
ok(co.pais === '' && /40\.42°/.test(co.nombre) && co.zona === 'Europe/Madrid', 'Un lugar escrito como coordenadas no tiene país', co.nombre)
ok(C.etiquetaCiudad(co, 'es') === co.nombre, 'Sin país, la etiqueta es solo el nombre (sin coma colgando)')
ok(C.etiquetaCiudad({ nombre: 'Cercedilla', pais: 'ES' }, 'es') === 'Cercedilla, España' && C.etiquetaCiudad({ nombre: 'Cercedilla', pais: 'ES' }, 'en') === 'Cercedilla, Spain', 'La etiqueta lleva el país en el idioma elegido')
ok(C.zonaValida('Europe/Madrid') && !C.zonaValida('Europa/Madrid'), 'zonaValida distingue zonas reales de inventadas')

// ═══ 5. Atribución y uso ═══
console.log('\n── Atribución (GeoNames, CC BY 4.0) y pantallas ──')
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8')
const ATRIB = 'Ciudades: GeoNames (CC BY 4.0)'
for (const f of ['src/components/SelectorCiudad.tsx', 'src/pages/CartaNatal.tsx']) ok(leer(f).includes(ATRIB), `${f} cita a GeoNames`)
for (const f of ['src/pages/Eclipses.tsx', 'src/pages/TresGrandes.tsx', 'src/pages/HorasPlanetarias.tsx']) ok(leer(f).includes('<SelectorCiudad'), `${f} usa el selector de lugar compartido (con su atribución)`)
const sinBuscador = ['src/pages/Eclipses.tsx', 'src/pages/TresGrandes.tsx', 'src/pages/HorasPlanetarias.tsx'].filter(f => /buscarCiudades|useBuscarCiudades/.test(leer(f)))
ok(sinBuscador.length === 0, 'Ninguna pantalla repite su propio buscador: todas usan el selector compartido', sinBuscador.join(', '))
const vercel = leer('vercel.json')
ok(/\/ciudades\//.test(vercel), 'vercel.json da caché larga a los ficheros de ciudades')

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} PRUEBA(S) FALLIDA(S)`)
process.exit(fallos === 0 ? 0 : 1)
