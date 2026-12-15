#!/usr/bin/env node
// scripts/i18n.mjs
// ============================================================
// Semitua — Herramienta de traducciones
//
//   node scripts/i18n.mjs estado                 Cobertura por idioma y área, y los ficheros peor cubiertos
//   node scripts/i18n.mjs lote <area> <n> [--archivos texto,otro] [--excluir texto,otro]
//                                                 Escribe las n primeras cadenas sin traducir (en algún idioma)
//                                                 en scripts/.i18n/lote.tsv  (id <TAB> español) y las muestra
//   node scripts/i18n.mjs fusionar <idioma> <area> <archivo.tsv>
//                                                 Añade al diccionario las traducciones (id <TAB> texto) del lote
//   node scripts/i18n.mjs faltan <idioma> [area] Lista (hasta 200) cadenas sin traducir de ese idioma
//   node scripts/i18n.mjs claves                 Escribe scripts/.i18n/claves.json con todo el texto extraído (lo usa la auditoría en navegador)
//   node scripts/i18n.mjs comprobar              Valida los diccionarios (marcadores {n}, vacíos, traducciones que parecen de otra frase); sale con 1 si hay fallos
//
// Qué se extrae: el texto en español del código que se pinta (texto JSX, placeholder/title/aria-label/alt,
// cadenas y plantillas). Las plantillas con partes variables se escriben con marcadores: «Hola {0}».
// Quedan fuera: prompts de IA, nombres de clases, consultas a la base de datos y el panel interno
// (Admin, PanelExperto, FiscalExperto), que es solo para España.
// ============================================================

import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(RAIZ, 'src')
const DIC = path.join(SRC, 'i18n', 'diccionarios')
const TMP = path.join(RAIZ, 'scripts', '.i18n')
const IGNORAR = path.join(RAIZ, 'scripts', 'i18n-ignorar.txt')
const IDIOMAS = ['en', 'pt', 'fr', 'it', 'de']
const AREAS = ['ui', 'contenido']
const LARGO_CONTENIDO = 120 // las cadenas más largas van al diccionario que se carga en segundo plano

const EXCLUIR = new Set(['pages/Admin.tsx', 'pages/PanelExperto.tsx', 'components/FiscalExperto.tsx'])
const EXCLUIR_CARPETAS = ['pages/admin/'] // piezas del panel de administración, solo en español
const ATRIBUTOS_TEXTO = new Set(['placeholder', 'title', 'aria-label', 'alt', 'label', 'titulo', 'herramienta'])
const VARIABLES_PROMPT = /^(prompt\w*|base|instruccion\w*|sistema|system\w*)$/i
const LLAMADAS_NO_UI = /^(console\..*|supabase\b.*|.*\.(from|select|eq|neq|in|insert|update|upsert|rpc|getItem|setItem|removeItem|addEventListener|removeEventListener|querySelector|matchMedia|split|test|startsWith|endsWith|match|localeCompare|dispatchEvent))$/

// Mensajes de supabase/functions/gemini/index.ts que llegan a pantalla (con {0} donde la función pone un número)
const MENSAJES_FUNCION = [
  'El servicio de IA está temporalmente pausado.',
  'Hoy hemos llegado al límite de consultas de la comunidad. Vuelve mañana.',
  'Has llegado al máximo de consultas sin cuenta. Crea tu cuenta gratis para seguir.',
  'Has usado tus {0} consultas de hoy. Se renuevan mañana.',
  'Has usado tus {0} consultas gratis de hoy. Se renuevan mañana, o pásate a Premium para tener más.',
  'Has hecho muchas consultas seguidas. Espera unos minutos y vuelve a intentarlo.',
  'Demasiadas consultas. Inténtalo en unos segundos.',
  'La IA no pudo escribir esta vez. Inténtalo de nuevo.',
]

const ACENTOS = /[áéíóúñ¿¡ÁÉÍÓÚÑü]/
const PALABRAS = /\b(el|la|los|las|un|una|de|del|que|y|en|con|para|por|tu|tus|te|se|su|es|no|lo|al|más|como|este|esta|hoy|mi|me|o|a)\b/i

// Texto capitalizado sin acentos ni palabras de enlace («Relaciones sociales», «Crecimiento · Vida», «Caminos Paganos (6 tradiciones)»)
const TITULO_SIMPLE = /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}(?:[ ·,()/-]+[A-Za-záéíóúñ0-9()]+)*$/

