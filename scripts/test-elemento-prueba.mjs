#!/usr/bin/env node
// scripts/test-elemento-prueba.mjs
// ============================================================
// Verifica el «Test del elemento» (/test-del-elemento) sin navegador:
//   · Estructura: 8 preguntas con 4 respuestas, una por elemento, y el orden de los elementos cambia (ninguna posición favorece a uno).
//   · Puntuación exhaustiva: con las 4^8 = 65 536 combinaciones posibles, el principal tiene siempre el máximo de respuestas, las
//     cuentas suman 8, el secundario es el segundo (o null si todas fueron de un elemento), los empates los gana el elemento elegido
//     antes y cada elemento sale principal exactamente 16 384 veces (el test es imparcial). Se compara con otra implementación.
//   · Entradas inválidas (faltan respuestas, posición 4, decimales, NaN) dan null.
//   · Las cuatro fichas están completas, con el signo y el palo que la tradición les asigna (12 signos sin repetir, 4 palos).
//   · Todo lo que se muestra está traducido a los cinco idiomas y el inglés no deja palabras en español.
//   · Sin IA ni red, sin predicción, diagnóstico ni promesas de salud, y enlazado: ruta, Tradiciones, foto, créditos, SEO y sitemap.
// Uso: node scripts/test-elemento-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'elemento-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/testElemento'; export { rutasDinamicas } from './src/lib/rutasDinamicas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const T = await import(pathToFileURL(salida).href)
const ELEM = ['fuego', 'tierra', 'aire', 'agua']

// ── Estructura ─────────────────────────────────────────────
{
  ok(T.PREGUNTAS.length === 8 && T.NUM_PREGUNTAS === 8, 'Hay 8 preguntas')
  ok(T.PREGUNTAS.every(p => p.respuestas.length === 4 && ELEM.every(e => p.respuestas.filter(r => r.elemento === e).length === 1)), 'Cada pregunta tiene 4 respuestas, una por elemento')
  ok(new Set(T.PREGUNTAS.map(p => p.texto)).size === 8 && new Set(T.PREGUNTAS.flatMap(p => p.respuestas.map(r => r.texto))).size === 32, 'Ninguna pregunta ni respuesta se repite')
  // Posición de cada elemento en cada pregunta: ninguno debe ir siempre en la misma
  const posiciones = e => T.PREGUNTAS.map(p => p.respuestas.findIndex(r => r.elemento === e))
  ok(ELEM.every(e => new Set(posiciones(e)).size >= 3), 'Cada elemento cambia de posición entre preguntas (al menos 3 posiciones distintas)')
  ok([0, 1, 2, 3].every(i => ELEM.every(e => posiciones(e)[i] !== undefined)) && [0, 1, 2, 3].every(pos => ELEM.reduce((a, e) => a + posiciones(e).filter(x => x === pos).length, 0) === 8), 'Cada posición (1.ª a 4.ª) se usa 8 veces en total')
  ok(T.PREGUNTAS.every(p => p.texto.length <= 90 && p.respuestas.every(r => r.texto.length <= 90)), 'Los textos caben en una pantalla de móvil (≤ 90 caracteres)')
}

