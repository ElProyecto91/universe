#!/usr/bin/env node
// scripts/mitologias-prueba.mjs
// ============================================================
// Verifica el «Atlas de mitologías» (/mitologias y /mitologias/:slug) sin navegador:
//   · Datos: 24 figuras (6 por tradición) con slug único y sin tildes, panteón válido, icono, tres ideas, un relato que cita su fuente o
//     su tradición y una reflexión en forma de invitación a pensar (nunca predicción, creencia impuesta ni consejo médico).
//   · Búsqueda: por nombre, idea o categoría, sin tildes ni mayúsculas; con textos traducidos se busca en el idioma elegido.
//   · Relacionadas: misma tradición, sin repetirse y sin incluir la propia figura.
//   · Todo lo que se muestra (nombre, ideas, relato, reflexión, panteones y SEO) está en los cinco idiomas.
//   · SEO, rutas dinámicas, sitemap, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy y módulo puro (sin IA ni red).
// Uso: node scripts/mitologias-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'mitologias-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/mitologias'; export { PAGINAS } from './src/lib/seoPaginas'; export { rutasDinamicas } from './src/lib/rutasDinamicas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const S = C.FIGURAS
const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

console.log('── Datos ──')
{
  ok(S.length === 24, 'Hay 24 figuras', String(S.length))
  ok(new Set(S.map(s => s.slug)).size === S.length, 'Los slug son únicos')
  ok(S.every(s => /^[a-z]+(-[a-z]+)*$/.test(s.slug)), 'Los slug son minúsculas, sin tildes ni espacios')
  ok(S.every(s => C.PANTEONES.includes(s.panteon)), 'Todos los panteones son válidos')
  ok(C.PANTEONES.every(c => S.filter(s => s.panteon === c).length === 6), 'Cada tradición tiene 6 figuras', C.PANTEONES.map(c => `${c} ${S.filter(s => s.panteon === c).length}`).join(', '))
  ok(S.every(s => s.icono && s.nombre && s.palabras.split(/,| y | e /).length >= 3), 'Cada ficha tiene icono, nombre y tres ideas')
  ok(S.every(s => s.relato.length >= 90 && s.relato.length <= 400), 'Los relatos tienen entre 90 y 400 caracteres', S.filter(s => s.relato.length < 90 || s.relato.length > 400).map(s => s.slug).join(','))
  ok(S.every(s => /^Puede invitarte a /.test(s.reflexion) && s.reflexion.endsWith('.')), 'Cada reflexión empieza con «Puede invitarte a…» (invitación, no afirmación)')
  ok(new Set(S.map(s => s.relato)).size === S.length && new Set(S.map(s => s.reflexion)).size === S.length, 'No hay textos repetidos entre fichas')
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|te traicionar|heredarás|tendrás un|encontrarás a|te curar|curará|diagnóstic|debes creer|tienes que creer)/i
  const todos = S.map(s => [s.palabras, s.relato, s.reflexion].join(' ')).join(' ') + C.TEXTO_NOTA
  ok(!PREDICCION.test(todos), 'Ningún texto predice, diagnostica ni impone una creencia')
  ok(/no una creencia que debas adoptar ni una predicción/.test(C.TEXTO_NOTA) && /religiones vivas/.test(C.TEXTO_NOTA), 'La nota avisa de que los mitos cambian, de que algunas religiones siguen vivas y de que no es predicción')
  const FUENTE = /(Hesíodo|Esquilo|Edda|Grímnismál|Ramayana|Nataraja|Diwali|Vasant|Éfeso|Delfos|Eleusis|Partenón|Mímir|Bifröst|Ragnarök|Nilo|juicio de los muertos|Osiris|Isis|faraón|tradición|hinduismo|barca|Maat|Mjölnir|Escandinavia|Zeus|Hades|Persone|Atenas|dios|diosa)/i
  ok(S.every(s => FUENTE.test(s.relato)), 'Cada relato cita una fuente, un lugar, un texto o una fiesta concretos')
  ok(S.filter(s => s.panteon === 'Mitología hindú').every(s => /hinduismo|Ramayana|Diwali|Vasant|Shiva y Parvati/i.test(s.relato)), 'Las fichas hindúes se cuentan desde la tradición (hinduismo) y con respeto')
  ok(S.find(s => s.slug === 'ganesha').relato.includes('tradición viva'), 'Ganesha recuerda que el hinduismo es una tradición viva')
}

