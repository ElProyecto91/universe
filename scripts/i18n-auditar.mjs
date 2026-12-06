#!/usr/bin/env node
// scripts/i18n-auditar.mjs
// ============================================================
// Semitua — Auditoría de idiomas en navegador
//
// Abre cada ruta en cada idioma y lista el texto que sigue en español. Sirve para encontrar lo que el
// diccionario no cubre: frases partidas en varios nodos, textos con partes variables sin patrón, pantallas
// nuevas sin traducir.
//
//   1) Construye y sirve la app:   npm run build && npx vite preview --port 4173
//      (hace falta VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el build, aunque sean de prueba)
//   2) node scripts/i18n-auditar.mjs --url http://localhost:4173 [--idiomas en,fr] [--rutas /,/tarot] [--max 25] [--banner]
//      (--banner no fija el consentimiento de cookies, para auditar también ese aviso: úsalo con --rutas /)
//
// Cada resultado es de uno de dos tipos:
//   · APLICAR  — el texto es una clave del diccionario y aun así se ve en español: el motor no lo ha tocado
//                (el texto llega partido en varios nodos, o se pinta de un modo que el observador no ve).
//   · FALTA    — parece español y no está en el diccionario: hay que traducirlo (scripts/i18n.mjs).
//                Si además NO está en el texto que extrae scripts/i18n.mjs (`node scripts/i18n.mjs claves`),
//                se marca «SIN EXTRAER»: el extractor no lo ve (texto que llega de datos, o construido a trozos).
//
// Limitaciones: solo ve lo que se pinta al abrir la pantalla (formularios, listas, avisos). No pulsa botones ni
// genera lecturas con IA, así que los estados posteriores (resultado, error) no se auditan. Supabase se simula
// vacío: se audita como visitante sin sesión. Las páginas internas (Admin, PanelExperto) quedan fuera.
// Playwright es opcional: no es dependencia del proyecto. Si no está instalado, el script lo dice y sale.
// ============================================================

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIC = path.join(RAIZ, 'src', 'i18n', 'diccionarios')
const TMP = path.join(RAIZ, 'scripts', '.i18n')
const TODOS = ['en', 'pt', 'fr', 'it', 'de']
const FUERA = new Set(['/admin', '/panel-experto', '/auth/callback', '/expertos/:slug'])
const UA_MOVIL = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

function argumentos() {
  const a = process.argv.slice(2)
  const leer = (n, d) => { const i = a.indexOf('--' + n); return i >= 0 && a[i + 1] ? a[i + 1] : d }
  return {
    url: (leer('url', '') || '').replace(/\/$/, ''),
    idiomas: leer('idiomas', TODOS.join(',')).split(',').filter(Boolean),
    rutas: leer('rutas', ''),
    max: Number(leer('max', '25')),
    paralelo: Number(leer('paralelo', '4')),
    banner: a.includes('--banner'),
  }
}

function rutasDeApp() {
  const src = fs.readFileSync(path.join(RAIZ, 'src', 'App.tsx'), 'utf8')
  const rutas = [...src.matchAll(/<Route path="([^"*]+)"/g)].map(m => m[1])
  return rutas.filter(r => !FUERA.has(r))
}

const normalizar = s => s.replace(/\s+/g, ' ').trim()

function cargarClaves() {
  try { return new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(TMP, 'claves.json'), 'utf8'))).map(normalizar)) } catch { return null }
}

// Palabras y rasgos que casi solo existen en español (las que se comparten con pt/it/fr no están)
const EXCLUSIVAS = new Set(['los', 'las', 'tus', 'sus', 'mis', 'más', 'hoy', 'cómo', 'muy', 'cuando', 'donde', 'también', 'qué', 'cuál', 'está', 'eres', 'tienes', 'puedes', 'quieres', 'inténtalo', 'nuevo', 'nueva'])
function pareceEspanol(s) {
  if (s.length < 3) return false
  if (/[¿¡ñ]/.test(s)) return true
  if (/ción\b|ciones\b|dad\b|dades\b/.test(s) && /\s/.test(s)) return true
  const palabras = s.toLowerCase().split(/[^a-záéíóúñü]+/).filter(Boolean)
  const hits = new Set(palabras.filter(p => EXCLUSIVAS.has(p)))
  return hits.size >= 2 || (palabras.length <= 3 && hits.size >= 1 && palabras.length > 0 && hits.size === palabras.length)
}

function cargarDiccionario(idioma) {
  const claves = new Map()
  for (const area of ['ui', 'contenido']) {
    const f = path.join(DIC, idioma, `${area}.json`)
    if (!fs.existsSync(f)) continue
    const d = JSON.parse(fs.readFileSync(f, 'utf8'))
    for (const [es, dest] of Object.entries(d)) claves.set(normalizar(es), dest)
  }
  return claves
}

// Se ejecuta dentro de la página
function recolectar() {
  const fuera = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA'])
  const ok = el => !!el && !fuera.has(el.tagName) && !el.closest('[translate="no"]')
  const salida = []
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let n
  while ((n = w.nextNode())) {
    const v = (n.nodeValue || '').replace(/\s+/g, ' ').trim()
    if (v && ok(n.parentElement)) salida.push(v)
  }
  for (const el of document.body.querySelectorAll('[placeholder],[title],[aria-label],[alt]')) {
    if (!ok(el)) continue
    for (const a of ['placeholder', 'title', 'aria-label', 'alt']) {
      const v = (el.getAttribute(a) || '').replace(/\s+/g, ' ').trim()
      if (v) salida.push(v)
    }
  }
  salida.push(document.title)
  const meta = document.querySelector('meta[name="description"]')
  if (meta && meta.content) salida.push(meta.content)
  return salida
}

