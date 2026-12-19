#!/usr/bin/env node
// scripts/retornos-planetarios-prueba.mjs
// ============================================================
// Verifica «Retornos planetarios» (/retornos-planetarios: Venus, Marte y Júpiter) sin navegador:
//   · Posición natal contra Swiss Ephemeris (scripts/carta-natal-referencia.json): la longitud de cada planeta es la de la referencia
//     con la tolerancia que impone tomar el mediodía UTC (lo que el planeta se mueve en medio día).
//   · Geometría con 150 fechas por planeta: cada retorno tiene 1 o 3 cruces exactos que alternan avanza/retrocede/avanza, en cada
//     cruce el planeta está en su grado natal (<0,01°), la ventana de ±órbita contiene los cruces y sus extremos son exactos.
//   · Ritmo: Venus vuelve en torno una vez al año, Marte cada ~687 días y Júpiter cada ~11,86 años (la prueba mide el ciclo real
//     y lo compara con lo que dicen los textos).
//   · Contra otra manera de buscar: una exploración cada 12 horas encuentra los mismos cruces, en los mismos instantes.
//   · Resumen (en curso, anterior, siguiente), calendario de 24 meses ordenado y ciclo completo de Júpiter (8 retornos).
//   · Fechas inválidas rechazadas; enlaces de las fichas; SEO de 4 rutas; textos que no predicen y están traducidos.
//   · Gratis por visita (sin IA ni red), enlazada en App, Tradiciones, Landing (crédito de la foto) y en el mapa del sitio.
// Uso: node scripts/retornos-planetarios-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'retornos-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/retornosPlanetarios'; export { longitud, normalizar, signoDe } from './src/lib/efemerides'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

const DIA = 86_400_000
const ANIO = 365.25 * DIA
const iso = d => d.toISOString().slice(0, 10)
const dif = (planeta, lonNatal, ms) => { const d = C.normalizar(C.longitud(planeta, new Date(ms)) - lonNatal); return d > 180 ? d - 360 : d }
const media = a => a.reduce((x, y) => x + y, 0) / a.length

// Generador congruencial fijo: las mismas fechas en cada ejecución
let semilla = 20261219
const azar = () => (semilla = (semilla * 1664525 + 1013904223) % 4294967296) / 4294967296
const fechaAlAzar = (desde, hasta) => iso(new Date(desde + Math.floor(azar() * (hasta - desde) / DIA) * DIA))

console.log('── Posición natal contra Swiss Ephemeris ──')
{
  const casos = JSON.parse(leer('scripts/carta-natal-referencia.json')).casos
  // Tolerancia: lo que el planeta se mueve en medio día (el mediodía UTC no es la hora real de nacimiento) más un margen
  const tolerancia = { Venus: 1.2, Marte: 0.8, Júpiter: 0.15 }
  for (const p of C.PLANETAS) {
    let peor = 0, signoMal = []
    for (const c of casos) {
      const n = C.natalDe(p, c.fecha)
      const ref = c.puntos[p]
      let d = Math.abs(C.normalizar(n.longitud - ref)); if (d > 180) d = 360 - d
      peor = Math.max(peor, d)
      const cerca = Math.min(ref % 30, 30 - (ref % 30)) < tolerancia[p] + 0.1
      if (!cerca && n.signo !== C.signoDe(ref).signo) signoMal.push(c.nombre)
    }
    ok(peor < tolerancia[p], `${p}: la longitud natal coincide con Swiss Ephemeris (±${tolerancia[p]}°)`, `diferencia máxima ${peor.toFixed(3)}° en ${casos.length} nacimientos`)
    ok(signoMal.length === 0, `${p}: el signo coincide con la referencia`, signoMal.join(', '))
  }
  const n = C.natalDe('Júpiter', '1991-08-15')
  ok(n.signo === 'Leo' && n.signoDudoso === null, '1991-08-15: Júpiter en Leo y sin dudas', `${n.signo} ${n.grados.toFixed(2)}°`)
}