console.log('\n── Búsqueda ──')
{
  const n = (q, c = null, t) => C.buscar(q, c, t).map(s => s.slug)
  ok(n('').length === S.length && n('   ').length === S.length, 'Sin consulta salen todas')
  ok(n('atenea').includes('atenea') && n('ATENEA').includes('atenea'), 'Encuentra por nombre, sin importar mayúsculas')
  ok(n('odin').includes('odin') && n('odín').includes('odin'), 'Encuentra «Odín» con y sin tilde')
  ok(n('demeter').includes('demeter') && n('deméter').includes('demeter'), 'Encuentra «Deméter» con y sin tilde')
  ok(n('nordica').length === 6 && n('hindu').length === 6, 'Buscar la tradición trae sus seis figuras')
  ok(n('proteccion').includes('thor') && !n('proteccion').includes('atenea'), 'Busca también por idea asociada («protección»)')
  ok(n('sabiduria', 'Mitología nórdica').every(s => S.find(x => x.slug === s).panteon === 'Mitología nórdica') && n('sabiduria', 'Mitología nórdica').includes('odin'), 'El filtro de tradición se respeta')
  ok(n('zzzz').length === 0, 'Una consulta sin sentido no devuelve nada')
  const tr = { Atenea: 'Athena', 'Sabiduría, estrategia y artesanía': 'Wisdom, strategy and craft' }
  ok(n('athena', null, x => tr[x] ?? x).includes('atenea') && n('craft', null, x => tr[x] ?? x).includes('atenea'), 'Con textos traducidos se busca en el idioma elegido')
}

console.log('\n── Relacionadas ──')
{
  let bien = 0
  for (const s of S) {
    const r = C.relacionadas(s)
    if (r.length === 4 && r.every(x => x.panteon === s.panteon && x.slug !== s.slug) && new Set(r.map(x => x.slug)).size === r.length) bien++
  }
  ok(bien === S.length, 'Cada figura tiene 4 relacionadas distintas de su tradición y sin sí misma', `${bien}/${S.length}`)
  ok(C.figuraPorSlug('odin')?.nombre === 'Odín' && C.figuraPorSlug('no-existe') === null && C.figuraPorSlug(undefined) === null, 'figuraPorSlug devuelve la ficha o null')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([
    ...S.flatMap(s => [s.nombre, s.palabras, s.relato, s.reflexion]), ...C.PANTEONES, C.TEXTO_NOTA,
    'Atlas de mitologías', 'Todas las tradiciones', 'Tradiciones', 'Buscar una figura', 'Otras figuras de esta tradición', 'Ver todas las figuras',
    'Lo que cuentan las fuentes', 'Como figura para reflexionar', 'Busca un dios, una diosa o una idea', 'Mitología · Dioses y figuras de cuatro tradiciones',
    C.SEO_MITOLOGIAS.titulo, C.SEO_MITOLOGIAS.descripcion, '{0}: mito y significado',
    'Quién es {0} en su tradición y qué invita a pensar: relato, fuentes y reflexión personal. Gratis y sin registrarte.',
  ])
  const pag = leer('src/pages/Mitologias.tsx')
  for (const m of pag.matchAll(/No encontramos esa figura\.[^'`<]*/g)) claves.add(m[0].trim())
  for (const m of pag.matchAll(/Quiénes son los dioses y las figuras[^<]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fichas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const rutas = C.rutasMitologias()
  ok(rutas.length === 25 && rutas[0].ruta === '/mitologias', 'rutasMitologias: el buscador y una ficha por figura', String(rutas.length))
  const largos = rutas.filter(r => {
    const vars = r.pagina.vars ?? []
    const t = r.pagina.titulo.replace('{0}', vars[0] ?? '') + ' · Semitua'
    const d = r.pagina.descripcion.replace('{0}', vars[0] ?? '')
    return t.length > 70 || d.length < 80 || d.length > 200
  })
  ok(largos.length === 0, 'SEO: títulos de ≤70 caracteres con «· Semitua» y descripciones de 80 a 200', largos.map(r => r.ruta).join(', '))
  ok(rutas.every(r => (r.pagina.titulo.match(/\{0\}/g) ?? []).length === (r.pagina.vars ? 1 : 0)), 'Cada título lleva {0} solo si tiene variable')
  ok(C.rutasDinamicas().filter(r => r.ruta.startsWith('/mitologias')).length === 25, 'rutasDinamicas incluye las 25 rutas')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Mitologias')") && app.includes('path="/mitologias"') && app.includes('path="/mitologias/:slug"'), 'App.tsx carga la página de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'mitologias', foto: '\/fotos\/mitologias\.webp'.*ruta: '\/mitologias', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/mitologias.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'sergio76garcia'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/mitologias"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/mitologias</loc>') && sitemap.includes('/mitologias/atenea</loc>') && sitemap.includes('/mitologias/hanuman</loc>'), 'public/sitemap.xml incluye el buscador y las fichas')
  const modulo = leer('src/lib/mitologias.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/Mitologias.tsx')
  ok(!/llamarGemini|fetch\(/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
