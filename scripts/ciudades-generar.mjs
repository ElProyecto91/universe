#!/usr/bin/env node
// scripts/ciudades-generar.mjs
// ============================================================
// Genera public/ciudades/<letra>.json: las ciudades del mundo (≥ 5 000 habitantes, más las capitales),
// con coordenadas y huso horario, partidas por la inicial para que el buscador de la Carta Natal descargue
// solo el trozo que necesita (≈ 30 KB comprimidos) y nunca consulte un servicio externo.
//
// Datos: GeoNames (https://www.geonames.org), licencia CC BY 4.0 → hay que citarlos (la pantalla lo hace).
// Husos: `tz-lookup` (CC0). Los datos de GeoNames llegan a través del paquete `all-the-cities`.
//
// Regenerar (solo hace falta si cambia la lista de nombres alternativos o el umbral de población):
//   npm install --no-save all-the-cities@3.1.0 tz-lookup@6.1.25
//   node scripts/ciudades-generar.mjs
// Ninguno de los dos paquetes es dependencia del proyecto: el resultado se guarda en public/ciudades/.
//
// Formato de cada fichero:  { "z": ["Europe/Madrid", …], "c": [[nombre, país ISO, latitud, longitud, índice en z, miles de habitantes], …] }
// Dentro de cada fichero las ciudades van ordenadas de mayor a menor población.
// ============================================================

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SALIDA = path.join(RAIZ, 'public', 'ciudades')
const MIN_POBLACION = 5000

let todas, zona
try {
  todas = require('all-the-cities')
  zona = require('tz-lookup')
} catch {
  console.error('Faltan paquetes. Ejecuta antes:\n  npm install --no-save all-the-cities@3.1.0 tz-lookup@6.1.25')
  process.exit(1)
}

// Misma normalización que src/lib/ciudades.ts (si cambias una, cambia la otra)
const normalizar = s => s.toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim()
const inicial = s => { const c = normalizar(s)[0] ?? '_'; return /[a-z]/.test(c) ? c : '_' }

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
]

const zonas = new Map() // por fichero
const ficheros = new Map()
function anadir(nombre, pais, lat, lon, zonaIana, miles) {
  const letra = inicial(nombre)
  if (!ficheros.has(letra)) ficheros.set(letra, { z: [], c: [], idx: new Map() })
  const f = ficheros.get(letra)
  if (!f.idx.has(zonaIana)) { f.idx.set(zonaIana, f.z.length); f.z.push(zonaIana) }
  f.c.push([nombre, pais, lat, lon, f.idx.get(zonaIana), miles])
}

const r3 = n => Math.round(n * 1000) / 1000
const validas = todas.filter(c => (c.population >= MIN_POBLACION || c.featureCode === 'PPLC') && c.loc?.coordinates && !/,/.test(c.name))
const porClave = new Map(validas.map(c => [`${c.country}|${c.name}`, c]))
const aliasUsados = new Set()
let sinHuso = 0

for (const c of validas) {
  const [lon, lat] = c.loc.coordinates
  let z
  try { z = zona(lat, lon) } catch { sinHuso++; continue }
  anadir(c.name, c.country, r3(lat), r3(lon), z, Math.round(c.population / 1000))
}
for (const [base, pais, alias] of ALIAS) {
  const c = porClave.get(`${pais}|${base}`)
  if (!c) { console.warn(`AVISO: no existe «${base}» (${pais}) para los alias ${alias.join(', ')}`); continue }
  const [lon, lat] = c.loc.coordinates
  const z = zona(lat, lon)
  for (const a of alias) {
    if (a === base || aliasUsados.has(`${pais}|${a}`)) continue
    aliasUsados.add(`${pais}|${a}`)
    anadir(a, pais, r3(lat), r3(lon), z, Math.round(c.population / 1000))
  }
}

fs.rmSync(SALIDA, { recursive: true, force: true })
fs.mkdirSync(SALIDA, { recursive: true })
let total = 0, bytes = 0
for (const [letra, f] of [...ficheros.entries()].sort()) {
  f.c.sort((a, b) => b[5] - a[5] || a[0].localeCompare(b[0]))
  const texto = JSON.stringify({ z: f.z, c: f.c })
  fs.writeFileSync(path.join(SALIDA, `${letra}.json`), texto)
  total += f.c.length; bytes += texto.length
}
console.log(`${total} nombres de ciudad en ${ficheros.size} ficheros, ${(bytes / 1024 / 1024).toFixed(2)} MB (sin comprimir). Sin huso: ${sinHuso}.`)
