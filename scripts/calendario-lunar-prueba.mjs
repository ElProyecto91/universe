#!/usr/bin/env node
// scripts/calendario-lunar-prueba.mjs
// ============================================================
// Verifica «Calendario lunar del mes» (/calendario-lunar) sin navegador:
//   · Fases principales: instantes publicados (luna nueva del eclipse solar total del 8-4-2024, llenas de los eclipses lunares de
//     2025…), ángulo Sol-Luna en cada instante (0°, 90°, 180°, 270°), orden nueva → cuarto creciente → llena → cuarto menguante durante
//     cinco años seguidos y separación de 6,5 a 8,3 días; los eclipses caen en luna nueva y en luna llena.
//   · Cambios de signo de la Luna: en cada uno la Luna está en un múltiplo de 30° (<0,01°), los signos se suceden en orden, entre 12 y
//     14 al mes, y una exploración cada 10 minutos (otra manera de buscar) encuentra los mismos instantes.
//   · La cuadrícula: el día de la semana en que empieza cada mes (60 meses), los días de cada mes (febrero bisiesto), y que el signo de
//     cada día es coherente con la lista de cambios de signo, que cada cambio y cada fase principal cae en su día local, y que las fases
//     de los días van siempre hacia delante. Todo en tres zonas horarias (Madrid, Auckland, Los Ángeles), con sus cambios de hora.
//   · Iluminación: coincide con (1 − cos elongación)/2 y las lunas nueva y llena están en los extremos.
//   · SEO de 61 rutas (60 meses y la general): títulos y descripciones con las fechas reales, incluida una luna azul (mayo de 2026).
//   · Los 12 textos de signo y los 8 de fase existen, son distintos, no predicen y están traducidos; enlaces; sin IA ni red; ruta,
//     tarjeta con foto y mapa del sitio.
// Uso: node scripts/calendario-lunar-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

process.env.TZ = 'Europe/Madrid'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const leer = ruta => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'lunar-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: [
      "export * from './src/lib/calendarioLunar'",
      "export { longitud, normalizar } from './src/lib/efemerides'",
      "export { rutasDinamicas } from './src/lib/rutasDinamicas'",
      "export { MoonPhase, Illumination, Body, SearchLunarEclipse, SearchGlobalSolarEclipse } from 'astronomy-engine'",
    ].join('\n'),
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

const DIA = 86_400_000
const MIN = 60_000
const iso = d => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
const dos = n => String(n).padStart(2, '0')
const claveLocal = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const signoDeLon = lon => C.SIGNOS[Math.floor(C.normalizar(lon) / 30)]

