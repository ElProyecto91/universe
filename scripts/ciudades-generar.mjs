#!/usr/bin/env node
// scripts/ciudades-generar.mjs
// ============================================================
// Genera public/ciudades/<letras>.json: las localidades del mundo (ciudades, pueblos y aldeas desde 500 habitantes, más las
// cabeceras de municipio aunque sean menores), con coordenadas y huso horario, partidas por las primeras letras del nombre
// para que el buscador descargue solo el trozo que necesita (de unos pocos KB a ≈ 70 KB comprimidos) y nunca consulte un
// servicio externo.
//
// Datos: GeoNames «cities500» (https://www.geonames.org), licencia CC BY 4.0 → hay que citarlos (la pantalla lo hace).
// El huso horario de cada lugar es el que trae GeoNames (zona IANA propia del lugar, también para fechas antiguas).
//
// Regenerar (solo hace falta si cambia la lista de nombres alternativos o los criterios):
//   npm install --no-save cities-500-structured@1.0.1      (solo se usa su fichero cities500.txt)
//   node scripts/ciudades-generar.mjs
// El paquete no es dependencia del proyecto: el resultado se guarda en public/ciudades/.
//
// Formato de cada fichero:  { "z": ["Europe/Madrid", …], "c": [[nombre, país ISO, latitud, longitud, índice en z, miles de habitantes, cerca?], …], "d": 3? }
// · «cerca» solo aparece cuando hay otra localidad con el mismo nombre en el mismo país: es la ciudad grande más próxima
//   (≥ 50 000 habitantes) y sirve para distinguirlas en la lista («Cerca de Guadalajara»).
// · Dentro de cada fichero las localidades van ordenadas de mayor a menor población.
// · Los ficheros que serían demasiado grandes (sa.json) se parten por la letra siguiente: sa.json conserva solo las
//   localidades de ≥ 20 000 habitantes y lleva «d»: 3 (hay que buscar con tres letras), y el resto está en san.json,
//   sal.json…, que sí traen todas las de ese nombre y pueden partirse a su vez («d»: 4, sant.json…) hasta cuatro letras.
// ============================================================

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SALIDA = path.join(RAIZ, 'public', 'ciudades')
const ORIGEN = path.join(RAIZ, 'node_modules', 'cities-500-structured', 'dist', 'cities500.txt')
const MIN_PPLX = 5000 // los «barrios» (PPLX) solo si son grandes: el resto es ruido («Poblacion», «Brgy. …»)
const MIN_REFERENCIA = 50000 // población de la ciudad que se cita en «cerca de»
const MAX_FICHERO = 200 * 1024 // por encima, el fichero de dos letras se parte en ficheros de tres
const MIN_CABECERA = 20000 // lo que se queda en un fichero de dos letras partido
const EXCLUIDAS = new Set(['PPLQ', 'PPLW', 'PPLH', 'PPLCH']) // abandonadas, destruidas o históricas

if (!fs.existsSync(ORIGEN)) {
  console.error('Falta el paquete. Ejecuta antes:\n  npm install --no-save cities-500-structured@1.0.1')
  process.exit(1)
}
// Columnas de GeoNames: 0 id, 1 nombre, 2 nombre ASCII, 3 nombres alternativos, 4 latitud, 5 longitud, 6 clase, 7 código,
// 8 país, 14 población, 17 huso horario
const todas = fs.readFileSync(ORIGEN, 'utf8').split('\n').filter(Boolean).map(l => {
  const c = l.split('\t')
  return { name: c[1], alt: c[3] ? c[3].split(',') : [], lat: Number(c[4]), lon: Number(c[5]), featureCode: c[7], country: c[8], population: Number(c[14]) || 0, zona: c[17] }
})

// Misma normalización que src/lib/ciudades.ts (si cambias una, cambia la otra)
const normalizar = s => s.toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ð/g, 'd').replace(/þ/g, 'th')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim()
// Fichero de un nombre: sus dos (o tres) primeras letras (a-z; cualquier otro carácter, incluido el espacio, es «_»)
const clave = (s, longitud = 2) => { const n = normalizar(s); return Array.from({ length: longitud }, (_, i) => (n[i] && /[a-z]/.test(n[i]) ? n[i] : '_')).join('') }