// Lo mismo con número delante («3. Propiedad intelectual», «5 meditaciones guiadas · Timer integrado»)
const TITULO_NUMERADO = /^\d+[.)]?\s+[A-Za-záéíóúñ][a-záéíóúñ]{2,}(?:[ ·,()/-]+[A-Za-záéíóúñ0-9()]+)*$/

function esEspanol(s) {
  const t = s.trim()
  if (t.length < 2) return false
  if (TITULO_SIMPLE.test(t) || TITULO_NUMERADO.test(t)) return true
  if (/^[\w\-:/.#%@${}\[\]()=<>,;'"`+*&|!?\\^~ ]*$/.test(t) && !ACENTOS.test(t) && !PALABRAS.test(t)) return false
  if (/^(https?:|\/|#|\.|bg-|text-|border-|flex|grid|rounded|w-|h-|p[xytblr]?-|m[xytblr]?-)/.test(t) && !ACENTOS.test(t)) return false
  return ACENTOS.test(t) || (t.split(/\s+/).length >= 2 && PALABRAS.test(t)) || /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(\s[A-Za-záéíóúñ]+){0,3}$/.test(t)
}

const ENTIDADES = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&apos;': "'" }
const limpiar = (s) => s.replace(/&[a-z#0-9]+;/gi, (e) => ENTIDADES[e] ?? e).replace(/\s+/g, ' ').trim()

function ficheros(dir, salida = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name)
    if (f.isDirectory()) { if (f.name !== 'i18n') ficheros(p, salida) } else if (/\.tsx?$/.test(f.name)) salida.push(p)
  }
  return salida
}

function dentroDe(n, pred) {
  for (let p = n.parent; p; p = p.parent) if (pred(p)) return true
  return false
}

/** Devuelve Map<texto, Set<fichero>> con todo lo que hay que traducir. */
function extraer() {
  const res = new Map()
  const ignorar = new Set(
    fs.existsSync(IGNORAR) ? fs.readFileSync(IGNORAR, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [],
  )
  const anadir = (texto, fichero) => {
    const t = limpiar(texto)
    if (!t || !/[A-Za-zÁ-ú]/.test(t)) return
    if (/^[/<]/.test(t) || /\.(jpe?g|png|webp|svg)\b/i.test(t) || ignorar.has(t)) return
    if (!res.has(t)) res.set(t, new Set())
    res.get(t).add(fichero)
  }
  for (const f of ficheros(SRC)) {
    const rel = path.relative(SRC, f).replaceAll(path.sep, '/')
    if (EXCLUIR.has(rel) || EXCLUIR_CARPETAS.some(c => rel.startsWith(c))) continue
    const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const esPrompt = (p) =>
      (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'prompt') ||
      (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name) && VARIABLES_PROMPT.test(p.name.text))
    const noEsUi = (p) => {
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p) || ts.isTypeNode(p)) return true
      if (ts.isJsxAttribute(p) && !ATRIBUTOS_TEXTO.has(p.name.getText())) return true
      if (ts.isCallExpression(p) && LLAMADAS_NO_UI.test(p.expression.getText())) return true
      if (ts.isNewExpression(p) && /^(Error|RegExp)$/.test(p.expression.getText())) return true
      if (ts.isThrowStatement(p)) return true
      return esPrompt(p)
    }
    const visitar = (n) => {
      if (ts.isJsxText(n)) {
        if (!/^[\W\d_]*$/.test(n.getText().trim())) anadir(n.getText(), rel)
      } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        if (esEspanol(n.text) && !dentroDe(n, noEsUi)) anadir(n.text, rel)
      } else if (ts.isTemplateExpression(n)) {
        const t = n.head.text + n.templateSpans.map((s, i) => `{${i}}` + s.literal.text).join('')
        if (esEspanol(t) && !dentroDe(n, noEsUi)) anadir(t, rel)
      }
      ts.forEachChild(n, visitar)
    }
    visitar(sf)
  }
  // Avisos que redacta la Edge Function (no pasan por src/): se muestran tal cual a la persona
  for (const t of MENSAJES_FUNCION) anadir(t, 'supabase/functions/gemini/index.ts')
  return res
}

const areaDe = (texto, ficheros) =>
  texto.length > LARGO_CONTENIDO || [...ficheros].some((f) => f.startsWith('lib/motores/')) ? 'contenido' : 'ui'

function leerDic(idioma, area) {
  const p = path.join(DIC, idioma, `${area}.json`)
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}
}
function escribirDic(idioma, area, dic) {
  const ordenado = Object.fromEntries(Object.entries(dic).sort(([a], [b]) => a.localeCompare(b, 'es')))
  fs.writeFileSync(path.join(DIC, idioma, `${area}.json`), JSON.stringify(ordenado, null, 1) + '\n')
}
const traducida = (dic, texto) => typeof dic[texto] === 'string' && dic[texto].trim() !== ''