console.log('── Fases principales ──')
const cuartos = C.fasesEntre(new Date(Date.UTC(2026, 0, 1)), new Date(Date.UTC(2031, 0, 1)))
{
  // Instantes publicados (almanaques; tolerancia de 20 minutos: lo que se compara es el cálculo, no el redondeo del almanaque)
  const conocidos = [
    ['nueva', '2024-04-08T18:21:00Z', 'luna nueva del eclipse solar total del 8-4-2024'],
    ['llena', '2024-10-17T11:26:00Z', 'luna llena del 17-10-2024 (superluna)'],
    ['llena', '2025-03-14T06:55:00Z', 'luna llena del eclipse lunar total del 14-3-2025'],
    ['llena', '2025-09-07T18:09:00Z', 'luna llena del eclipse lunar total del 7-9-2025'],
    ['nueva', '2025-09-21T19:54:00Z', 'luna nueva del eclipse solar parcial del 21-9-2025'],
    ['nueva', '2026-12-09T00:52:00Z', 'luna nueva del 9-12-2026'],
    ['llena', '2026-12-24T01:28:00Z', 'luna llena del 24-12-2026'],
    ['nueva', '2027-08-02T10:05:00Z', 'luna nueva del eclipse solar total del 2-8-2027'],
  ]
  for (const [id, texto, nombre] of conocidos) {
    const t = new Date(texto)
    const f = C.fasesEntre(new Date(+t - 3 * DIA), new Date(+t + 3 * DIA)).find(x => x.id === id)
    const dif = f ? Math.abs(+f.fecha - +t) / MIN : Infinity
    ok(dif <= 20, `${nombre}: ${f ? iso(f.fecha) : 'no sale'}`, `diferencia ${dif.toFixed(1)} min`)
  }
}
{
  const grados = { nueva: 0, 'cuarto-creciente': 90, llena: 180, 'cuarto-menguante': 270 }
  let peor = 0
  for (const f of cuartos) {
    let d = Math.abs(C.MoonPhase(f.fecha) - grados[f.id]); if (d > 180) d = 360 - d
    peor = Math.max(peor, d)
  }
  ok(cuartos.length >= 240 && cuartos.length <= 250, `En 5 años salen ${cuartos.length} fases principales (4 por mes lunar, ~247)`)
  ok(peor < 0.02, 'En cada fase principal el ángulo Sol-Luna es 0°, 90°, 180° o 270°', `peor diferencia ${peor.toFixed(4)}°`)
  const orden = ['nueva', 'cuarto-creciente', 'llena', 'cuarto-menguante']
  let malOrden = 0, malSeparacion = 0, minSep = 99, maxSep = 0
  cuartos.forEach((f, i) => {
    if (i === 0) return
    if (orden.indexOf(f.id) !== (orden.indexOf(cuartos[i - 1].id) + 1) % 4) malOrden++
    const s = (+f.fecha - +cuartos[i - 1].fecha) / DIA
    minSep = Math.min(minSep, s); maxSep = Math.max(maxSep, s)
    if (s < 6.5 || s > 8.3) malSeparacion++
  })
  ok(malOrden === 0, 'Se suceden en orden: nueva → cuarto creciente → llena → cuarto menguante, sin saltos', String(malOrden))
  ok(malSeparacion === 0, 'Entre una fase y la siguiente pasan de 6,5 a 8,3 días', `entre ${minSep.toFixed(2)} y ${maxSep.toFixed(2)}`)
  // Los eclipses solo ocurren con luna nueva (solares) y llena (lunares)
  let malEclipse = 0, n = 0
  let l = C.SearchLunarEclipse(new Date(Date.UTC(2026, 0, 1)))
  while (+l.peak.date < Date.UTC(2031, 0, 1)) {
    n++
    const f = cuartos.find(x => x.id === 'llena' && Math.abs(+x.fecha - +l.peak.date) < 2 * 3600_000)
    if (!f) malEclipse++
    l = C.SearchLunarEclipse(new Date(+l.peak.date + 20 * DIA))
  }
  let s = C.SearchGlobalSolarEclipse(new Date(Date.UTC(2026, 0, 1)))
  while (+s.peak.date < Date.UTC(2031, 0, 1)) {
    n++
    const f = cuartos.find(x => x.id === 'nueva' && Math.abs(+x.fecha - +s.peak.date) < 2 * 3600_000)
    if (!f) malEclipse++
    s = C.SearchGlobalSolarEclipse(new Date(+s.peak.date + 20 * DIA))
  }
  ok(n >= 15 && malEclipse === 0, `Los ${n} eclipses de 2026-2030 coinciden con una luna llena (lunares) o nueva (solares)`, String(malEclipse))
}