// GeoNames trae los nombres locales o en inglés («Rome», «Mexico City», «Cologne»). Quien nace en Roma busca
// «Roma»; aquí van los nombres tradicionales en español, portugués, francés, italiano y alemán de las ciudades
// más buscadas. Formato: [nombre en GeoNames, país, [alias…]]. Si un nombre base no existe, el script avisa.
const ALIAS = [
  ['London', 'GB', ['Londres', 'Londra']],
  ['Rome', 'IT', ['Roma', 'Rom']],
  ['Lisbon', 'PT', ['Lisboa', 'Lisbonne', 'Lisbona', 'Lissabon']],
  ['Vienna', 'AT', ['Viena', 'Vienne', 'Wien']],
  ['Munich', 'DE', ['Múnich', 'Munique', 'Monaco di Baviera', 'München']],
  ['New York City', 'US', ['Nueva York', 'Nova Iorque', 'New York']],
  ['Mexico City', 'MX', ['Ciudad de México', 'Cidade do México', 'Mexico', 'Città del Messico', 'Mexiko-Stadt']],
  ['Beijing', 'CN', ['Pekín', 'Pequim', 'Pékin', 'Pechino', 'Peking']],
  ['Moscow', 'RU', ['Moscú', 'Moscovo', 'Moscou', 'Mosca', 'Moskau']],
  ['Istanbul', 'TR', ['Estambul', 'Istambul']],
  ['Athens', 'GR', ['Atenas', 'Athènes', 'Atene', 'Athen']],
  ['Prague', 'CZ', ['Praga', 'Prag']],
  ['Warsaw', 'PL', ['Varsovia', 'Varsóvia', 'Varsovie', 'Varsavia', 'Warschau']],
  ['Berlin', 'DE', ['Berlín', 'Berlim', 'Berlino']],
  ['Brussels', 'BE', ['Bruselas', 'Bruxelas', 'Bruxelles', 'Brüssel']],
  ['Genève', 'CH', ['Ginebra', 'Genebra', 'Ginevra', 'Genf', 'Geneva']],
  ['Zürich', 'CH', ['Zúrich', 'Zurique', 'Zurigo', 'Zurich']],
  ['Milan', 'IT', ['Milán', 'Milão', 'Milano', 'Mailand']],
  ['Turin', 'IT', ['Turín', 'Turim', 'Torino']],
  ['Florence', 'IT', ['Florencia', 'Florença', 'Firenze', 'Florenz']],
  ['Naples', 'IT', ['Nápoles', 'Naples', 'Napoli', 'Neapel']],
  ['Venice', 'IT', ['Venecia', 'Veneza', 'Venise', 'Venezia', 'Venedig']],
  ['Genoa', 'IT', ['Génova', 'Génova', 'Gênes', 'Genova', 'Genua']],
  ['Bologna', 'IT', ['Bolonia', 'Bolonha']],
  ['Köln', 'DE', ['Colonia', 'Colónia', 'Cologne']],
  ['Frankfurt am Main', 'DE', ['Fráncfort', 'Francfort', 'Francoforte', 'Frankfurt']],
  ['Hamburg', 'DE', ['Hamburgo', 'Hambourg', 'Amburgo']],
  ['Cairo', 'EG', ['El Cairo', 'Le Caire', 'Il Cairo', 'Kairo']],
  ['Mumbai', 'IN', ['Bombay']],
  ['New Delhi', 'IN', ['Nueva Delhi', 'Nova Deli', 'Neu-Delhi']],
  ['Tokyo', 'JP', ['Tokio', 'Tóquio']],
  ['Seoul', 'KR', ['Seúl', 'Séoul', 'Seul']],
  ['Sydney', 'AU', ['Sídney']],
  ['Cape Town', 'ZA', ['Ciudad del Cabo', 'Cidade do Cabo', 'Le Cap', 'Città del Capo', 'Kapstadt']],
  ['Rio de Janeiro', 'BR', ['Río de Janeiro']],
  ['São Paulo', 'BR', ['Sao Paulo', 'San Pablo']],
  ['Copenhagen', 'DK', ['Copenhague', 'Copenhaga', 'Copenaghen', 'Kopenhagen']],
  ['Stockholm', 'SE', ['Estocolmo', 'Stoccolma']],
  ['Amsterdam', 'NL', ['Ámsterdam', 'Amesterdão']],
  ['The Hague', 'NL', ['La Haya', 'Haia', 'La Haye', "L'Aia", 'Den Haag']],
  ['Dublin', 'IE', ['Dublín', 'Dublino']],
  ['Edinburgh', 'GB', ['Edimburgo', 'Édimbourg']],
  ['Bucharest', 'RO', ['Bucarest', 'Bucareste', 'Bukarest']],
  ['Belgrade', 'RS', ['Belgrado', 'Belgrad']],
  ['Kraków', 'PL', ['Cracovia', 'Cracóvia', 'Cracovie', 'Krakau', 'Krakow']],
  ['Kyiv', 'UA', ['Kiev', 'Quieve', 'Kiew']],
  ['Saint Petersburg', 'RU', ['San Petersburgo', 'São Petersburgo', 'Saint-Pétersbourg', 'San Pietroburgo', 'Sankt Petersburg']],
  ['Jerusalem', 'IL', ['Jerusalén', 'Jerusalém', 'Jérusalem', 'Gerusalemme']],
  ['Tehran', 'IR', ['Teherán', 'Teerão', 'Téhéran', 'Teheran']],
  ['Baghdad', 'IQ', ['Bagdad', 'Bagdade', 'Bagdad']],
  ['Damascus', 'SY', ['Damasco', 'Damas', 'Damaskus']],
  ['Guangzhou', 'CN', ['Cantón', 'Cantão', 'Canton', 'Kanton']],
  ['Singapore', 'SG', ['Singapur', 'Singapura', 'Singapour']],
  ['New Orleans', 'US', ['Nueva Orleans', 'Nova Orleães', 'La Nouvelle-Orléans']],
  ['Los Angeles', 'US', ['Los Ángeles']],
  ['Marseille', 'FR', ['Marsella', 'Marselha', 'Marsiglia']],
  ['Bordeaux', 'FR', ['Burdeos', 'Bordéus']],
  ['Nice', 'FR', ['Niza', 'Nizza']],
  ['Strasbourg', 'FR', ['Estrasburgo', 'Strasburgo', 'Straßburg']],
  ['Donostia / San Sebastián', 'ES', ['San Sebastián', 'Donostia']],
  ['Ourense', 'ES', ['Orense']],
  ['Girona', 'ES', ['Gerona']],
  ['Lleida', 'ES', ['Lérida']],
  ['A Coruña', 'ES', ['La Coruña', 'Coruña']],
  ['Las Palmas de Gran Canaria', 'ES', ['Las Palmas']],
  ['Palma', 'ES', ['Palma de Mallorca']],
  ['Gasteiz / Vitoria', 'ES', ['Vitoria', 'Vitoria-Gasteiz']],
  ['Castelló de la Plana', 'ES', ['Castellón de la Plana', 'Castellón']],
  ['Porto', 'PT', ['Oporto']],
  ['Havana', 'CU', ['La Habana', 'Havane', "L'Avana", 'Havanna']],
  ['Panama City', 'PA', ['Ciudad de Panamá', 'Cidade do Panamá', 'Panamá', 'Panama']],
  ['Guatemala City', 'GT', ['Ciudad de Guatemala', 'Cidade da Guatemala', 'Guatemala', 'Guatemala-Stadt']],
  ['Mecca', 'SA', ['La Meca', 'Meca', 'La Mecque', 'La Mecca', 'Mekka']],
  ['Riyadh', 'SA', ['Riad', 'Riade', 'Riyad', 'Riad']],
  ['Jeddah', 'SA', ['Yeda', 'Djeddah', 'Gedda', 'Dschidda']],
  ['Jakarta', 'ID', ['Yakarta', 'Jacarta', 'Djakarta', 'Giacarta']],
  ['Pyongyang', 'KP', ['Pionyang', 'Pyongyang', 'Pyongyang']],
  ['Alexandria', 'EG', ['Alejandría', 'Alexandria', 'Alexandrie', 'Alessandria d’Egitto', 'Alexandrien']],
  ['Algiers', 'DZ', ['Argel', 'Argel', 'Alger', 'Algeri', 'Algier']],
  ['Tunis', 'TN', ['Túnez', 'Tunes', 'Tunisi']],
  ['Tangier', 'MA', ['Tánger', 'Tânger', 'Tanger', 'Tangeri']],
  ['Marrakesh', 'MA', ['Marrakech', 'Marraquexe', 'Marrakesch']],
  ['Addis Ababa', 'ET', ['Adís Abeba', 'Adis Abeba', 'Adis Abeba', 'Addis-Abeba']],
  ['Johannesburg', 'ZA', ['Johannesburgo', 'Joanesburgo', 'Johannesbourg']],
  ['Kolkata', 'IN', ['Calcuta', 'Calcutá', 'Calcutta', 'Kalkutta']],
  ['Chennai', 'IN', ['Madrás', 'Madras']],
  ['Kathmandu', 'NP', ['Katmandú', 'Catmandu', 'Katmandou', 'Katmandu']],
  ['Kyoto', 'JP', ['Kioto', 'Quioto', 'Kyōto']],
  ['Odesa', 'UA', ['Odessa', 'Odesa']],
  ['Thessaloníki', 'GR', ['Tesalónica', 'Salónica', 'Salonique', 'Salonicco', 'Thessaloniki']],
  ['Bern', 'CH', ['Berna', 'Berne', 'Bern']],
  ['Rotterdam', 'NL', ['Róterdam', 'Roterdão', 'Rotterdam']],
  ['Reykjavík', 'IS', ['Reikiavik', 'Reykjavik', 'Reiquiavique', 'Reykjavik']],
]

