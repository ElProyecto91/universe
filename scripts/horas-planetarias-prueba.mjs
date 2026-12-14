#!/usr/bin/env node
// scripts/horas-planetarias-prueba.mjs
// ============================================================
// Verifica src/lib/horasPlanetarias.ts:
//   · Amanecer y atardecer contra Swiss Ephemeris: scripts/horas-planetarias-referencia.json guarda los
//     valores calculados con pyswisseph para 16 lugares y fechas (hemisferio sur, medias horas de desfase,
//     cambios de hora, puesta después de medianoche…). Esta prueba NO necesita Python.
//   · La regla clásica: 24 horas contiguas, 12 de día y 12 de noche de igual duración dentro de cada
//     tramo, regente del día de la semana y orden caldeo (con la tabla tradicional escrita a mano).
//   · Qué hora es «ahora»: antes del amanecer manda la noche del día anterior; los límites.
//   · Latitudes polares (el Sol no sale o no se pone) y cambios de hora.
// Uso: node scripts/horas-planetarias-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'horas-planetarias-'))
const salida = path.join(carpeta, 'horas.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/horasPlanetarias.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const H = await import(pathToFileURL(salida).href)

const MADRID = { latitud: 40.4168, longitud: -3.7038, zona: 'Europe/Madrid' }
const hora = (d, zona) => d.toLocaleTimeString('es-ES', { timeZone: zona, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

// ═══ 1. Contra Swiss Ephemeris ═══
console.log('\n── Amanecer y atardecer contra Swiss Ephemeris ──')
const ref = JSON.parse(fs.readFileSync(path.join(RAIZ, 'scripts/horas-planetarias-referencia.json'), 'utf8'))
console.log(`INFO  ${ref.fuente}`)
let peor = 0
for (const c of ref.casos) {
  const lugar = { latitud: c.latitud, longitud: c.longitud, zona: c.zona }
  const d = H.diaPlanetario(c.fecha, lugar)
  if (!d) { ok(false, `${c.nombre}: hay día planetario`); continue }
  const difs = [
    Math.abs(+d.amanecer - +new Date(c.amanecer)),
    Math.abs(+d.atardecer - +new Date(c.atardecer)),
    Math.abs(+d.amanecerSiguiente - +new Date(c.amanecerSiguiente)),
  ].map(x => x / 1000)
  peor = Math.max(peor, ...difs)
  ok(Math.max(...difs) <= 45, `${c.nombre}: amanecer ${hora(d.amanecer, c.zona)}, atardecer ${hora(d.atardecer, c.zona)}`, `diferencia máx. ${Math.max(...difs).toFixed(1)} s`)
}
ok(peor <= 45, 'Todas las diferencias con Swiss Ephemeris ≤ 45 s', `peor caso ${peor.toFixed(1)} s`)

// ═══ 2. Estructura de las 24 horas ═══
console.log('\n── Estructura del día planetario ──')
const dia = H.diaPlanetario('2026-12-14', MADRID)
ok(dia.horas.length === 24, '24 horas')
ok(dia.horas.filter(h => h.diurna).length === 12 && dia.horas.slice(0, 12).every(h => h.diurna), '12 de día seguidas de 12 de noche')
ok(+dia.horas[0].desde === +dia.amanecer, 'La primera hora empieza en el amanecer')
ok(+dia.horas[11].hasta === +dia.atardecer && +dia.horas[12].desde === +dia.atardecer, 'La hora 12 del día termina en el atardecer y la noche empieza ahí')
ok(+dia.horas[23].hasta === +dia.amanecerSiguiente, 'La última hora termina en el siguiente amanecer')
ok(dia.horas.every((h, i) => i === 23 || +h.hasta === +dia.horas[i + 1].desde), 'Las horas son contiguas, sin huecos ni solapes')
const largos = dia.horas.map(h => +h.hasta - +h.desde)
ok(Math.max(...largos.slice(0, 12)) - Math.min(...largos.slice(0, 12)) <= 1, 'Las 12 horas de día duran lo mismo')
ok(Math.max(...largos.slice(12)) - Math.min(...largos.slice(12)) <= 1, 'Las 12 horas de noche duran lo mismo')
ok(dia.minutosHoraDia < 60 && dia.minutosHoraNoche > 60, 'En diciembre en Madrid la hora de día es corta y la de noche, larga', `${dia.minutosHoraDia.toFixed(1)} min / ${dia.minutosHoraNoche.toFixed(1)} min`)
const verano = H.diaPlanetario('2026-06-21', MADRID)
ok(verano.minutosHoraDia > 60 && verano.minutosHoraNoche < 60, 'En junio ocurre al revés', `${verano.minutosHoraDia.toFixed(1)} min / ${verano.minutosHoraNoche.toFixed(1)} min`)
ok(Math.abs((dia.minutosHoraDia + dia.minutosHoraNoche) * 12 - 1440) < 3, 'Día + noche suman 24 horas (±3 min, el día solar no mide exactamente 24 h)', `${((dia.minutosHoraDia + dia.minutosHoraNoche) * 12).toFixed(1)} min`)
const equinoccio = H.diaPlanetario('2026-03-20', { latitud: 1.3521, longitud: 103.8198, zona: 'Asia/Singapore' })
ok(Math.abs(equinoccio.minutosHoraDia - 60) < 2, 'Cerca del ecuador en el equinoccio las horas rondan los 60 min', `${equinoccio.minutosHoraDia.toFixed(1)} min`)

// ═══ 3. Regente del día y orden caldeo ═══
console.log('\n── Regentes y orden caldeo ──')
// Tabla tradicional (escrita a mano): planetas de las horas 1–24 de cada día, empezando por el domingo
const TABLA = {
  0: 'Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio',
  1: 'Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter',
  2: 'Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus',
  3: 'Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno',
  4: 'Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol',
  5: 'Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna',
  6: 'Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte Sol Venus Mercurio Luna Saturno Júpiter Marte',
}
// 2026-12-13 es domingo
const FECHAS = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']
const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
for (let i = 0; i < 7; i++) {
  const d = H.diaPlanetario(FECHAS[i], MADRID)
  const planetas = d.horas.map(h => h.planeta).join(' ')
  ok(d.diaSemana === i && planetas === TABLA[i], `${NOMBRES[i]}: rige ${d.regente} y las 24 horas coinciden con la tabla tradicional`)
}
ok(H.REGENTE_DIA.join() === 'Sol,Luna,Marte,Mercurio,Júpiter,Venus,Saturno', 'Regentes de domingo a sábado')
// Continuidad: la hora 25 de un día es la hora 1 del siguiente, así que el orden nunca se rompe
let continuo = true
for (let i = 0; i < 7; i++) {
  const d = H.diaPlanetario(FECHAS[i], MADRID), s = H.diaPlanetario(FECHAS[i] === '2026-12-19' ? '2026-12-20' : FECHAS[i + 1], MADRID)
  const siguienteCaldeo = H.ORDEN_CALDEO[(H.ORDEN_CALDEO.indexOf(d.horas[23].planeta) + 1) % 7]
  if (siguienteCaldeo !== s.horas[0].planeta) continuo = false
}
ok(continuo, 'La última hora de cada noche enlaza con la primera del día siguiente en orden caldeo')
ok(H.diaPlanetario('2026-12-14', MADRID).regente === 'Luna', '14 de diciembre de 2026 es lunes: día de la Luna')
ok(H.ORDEN_CALDEO.join() === 'Saturno,Júpiter,Marte,Sol,Venus,Mercurio,Luna', 'Orden caldeo: de Saturno a la Luna')
ok(Object.keys(H.ASOCIACION).length === 7 && Object.keys(H.GLIFO_PLANETA).length === 7, 'Hay glifo y asociación para los 7 planetas')

// ═══ 4. La hora de «ahora» ═══
console.log('\n── Qué hora es ahora ──')
const lunes = H.diaPlanetario('2026-12-14', MADRID)
const antes = new Date(+lunes.amanecer - 60_000)
const a1 = H.horaActual(antes, MADRID)
ok(a1.dia.fecha === '2026-12-13' && a1.hora.diurna === false && a1.hora.numero === 12, 'Un minuto antes del amanecer del lunes sigue la noche del domingo (hora 12)', `${a1.dia.fecha} · ${a1.hora.planeta}`)
ok(a1.dia.regente === 'Sol', 'Esa noche pertenece al día del Sol')
const a2 = H.horaActual(lunes.amanecer, MADRID)
ok(a2.dia.fecha === '2026-12-14' && a2.hora.numero === 1 && a2.hora.diurna && a2.hora.planeta === 'Luna', 'En el instante del amanecer empieza la hora 1 del lunes, de la Luna', a2.hora.planeta)
const a3 = H.horaActual(new Date(+lunes.horas[1].desde - 1), MADRID)
ok(a3.hora.numero === 1, 'Un milisegundo antes del final sigue la hora 1')
const a4 = H.horaActual(lunes.horas[1].desde, MADRID)
ok(a4.hora.numero === 2 && a4.hora.planeta === 'Saturno', 'El final de una hora es el inicio de la siguiente (intervalo abierto por la derecha)')
const mitad = new Date((+lunes.horas[4].desde + +lunes.horas[4].hasta) / 2)
const a5 = H.horaActual(mitad, MADRID)
ok(Math.abs(a5.avance - 0.5) < 1e-4, 'El avance dentro de la hora es proporcional', a5.avance.toFixed(3))
const a6 = H.horaActual(new Date(+lunes.atardecer + 60_000), MADRID)
ok(a6.hora.numero === 1 && !a6.hora.diurna, 'Un minuto tras el atardecer empieza la hora 1 de la noche')
const a7 = H.horaActual(new Date('2026-12-14T23:30:00+01:00'), MADRID)
ok(a7.dia.fecha === '2026-12-14' && !a7.hora.diurna, 'A las 23:30 todavía es el lunes planetario, de noche')
const a8 = H.horaActual(new Date('2026-12-15T02:00:00+01:00'), MADRID)
ok(a8.dia.fecha === '2026-12-14' && a8.dia.regente === 'Luna', 'A las 02:00 del martes sigue mandando el lunes (la Luna)')
// En Reikiavik el 21 de junio el Sol se pone a las 00:03 del 22: a las 00:05 ya es la noche del día 21
const REI = { latitud: 64.1466, longitud: -21.9426, zona: 'Atlantic/Reykjavik' }
const r1 = H.horaActual(new Date('2026-06-22T00:05:00Z'), REI)
ok(r1 && r1.dia.fecha === '2026-06-21' && !r1.hora.diurna && r1.hora.numero === 1, 'Reikiavik, 00:05 del 22 de junio: primera hora de noche del 21', r1 && `${r1.dia.fecha} · hora ${r1.hora.numero} · ${r1.hora.planeta}`)
ok(H.diaPlanetario('2026-06-21', REI).atardecer > new Date('2026-06-22T00:00:00Z'), 'El atardecer del 21 de junio cae después de la medianoche local')

// ═══ 5. Polos, fechas y zonas ═══
console.log('\n── Casos límite ──')
const TROMSO = { latitud: 69.6492, longitud: 18.9553, zona: 'Europe/Oslo' }
ok(H.diaPlanetario('2026-06-21', TROMSO) === null, 'Tromsø en el solsticio de verano (sol de medianoche): no hay día planetario')
ok(H.diaPlanetario('2026-12-21', TROMSO) === null, 'Tromsø en el solsticio de invierno (noche polar): no hay día planetario')
ok(H.horaActual(new Date('2026-06-21T12:00:00Z'), TROMSO) === null, 'horaActual devuelve null en esos días')
ok(H.diaPlanetario('2026-03-21', TROMSO) !== null, 'Tromsø en el equinoccio sí tiene día planetario')
ok(H.fechaCivil(new Date('2026-12-14T23:30:00Z'), 'Europe/Madrid') === '2026-12-15' && H.fechaCivil(new Date('2026-12-14T23:30:00Z'), 'America/Lima') === '2026-12-14', 'La fecha civil depende de la zona del lugar')
ok(H.sumarDias('2026-12-31', 1) === '2027-01-01' && H.sumarDias('2028-03-01', -1) === '2028-02-29' && H.sumarDias('2026-12-14', 0) === '2026-12-14', 'Sumar días atraviesa fin de año y año bisiesto')
ok(H.diasEntreFechas('2026-12-14', '2026-12-17') === 3 && H.diasEntreFechas('2026-12-17', '2026-12-14') === -3, 'Diferencia de días entre fechas')
let lanzo = false
try { H.diaPlanetario('14/12/2026', MADRID) } catch { lanzo = true }
ok(lanzo, 'Una fecha con formato incorrecto da error en lugar de un resultado falso')
// Cambio de hora de otoño en Madrid (25 de octubre de 2026, 25 horas): el día planetario sigue siendo coherente
const otono = H.diaPlanetario('2026-10-25', MADRID)
ok(otono && Math.abs(+otono.amanecerSiguiente - +otono.amanecer - 24 * 3600_000) < 5 * 60_000, 'Cambio de hora de otoño: de amanecer a amanecer pasan ~24 h reales', `${((+otono.amanecerSiguiente - +otono.amanecer) / 3600_000).toFixed(2)} h`)
// 400 días seguidos en tres lugares: nunca falla ni se rompe la estructura
let rotos = 0
for (const lugar of [MADRID, { latitud: -33.8688, longitud: 151.2093, zona: 'Australia/Sydney' }, { latitud: 64.1466, longitud: -21.9426, zona: 'Atlantic/Reykjavik' }]) {
  let f = '2026-01-01'
  for (let i = 0; i < 400; i++, f = H.sumarDias(f, 1)) {
    const d = H.diaPlanetario(f, lugar)
    if (!d || d.horas.length !== 24 || d.horas.some((h, k) => !(+h.hasta > +h.desde) || (k < 23 && +h.hasta !== +d.horas[k + 1].desde)) || +d.amanecer >= +d.atardecer) rotos++
  }
}
ok(rotos === 0, '1200 días en Madrid, Sídney y Reikiavik: siempre 24 horas contiguas y positivas', `${rotos} defectuosos`)

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} PRUEBA(S) FALLIDA(S)`)
process.exit(fallos === 0 ? 0 : 1)
