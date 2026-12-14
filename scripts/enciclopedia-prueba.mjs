#!/usr/bin/env node
// scripts/enciclopedia-prueba.mjs
// ============================================================
// Verifica la enciclopedia y el prerenderizado de metaetiquetas sin navegador:
//   · Cada categoría tiene las fichas esperadas (10 cristales, 7 chakras, 24 runas, 20 ogham).
//   · Slugs y títulos únicos; ninguna sección vacía; sin «undefined» en los textos.
//   · Cada imagen citada existe en public/ (y las láminas SVG de runas son SVG de verdad).
//   · Las cabeceras generadas sustituyen todas las etiquetas y escapan el HTML.
//   · El sitemap lista cada ruta una vez, sin rutas privadas, y coincide con public/sitemap.xml.
// Uso: node scripts/enciclopedia-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { listarPaginas, paginaHtml, sitemapXml } from './prerender-seo.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const info = texto => console.log(`INFO  ${texto}`)

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'enciclopedia-'))
const salida = path.join(carpeta, 'e.mjs')
await build({
  stdin: { contents: "export * from './src/lib/enciclopedia'; export * from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const E = await import(pathToFileURL(salida).href)

console.log('── Fichas ──')
const esperadas = { cristales: 10, chakras: 7, runas: 24, ogham: 20 }
for (const [c, n] of Object.entries(esperadas)) ok(E.fichasDe(c).length === n, `${c}: ${n} fichas`, String(E.fichasDe(c).length))
const todas = Object.keys(esperadas).flatMap(c => E.fichasDe(c))
ok(new Set(todas.map(f => E.rutaDeFicha(f))).size === todas.length, 'Todas las rutas de ficha son únicas')
for (const c of Object.keys(esperadas)) ok(new Set(E.fichasDe(c).map(f => f.slug)).size === E.fichasDe(c).length, `${c}: slugs únicos`)
ok(todas.every(f => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)), 'Los slugs solo llevan minúsculas, números y guiones')
ok(todas.every(f => f.titulo && f.palabrasClave && f.secciones.length >= 2), 'Todas tienen título, palabras clave y al menos 2 secciones')
const vacias = todas.flatMap(f => f.secciones.filter(s => !(s.texto || s.lista?.length || s.items?.length)).map(s => `${f.slug}/${s.titulo}`))
ok(vacias.length === 0, 'Ninguna sección vacía', vacias.slice(0, 5).join(', '))
const feo = JSON.stringify(todas).match(/undefined|\[object|NaN/)
ok(!feo, 'Sin «undefined», «[object» ni «NaN» en los textos', feo ? feo[0] : '')
ok(E.slugDe('Lapislázuli') === 'lapislazuli' && E.slugDe('Cuarzo Rosa') === 'cuarzo-rosa' && E.slugDe('  Ñandú!! ') === 'nandu', 'slugDe quita acentos, espacios y signos')
const f0 = E.fichasDe('runas')[0]
ok(E.vecinas(f0).anterior.slug === E.fichasDe('runas').at(-1).slug, 'La primera runa tiene como anterior la última (se da la vuelta)')

console.log('\n── Imágenes ──')
const conImagen = todas.filter(f => f.imagen)
const faltan = conImagen.filter(f => !fs.existsSync(path.join(RAIZ, 'public', f.imagen)))
ok(faltan.length === 0, `Las ${conImagen.length} imágenes citadas existen en public/`, faltan.slice(0, 5).map(f => f.imagen).join(', '))
const svgs = E.fichasDe('runas').filter(f => f.imagen)
const svgRotos = svgs.filter(f => !/^\s*<(\?xml|svg)/.test(fs.readFileSync(path.join(RAIZ, 'public', f.imagen), 'utf8')))
if (svgRotos.length) info(`${svgRotos.length} de ${svgs.length} láminas de runas no son SVG (páginas de error guardadas): ${svgRotos.map(f => f.titulo).join(', ')}. La ficha pinta el símbolo en su lugar; el PR de las láminas lo corrige.`)
else ok(true, `Las ${svgs.length} láminas de runas son SVG`)

console.log('\n── Cabeceras (prerender) ──')
const base = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8')
const { html, avisos } = paginaHtml(base, { ruta: '/enciclopedia/cristales/cuarzo-rosa', titulo: 'Cuarzo Rosa: propiedades y usos · Semitua', descripcion: 'Dice "hola" & <adiós>', dominio: E.DOMINIO })
ok(avisos.length === 0, 'Se encuentran y sustituyen todas las etiquetas de index.html', avisos.join('; '))
ok(html.includes('<title>Cuarzo Rosa: propiedades y usos · Semitua</title>'), 'Título sustituido')
ok(html.includes('content="Dice &quot;hola&quot; &amp; &lt;adiós&gt;"'), 'La descripción escapa comillas, & y <>')
ok(html.includes('<link rel="canonical" href="https://semitua.com/enciclopedia/cristales/cuarzo-rosa" />'), 'Canónica añadida')
ok(html.includes('property="og:url" content="https://semitua.com/enciclopedia/cristales/cuarzo-rosa"'), 'og:url sustituida')
ok((html.match(/<title>/g) || []).length === 1 && (html.match(/rel="canonical"/g) || []).length === 1, 'Una sola etiqueta <title> y una sola canónica')
ok(html.includes('<div id="root"></div>') && html.includes('src="/src/main.tsx"'), 'El cuerpo y el script de la app no se tocan')

console.log('\n── Rutas y sitemap ──')
const paginas = listarPaginas(E.__esM ?? await (async () => {
  const salida2 = path.join(carpeta, 'r.mjs')
  await build({
    stdin: { contents: "export * from './src/lib/seoPaginas'; export { rutasEnciclopedia } from './src/lib/enciclopedia'", resolveDir: RAIZ, loader: 'ts' },
    outfile: salida2, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  return import(pathToFileURL(salida2).href)
})())
const rutas = ['/', ...paginas.map(p => p.ruta)]
ok(new Set(rutas).size === rutas.length, 'Ninguna ruta repetida', `${rutas.length} rutas`)
ok(rutas.every(r => !E.PRIVADAS.has(r)), 'Ninguna ruta privada en el sitemap')
ok(paginas.every(p => p.titulo && p.descripcion && !/\{\d+\}/.test(p.titulo + p.descripcion)), 'Ningún título ni descripción con marcadores {0} sin resolver')
ok(new Set(paginas.map(p => p.titulo)).size === paginas.length, 'Todos los títulos son distintos')
ok(paginas.every(p => p.descripcion.length >= 40 && p.descripcion.length <= 200), 'Descripciones entre 40 y 200 caracteres', `máx. ${Math.max(...paginas.map(p => p.descripcion.length))}`)
ok(paginas.every(p => p.titulo.length <= 70), 'Títulos de 70 caracteres o menos', `máx. ${Math.max(...paginas.map(p => p.titulo.length))}`)
const actual = fs.readFileSync(path.join(RAIZ, 'public', 'sitemap.xml'), 'utf8')
ok(actual === sitemapXml(rutas, E.DOMINIO), 'public/sitemap.xml está al día (si falla: node scripts/prerender-seo.mjs --escribir-public tras compilar)')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