function agrupar() {
  const todo = extraer()
  const porArea = { ui: new Map(), contenido: new Map() }
  for (const [t, fs_] of todo) porArea[areaDe(t, fs_)].set(t, fs_)
  return porArea
}

function claves() {
  const p = agrupar()
  const salida = {}
  for (const area of AREAS) for (const [t, fs_] of p[area]) salida[t] = { area, archivos: [...fs_].slice(0, 3) }
  fs.mkdirSync(TMP, { recursive: true })
  fs.writeFileSync(path.join(TMP, 'claves.json'), JSON.stringify(salida))
  console.log(`${Object.keys(salida).length} textos extraídos → scripts/.i18n/claves.json`)
}

function marcadores(s) { return (s.match(/\{\d+\}/g) ?? []).sort().join(',') }

// ── Órdenes ─────────────────────────────────────────────────

function estado() {
  const porArea = agrupar()
  const filas = []
  for (const area of AREAS) {
    const total = porArea[area].size
    for (const idioma of IDIOMAS) {
      const dic = leerDic(idioma, area)
      let ok = 0
      for (const t of porArea[area].keys()) if (traducida(dic, t)) ok++
      filas.push({ area, idioma, total, ok })
    }
  }
  console.log('área        idioma  traducidas / total   %')
  for (const f of filas) console.log(`${f.area.padEnd(11)} ${f.idioma.padEnd(6)} ${String(f.ok).padStart(6)} / ${String(f.total).padEnd(6)}  ${(100 * f.ok / (f.total || 1)).toFixed(1)}%`)
  // ficheros peor cubiertos (mirando el idioma menos avanzado de cada cadena)
  const porFichero = new Map()
  for (const area of AREAS) {
    const dics = IDIOMAS.map((i) => leerDic(i, area))
    for (const [t, fs_] of porArea[area]) {
      const completa = dics.every((d) => traducida(d, t))
      for (const f of fs_) {
        const r = porFichero.get(f) ?? { total: 0, falta: 0 }
        r.total++; if (!completa) r.falta++
        porFichero.set(f, r)
      }
    }
  }
  const peores = [...porFichero].filter(([, r]) => r.falta).sort((a, b) => b[1].falta - a[1].falta).slice(0, 15)
  console.log('\nFicheros con más cadenas sin traducir (en algún idioma):')
  for (const [f, r] of peores) console.log(`${String(r.falta).padStart(5)} / ${String(r.total).padEnd(5)} ${f}`)
}

function lote(area, n, filtro, excluir) {
  const porArea = agrupar()
  const dics = IDIOMAS.map((i) => leerDic(i, area))
  const patrones = filtro ? filtro.split(',') : null
  const pendientes = []
  for (const [t, fs_] of porArea[area]) {
    if (dics.every((d) => traducida(d, t))) continue
    if (patrones && ![...fs_].some((f) => patrones.some((p) => f.includes(p)))) continue
    if (excluir && [...fs_].every((f) => excluir.some((p) => f.includes(p)))) continue
    pendientes.push(t)
  }
  const elegidas = pendientes.slice(0, n)
  fs.mkdirSync(TMP, { recursive: true })
  const lineas = elegidas.map((t, i) => `${i + 1}\t${t}`)
  fs.writeFileSync(path.join(TMP, 'lote.tsv'), lineas.join('\n') + '\n')
  console.log(lineas.join('\n'))
  console.error(`\n[${elegidas.length} de ${pendientes.length} pendientes en «${area}»]`)
}