console.log('\n── Geometría de los retornos (150 fechas por planeta, 1900-2024) ──')
for (const p of C.PLANETAS) {
  const t0 = Date.now()
  let semillaLocal = semilla
  let cuenta = { 1: 0, 3: 0, otros: 0 }, noAlterna = 0, noCasa = 0, fueraVentana = 0, bordeMal = 0, total = 0
  for (let k = 0; k < 150; k++) {
    const f = fechaAlAzar(Date.UTC(1900, 0, 1), Date.UTC(1990, 11, 31))
    const natal = C.natalDe(p, f)
    // 25 años de retornos desde un año después de nacer
    const rs = C.retornosEntre(natal, new Date(+natal.instante + ANIO), new Date(+natal.instante + 26 * ANIO))
    for (const r of rs) {
      total++
      const q = r.pases
      if (q.length === 1) cuenta[1]++; else if (q.length === 3) cuenta[3]++; else cuenta.otros++
      if (q[0].retrogrado || q[q.length - 1].retrogrado || q.some((x, i) => i > 0 && x.retrogrado === q[i - 1].retrogrado) || q.some((x, i) => i > 0 && x.fecha <= q[i - 1].fecha)) noAlterna++
      if (q.some(x => Math.abs(dif(p, natal.longitud, +x.fecha)) > 0.01)) noCasa++
      if (q.some(x => x.fecha < r.desde || x.fecha > r.hasta)) fueraVentana++
      const o = C.ORBE[p]
      if (Math.abs(dif(p, natal.longitud, +r.desde)) > o + 1e-6 || Math.abs(dif(p, natal.longitud, +r.desde - DIA)) <= o
        || Math.abs(dif(p, natal.longitud, +r.hasta)) > o + 1e-6 || Math.abs(dif(p, natal.longitud, +r.hasta + DIA)) <= o) bordeMal++
    }
  }
  ok(total > 0 && cuenta.otros === 0, `${p}: ${total} retornos y todos tienen 1 o 3 cruces exactos, nunca 2`, `1 cruce: ${cuenta[1]}, 3 cruces: ${cuenta[3]}, otros: ${cuenta.otros}`)
  ok(noAlterna === 0, `${p}: los cruces empiezan y acaban avanzando y alternan avanza/retrocede/avanza`, String(noAlterna))
  ok(noCasa === 0, `${p}: en cada cruce el planeta está en su grado natal (menos de 0,01°)`, String(noCasa))
  ok(fueraVentana === 0, `${p}: todos los cruces caen dentro de la ventana de ±${C.ORBE[p]}°`)
  ok(bordeMal === 0, `${p}: los extremos de la ventana son justo donde el planeta entra y sale de ±${C.ORBE[p]}°`, String(bordeMal))
  ok(Date.now() - t0 < 30000, `${p}: calcular 150 personas es rápido`, `${Date.now() - t0} ms`)
}

