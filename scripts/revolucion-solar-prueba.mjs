#!/usr/bin/env node
// scripts/revolucion-solar-prueba.mjs
// ============================================================
// Verifica «Revolución solar» (/revolucion-solar) sin navegador:
//   · La carta para un instante (calcularCartaEnInstante) es idéntica a la carta natal de siempre con los 12 nacimientos de
//     scripts/carta-natal-referencia.json (Swiss Ephemeris): mismas longitudes, ascendente, medio cielo y casas.
//   · Geometría de la revolución en 12 nacimientos × varios años: el Sol está en su longitud natal (<0,001°), el instante cae a un día
//     del cumpleaños y entre dos revoluciones pasan 365 o 366 días (±1 hora).
//   · Otra manera de buscar: un barrido cada 12 horas encuentra el mismo cruce del Sol (±1 minuto).
//   · La carta de la revolución: 12 casas crecientes, el Sol cae donde dicen las casas, el ascendente cambia con el lugar y la casa natal
//     del ascendente es la de las cúspides natales; sin hora no hay ascendente ni casas y el instante es «aproximado».
//   · Aspectos con la carta natal dentro del orbe, ordenados y sin duplicados; años disponibles y años inválidos rechazados.
//   · La lectura con IA recibe solo posiciones (ni nombre, fecha ni lugar), usa Lite, no usa caché y no predice.
//   · Enlaces: ruta lazy, SEO, Tradiciones (foto y GRATIS), crédito en Landing y sitemap.
// Uso: node scripts/revolucion-solar-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'revolucion-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/revolucionSolar'; export * from './src/lib/cartaNatalReal'; export { longitud, normalizar } from './src/lib/efemerides'; export { PAGINAS } from './src/lib/seoPaginas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

const DIA = 86_400_000
const dif = (a, b) => { const d = C.normalizar(a - b); return d > 180 ? d - 360 : d }
const casos = JSON.parse(leer('scripts/carta-natal-referencia.json')).casos
const lugarDe = c => ({ latitud: c.latitud, longitud: c.longitud, zona: c.zona })
const natalDe = c => C.calcularCarta({ fecha: c.fecha, hora: c.hora, zona: c.zona, latitud: c.latitud, longitud: c.longitud })

console.log('── La carta para un instante es la carta natal de siempre ──')
{
  let peor = 0, distintas = 0
  for (const c of casos) {
    const a = natalDe(c)
    const b = C.calcularCartaEnInstante(a.instante, lugarDe(c), true)
    for (const p of a.puntos) peor = Math.max(peor, Math.abs(dif(p.longitud, b.puntos.find(x => x.id === p.id).longitud)))
    peor = Math.max(peor, Math.abs(dif(a.ascendente.longitud, b.ascendente.longitud)), Math.abs(dif(a.medioCielo.longitud, b.medioCielo.longitud)))
    for (let i = 0; i < 12; i++) peor = Math.max(peor, Math.abs(dif(a.casas[i], b.casas[i])))
    if (a.datos.fecha !== b.datos.fecha || a.datos.hora !== b.datos.hora) distintas++
  }
  ok(peor < 1e-9, `Posiciones, ascendente, medio cielo y 12 cúspides idénticos en ${casos.length} nacimientos`, `${peor.toExponential(2)}°`)
  ok(distintas === 0, 'La fecha y la hora locales se recuperan del instante', String(distintas))
  const referencia = casos.map(c => Math.abs(dif(natalDe(c).ascendente.longitud, c.ascendente)))
  ok(Math.max(...referencia) < 0.05, 'El ascendente natal sigue coincidiendo con Swiss Ephemeris', `${Math.max(...referencia).toFixed(3)}°`)
}