function fusionar(idioma, area, archivo) {
  if (!IDIOMAS.includes(idioma) || !AREAS.includes(area)) throw new Error('idioma o área no válidos')
  const lote = new Map(fs.readFileSync(path.join(TMP, 'lote.tsv'), 'utf8').split('\n').filter(Boolean).map((l) => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)] }))
  const dic = leerDic(idioma, area)
  let anadidas = 0
  const problemas = []
  for (const linea of fs.readFileSync(archivo, 'utf8').split('\n')) {
    if (!linea.trim()) continue
    const i = linea.search(/[\t§]/)
    const id = linea.slice(0, i).trim(), destino = linea.slice(i + 1).trim()
    const es = lote.get(id)
    if (es === undefined) { problemas.push(`id ${id}: no existe en el lote`); continue }
    if (!destino) { problemas.push(`id ${id}: traducción vacía`); continue }
    if (marcadores(es) !== marcadores(destino)) { problemas.push(`id ${id}: los marcadores {n} no coinciden («${es}» → «${destino}»)`); continue }
    dic[es] = destino
    anadidas++
  }
  const sinTraducir = [...lote.keys()].filter((id) => !(lote.get(id) in dic))
  escribirDic(idioma, area, dic)
  console.log(`${idioma}/${area}: ${anadidas} añadidas${sinTraducir.length ? `, ${sinTraducir.length} del lote sin traducción (ids: ${sinTraducir.slice(0, 20).join(',')})` : ''}`)
  for (const p of problemas) console.error('  ! ' + p)
  if (problemas.length) process.exitCode = 1
}

function faltan(idioma, area) {
  const porArea = agrupar()
  for (const a of area ? [area] : AREAS) {
    const dic = leerDic(idioma, a)
    const f = [...porArea[a].keys()].filter((t) => !traducida(dic, t))
    console.log(`# ${a}: ${f.length} sin traducir`)
    f.slice(0, 200).forEach((t) => console.log(t))
  }
}

// Una traducción que en realidad es la de otra frase (pasó con 38 textos de la carta natal al fusionar un lote por posición):
// la longitud se dispara o se hunde, o las cifras cambian a la vez que la longitud. Sin falsos positivos conocidos.
const cifras = (t) => (t.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.')).sort().join('|')
// Fragmentos de frases legales cortados a mitad de línea: en alemán el verbo se desplaza y la traducción queda muy corta a propósito.
const FRAGMENTOS = new Set(['indemnizará y mantendrá indemne a', 'Los consultores registrados en'])
function desalineada(es, d) {
  if (es.length < 12 || FRAGMENTOS.has(es)) return false
  const r = (d.length + 1) / (es.length + 1)
  return r > 2.6 || r < 0.3 || (cifras(es) !== cifras(d) && (r > 1.8 || r < 0.55))
}

function comprobar() {
  let fallos = 0
  for (const idioma of IDIOMAS) for (const area of AREAS) {
    const dic = leerDic(idioma, area)
    for (const [es, d] of Object.entries(dic)) {
      if (typeof d !== 'string' || !d.trim()) { console.error(`${idioma}/${area}: vacía «${es}»`); fallos++ }
      else if (marcadores(es) !== marcadores(d)) { console.error(`${idioma}/${area}: marcadores distintos «${es}» → «${d}»`); fallos++ }
      else if (desalineada(es, d)) { console.error(`${idioma}/${area}: parece la traducción de otra frase «${es}» → «${d}»`); fallos++ }
      // Se admiten saltos de párrafo (\n\n) deliberados, p. ej. el saludo de la guía; no líneas sueltas ni tabuladores
      else if (/[\r\t]/.test(d) || /\n/.test(d.replace(/\n\n/g, ''))) { console.error(`${idioma}/${area}: salto de línea suelto o tabulador en «${es}»`); fallos++ }
    }
  }
  console.log(fallos ? `${fallos} problemas` : 'Diccionarios correctos')
  process.exitCode = fallos ? 1 : 0
}

const [orden, ...args] = process.argv.slice(2)
if (orden === 'estado') estado()
else if (orden === 'lote') {
  const opcion = (nombre) => (args.includes(nombre) ? args[args.indexOf(nombre) + 1] : null)
  lote(args[0], Number(args[1] ?? 100), opcion('--archivos'), opcion('--excluir')?.split(','))
}
else if (orden === 'fusionar') fusionar(args[0], args[1], args[2])
else if (orden === 'faltan') faltan(args[0], args[1])
else if (orden === 'claves') claves()
else if (orden === 'comprobar') comprobar()
else console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(2, 14).join('\n').replaceAll('// ', ''))
