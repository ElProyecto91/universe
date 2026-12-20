#!/usr/bin/env node
// scripts/herbario-prueba.mjs
// ============================================================
// Verifica el «Herbario tradicional» (/herbario y /herbario/:slug) sin navegador:
//   · Datos: 12 plantas con slug único y sin tildes, nombre científico, categoría válida, tres ideas, una tradición con una cultura, época o fuente
//     concretas y una reflexión «Puede invitarte a…».
//   · Seguridad: es folclore e historia, no medicina. Ningún texto dice que una planta cure, trate, prevenga o alivie nada, y las plantas
//     peligrosas (ruda, hierba de San Juan, muérdago, artemisa, salvia) llevan su aviso propio.
//   · Búsqueda y relacionadas, igual que en el diccionario de símbolos.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, rutas dinámicas, sitemap, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy y módulo puro (sin IA ni red).
// Uso: node scripts/herbario-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'herbario-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/herbario'; export { PAGINAS } from './src/lib/seoPaginas'; export { rutasDinamicas } from './src/lib/rutasDinamicas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const P = C.PLANTAS

console.log('── Datos ──')
{
  ok(P.length === 12, 'Hay 12 plantas', String(P.length))
  ok(new Set(P.map(p => p.slug)).size === P.length && P.every(p => /^[a-z]+(-[a-z]+)*$/.test(p.slug)), 'Los slug son únicos, en minúsculas y sin tildes')
  ok(P.every(p => /^[A-Z][a-z]+ (× )?[a-z]+$/.test(p.cientifico)), 'Cada planta tiene un nombre científico con formato binomial')
  ok(P.every(p => C.CATEGORIAS.includes(p.categoria)) && C.CATEGORIAS.every(c => P.filter(p => p.categoria === c).length >= 4), 'Categorías válidas y al menos 4 plantas en cada una', C.CATEGORIAS.map(c => `${c} ${P.filter(p => p.categoria === c).length}`).join(', '))
  ok(P.every(p => p.icono && p.nombre && p.palabras.split(/,| y /).length >= 3), 'Cada ficha tiene icono, nombre y tres ideas')
  ok(P.every(p => p.tradicion.length >= 100 && p.tradicion.length <= 420), 'Las tradiciones tienen entre 100 y 420 caracteres', P.filter(p => p.tradicion.length > 420 || p.tradicion.length < 100).map(p => p.slug + ' ' + p.tradicion.length).join(', '))
  ok(P.every(p => /^Puede invitarte a /.test(p.reflexion) && p.reflexion.endsWith('.')), 'Cada reflexión empieza con «Puede invitarte a…»')
  ok(new Set(P.map(p => p.tradicion)).size === P.length && new Set(P.map(p => p.reflexion)).size === P.length, 'No hay textos repetidos entre fichas')
  ok(P.every(p => /(Grecia|griego|griega|Roma|romano|India|hindú|Europa|Egipto|Plinio|Hamlet|Edad Media|Provenza|druida|nórdic|Inglaterra|Norteamérica|mediterráneo|Mediterráneo|Asia)/.test(p.tradicion)), 'Cada tradición cita una cultura, lugar, época o fuente concretos')
}

console.log('\n── Seguridad ──')
{
  const MEDICINA = /\b(cura|curan|curar|curativ|trata|tratan|tratar|tratamiento|previene|prevenir|alivia|aliviar|calma el dolor|sana|sanar|sanación|antibiótic|antiinflamator|antioxidante|remedio|terapéutic|diagnóstic|dosis|infusión para|propiedades medicinales|desintoxic|adelgaz)/i
  const textos = P.map(p => [p.palabras, p.tradicion, p.reflexion].join(' ')).join(' ')
  ok(!MEDICINA.test(textos), 'Ninguna ficha dice que una planta cure, trate, prevenga o alivie nada', (textos.match(MEDICINA) ?? [''])[0])
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|tendrás|encontrarás|te protegerá|te protege|atraerá|garantiza)/i
  ok(!PREDICCION.test(textos + C.TEXTO_NOTA), 'Ningún texto predice ni promete protección')
  ok(/no medicina/.test(C.TEXTO_NOTA) && /tóxicas o interactúan con medicamentos/.test(C.TEXTO_NOTA) && /profesional sanitario/.test(C.TEXTO_NOTA), 'La nota dice que es folclore, no medicina, avisa de toxicidad e interacciones y remite a un profesional')
  for (const s of ['ruda', 'hierba-de-san-juan', 'muerdago', 'artemisa', 'salvia']) {
    ok(!!C.plantaPorSlug(s)?.cuidado && C.plantaPorSlug(s).cuidado.length >= 30, `«${s}» lleva su aviso de precaución`)
  }
  ok(/tóxicas/.test(C.plantaPorSlug('muerdago').cuidado) && /embarazo/.test(C.plantaPorSlug('ruda').cuidado) && /medicamentos/.test(C.plantaPorSlug('hierba-de-san-juan').cuidado) && /embarazo/.test(C.plantaPorSlug('artemisa').cuidado), 'Los avisos nombran el riesgo concreto (bayas tóxicas, embarazo, medicamentos)')
  const pagina = leer('src/pages/Herbario.tsx')
  ok(/ficha\.cuidado && \(/.test(pagina) && /Precaución/.test(pagina) && /TEXTO_NOTA/.test(pagina), 'La ficha enseña el aviso de precaución y la nota general')
  ok(/salvia blanca/.test(C.plantaPorSlug('salvia').tradicion) && /respeto/.test(C.plantaPorSlug('salvia').reflexion), 'La ficha de la salvia habla con respeto del uso ceremonial de los pueblos indígenas')
}