// ── Puntuación exhaustiva ──────────────────────────────────
{
  // Otra implementación: cuentas y orden de primera aparición escritos de otra forma
  const referencia = ia => {
    const elegidos = ia.map((i, q) => T.PREGUNTAS[q].respuestas[i].elemento)
    const cuenta = Object.fromEntries(ELEM.map(e => [e, elegidos.filter(x => x === e).length]))
    const primera = Object.fromEntries(ELEM.map(e => [e, elegidos.indexOf(e)]))
    const orden = ELEM.filter(e => cuenta[e] > 0).sort((a, b) => cuenta[b] - cuenta[a] || primera[a] - primera[b])
    return { cuenta, principal: orden[0], secundario: orden[1] ?? null }
  }
  let total = 0, malos = 0, sumaMal = 0, maxMal = 0, secMal = 0, empates = 0, todasIguales = 0
  const comoPrincipal = { fuego: 0, tierra: 0, aire: 0, agua: 0 }
  const ia = new Array(8).fill(0)
  for (let n = 0; n < 4 ** 8; n++) {
    let x = n
    for (let q = 0; q < 8; q++) { ia[q] = x & 3; x >>= 2 }
    const r = T.puntuar(ia)
    const ref = referencia(ia)
    total++
    if (r.principal !== ref.principal || r.secundario !== ref.secundario || ELEM.some(e => r.conteo[e] !== ref.cuenta[e])) malos++
    if (ELEM.reduce((a, e) => a + r.conteo[e], 0) !== 8) sumaMal++
    if (r.conteo[r.principal] !== Math.max(...ELEM.map(e => r.conteo[e]))) maxMal++
    if (r.secundario !== null && (r.secundario === r.principal || r.conteo[r.secundario] > r.conteo[r.principal] || ELEM.some(e => e !== r.principal && e !== r.secundario && r.conteo[e] > r.conteo[r.secundario]))) secMal++
    if (ELEM.filter(e => r.conteo[e] === r.conteo[r.principal]).length > 1) empates++
    if (r.conteo[r.principal] === 8) { todasIguales++; if (r.secundario !== null) secMal++ }
    comoPrincipal[r.principal]++
  }
  ok(total === 65536, 'Se recorren las 65 536 combinaciones')
  ok(malos === 0, 'Principal, secundario y cuentas coinciden con la otra implementación en todas', String(malos))
  ok(sumaMal === 0, 'Las cuentas suman siempre 8')
  ok(maxMal === 0, 'El principal siempre tiene el máximo de respuestas')
  ok(secMal === 0, 'El secundario es siempre el segundo, distinto del principal, y es null solo cuando las 8 respuestas son del mismo elemento')
  ok(todasIguales === 4 * 1 && true, 'Ocho respuestas del mismo elemento solo se dan de 1 forma por elemento', String(todasIguales))
  ok(empates > 0, 'Hay empates y se resuelven (sin quedarse sin resultado)', `${empates} combinaciones`)
  ok(ELEM.every(e => comoPrincipal[e] === 16384), 'Cada elemento sale principal exactamente 16 384 veces: el test es imparcial', JSON.stringify(comoPrincipal))

  // Casos escritos a mano. Elige para cada pregunta la posición del elemento que se quiere
  const pos = (q, e) => T.PREGUNTAS[q].respuestas.findIndex(r => r.elemento === e)
  const de = lista => lista.map((e, q) => pos(q, e))
  const f = 'fuego', t = 'tierra', a = 'aire', g = 'agua'
  let r = T.puntuar(de([f, f, f, f, f, f, f, f]))
  ok(r.principal === 'fuego' && r.secundario === null && r.conteo.fuego === 8, 'Todo Fuego: principal Fuego y sin secundario')
  r = T.puntuar(de([g, g, g, g, a, a, t, f]))
  ok(r.principal === 'agua' && r.secundario === 'aire', 'Agua 4, Aire 2: principal Agua y secundario Aire')
  r = T.puntuar(de([t, a, a, t, f, g, f, g]))
  ok(r.principal === 'tierra' && r.secundario === 'aire', 'Empate a 2 entre los cuatro: gana quien se eligió antes (Tierra, luego Aire)')
  r = T.puntuar(de([a, t, t, a, g, g, f, f]))
  ok(r.principal === 'aire' && r.secundario === 'tierra', 'Empate a 2: el orden de elección decide (Aire antes que Tierra)')
  r = T.puntuar(de([f, g, g, f, f, g, t, a]))
  ok(r.principal === 'fuego' && r.secundario === 'agua', 'Empate a 3 entre Fuego y Agua: gana Fuego, que se eligió antes')
}

// ── Entradas inválidas ─────────────────────────────────────
{
  ok(T.puntuar([]) === null && T.puntuar([0, 0, 0]) === null, 'Faltan respuestas → null')
  ok(T.puntuar([0, 0, 0, 0, 0, 0, 0, 0, 0]) === null, 'Sobran respuestas → null')
  ok(T.puntuar([0, 0, 0, 0, 0, 0, 0, 4]) === null && T.puntuar([0, 0, 0, 0, 0, 0, 0, -1]) === null, 'Posición fuera de 0 a 3 → null')
  ok(T.puntuar([0, 0, 0, 0, 0, 0, 0, 1.5]) === null && T.puntuar([0, 0, 0, 0, 0, 0, 0, NaN]) === null, 'Posición decimal o NaN → null')
  ok(T.parsearElemento('fuego') === 'fuego' && T.parsearElemento('plasma') === null && T.parsearElemento(undefined) === null && T.parsearElemento('Fuego') === null, 'Los enlaces (fuego…agua) se leen y los inválidos se rechazan')
}