console.log('\n── Geometría de la revolución ──')
{
  let peorSol = 0, peorDia = 0, peorAnio = 0, total = 0
  const hoy = new Date(Date.UTC(2026, 11, 19))
  for (const c of casos) {
    const natal = natalDe(c)
    const nac = Number(c.fecha.slice(0, 4))
    let anterior = null
    for (const anio of [nac + 1, nac + 18, 2020, 2024, 2025, 2026, 2027]) {
      if (anio <= nac) continue
      const r = C.calcularRevolucion(natal, anio, lugarDe(c))
      if (!r) { peorSol = 99; continue }
      total++
      peorSol = Math.max(peorSol, C.errorDelSol(natal, r))
      // El cumpleaños astrológico cae a un día del cumpleaños del calendario
      const cumple = Date.UTC(anio, Number(c.fecha.slice(5, 7)) - 1, Number(c.fecha.slice(8, 10)), 12)
      peorDia = Math.max(peorDia, Math.abs(r.instante.getTime() - cumple) / DIA)
      if (r.edad !== anio - nac) peorSol = 99
      if (anterior && anterior.anio === anio - 1) peorAnio = Math.max(peorAnio, Math.abs((r.instante - anterior.instante) / DIA - 365.2422))
      anterior = r
    }
  }
  ok(peorSol < 0.001, `En ${total} revoluciones el Sol está en su longitud natal`, `${peorSol.toFixed(5)}°`)
  ok(peorDia <= 2.3, 'El instante cae a menos de ~2 días del cumpleaños del calendario', `${peorDia.toFixed(2)} días`)
  ok(peorAnio < 0.02, 'Entre dos revoluciones seguidas pasa un año trópico (365,2422 días ±30 min)', `${(peorAnio * 24 * 60).toFixed(1)} min de desvío`)

  // Otra manera de buscar: barrido cada 12 horas del Sol respecto a su longitud natal
  let peorBarrido = 0, comprobados = 0
  for (const c of casos.slice(0, 8)) {
    const natal = natalDe(c)
    const objetivo = C.longitud('Sol', natal.instante)
    const anio = 2027
    const r = C.calcularRevolucion(natal, anio, lugarDe(c))
    let t = Date.UTC(anio, 0, 1), cruce = null
    while (t < Date.UTC(anio + 1, 0, 1)) {
      if (dif(C.longitud('Sol', new Date(t)), objetivo) < 0 && dif(C.longitud('Sol', new Date(t + DIA / 2)), objetivo) >= 0) { cruce = t; break }
      t += DIA / 2
    }
    if (cruce === null) { peorBarrido = 99; continue }
    let a = cruce, b = cruce + DIA / 2
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (dif(C.longitud('Sol', new Date(m)), objetivo) < 0) a = m; else b = m }
    peorBarrido = Math.max(peorBarrido, Math.abs(a - r.instante.getTime()) / 60000)
    comprobados++
  }
  ok(peorBarrido < 1 && comprobados === 8, 'Un barrido independiente cada 12 horas encuentra el mismo instante (±1 min)', `${peorBarrido.toFixed(3)} min en ${comprobados}`)

  const natal = natalDe(casos[0])
  ok(C.calcularRevolucion(natal, Number(casos[0].fecha.slice(0, 4)), lugarDe(casos[0])) === null, 'El año de nacimiento no tiene revolución (todavía no hay cumpleaños)')
  ok([0, -3, 2.5, NaN, Number(casos[0].fecha.slice(0, 4)) + 131, 99999].every(a => C.calcularRevolucion(natal, a, lugarDe(casos[0])) === null), 'Los años inválidos se rechazan')
}