console.log('\n── Ritmo de cada planeta frente a lo que dicen los textos ──')
{
  const natales = { Venus: C.natalDe('Venus', '1990-06-15'), Marte: C.natalDe('Marte', '1990-06-15'), Júpiter: C.natalDe('Júpiter', '1990-06-15') }
  const huecos = {}
  for (const p of C.PLANETAS) {
    const n = natales[p]
    const rs = C.retornosEntre(n, new Date(+n.instante + ANIO), new Date(+n.instante + 100 * ANIO))
    huecos[p] = rs.slice(1).map((r, i) => (+r.pases[0].fecha - +rs[i].pases[0].fecha) / DIA)
  }
  const mV = media(huecos.Venus), mM = media(huecos.Marte), mJ = media(huecos['Júpiter'])
  ok(Math.abs(mV - 365.25) < 10 && Math.min(...huecos.Venus) > 250 && Math.max(...huecos.Venus) < 450, 'Venus vuelve de media cada ~365 días (entre 250 y 450)', `${mV.toFixed(0)} d; ${Math.min(...huecos.Venus).toFixed(0)}–${Math.max(...huecos.Venus).toFixed(0)}`)
  ok(Math.abs(mM - 687) < 15 && Math.min(...huecos.Marte) > 450 && Math.max(...huecos.Marte) < 800, 'Marte vuelve de media cada ~687 días («unos dos años»)', `${mM.toFixed(0)} d; ${Math.min(...huecos.Marte).toFixed(0)}–${Math.max(...huecos.Marte).toFixed(0)}`)
  ok(Math.abs(mJ / 365.25 - 11.86) < 0.1, 'Júpiter vuelve de media cada ~11,86 años («casi doce»)', `${(mJ / 365.25).toFixed(2)} años`)
  // Ciclo de Júpiter: 8 retornos antes de los 100 años, en las edades que dice el texto (12, 24, 36, 47, 59, 71, 83 y 95)
  const nj = natales['Júpiter']
  const ciclo = C.cicloDeJupiter(nj)
  const edades = ciclo.map(r => (+r.pases[0].fecha - +nj.instante) / ANIO)
  const dicen = [12, 24, 36, 47, 59, 71, 83, 95]
  ok(ciclo.length === 8 && edades.every((e, i) => Math.abs(e - dicen[i]) < 1.3), 'El ciclo de Júpiter tiene 8 retornos en las edades que cita el texto (±1,3 años)', edades.map(e => e.toFixed(1)).join(' '))
  ok(ciclo.every((r, i) => i === 0 || +r.pases[0].fecha > +ciclo[i - 1].pases[0].fecha), 'Los retornos del ciclo van en orden')
}

console.log('\n── Contra otra manera de buscar (exploración cada 12 horas) ──')
for (const p of C.PLANETAS) {
  let distintos = [], total = 0
  for (let k = 0; k < 25; k++) {
    const f = fechaAlAzar(Date.UTC(1900, 0, 1), Date.UTC(1990, 11, 31))
    const natal = C.natalDe(p, f)
    const a = +natal.instante + 5 * ANIO, b = a + 14 * ANIO
    const independientes = []
    let antes = dif(p, natal.longitud, a)
    for (let t = a + DIA / 2; t <= b; t += DIA / 2) {
      const ahora = dif(p, natal.longitud, t)
      if (Math.abs(ahora) < 90 && (antes < 0) !== (ahora < 0)) independientes.push([t - DIA / 2, t])
      antes = ahora
    }
    // Los cruces de la herramienta dentro del mismo intervalo (con holgura en los bordes: están en [a, b])
    const suyos = C.retornosEntre(natal, new Date(a), new Date(b)).flatMap(r => r.pases).filter(x => +x.fecha >= a && +x.fecha <= b)
    total++
    const coincide = suyos.length === independientes.length && independientes.every(([x, y], i) => +suyos[i].fecha >= x - 60_000 && +suyos[i].fecha <= y + 60_000)
    if (!coincide) distintos.push(`${f} (${suyos.length} frente a ${independientes.length})`)
  }
  ok(distintos.length === 0, `${p}: ${total} personas × 14 años: la exploración cada 12 horas encuentra los mismos cruces, en los mismos instantes`, distintos.slice(0, 3).join(', '))
}