// ── Fichas ─────────────────────────────────────────────────
{
  const F = T.FICHAS
  ok(JSON.stringify(Object.keys(F)) === JSON.stringify(ELEM) && T.ELEMENTOS.join() === ELEM.join(), 'Hay cuatro fichas: Fuego, Tierra, Aire y Agua')
  ok(ELEM.every(e => F[e].descripcion.length >= 150 && F[e].fortalezas.length >= 3 && F[e].desafios.length >= 3 && F[e].relaciones.length >= 80 && F[e].practica.length >= 80 && F[e].afirmacion.length >= 20 && F[e].lema && F[e].emoji), 'Cada ficha está completa')
  const signos = ELEM.flatMap(e => F[e].signos)
  const DOCE = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis']
  ok(signos.length === 12 && new Set(signos).size === 12 && DOCE.every(s => signos.includes(s)), 'Los 12 signos aparecen una sola vez')
  const trigono = { fuego: ['Aries', 'Leo', 'Sagitario'], tierra: ['Tauro', 'Virgo', 'Capricornio'], aire: ['Géminis', 'Libra', 'Acuario'], agua: ['Cáncer', 'Escorpio', 'Piscis'] }
  ok(ELEM.every(e => JSON.stringify(F[e].signos) === JSON.stringify(trigono[e])), 'Cada signo está en su elemento (los cuatro trígonos)')
  ok(F.fuego.palo === 'Bastos' && F.tierra.palo === 'Oros' && F.aire.palo === 'Espadas' && F.agua.palo === 'Copas', 'Palos del tarot: Fuego Bastos, Tierra Oros, Aire Espadas, Agua Copas')
  ok(new Set(ELEM.map(e => F[e].descripcion)).size === 4 && new Set(ELEM.map(e => F[e].practica)).size === 4, 'Los textos de las fichas son distintos entre sí')
}

// ── SEO ────────────────────────────────────────────────────
{
  const rutas = T.rutasTestElemento()
  ok(rutas.length === 5 && new Set(rutas.map(x => x.ruta)).size === 5, '5 rutas únicas: el test y los 4 elementos')
  ok(rutas[0].ruta === '/test-del-elemento' && ELEM.every(e => rutas.some(x => x.ruta === `/test-del-elemento/${e}`)), 'Las rutas son /test-del-elemento y /test-del-elemento/<elemento>')
  const dicc = l => ({ ...JSON.parse(leer(`src/i18n/diccionarios/${l}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${l}/contenido.json`)) })
  const en = dicc('en')
  const rellenar = (plantilla, vars) => plantilla.replace(/\{(\d+)\}/g, (_, i) => vars[Number(i)])
  for (const { ruta, pagina } of rutas) {
    const tit = rellenar(en[pagina.titulo] ?? pagina.titulo, (pagina.vars ?? []).map(v => en[v] ?? v))
    const des = rellenar(en[pagina.descripcion] ?? pagina.descripcion, (pagina.vars ?? []).map(v => en[v] ?? v))
    ok(tit.length <= 64 && des.length >= 80 && des.length <= 200, `SEO ${ruta}: título ≤ 64 y descripción de 80 a 200 caracteres`, `${tit.length}/${des.length}`)
  }
  const dinamicas = T.rutasDinamicas().map(x => x.ruta)
  ok(rutas.every(x => dinamicas.includes(x.ruta)), 'Las 5 rutas están en rutasDinamicas (prerenderizado y sitemap)')
  ok(rutas.every(x => leer('public/sitemap.xml').includes(`${x.ruta}</loc>`)), 'Las 5 rutas están en el mapa del sitio')
}

