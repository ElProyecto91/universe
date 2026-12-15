#!/usr/bin/env node
// scripts/retorno-saturno-prueba.mjs
// ============================================================
// Verifica «Tu retorno de Saturno» (/retorno-de-saturno) sin navegador:
//   · Saturno natal contra Swiss Ephemeris: con los 12 nacimientos de scripts/carta-natal-referencia.json, la longitud de
//     Saturno que usa la herramienta es la de la referencia (±0,15°: se toma el mediodía UTC del día) y el signo coincide.
//   · Geometría de los retornos con 250 fechas de nacimiento (1900-2024): cada retorno tiene 1 o 3 cruces exactos que alternan
//     avanza/retrocede/avanza, en cada cruce Saturno está en su grado natal (<0,01°), las edades son las del primero (≈29),
//     segundo (≈59) y tercer (≈88) retorno, y la ventana de ±7° contiene los cruces y tiene una duración razonable.
//   · Contra otra manera de buscar: una exploración cada 12 horas encuentra exactamente los mismos cruces.
//   · Cambios de signo conocidos de Saturno (Capricornio 20-12-2017, Acuario 21-3-2020 y 7-3-2023 por Piscis, Aries 25-5-2025,
//     Piscis de nuevo hasta el 13-2-2026): las etapas de cada signo los reproducen y las idas y vueltas se unen.
//   · Situación hoy (pasado, en curso, próximo) y retorno destacado; fechas inválidas rechazadas; día en que Saturno cambia de signo.
//   · Los 12 textos de signo, los 3 de retorno y las 4 preguntas existen, hablan de lo suyo y no predicen.
//   · Los enlaces (saturno-en-aries…) se leen y se escriben igual, SEO de 13 rutas y gratis por visita (sin IA ni red).
// Uso: node scripts/retorno-saturno-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'saturno-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/retornoSaturno'; export { longitud, normalizar, signoDe } from './src/lib/efemerides'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

const DIA = 86_400_000
const ANIO = 365.25 * DIA
const iso = d => d.toISOString().slice(0, 10)
const dif = (lonNatal, ms) => { const d = C.normalizar(C.longitud('Saturno', new Date(ms)) - lonNatal); return d > 180 ? d - 360 : d }

console.log('── Saturno natal contra Swiss Ephemeris ──')
{
  const casos = JSON.parse(leer('scripts/carta-natal-referencia.json')).casos
  let peorDif = 0, signoMal = []
  for (const c of casos) {
    const n = C.saturnoNatal(c.fecha)
    const ref = c.puntos.Saturno
    let d = Math.abs(C.normalizar(n.longitud - ref)); if (d > 180) d = 360 - d
    peorDif = Math.max(peorDif, d)
    const cerca = Math.min(ref % 30, 30 - (ref % 30)) < 0.2 // junto a un cambio de signo el mediodía puede caer al otro lado
    if (!cerca && n.signo !== C.signoDe(ref).signo) signoMal.push(c.nombre)
  }
  ok(casos.length >= 12, `Hay ${casos.length} nacimientos de referencia`)
  ok(peorDif < 0.15, 'La longitud de Saturno coincide con Swiss Ephemeris (±0,15°)', `diferencia máxima ${peorDif.toFixed(3)}°`)
  ok(signoMal.length === 0, 'El signo de Saturno coincide con la referencia', signoMal.join(', '))
  const n = C.saturnoNatal('1991-08-15')
  ok(n.signo === 'Acuario' && Math.abs(n.grados - 2.1) < 0.1 && n.signoDudoso === null, '1991-08-15: Saturno en Acuario 2,1° y sin dudas', `${n.signo} ${n.grados.toFixed(2)}°`)
}