console.log('\n── La carta de la revolución ──')
{
  const c = casos[0]
  const natal = natalDe(c)
  const madrid = { latitud: 40.4168, longitud: -3.7038, zona: 'Europe/Madrid' }
  const tokio = { latitud: 35.68, longitud: 139.69, zona: 'Asia/Tokyo' }
  const a = C.calcularRevolucion(natal, 2027, madrid)
  const b = C.calcularRevolucion(natal, 2027, tokio)
  ok(a.instante.getTime() === b.instante.getTime(), 'El instante del retorno es el mismo en cualquier lugar')
  ok(Math.abs(dif(a.carta.ascendente.longitud, b.carta.ascendente.longitud)) > 1, 'El ascendente cambia con el lugar donde se levanta')
  ok(a.carta.puntos.every((p, i) => Math.abs(dif(p.longitud, b.carta.puntos[i].longitud)) < 1e-9), 'Los planetas son los mismos en los dos lugares (el instante es único)')
  ok(a.carta.casas.length === 12 && a.carta.casas.every((x, i, v) => i === 0 || Math.abs(dif(x, v[i - 1]) - 30) < 60 && dif(x, v[i - 1]) > 0), 'Hay 12 cúspides que crecen una tras otra')
  const sol = a.planetas.find(p => p.id === 'Sol')
  ok(sol.casaRevolucion === C.casaDe(a.carta.puntos.find(p => p.id === 'Sol').longitud, a.carta.casas), 'El Sol cae en la casa que dicen las cúspides de la revolución')
  ok(a.planetas.every(p => p.casaNatal >= 1 && p.casaNatal <= 12 && p.casaRevolucion >= 1 && p.casaRevolucion <= 12), 'Cada planeta tiene casa de la revolución y casa natal (1–12)')
  ok(a.casaNatalDelAscendente === C.casaDe(a.carta.ascendente.longitud, natal.casas), 'La casa natal del ascendente sale de las cúspides natales')
  ok(a.planetas.length === 11 && a.planetas.some(p => p.id === 'Nodo Norte'), 'Salen los 10 astros y el nodo lunar')

  const sinHora = C.calcularCarta({ fecha: c.fecha, hora: null, zona: c.zona, latitud: c.latitud, longitud: c.longitud })
  const s = C.calcularRevolucion(sinHora, 2027, madrid)
  ok(s.aproximada && s.ascendente === null && s.medioCielo === null && s.carta.casas === null && s.casaNatalDelAscendente === null, 'Sin hora de nacimiento el instante es aproximado y no hay ascendente ni casas')
  ok(s.planetas.every(p => p.casaRevolucion === null && p.casaNatal === null) && s.planetas.length === 11, 'Sin hora los planetas salen sin casa')
  ok(!a.aproximada, 'Con hora de nacimiento la revolución no es aproximada')
  const instanteAprox = Math.abs(s.instante - a.instante) / DIA
  ok(instanteAprox < 1, 'El instante sin hora difiere menos de un día del real', `${instanteAprox.toFixed(2)} días`)

  const aspectos = a.aspectos
  ok(aspectos.length <= 12 && aspectos.every((x, i, v) => i === 0 || v[i - 1].orbe <= x.orbe), 'Los aspectos están ordenados por orbe y son como mucho 12')
  ok(aspectos.every(x => x.orbe <= (x.tipo === 'sextil' ? 2 : 3) + 1e-9 && x.orbe >= 0), 'Todos están dentro del orbe (3°, 2° los sextiles)')
  const claves = aspectos.map(x => `${x.revolucion}|${x.natal}|${x.tipo}`)
  ok(new Set(claves).size === claves.length, 'No hay aspectos repetidos')
  const todos = []
  for (const cc of casos) for (const anio of [2025, 2026, 2027]) todos.push(...C.calcularRevolucion(natalDe(cc), anio, lugarDe(cc)).aspectos)
  ok(todos.length > 20 && todos.every(x => ['conjuncion', 'sextil', 'cuadratura', 'trigono', 'oposicion'].includes(x.tipo)), 'En 36 revoluciones salen aspectos con tipos válidos', String(todos.length))

  const hoy = new Date(Date.UTC(2026, 11, 19))
  const anios = C.aniosDisponibles(natal, hoy)
  ok(anios.length === 7 && anios.every((x, i) => i === 0 || x === anios[i - 1] + 1) && anios[0] > Number(c.fecha.slice(0, 4)), '7 años seguidos desde el cumpleaños pasado', anios.join(' '))
  const prox = C.anioProximo(natal, hoy)
  const r = C.calcularRevolucion(natal, prox, lugarDe(c))
  ok(r.instante > hoy && C.calcularRevolucion(natal, prox - 1, lugarDe(c)).instante <= hoy, 'El «próximo» año es el primero cuyo cumpleaños astrológico aún no ha llegado', String(prox))
  ok(C.areaDeCasa(1).includes('Personalidad') && C.areaDeCasa(10).includes('Carrera') && C.areaDeCasa(13) === '', 'Las áreas de las casas se leen del motor de la carta natal')
}

