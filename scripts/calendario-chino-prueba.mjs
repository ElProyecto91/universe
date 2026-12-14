#!/usr/bin/env node
// scripts/calendario-chino-prueba.mjs
// ============================================================
// Verifica src/lib/calendarioChino.ts:
//   · Año nuevo lunar de 1900 a 2099 contra scripts/calendario-chino-referencia.json (paquete «lunardate»,
//     que usa las tablas del Observatorio de Hong Kong). Esta prueba NO necesita Python.
//   · Animal y elemento de cada año, la regla de quien nace antes del año nuevo, el ciclo de 60 años.
//   · Las relaciones tradicionales entre animales (choque, armonías, daño, castigo, ruptura) y los ciclos
//     de los elementos, con propiedades de simetría y recuentos que cualquier tabla correcta cumple.
// Uso: node scripts/calendario-chino-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'calendario-chino-'))
const salida = path.join(carpeta, 'chino.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/calendarioChino.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const C = await import(pathToFileURL(salida).href)

// ═══ 1. Año nuevo lunar contra el Observatorio de Hong Kong ═══
console.log('\n── Año nuevo lunar, 1900–2099 ──')
const ref = JSON.parse(fs.readFileSync(path.join(RAIZ, 'scripts/calendario-chino-referencia.json'), 'utf8'))
console.log(`INFO  ${ref.fuente}`)
const t0 = Date.now()
const mal = []
for (const [anio, esperada] of Object.entries(ref.aniosNuevos)) {
  const r = C.inicioAnioChino(Number(anio)).fecha
  if (r !== esperada) mal.push(`${anio}: ${r} ≠ ${esperada}`)
}
ok(mal.length === 0, `Las ${Object.keys(ref.aniosNuevos).length} fechas coinciden`, mal.join(' | ') || `${Date.now() - t0} ms`)
const conocidas = { 2020: '2020-01-25', 2021: '2021-02-12', 2022: '2022-02-01', 2023: '2023-01-22', 2024: '2024-02-10', 2025: '2025-01-29', 2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03', 2031: '2031-01-23', 2032: '2032-02-11', 2033: '2033-01-31', 2034: '2034-02-19' }
ok(Object.entries(conocidas).every(([a, f]) => C.inicioAnioChino(Number(a)).fecha === f), 'Fechas de 2020 a 2034 escritas a mano (2034 tiene mes 11 intercalar)')
ok(C.inicioAnioChino(1916).fecha === '1916-02-03', '1916: antes de 1929 cuenta la hora media de Pekín (la luna nueva cae a las 23:5x del día 3)')
const fechas = Object.values(ref.aniosNuevos)
ok(fechas.every(f => f >= f.slice(0, 4) + '-01-21' && f <= f.slice(0, 4) + '-02-20'), 'Siempre entre el 21 de enero y el 20 de febrero')
ok(Math.abs(C.inicioAnioChino(2026).lunaNueva - new Date('2026-02-17T12:01:00Z')) < 5 * 60_000, 'Luna nueva de 2026: 17 de febrero, ~12:01 UTC', C.inicioAnioChino(2026).lunaNueva.toISOString())

// ═══ 2. Animal y elemento ═══
console.log('\n── Animal y elemento ──')
const a = n => C.anioChino(n)
const etiqueta = n => `${a(n).animal} de ${a(n).elemento} ${a(n).polaridad}`
const esperados = {
  1984: 'Rata de Madera yang', 1990: 'Caballo de Metal yang', 1996: 'Rata de Fuego yang', 2000: 'Dragón de Metal yang',
  2020: 'Rata de Metal yang', 2024: 'Dragón de Madera yang', 2025: 'Serpiente de Madera yin', 2026: 'Caballo de Fuego yang',
  2027: 'Cabra de Fuego yin', 2028: 'Mono de Tierra yang', 1966: 'Caballo de Fuego yang', 1989: 'Serpiente de Tierra yin',
}
for (const [n, e] of Object.entries(esperados)) ok(etiqueta(Number(n)) === e, `${n}: ${e}`, etiqueta(Number(n)))
ok(a(2027).inicio === '2027-02-06' && a(2027).fin === '2028-01-25', 'El año 2027 va del 6 de febrero de 2027 al 25 de enero de 2028', `${a(2027).inicio} → ${a(2027).fin}`)
let ciclo = true
for (let y = 1900; y <= 2030; y++) if (a(y).animal !== a(y + 60).animal || a(y).elemento !== a(y + 60).elemento || a(y).polaridad !== a(y + 60).polaridad) ciclo = false
ok(ciclo, 'El ciclo de 60 años repite animal, elemento y polaridad')
let seguidos = true
for (let y = 1900; y <= 2098; y++) if (a(y).fin >= a(y + 1).inicio || C.anioChino(y).fin !== new Date(Date.parse(a(y + 1).inicio) - 86400000).toISOString().slice(0, 10)) seguidos = false
ok(seguidos, 'Cada año chino termina el día antes de que empiece el siguiente')
ok(C.ANIMALES.length === 12 && C.CARACTERES_ANIMAL.length === 12 && C.ANIMALES.every(x => C.animalDeSlug(C.SLUG_ANIMAL[x]) === x), 'Doce animales, doce caracteres, rutas que se leen de vuelta')
ok(C.aniosDelAnimal('Cabra', 1990, 2030).join() === '1991,2003,2015,2027' && C.aniosDelAnimal('Dragón', 1990, 2030).join() === '2000,2012,2024', 'Años de cada animal')

// ═══ 3. A qué año pertenece una fecha ═══
console.log('\n── Quien nace antes del año nuevo lunar ──')
const de = f => { const r = C.anioChinoDe(f); return `${r.animal} ${r.elemento} (${r.anio})` }
ok(de('1990-01-26') === 'Serpiente Tierra (1989)', '26 de enero de 1990 (el año nuevo fue el 27): Serpiente de Tierra', de('1990-01-26'))
ok(de('1990-01-27') === 'Caballo Metal (1990)', 'El mismo día del año nuevo ya es del animal nuevo', de('1990-01-27'))
ok(de('2000-02-04') === 'Conejo Tierra (1999)' && de('2000-02-05') === 'Dragón Metal (2000)', 'Febrero de 2000: Conejo hasta el día 4, Dragón desde el 5')
ok(de('1996-02-18') === 'Cerdo Madera (1995)' && de('1996-02-19') === 'Rata Fuego (1996)', 'Febrero de 1996: Cerdo hasta el 18, Rata desde el 19')
ok(de('2026-01-01') === 'Serpiente Madera (2025)', '1 de enero de 2026 todavía es Serpiente de Madera (2025)', de('2026-01-01'))
ok(de('2026-12-14') === 'Caballo Fuego (2026)', 'Hoy (14 de diciembre de 2026): Caballo de Fuego', de('2026-12-14'))
ok(de('2027-02-05') === 'Caballo Fuego (2026)' && de('2027-02-06') === 'Cabra Fuego (2027)', '2027: Caballo hasta el 5 de febrero, Cabra desde el 6')
ok(de('2033-01-30') === 'Rata Agua (2032)' && de('2033-01-31') === 'Buey Agua (2033)', 'Enero de 2033: Rata hasta el día 30, Buey desde el 31', de('2033-01-30'))
let lanzo = false
try { C.anioChinoDe('15/08/1991') } catch { lanzo = true }
ok(lanzo, 'Un formato de fecha incorrecto da error')

// ═══ 4. Relaciones entre animales ═══
console.log('\n── Relaciones entre animales ──')
const A = n => C.ANIMALES.indexOf(n)
const rel = (p, y) => C.relaciones(A(p), A(y)).join('+') || '—'
const casos = [
  ['Rata', 'Caballo', 'choque'], ['Buey', 'Cabra', 'choque+castigo'], ['Tigre', 'Mono', 'choque+castigo'], ['Conejo', 'Gallo', 'choque'],
  ['Dragón', 'Perro', 'choque'], ['Serpiente', 'Cerdo', 'choque'],
  ['Rata', 'Buey', 'armonia-seis'], ['Tigre', 'Cerdo', 'armonia-seis+ruptura'], ['Conejo', 'Perro', 'armonia-seis'], ['Dragón', 'Gallo', 'armonia-seis'],
  ['Serpiente', 'Mono', 'armonia-seis+castigo+ruptura'], ['Caballo', 'Cabra', 'armonia-seis'],
  ['Rata', 'Dragón', 'armonia-tres'], ['Rata', 'Mono', 'armonia-tres'], ['Buey', 'Gallo', 'armonia-tres'], ['Tigre', 'Perro', 'armonia-tres'], ['Conejo', 'Cabra', 'armonia-tres'],
  ['Rata', 'Cabra', 'dano'], ['Buey', 'Caballo', 'dano'], ['Tigre', 'Serpiente', 'dano+castigo'], ['Conejo', 'Dragón', 'dano'], ['Mono', 'Cerdo', 'dano'], ['Gallo', 'Perro', 'dano'],
  ['Rata', 'Conejo', 'castigo'], ['Buey', 'Perro', 'castigo'], ['Cabra', 'Perro', 'castigo+ruptura'],
  ['Rata', 'Gallo', 'ruptura'], ['Buey', 'Dragón', 'ruptura'], ['Conejo', 'Caballo', 'ruptura'],
  ['Dragón', 'Dragón', 'mismo+autocastigo'], ['Caballo', 'Caballo', 'mismo+autocastigo'], ['Gallo', 'Gallo', 'mismo+autocastigo'], ['Cerdo', 'Cerdo', 'mismo+autocastigo'],
  ['Rata', 'Rata', 'mismo'], ['Cabra', 'Cabra', 'mismo'], ['Dragón', 'Cerdo', '—'], ['Buey', 'Mono', '—'],
]
const ordenar = s => s.split('+').sort().join('+')
for (const [p, y, e] of casos) {
  const r = rel(p, y)
  ok(ordenar(r) === ordenar(e), `${p} y año de ${y}: ${e}`, r === e ? '' : r)
}
let simetrica = true
const conteo = Array.from({ length: 12 }, () => ({ choque: 0, six: 0, three: 0, dano: 0, ruptura: 0, castigo: 0 }))
for (let p = 0; p < 12; p++) for (let y = 0; y < 12; y++) {
  const x = C.relaciones(p, y).slice().sort().join(), z = C.relaciones(y, p).slice().sort().join()
  if (x !== z) simetrica = false
  const r = C.relaciones(p, y)
  if (r.includes('choque')) conteo[p].choque++
  if (r.includes('armonia-seis')) conteo[p].six++
  if (r.includes('armonia-tres')) conteo[p].three++
  if (r.includes('dano')) conteo[p].dano++
  if (r.includes('ruptura')) conteo[p].ruptura++
  if (r.includes('castigo')) conteo[p].castigo++
}
ok(simetrica, 'Las 144 combinaciones son simétricas (la relación de A con B es la de B con A)')
ok(conteo.every(c => c.choque === 1 && c.six === 1 && c.three === 2 && c.dano === 1 && c.ruptura === 1), 'Cada animal tiene 1 choque, 1 armonía de seis, 2 de tres, 1 daño y 1 ruptura')
ok(conteo.map(c => c.castigo).join() === '1,2,2,1,0,2,0,2,2,0,2,0', 'Castigos por animal: 1,2,2,1,0,2,0,2,2,0,2,0', conteo.map(c => c.castigo).join())
ok(C.animalesEnRelacion(A('Rata'), 'armonia-tres').map(i => C.ANIMALES[i]).join() === 'Dragón,Mono' && C.animalesEnRelacion(A('Tigre'), 'castigo').map(i => C.ANIMALES[i]).join() === 'Serpiente,Mono', 'Listas de animales afines y en tensión')

// ═══ 5. Elementos ═══
console.log('\n── Elementos ──')
const E = C.relacionElemental
ok(E('Madera', 'Madera') === 'igual' && E('Madera', 'Agua') === 'el-anio-te-nutre' && E('Madera', 'Fuego') === 'tu-nutres-al-anio' && E('Madera', 'Metal') === 'el-anio-te-controla' && E('Madera', 'Tierra') === 'controlas-al-anio', 'Madera frente a los cinco elementos')
let cinco = true
for (const p of C.ELEMENTOS_CHINOS) {
  const vistos = C.ELEMENTOS_CHINOS.map(y => E(p, y)).sort().join()
  if (vistos !== ['controlas-al-anio', 'el-anio-te-controla', 'el-anio-te-nutre', 'igual', 'tu-nutres-al-anio'].join()) cinco = false
}
ok(cinco, 'Cada elemento tiene exactamente una de las cinco relaciones con cada otro')
ok(C.ELEMENTOS_CHINOS.every(p => C.ELEMENTOS_CHINOS.every(y => (E(p, y) === 'el-anio-te-nutre') === (E(y, p) === 'tu-nutres-al-anio') && (E(p, y) === 'el-anio-te-controla') === (E(y, p) === 'controlas-al-anio'))), 'Las relaciones son coherentes en los dos sentidos')

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} PRUEBA(S) FALLIDA(S)`)
process.exit(fallos === 0 ? 0 : 1)