const ficheros = new Map()
const filas = []
// `cerca` solo se rellena para los nombres repetidos dentro de un país
function anadir(nombre, pais, lat, lon, zonaIana, habitantes, cerca, alias = false) {
  // Miles de habitantes: entero a partir de 10 000 y con un decimal por debajo (que un pueblo de 1 200 no figure como 1)
  const miles = habitantes >= 10000 ? Math.round(habitantes / 1000) : Math.round(habitantes / 100) / 10
  const fila = [nombre, pais, lat, lon, zonaIana, miles]
  if (cerca) fila.push(cerca)
  filas.push({ fila, habitantes, alias, norm: normalizar(nombre) })
}

const r3 = n => Math.round(n * 1000) / 1000
const nombreDe = c => c.name
const validas = todas.filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon) && c.zona && !EXCLUIDAS.has(c.featureCode)
  && (c.featureCode !== 'PPLX' || c.population >= MIN_PPLX)
  && !/,/.test(nombreDe(c)))
const porClave = new Map(validas.map(c => [`${c.country}|${nombreDe(c)}`, c]))
const aliasUsados = new Set()

// Ciudades de referencia para «cerca de», por país
const referencias = new Map()
for (const c of validas) {
  if (c.population < MIN_REFERENCIA && c.featureCode !== 'PPLC') continue
  if (!referencias.has(c.country)) referencias.set(c.country, [])
  referencias.get(c.country).push(c)
}
const repetidos = new Map()
const mayorDelNombre = new Map() // la localidad más poblada de cada nombre repetido: si es una ciudad grande, va sin «cerca de»
for (const c of validas) {
  const k = `${c.country}|${normalizar(nombreDe(c))}`
  repetidos.set(k, (repetidos.get(k) ?? 0) + 1)
  if (!mayorDelNombre.has(k) || c.population > mayorDelNombre.get(k).population) mayorDelNombre.set(k, c)
}
function ciudadCercana(c) {
  const kx = Math.cos(c.lat * Math.PI / 180)
  let mejor = null, d2 = Infinity
  for (const r of referencias.get(c.country) ?? []) {
    if (r === c) continue
    const d = (r.lat - c.lat) ** 2 + ((r.lon - c.lon) * kx) ** 2
    if (d < d2) { d2 = d; mejor = r }
  }
  return mejor ? nombreDe(mejor) : null
}

