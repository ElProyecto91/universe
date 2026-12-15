#!/usr/bin/env node
// scripts/arcano-nacimiento-prueba.mjs
// ============================================================
// Verifica «Tu arcano de nacimiento» (/arcano-de-nacimiento) sin navegador:
//   · El cálculo coincide, para todas las fechas de 1800 a 2100, con otra implementación independiente (raíz digital y tabla
//     de reducciones escrita aparte), y las cartas son las que corresponden a cada número (22 = El Loco, Fuerza VIII, Justicia XI).
//   · Casos escritos a mano: suma de una cifra, de dos cifras, con reducción intermedia (19/10/1, 29/11/2) y la de 22 (El Loco).
//   · Los pasos que se enseñan en pantalla (cadena de sumas) llevan al número y cada paso suma las cifras del anterior.
//   · Los 22 arcanos están completos (texto, don y reto), sin repetir nombre, enlace ni imagen, con su imagen en public/ y con
//     el nombre y las palabras clave ya traducidos a los cinco idiomas.
//   · Los enlaces (el-mago, la-rueda-de-la-fortuna…) se leen y se escriben igual y los inválidos se rechazan.
//   · SEO: 23 rutas únicas, con título que cabe y descripción completa de ≤200 caracteres.
//   · Gratis por visita (sin IA ni red) y enlazada: ruta, mapa del sitio y foto.
// Uso: node scripts/arcano-nacimiento-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const leer = ruta => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'arcano-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/arcanoDeNacimiento'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', jsx: 'automatic',
})
const C = await import(pathToFileURL(salida).href)

// Otra implementación, escrita de otra manera: la raíz digital da el arcano del alma y una tabla explícita da el de la personalidad.
const raizDigital = n => 1 + ((n - 1) % 9)
const TABLA = {} // suma → número de la carta (1-22) para todas las sumas posibles de una fecha (hasta 41 entre 1800 y 2100; se cubre hasta 60)
for (let s = 1; s <= 60; s++) {
  let n = s
  while (n > 22) n = String(n).split('').reduce((a, d) => a + Number(d), 0)
  TABLA[s] = n
}
const indiceDeNumero = n => (n === 22 ? 0 : n)
const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']

console.log('── El cálculo, contra otra implementación (1800-2100) ──')
{
  let fechas = 0, distintas = 0, primera = ''
  const cuentaPrincipal = {}, cuentaAlma = {}
  for (let t = Date.UTC(1800, 0, 1); t <= Date.UTC(2100, 11, 31); t += 86400000) {
    const f = new Date(t).toISOString().slice(0, 10)
    const c = C.calcularArcano(f)
    fechas++
    const suma = f.replace(/-/g, '').split('').reduce((a, d) => a + Number(d), 0)
    const esperadaPrincipal = indiceDeNumero(TABLA[suma])
    const esperadaAlma = indiceDeNumero(raizDigital(suma))
    cuentaPrincipal[c.principal.indice] = (cuentaPrincipal[c.principal.indice] ?? 0) + 1
    cuentaAlma[c.alma.indice] = (cuentaAlma[c.alma.indice] ?? 0) + 1
    if (c.principal.indice !== esperadaPrincipal || c.alma.indice !== esperadaAlma || c.cadena[0] !== suma) { distintas++; primera ||= f }
  }
  const esperadas = (Date.UTC(2100, 11, 31) - Date.UTC(1800, 0, 1)) / 86400000 + 1
  ok(fechas === esperadas && distintas === 0, `${fechas} fechas: la misma personalidad y el mismo alma que la otra implementación`, distintas ? `${distintas} distintas, la primera ${primera}` : '')
  // Entre 1800 y 2100 la suma más baja es 4 (2000-01-01), así que ni El Mago (1) ni La Sacerdotisa (2) pueden ser la personalidad de
  // nadie: sí salen como arcano del alma (11 → 2, 10 → 1…). Los otros 20 salen como personalidad.
  const sinPrincipal = [...Array(22).keys()].filter(i => !cuentaPrincipal[i])
  ok(sinPrincipal.length === 2 && sinPrincipal[0] === 1 && sinPrincipal[1] === 2, 'Entre 1800 y 2100 solo El Mago y La Sacerdotisa no salen como arcano de nacimiento', sinPrincipal.join(','))
  ok([...Array(22).keys()].every(i => cuentaPrincipal[i] || cuentaAlma[i]), 'Los 22 arcanos salen alguna vez, como personalidad o como alma')
  ok(Object.keys(cuentaAlma).length === 9 && Object.keys(cuentaAlma).every(i => Number(i) >= 1 && Number(i) <= 9), 'El arcano del alma es siempre uno de los nueve primeros (I a IX)', Object.keys(cuentaAlma).join(','))
  ok(cuentaPrincipal[0] > 100, 'El Loco (suma 22) sale con una frecuencia razonable', String(cuentaPrincipal[0]))
}

