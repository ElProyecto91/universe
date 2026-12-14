#!/usr/bin/env node
// scripts/numeros-angelicales-prueba.mjs
// ============================================================
// Verifica los números angelicales sin navegador:
//   · normalizarNumero y leerNumero (suma de dígitos, número maestro, patrones) con casos a mano.
//   · El catálogo: números únicos, textos completos, preguntas, ninguna frase de predicción.
//   · El SEO de cada ficha: títulos y descripciones únicos y de largo razonable.
//   · public/sitemap.xml incluye las rutas de los números.
// Uso: node scripts/numeros-angelicales-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'angelicales-'))
const salida = path.join(carpeta, 'a.mjs')
await build({
  stdin: { contents: "export * from './src/lib/numerosAngelicales'; export * from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const A = await import(pathToFileURL(salida).href)
const conVars = (txt, vars = []) => txt.replace(/\{(\d+)\}/g, (_, i) => vars[Number(i)] ?? '')

console.log('── Normalizar lo que escribe la persona ──')
ok(A.normalizarNumero('11:11') === '1111', '«11:11» → 1111')
ok(A.normalizarNumero(' 4 4 4 ') === '444', 'Los espacios se ignoran')
ok(A.normalizarNumero('007') === '007', 'Los ceros iniciales se conservan')
ok(A.normalizarNumero('') === null && A.normalizarNumero('abc') === null, 'Vacío o sin cifras → null')
ok(A.normalizarNumero('1234567') === null && A.normalizarNumero('123456') === '123456', `Máximo ${A.MAX_DIGITOS} dígitos`)

console.log('\n── Lectura de un número ──')
const casos = [
  ['1234', { reduccion: [10, 1], raiz: 1, maestro: null, patron: 'ascendente' }],
  ['4321', { reduccion: [10, 1], raiz: 1, maestro: null, patron: 'descendente' }],
  ['111', { reduccion: [3], raiz: 3, maestro: null, patron: 'iguales' }],
  ['1221', { reduccion: [6], raiz: 6, maestro: null, patron: 'espejo' }],
  ['29', { reduccion: [11, 2], raiz: 2, maestro: 11, patron: null }],
  ['2222', { reduccion: [8], raiz: 8, maestro: null, patron: 'iguales' }],
  ['7', { reduccion: [], raiz: 7, maestro: null, patron: null }],
  ['000', { reduccion: [0], raiz: 0, maestro: null, patron: 'iguales' }],
  ['4829', { reduccion: [23, 5], raiz: 5, maestro: null, patron: null }],
  ['1010', { reduccion: [2], raiz: 2, maestro: null, patron: null }],
  ['993', { reduccion: [21, 3], raiz: 3, maestro: null, patron: null }],
  ['38', { reduccion: [11, 2], raiz: 2, maestro: 11, patron: null }],
]
for (const [n, esperado] of casos) {
  const l = A.leerNumero(n)
  const real = { reduccion: l.reduccion, raiz: l.raiz, maestro: l.maestro, patron: l.patron }
  ok(igual(real, esperado), `leerNumero(${n})`, igual(real, esperado) ? '' : JSON.stringify(real))
}
ok(igual(A.leerNumero('1212').digitos, ['1', '2']), 'Dígitos distintos en orden de aparición')

console.log('\n── Catálogo ──')
const N = A.NUMEROS
ok(N.length === 18, '18 números con ficha propia', String(N.length))
ok(new Set(N.map(n => n.numero)).size === N.length, 'Números únicos')
ok(N.every(n => /^\d{3,4}$/.test(n.numero)), 'Cada número tiene 3 o 4 cifras')
ok(new Set(N.map(n => n.titulo)).size === N.length, 'Títulos distintos')
ok(N.every(n => n.clave.split(' · ').length === 3), 'Tres palabras clave por número')
ok(N.every(n => n.significado.length >= 150 && n.significado.length <= 500), 'Significado de 150 a 500 caracteres', `mín. ${Math.min(...N.map(n => n.significado.length))}, máx. ${Math.max(...N.map(n => n.significado.length))}`)
ok(N.every(n => n.pregunta.startsWith('¿') && n.pregunta.endsWith('?')), 'Cada pregunta abre con ¿ y cierra con ?')
ok(N.every(n => !/undefined|\{\d\}/.test(Object.values(n).join(' '))), 'Ningún «undefined» ni marcador suelto')
ok(Object.keys(A.DIGITOS).sort().join('') === '0123456789', 'Hay texto para los dígitos 0 a 9')
const todo = [...N.flatMap(n => [n.significado, n.pregunta, n.titulo]), ...Object.values(A.DIGITOS)].join(' ')
const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás)\b/i
ok(!PREDICCION.test(todo), 'Ninguna frase de predicción (la IA y el contenido reflexionan, no predicen)', (todo.match(PREDICCION) || [''])[0])
const verbosDeCerteza = /\b(te traerá|te llevará a|significa que vas)\b/i
ok(!verbosDeCerteza.test(todo), 'Ninguna promesa de resultado')

console.log('\n── SEO ──')
const rutas = A.rutasAngelicales()
ok(rutas.length === N.length + 1, 'Una ruta por número más el índice', String(rutas.length))
const titulos = rutas.map(r => `${conVars(r.pagina.titulo, r.pagina.vars)} · ${A.NOMBRE_SITIO}`)
const descs = rutas.map(r => conVars(r.pagina.descripcion, r.pagina.vars))
ok(new Set(titulos).size === titulos.length, 'Títulos únicos')
ok(new Set(descs).size === descs.length, 'Descripciones únicas')
ok(titulos.every(t => t.length <= 70), 'Títulos de 70 caracteres o menos', `máx. ${Math.max(...titulos.map(t => t.length))}`)
ok(descs.every(d => d.length >= 40 && d.length <= 200), 'Descripciones entre 40 y 200 caracteres', `${Math.min(...descs.map(d => d.length))}–${Math.max(...descs.map(d => d.length))}`)
ok([...titulos, ...descs].every(t => !/\{\d\}|undefined/.test(t)), 'Sin marcadores sin resolver')
ok(rutas.every(r => r.ruta === A.RUTA_INDICE || /^\/numeros-angelicales\/\d{3,4}$/.test(r.ruta)), 'Formato de ruta /numeros-angelicales/<cifras>')
const lectura = A.seoDeLectura('4829')
ok(conVars(lectura.titulo, lectura.vars).includes('4829') && conVars(lectura.descripcion, lectura.vars).length >= 40, 'SEO de un número sin ficha')

console.log('\n── Sitemap ──')
const mapa = fs.readFileSync(path.join(RAIZ, 'public', 'sitemap.xml'), 'utf8')
ok(rutas.every(r => mapa.includes(`<loc>${A.DOMINIO}${r.ruta}</loc>`)), 'public/sitemap.xml lista todas las rutas de números (si falla: node scripts/prerender-seo.mjs --escribir-public tras compilar)')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
