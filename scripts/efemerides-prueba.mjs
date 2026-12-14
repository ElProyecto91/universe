#!/usr/bin/env node
// scripts/efemerides-prueba.mjs
// ============================================================
// Verifica src/lib/efemerides.ts contra referencias independientes (no contra sí mismo):
//   · Sol: fórmulas de baja precisión de Meeus (Astronomical Algorithms, cap. 25), escritas aquí.
//   · Tiempo sidéreo: fórmula GMST de Meeus (cap. 12).
//   · Ascendente: definición geométrica (el punto de la eclíptica que cruza el horizonte este),
//     resuelta por bisección, frente a la fórmula cerrada del módulo.
//   · Eclipses de 2026 (17 feb, 3 mar, 12 ago, 28 ago): fechas publicadas, conocidas de antemano.
//   · Husos horarios: reglas de cambio de hora de la UE (último domingo de marzo y de octubre).
// Uso: node scripts/efemerides-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as Astro from 'astronomy-engine'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ENTRADA = path.join(RAIZ, 'src/lib/efemerides.ts')

let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const info = texto => console.log(`INFO  ${texto}`)

const rad = g => (g * Math.PI) / 180
const deg = r => (r * 180) / Math.PI
const norm = g => ((g % 360) + 360) % 360
const difAng = (a, b) => Math.abs(((a - b + 540) % 360) - 180) // diferencia circular, 0–180
const jd = fecha => +fecha / 86_400_000 + 2440587.5

// Generador pseudoaleatorio fijo: la prueba es reproducible
let semilla = 20261214
const azar = () => ((semilla = (semilla * 1664525 + 1013904223) % 4294967296) / 4294967296)

// ── Referencias independientes ──────────────────────────────

function solMeeus(fecha) {
  const T = (jd(fecha) - 2451545) / 36525
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T
  const M = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T)
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M)
  const omega = rad(125.04 - 1934.136 * T)
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) // longitud aparente
}

const gmstMeeus = fecha => {
  const d = jd(fecha) - 2451545
  const T = d / 36525
  return norm(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000)
}