console.log('\n── Búsqueda y relacionadas ──')
{
  const n = (q, c = null, t) => C.buscar(q, c, t).map(p => p.slug)
  ok(n('').length === P.length && n('  ').length === P.length, 'Sin consulta salen todas')
  ok(n('romero').includes('romero') && n('ROMERO').includes('romero'), 'Encuentra por nombre, sin importar mayúsculas')
  ok(n('muerdago').includes('muerdago') && n('muérdago').includes('muerdago'), 'Encuentra «muérdago» con y sin tilde')
  ok(n('Lavandula').includes('lavanda'), 'Busca también por nombre científico')
  ok(n('aromaticas').length === P.filter(p => p.categoria === 'Aromáticas').length, 'Buscar la categoría trae sus plantas')
  ok(n('proteccion').includes('artemisa') && !n('proteccion').includes('lavanda'), 'Busca por idea asociada («protección»)')
  ok(n('zzzz').length === 0, 'Una consulta sin sentido no devuelve nada')
  const tr = { Romero: 'Rosemary', 'Memoria, recuerdo y despedida': 'Memory, remembrance and farewell' }
  ok(n('rosemary', null, x => tr[x] ?? x).includes('romero') && n('remembrance', null, x => tr[x] ?? x).includes('romero'), 'Con textos traducidos se busca en el idioma elegido')
  let bien = 0
  for (const p of P) {
    const r = C.relacionadas(p)
    const esperadas = Math.min(4, P.filter(x => x.categoria === p.categoria).length - 1)
    if (r.length === esperadas && r.every(x => x.categoria === p.categoria && x.slug !== p.slug) && new Set(r.map(x => x.slug)).size === r.length) bien++
  }
  ok(bien === P.length, 'Cada planta tiene hasta 4 relacionadas distintas de su categoría y sin sí misma', `${bien}/${P.length}`)
  ok(C.plantaPorSlug('ruda')?.nombre === 'Ruda' && C.plantaPorSlug('no-existe') === null && C.plantaPorSlug(undefined) === null, 'plantaPorSlug devuelve la ficha o null')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([
    ...P.flatMap(p => [p.nombre, p.palabras, p.tradicion, p.reflexion, ...(p.cuidado ? [p.cuidado] : [])]), ...C.CATEGORIAS, C.TEXTO_NOTA, 'Herbario tradicional',
    C.SEO_HERBARIO.titulo, C.SEO_HERBARIO.descripcion, '{0}: historia y folclore de la planta',
    'Qué han contado las tradiciones de {0}: su historia, sus costumbres y una pregunta para reflexionar. Folclore e historia, no medicina. Gratis y sin registrarte.',
  ])
  const pag = leer('src/pages/Herbario.tsx').replace(/\/\/.*$/gm, '')
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  // Texto de JSX: empieza en mayúscula (o ¿ ¡) y no parece código
  for (const m of pag.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
  for (const m of pag.matchAll(/(?:placeholder|titulo|aria-label)="([^"]+)"/g)) claves.add(limpio(m[1]))
  for (const m of pag.matchAll(/\{\s*c \?\? '([A-ZÁÉÍÓÚÑ][^']+)'\s*\}/g)) claves.add(m[1])
  for (const m of pag.matchAll(/No encontramos esa planta\.[^'`<]*/g)) claves.add(m[0].trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 50)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fichas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const rutas = C.rutasHerbario()
  ok(rutas.length === 13 && rutas[0].ruta === '/herbario', 'rutasHerbario: el buscador y una ficha por planta', String(rutas.length))
  const largos = rutas.filter(r => {
    const vars = r.pagina.vars ?? []
    const t = r.pagina.titulo.replace('{0}', vars[0] ?? '') + ' · Semitua'
    const d = r.pagina.descripcion.replace('{0}', vars[0] ?? '')
    return t.length > 70 || d.length < 80 || d.length > 200
  })
  ok(largos.length === 0, 'SEO: títulos de ≤70 caracteres con «· Semitua» y descripciones de 80 a 200', largos.map(r => r.ruta).join(', '))
  ok(rutas.every(r => (r.pagina.titulo.match(/\{0\}/g) ?? []).length === (r.pagina.vars ? 1 : 0)), 'Cada título lleva {0} solo si tiene variable')
  ok(C.rutasDinamicas().filter(r => r.ruta.startsWith('/herbario')).length === 13, 'rutasDinamicas incluye las 13 rutas')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Herbario')") && app.includes('path="/herbario"') && app.includes('path="/herbario/:slug"'), 'App.tsx carga la página de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'herbario', foto: '\/fotos\/herbario\.webp'.*ruta: '\/herbario', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/herbario.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'malwinanogaj'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/herbario"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/herbario</loc>') && sitemap.includes('/herbario/romero</loc>') && sitemap.includes('/herbario/hierba-de-san-juan</loc>'), 'public/sitemap.xml incluye el buscador y las fichas')
  const modulo = leer('src/lib/herbario.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/Herbario.tsx')
  ok(!/llamarGemini|fetch\(/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