let conCerca = 0
for (const c of validas) {
  const nombre = nombreDe(c)
  const k = `${c.country}|${normalizar(nombre)}`
  const principal = mayorDelNombre.get(k) === c && c.population >= MIN_REFERENCIA
  const cerca = repetidos.get(k) > 1 && !principal ? ciudadCercana(c) : null
  if (cerca) conCerca++
  anadir(nombre, c.country, r3(c.lat), r3(c.lon), c.zona, c.population, cerca && cerca !== nombre ? cerca : null)
}

for (const [base, pais, alias] of ALIAS) {
  const c = porClave.get(`${pais}|${base}`)
  if (!c) { console.warn(`AVISO: no existe «${base}» (${pais}) para los alias ${alias.join(', ')}`); continue }
  for (const a of alias) {
    if (a === base || aliasUsados.has(`${pais}|${a}`) || filas.some(f => f.fila[1] === pais && f.norm === normalizar(a) && f.fila[2] === r3(c.lat) && f.fila[3] === r3(c.lon))) continue
    aliasUsados.add(`${pais}|${a}`)
    anadir(a, pais, r3(c.lat), r3(c.lon), c.zona, c.population, null, true)
  }
}

// ── Reparto en ficheros ──
function repartir(lista, longitud) {
  const grupos = new Map()
  for (const f of lista) {
    const k = clave(f.fila[0], longitud)
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k).push(f)
  }
  return grupos
}
function serializar(lista, extra = {}) {
  // A igual población, primero los nombres oficiales y después los alias (el buscador muestra un solo nombre por lugar)
  lista.sort((a, b) => b.habitantes - a.habitantes || Number(a.alias) - Number(b.alias) || a.fila[0].localeCompare(b.fila[0]))
  const z = [], idx = new Map()
  const c = lista.map(({ fila }) => {
    const zona = fila[4]
    if (!idx.has(zona)) { idx.set(zona, z.length); z.push(zona) }
    return [...fila.slice(0, 4), idx.get(zona), ...fila.slice(5)]
  })
  return JSON.stringify({ z, c, ...extra })
}

