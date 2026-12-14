#!/usr/bin/env node
// scripts/calendario-astral-prueba.mjs
// ============================================================
// Verifica src/lib/calendarioAstral.ts contra hechos conocidos de antemano (no contra sí mismo):
//   · Eclipses de 2026: solar anular 17 feb, lunar total 3 mar, solar total 12 ago, lunar parcial 28 ago.
//   · Mercurio retrógrado 2026: 26 feb–20 mar, 29 jun–23 jul, 24 oct–13 nov.
//   · Lunas llenas de 2026 (3 ene, 1 feb, 3 mar… 24 dic): 13 en el año, la del 31 may es la segunda de mayo.
//   · Equinoccios y solsticios de 2026 frente a Seasons() de la librería.
//   · Estructura: orden cronológico, sin duplicados, cada Mercurio retrógrado empieza y acaba dentro del año.
// Uso: node scripts/calendario-astral-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as Astro from 'astronomy-engine'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const DIA = 86_400_000
const dia = f => f.toISOString().slice(0, 10)
const cerca = (f, esperado, tolDias = 1) => Math.abs(+f - +new Date(esperado + 'T12:00:00Z')) <= (tolDias + 0.5) * DIA

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'calendario-'))
const salida = path.join(carpeta, 'calendario.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/calendarioAstral.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const C = await import(pathToFileURL(salida).href)

const ev = C.eventosDelAnio(2026)
console.log(`\n${ev.length} eventos en 2026`)

console.log('\n── Eclipses 2026 ──')
const ecl = ev.filter(e => e.tipo === 'eclipse')
const buscar = (titulo, sub, fecha) => ecl.find(e => e.titulo === titulo && e.subtitulo === sub && cerca(e.fecha, fecha, 0))
ok(!!buscar('Eclipse solar', 'Anular', '2026-02-17'), 'Eclipse solar anular del 17 feb')
ok(!!buscar('Eclipse lunar', 'Total', '2026-03-03'), 'Eclipse lunar total del 3 mar')
ok(!!buscar('Eclipse solar', 'Total', '2026-08-12'), 'Eclipse solar total del 12 ago')
ok(!!buscar('Eclipse lunar', 'Parcial', '2026-08-28'), 'Eclipse lunar parcial del 28 ago')
ok(ecl.filter(e => e.titulo === 'Eclipse solar').length === 2, 'Dos eclipses solares en 2026', ecl.filter(e => e.titulo === 'Eclipse solar').map(e => dia(e.fecha)).join(', '))

console.log('\n── Mercurio retrógrado 2026 ──')
const merc = C.retrogradaciones('Mercurio', 2026)
const esperadosMerc = [['2026-02-26', '2026-03-20'], ['2026-06-29', '2026-07-23'], ['2026-10-24', '2026-11-13']]
ok(merc.length === 3, 'Tres periodos', merc.map(p => `${dia(p.desde)}→${dia(p.hasta)}`).join('  '))
esperadosMerc.forEach(([a, b], i) => ok(merc[i] && cerca(merc[i].desde, a) && cerca(merc[i].hasta, b), `Periodo ${i + 1}: ${a} → ${b}`))
ok(merc.every(p => p.hasta > p.desde && (+p.hasta - +p.desde) / DIA > 18 && (+p.hasta - +p.desde) / DIA < 26), 'Cada periodo dura entre 18 y 26 días')

console.log('\n── Estado «hoy» ──')
const e1 = C.estadoRetrogrado('Mercurio', new Date('2026-03-10T12:00:00Z'))
ok(e1.retrogrado && !!e1.actual && !!e1.siguiente && cerca(e1.siguiente.desde, '2026-06-29'), '10 mar 2026: retrógrado; el siguiente empieza el 29 jun')
const e2 = C.estadoRetrogrado('Mercurio', new Date('2026-05-01T12:00:00Z'))
ok(!e2.retrogrado && cerca(e2.anterior.hasta, '2026-03-20') && cerca(e2.siguiente.desde, '2026-06-29'), '1 may 2026: directo; anterior termina el 20 mar')
const e3 = C.estadoRetrogrado('Mercurio', new Date('2026-12-20T12:00:00Z'))
ok(!e3.retrogrado && !!e3.siguiente && e3.siguiente.desde.getUTCFullYear() === 2027, '20 dic 2026: el siguiente periodo es de 2027 (cruza de año)', e3.siguiente ? dia(e3.siguiente.desde) : 'ninguno')
const e4 = C.estadoRetrogrado('Mercurio', new Date('2027-01-05T12:00:00Z'))
ok(!!e4.anterior && cerca(e4.anterior.hasta, '2026-11-13'), '5 ene 2027: el anterior termina el 13 nov 2026')

console.log('\n── Lunas 2026 ──')
const llenas = ev.filter(e => e.tipo === 'luna' && e.titulo === 'Luna llena')
const nuevas = ev.filter(e => e.tipo === 'luna' && e.titulo === 'Luna nueva')
ok(llenas.length === 13, '13 lunas llenas', String(llenas.length))
ok(cerca(llenas[0].fecha, '2026-01-03') && cerca(llenas[llenas.length - 1].fecha, '2026-12-24'), 'Primera llena 3 ene, última 24 dic', `${dia(llenas[0].fecha)} y ${dia(llenas[llenas.length - 1].fecha)}`)
ok(llenas.filter(e => e.fecha.getUTCMonth() === 4).length === 2, 'Mayo 2026 tiene dos lunas llenas (1 y 31)')
ok(cerca(nuevas[0].fecha, '2026-01-18') && nuevas.length >= 12 && nuevas.length <= 13, 'Luna nueva 18 ene y 12–13 en el año', `${nuevas.length}`)
const entre = llenas.map((l, i) => i ? (+l.fecha - +llenas[i - 1].fecha) / DIA : 29.5)
ok(entre.every(d => d > 29 && d < 30), 'Entre lunas llenas pasan 29–30 días', `mín ${Math.min(...entre).toFixed(2)} máx ${Math.max(...entre).toFixed(2)}`)
// En cada luna llena la Luna y el Sol están en signos opuestos (180° ± 1°): se comprueba con la librería directamente
const desvio = Math.max(...llenas.map(l => Math.abs(Math.abs(Astro.MoonPhase(l.fecha) - 180))))
ok(desvio < 0.01, 'En cada luna llena la fase es 180° (±0,01°)', `máx. ${desvio.toFixed(5)}°`)

console.log('\n── Ingresos del Sol 2026 ──')
const ing = ev.filter(e => e.tipo === 'ingreso')
const est = Astro.Seasons(2026)
ok(ing.length === 12, '12 ingresos', String(ing.length))
const aries = ing.find(e => e.signo === 'Aries'), cancer = ing.find(e => e.signo === 'Cáncer'), libra = ing.find(e => e.signo === 'Libra'), capri = ing.find(e => e.signo === 'Capricornio')
ok(Math.abs(+aries.fecha - +est.mar_equinox.date) < 120_000, 'Aries = equinoccio de marzo (±2 min)')
ok(Math.abs(+cancer.fecha - +est.jun_solstice.date) < 120_000, 'Cáncer = solsticio de junio (±2 min)')
ok(Math.abs(+libra.fecha - +est.sep_equinox.date) < 120_000, 'Libra = equinoccio de septiembre (±2 min)')
ok(Math.abs(+capri.fecha - +est.dec_solstice.date) < 120_000, 'Capricornio = solsticio de diciembre (±2 min)')

console.log('\n── Estructura ──')
ok(ev.every((e, i) => i === 0 || +ev[i - 1].fecha <= +e.fecha), 'Orden cronológico')
ok(ev.every(e => e.fecha.getUTCFullYear() === 2026), 'Todos los eventos caen en 2026')
ok(ev.every(e => e.titulo && e.icono), 'Todos tienen título e icono')
const planetas = ev.filter(e => e.tipo === 'retrogrado')
ok(['Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón'].every(p => planetas.some(e => e.titulo === p) || p === 'Venus' || p === 'Marte'),
  'Aparecen los planetas lentos (Venus y Marte retroceden solo cada 1,5–2 años)')
const cielo = C.cieloDeHoy(new Date('2026-12-24T01:00:00Z'))
ok(cielo.luna.nombre === 'Luna llena' && cielo.luna.iluminacion > 98, 'Cielo del 24 dic 2026 (luna llena): fase y >98 % de iluminación', `${cielo.luna.nombre} ${cielo.luna.iluminacion}%`)
ok(cielo.sol.signo === 'Capricornio', 'Sol en Capricornio el 24 dic', cielo.sol.signo)

console.log('\n── Rendimiento ──')
let t0 = performance.now(); C.eventosDelAnio(2027); const msAnio = performance.now() - t0
t0 = performance.now(); C.estadoRetrogrado('Mercurio', new Date()); const msMerc = performance.now() - t0
ok(msAnio < 1500, 'Calendario de un año completo en menos de 1,5 s (en este servidor)', `${msAnio.toFixed(0)} ms`)
ok(msMerc < 300, 'Estado de Mercurio en menos de 300 ms', `${msMerc.toFixed(0)} ms`)

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