console.log('\n── Resumen, calendario y situación hoy ──')
{
  const f = '1990-06-15'
  const hoy = new Date(Date.UTC(2026, 11, 19))
  const cal = C.calendarioDe(f, hoy)
  ok(cal !== null && cal.natales.length === 3 && cal.resumenes.length === 3, 'El calendario trae los tres planetas')
  const fin = +hoy + C.MESES_CALENDARIO * 30.44 * DIA
  ok(cal.proximos.every((r, i) => i === 0 || +r.desde >= +cal.proximos[i - 1].desde), 'Los retornos próximos van por orden de fecha')
  ok(cal.proximos.every(r => +r.hasta >= +hoy && +r.desde <= fin), 'Todos los próximos tocan los 24 meses por delante de hoy')
  ok(cal.proximos.length >= 2 && new Set(cal.proximos.map(r => r.planeta)).size >= 2, 'En 24 meses salen retornos de más de un planeta', cal.proximos.map(r => r.planeta).join(', '))
  let mal = []
  for (const res of cal.resumenes) {
    const p = res.natal.planeta
    if (res.anterior && !(+res.anterior.hasta < +hoy)) mal.push(`${p}: el anterior no terminó antes de hoy`)
    if (res.siguiente && !(+res.siguiente.desde > +hoy)) mal.push(`${p}: el siguiente no empieza después de hoy`)
    if (res.enCurso && C.situacionDe(res.enCurso, hoy) !== 'en-curso') mal.push(`${p}: el que está en curso no contiene hoy`)
    if (res.anterior && res.siguiente && !(+res.anterior.hasta < +res.siguiente.desde)) mal.push(`${p}: el anterior y el siguiente se solapan`)
  }
  ok(mal.length === 0, 'El anterior termina antes de hoy, el siguiente empieza después y el que está en curso contiene hoy', mal.join(' | '))
  // Si hoy cae en mitad de un retorno, el resumen lo marca «en curso»
  const nV = C.natalDe('Venus', f)
  const rV = C.retornosEntre(nV, new Date(Date.UTC(2020, 0, 1)), new Date(Date.UTC(2024, 0, 1)))[2]
  const enMedio = new Date(+rV.pases[0].fecha)
  const res = C.resumenDe(nV, enMedio)
  ok(res.enCurso && Math.abs(+res.enCurso.pases[0].fecha - +rV.pases[0].fecha) < 120000, 'En el instante exacto de un cruce, ese retorno figura «en curso»', iso(enMedio))
  ok(C.situacionDe(rV, new Date(+rV.desde - DIA)) === 'proximo' && C.situacionDe(rV, new Date(+rV.hasta + DIA)) === 'pasado', 'Un día antes es «próximo» y un día después, «pasado»')
  // Fechas inválidas
  const malas = ['', 'abc', '1990-13-01', '2023-02-30', '1990-6-15', '1990/06/15', '9999-99-99']
  ok(malas.every(m => C.calendarioDe(m, hoy) === null && C.natalDe('Venus', m) === null), 'Las fechas inválidas se rechazan', malas.join(' | '))
  // Un día en que un planeta cambia de signo se avisa
  let dudoso = null
  for (let t = Date.UTC(1990, 0, 1); t < Date.UTC(1991, 0, 1) && !dudoso; t += DIA) { const n = C.natalDe('Venus', iso(new Date(t))); if (n.signoDudoso) dudoso = n }
  ok(dudoso && dudoso.signoDudoso[0] !== dudoso.signoDudoso[1], 'El día en que Venus cambia de signo se detecta (signo dudoso)', dudoso ? dudoso.signoDudoso.join(' → ') : 'no encontrado')
}

console.log('\n── Textos (reflexión, nunca predicción) ──')
{
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás|vivirás)\b/i
  const planetas = Object.entries(C.TEXTO_PLANETA)
  ok(planetas.length === 3 && planetas.every(([p, t]) => t.includes(p) || t.includes('Venus') || t.includes('Júpiter') || t.includes('Marte')), 'Un texto por planeta')
  ok(C.TEXTO_PLANETA.Venus.includes('Venus') && C.TEXTO_PLANETA.Marte.includes('Marte') && C.TEXTO_PLANETA['Júpiter'].includes('Júpiter'), 'Cada texto habla de su planeta')
  ok(Object.values(C.TEXTO_PLANETA).every(t => t.length >= 250 && t.length <= 450), 'Entre 250 y 450 caracteres cada uno', Object.values(C.TEXTO_PLANETA).map(t => t.length).join(', '))
  ok(Object.entries(C.TEXTO_RETORNO).length === 3 && Object.values(C.TEXTO_RETORNO).every(t => /no una promesa/.test(t)), 'Tres textos de retorno, cada uno aclara que no es una promesa')
  ok(C.PLANETAS.every(p => C.PREGUNTAS[p].length === 2 && C.PREGUNTAS[p].every(q => q.startsWith('¿') && q.endsWith('?'))), 'Dos preguntas por planeta')
  const todos = [...Object.values(C.TEXTO_PLANETA), ...Object.values(C.TEXTO_RETORNO), ...C.PLANETAS.flatMap(p => C.PREGUNTAS[p]), leer('src/pages/RetornosPlanetarios.tsx')]
  const malo = todos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto predice', malo ? (malo.match(PREDICCION) || [''])[0] : '')
  ok(C.TEXTO_PLANETA.Marte.includes('dos años') && C.TEXTO_PLANETA['Júpiter'].includes('doce años') && C.TEXTO_PLANETA.Venus.includes('una vez al año'), 'Los textos dicen el ritmo que se ha medido arriba')
}

