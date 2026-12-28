#!/usr/bin/env node
// scripts/lilith-prueba.mjs
// ============================================================
// Verifica «Lilith» (/lilith, src/lib/lilith.ts y src/pages/Lilith.tsx) sin navegador:
//   · Lilith MEDIA: valor de Meeus para J2000 y su velocidad.
//   · Lilith VERDADERA (apogeo osculante de la Luna):
//       - Comprobación geométrica independiente: en el instante en que la Luna está MÁS LEJOS de la Tierra (dr/dt = 0, r > a) el
//         apogeo osculante apunta a donde está la Luna, así que la longitud de la Lilith verdadera debe coincidir con la de la Luna.
//       - Ejemplo publicado (8-abr-2024 12:00 UT, 2,7° de Libra) y rango de excentricidad (0,027–0,077) y de separación con la media (≤ 30°).
//       - Sin deriva: la verdadera oscila alrededor de la media (promedio de la diferencia cercano a 0).
//   · Próximo cambio de signo de la media, signos dudosos sin hora.
//   · Textos: reflexión («Puede invitarte a…»), sin lenguaje de predicción; la historia separa lo antiguo de lo moderno y cita fuente.
//   · Aspectos de Lilith (orbes propios, aplicante/separante), velocidad, longitud en grados-minutos-segundos y próximos contactos de la media.
//   · Calendario: ingresos y estaciones de Lilith de un año, verificados contra el cálculo directo.
//   · Contenido ampliado: 12 casas, certeza por hito, glosario, errores frecuentes, lectura de aspectos; sin lenguaje de predicción.
//   · Cableado: ruta perezosa, SEO, sitemap, tarjeta en Tradiciones con foto, emblema, sin IA ni red; traducciones a los cinco idiomas.
// Uso: node scripts/lilith-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GeoMoon } from 'astronomy-engine'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
const leer = (r) => fs.readFileSync(path.join(RAIZ, r), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'lilith-'))
const salida = path.join(carpeta, 'lilith.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/lilith.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const L = await import(pathToFileURL(salida).href)
const salidaEf = path.join(carpeta, 'ef.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/efemerides.ts')], outfile: salidaEf, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const E = await import(pathToFileURL(salidaEf).href)

const salidaCal = path.join(carpeta, 'cal.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/lilithCalendario.ts')], outfile: salidaCal, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const CAL = await import(pathToFileURL(salidaCal).href)
const salidaCon = path.join(carpeta, 'con.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/lilithContenido.ts')], outfile: salidaCon, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const CON = await import(pathToFileURL(salidaCon).href)

// ═══ 1. Lilith media ═══
console.log('\n── Lilith media ──')
const J2000 = new Date(Date.UTC(2000, 0, 1, 12))
ok(dif(L.lilithMedia(J2000), 263.3532) < 0.001, 'J2000: 263,3532° (perigeo medio de Meeus 83,3532° + 180°)', L.lilithMedia(J2000).toFixed(4))
const v = dif(L.lilithMedia(new Date(J2000.getTime() + 86_400_000)), L.lilithMedia(J2000))
ok(Math.abs(v - L.VELOCIDAD_MEDIA) < 0.0005 && Math.abs(L.VELOCIDAD_MEDIA - 0.1114) < 0.0005, 'Avanza 0,1114° por día', v.toFixed(5))
ok(L.DIAS_POR_VUELTA > 3225 && L.DIAS_POR_VUELTA < 3240 && Math.abs(L.DIAS_POR_VUELTA / 365.25 - 8.85) < 0.02, 'Una vuelta al zodiaco: ≈ 3 231 días, 8,85 años', `${L.DIAS_POR_VUELTA.toFixed(1)} d`)
ok(Math.abs(L.DIAS_POR_SIGNO - 269) < 1, 'Casi nueve meses en cada signo (≈ 269 días)', `${L.DIAS_POR_SIGNO.toFixed(1)} d`)