console.log('\n── Casos escritos a mano ──')
{
  const caso = (fecha, cadena, principal, alma) => {
    const c = C.calcularArcano(fecha)
    const bien = !!c && JSON.stringify(c.cadena) === JSON.stringify(cadena) && c.principal.nombre === principal && c.alma.nombre === alma
    ok(bien, `${fecha}: ${cadena.join(' → ')} = ${principal}${principal === alma ? '' : ' y ' + alma}`, bien ? '' : JSON.stringify(c && { cadena: c.cadena, principal: c.principal.nombre, alma: c.alma.nombre }))
  }
  caso('1991-08-15', [34, 7], 'El Carro', 'El Carro') // 1+9+9+1+0+8+1+5 = 34; 3+4 = 7
  caso('2000-01-01', [4], 'El Emperador', 'El Emperador') // una sola cifra: la misma carta
  caso('2000-09-08', [19, 10, 1], 'El Sol', 'El Mago') // 19 pasa por la Rueda (10) hasta el Mago (1)
  caso('1980-01-09', [28, 10, 1], 'La Rueda de la Fortuna', 'El Mago') // 28 > 22: 2+8 = 10
  caso('1981-08-02', [29, 11, 2], 'La Justicia', 'La Sacerdotisa') // 29 > 22: 2+9 = 11 (la Justicia es la XI)
  caso('2000-01-08', [11, 2], 'La Justicia', 'La Sacerdotisa')
  caso('1980-03-01', [22, 4], 'El Loco', 'El Emperador') // el 22 es El Loco (arcano 0)
  caso('1980-01-01', [20, 2], 'El Juicio', 'La Sacerdotisa')
  caso('1980-01-02', [21, 3], 'El Mundo', 'La Emperatriz')
  caso('1955-02-24', [28, 10, 1], 'La Rueda de la Fortuna', 'El Mago')
  caso('2999-12-31', [36, 9], 'El Ermitaño', 'El Ermitaño') // la suma más alta posible
  caso('1989-04-08', [39, 12, 3], 'El Colgado', 'La Emperatriz') // 1+9+8+9+0+4+0+8 = 39; 3+9 = 12 (ya es ≤22); 1+2 = 3
}

console.log('\n── Entradas inválidas y pasos en pantalla ──')
{
  const malas = ['', '1991', '1991-8-15', '15/08/1991', 'hola', '1991-08-15 ', ' 1991-08-15', '0000-00-00']
  ok(malas.every(m => C.calcularArcano(m) === null), 'Una fecha mal escrita se rechaza', malas.map(m => JSON.stringify(m)).join(' '))
  let bien = true, primera = ''
  for (let t = Date.UTC(1800, 0, 1); t <= Date.UTC(2100, 11, 31); t += 86400000 * 7) {
    const f = new Date(t).toISOString().slice(0, 10)
    const c = C.calcularArcano(f)
    const sumaCifras = n => String(n).split('').reduce((a, d) => a + Number(d), 0)
    const pasosOk = c.cifras.join('') === f.replace(/-/g, '') && c.cadena[0] === c.cifras.reduce((a, b) => a + b, 0)
      && c.cadena.slice(1).every((p, i) => p === sumaCifras(c.cadena[i])) && c.cadena.at(-1) <= 9
      && c.cadena.slice(0, -1).every(p => p > 9)
    if (!pasosOk) { bien = false; primera ||= f }
  }
  ok(bien, 'La cadena de sumas que se enseña es correcta: cada paso suma las cifras del anterior y acaba en una sola cifra', primera)
  const c = C.calcularArcano('1981-08-02')
  ok(c.principal.numero === 'XI' && c.alma.numero === 'II', 'Cada resultado lleva el número romano de su carta')
}