// ── Carga del módulo ────────────────────────────────────────

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'efemerides-'))
const salida = path.join(carpeta, 'efemerides.mjs')
await build({ entryPoints: [ENTRADA], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const E = await import(pathToFileURL(salida).href)

const fechas = Array.from({ length: 80 }, () => new Date(Date.UTC(1950, 0, 1) + azar() * 100 * 365.25 * 86_400_000))

// ═══ 1. Sol ═══
console.log('\n── Sol ──')
let maxMeeus = 0, maxLib = 0
for (const f of fechas) {
  maxMeeus = Math.max(maxMeeus, difAng(E.longitud('Sol', f), solMeeus(f)))
  maxLib = Math.max(maxLib, difAng(E.longitud('Sol', f), Astro.SunPosition(f).elon))
}
ok(maxMeeus < 0.02, 'Sol: coincide con Meeus (1950–2050) en menos de 0,02°', `máx. ${maxMeeus.toFixed(5)}°`)
ok(maxLib < 0.005, 'Sol: mi conversión a equinoccio de la fecha coincide con SunPosition de la librería', `máx. ${maxLib.toFixed(6)}°`)
const est = Astro.Seasons(2026)
for (const [nombre, t, lon] of [['equinoccio de marzo', est.mar_equinox, 0], ['solsticio de junio', est.jun_solstice, 90], ['equinoccio de septiembre', est.sep_equinox, 180], ['solsticio de diciembre', est.dec_solstice, 270]]) {
  const d = difAng(E.longitud('Sol', t.date), lon)
  ok(d < 0.005, `Sol en el ${nombre} de 2026: ${lon}°`, `${t.date.toISOString().slice(0, 16)}Z, error ${d.toFixed(5)}°`)
}
const d0 = E.signoDe(E.longitud('Sol', new Date('2026-07-01T00:00:00Z')))
ok(d0.signo === 'Cáncer' && d0.grados > 8 && d0.grados < 9.5, 'Sol el 1 jul 2026: ~9° de Cáncer', `${d0.signo} ${d0.grados.toFixed(2)}°`)

// ═══ 2. Luna ═══
console.log('\n── Luna ──')
let maxNueva = 0, maxLlena = 0, n = 0
let inicio = new Date('2026-01-01T00:00:00Z')
for (let i = 0; i < 12; i++) {
  const nueva = Astro.SearchMoonPhase(0, inicio, 40)
  const llena = Astro.SearchMoonPhase(180, nueva.date, 40)
  maxNueva = Math.max(maxNueva, difAng(E.longitud('Luna', nueva.date), E.longitud('Sol', nueva.date)))
  maxLlena = Math.max(maxLlena, Math.abs(difAng(E.longitud('Luna', llena.date), E.longitud('Sol', llena.date)) - 180))
  inicio = new Date(+llena.date + 86_400_000); n++
}
ok(maxNueva < 0.05, `Luna nueva: Luna y Sol en la misma longitud (${n} lunaciones de 2026)`, `máx. ${maxNueva.toFixed(5)}°`)
ok(maxLlena < 0.05, `Luna llena: opuestos a 180° (${n} lunaciones)`, `máx. ${maxLlena.toFixed(5)}°`)

// ═══ 3. Eclipses de 2026 (fechas publicadas) ═══
console.log('\n── Eclipses 2026 ──')
const dia = t => t.date.toISOString().slice(0, 10)
const solares = []
for (let s = Astro.SearchGlobalSolarEclipse(new Date('2026-01-01T00:00:00Z')); s.peak.date.getUTCFullYear() === 2026; s = Astro.NextGlobalSolarEclipse(s.peak)) solares.push(dia(s.peak))
const lunares = []
for (let l = Astro.SearchLunarEclipse(new Date('2026-01-01T00:00:00Z')); l.peak.date.getUTCFullYear() === 2026; l = Astro.NextLunarEclipse(l.peak)) lunares.push(dia(l.peak))
ok(JSON.stringify(solares) === JSON.stringify(['2026-02-17', '2026-08-12']), 'Eclipses solares de 2026: 17 feb y 12 ago', solares.join(', '))
ok(JSON.stringify(lunares) === JSON.stringify(['2026-03-03', '2026-08-28']), 'Eclipses lunares de 2026: 3 mar y 28 ago', lunares.join(', '))

// ═══ 4. Retrógrados ═══
console.log('\n── Mercurio retrógrado 2026 ──')
const ests = E.estaciones('Mercurio', new Date('2026-01-01T00:00:00Z'), new Date('2026-12-31T23:59:00Z'))
const periodos = []
for (let i = 0; i < ests.length; i++) if (ests[i].tipo === 'retrograda' && ests[i + 1]?.tipo === 'directa') periodos.push([ests[i].fecha, ests[i + 1].fecha])
info(periodos.map(([a, b]) => `${a.toISOString().slice(0, 10)} → ${b.toISOString().slice(0, 10)}`).join(' | '))
ok(periodos.length === 3, 'Mercurio: 3 periodos retrógrados en 2026', String(periodos.length))
ok(periodos.every(([a, b]) => (b - a) / 86_400_000 > 18 && (b - a) / 86_400_000 < 26), 'Cada periodo dura entre 18 y 26 días (rango real de Mercurio)')
const sinEst = ['Sol', 'Luna'].flatMap(c => E.estaciones(c, new Date('2026-01-01T00:00:00Z'), new Date('2026-12-31T00:00:00Z')))
ok(sinEst.length === 0, 'El Sol y la Luna nunca tienen estaciones')
const saturno = E.estaciones('Saturno', new Date('2026-01-01T00:00:00Z'), new Date('2026-12-31T00:00:00Z'))
ok(saturno.length === 2 && saturno[0].tipo === 'retrograda' && saturno[1].tipo === 'directa', 'Saturno: una retrogradación al año (2 estaciones)', saturno.map(s => `${s.tipo} ${s.fecha.toISOString().slice(0, 10)}`).join(', '))

// ═══ 5. Tiempo sidéreo y ángulos ═══
console.log('\n── Tiempo sidéreo, ascendente y medio cielo ──')
let maxSid = 0
for (const f of fechas) maxSid = Math.max(maxSid, difAng(Astro.SiderealTime(f) * 15, gmstMeeus(f)))
ok(maxSid < 0.01, 'Tiempo sidéreo de la librería = GMST de Meeus (±0,01°; la diferencia es la ecuación de los equinoccios)', `máx. ${maxSid.toFixed(5)}°`)

// Ascendente por definición geométrica: el punto de la eclíptica con altura 0 y ángulo horario negativo (sale por el este).
function ascendenteGeometrico(fecha, lat, lonEste) {
  const t = Astro.MakeTime(fecha)
  const eps = rad(Astro.e_tilt(t).tobl)
  const ramc = rad(norm(Astro.SiderealTime(t) * 15 + lonEste))
  const phi = rad(lat)
  const altura = lam => {
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam))
    const ra = Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam))
    const H = ramc - ra
    return { alt: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)), senoH: Math.sin(H) }
  }
  const candidatos = []
  for (let g = 0; g < 360; g++) {
    let a = rad(g), b = rad(g + 1)
    let fa = altura(a).alt, fb = altura(b).alt
    if (fa === 0 || fa * fb < 0) {
      for (let i = 0; i < 60; i++) {
        const m = (a + b) / 2, fm = altura(m).alt
        if (fa * fm <= 0) { b = m; fb = fm } else { a = m; fa = fm }
      }
      const lam = (a + b) / 2
      if (altura(lam).senoH < 0) candidatos.push(norm(deg(lam))) // H < 0: al este del meridiano → saliendo
    }
  }
  return candidatos.length === 1 ? candidatos[0] : null
}