console.log('\n── Geometría de los retornos (250 fechas de 1900 a 2024) ──')
{
  // Generador congruencial fijo: las mismas fechas en cada ejecución
  let semilla = 20261215
  const azar = () => (semilla = (semilla * 1664525 + 1013904223) % 4294967296) / 4294967296
  const desdeMs = Date.UTC(1900, 0, 1), hastaMs = Date.UTC(2024, 11, 31)
  const fechas = Array.from({ length: 250 }, () => iso(new Date(desdeMs + Math.floor(azar() * (hastaMs - desdeMs) / DIA) * DIA)))
  let t0 = Date.now()
  let sinCruces = 0, cuenta = { 1: 0, 3: 0, otros: 0 }, noAlterna = 0, noCasa = 0, edadMala = [], ventanaMala = [], fueraVentana = 0, bordeMal = 0
  let minV = Infinity, maxV = 0
  const rangos = { 1: [28.0, 30.5], 2: [57.0, 61.0], 3: [86.0, 91.5] }
  for (const f of fechas) {
    const { natal, retornos } = C.retornos(f)
    for (const r of retornos) {
      const p = r.pases
      if (!p.length) { sinCruces++; continue }
      if (p.length === 1) cuenta[1]++; else if (p.length === 3) cuenta[3]++; else cuenta.otros++
      // avanza, (retrocede, avanza)*: empieza y acaba avanzando y se alterna
      if (p[0].retrogrado || p[p.length - 1].retrogrado || p.some((x, i) => i > 0 && x.retrogrado === p[i - 1].retrogrado) || p.some((x, i) => i > 0 && x.fecha <= p[i - 1].fecha)) noAlterna++
      if (p.some(x => Math.abs(dif(natal.longitud, +x.fecha)) > 0.01)) noCasa++
      const edad = (+p[0].fecha - +natal.instante) / ANIO
      if (edad < rangos[r.numero][0] || edad > rangos[r.numero][1]) edadMala.push(`${f} #${r.numero} ${edad.toFixed(2)}`)
      if (p.some(x => x.fecha < r.desde || x.fecha > r.hasta)) fueraVentana++
      const años = (+r.hasta - +r.desde) / ANIO
      minV = Math.min(minV, años); maxV = Math.max(maxV, años)
      if (años < 0.6 || años > 3.5) ventanaMala.push(`${f} #${r.numero} ${años.toFixed(2)}`)
      // justo fuera de la ventana Saturno está a más de 7° y dentro, a menos
      if (Math.abs(dif(natal.longitud, +r.desde)) > C.ORBE + 1e-6 || Math.abs(dif(natal.longitud, +r.desde - DIA)) <= C.ORBE
        || Math.abs(dif(natal.longitud, +r.hasta)) > C.ORBE + 1e-6 || Math.abs(dif(natal.longitud, +r.hasta + DIA)) <= C.ORBE) bordeMal++
    }
  }
  const ms = Date.now() - t0
  ok(sinCruces === 0, `Los 750 retornos (250 fechas × 3) tienen algún cruce exacto`, `${sinCruces} sin cruce`)
  ok(cuenta.otros === 0, 'Cada retorno tiene 1 o 3 cruces exactos, nunca 2', `1 cruce: ${cuenta[1]}, 3 cruces: ${cuenta[3]}, otros: ${cuenta.otros}`)
  ok(cuenta[1] > 100 && cuenta[3] > 100, 'Salen retornos de un cruce y de tres con frecuencia razonable')
  ok(noAlterna === 0, 'Los cruces empiezan y acaban avanzando y alternan avanza/retrocede/avanza, en orden', String(noAlterna))
  ok(noCasa === 0, 'En cada cruce Saturno está en su grado natal (menos de 0,01°)', String(noCasa))
  ok(edadMala.length === 0, 'La edad del primer cruce es la del primer (28-30,5), segundo (57-61) y tercer (86-91,5) retorno', edadMala.slice(0, 3).join(' | '))
  ok(fueraVentana === 0, 'Todos los cruces caen dentro de la ventana de ±7°')
  ok(ventanaMala.length === 0, 'Cada ventana dura entre 0,6 y 3,5 años', `entre ${minV.toFixed(2)} y ${maxV.toFixed(2)} años; ${ventanaMala.slice(0, 3).join(' | ')}`)
  ok(bordeMal === 0, 'Los extremos de la ventana son justo donde Saturno entra y sale de los 7°', String(bordeMal))
  ok(ms < 20000, 'Calcular 750 retornos es rápido', `${ms} ms (${(ms / 250).toFixed(0)} ms por persona)`)
}