console.log('\n── Cambios de signo de la Luna ──')
{
  let malLon = 0, malOrden = 0, malSep = 0, cuentaFuera = [], total = 0, minS = 9, maxS = 0, previo = null
  for (let a = 2026; a <= 2030; a++) {
    for (let m = 1; m <= 12; m++) {
      const g = C.ingresosEntre(new Date(a, m - 1, 1), new Date(a, m, 1))
      total += g.length
      if (g.length < 12 || g.length > 14) cuentaFuera.push(`${a}-${dos(m)}: ${g.length}`)
      for (const x of g) {
        const lon = C.longitud('Luna', x.fecha)
        let d = Math.abs(lon - C.SIGNOS.indexOf(x.signo) * 30); if (d > 180) d = 360 - d
        if (d > 0.01) malLon++
        if (C.SIGNOS[(C.SIGNOS.indexOf(x.desde) + 1) % 12] !== x.signo) malOrden++
        if (previo) {
          if (C.SIGNOS[(C.SIGNOS.indexOf(previo.signo) + 1) % 12] !== x.signo) malOrden++
          const s = (+x.fecha - +previo.fecha) / DIA
          minS = Math.min(minS, s); maxS = Math.max(maxS, s)
          if (s < 1.8 || s > 3.1) malSep++
        }
        previo = x
      }
    }
  }
  ok(cuentaFuera.length === 0, `Cada uno de los 60 meses tiene de 12 a 14 cambios de signo (${total} en total)`, cuentaFuera.slice(0, 3).join(' | '))
  ok(malLon === 0, 'En cada cambio la Luna está en el límite exacto del signo (menos de 0,01°)', String(malLon))
  ok(malOrden === 0, 'Los signos se suceden en orden, también entre un mes y el siguiente', String(malOrden))
  ok(malSep === 0, 'Entre dos cambios pasan de 1,8 a 3,1 días', `entre ${minS.toFixed(2)} y ${maxS.toFixed(2)}`)

  // Otra manera de buscar: una muestra cada 10 minutos durante tres meses
  const desde = new Date(2027, 0, 1), hasta = new Date(2027, 3, 1)
  const mios = C.ingresosEntre(desde, hasta)
  const fuerza = []
  let i0 = Math.floor(C.longitud('Luna', desde) / 30)
  for (let t = +desde + 10 * MIN; t < +hasta; t += 10 * MIN) {
    const i = Math.floor(C.longitud('Luna', new Date(t)) / 30) % 12
    if (i !== i0) { fuerza.push({ t, i }); i0 = i }
  }
  const coincide = fuerza.length === mios.length && fuerza.every((f, k) => C.SIGNOS[f.i] === mios[k].signo && Math.abs(f.t - +mios[k].fecha) <= 10 * MIN)
  ok(coincide, `Una exploración cada 10 minutos encuentra los mismos ${fuerza.length} cambios (enero-marzo de 2027), con la misma hora`, `${mios.length} frente a ${fuerza.length}`)
}

