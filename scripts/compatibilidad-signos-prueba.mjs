#!/usr/bin/env node
// scripts/compatibilidad-signos-prueba.mjs
// ============================================================
// Verifica src/lib/compatibilidadSignos.ts (compatibilidad de signos solares):
//   · Los 78 pares, sus direcciones únicas y el orden canónico («leo-aries» → «aries-leo»).
//   · Los aspectos por distancia y las propiedades geométricas que cualquier zodiaco correcto cumple
//     (trígono = mismo elemento, oposición = misma modalidad y elementos afines, etc.).
//   · Que cada par tiene sus textos, que mencionan lo que dicen (elementos, modalidades) y que ningún texto
//     contiene lenguaje de predicción ni porcentajes.
//   · Las fechas habituales de cada signo contra la longitud real del Sol (src/lib/efemerides.ts), de 1990 a 2030.
// Uso: node scripts/compatibilidad-signos-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra !== '' ? '  → ' + extra : ''}`)
}

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'compat-signos-'))
const compilar = async (entrada, nombre) => {
  const salida = path.join(carpeta, nombre)
  await build({ entryPoints: [path.join(RAIZ, entrada)], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
  return import(pathToFileURL(salida).href)
}
const C = await compilar('src/lib/compatibilidadSignos.ts', 'compat.mjs')
const E = await compilar('src/lib/efemerides.ts', 'efemerides.mjs')

const S = C.SIGNOS
const idx = (s) => S.indexOf(s)

// ═══ 1. Pares y direcciones ═══
console.log('\n── Pares y direcciones ──')
ok(S.length === 12 && new Set(S).size === 12, 'Doce signos distintos')
ok(new Set(Object.values(C.SLUG_SIGNO)).size === 12 && S.every(s => /^[a-z]+$/.test(C.SLUG_SIGNO[s])), 'Doce slugs distintos, solo minúsculas sin tildes')
const pares = C.todosLosPares()
ok(pares.length === 78, '78 pares', String(pares.length))
const slugs = pares.map(([a, b]) => C.slugDePar(a, b))
ok(new Set(slugs).size === 78, '78 direcciones distintas')
ok(pares.every(([a, b]) => idx(a) <= idx(b)), 'Cada par va en orden de zodiaco')
ok(slugs.includes('aries-leo') && slugs.includes('geminis-cancer') && slugs.includes('aries-aries') && slugs.includes('acuario-piscis'), 'Direcciones esperadas')
ok(slugs.every(sl => { const p = C.parDeSlug(sl); return p && C.slugDePar(p[0], p[1]) === sl }), 'Ida y vuelta slug ↔ par')
ok(C.parDeSlug('leo-aries')?.join() === 'Aries,Leo', '«leo-aries» se ordena como Aries–Leo')
ok(C.slugDePar('Leo', 'Aries') === 'aries-leo', 'slugDePar no depende del orden')
for (const malo of ['aries', 'aries-leo-virgo', 'foo-bar', 'aries-', '-leo', '', undefined, 'ARIES-LEO', 'aries_leo']) {
  ok(C.parDeSlug(malo) === null, `Slug inválido rechazado: ${JSON.stringify(malo)}`)
}
ok(C.rutaDePar('Virgo', 'Tauro') === '/compatibilidad-signos/tauro-virgo', 'Ruta del par')
ok(C.leerSigno('Géminis') === 'Géminis' && C.leerSigno('geminis') === 'Géminis' && C.leerSigno(' CÁNCER ') === 'Cáncer' && C.leerSigno('leo') === 'Leo', 'leerSigno acepta mayúsculas, tildes y espacios')
ok(C.leerSigno('foo') === null && C.leerSigno('') === null && C.leerSigno(null) === null && C.leerSigno(undefined) === null, 'leerSigno rechaza lo que no es un signo')

// ═══ 2. Aspectos ═══
console.log('\n── Aspectos ──')
const casos = [['Aries', 'Aries', 0, 'Conjunción'], ['Aries', 'Tauro', 1, 'Semisextil'], ['Aries', 'Géminis', 2, 'Sextil'], ['Aries', 'Cáncer', 3, 'Cuadratura'],
  ['Aries', 'Leo', 4, 'Trígono'], ['Aries', 'Virgo', 5, 'Quincuncio'], ['Aries', 'Libra', 6, 'Oposición'], ['Aries', 'Escorpio', 5, 'Quincuncio'],
  ['Aries', 'Sagitario', 4, 'Trígono'], ['Aries', 'Capricornio', 3, 'Cuadratura'], ['Aries', 'Acuario', 2, 'Sextil'], ['Aries', 'Piscis', 1, 'Semisextil'],
  ['Piscis', 'Tauro', 2, 'Sextil'], ['Piscis', 'Géminis', 3, 'Cuadratura'], ['Capricornio', 'Cáncer', 6, 'Oposición'], ['Leo', 'Escorpio', 3, 'Cuadratura'], ['Virgo', 'Capricornio', 4, 'Trígono']]
for (const [a, b, d, nombre] of casos) {
  ok(C.distancia(a, b) === d && C.distancia(b, a) === d && C.ASPECTOS[d].nombre === nombre && C.ASPECTOS[d].grados === d * 30, `${a}–${b}: ${nombre} ${d * 30}°`)
}
const porDistancia = {}
for (const [a, b] of pares) porDistancia[C.distancia(a, b)] = (porDistancia[C.distancia(a, b)] ?? 0) + 1
ok([0, 1, 2, 3, 4, 5].every(d => porDistancia[d] === 12) && porDistancia[6] === 6, 'Recuento por aspecto: 12 de cada uno y 6 oposiciones', JSON.stringify(porDistancia))
ok(['fluye', 'reta', 'neutro', 'espejo'].every(n => Object.values(C.ASPECTOS).some(x => x.naturaleza === n)), 'Las cuatro naturalezas se usan')
const natur = (d) => C.ASPECTOS[d].naturaleza
ok(natur(0) === 'espejo' && natur(2) === 'fluye' && natur(4) === 'fluye' && natur(3) === 'reta' && natur(6) === 'reta' && natur(1) === 'neutro' && natur(5) === 'neutro', 'Naturaleza de cada aspecto')

// ═══ 3. Geometría del zodiaco ═══
console.log('\n── Propiedades geométricas (elementos y modalidades) ──')
const iEl = (s) => C.ELEMENTOS.indexOf(C.elementoDe(s))
const afines = (a, b) => iEl(a) !== iEl(b) && iEl(a) % 2 === iEl(b) % 2   // Fuego–Aire y Tierra–Agua
const mismoEl = (a, b) => C.elementoDe(a) === C.elementoDe(b)
const mismaMod = (a, b) => C.modalidadDe(a) === C.modalidadDe(b)
const prop = {
  0: (a, b) => mismoEl(a, b) && mismaMod(a, b),
  1: (a, b) => !mismoEl(a, b) && !afines(a, b) && !mismaMod(a, b),
  2: (a, b) => afines(a, b) && !mismaMod(a, b),
  3: (a, b) => !mismoEl(a, b) && !afines(a, b) && mismaMod(a, b),
  4: (a, b) => mismoEl(a, b) && !mismaMod(a, b),
  5: (a, b) => !mismoEl(a, b) && !afines(a, b) && !mismaMod(a, b),
  6: (a, b) => afines(a, b) && mismaMod(a, b),
}
const nombresProp = ['conjunción: mismo elemento y modalidad', 'semisextil: sin elemento ni modalidad en común', 'sextil: elementos afines, distinta modalidad',
  'cuadratura: misma modalidad, elementos no afines', 'trígono: mismo elemento, distinta modalidad', 'quincuncio: sin elemento ni modalidad en común', 'oposición: misma modalidad, elementos afines']
for (let d = 0; d <= 6; d++) {
  const malos = pares.filter(([a, b]) => C.distancia(a, b) === d && !prop[d](a, b))
  ok(malos.length === 0, `Se cumple en los 78 pares → ${nombresProp[d]}`, malos.slice(0, 3).join(' | '))
}
ok(S.map(C.elementoDe).join() === 'Fuego,Tierra,Aire,Agua,Fuego,Tierra,Aire,Agua,Fuego,Tierra,Aire,Agua', 'Elementos en orden: Aries Fuego, Tauro Tierra, Géminis Aire, Cáncer Agua…')
ok(S.map(C.modalidadDe).join() === 'Cardinal,Fija,Mutable,Cardinal,Fija,Mutable,Cardinal,Fija,Mutable,Cardinal,Fija,Mutable', 'Modalidades: Aries, Cáncer, Libra y Capricornio cardinales')
ok(C.REGENTE.Aries === 'Marte' && C.REGENTE.Tauro === 'Venus' && C.REGENTE.Leo === 'Sol' && C.REGENTE.Cáncer === 'Luna' && C.REGENTE.Piscis === 'Neptuno', 'Regentes modernos')

// ═══ 4. Textos ═══
console.log('\n── Textos ──')
const todos = []
const vistos = (t, e) => { todos.push([t, e]); return typeof t === 'string' && t.length > 40 && !/undefined|\[object/.test(t) }
let malTextos = []
for (const [a, b] of pares) {
  const r = C.relacionDe(a, b)
  const piezas = { aspecto: r.aspecto.texto, elementos: C.textoElementos(a, b), modalidades: C.textoModalidades(a, b), a: C.TEXTO_SIGNO[a], b: C.TEXTO_SIGNO[b] }
  for (const [k, v] of Object.entries(piezas)) if (!vistos(v, `${a}-${b} ${k}`)) malTextos.push(`${a}-${b} ${k}`)
  const [e1, e2] = r.elementos, [m1, m2] = r.modalidades
  if (!(C.textoElementos(a, b).includes(e1) && C.textoElementos(a, b).includes(e2))) malTextos.push(`${a}-${b} elementos no mencionados`)
  const mods = (t) => ['cardinal', 'fijo', 'mutable'].filter(x => t.toLowerCase().includes(x))
  const esperadas = new Set([m1, m2].map(m => ({ Cardinal: 'cardinal', Fija: 'fijo', Mutable: 'mutable' })[m]))
  if (mods(C.textoModalidades(a, b)).sort().join() !== [...esperadas].sort().join()) malTextos.push(`${a}-${b} modalidades no mencionadas`)
}
ok(malTextos.length === 0, 'Los 78 pares tienen sus cinco textos y mencionan sus elementos y modalidades', malTextos.slice(0, 3).join(' | '))
ok(Object.keys(C.TEXTO_ELEMENTOS).length === 10 && Object.keys(C.TEXTO_MODALIDADES).length === 6, '10 textos de pares de elementos y 6 de modalidades')
ok(S.every(s => C.TEXTO_SIGNO[s].startsWith(s + ' aporta ') && C.TEXTO_SIGNO[s].includes(' Necesita ')), 'Cada signo: «aporta…» y «Necesita…»')
ok(new Set(Object.values(C.TEXTO_SIGNO)).size === 12 && new Set(Object.values(C.TEXTO_ELEMENTOS)).size === 10 && new Set(Object.values(C.TEXTO_MODALIDADES)).size === 6 && new Set(Object.values(C.ASPECTOS).map(x => x.texto)).size === 7, 'Ningún texto repetido')
const textos = [...Object.values(C.TEXTO_SIGNO), ...Object.values(C.TEXTO_ELEMENTOS), ...Object.values(C.TEXTO_MODALIDADES), ...Object.values(C.ASPECTOS).map(x => x.texto)]
const prediccion = /vas a |va a (ser|salir|funcionar)|seguro que|siempre acab|nunca funcion|acabar[eé]is|terminar[eé]is|fracas|destino|destinad|garantiz|\d\s?%/i
const sospechosos = textos.filter(x => prediccion.test(x))
ok(sospechosos.length === 0, 'Ningún texto predice ni da porcentajes', sospechosos[0] ?? '')
ok(textos.every(x => !/\b(él|ella|chico|chica|hombre|mujer|novio|novia|marido|esposa)\b/i.test(x)), 'Texto neutro en género y en tipo de pareja')

// ═══ 5. SEO ═══
console.log('\n── Rutas y SEO ──')
const rutas = C.rutasSignos()
ok(rutas.length === 79 && new Set(rutas.map(r => r.ruta)).size === 79, '79 rutas (índice + 78 pares), sin repetir')
ok(rutas.every(r => r.ruta.startsWith(C.RUTA_SIGNOS)) && rutas[0].ruta === C.RUTA_SIGNOS, 'Todas cuelgan de /compatibilidad-signos')
ok(rutas.slice(1).every(r => r.pagina.vars.length === 2 && r.pagina.titulo.includes('{0}') && r.pagina.titulo.includes('{1}') && r.pagina.descripcion.includes('{0}')), 'Título y descripción con los dos signos')
ok(rutas.every(r => r.pagina.titulo.length <= 70), 'Títulos de 70 caracteres o menos')

// ═══ 6. Fechas de los signos contra el Sol real ═══
console.log('\n── Fechas de los signos contra la longitud real del Sol (1990–2030) ──')
const dias = (m, d) => Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86_400_000)
let cubiertos = new Array(365).fill(0)
for (const s of S) {
  const [[m1, d1], [m2, d2]] = C.FECHAS_SIGNO[s]
  let a = dias(m1, d1), b = dias(m2, d2)
  if (b < a) b += 365
  for (let k = a; k <= b; k++) cubiertos[k % 365]++
}
ok(cubiertos.every(x => x === 1), 'Los 12 rangos cubren los 365 días una sola vez')
let interiorMal = 0, bordeMal = 0, evaluados = 0
for (let anio = 1990; anio <= 2030; anio++) {
  for (const s of S) {
    const [[m1, d1], [m2, d2]] = C.FECHAS_SIGNO[s]
    let f = new Date(Date.UTC(anio, m1 - 1, d1, 12))
    const fin = new Date(Date.UTC(m2 < m1 ? anio + 1 : anio, m2 - 1, d2, 12))
    for (; f <= fin; f = new Date(f.getTime() + 86_400_000)) {
      const lon = E.longitud('Sol', f)
      const real = S[Math.floor(lon / 30)]
      evaluados++
      const borde = f.getTime() === Date.UTC(f.getUTCFullYear(), m1 - 1, d1, 12) || f.getTime() === fin.getTime()
      if (real === s) continue
      if (!borde) { interiorMal++; continue }
      const vecino = [S[(idx(s) + 1) % 12], S[(idx(s) + 11) % 12]]
      if (!vecino.includes(real)) bordeMal++
    }
  }
}
ok(interiorMal === 0, `Los días interiores de cada rango son siempre de su signo (${evaluados} días comprobados)`, String(interiorMal))
ok(bordeMal === 0, 'El primer y el último día solo pueden caer en el signo vecino')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`)
process.exit(fallos ? 1 : 0)
