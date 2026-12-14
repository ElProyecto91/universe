#!/usr/bin/env node
// scripts/transitos-prueba.mjs
// ============================================================
// Verifica los avisos de planetas retrógrados y el signo de la Luna que usa la portada (Universo):
// salen de efemérides reales y coinciden con fechas publicadas.
//   · Mercurio 2026: retrógrado del 26 feb al 20 mar, del 29 jun al 23 jul y del 24 oct al 13 nov.
//   · Venus: retrógrada del 1 mar al 12 abr de 2025.  · Marte: del 6 dic 2024 al 24 feb 2025.
//   · Luna nueva del 6 ene 2000 (18:14 UT): la Luna está en Capricornio, con el Sol.
// Uso: node scripts/transitos-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'transitos-'))
const salida = path.join(carpeta, 't.mjs')
await build({
  entryPoints: [path.join(RAIZ, 'src/lib/motores/transitos.ts')],
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const T = await import(pathToFileURL(salida).href)
const salida2 = path.join(carpeta, 'p.mjs')
await build({
  entryPoints: [path.join(RAIZ, 'src/lib/posicionesPlanetas.ts')],
  outfile: salida2, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const P = await import(pathToFileURL(salida2).href)

const activos = async iso => (await T.getRetrogradosActivos(new Date(iso))).map(r => r.planeta)
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

console.log('── Mercurio 2026 ──')
const mercurio = [
  ['2026-02-25T12:00:00Z', false], ['2026-02-27T12:00:00Z', true], ['2026-03-19T12:00:00Z', true], ['2026-03-21T12:00:00Z', false],
  ['2026-06-28T12:00:00Z', false], ['2026-06-30T12:00:00Z', true], ['2026-07-22T12:00:00Z', true], ['2026-07-24T12:00:00Z', false],
  ['2026-10-23T12:00:00Z', false], ['2026-10-25T12:00:00Z', true], ['2026-11-12T12:00:00Z', true], ['2026-11-14T12:00:00Z', false],
  ['2026-01-20T12:00:00Z', false], ['2026-05-25T12:00:00Z', false],
]
for (const [iso, esperado] of mercurio) {
  const r = (await activos(iso)).includes('Mercurio')
  ok(r === esperado, `${iso.slice(0, 10)}: Mercurio ${esperado ? 'retrógrado' : 'directo'}`, r === esperado ? '' : `salió ${r ? 'retrógrado' : 'directo'}`)
}
// Las fechas que daba la tabla antigua (15 ene–3 feb y 18 may–11 jun) eran incorrectas
ok(!(await activos('2026-01-25T12:00:00Z')).includes('Mercurio') && !(await activos('2026-06-01T12:00:00Z')).includes('Mercurio'), 'Las fechas de la tabla antigua (25 ene y 1 jun de 2026) ya no marcan Mercurio retrógrado')

console.log('\n── Venus y Marte ──')
ok((await activos('2025-03-20T12:00:00Z')).includes('Venus') && !(await activos('2025-02-25T12:00:00Z')).includes('Venus') && !(await activos('2025-04-15T12:00:00Z')).includes('Venus'), 'Venus retrógrada del 1 mar al 12 abr de 2025')
// La tabla antigua daba esas mismas fechas, pero en 2026: Venus no estará retrógrada en marzo de 2026
ok(!(await activos('2026-03-20T12:00:00Z')).includes('Venus'), 'Venus no está retrógrada el 20 mar 2026 (la tabla antigua copiaba las fechas de 2025)')
ok((await activos('2025-01-15T12:00:00Z')).includes('Marte') && !(await activos('2024-11-25T12:00:00Z')).includes('Marte') && !(await activos('2025-03-05T12:00:00Z')).includes('Marte'), 'Marte retrógrado del 6 dic 2024 al 24 feb 2025')
ok(igual(await activos('2026-12-14T12:00:00Z'), []), 'El 14 dic 2026 no hay ninguno de los tres retrógrado')

console.log('\n── Forma de la respuesta ──')
const r = await T.getRetrogradosActivos(new Date('2026-03-05T12:00:00Z'))
ok(r.length === 1 && r[0].planeta === 'Mercurio' && r[0].signo === 'Piscis' && r[0].consejo.length > 20, 'Mercurio el 5 mar 2026: signo real (Piscis) y consejo', r.length ? `${r[0].planeta} en ${r[0].signo}` : 'vacío')

console.log('\n── Luna ──')
ok(await T.getLunaEnSignoHoy(new Date('2000-01-06T18:14:00Z')) === 'Capricornio', 'Luna nueva del 6 ene 2000: la Luna en Capricornio')
ok(await T.getLunaEnSignoHoy(new Date('2024-04-08T18:21:00Z')) === 'Aries', 'Eclipse solar del 8 abr 2024: la Luna en Aries')

console.log('\n── Posiciones de la página de Tránsitos (J2000: 1 ene 2000, 12:00 UT) ──')
// Longitudes geocéntricas del Almanaque Astronómico para esa fecha; se comprueban signo y grado
const J2000 = [
  ['Sol', 'Capricornio', 10], ['Luna', 'Escorpio', 13], ['Mercurio', 'Capricornio', 1], ['Venus', 'Sagitario', 1], ['Marte', 'Acuario', 27],
  ['Júpiter', 'Aries', 25], ['Saturno', 'Tauro', 10], ['Urano', 'Acuario', 14], ['Neptuno', 'Acuario', 3], ['Plutón', 'Sagitario', 11],
]
const tr = P.calcularTransitos(new Date('2000-01-01T12:00:00Z'))
ok(tr.length === 10, 'Diez cuerpos')
for (const [n, signo, grado] of J2000) {
  const p = tr.find(x => x.nombre === n)
  ok(p && p.signo === signo && p.grado === grado, `${n} en ${signo} ${grado}°`, p ? `salió ${p.signo} ${p.grado}°` : 'no está')
}
ok(tr.every(p => typeof p.retrogrado === 'boolean' && p.signoEmoji && p.keywords), 'Cada cuerpo trae retrógrado, emoji del signo y palabras clave')
const hoy = P.calcularTransitos(new Date('2026-12-14T12:00:00Z'))
ok(hoy.find(p => p.nombre === 'Júpiter').retrogrado && hoy.find(p => p.nombre === 'Urano').retrogrado && !hoy.find(p => p.nombre === 'Mercurio').retrogrado, 'El 14 dic 2026: Júpiter y Urano retrógrados, Mercurio directo')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