console.log('\n── Contra otra manera de buscar (exploración cada 12 horas) ──')
{
  let semilla = 77
  const azar = () => (semilla = (semilla * 1664525 + 1013904223) % 4294967296) / 4294967296
  let distintos = [], total = 0
  for (let k = 0; k < 20; k++) {
    const f = iso(new Date(Date.UTC(1900, 0, 1) + Math.floor(azar() * 45000) * DIA))
    const { natal, retornos } = C.retornos(f)
    for (const r of retornos) {
      const centro = +natal.instante + r.numero * C.PERIODO_SATURNO * ANIO
      const cruces = []
      let antes = dif(natal.longitud, centro - 2.5 * ANIO)
      for (let t = centro - 2.5 * ANIO + DIA / 2; t <= centro + 2.5 * ANIO; t += DIA / 2) {
        const ahora = dif(natal.longitud, t)
        if (Math.abs(ahora) < 90 && (antes < 0) !== (ahora < 0)) cruces.push([t - DIA / 2, t])
        antes = ahora
      }
      total++
      const coincide = cruces.length === r.pases.length && cruces.every(([a, b], i) => +r.pases[i].fecha >= a - 60_000 && +r.pases[i].fecha <= b + 60_000)
      if (!coincide) distintos.push(`${f} #${r.numero}`)
    }
  }
  ok(distintos.length === 0, `${total} retornos: la exploración cada 12 horas encuentra los mismos cruces y en los mismos instantes`, distintos.join(', '))
}

console.log('\n── Cambios de signo conocidos de Saturno ──')
{
  const cerca = (fecha, texto, dias = 1.2) => Math.abs(+fecha - +new Date(texto)) <= dias * DIA
  const cap = C.periodosEnSigno('Capricornio'), acu = C.periodosEnSigno('Acuario'), pis = C.periodosEnSigno('Piscis'), ari = C.periodosEnSigno('Aries')
  const capUlt = cap[cap.length - 1], acuUlt = acu[acu.length - 1], pisUlt = pis[pis.length - 1], ariUlt = ari[ari.length - 1]
  ok(cerca(capUlt.desde, '2017-12-20'), 'Saturno entra en Capricornio el 20-12-2017', iso(capUlt.desde))
  ok(cerca(acuUlt.desde, '2020-03-21', 1.5), 'Entra en Acuario por primera vez el 21-3-2020 (22-3 en UTC)', iso(acuUlt.desde))
  ok(cerca(acuUlt.hasta, '2023-03-07'), 'Sale de Acuario hacia Piscis el 7-3-2023', iso(acuUlt.hasta))
  ok(cerca(capUlt.hasta, '2020-12-17'), 'Vuelve a salir de Capricornio hacia Acuario el 17-12-2020 (tras retroceder en 2020)', iso(capUlt.hasta))
  ok(cerca(pisUlt.desde, '2023-03-07') && cerca(pisUlt.hasta, '2026-02-13', 1.5), 'Piscis: del 7-3-2023 al 13-2-2026 (incluye el retroceso de 2025 a Piscis)', `${iso(pisUlt.desde)} → ${iso(pisUlt.hasta)}`)
  ok(cerca(ariUlt.desde, '2025-05-25'), 'Entra en Aries el 25-5-2025', iso(ariUlt.desde))
  ok(acu.filter(p => +p.desde > Date.UTC(2020, 0, 1) && +p.desde < Date.UTC(2021, 0, 1)).length === 1, 'Las idas y vueltas de 2020 se cuentan como una sola etapa de Acuario')
  let mal = []
  for (const s of C.SIGNOS) {
    const ps = C.periodosEnSigno(s)
    if (ps.length < 3 || ps.length > 5) mal.push(`${s}: ${ps.length} etapas`)
    ps.forEach((p, i) => {
      const años = (+p.hasta - +p.desde) / ANIO
      if (años < 1.5 || años > 4.7) mal.push(`${s} ${iso(p.desde)} dura ${años.toFixed(1)} años`)
      if (i > 0) { const sep = (+p.desde - +ps[i - 1].desde) / ANIO; if (sep < 27 || sep > 32) mal.push(`${s}: ${sep.toFixed(1)} años entre etapas`) }
    })
  }
  ok(mal.length === 0, 'Cada signo tiene de 3 a 5 etapas completas de 1,5 a 4,7 años, separadas unos 29 años', mal.slice(0, 3).join(' | '))
  const t0 = Date.now(); C.periodosEnSigno('Leo')
  ok(Date.now() - t0 < 500, 'Pedir las etapas de otro signo es instantáneo (la línea de tiempo se calcula una vez)')
}

