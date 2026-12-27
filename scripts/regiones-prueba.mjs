#!/usr/bin/env node
// scripts/regiones-prueba.mjs
// ============================================================
// Verifica la agrupación por regiones de /tradiciones sin navegador:
//   · Cada tarjeta de Tradiciones.tsx tiene región, y no sobra ninguna asignación.
//   · La agrupación no pierde ni repite tarjetas y respeta el orden fijado.
//   · Nombres y notas están en los cinco idiomas; el módulo es puro.
// Uso: node scripts/regiones-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'regiones-'))
const salida = path.join(carpeta, 'c.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/regiones.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const C = await import(pathToFileURL(salida).href)

const pagina = leer('src/pages/Tradiciones.tsx')
const ids = [...pagina.matchAll(/\{ id: '([^']+)', foto:/g)].map(m => m[1])

console.log('── Asignación ──')
ok(ids.length > 80, 'Se leen las tarjetas de Tradiciones', String(ids.length))
ok(ids.every(id => C.REGION_DE[id]), 'Cada tarjeta tiene región', ids.filter(id => !C.REGION_DE[id]).join(', '))
ok(Object.keys(C.REGION_DE).every(id => ids.includes(id)), 'No sobra ninguna asignación', Object.keys(C.REGION_DE).filter(id => !ids.includes(id)).join(', '))

console.log('── Agrupación ──')
const grupos = C.porRegiones(ids.map(id => ({ id })))
const planos = grupos.flatMap(g => g.tradiciones.map(x => x.id))
const propias = grupos.flatMap(g => g.tradiciones.filter(x => !x.aporta).map(x => x.id))
ok(propias.length === new Set(ids).size && new Set(propias).size === propias.length, 'Ni pierde ni repite tarjetas en su región')
const extra = grupos.flatMap(g => g.tradiciones.filter(x => x.aporta).map(x => x.id))
ok(extra.length === planos.length - propias.length && extra.sort().join() === 'mitologias,pagan,rezados-canarios', 'Solo se repiten las declaradas como secundarias', extra.join(', '))
ok(grupos.find(g => g.nombre === 'África').tradiciones.map(x => x.id).join() === 'ifa,mitologias,pagan', 'En África va primero la propia y después las del contenido egipcio')
ok(grupos.every(g => g.tradiciones.every(x => new Set(g.tradiciones.map(y => y.id)).size === g.tradiciones.length)), 'Ninguna sale dos veces en la misma región')

console.log('── Origen en la tarjeta ──')
const concreta = id => !['varias', 'sin-region'].includes(C.REGION_DE[id])
const sinOrigen = ids.filter(id => concreta(id) !== Boolean(C.ORIGEN_DE[id]))
ok(sinOrigen.length === 0, 'Lo tienen todas las tarjetas con región concreta, y solo ellas', sinOrigen.join(', '))
ok(Object.keys(C.ORIGEN_DE).every(id => ids.includes(id)), 'No sobra ningún origen')
ok(/item\.origen && \(/.test(pagina) && /\{item\.aporta\}/.test(pagina), 'La página enseña el origen y el motivo')
ok(grupos.map(g => g.nombre).join() === C.REGIONES.map(r => r.nombre).join(), 'Todas las regiones tienen algo y salen en orden')
ok(C.porRegiones([{ id: 'ifa' }]).length === 1, 'Las regiones vacías no salen')

// Orígenes comprobados: que un cambio posterior no los deshaga sin querer.
const origen = { horoscopo: 'oriente', 'carta-natal': 'oriente', tarot: 'europa', numerologia: 'america', 'piedra-de-nacimiento': 'america', meditacion: 'asia', biorritmos: 'europa', ifa: 'africa', tzolkin: 'america' }
ok(Object.entries(origen).every(([id, r]) => C.REGION_DE[id] === r), 'Los orígenes documentados se mantienen')
ok(leer('docs/regiones-origen.md').length > 0 && ids.every(id => leer('docs/regiones-origen.md').includes('`' + id + '`')), 'Cada tarjeta tiene su origen explicado en docs/regiones-origen.md')

console.log('── Idiomas e integración ──')
const visibles = [...C.REGIONES.flatMap(r => [r.nombre, r.nota]), 'Origen:', ...Object.values(C.ORIGEN_DE), ...Object.values(C.SECUNDARIAS).flatMap(Object.values), 'Agrupar por', 'Categorías', 'Regiones',
  'Cada herramienta va en la región donde nace el sistema que usa, no donde se practica hoy.']
for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
  const dic = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const faltan = visibles.filter(t => !(t in dic))
  ok(faltan.length === 0, `Traducido a «${idioma}»`, faltan.slice(0, 4).join(' | '))
}
ok(/porRegiones\(categorias\.flatMap/.test(pagina), 'La página agrupa las mismas tarjetas, con el filtro de gratuitas aplicado')
ok(!/fetch\(|supabase|llamarGemini|from 'react'/.test(leer('src/lib/regiones.ts')), 'El módulo es puro: sin IA, sin red y sin React')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(fallos ? `\n${fallos} FALLOS` : '\nTODO CORRECTO')
process.exit(fallos ? 1 : 0)