// ═══ 2. Lilith verdadera ═══
console.log('\n── Lilith verdadera (apogeo osculante) ──')
// 2a. Comprobación geométrica: en el máximo de distancia de la Luna, el apogeo osculante apunta a la Luna.
const dist = (ms) => GeoMoon(new Date(ms)).Length()
let maximos = 0, peor = 0
const inicio = Date.UTC(2023, 0, 1)
for (let h = 1; h < 24 * 400; h++) {
  const t = inicio + h * 3_600_000
  if (dist(t) > dist(t - 3_600_000) && dist(t) > dist(t + 3_600_000)) {
    let a = t - 3_600_000, b = t + 3_600_000 // búsqueda ternaria del máximo de distancia
    for (let i = 0; i < 60; i++) {
      const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3
      if (dist(m1) < dist(m2)) a = m1; else b = m2
    }
    const tm = new Date((a + b) / 2)
    const d = dif(L.lilithVerdadera(tm).longitud, E.longitud('Luna', tm))
    peor = Math.max(peor, d)
    maximos++
  }
}
ok(maximos >= 12 && maximos <= 16, `Hay un apogeo de la Luna cada mes (${maximos} en 400 días)`)
ok(peor < 0.2, 'En cada apogeo real de la Luna, la Lilith verdadera coincide con la longitud de la Luna', `peor diferencia ${peor.toFixed(3)}°`)

// 2b. Ejemplo publicado y rangos
const ej = L.lilithVerdadera(new Date(Date.UTC(2024, 3, 8, 12)))
ok(dif(ej.longitud, 182.7) < 0.5, '8-abr-2024 12:00 UT: 2,7° de Libra (ejemplo publicado)', `${(ej.longitud - 180).toFixed(2)}° de Libra`)
ok(dif(L.lilithMedia(new Date(Date.UTC(2024, 3, 8, 12))), 170.9) < 0.3, 'Misma fecha, media: 20,9° de Virgo (ejemplo publicado)')
let emin = 9, emax = 0, maxDif = 0, suma = 0, n = 0, retro = 0, prev = null, no360 = 0
for (let k = 0; k < 9 * 365; k++) {
  for (const hh of [0, 6, 12, 18]) {
    const d = new Date(Date.UTC(2015, 0, 1) + k * 86_400_000 + hh * 3_600_000)
    const x = L.lilithVerdadera(d)
    if (!(x.longitud >= 0 && x.longitud < 360)) no360++
    emin = Math.min(emin, x.excentricidad); emax = Math.max(emax, x.excentricidad)
    const df = ((x.longitud - L.lilithMedia(d) + 540) % 360) - 180
    maxDif = Math.max(maxDif, Math.abs(df)); suma += df; n++
    if (prev !== null && ((x.longitud - prev + 540) % 360) - 180 < 0) retro++
    prev = x.longitud
  }
}
ok(no360 === 0, 'La longitud siempre está en [0, 360)')
ok(emin > 0.024 && emax < 0.08, 'Excentricidad osculante entre 0,027 y 0,077', `${emin.toFixed(3)}–${emax.toFixed(3)}`)
ok(maxDif > 20 && maxDif <= 31, 'La verdadera se separa de la media hasta ≈ 30°', `${maxDif.toFixed(1)}°`)
ok(Math.abs(suma / n) < 2, 'Sin deriva: la diferencia media en 9 años es casi cero', `${(suma / n).toFixed(2)}°`)
ok(retro / n > 0.3 && retro / n < 0.7, 'La verdadera retrocede una parte importante del tiempo', `${(retro / n * 100).toFixed(0)} %`)

const pos = L.posicionLilith(new Date(Date.UTC(2024, 3, 8, 12)))
ok(pos.media.signo === 'Virgo' && pos.verdadera.signo === 'Libra' && !pos.mismoSigno, 'posicionLilith: media en Virgo y verdadera en Libra (signos distintos)')
ok(Math.abs(pos.diferencia - 11.9) < 0.5, 'posicionLilith: la verdadera va ≈ 11,9° por delante de la media', pos.diferencia.toFixed(2))
ok(pos.media.grados >= 0 && pos.media.grados < 30 && pos.verdadera.grados >= 0 && pos.verdadera.grados < 30, 'Los grados caen dentro del signo')
ok(typeof pos.verdaderaRetrograda === 'boolean', 'Indica si la verdadera es retrógrada')

