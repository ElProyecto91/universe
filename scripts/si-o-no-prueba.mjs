#!/usr/bin/env node
// scripts/si-o-no-prueba.mjs
// ============================================================
// Verifica el Tarot Sí o No y el péndulo sin navegador:
//   · El mazo tiene las 78 cartas, sin repetidas, con respuesta y lámina existente en public/.
//   · El reparto de respuestas es el esperado y cada carta se puede sacar.
//   · El péndulo respeta sus probabilidades (40 / 40 / 20) con un generador de números fijo.
//   · Ningún texto promete ni predice.
//   · public/sitemap.xml lista las dos páginas.
// Uso: node scripts/si-o-no-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'sino-'))
const salida = path.join(carpeta, 's.mjs')
await build({
  stdin: { contents: "export * from './src/lib/siONo'; export * from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', jsx: 'automatic',
})
const S = await import(pathToFileURL(salida).href)

console.log('── El mazo ──')
const mazo = S.mazoSiNo()
ok(mazo.length === 78, '78 cartas', String(mazo.length))
ok(new Set(mazo.map(c => c.nombre)).size === 78, 'Nombres únicos')
ok(new Set(mazo.map(c => c.imagen)).size === 78, 'Láminas únicas')
ok(mazo.every(c => ['si', 'no', 'quiza'].includes(c.respuesta)), 'Todas las cartas tienen respuesta (sí, no o quizá)', mazo.filter(c => !c.respuesta).map(c => c.nombre).join(', '))
const faltan = mazo.filter(c => !fs.existsSync(path.join(RAIZ, 'public', c.imagen)))
ok(faltan.length === 0, 'Cada lámina existe en public/', faltan.map(c => c.imagen).join(', '))
ok(mazo.every(c => c.keywords && c.keywords.split(' · ').length >= 2), 'Todas traen palabras clave')
const cuenta = r => mazo.filter(c => c.respuesta === r).length
console.log(`INFO  Reparto: sí ${cuenta('si')} · no ${cuenta('no')} · quizá ${cuenta('quiza')}`)
const mayores = mazo.slice(0, 22)
ok(mayores.every(c => c.mensaje) && mazo.slice(22).every(c => !c.mensaje), 'Solo los 22 mayores traen mensaje propio')
const por = n => mazo.find(c => c.nombre === n)?.respuesta
ok(por('El Sol') === 'si' && por('El Mundo') === 'si' && por('La Torre') === 'no' && por('La Muerte') === 'no' && por('La Luna') === 'quiza', 'Casos conocidos (Sol y Mundo sí · Torre y Muerte no · Luna quizá)')
ok(cuenta('si') > cuenta('no') && cuenta('no') >= 10 && cuenta('quiza') >= 15, 'El mazo no es de un solo signo: hay noes y quizás de sobra')

console.log('\n── Sacar carta ──')
const alcanzadas = new Set()
for (let i = 0; i < 78; i++) alcanzadas.add(S.sacarCarta(() => (i + 0.5) / 78).nombre)
ok(alcanzadas.size === 78, 'Con 78 valores repartidos sale cada carta exactamente una vez')
ok(S.sacarCarta(() => 0).nombre === mazo[0].nombre && S.sacarCarta(() => 0.9999999).nombre === mazo[77].nombre, 'Los extremos 0 y 0,9999999 son válidos')
const real = new Set(); for (let i = 0; i < 2000; i++) real.add(S.sacarCarta().nombre)
ok(real.size > 70, 'Con el generador real salen muchas cartas distintas', `${real.size} de 78 en 2000 tiradas`)
const a = S.azar(); ok(a >= 0 && a < 1, 'azar() devuelve un número en [0, 1)')

console.log('\n── Péndulo ──')
ok(Math.abs(Object.values(S.PROBABILIDAD_PENDULO).reduce((x, y) => x + y, 0) - 1) < 1e-9, 'Las probabilidades suman 1')
ok(S.consultarPendulo(() => 0) === 'si' && S.consultarPendulo(() => 0.39) === 'si' && S.consultarPendulo(() => 0.4) === 'no' && S.consultarPendulo(() => 0.79) === 'no' && S.consultarPendulo(() => 0.8) === 'quiza' && S.consultarPendulo(() => 0.9999) === 'quiza', 'Los cortes están en 0,4 y 0,8')
let sem = 12345; const lcg = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296
const n = { si: 0, no: 0, quiza: 0 }; const N = 100000
for (let i = 0; i < N; i++) n[S.consultarPendulo(lcg)]++
ok(Math.abs(n.si / N - 0.4) < 0.01 && Math.abs(n.no / N - 0.4) < 0.01 && Math.abs(n.quiza / N - 0.2) < 0.01, `Reparto en ${N} consultas`, `sí ${(100 * n.si / N).toFixed(1)} % · no ${(100 * n.no / N).toFixed(1)} % · quizá ${(100 * n.quiza / N).toFixed(1)} %`)

console.log('\n── Tono ──')
const texto = mazo.map(c => (c.mensaje ?? '') + ' ' + c.keywords).join(' ')
const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|conocerás|encontrarás|ganarás|perderás|morirás|enfermarás)\b/i
ok(!PREDICCION.test(texto), 'Los mensajes de las cartas no predicen', (texto.match(PREDICCION) || [''])[0])

console.log('\n── Rutas ──')
ok(S.RUTA_TAROT === '/tarot-si-o-no' && S.RUTA_PENDULO === '/pendulo-si-o-no', 'Rutas esperadas')
for (const r of [S.RUTA_TAROT, S.RUTA_PENDULO]) {
  const p = S.PAGINAS[r]
  ok(!!p && p.titulo.length + 10 <= 70 && p.descripcion.length >= 40 && p.descripcion.length <= 200, `SEO de ${r}`, p ? `${p.titulo} (${p.descripcion.length} car.)` : 'falta en PAGINAS')
}
const mapa = fs.readFileSync(path.join(RAIZ, 'public', 'sitemap.xml'), 'utf8')
ok([S.RUTA_TAROT, S.RUTA_PENDULO].every(r => mapa.includes(`<loc>${S.DOMINIO}${r}</loc>`)), 'public/sitemap.xml las lista (si falla: node scripts/prerender-seo.mjs --escribir-public tras compilar)')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