fs.rmSync(SALIDA, { recursive: true, force: true })
fs.mkdirSync(SALIDA, { recursive: true })
let total = 0, bytes = 0, partidos = 0, nFicheros = 0, mayor = ['', 0]
const escribir = (k, texto) => {
  fs.writeFileSync(path.join(SALIDA, `${k}.json`), texto)
  bytes += texto.length; nFicheros++
  if (texto.length > mayor[1]) mayor = [k, texto.length]
}
// Un fichero demasiado grande se parte por la letra siguiente (hasta cuatro letras): conserva las localidades grandes y
// «d» dice con cuántas letras hay que buscar el resto
function guardar(k, lista, longitud) {
  const texto = serializar(lista)
  if (texto.length <= MAX_FICHERO || longitud >= 4) return escribir(k, texto)
  partidos++
  escribir(k, serializar(lista.filter(f => f.habitantes >= MIN_CABECERA), { d: longitud + 1 }))
  for (const [k2, l2] of [...repartir(lista, longitud + 1).entries()].sort()) guardar(k2, l2, longitud + 1)
}
for (const [k, lista] of [...repartir(filas, 2).entries()].sort()) {
  total += lista.length
  guardar(k, lista, 2)
}
console.log(`${total} nombres en ${nFicheros} ficheros (${partidos} partidos en más letras), ${(bytes / 1024 / 1024).toFixed(2)} MB sin comprimir; el mayor es ${mayor[0]}.json con ${(mayor[1] / 1024).toFixed(0)} KB. Con «cerca de»: ${conCerca}.`)