// ═══ 3. Cambio de signo y signos dudosos ═══
console.log('\n── Cambio de signo y signos dudosos ──')
let malCambio = 0
for (let k = 0; k < 40; k++) {
  const d = new Date(Date.UTC(1990, 0, 1) + k * 700 * 86_400_000)
  const c = L.proximoCambioMedia(d)
  const lon = L.lilithMedia(c.fecha)
  const enFrontera = dif(lon % 30, 0) < 0.01 || dif(lon % 30, 30) < 0.01
  const despues = E.signoDe(L.lilithMedia(new Date(c.fecha.getTime() + 3_600_000))).signo
  if (!(c.fecha > d && enFrontera && despues === c.signo && c.fecha - d <= 275 * 86_400_000)) malCambio++
}
ok(malCambio === 0, 'proximoCambioMedia: 40 casos en la frontera exacta, en el futuro y con el signo siguiente', `${malCambio} fallos`)
const cambio = L.proximoCambioMedia(new Date(Date.UTC(2024, 3, 8, 12)))
const dud = L.signosDudosos(cambio.fecha)
ok(dud.media !== null && dud.media[1] === cambio.signo, 'El día en que la media cambia de signo, sin hora, el signo es dudoso')
const tranquilo = L.signosDudosos(new Date(cambio.fecha.getTime() + 100 * 86_400_000))
ok(tranquilo.media === null, 'Un día cualquiera la media no es dudosa')
let diasDudososV = 0
for (let k = 0; k < 365; k++) if (L.signosDudosos(new Date(Date.UTC(2024, 0, 1, 12) + k * 86_400_000)).verdadera) diasDudososV++
ok(diasDudososV > 5 && diasDudososV < 200, 'La verdadera cambia de signo a menudo: hay días dudosos en un año', `${diasDudososV} de 365`)


// ═══ 3b. Núcleo ampliado ═══
console.log('\n── Detalle numérico, velocidad y aspectos ──')
const versionInstalada = JSON.parse(fs.readFileSync(path.join(RAIZ, 'node_modules/astronomy-engine/package.json'), 'utf8')).version
ok(L.VERSION_EFEMERIDES === `astronomy-engine ${versionInstalada}`, 'La versión de efemérides que se muestra es la instalada', `${L.VERSION_EFEMERIDES} / ${versionInstalada}`)
const gms = L.aGms(263.3532465)
ok(gms.g === 263 && gms.m === 21 && gms.s === 12, 'Longitud en grados, minutos y segundos (263,3532° = 263°21′12″)', JSON.stringify(gms))
const casiVuelta = L.aGms(359.99999)
ok(casiVuelta.g === 0 && casiVuelta.m === 0 && casiVuelta.s === 0, 'Redondeo en el límite: 359,99999° vuelve a 0°00′00″', JSON.stringify(casiVuelta))
ok(Math.abs(L.velocidadLilith('media', J2000) - 0.1114) < 0.0005, 'Velocidad de la media: 0,1114° por día')
let vMin = 99, vMax = -99, vAtras = 0
for (let k = 0; k < 365; k++) {
  const vv = L.velocidadLilith('verdadera', new Date(Date.UTC(2024, 0, 1) + k * 86_400_000))
  vMin = Math.min(vMin, vv); vMax = Math.max(vMax, vv); if (vv < 0) vAtras++
}
ok(vMin < 0 && vMax > 0.3 && vMax < 40 && vMin > -40, 'La velocidad de la verdadera oscila y a veces es negativa', `de ${vMin.toFixed(2)} a ${vMax.toFixed(2)} °/día; ${vAtras} días hacia atrás`)
ok(vAtras > 40 && vAtras < 250, 'La verdadera pasa buena parte del año retrocediendo', `${vAtras} de 365 días`)
const t0 = new Date(Date.UTC(2024, 5, 15, 12))
ok(L.longitudDe('media', t0) === L.lilithMedia(t0) && L.longitudDe('verdadera', t0) === L.lilithVerdadera(t0).longitud, 'longitudDe devuelve el valor de cada método')

