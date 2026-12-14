#!/usr/bin/env node
// scripts/prerender-seo.mjs
// ============================================================
// Semitua — HTML con metaetiquetas propias por URL, y sitemap, al compilar
//
// La app es de una sola página: todas las rutas sirven el mismo index.html y el título se pone con
// JavaScript. Eso basta para Google, pero no para las vistas previas de WhatsApp, Telegram o Facebook,
// que no ejecutan JavaScript y mostrarían siempre la portada.
//
// Después de `vite build`, este script escribe dist/<ruta>/index.html para cada página pública: es el
// mismo index.html con su <title>, descripción, canónica y etiquetas Open Graph/Twitter. La aplicación se
// monta igual que siempre; solo cambia la cabecera que ven los robots. También escribe dist/sitemap.xml.
// Las rutas salen de src/lib/seoPaginas.ts y de src/lib/enciclopedia.ts (una sola fuente de verdad).
//
// Si algo falla, el script AVISA y termina con éxito: una cabecera sin personalizar es peor que nada,
// pero no debe tirar el despliegue. (Vercel sirve el fichero estático antes de aplicar la reescritura a
// /index.html, así que el resto de rutas siguen funcionando como siempre.)
//
// Uso:  node scripts/prerender-seo.mjs                  (después de `vite build`)
//       node scripts/prerender-seo.mjs --escribir-public  (además, refresca public/sitemap.xml)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(RAIZ, 'dist')
const escribirPublic = process.argv.includes('--escribir-public')

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const conVars = (texto, vars = []) => texto.replace(/\{(\d+)\}/g, (_, i) => String(vars[Number(i)] ?? ''))

/** Reemplaza UNA etiqueta de la cabecera; si no la encuentra, lo dice. */
function cambiar(html, patron, nuevo, nombre, avisos) {
  if (!patron.test(html)) { avisos.push(`no se encontró ${nombre}`); return html }
  return html.replace(patron, () => nuevo)
}

export function paginaHtml(base, { ruta, titulo, descripcion, dominio }) {
  const avisos = []
  const url = `${dominio}${ruta}`
  let html = base
  html = cambiar(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(titulo)}</title>`, '<title>', avisos)
  html = cambiar(html, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(descripcion)}" />`, 'meta description', avisos)
  html = cambiar(html, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(titulo)}" />`, 'og:title', avisos)
  html = cambiar(html, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(descripcion)}" />`, 'og:description', avisos)
  html = cambiar(html, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${esc(url)}" />`, 'og:url', avisos)
  html = cambiar(html, /<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(titulo)}" />`, 'twitter:title', avisos)
  html = cambiar(html, /<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(descripcion)}" />`, 'twitter:description', avisos)
  if (!html.includes('</head>')) avisos.push('no se encontró </head>')
  else html = html.replace('</head>', () => `    <link rel="canonical" href="${esc(url)}" />\n    <meta name="robots" content="index, follow" />\n  </head>`)
  return { html, avisos }
}

export function sitemapXml(rutas, dominio) {
  const lineas = rutas.map(r => `  <url><loc>${dominio}${r}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lineas.join('\n')}\n</urlset>\n`
}

async function cargarRutas() {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prerender-'))
  const salida = path.join(carpeta, 'rutas.mjs')
  try {
    await build({
      stdin: {
        contents: "export * from './src/lib/seoPaginas'; export { rutasEnciclopedia } from './src/lib/enciclopedia'",
        resolveDir: RAIZ, loader: 'ts',
      },
      outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
    })
    return await import(pathToFileURL(salida).href)
  } finally {
    fs.rmSync(carpeta, { recursive: true, force: true })
  }
}

/** Todas las páginas públicas con título y descripción ya resueltos (en español: los robots ven español). */
export function listarPaginas(M) {
  const paginas = []
  for (const [ruta, p] of Object.entries(M.PAGINAS)) {
    if (M.PRIVADAS.has(ruta)) continue
    paginas.push({ ruta, titulo: `${conVars(p.titulo, p.vars)} · ${M.NOMBRE_SITIO}`, descripcion: conVars(p.descripcion, p.vars) })
  }
  for (const { ruta, pagina: p } of M.rutasEnciclopedia()) {
    paginas.push({ ruta, titulo: `${conVars(p.titulo, p.vars)} · ${M.NOMBRE_SITIO}`, descripcion: conVars(p.descripcion, p.vars) })
  }
  return paginas
}

async function principal() {
  const entrada = path.join(DIST, 'index.html')
  if (!fs.existsSync(entrada)) throw new Error('no existe dist/index.html: ejecuta antes `vite build`')
  const base = fs.readFileSync(entrada, 'utf8')
  const M = await cargarRutas()
  const paginas = listarPaginas(M)

  let escritas = 0
  const avisos = []
  for (const p of paginas) {
    const { html, avisos: a } = paginaHtml(base, { ...p, dominio: M.DOMINIO })
    avisos.push(...a.map(x => `${p.ruta}: ${x}`))
    const destino = path.join(DIST, p.ruta, 'index.html')
    fs.mkdirSync(path.dirname(destino), { recursive: true })
    fs.writeFileSync(destino, html)
    escritas++
  }

  const rutas = ['/', ...paginas.map(p => p.ruta)]
  const mapa = sitemapXml(rutas, M.DOMINIO)
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), mapa)
  if (escribirPublic) fs.writeFileSync(path.join(RAIZ, 'public', 'sitemap.xml'), mapa)

  console.log(`prerender-seo: ${escritas} páginas con cabecera propia y sitemap de ${rutas.length} URLs${escribirPublic ? ' (public/sitemap.xml actualizado)' : ''}`)
  if (avisos.length) {
    console.warn(`prerender-seo: ${avisos.length} aviso(s):\n  ${avisos.slice(0, 10).join('\n  ')}`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  principal().catch(err => {
    console.warn(`::warning::prerender-seo no se ejecutó (${err.message}). Se publica la cabecera genérica en todas las rutas.`)
    process.exitCode = 0
  })
}