console.log('\n── Situación hoy, fechas inválidas y cambio de signo ──')
{
  const { natal, retornos } = C.retornos('1991-08-15')
  const r1 = retornos[0]
  ok(Math.abs(+r1.pases[0].fecha - Date.UTC(2021, 0, 5)) <= 4 * DIA && !r1.pases[0].retrogrado, '1991-08-15: el primer retorno cruza su grado exacto hacia el 5-1-2021 (Saturno entró en Acuario el 17-12-2020)', iso(r1.pases[0].fecha))
  ok(r1.pases.length === 1, '1991-08-15: un solo cruce (Saturno no retrocede sobre ese punto)')
  const sit = (r, ms) => C.situacionDe(r, new Date(ms))
  ok(sit(r1, +r1.desde - DIA) === 'proximo' && sit(r1, +r1.desde) === 'en-curso' && sit(r1, +r1.hasta) === 'en-curso' && sit(r1, +r1.hasta + DIA) === 'pasado', 'Antes de la ventana es próximo, dentro en curso y después pasado')
  ok(C.retornoDestacado(retornos, new Date(Date.UTC(2021, 0, 1))).numero === 1, 'En 2021 el retorno destacado es el primero (en curso)')
  ok(C.retornoDestacado(retornos, new Date(Date.UTC(2005, 0, 1))).numero === 1 && C.situacionDe(r1, new Date(Date.UTC(2005, 0, 1))) === 'proximo', 'En 2005 el primero es el próximo')
  ok(C.retornoDestacado(retornos, new Date(Date.UTC(2030, 0, 1))).numero === 2, 'En 2030, con el primero ya pasado, el destacado es el segundo')
  ok(C.retornoDestacado(retornos, new Date(Date.UTC(2200, 0, 1))).numero === 3, 'Pasados los tres, el destacado es el último')
  ok(C.edadEn(natal.instante, r1.pases[0].fecha) > 29 && C.edadEn(natal.instante, r1.pases[0].fecha) < 30, 'La edad del primer cruce es de 29 a 30 años', C.edadEn(natal.instante, r1.pases[0].fecha).toFixed(2))

  const invalidas = ['', '1991', '1991-8-15', '15/08/1991', '1991-02-30', '1991-13-01', '1991-00-10', 'hola', ' 1991-08-15']
  ok(invalidas.every(f => C.saturnoNatal(f) === null && C.retornos(f) === null), 'Una fecha mal escrita o inexistente se rechaza', invalidas.map(f => JSON.stringify(f)).join(' '))
  ok(C.saturnoNatal('2020-02-29') !== null, 'El 29 de febrero de un año bisiesto vale')

  // El día en que Saturno cambia de signo se avisa de los dos
  const ingreso = C.periodosEnSigno('Piscis').at(-1).desde
  const dia = iso(ingreso)
  const dudosa = C.saturnoNatal(dia)
  ok(dudosa.signoDudoso !== null && dudosa.signoDudoso[0] === 'Acuario' && dudosa.signoDudoso[1] === 'Piscis', `${dia} (Saturno entra en Piscis): se avisa de los dos signos`, JSON.stringify(dudosa.signoDudoso))
  ok(C.saturnoNatal('1991-08-15').signoDudoso === null, 'Un día normal no genera aviso')
}

console.log('\n── Textos ──')
{
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás|vivirás)\b/i
  const signos = Object.entries(C.TEXTO_SIGNO)
  ok(signos.length === 12, 'Hay un texto por cada signo')
  ok(signos.every(([s, t]) => t.includes(`Saturno en ${s}`)), 'Cada texto habla de su signo')
  ok(new Set(signos.map(([, t]) => t)).size === 12, 'Los 12 textos son distintos')
  ok(signos.every(([, t]) => t.length >= 180 && t.length <= 300), 'Entre 180 y 300 caracteres cada uno', `${Math.min(...signos.map(([, t]) => t.length))}–${Math.max(...signos.map(([, t]) => t.length))}`)
  ok(signos.every(([, t]) => /Su retorno invita a/.test(t)), 'Todos terminan invitando a reflexionar sobre el retorno')
  const retornos = Object.entries(C.TEXTO_RETORNO)
  ok(retornos.length === 3 && retornos[0][1].includes('29') && retornos[1][1].includes('59') && retornos[2][1].includes('88'), 'Un texto por retorno, con su edad (29, 59 y 88)')
  ok(C.PREGUNTAS.length === 4 && C.PREGUNTAS.every(p => p.startsWith('¿') && p.endsWith('?')), 'Cuatro preguntas para llevarse')
  const todos = [...signos.map(x => x[1]), ...retornos.map(x => x[1]), ...C.PREGUNTAS]
  const malo = todos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto predice', malo ?? '')
}