// Aspectos con puntos sintéticos
const lm = L.lilithMedia(t0)
const asp = (id, rel) => ({ id, longitud: (lm + rel + 720) % 360 })
const conUno = (id, rel, avanzado = false) => L.aspectosDeLilith('media', t0, [asp(id, rel)], avanzado)
ok(conUno('Saturno', 120)[0]?.tipo === 'trigono' && conUno('Saturno', 120)[0].orbe < 1e-9, 'Un trígono exacto sale con orbe 0')
ok(conUno('Saturno', 122.9).length === 1 && conUno('Saturno', 123.1).length === 0, 'Orbe de 3° en el trígono: 2,9° sí, 3,1° no')
ok(conUno('Saturno', 61.9).length === 1 && conUno('Saturno', 62.1).length === 0, 'Orbe de 2° en el sextil')
ok(conUno('Sol', 93.9).length === 1 && conUno('Saturno', 93.9).length === 0, 'Con el Sol y la Luna el orbe es un grado más (4°)')
ok(conUno('Luna', 183.9).length === 1 && conUno('Luna', 184.1).length === 0, 'Con la Luna: oposición hasta 4°')
ok(conUno('Venus', 150).length === 0 && conUno('Venus', 150, true)[0]?.tipo === 'quincuncio', 'Los aspectos menores solo salen con «avanzado»')
ok(conUno('Venus', 45, true)[0]?.tipo === 'semicuadratura' && conUno('Venus', 30, true)[0]?.tipo === 'semisextil' && conUno('Venus', 135, true)[0]?.tipo === 'sesquicuadratura', 'Semisextil, semicuadratura y sesquicuadratura')
ok(conUno('Venus', 152.1, true).length === 0 && conUno('Venus', 151.9, true).length === 1 && conUno('Venus', 46.6, true).length === 0 && conUno('Venus', 46.4, true).length === 1, 'Orbe de 2° en el quincuncio, 1,5° en los demás menores')
ok(conUno('Venus', 240).length === 1 && conUno('Venus', 240)[0].tipo === 'trigono', 'El ángulo se mide por el lado corto (240° = trígono)')
const ordenados = L.aspectosDeLilith('media', t0, [asp('Marte', 121), asp('Venus', 119.5), asp('Saturno', 90.2)])
ok(ordenados.map(a => a.objetivo).join() === 'Saturno,Venus,Marte', 'Salen ordenados del más al menos exacto')
ok(conUno('Ascendente', 120)[0].aplicante === null && conUno('Nodo Norte', 120)[0].aplicante === null, 'Sin aplicante/separante en los ángulos ni en el nodo (no se mueven como los astros)')
// Aplicante frente a separante: la media avanza, así que un cuerpo quieto a lm+118° se va acercando al trígono
const fijoApl = L.aspectosDeLilith('media', t0, [{ id: 'Plutón', longitud: (lm + 119 + 360) % 360 }])
ok(fijoApl[0]?.aplicante === true || fijoApl[0]?.aplicante === false, 'Los diez astros dicen si el aspecto se acerca o se aleja')
let incoherentes = 0
for (let k = 0; k < 60; k++) {
  const d = new Date(Date.UTC(2010, 0, 1) + k * 61 * 86_400_000)
  const sol = E.longitud('Sol', d)
  for (const m of ['media', 'verdadera']) {
    const r = L.aspectosDeLilith(m, d, [{ id: 'Sol', longitud: sol }], true)[0]
    if (!r) continue
    const manana = new Date(d.getTime() + 86_400_000)
    const lilM = L.longitudDe(m, manana)
    const solM = E.longitud('Sol', manana)
    const tipo = L.TIPOS_ASPECTO_LILITH.find(a => a.id === r.tipo)
    const orbeManana = Math.abs(Math.abs(((lilM - solM + 540) % 360) - 180) - tipo.angulo)
    if ((orbeManana < r.orbe) !== r.aplicante) incoherentes++
  }
}
ok(incoherentes === 0, 'Aplicante/separante coincide con el orbe de un día después (120 casos con el Sol)', `${incoherentes} fallos`)

console.log('\n── Próximos contactos de la media ──')
const natalPrueba = [{ id: 'Sol', longitud: 40 }, { id: 'Luna', longitud: 200 }, { id: 'Saturno', longitud: 312 }, { id: 'Ascendente', longitud: 95 }]
const hoyRef = new Date(Date.UTC(2026, 11, 21, 12))
const cont = L.proximosContactosMedia(hoyRef, natalPrueba, 12)
ok(cont.length > 0 && cont.every((c, i) => i === 0 || c.fecha >= cont[i - 1].fecha), 'Hay contactos y salen en orden cronológico', `${cont.length} en 12 meses`)
ok(cont.every(c => c.fecha > hoyRef && c.fecha - hoyRef <= 12 * 30.4375 * 86_400_000 + 1000), 'Todos caen dentro de los próximos 12 meses')
let malContacto = 0
for (const c of cont) {
  const obj = natalPrueba.find(o => o.id === c.objetivo)
  const tipo = L.TIPOS_ASPECTO_LILITH.find(a => a.id === c.tipo)
  const d = Math.abs(((L.lilithMedia(c.fecha) - obj.longitud + 540) % 360) - 180)
  if (!tipo?.mayor || Math.abs(d - tipo.angulo) > 0.01) malContacto++
}
ok(malContacto === 0, 'En cada contacto, la media forma el aspecto exacto con el punto natal (±0,01°)', `${malContacto} fallos`)
// La media recorre ~40,7° al año: de 8 ángulos por punto, ~1 de cada 9 cae en el año
ok(cont.length >= 2 && cont.length <= 12, 'El número de contactos en un año es coherente con 40,7° de avance', `${cont.length}`)
ok(L.proximosContactosMedia(hoyRef, natalPrueba, 1).length <= cont.length, 'Con menos meses, no más contactos')