console.log('\n── La cuadrícula del mes (en tres zonas horarias) ──')
for (const zona of ['Europe/Madrid', 'Pacific/Auckland', 'America/Los_Angeles']) {
  process.env.TZ = zona
  let malHueco = 0, malDias = 0, malFecha = 0, malSigno = 0, malCambio = 0, malFase = 0, malPrincipal = 0, malAvance = 0, malIlum = 0, malLuz = 0
  let principales = 0, peorIlum = 0
  const t0 = Date.now()
  for (let a = 2026; a <= 2030; a++) {
    for (let m = 1; m <= 12; m++) {
      const mes = C.mesLunar(a, m)
      if (mes.huecoInicial !== (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7) malHueco++
      if (mes.dias.length !== new Date(Date.UTC(a, m, 0)).getUTCDate()) malDias++
      if (mes.huecoInicial + mes.dias.length > 42) malHueco++
      mes.dias.forEach((d, k) => {
        if (d.dia !== k + 1 || d.iso !== `${a}-${dos(m)}-${dos(k + 1)}` || d.mediodia.getDate() !== d.dia || d.mediodia.getHours() !== 12 || claveLocal(d.mediodia) !== d.iso) malFecha++
        // El signo del día es el del último cambio anterior al mediodía (o el de antes del primero)
        const antes = mes.ingresos.filter(g => +g.fecha <= +d.mediodia)
        const esperado = antes.length ? antes[antes.length - 1].signo : mes.ingresos[0].desde
        if (d.signo !== esperado) malSigno++
        if (d.grados < 0 || d.grados >= 30) malSigno++
        // Los cambios de cada día son los que ocurren ese día local
        const suyos = mes.ingresos.filter(g => claveLocal(g.fecha) === d.iso)
        if (d.cambios.length !== suyos.length || d.cambios.some((c, j) => +c.fecha !== +suyos[j].fecha)) malCambio++
        // Las fases principales
        const exacta = mes.fases.find(f => claveLocal(f.fecha) === d.iso)
        if (exacta) { principales++; if (d.fase !== exacta.id || !d.instante || +d.instante !== +exacta.fecha) malPrincipal++ }
        else if (d.instante || C.FASES[d.fase].principal) malPrincipal++
        // Iluminación: (1 − cos elongación)/2
        const el = C.MoonPhase(d.mediodia) * Math.PI / 180
        const dif = Math.abs(d.iluminacion - 50 * (1 - Math.cos(el)))
        peorIlum = Math.max(peorIlum, dif)
        if (dif > 3) malIlum++
        if (d.fase === 'nueva' && d.iluminacion > 6) malLuz++
        if (d.fase === 'llena' && d.iluminacion < 94) malLuz++
        if ((d.fase === 'cuarto-creciente' || d.fase === 'cuarto-menguante') && (d.iluminacion < 40 || d.iluminacion > 60)) malLuz++
      })
      // Las fases de los días van siempre hacia delante: 0, +1 o +2 puestos en el ciclo de 8
      const ciclo = ['nueva', 'creciente', 'cuarto-creciente', 'gibosa-creciente', 'llena', 'gibosa-menguante', 'cuarto-menguante', 'menguante']
      mes.dias.forEach((d, k) => {
        if (k === 0) return
        const salto = (ciclo.indexOf(d.fase) - ciclo.indexOf(mes.dias[k - 1].fase) + 8) % 8
        if (salto > 2) malAvance++
      })
      if (mes.fases.length < 3 || mes.fases.length > 5) malFase++
    }
  }
  const ms = Date.now() - t0
  const z = `[${zona}]`
  ok(malHueco === 0, `${z} Los 60 meses empiezan en su día de la semana (lunes primero) y caben en 6 filas`, String(malHueco))
  ok(malDias === 0 && malFecha === 0, `${z} Cada mes tiene sus días, de 1 a 28-31, cada uno al mediodía local del día correcto (con los cambios de hora)`, `${malDias}/${malFecha}`)
  ok(malSigno === 0, `${z} El signo de cada día es coherente con la lista de cambios de signo`, String(malSigno))
  ok(malCambio === 0, `${z} Cada cambio de signo cae en su día local`, String(malCambio))
  ok(malPrincipal === 0 && principales >= 230 && principales <= 250, `${z} Cada fase principal se marca el día local en que ocurre (${principales}) y ningún otro día lleva fase principal`, String(malPrincipal))
  ok(malFase === 0, `${z} Cada mes tiene de 3 a 5 fases principales`, String(malFase))
  ok(malAvance === 0, `${z} Las fases de los días de cada mes avanzan siempre hacia delante`, String(malAvance))
  ok(malIlum === 0, `${z} La iluminación coincide con (1 − cos elongación)/2 (como mucho 3 puntos)`, `peor ${peorIlum.toFixed(2)} puntos`)
  ok(malLuz === 0, `${z} La luna nueva está casi a oscuras, la llena casi entera y los cuartos hacia la mitad`, String(malLuz))
  ok(ms < 8000, `${z} Calcular 60 meses es rápido`, `${ms} ms (${(ms / 60).toFixed(0)} ms por mes)`)
}
process.env.TZ = 'Europe/Madrid'

console.log('\n── Enlaces y meses vecinos ──')
{
  let mal = []
  for (let a = 2026; a <= 2030; a++) for (let m = 1; m <= 12; m++) {
    const r = C.parsearMes(C.rutaDeMes(a, m).split('/').pop())
    if (!r || r.anio !== a || r.mes !== m) mal.push(`${a}-${m}`)
  }
  ok(mal.length === 0, 'Los 60 enlaces se escriben y se leen igual (enero-2027…)', mal.join(', '))
  ok(C.rutaDeMes(2027, 1) === '/calendario-lunar/enero-2027' && C.rutaDeMes(2030, 12) === '/calendario-lunar/diciembre-2030', 'Los enlaces llevan el mes en español y el año')
  const malos = [undefined, '', 'enero', '2027', 'enero-26', 'Enero-2027', 'enero-2027/x', 'sept-2027', 'enero-1899', 'enero-2101', 'enero_2027', 'enero-2027-', 'smarch-2027', '../enero-2027', 'enero-20277']
  ok(malos.every(x => C.parsearMes(x) === null), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
  ok(C.parsearMes('enero-1900')?.anio === 1900 && C.parsearMes('diciembre-2100')?.mes === 12, 'Valen los meses de 1900 a 2100 (aunque solo 2026-2030 se indexan)')
  const e = C.mesVecino(2026, 12, 1), f = C.mesVecino(2027, 1, -1), g = C.mesVecino(2027, 6, 1), h = C.mesVecino(2027, 6, -1)
  ok(e.anio === 2027 && e.mes === 1 && f.anio === 2026 && f.mes === 12 && g.mes === 7 && h.mes === 5, 'El mes anterior y el siguiente cambian de año en diciembre y enero')
  ok(C.esMesIndexable(2026, 1) && C.esMesIndexable(2030, 12) && !C.esMesIndexable(2025, 12) && !C.esMesIndexable(2031, 1), 'Solo 2026-2030 son indexables')
}

console.log('\n── SEO ──')
{
  const rutas = C.rutasLunar()
  const lleno = p => p.titulo.replace(/\{(\d)\}/g, (_, i) => p.vars?.[+i] ?? '') + ' · Semitua'
  const desc = p => p.descripcion.replace(/\{(\d)\}/g, (_, i) => p.vars?.[+i] ?? '')
  ok(rutas.length === 61 && rutas[0].ruta === '/calendario-lunar' && new Set(rutas.map(r => r.ruta)).size === 61, 'La general y los 60 meses, rutas únicas', String(rutas.length))
  const largos = rutas.filter(r => lleno(r.pagina).length > 70)
  ok(largos.length === 0 && new Set(rutas.map(r => lleno(r.pagina))).size === 61, 'Títulos distintos y de ≤70 caracteres con «· Semitua»', `máximo ${Math.max(...rutas.map(r => lleno(r.pagina).length))}${largos.length ? ' · ' + lleno(largos[0].pagina) : ''}`)
  const malDesc = rutas.filter(r => desc(r.pagina).length < 80 || desc(r.pagina).length > 200 || /\{\d\}|—/.test(desc(r.pagina)))
  ok(malDesc.length === 0, 'Descripciones completas, sin huecos y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r.pagina).length))}–${Math.max(...rutas.map(r => desc(r.pagina).length))} ${malDesc[0] ? desc(malDesc[0].pagina) : ''}`)
  const dic = C.seoDeMes(2026, 12)
  ok(dic.vars[0] === 'diciembre de 2026' && dic.vars[1] === '9 de diciembre' && dic.vars[2] === '24 de diciembre', 'Diciembre de 2026: luna nueva el 9 y llena el 24 (hora de Madrid)', JSON.stringify(dic.vars))
  const azul = C.seoDeMes(2026, 5)
  ok(/^1 de mayo$/.test(azul.vars[2].split(' / ')[0]) && azul.vars[2].includes(' / ') && /31 de mayo/.test(azul.vars[2]), 'Mayo de 2026 tiene luna azul: las dos llenas (1 y 31) salen en la descripción', azul.vars[2])
  ok(C.seoDeMes(2027, 3, 'en-US').vars[0] === 'March 2027', 'Con otro idioma el mes se escribe en ese idioma', C.seoDeMes(2027, 3, 'en-US').vars[0])
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
  // Mes a mes, las fechas de la descripción son las de las fases principales de Madrid
  let mal = []
  for (let a = 2026; a <= 2030; a++) for (let m = 1; m <= 12; m++) {
    const v = C.seoDeMes(a, m).vars
    if (v[1] === '—' || v[2] === '—') mal.push(`${a}-${m}`)
  }
  ok(mal.length === 0, 'Todos los meses de 2026-2030 tienen al menos una luna nueva y una llena', mal.join(', '))
}

console.log('\n── Textos ──')
{
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás|vivirás)\b/i
  const signos = Object.entries(C.TEXTO_LUNA_EN)
  const fases = Object.entries(C.FASES)
  ok(signos.length === 12 && new Set(signos.map(x => x[1])).size === 12, 'Hay un texto distinto por cada signo')
  ok(signos.every(([, t]) => t.length >= 70 && t.length <= 150), 'Los textos de signo miden entre 70 y 150 caracteres', `${Math.min(...signos.map(x => x[1].length))}–${Math.max(...signos.map(x => x[1].length))}`)
  ok(fases.length === 8 && new Set(fases.map(([, f]) => f.texto)).size === 8 && new Set(fases.map(([, f]) => f.icono)).size === 8, 'Hay 8 fases, cada una con su texto y su icono')
  ok(fases.filter(([, f]) => f.principal).length === 4 && ['nueva', 'cuarto-creciente', 'llena', 'cuarto-menguante'].every(id => C.FASES[id].principal), 'Cuatro fases son principales: nueva, cuarto creciente, llena y cuarto menguante')
  ok(C.faseIntermedia(10) === 'creciente' && C.faseIntermedia(100) === 'gibosa-creciente' && C.faseIntermedia(200) === 'gibosa-menguante' && C.faseIntermedia(300) === 'menguante' && C.faseIntermedia(-30) === 'menguante' && C.faseIntermedia(370) === 'creciente', 'La fase intermedia sale del ángulo Sol-Luna, también con ángulos fuera de 0-360')
  const todos = [...signos.map(x => x[1]), ...fases.map(([, f]) => f.texto)]
  const malo = todos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto predice', malo ?? '')
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of [...todos, ...fases.map(([, f]) => f.nombre)]) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 30)}`)
  ok(faltan.length === 0, 'Los textos de signos y fases y los nombres de las fases están traducidos a los cinco idiomas', faltan.slice(0, 3).join(' | '))
  const pagina = leer('src/pages/CalendarioLunar.tsx')
  const cadenas = [...pagina.matchAll(/\bt\('([^']+)'/g)].map(m => m[1])
  const sinTraducir = []
  for (const idioma of Object.keys(dic)) for (const k of [...cadenas, 'Mes anterior', 'Mes siguiente']) if (!dic[idioma][k]) sinTraducir.push(`${idioma}: ${k}`)
  ok(cadenas.length >= 8 && sinTraducir.length === 0, `Los ${cadenas.length} textos con variables de la página están traducidos`, sinTraducir.slice(0, 3).join(' | '))
}

console.log('\n── Gratis por visita, enlazada y con foto ──')
{
  const fuentes = ['src/lib/calendarioLunar.ts', 'src/pages/CalendarioLunar.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  ok(!/from 'react'/.test(leer('src/lib/calendarioLunar.ts')), 'La lógica es un módulo puro (sin React)')
  const pagina = leer('src/pages/CalendarioLunar.tsx')
  ok(!/'es-ES'/.test(pagina) && pagina.includes('localeActual()'), 'Las fechas y las horas usan el idioma elegido, no «es-ES» fijo')
  ok(pagina.includes('[valido, anio, mes]') && !/useMemo\([^\n]*\[pedido/.test(pagina), 'El mes se calcula una vez por mes (depende de año y mes, no de un objeto nuevo en cada pintado): al tocar un día no se pierde la elección')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo(') && pagina.includes('indexable: false'), 'La página registra su título al abrirse y los meses fuera de 2026-2030 no se indexan')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/CalendarioLunar')") && app.includes('path="/calendario-lunar"') && app.includes('path="/calendario-lunar/:mes"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/calendario-lunar'") && trad.includes("foto: '/fotos/calendario-lunar.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/calendario-lunar.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/calendario-lunar</loc>') && sitemap.includes('/calendario-lunar/enero-2027</loc>') && sitemap.includes('/calendario-lunar/diciembre-2030</loc>') && !sitemap.includes('enero-2031'), 'public/sitemap.xml incluye la herramienta y sus 60 meses')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
