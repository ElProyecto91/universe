#!/usr/bin/env node
// scripts/carta-natal-prueba.mjs
// ============================================================
// Verifica src/lib/cartaNatalReal.ts:
//   · Contra Swiss Ephemeris: scripts/carta-natal-referencia.json guarda valores calculados con
//     pyswisseph (efemérides Moshier, casas Placidus) para 12 nacimientos de todo el mundo. Esta prueba
//     NO necesita Python: compara el módulo con esos números fijos.
//     (Al generarla se comparó además con 600 cartas aleatorias entre 1930 y 2030 y latitudes de −62° a
//      +66°: cúspides, ascendente y medio cielo dentro de 0,0001°, planetas dentro de 0,005°.)
//   · Lógica propia con casos escritos a mano: asignación de casa en el cierre del círculo, aspectos con
//     orbes, casas de signo completo cerca de los polos, nacimientos sin hora, cambios de hora de verano,
//     nodo lunar medio (valor de Meeus para J2000) y tránsitos.
// Uso: node scripts/carta-natal-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'carta-natal-'))
const salida = path.join(carpeta, 'carta.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/cartaNatalReal.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const C = await import(pathToFileURL(salida).href)

// ═══ 1. Contra Swiss Ephemeris ═══
console.log('\n── Contra Swiss Ephemeris ──')
const ref = JSON.parse(fs.readFileSync(path.join(RAIZ, 'scripts/carta-natal-referencia.json'), 'utf8'))
console.log(`INFO  ${ref.fuente}`)
let peorCasa = 0, peorAngulo = 0, peorPlaneta = 0
for (const r of ref.casos) {
  const carta = C.calcularCarta({ fecha: r.fecha, hora: r.hora, zona: r.zona, latitud: r.latitud, longitud: r.longitud })
  const dCasas = Math.max(...r.casas.map((c, i) => dif(c, carta.casas[i])))
  const dAng = Math.max(dif(r.ascendente, carta.ascendente.longitud), dif(r.medioCielo, carta.medioCielo.longitud))
  const dPla = Math.max(...Object.entries(r.puntos).map(([k, v]) => dif(v, carta.puntos.find(p => p.id === k).longitud)))
  peorCasa = Math.max(peorCasa, dCasas); peorAngulo = Math.max(peorAngulo, dAng); peorPlaneta = Math.max(peorPlaneta, dPla)
  const instanteOk = Math.abs(+carta.instante - Date.parse(r.utc)) < 60_000
  // La casa de cada planeta, con las cúspides de referencia, coincide con la del módulo
  const casaRef = lon => { for (let i = 0; i < 12; i++) { if (((lon - r.casas[i] + 360) % 360) < ((r.casas[(i + 1) % 12] - r.casas[i] + 360) % 360)) return i + 1 } return 12 }
  const casasIguales = carta.puntos.every(p => p.casa === casaRef(r.puntos[p.id]))
  ok(dCasas < 0.01 && dAng < 0.01 && dPla < 0.02 && instanteOk && casasIguales && carta.sistemaCasas === 'Placidus',
    `${r.nombre}: ${r.fecha} ${r.hora} (${r.zona})`,
    `casas ${dCasas.toFixed(4)}°, ASC/MC ${dAng.toFixed(4)}°, planetas ${dPla.toFixed(4)}°, hora UTC ${instanteOk ? 'ok' : 'MAL'}, casa de cada planeta ${casasIguales ? 'ok' : 'MAL'}`)
}
console.log(`INFO  Peor caso: cúspides ${peorCasa.toFixed(4)}°, ASC/MC ${peorAngulo.toFixed(4)}°, planetas y nodo ${peorPlaneta.toFixed(4)}°`)

// ═══ 2. Casas ═══
console.log('\n── Casas ──')
const madrid = ref.casos[0]
const cm = C.calcularCarta({ fecha: madrid.fecha, hora: madrid.hora, zona: madrid.zona, latitud: madrid.latitud, longitud: madrid.longitud })
ok(cm.casas.length === 12 && Math.abs(cm.casas[0] - cm.ascendente.longitud) < 1e-9 && Math.abs(cm.casas[9] - cm.medioCielo.longitud) < 1e-9, 'La casa 1 es el ascendente y la 10 el medio cielo')
ok(cm.casas.every((c, i) => dif(c, cm.casas[(i + 6) % 12]) > 179.999), 'Cada cúspide tiene su opuesta a 180°')
ok(cm.casas.every((c, i) => ((cm.casas[(i + 1) % 12] - c + 360) % 360) > 0 && ((cm.casas[(i + 1) % 12] - c + 360) % 360) < 90), 'Las casas son sectores crecientes (sin saltos ni inversiones)')
// Cierre del círculo: con cúspides en 350°, 20° …
const cus = [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320]
ok(C.casaDe(355, cus) === 1 && C.casaDe(5, cus) === 1 && C.casaDe(19.99, cus) === 1 && C.casaDe(20.01, cus) === 2 && C.casaDe(349.9, cus) === 12 && C.casaDe(350, cus) === 1,
  'casaDe resuelve bien el sector que cruza 0° y los bordes')
const polar = C.calcularCarta({ fecha: '1990-06-21', hora: '10:00', zona: 'Europe/Oslo', latitud: 70.2, longitud: 19.0 })
const antarticaOk = C.calcularCarta({ fecha: '1990-06-21', hora: '10:00', zona: 'UTC', latitud: -78, longitud: 166 })
ok(polar.sistemaCasas === 'Signo completo' && antarticaOk.sistemaCasas === 'Signo completo', 'Por encima de ~66° se usan casas de signo completo (no Placidus)')
ok(polar.casas.every(c => c % 30 === 0) && polar.casas.every((c, i) => Math.abs(((polar.casas[(i + 1) % 12] - c + 360) % 360) - 30) < 1e-9)
  && Math.floor(polar.ascendente.longitud / 30) * 30 === polar.casas[0], 'Signo completo: 12 casas de 30°, la 1 empieza en el 0° del signo del ascendente')
const ecuador = C.calcularCarta({ fecha: '2001-03-20', hora: '06:00', zona: 'UTC', latitud: 0, longitud: 0 })
ok(ecuador.sistemaCasas === 'Placidus' && ecuador.casas.every(Number.isFinite), 'En el ecuador (latitud 0) Placidus se calcula sin errores')
for (const lat of [66.0, -66.0, 45, -45, 10, -10]) {
  const c = C.calcularCarta({ fecha: '2015-09-23', hora: '02:11', zona: 'UTC', latitud: lat, longitud: 12.5 })
  ok(c.casas.every(Number.isFinite) && c.casas.every((x, i) => ((c.casas[(i + 1) % 12] - x + 360) % 360) < 180), `Latitud ${lat}°: 12 cúspides válidas (${c.sistemaCasas})`)
}

// ═══ 3. Aspectos ═══
console.log('\n── Aspectos ──')
const pts = (...a) => a.map(([id, longitud]) => ({ id, longitud }))
const t = (lista, a, b) => C.aspectosEntre(pts(...lista)).find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a))
ok(t([['Sol', 0], ['Luna', 6]], 'Sol', 'Luna')?.tipo === 'conjuncion', 'Sol a 6° de la Luna: conjunción (orbe 8° con luminares)')
ok(t([['Venus', 0], ['Marte', 6.5]], 'Venus', 'Marte') === undefined, 'Venus a 6,5° de Marte: sin conjunción (orbe 6° entre planetas)')
ok(t([['Venus', 359], ['Marte', 2]], 'Venus', 'Marte')?.orbe.toFixed(1) === '3.0', 'Conjunción que cruza 0°: 359° y 2° → orbe 3°')
ok(t([['Sol', 10], ['Saturno', 100]], 'Sol', 'Saturno')?.tipo === 'cuadratura', 'Cuadratura exacta a 90°')
ok(t([['Luna', 10], ['Júpiter', 130]], 'Luna', 'Júpiter')?.tipo === 'trigono', 'Trígono a 120°')
ok(t([['Sol', 0], ['Luna', 183]], 'Sol', 'Luna')?.tipo === 'oposicion', 'Oposición a 183°')
ok(t([['Mercurio', 0], ['Marte', 65]], 'Mercurio', 'Marte') === undefined, 'Sextil a 5° de orbe: fuera (máximo 4°)')
ok(t([['Mercurio', 0], ['Marte', 63]], 'Mercurio', 'Marte')?.tipo === 'sextil', 'Sextil a 3° de orbe: dentro')
ok(t([['Ascendente', 100], ['Marte', 106]], 'Ascendente', 'Marte') === undefined && t([['Ascendente', 100], ['Marte', 104]], 'Ascendente', 'Marte')?.tipo === 'conjuncion', 'Con el ascendente el orbe máximo es 5°')
const asp = C.aspectosEntre(pts(['Sol', 0], ['Luna', 4], ['Venus', 2], ['Marte', 92]))
ok(asp.every((x, i) => i === 0 || asp[i - 1].orbe <= x.orbe), 'Los aspectos salen ordenados del más exacto al menos exacto')