// ═══ 3c. Calendario ═══
console.log('\n── Ingresos y estaciones de Lilith en el calendario ──')
const ev = CAL.eventosLilith(2027)
ok(ev.length > 20 && ev.length < 90, 'Un año trae unas decenas de eventos de Lilith', `${ev.length}`)
ok(ev.every((e, i) => i === 0 || e.fecha >= ev[i - 1].fecha), 'Orden cronológico')
ok(ev.every(e => e.tipo === 'lilith' && e.fecha.getFullYear() === 2027 && ['media', 'verdadera'].includes(e.metodo)), 'Todos son de 2027 y llevan su método')
const media27 = ev.filter(e => e.metodo === 'media')
ok(media27.length >= 1 && media27.length <= 2 && media27.every(e => e.clase === 'ingreso'), 'La media entra en un signo 1 o 2 veces al año (≈ 269 días por signo)', `${media27.length}`)
let malIngresoM = 0
for (const e of media27) {
  const antes = E.signoDe(L.lilithMedia(new Date(e.fecha.getTime() - 120_000))).signo
  const despues = E.signoDe(L.lilithMedia(new Date(e.fecha.getTime() + 120_000))).signo
  if (antes === despues || despues !== e.signo) malIngresoM++
}
ok(malIngresoM === 0, 'En cada ingreso de la media el signo cambia justo ahí (±2 min) y es el que se muestra', `${malIngresoM} fallos`)
const iV = ev.filter(e => e.metodo === 'verdadera' && e.clase === 'ingreso')
let malIngresoV = 0
for (const e of iV) {
  const antes = E.signoDe(L.lilithVerdadera(new Date(e.fecha.getTime() - 120_000)).longitud).signo
  const despues = E.signoDe(L.lilithVerdadera(new Date(e.fecha.getTime() + 120_000)).longitud).signo
  if (antes === despues || despues !== e.signo) malIngresoV++
}
ok(iV.length >= 5 && malIngresoV === 0, 'En cada ingreso de la verdadera el signo cambia justo ahí', `${iV.length} ingresos, ${malIngresoV} fallos`)
const est = ev.filter(e => e.clase !== 'ingreso')
let malEst = 0
for (const e of est) {
  const v = (ms) => ((L.lilithVerdadera(new Date(ms + 1_800_000)).longitud - L.lilithVerdadera(new Date(ms - 1_800_000)).longitud + 540) % 360) - 180
  const antes = v(e.fecha.getTime() - 6 * 3_600_000), despues = v(e.fecha.getTime() + 6 * 3_600_000)
  const retro = e.clase === 'estacion-retrograda'
  if (!(retro ? antes > 0 && despues < 0 : antes < 0 && despues > 0)) malEst++
}
ok(est.length >= 10 && malEst === 0, 'En cada estación la velocidad cambia de signo (directa→retrógrada o al revés)', `${est.length} estaciones, ${malEst} fallos`)
const secuencia = est.map(e => e.clase)
ok(secuencia.every((c, i) => i === 0 || c !== secuencia[i - 1]), 'Las estaciones alternan: tras una retrógrada, una directa')
ok(ev.every(e => e.titulo && e.signo && L.SIGNOS.includes(e.signo)), 'Cada evento tiene título y signo')
const calApp = leer('src/pages/CalendarioAstral.tsx')
ok(calApp.includes("id: 'lilith'") && calApp.includes('eventosLilith'), 'El calendario astral tiene el filtro «Lilith»')
ok(!leer('src/lib/calendarioAstral.ts').includes('lilithCalendario'), 'eventosDelAnio no se toca: los eventos de Lilith solo salen con su filtro')