console.log('\n── Los 22 arcanos ──')
{
  const A = C.ARCANOS
  ok(A.length === 22, 'Hay 22 arcanos mayores', String(A.length))
  ok(A.every((a, i) => a.indice === i && a.numero === ROMANOS[i]), 'Cada uno lleva su número romano y su posición (0 a XXI)')
  ok(A[8].nombre === 'La Fuerza' && A[8].numero === 'VIII' && A[11].nombre === 'La Justicia' && A[11].numero === 'XI', 'Orden Rider-Waite: la Fuerza es la VIII y la Justicia la XI')
  ok(A[0].nombre === 'El Loco' && C.arcanoDeNumero(22).nombre === 'El Loco' && C.arcanoDeNumero(21).nombre === 'El Mundo', 'El número 22 es El Loco y el 21 es El Mundo')
  ok(new Set(A.map(a => a.nombre)).size === 22 && new Set(A.map(a => a.slug)).size === 22 && new Set(A.map(a => a.imagen)).size === 22, 'Nombres, enlaces e imágenes únicos')
  ok(A.every(a => fs.existsSync(path.join(RAIZ, 'public', a.imagen))), 'Las 22 imágenes existen en public/tarot/m/')
  ok(A.every(a => a.descripcion.length >= 150 && a.descripcion.length <= 300), 'Las descripciones tienen entre 150 y 300 caracteres', `${Math.min(...A.map(a => a.descripcion.length))}–${Math.max(...A.map(a => a.descripcion.length))}`)
  ok(A.every(a => a.don.length >= 25 && a.don.length <= 110 && a.reto.length >= 25 && a.reto.length <= 110), 'Cada don y cada reto tiene entre 25 y 110 caracteres')
  ok(A.every(a => a.descripcion.includes(a.nombre.split(' ')[1])), 'Cada descripción habla de su propia carta')
  ok(A.every(a => a.keywords.split(' · ').length === 3), 'Tres palabras clave por carta')
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
    dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  }
  const sinTraducir = []
  for (const idioma of Object.keys(dic)) for (const a of A) for (const clave of [a.nombre, a.keywords, a.descripcion, a.don, a.reto]) if (!dic[idioma][clave]) sinTraducir.push(`${idioma}: ${clave.slice(0, 30)}`)
  ok(sinTraducir.length === 0, 'Nombres, palabras clave, descripciones, dones y retos traducidos a los cinco idiomas', sinTraducir.slice(0, 3).join(' | '))
}

console.log('\n── Enlaces ──')
{
  ok(C.ARCANOS.every(a => C.buscarArcano(a.slug) === a && C.rutaDeArcano(a) === `/arcano-de-nacimiento/${a.slug}`), 'Los 22 enlaces se escriben y se leen igual (ida y vuelta)')
  ok(C.ARCANOS.every(a => /^[a-z]+(-[a-z]+)*$/.test(a.slug)), 'Los enlaces son solo letras minúsculas y guiones', C.ARCANOS.map(a => a.slug).join(' '))
  ok(C.slugDeNombre('El Ermitaño') === 'el-ermitano' && C.slugDeNombre('La Rueda de la Fortuna') === 'la-rueda-de-la-fortuna', 'La eñe y las tildes se convierten bien en el enlace')
  const malos = [undefined, '', 'mago', 'El-Mago', 'el-mago-', '-el-mago', 'el mago', '../el-mago', 'el-mago/x', '0', 'xxii']
  ok(malos.every(m => C.buscarArcano(m) === undefined), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
}

console.log('\n── SEO y rutas ──')
{
  const rutas = C.rutasArcano()
  ok(rutas.length === 23 && rutas[0].ruta === '/arcano-de-nacimiento', 'Una calculadora y 22 fichas', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === 23, 'Rutas únicas')
  const lleno = p => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  ok(new Set(rutas.map(r => lleno(r.pagina))).size === 23, 'Los 23 títulos son distintos')
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 200 && !/\{\d\}/.test(desc(r))), 'Descripciones completas (sin huecos sin rellenar) y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(rutas.slice(1).every((r, i) => r.pagina.vars.length === 1 && r.pagina.vars[0] === C.ARCANOS[i].nombre), 'Cada ficha lleva el nombre de su carta')
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, sin predicción y enlazada ──')
{
  const fuentes = ['src/lib/arcanoDeNacimiento.ts', 'src/pages/ArcanoDeNacimiento.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  const texto = f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3])
  const textos = [...fuentes.flatMap(texto), ...C.ARCANOS.flatMap(a => [a.descripcion, a.don, a.reto])]
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás|vivirás)\b/i
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto de la herramienta ni de los arcanos predice', malo ?? '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/ArcanoDeNacimiento')") && app.includes('path="/arcano-de-nacimiento"') && app.includes('path="/arcano-de-nacimiento/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/ArcanoDeNacimiento.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/arcano-de-nacimiento'") && trad.includes("foto: '/fotos/arcano-de-nacimiento.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/arcano-de-nacimiento.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/arcano-de-nacimiento</loc>') && sitemap.includes('/arcano-de-nacimiento/el-loco</loc>') && sitemap.includes('/arcano-de-nacimiento/el-mundo</loc>'), 'public/sitemap.xml incluye la herramienta y sus fichas')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
