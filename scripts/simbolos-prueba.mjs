#!/usr/bin/env node
// scripts/simbolos-prueba.mjs
// ============================================================
// Verifica el «Diccionario universal de símbolos» (/simbolos y /simbolos/:slug) sin navegador:
//   · Datos: 31 símbolos con slug único y sin tildes, categoría válida, icono, tres ideas, tradición con culturas concretas y una
//     reflexión en forma de invitación a pensar (nunca predicción, diagnóstico ni consejo médico).
//   · Búsqueda: por nombre, idea o categoría, sin tildes ni mayúsculas; con textos traducidos se busca en el idioma elegido.
//   · Relacionados: misma categoría, sin repetirse y sin incluir el propio símbolo.
//   · Todo lo que se muestra (nombre, ideas, tradición, reflexión, categorías y SEO) está en los cinco idiomas.
//   · SEO, rutas dinámicas, sitemap, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy y módulo puro (sin IA ni red).
// Uso: node scripts/simbolos-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'simbolos-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/simbolos'; export { PAGINAS } from './src/lib/seoPaginas'; export { rutasDinamicas } from './src/lib/rutasDinamicas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const S = C.SIMBOLOS
const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

console.log('── Datos ──')
{
  ok(S.length === 31, 'Hay 31 símbolos', String(S.length))
  ok(new Set(S.map(s => s.slug)).size === S.length, 'Los slug son únicos')
  ok(S.every(s => /^[a-z]+(-[a-z]+)*$/.test(s.slug)), 'Los slug son minúsculas, sin tildes ni espacios')
  ok(S.every(s => C.CATEGORIAS.includes(s.categoria)), 'Todas las categorías son válidas')
  ok(C.CATEGORIAS.every(c => S.filter(s => s.categoria === c).length >= 5), 'Cada categoría tiene al menos 5 símbolos', C.CATEGORIAS.map(c => `${c} ${S.filter(s => s.categoria === c).length}`).join(', '))
  ok(S.every(s => s.icono && s.nombre && s.palabras.split(/,| y | e /).length >= 3), 'Cada ficha tiene icono, nombre y tres ideas')
  ok(S.every(s => s.tradicion.length >= 90 && s.tradicion.length <= 400), 'Las tradiciones tienen entre 90 y 400 caracteres')
  ok(S.every(s => /^Puede invitarte a /.test(s.reflexion) && s.reflexion.endsWith('.')), 'Cada reflexión empieza con «Puede invitarte a…» (invitación, no afirmación)')
  ok(new Set(S.map(s => s.tradicion)).size === S.length && new Set(S.map(s => s.reflexion)).size === S.length, 'No hay textos repetidos entre fichas')
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|te traicionar|heredarás|tendrás un|encontrarás a|te curar|curará|diagnóstic)/i
  const todos = S.map(s => [s.palabras, s.tradicion, s.reflexion].join(' ')).join(' ') + C.TEXTO_NOTA
  ok(!PREDICCION.test(todos), 'Ningún texto predice ni diagnostica')
  ok(/no una definición cerrada ni una predicción/.test(C.TEXTO_NOTA), 'La nota avisa de que los significados cambian y no son predicción')
  ok(S.every(s => /[A-ZÁÉÍÓÚ][a-záéíóúñ]+/.test(s.tradicion) && /(antigu|mitolog|tradici|cultur|Roma|Egipto|Grecia|griego|budism|hinduism|Jung|cábala|alquimia|cristian|Mesoam|egipci|Egipto|catedral|Minotauro)/i.test(s.tradicion)), 'Cada tradición cita una cultura, época o tradición concreta')
}