console.log('\n── Enlaces, SEO y rutas ──')
{
  ok(C.SIGNOS.every(s => C.parsearSlug(C.slugDe(s)) === s && C.rutaDe(s) === `/retorno-de-saturno/saturno-en-${C.slugDe(s).slice(11)}`), 'Los 12 enlaces se escriben y se leen igual (ida y vuelta)')
  ok(C.slugDe('Géminis') === 'saturno-en-geminis' && C.slugDe('Escorpio') === 'saturno-en-escorpio', 'Géminis y Escorpio se escriben sin tilde')
  const malos = [undefined, '', 'saturno', 'saturno-en', 'saturno-en-', 'saturno-en-ofiuco', 'Saturno-en-aries', 'saturno-en-aries/x', 'luna-en-aries', 'saturno-en-géminis', '../saturno-en-leo']
  ok(malos.every(m => C.parsearSlug(m) === null), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
  const rutas = C.rutasSaturno()
  ok(rutas.length === 13 && rutas[0].ruta === '/retorno-de-saturno' && new Set(rutas.map(r => r.ruta)).size === 13, 'Una calculadora y 12 fichas, rutas únicas', String(rutas.length))
  const lleno = p => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70) && new Set(rutas.map(r => lleno(r.pagina))).size === 13, 'Títulos distintos y de ≤70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 200 && !/\{\d\}/.test(desc(r))), 'Descripciones completas y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(rutas.slice(1).every((r, i) => r.pagina.vars.length === 1 && r.pagina.vars[0] === C.SIGNOS[i]), 'Cada ficha lleva su signo')
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, textos traducidos y enlazada ──')
{
  const fuentes = ['src/lib/retornoSaturno.ts', 'src/pages/RetornoDeSaturno.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  ok(!/from 'react'/.test(leer('src/lib/retornoSaturno.ts')), 'La lógica es un módulo puro (sin React)')
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = [...Object.values(C.TEXTO_SIGNO), ...Object.values(C.TEXTO_RETORNO), ...C.PREGUNTAS]
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 30)}`)
  ok(faltan.length === 0, 'Los textos de signos, retornos y preguntas están traducidos a los cinco idiomas', faltan.slice(0, 3).join(' | '))
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/RetornoDeSaturno')") && app.includes('path="/retorno-de-saturno"') && app.includes('path="/retorno-de-saturno/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/RetornoDeSaturno.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  ok(pagina.includes("t('De {0} a {1}', [mesYAnio(") && !pagina.includes("t('Del {0} al {1}', [mesYAnio("), 'Un rango de meses se escribe «De enero de 1903 a enero de 1906», no «Del enero…»')
  ok(['en', 'pt', 'fr', 'it', 'de'].every(i => dic[i]['De {0} a {1}']), 'El rango de meses está traducido a los cinco idiomas')
  ok(/etiquetaSituacion && \(/.test(pagina) && pagina.includes("destacado ? 'Próxima etapa' : null"), '«Próxima etapa» solo la lleva el retorno que viene primero')
  ok(!/'es-ES'/.test(pagina) && pagina.includes('localeActual()'), 'Las fechas y los números usan el idioma elegido, no «es-ES» fijo')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/retorno-de-saturno'") && trad.includes("foto: '/fotos/retorno-de-saturno.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/retorno-de-saturno.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/retorno-de-saturno</loc>') && sitemap.includes('/retorno-de-saturno/saturno-en-aries</loc>') && sitemap.includes('/retorno-de-saturno/saturno-en-piscis</loc>'), 'public/sitemap.xml incluye la herramienta y sus fichas')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