let maxAsc = 0, probadas = 0, maxMc = 0
for (let i = 0; i < 40; i++) {
  const f = fechas[i], lat = -62 + azar() * 124, lon = -180 + azar() * 360
  const ref = ascendenteGeometrico(f, lat, lon)
  const a = E.angulos(f, lat, lon)
  if (ref !== null) { maxAsc = Math.max(maxAsc, difAng(a.ascendente, ref)); probadas++ }
  // El medio cielo es el punto de la eclíptica con la misma ascensión recta que el meridiano
  const t = Astro.MakeTime(f), eps = rad(Astro.e_tilt(t).tobl), ramc = norm(Astro.SiderealTime(t) * 15 + lon)
  const raMc = norm(deg(Math.atan2(Math.sin(rad(a.medioCielo)) * Math.cos(eps), Math.cos(rad(a.medioCielo)))))
  maxMc = Math.max(maxMc, difAng(raMc, ramc))
}
ok(probadas >= 35 && maxAsc < 1e-6, `Ascendente: la fórmula cerrada coincide con la definición geométrica (${probadas} casos, lat ±62°)`, `máx. ${maxAsc.toExponential(2)}°`)
ok(maxMc < 1e-9, 'Medio cielo: su ascensión recta es la del meridiano', `máx. ${maxMc.toExponential(2)}°`)
// Caso conocido: en el ecuador con RAMC = 0° el ascendente es 0° de Cáncer (90°)
const t0 = (() => { // instante en que el tiempo sidéreo en longitud 0 vale ~0: minuto a minuto y luego segundo a segundo
  const mejorDe = (desde, paso, n) => {
    let mejor = desde, mejorD = 999
    for (let i = 0; i < n; i++) { const f = new Date(+desde + i * paso); const d = difAng(Astro.SiderealTime(f) * 15, 0); if (d < mejorD) { mejorD = d; mejor = f } }
    return mejor
  }
  const grueso = mejorDe(new Date(Date.UTC(2026, 5, 10, 0, 0)), 60_000, 1440)
  return mejorDe(new Date(+grueso - 120_000), 1000, 241) // 1 s de reloj = 0,004° de giro
})()
const ecuador = E.angulos(t0, 0, 0)
ok(difAng(ecuador.ascendente, 90) < 0.02 && difAng(ecuador.medioCielo, 0) < 0.02, 'Ecuador con el meridiano en 0° Aries: ascendente 0° Cáncer y MC 0° Aries', `ASC ${ecuador.ascendente.toFixed(3)}°, MC ${ecuador.medioCielo.toFixed(3)}°`)