console.log('\n── Búsqueda ──')
{
  const n = (q, c = null, t) => C.buscar(q, c, t).map(s => s.slug)
  ok(n('').length === S.length && n('   ').length === S.length, 'Sin consulta salen todos')
  ok(n('serpiente').includes('serpiente') && n('SERPIENTE').includes('serpiente'), 'Encuentra por nombre, sin importar mayúsculas')
  ok(n('buho').includes('buho') && n('búho').includes('buho'), 'Encuentra «búho» con y sin tilde')
  ok(n('arbol').includes('arbol') && n('arbol').includes('arbol-de-la-vida'), 'Encuentra «árbol» sin tilde (dos fichas)')
  ok(n('animales').length === S.filter(s => s.categoria === 'Animales').length, 'Buscar la categoría trae sus símbolos')
  ok(n('proteccion').includes('ojo') && n('proteccion').includes('gato'), 'Busca también por idea asociada («protección»)')
  ok(n('agua', 'Animales').length === 0 || n('agua', 'Animales').every(s => S.find(x => x.slug === s).categoria === 'Animales'), 'El filtro de categoría se respeta')
  ok(n('zzzz').length === 0, 'Una consulta sin sentido no devuelve nada')
  const tr = { Serpiente: 'Snake', Animales: 'Animals', 'Renovación, transformación y sabiduría': 'Renewal, transformation and wisdom' }
  ok(n('snake', null, x => tr[x] ?? x).includes('serpiente') && n('renewal', null, x => tr[x] ?? x).includes('serpiente'), 'Con textos traducidos se busca en el idioma elegido')
}

console.log('\n── Relacionados ──')
{
  let bien = 0
  for (const s of S) {
    const r = C.relacionados(s)
    if (r.length === 4 && r.every(x => x.categoria === s.categoria && x.slug !== s.slug) && new Set(r.map(x => x.slug)).size === r.length) bien++
  }
  ok(bien === S.length, 'Cada símbolo tiene 4 relacionados distintos de su categoría y sin sí mismo', `${bien}/${S.length}`)
  ok(C.simboloPorSlug('lobo')?.nombre === 'Lobo' && C.simboloPorSlug('no-existe') === null && C.simboloPorSlug(undefined) === null, 'simboloPorSlug devuelve la ficha o null')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([
    ...S.flatMap(s => [s.nombre, s.palabras, s.tradicion, s.reflexion]), ...C.CATEGORIAS, C.TEXTO_NOTA,
    'Diccionario de símbolos', 'Diccionario universal de símbolos', 'Todos los símbolos', 'Categorías', 'Buscar un símbolo', 'Otros símbolos parecidos', 'Ver todos los símbolos',
    'En la historia y las culturas', 'Como símbolo para reflexionar', 'Busca un animal, un objeto o una idea', 'Simbolismo · Animales, objetos y formas',
    C.SEO_SIMBOLOS.titulo, C.SEO_SIMBOLOS.descripcion, '{0}: significado simbólico y cultural',
    'Qué ha significado {0} en distintas culturas y qué invita a pensar como símbolo: historia, tradición y reflexión personal. Gratis y sin registrarte.',
  ])
  const pag = leer('src/pages/Simbolos.tsx')
  for (const m of pag.matchAll(/No encontramos ese símbolo\.[^'`<]*/g)) claves.add(m[0].trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fichas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const rutas = C.rutasSimbolos()
  ok(rutas.length === 32 && rutas[0].ruta === '/simbolos', 'rutasSimbolos: el buscador y una ficha por símbolo', String(rutas.length))
  const largos = rutas.filter(r => {
    const vars = r.pagina.vars ?? []
    const t = r.pagina.titulo.replace('{0}', vars[0] ?? '') + ' · Semitua'
    const d = r.pagina.descripcion.replace('{0}', vars[0] ?? '')
    return t.length > 70 || d.length < 80 || d.length > 200
  })
  ok(largos.length === 0, 'SEO: títulos de ≤70 caracteres con «· Semitua» y descripciones de 80 a 200', largos.map(r => r.ruta).join(', '))
  ok(rutas.every(r => (r.pagina.titulo.match(/\{0\}/g) ?? []).length === (r.pagina.vars ? 1 : 0)), 'Cada título lleva {0} solo si tiene variable')
  ok(C.rutasDinamicas().filter(r => r.ruta.startsWith('/simbolos')).length === 32, 'rutasDinamicas incluye las 32 rutas')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Simbolos')") && app.includes('path="/simbolos"') && app.includes('path="/simbolos/:slug"'), 'App.tsx carga la página de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'simbolos', foto: '\/fotos\/simbolos\.webp'.*ruta: '\/simbolos', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/simbolos.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'jack5parrow'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/simbolos"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/simbolos</loc>') && sitemap.includes('/simbolos/serpiente</loc>') && sitemap.includes('/simbolos/arbol-de-la-vida</loc>'), 'public/sitemap.xml incluye el buscador y las fichas')
  const modulo = leer('src/lib/simbolos.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/Simbolos.tsx')
  ok(!/llamarGemini|fetch\(/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