// ═══ 3d. Contenido ampliado ═══
console.log('\n── Contenido ampliado ──')
ok(CON.REFLEXION_CASAS.length === 12 && CON.REFLEXION_CASAS.every((x, i) => x.includes(`casa ${i + 1} `) && x.includes('puede invitarte a')), 'Doce casas, cada una con su número y una invitación')
ok(new Set(CON.REFLEXION_CASAS).size === 12, 'Las 12 lecturas de casa son distintas')
ok(L.HITOS.every(h => CON.CERTEZA_HITO[h.id] && CON.ETIQUETA_CERTEZA[CON.CERTEZA_HITO[h.id]] && CON.EXPLICA_CERTEZA[CON.CERTEZA_HITO[h.id]]), 'Cada hito histórico lleva su grado de certeza')
ok(CON.CERTEZA_HITO['ben-sira'] === 'documentado' && CON.CERTEZA_HITO.mesopotamia === 'debatido' && CON.CERTEZA_HITO.feminismo === 'moderna', 'Certezas: Ben Sira documentado, Mesopotamia debatida, lectura feminista moderna')
ok(/^\d{4}-\d{2}-\d{2}$/.test(CON.FECHA_REVISION) && CON.NOTA_REVISION.includes('{0}'), 'Hay fecha de revisión del contenido histórico')
ok(['Apogeo', 'Perigeo', 'Ápsides', 'Osculante', 'Interpolación', 'Longitud eclíptica', 'Orbe'].every(t => CON.GLOSARIO.some(g => g.termino === t && g.definicion.length > 40)), 'El glosario define apogeo, perigeo, ápsides, osculante, interpolación, longitud eclíptica y orbe')
ok(CON.ERRORES_FRECUENTES.length === 5 && CON.ERRORES_FRECUENTES.every(e => e.creencia.length > 20 && e.realidad.length > 40), 'Cinco mitos y errores frecuentes, cada uno con su aclaración')
ok(CON.ERRORES_FRECUENTES.some(e => /Ben Sira/.test(e.realidad)) && CON.ERRORES_FRECUENTES.some(e => /asteroide/i.test(e.realidad)), 'Aclaran el origen medieval de la «primera esposa» y el asteroide 1181')
ok(L.TIPOS_ASPECTO_LILITH.every(a => CON.LECTURA_ASPECTO[a.id]?.includes('puede invitarte a')), 'Cada tipo de aspecto tiene su lectura con invitación')
ok(['Sol', 'Luna', 'Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón', 'Nodo Norte', 'Ascendente', 'Medio Cielo'].every(o => CON.TEMA_OBJETIVO[o]), 'Cada punto con el que Lilith hace aspecto tiene su tema')
ok(L.TIPOS_ASPECTO_LILITH.filter(a => a.mayor).length === 5 && L.TIPOS_ASPECTO_LILITH.every(a => a.simbolo && a.nombre && a.orbe > 0), 'Cinco aspectos mayores y cuatro menores, con símbolo y orbe')
ok(!leer('src/lib/cartaNatalReal.ts').includes('aspectosDeLilith'), 'Los aspectos de Lilith no tocan los aspectos de la carta natal')

// ═══ 4. Textos ═══
console.log('\n── Textos ──')
const PREDICCION = /\b(vas a |va a ocurrir|te pasar[áa]|suceder[áa]|ocurrir[áa]|tendr[áa]s|ser[áa]s |sufrir[áa]s|tu destino|est[áa] escrito|fatal|maldici[óo]n)\b/i
ok(L.SIGNOS.every(s => L.REFLEXION_SIGNO[s]?.startsWith(`Lilith en ${s}:`)), 'Hay una reflexión por cada uno de los 12 signos, con su nombre')
ok(L.SIGNOS.every(s => L.REFLEXION_SIGNO[s].includes('Puede invitarte a')), 'Cada reflexión termina en una invitación («Puede invitarte a…»)')
ok(new Set(L.SIGNOS.map(s => L.REFLEXION_SIGNO[s])).size === 12, 'Las 12 reflexiones son distintas')
const todos = [
  L.NOTA_LILITH_ES_UN_PUNTO, L.TEXTO_MEDIA, L.TEXTO_VERDADERA, L.TEXTO_CUAL_USAR, L.NOTA_CALCULO, L.NOTA_FUENTES, L.INTRO_REFLEXION, L.NOTA_REFLEXION, ...CON.REFLEXION_CASAS, CON.TEXTO_PESOS,
  ...CON.GLOSARIO.flatMap(g => [g.termino, g.definicion]), ...CON.ERRORES_FRECUENTES.flatMap(e => [e.creencia, e.realidad]), ...Object.values(CON.LECTURA_ASPECTO), ...Object.values(CON.TEMA_OBJETIVO),
  ...L.OTROS_PUNTOS.flatMap(o => [o.nombre, o.texto]), ...L.HITOS.flatMap(h => [h.titulo, h.texto]), ...L.SIGNOS.map(s => L.REFLEXION_SIGNO[s]),
]
const malos = todos.filter(t => PREDICCION.test(t))
ok(malos.length === 0, 'Ningún texto usa lenguaje de predicción', malos.map(t => t.slice(0, 50)).join(' | '))
ok(L.HITOS.length === 6 && new Set(L.HITOS.map(h => h.id)).size === 6, 'Seis hitos históricos con identificador único')
ok(L.HITOS.every(h => ['Antigua', 'Medieval', 'Moderna'].includes(h.epoca) && h.fuente.length > 8 && h.texto.length > 120), 'Cada hito tiene época, fuente y un texto real')
const hito = (id) => L.HITOS.find(h => h.id === id)
ok(hito('ben-sira').epoca === 'Medieval' && /no es un mito antiguo/.test(hito('ben-sira').texto), 'La «primera esposa de Adán» se presenta como texto medieval, no antiguo')
ok(hito('mesopotamia').texto.includes('se discute') && hito('isaias').texto.includes('una única vez'), 'Lo discutido se dice discutido (relieve Burney, Isaías 34:14)')
ok(hito('feminismo').epoca === 'Moderna' && /reciente/.test(hito('feminismo').texto), 'La lectura feminista se marca como moderna')
ok(hito('astrologia').epoca === 'Moderna' && /comparte nombre con el mito, pero no su origen/.test(hito('astrologia').texto), 'La Luna Negra se separa del mito')
ok(L.OTROS_PUNTOS.map(o => o.nombre).join('|') === 'Asteroide Lilith (1181)|Luna oscura de Waldemath|Priapus', 'Se distinguen asteroide, luna oscura y Priapus')
ok(/hipot[ée]tico/.test(L.OTROS_PUNTOS[1].texto) && /1927/.test(L.OTROS_PUNTOS[0].texto), 'La luna oscura se presenta como hipotética y el asteroide con su año')