console.log('\n── Enlaces, SEO y rutas ──')
{
  ok(C.PLANETAS.every(p => C.parsearSlug(C.SLUG_PLANETA[p]) === p && C.rutaDe(p) === `/retornos-planetarios/${C.SLUG_PLANETA[p]}`), 'Los 3 enlaces se escriben y se leen igual (ida y vuelta)')
  ok(C.SLUG_PLANETA['Júpiter'] === 'jupiter', 'Júpiter se escribe sin tilde')
  const malos = [undefined, '', 'Jupiter', 'jupiter/x', 'saturno', 'mercurio', 'júpiter', '../venus', 'venus-']
  ok(malos.every(m => C.parsearSlug(m) === null), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
  const rutas = C.rutasRetornos()
  ok(rutas.length === 4 && rutas[0].ruta === '/retornos-planetarios' && new Set(rutas.map(r => r.ruta)).size === 4, 'Una calculadora y 3 fichas, rutas únicas', String(rutas.length))
  const lleno = p => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70) && new Set(rutas.map(r => lleno(r.pagina))).size === 4, 'Títulos distintos y de ≤70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 200 && !/\{\d\}/.test(desc(r))), 'Descripciones completas y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(rutas.every(r => (r.pagina.titulo.match(/\{0\}/g) || []).length <= 1 && (r.pagina.descripcion.match(/\{0\}/g) || []).length <= 1), 'Cada título y descripción usa {0} una sola vez (la sustitución cambia solo la primera)')
  ok(rutas.slice(1).every((r, i) => r.pagina.vars.length === 1 && r.pagina.vars[0] === C.PLANETAS[i]), 'Cada ficha lleva su planeta')
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, textos traducidos y enlazada ──')
{
  const fuentes = ['src/lib/retornosPlanetarios.ts', 'src/pages/RetornosPlanetarios.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  ok(!/from 'react'/.test(leer('src/lib/retornosPlanetarios.ts')), 'La lógica es un módulo puro (sin React)')
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = [...Object.values(C.TEXTO_PLANETA), ...Object.values(C.TEXTO_RETORNO), ...C.PLANETAS.flatMap(p => C.PREGUNTAS[p]), ...C.PLANETAS, 'Saturno',
    C.SEO_RETORNOS.titulo, C.SEO_RETORNOS.descripcion, C.seoDePlaneta('Venus').titulo, C.seoDePlaneta('Venus').descripcion]
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 30)}`)
  ok(faltan.length === 0, 'Los textos de planetas, retornos, preguntas, nombres y SEO están traducidos a los cinco idiomas', faltan.slice(0, 3).join(' | '))
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/RetornosPlanetarios')") && app.includes('path="/retornos-planetarios"') && app.includes('path="/retornos-planetarios/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/RetornosPlanetarios.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  ok(!/'es-ES'/.test(pagina) && pagina.includes('localeActual()'), 'Las fechas y los números usan el idioma elegido, no «es-ES» fijo')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/retornos-planetarios'") && trad.includes("foto: '/fotos/retornos-planetarios.webp'") && /id: 'retornos-planetarios'.*etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/retornos-planetarios.webp')) && fs.statSync(path.join(RAIZ, 'public/fotos/retornos-planetarios.webp')).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'suicide_chewbacca'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/retornos-planetarios'"), 'No exige Premium (es gratis)')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/retornos-planetarios</loc>') && sitemap.includes('/retornos-planetarios/jupiter</loc>') && sitemap.includes('/retornos-planetarios/venus</loc>') && sitemap.includes('/retornos-planetarios/marte</loc>'), 'public/sitemap.xml incluye la herramienta y sus fichas')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