console.log('\n── Lectura con IA, privacidad y textos ──')
{
  const pagina = leer('src/pages/RevolucionSolar.tsx')
  ok(pagina.includes('llamarGemini') && pagina.includes('usarLite: true') && !/cacheable\s*:/.test(pagina.replace(/\/\/.*$/gm, '')), 'La lectura usa Lite y no usa caché (el prompt depende de una persona concreta)')
  const prompt = pagina.slice(pagina.indexOf('const prompt = ['), pagina.indexOf("].join('\\n')", pagina.indexOf('const prompt = [')))
  ok(prompt.startsWith('const prompt = [\n      \'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.\''), 'El prompt empieza con la frase de siempre y se construye con join')
  ok(!/natal\.datos|carta\.datos|nombre|\.fecha|\.zona|latitud|longitud|nacimiento|ciudad/i.test(prompt.replace(/datos ya están|Posiciones|de nacimiento/g, '')), 'El prompt no lleva nombre, fecha, lugar ni coordenadas (solo posiciones)')
  ok(/no hagas predicciones/.test(prompt) && /sin consejos tajantes/.test(prompt), 'El prompt pide reflexión y prohíbe predecir')
  ok(pagina.includes('AvisoFalloIA') && pagina.includes('result.error') === false && pagina.includes('r.error'), 'Un fallo de IA se muestra con AvisoFalloIA y el error ya redactado')
  const visible = pagina.replace(/const prompt[\s\S]*?\]\.join\('\\n'\)/, '')
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|te traicionar|heredarás|tendrás un|encontrarás a)\b/i
  ok(!PREDICCION.test(visible), 'Ningún texto de la pantalla predice')
  ok(/tradición para reflexionar, no una predicción/.test(pagina) && /no una predicción/.test(pagina), 'La pantalla avisa de que es reflexión, no predicción')
  ok(!/'es-ES'/.test(pagina) && pagina.includes('localeActual()'), 'Las fechas usan el idioma elegido, no «es-ES» fijo')
  ok(pagina.includes('GeoNames (CC BY 4.0)') && pagina.includes('SelectorCiudad'), 'Usa el selector de lugares y mantiene la atribución a GeoNames')
  ok(!/<style|style=\{\{[^}]*bg-black/.test(pagina), 'Sin CSS dentro del JSX')
  const modulo = leer('src/lib/revolucionSolar.ts')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo.replace(/\/\/.*$/gm, '')), 'La lógica es un módulo puro: sin React, IA ni red')

  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = [
    'Revolución solar', 'Tu carta del cumpleaños astrológico', 'Calcular mi revolución solar', 'Cambiar mis datos', 'Año', 'El foco de tu año',
    'Planetas de tu revolución', 'Tu revolución frente a tu carta natal', 'Lectura de tu año', 'Generar la lectura de mi año',
    'Casa {0} de la revolución', 'Casa {0} de tu carta natal', 'En mi lugar de nacimiento', 'Donde estaré en mi cumpleaños', '¿Dónde levantamos tu carta?',
    'Mi Revolución Solar {0}', 'El ascendente de tu revolución cae en tu casa {0} natal: {1}.', 'Tu revolución solar de {0}',
    'El Sol vuelve a su posición natal en ese instante: empieza tu año astrológico número {0}.',
    'Elige la ciudad donde estarás en tu cumpleaños.', 'No pudimos calcular esa revolución solar. Prueba con otro año.',
    'Ningún planeta lento ni la Luna hacen un aspecto cercano a tu carta natal este año.',
    'Bernd Dittrich', 'Astrología · Tu cumpleaños astrológico', 'Revolución solar: tu carta del cumpleaños',
    PAG().descripcion,
  ]
  function PAG() { return C.PAGINAS['/revolucion-solar'] ?? { descripcion: '' } }
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, 'Los textos de la pantalla y el SEO están en los cinco idiomas', faltan.slice(0, 4).join(' | '))
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/RevolucionSolar')") && app.includes('path="/revolucion-solar"'), 'App.tsx la carga de forma perezosa')
  const seo = C.PAGINAS['/revolucion-solar']
  ok(seo && (seo.titulo + ' · Semitua').length <= 70 && seo.descripcion.length >= 80 && seo.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', seo ? `${(seo.titulo + ' · Semitua').length} / ${seo.descripcion.length}` : 'falta')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'revolucion-solar', foto: '\/fotos\/revolucion-solar\.webp'.*ruta: '\/revolucion-solar', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/revolucion-solar.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'hdbernd'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/revolucion-solar'"), 'No está en RUTAS_PREMIUM (la calculadora es gratis; la lectura usa el cupo diario)')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/revolucion-solar</loc>'), 'public/sitemap.xml incluye la herramienta')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