// ── Traducciones, sin IA y enlaces ─────────────────────────
{
  const dicc = l => ({ ...JSON.parse(leer(`src/i18n/diccionarios/${l}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${l}/contenido.json`)) })
  const F = T.FICHAS
  const textos = new Set([
    ...T.PREGUNTAS.flatMap(p => [p.texto, ...p.respuestas.map(r => r.texto)]),
    ...ELEM.flatMap(e => [F[e].nombre, F[e].lema, F[e].descripcion, F[e].relaciones, F[e].practica, F[e].afirmacion, F[e].palo, ...F[e].fortalezas, ...F[e].desafios, ...F[e].signos]),
    T.SEO_TEST_ELEMENTO.titulo, T.SEO_TEST_ELEMENTO.descripcion, T.seoDeElemento('fuego').titulo, T.seoDeElemento('fuego').descripcion,
  ])
  const IGUAL = new Set(['Aries', 'Leo', 'Libra', 'Virgo', 'Piscis', 'Escorpio', 'Entusiasmo', 'Aire'])  // se escriben igual en algún idioma
  for (const l of ['en', 'pt', 'fr', 'it', 'de']) {
    const d = dicc(l)
    const faltan = [...textos].filter(x => !d[x] || (d[x] === x && !IGUAL.has(x) && !(l !== 'en' && /^[A-Z][a-zé]+$/.test(x))))
    ok(faltan.length === 0, `Todo está traducido al ${l} (${textos.size} textos)`, faltan.slice(0, 3).join(' | '))
  }
  const en = dicc('en')
  const espanol = /\b(el|la|los|las|de|que|con|para|una|por|hasta|cuando|si|y)\b/i
  const malos = [...textos].filter(x => en[x] && espanol.test(en[x]))
  ok(malos.length === 0, 'El inglés no deja palabras en español', malos.slice(0, 3).join(' | '))

  const lib = leer('src/lib/testElemento.ts'), pag = leer('src/pages/TestElemento.tsx')
  ok(!/llamarGemini|fetch\(|XMLHttpRequest|supabase|generativelanguage|https?:\/\//i.test(lib.replace(/\/\/.*$/gm, '') + pag.replace(/\/\/.*$/gm, '')), 'Sin IA ni red: no usa llamarGemini, fetch, Supabase ni enlaces externos')
  const prediccion = /\b(vas a|te curar[áa]|tu futuro|tu destino|te traer[áa] suerte|diagn[oó]stic[ao] (de|m[eé]dic)|padeces|trastorno|tienes (ansiedad|depresi))/i
  const mala = [...textos].filter(x => prediccion.test(x))
  ok(mala.length === 0, 'Ningún texto de las fichas predice, diagnostica ni promete curación', mala[0] ?? '')
  ok(/no un diagnóstico ni una predicción/.test(pag) && /no una predicción/.test(pag), 'La página dice que no es un diagnóstico ni una predicción')
  ok(/localStorage/.test(pag) && !/localStorage\.setItem\([^)]*respuestas/.test(pag), 'Solo se guarda el último resultado, no las respuestas')
  ok(/role="progressbar"/.test(pag) && /aria-pressed/.test(pag) && /focus\(\)/.test(pag), 'Accesible: barra de progreso, respuesta marcada y foco en la pregunta')

  const app = leer('src/App.tsx'), trad = leer('src/pages/Tradiciones.tsx'), land = leer('src/pages/Landing.tsx')
  ok(/path="\/test-del-elemento" element=\{<TestElemento \/>\}/.test(app) && /path="\/test-del-elemento\/:slug" element=\{<TestElemento \/>\}/.test(app) && /cargaPerezosa\(\(\) => import\('\.\/pages\/TestElemento'\)\)/.test(app), 'Rutas con carga perezosa en App.tsx')
  ok(!/RUTAS_PREMIUM[^\]]*test-del-elemento/.test(leer('src/lib/planUtils.ts')), 'No es de pago')
  const tar = trad.match(/\{ id: 'test-del-elemento'[^\n]*/)?.[0] ?? ''
  const foto = tar.match(/foto: '([^']+)'/)?.[1]
  ok(tar.includes("ruta: '/test-del-elemento'") && tar.includes("etiqueta: 'GRATIS'") && foto && fs.existsSync(path.join(RAIZ, 'public', foto)), 'Tarjeta en Tradiciones con su foto y etiqueta GRATIS', foto)
  ok(land.includes("usuario: 'adamkring'"), 'Crédito de la foto en Landing')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLO(S)`)
process.exit(fallos === 0 ? 0 : 1)