// ═══ 5. Cableado ═══
console.log('\n── Cableado ──')
const app = leer('src/App.tsx')
ok(app.includes("import('./pages/Lilith')") && app.includes('path="/lilith"'), 'App.tsx la carga de forma perezosa')
const seo = leer('src/lib/seoPaginas.ts')
ok(/'\/lilith': \{ titulo: '[^']{20,}', descripcion: '[^']{80,}' \}/.test(seo), 'Tiene título y descripción de SEO')
const trad = leer('src/pages/Tradiciones.tsx')
const tarjeta = trad.split('\n').find(l => l.includes("ruta: '/lilith'")) ?? ''
ok(tarjeta.includes("foto: '/fotos/lilith.webp'") && tarjeta.includes("etiqueta: 'GRATIS'"), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
ok(fs.existsSync(path.join(RAIZ, 'public/fotos/lilith.webp')) && fs.statSync(path.join(RAIZ, 'public/fotos/lilith.webp')).size < 60000, 'La foto existe en public/ y pesa menos de 60 KB')
ok(leer('public/sitemap.xml').includes('<loc>https://semitua.com/lilith</loc>'), 'public/sitemap.xml la incluye')
ok(leer('src/components/Emblema.tsx').includes("'lunanegra'"), 'El emblema «lunanegra» existe')
const pag = leer('src/pages/Lilith.tsx')
const extras = leer('src/components/LilithExtras.tsx')
ok(!/llamarGemini|fetch\(|XMLHttpRequest|lib\/gemini/.test(pag) && !/llamarGemini|fetch\(|XMLHttpRequest/.test(leer('src/lib/lilith.ts') + leer('src/lib/lilithContenido.ts') + leer('src/lib/lilithCalendario.ts')), 'El cálculo y las páginas no llaman a la IA ni a la red: solo el botón opcional de LilithExtras')
ok((extras.match(/llamarGemini\(/g) ?? []).length === 1 && /usarLite: true/.test(extras) && !/usarLite: false|cacheable/.test(extras.replace(/no usa caché|no se repite|caché compartida|«cacheable»/g, '')), 'La lectura opcional usa Lite, una sola llamada y sin caché')
ok(/maxTokens: 900/.test(extras) && /herramienta: 'lilith'/.test(extras), 'La lectura opcional pide como mucho 900 tokens y se mide como «lilith»')
const prompt = extras.slice(extras.indexOf('const prompt = ['), extras.indexOf("].join('\\n')", extras.indexOf('const prompt = [')))
ok(prompt.includes("'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.'") && !/fecha|nacimiento\}|ciudad|nombre\}|\$\{carta\.datos/.test(prompt.replace(/lugar de nacimiento|la hora de nacimiento|hora de nacimiento/g, '')), 'El prompt solo lleva posiciones ya calculadas: ni fecha, ni lugar, ni nombre')
ok(extras.includes('AvisoFalloIA') && extras.includes('sePuedeReintentar') && extras.includes('DisclaimerIA') && extras.includes('Valoracion'), 'Un fallo de IA se enseña con AvisoFalloIA; la lectura lleva aviso y valoración')
ok(extras.includes('guardarEntrada') && extras.includes("tipo: 'libre'") && !/supabase/.test(extras), 'El diario guarda en local con el diario que ya existe, sin Supabase')
ok(!/localStorage\.setItem\([^)]*(fecha|ciudad)/.test(extras) && extras.includes('CLAVE_METODO'), 'En el navegador solo se guarda el método elegido (y la pareja no se guarda)')
ok(pag.includes('SelectorCiudad') && pag.includes('<FotoTradicion foto="/fotos/lilith.webp"'), 'Usa SelectorCiudad y su foto, no un buscador ni un emoji propios')
ok(!/es-ES/.test(pag) && pag.includes('localeActual()'), 'Fechas y números con localeActual()')
ok(!/<img |\.(jpg|png) /.test(pag), 'La página no carga imágenes externas')
ok(/Cálculo astronómico propio|invitación a reflexionar, no una predicción/.test(pag), 'La página avisa de que es reflexión, no predicción')

// ═══ 6. Traducciones ═══
console.log('\n── Traducciones ──')
const idiomas = ['en', 'pt', 'fr', 'it', 'de']
const dic = Object.fromEntries(idiomas.map(i => [i, { ...JSON.parse(leer(`src/i18n/diccionarios/${i}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${i}/contenido.json`)) }]))
// Las citas de fuentes (nombres de instituciones y títulos en inglés) pueden coincidir con la clave en algún idioma.
const citas = new Set(L.HITOS.map(h => h.fuente))
const NOTA_REV_ES = CON.NOTA_REVISION
const faltan = []
for (const es of [...todos, ...L.HITOS.flatMap(h => [h.epoca, h.fuente]),
  'Casa {0} de tu carta natal', 'Fuente', 'Lilith hoy', 'Lilith', 'Priapus', 'Lilith, la Luna Negra', 'Tu Lilith natal', 'Calcular mi Lilith', 'Lo que se puede comprobar',
  'Un punto, no un cuerpo', 'Lilith media', 'Lilith verdadera', '¿Cuál usar?', 'Otros puntos con el mismo nombre', 'La figura, con sus fuentes', 'Como símbolo para reflexionar', 'Elige un signo',
  'Lilith media en {0}', 'Lilith verdadera en {0}', 'Lilith media en {0} y Lilith verdadera en {1}', 'Mi Lilith', 'Unos {0} días por signo.', 'La Lilith media entrará en {0} el {1}.',
  // Piezas añadidas en la ampliación (LilithExtras, RuedaLilith, calendario y contenido)
  'Lilith verdadera (osculante)', 'Método de cálculo', 'Comparar las dos', 'Signo', 'Aspectos de tu Lilith', 'Mostrar también los aspectos menores', 'Orbe de {0}',
  'Se acerca a lo exacto', 'Se aleja de lo exacto', 'Próximos contactos de tu Lilith media', 'Detalles técnicos', 'Detalles técnicos de hoy', 'Longitud eclíptica', 'Dentro del signo',
  'Velocidad', '{0}° por día', 'Dirección', 'Hacia atrás', 'Hacia delante', 'Instante calculado (UTC)', 'Zodiaco', 'Trópico', 'Sin hora, sin casas', 'Efemérides',
  'Guardar esta reflexión en mi diario', 'Guardado en tu diario', 'Abrir mi diario espiritual', 'Lilith en pareja', 'Comparar nuestras Lilith', 'Tu Lilith con sus puntos',
  'Su Lilith con tus puntos', 'Sin aspectos cerrados.', 'Una lectura con IA, si quieres', 'Pedir una lectura de mi Lilith', 'Mitos y errores frecuentes', 'Glosario',
  'Las dos caen en el mismo signo.', 'Las separan {0}°: caen en signos distintos.', 'Y también en casas distintas.', 'Método de los aspectos: {0}.',
  'Rueda del zodiaco: la Lilith media está en {0} a {1}° y la Lilith verdadera en {2} a {3}°.', 'Ver los cambios de signo de Lilith en el calendario astral',
  NOTA_REV_ES, ...Object.values(CON.ETIQUETA_CERTEZA), ...Object.values(CON.EXPLICA_CERTEZA), ...L.TIPOS_ASPECTO_LILITH.map(a => a.nombre), ...new Set(ev.map(e => e.titulo)),
  'Conjunción', 'Sextil', 'Cuadratura', 'Trígono', 'Oposición', 'Quincuncio', 'Semisextil',
]) for (const i of idiomas) if (!dic[i][es] || dic[i][es] === es && es.length > 25 && !citas.has(es)) faltan.push(`${i}: ${es.slice(0, 60)}`)
ok(faltan.length === 0, `Todos los textos de la ficha están traducidos a los cinco idiomas`, faltan.slice(0, 4).join(' | '))

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallidas`)
process.exit(fallos === 0 ? 0 : 1)