// ═══ 6. Retorno solar ═══
console.log('\n── Retorno solar ──')
const natal = new Date('1990-07-01T10:00:00Z')
const retorno = E.retornoSolar(natal, 2026)
const dRet = difAng(E.longitud('Sol', retorno), E.longitud('Sol', natal))
ok(retorno && dRet < 1e-3 && Math.abs(+retorno - Date.UTC(2026, 6, 1, 10)) < 1.5 * 86_400_000, 'El retorno solar de 2026 cae cerca del cumpleaños y con la misma longitud solar', `${retorno?.toISOString().slice(0, 16)}Z, error ${dRet.toExponential(1)}°`)

// ═══ 7. Hora local → UTC ═══
console.log('\n── Hora local → UTC ──')
const caso = (iso, zona) => E.localAUtc(iso, zona)
const utc = x => x.utc.toISOString().slice(0, 16) + 'Z'
ok(utc(caso('2026-07-01T12:00', 'Europe/Madrid')) === '2026-07-01T10:00Z', 'Madrid en verano (+2): 12:00 → 10:00Z')
ok(utc(caso('2026-01-15T12:00', 'Europe/Madrid')) === '2026-01-15T11:00Z', 'Madrid en invierno (+1): 12:00 → 11:00Z')
const hueco = caso('2026-03-29T02:30', 'Europe/Madrid')
ok(hueco.inexistente && utc(hueco) === '2026-03-29T01:30Z', 'Madrid 29 mar 2026 02:30 no existió (salto a las 03:00): marcada como inexistente', utc(hueco))
const doble = caso('2026-10-25T02:30', 'Europe/Madrid')
ok(doble.ambigua && utc(doble) === '2026-10-25T00:30Z', 'Madrid 25 oct 2026 02:30 ocurrió dos veces: marcada como ambigua, se elige la primera', utc(doble))
ok(utc(caso('2026-07-01T12:00', 'America/New_York')) === '2026-07-01T16:00Z', 'Nueva York en verano (−4): 12:00 → 16:00Z')
ok(utc(caso('2026-01-15T12:00', 'Asia/Kolkata')) === '2026-01-15T06:30Z', 'Calcuta (+5:30, sin cambio de hora): 12:00 → 06:30Z')
let lanza = false
try { E.localAUtc('15/01/2026 12:00', 'Europe/Madrid') } catch { lanza = true }
ok(lanza, 'Un formato de fecha incorrecto lanza un error claro')

// ═══ 8. Rendimiento y peso ═══
console.log('\n── Rendimiento y peso ──')
const t1 = performance.now()
for (let i = 0; i < 200; i++) E.posiciones(fechas[i % fechas.length])
const ms = (performance.now() - t1) / 200
ok(ms < 20, 'Posiciones de los 10 cuerpos en menos de 20 ms (en este servidor)', `${ms.toFixed(2)} ms`)
const web = await build({ entryPoints: [ENTRADA], bundle: true, format: 'esm', platform: 'browser', minify: true, treeShaking: true, write: false, logLevel: 'silent' })
const bytes = web.outputFiles[0].contents
info(`Peso en el navegador: ${(bytes.length / 1024).toFixed(0)} KB minificado, ${(zlib.gzipSync(bytes).length / 1024).toFixed(0)} KB con gzip (módulo completo con la librería)`)

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