// Las traducciones ya hechas no son «español sin traducir» aunque se parezcan (pt «-dades», it/fr «-ción»…)
const cacheValores = new WeakMap()
function valoresDe(claves) {
  let v = cacheValores.get(claves)
  if (!v) { v = new Set([...claves.values()].map(normalizar)); cacheValores.set(claves, v) }
  return v
}

async function auditarRuta(contexto, base, ruta, claves) {
  const pagina = await contexto.newPage()
  try {
    await pagina.goto(base + ruta, { waitUntil: 'load', timeout: 30000 })
    await pagina.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
    await pagina.waitForTimeout(900)
    const textos = await pagina.evaluate(recolectar)
    const aplicar = new Set()
    const falta = new Set()
    for (const t of textos) {
      const k = normalizar(t)
      if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(k)) continue
      const dest = claves.get(k)
      if (dest !== undefined && dest !== k) aplicar.add(k)
      else if (dest === undefined && pareceEspanol(k) && !valoresDe(claves).has(k)) falta.add(k)
    }
    return { ruta, aplicar: [...aplicar], falta: [...falta] }
  } catch (err) {
    return { ruta, error: String(err && err.message || err).split('\n')[0], aplicar: [], falta: [] }
  } finally {
    await pagina.close().catch(() => {})
  }
}

async function main() {
  const args = argumentos()
  if (!args.url) {
    console.error('Falta --url (p. ej. http://localhost:4173). Lee la cabecera del script.')
    process.exit(2)
  }
  let chromium
  try {
    chromium = createRequire(import.meta.url)('playwright').chromium
  } catch {
    console.error('Playwright no está instalado. Instálalo solo para esta auditoría (npm i --no-save playwright) o usa un entorno que lo tenga.')
    process.exit(2)
  }
  const rutas = args.rutas ? args.rutas.split(',').filter(Boolean) : rutasDeApp().map(r => (r.includes(':') ? null : r)).filter(Boolean)
  fs.mkdirSync(TMP, { recursive: true })
  const extraidas = cargarClaves()
  if (!extraidas) console.error('Aviso: sin scripts/.i18n/claves.json (node scripts/i18n.mjs claves): no se distinguirá «SIN EXTRAER».')
  const navegador = await chromium.launch()
  let total = 0
  for (const idioma of args.idiomas) {
    if (!TODOS.includes(idioma)) { console.error(`Idioma desconocido: ${idioma}`); continue }
    const claves = cargarDiccionario(idioma)
    const contexto = await navegador.newContext({ userAgent: UA_MOVIL, viewport: { width: 390, height: 844 }, locale: idioma })
    // Con --banner no se fija el consentimiento: así se ve (y se audita) el aviso de cookies
    await contexto.addInitScript(([i, conBanner]) => {
      try {
        localStorage.setItem('idioma', i)
        if (!conBanner) localStorage.setItem('cookies_consentimiento', JSON.stringify({ fecha: '2026-01-01T00:00:00.000Z', tecnicas: true, analiticas: false, version: '1' }))
      } catch { /* sin almacenamiento */ }
    }, [idioma, args.banner])
    // Sin Supabase real: visitante sin sesión y sin datos
    await contexto.route(/supabase\.co/, r => {
      const u = r.request().url()
      if (u.includes('/functions/v1/')) return r.fulfill({ status: 503, contentType: 'application/json', body: '{}' })
      return r.fulfill({ status: 200, contentType: 'application/json', body: u.includes('/auth/v1/') ? '{}' : '[]' })
    })
    const resultados = []
    const cola = [...rutas]
    const trabajador = async () => { for (let r = cola.shift(); r; r = cola.shift()) resultados.push(await auditarRuta(contexto, args.url, r, claves)) }
    await Promise.all(Array.from({ length: Math.max(1, args.paralelo) }, trabajador))
    await contexto.close()

    resultados.sort((a, b) => a.ruta.localeCompare(b.ruta))
    const nAplicar = resultados.reduce((s, r) => s + r.aplicar.length, 0)
    const nFalta = resultados.reduce((s, r) => s + r.falta.length, 0)
    const errores = resultados.filter(r => r.error)
    total += nAplicar + nFalta
    console.log(`\n══ ${idioma.toUpperCase()} · ${rutas.length} rutas · APLICAR ${nAplicar} · FALTA ${nFalta}${errores.length ? ` · ${errores.length} rutas con fallo` : ''}`)
    for (const r of resultados) {
      if (r.error) { console.log(`  ${r.ruta}  ⚠ ${r.error}`); continue }
      if (!r.aplicar.length && !r.falta.length) continue
      console.log(`  ${r.ruta}`)
      for (const t of r.aplicar.slice(0, args.max)) console.log(`    APLICAR  ${t.slice(0, 110)}`)
      for (const t of r.falta.slice(0, args.max)) console.log(`    ${extraidas && !extraidas.has(t) ? 'SIN EXTRAER' : 'FALTA      '} ${t.slice(0, 110)}`)
    }
    fs.writeFileSync(path.join(TMP, `auditoria-${idioma}.json`), JSON.stringify(resultados, null, 1))
  }
  await navegador.close()
  console.log(total ? `\nResultado: ${total} textos por revisar (detalle en scripts/.i18n/auditoria-<idioma>.json)` : '\nResultado: sin textos en español por revisar')
  process.exit(total ? 1 : 0)
}

main().catch(err => { console.error(err); process.exit(2) })