// ═══ 4. Sin hora de nacimiento ═══
console.log('\n── Sin hora de nacimiento ──')
const sinHora = C.calcularCarta({ fecha: '2000-01-06', hora: null, zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
ok(sinHora.horaConocida === false && sinHora.ascendente === null && sinHora.medioCielo === null && sinHora.casas === null && sinHora.sistemaCasas === null, 'Sin hora: ni ascendente, ni medio cielo, ni casas')
ok(sinHora.puntos.every(p => p.casa === null), 'Sin hora ningún planeta tiene casa')
const luna = sinHora.puntos.find(p => p.id === 'Luna')
ok(luna.signo === 'Capricornio' && !sinHora.signosDudosos.some(d => d.id === 'Luna'), 'Luna nueva del 6 ene 2000: Capricornio todo el día, sin dudas', `${luna.signo} ${luna.grados.toFixed(1)}°`)
let diasConDuda = 0
for (let d = 0; d < 30; d++) {
  const f = new Date(Date.UTC(2026, 2, 1 + d)).toISOString().slice(0, 10)
  const c = C.calcularCarta({ fecha: f, hora: null, zona: 'UTC', latitud: 0, longitud: 0 })
  if (c.signosDudosos.some(x => x.id === 'Luna')) diasConDuda++
}
ok(diasConDuda >= 12 && diasConDuda <= 14, 'En 30 días seguidos la Luna cambia de signo 12–14 veces (1 cada ~2,3 días)', `${diasConDuda} días marcados`)
ok(C.calcularCarta({ fecha: '2000-01-06', hora: null, zona: 'UTC', latitud: 0, longitud: 0 }).signosDudosos.every(d => d.signos.length === 2 && d.signos[0] !== d.signos[1]), 'Cada duda lista dos signos distintos')

// ═══ 5. Hora local: verano e invierno ═══
console.log('\n── Hora local ──')
const amb = C.calcularCarta({ fecha: '2024-10-27', hora: '02:30', zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
const inex = C.calcularCarta({ fecha: '2024-03-31', hora: '02:30', zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
const normal = C.calcularCarta({ fecha: '2024-06-15', hora: '14:00', zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
ok(amb.avisoHorario === 'ambigua' && inex.avisoHorario === 'inexistente' && normal.avisoHorario === null, 'Se avisa de la hora repetida (otoño) y de la que no existió (primavera)')
ok(normal.instante.toISOString() === '2024-06-15T12:00:00.000Z', 'Madrid en verano = UTC+2', normal.instante.toISOString())

// ═══ 6. Composición de la carta ═══
console.log('\n── Composición ──')
const suma = o => Object.values(o).reduce((a, b) => a + b, 0)
ok(suma(cm.elementos) === 11 && suma(cm.modalidades) === 11, 'Con hora: 10 planetas + ascendente en los recuentos de elementos y modalidades')
ok(suma(sinHora.elementos) === 10 && suma(sinHora.modalidades) === 10, 'Sin hora: 10 en los recuentos')
ok(C.elementoDe('Aries') === 'Fuego' && C.elementoDe('Tauro') === 'Tierra' && C.elementoDe('Géminis') === 'Aire' && C.elementoDe('Cáncer') === 'Agua' && C.elementoDe('Piscis') === 'Agua', 'Elementos por signo')
ok(C.modalidadDe('Aries') === 'Cardinal' && C.modalidadDe('Tauro') === 'Fija' && C.modalidadDe('Géminis') === 'Mutable' && C.modalidadDe('Capricornio') === 'Cardinal' && C.modalidadDe('Piscis') === 'Mutable', 'Modalidades por signo')
ok(cm.ascendente.signo === 'Escorpio' && cm.regenteAscendente?.id === 'Plutón', 'Madrid 15-8-1991 14:30: ascendente Escorpio, regente Plutón', `${cm.ascendente.signo} · ${cm.regenteAscendente?.id}`)
ok(cm.puntos.find(p => p.id === 'Sol').signo === 'Leo' && cm.puntos.find(p => p.id === 'Sol').casa === 9, 'Sol en Leo en la casa 9: 2,7° antes del medio cielo (culmina hacia las 14:30 de reloj de verano)')

// ═══ 7. Nodo lunar medio ═══
console.log('\n── Nodo lunar ──')
const j2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0))
ok(dif(C.nodoNorteMedio(j2000), 125.0446) < 0.01, 'Nodo medio en J2000 = 125,04° (Meeus)', C.nodoNorteMedio(j2000).toFixed(4))
const dN = ((C.nodoNorteMedio(new Date(+j2000 + 86_400_000)) - C.nodoNorteMedio(j2000) + 540) % 360) - 180
ok(Math.abs(dN + 0.0529) < 0.001, 'El nodo medio retrocede 0,053° al día', dN.toFixed(4))
ok(cm.puntos.find(p => p.id === 'Nodo Norte').retrogrado === true, 'El nodo norte medio se marca retrógrado')

// ═══ 8. Tránsitos ═══
console.log('\n── Tránsitos ──')
const tr = C.transitosSobre(cm, cm.instante)
const solSol = tr.find(x => x.transito === 'Sol' && x.natal === 'Sol')
ok(solSol && solSol.tipo === 'conjuncion' && solSol.orbe < 0.01, 'El día del nacimiento el Sol de tránsito está en conjunción con el Sol natal')
ok(!tr.some(x => x.transito === 'Luna'), 'La Luna de tránsito no se lista (cambia de aspecto cada pocas horas)')
const orden = ['Plutón', 'Neptuno', 'Urano', 'Saturno', 'Júpiter', 'Marte', 'Venus', 'Mercurio', 'Sol']
ok(tr.every((x, i) => i === 0 || orden.indexOf(tr[i - 1].transito) <= orden.indexOf(x.transito)), 'Los tránsitos salen de los planetas lentos a los rápidos')
const otro = C.transitosSobre(cm, new Date(Date.UTC(2026, 11, 14, 12)))
ok(otro.every(x => x.orbe <= 3), 'Orbe de tránsito ≤ 3° (2° en sextiles)', `${otro.length} aspectos hoy`)

// ═══ 9. Lilith, Parte de la Fortuna, polaridad y cuadrantes ═══
console.log('\n── Lilith, Fortuna, polaridad y cuadrantes ──')
ok(dif(C.lilithMedia(j2000), 263.3532) < 0.001, 'Lilith media en J2000 = perigeo medio de Meeus (83,3532°) + 180°', C.lilithMedia(j2000).toFixed(4))
const dL = ((C.lilithMedia(new Date(+j2000 + 86_400_000)) - C.lilithMedia(j2000) + 540) % 360) - 180
ok(Math.abs(dL - 0.1114) < 0.001, 'La Lilith media avanza 0,111° al día (una vuelta cada 8,85 años)', dL.toFixed(4))
// 28-7-1991 a las 11:00 UT; el valor de referencia (Capricornio 10°22′) sale de un programa astrológico público
ok(dif(C.lilithMedia(new Date(Date.UTC(1991, 6, 28, 11, 0))), 280.37) < 0.1, 'Lilith media el 28-7-1991 11:00 UT ≈ Capricornio 10°22′ (a menos de 0,1° de un programa público)', C.lilithMedia(new Date(Date.UTC(1991, 6, 28, 11, 0))).toFixed(3))
// Fortuna a mano: de día Asc + Luna − Sol, de noche Asc + Sol − Luna
ok(dif(C.parteDeLaFortuna(182.483, 124.883, 323.6), 21.2) < 0.01, 'Parte de la Fortuna de día: Asc 182,483° + Luna 323,6° − Sol 124,883° = Aries 21,2°', C.parteDeLaFortuna(182.483, 124.883, 323.6).toFixed(3))
ok(dif(C.parteDeLaFortuna(100, 20, 50), 130) < 1e-9, 'Parte de la Fortuna de noche (Sol bajo el horizonte): Asc + Sol − Luna', C.parteDeLaFortuna(100, 20, 50).toFixed(3))
ok(dif(C.parteDeLaFortuna(100, 300, 50), 210) < 1e-9, 'Parte de la Fortuna de día (Sol sobre el horizonte): Asc + Luna − Sol')
{
  let mal = 0
  let seed = 12345
  const azar = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296) * 360
  for (let i = 0; i < 400; i++) {
    const asc = azar(), sol = azar(), luna = azar()
    const f = C.parteDeLaFortuna(asc, sol, luna)
    const diurna = ((sol - asc + 720) % 360) >= 180
    // La Fortuna dista del ascendente lo que la Luna del Sol (de día) o el Sol de la Luna (de noche)
    const esperado = diurna ? (luna - sol) : (sol - luna)
    if (dif((f - asc + 720) % 360, (esperado + 720) % 360) > 1e-6 || f < 0 || f >= 360) mal++
  }
  ok(mal === 0, '400 casos al azar: la Fortuna dista del ascendente lo que la Luna del Sol (de día) o el Sol de la Luna (de noche)', `${mal} fallos`)
}
ok(cm.fortuna && cm.fortuna.id === 'Parte de la Fortuna' && cm.fortuna.casa >= 1 && cm.fortuna.casa <= 12, 'Con hora hay Parte de la Fortuna y cae en una casa', cm.fortuna && `${cm.fortuna.signo} ${cm.fortuna.grados.toFixed(1)}° casa ${cm.fortuna.casa}`)
ok(sinHora.fortuna === null, 'Sin hora no hay Parte de la Fortuna (necesita el ascendente)')
ok(sinHora.lilith && sinHora.lilith.id === 'Lilith' && sinHora.lilith.casa === null && cm.lilith.casa >= 1, 'Lilith se calcula siempre; la casa solo con hora')
ok(!cm.puntos.some(p => p.id === 'Lilith' || p.id === 'Parte de la Fortuna') && !cm.aspectos.some(a => a.a === 'Lilith' || a.b === 'Lilith'), 'Lilith y la Fortuna no entran en la rueda ni en los aspectos: no cambian lo ya calculado')
ok(C.polaridadDe('Aries') === 'Masculina' && C.polaridadDe('Tauro') === 'Femenina' && C.polaridadDe('Géminis') === 'Masculina' && C.polaridadDe('Piscis') === 'Femenina' && C.polaridadDe('Acuario') === 'Masculina', 'Polaridad: fuego y aire masculinos, tierra y agua femeninos')
ok(suma(cm.polaridades) === 11 && suma(sinHora.polaridades) === 10, 'Polaridad: 11 con hora, 10 sin hora')
ok(cm.polaridades.Masculina === cm.elementos.Fuego + cm.elementos.Aire && cm.polaridades.Femenina === cm.elementos.Tierra + cm.elementos.Agua, 'La polaridad cuadra con los elementos (Fuego + Aire, Tierra + Agua)')
ok(sinHora.cuadrantes === null && cm.cuadrantes && suma(cm.cuadrantes) === 10, 'Cuadrantes: sin hora no hay; con hora suman los 10 planetas')
{
  const manual = [0, 0, 0, 0]
  for (const p of cm.puntos) if (p.id !== 'Nodo Norte') manual[Math.floor((p.casa - 1) / 3)]++
  ok(cm.cuadrantes.every((n, i) => n === manual[i]), 'Cuadrantes: casas 1–3, 4–6, 7–9 y 10–12 recontadas a mano', cm.cuadrantes.join('-'))
}

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
