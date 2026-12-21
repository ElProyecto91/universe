// src/i18n/motor.ts
// ============================================================
// Semitua — Motor de idiomas
//
// Cómo funciona (léelo antes de tocar textos):
//  · El texto en español del código es la clave del diccionario. No hay que envolver nada en
//    funciones: los textos que se pintan (nodos de texto, placeholder, title, aria-label, alt)
//    se traducen al aparecer en pantalla, buscando el texto exacto en el diccionario.
//  · Para el español no se carga nada y no se observa nada: cero coste y cero riesgo.
//  · Si un texto no está en el diccionario se ve en español: nunca falta una pantalla.
//  · Un texto con partes variables se escribe en el diccionario con marcadores: «Hola {0}».
//  · Lo que no se pinta como texto (título de la pestaña, texto para compartir…) se traduce con t().
//  · Las respuestas de la IA no pasan por aquí: llegan ya en el idioma elegido (ver ia.ts).
//
// Diccionarios: src/i18n/diccionarios/<idioma>/ui.json (interfaz, se espera al arrancar) y
// contenido.json (significados y textos largos, llega en segundo plano). Formato: { "español": "traducción" }.
// ============================================================

import { IDIOMAS, IDIOMA_BASE, esIdioma, type IdiomaCodigo, type IdiomaExtranjero } from './idiomas'

const CLAVE_ALMACEN = 'idioma'
const PARAMETRO_URL = 'lang'
export const EVENTO_IDIOMA_LISTO = 'semitua:idioma-listo'

// Si el diccionario tarda más que esto en bajar, la app arranca igualmente y se traduce al llegar
const ESPERA_MAX_MS = 1500

type Diccionario = Record<string, string>
type Modulo = { default: Diccionario }
const CARGADORES: Record<IdiomaExtranjero, { ui: () => Promise<Modulo>; contenido: () => Promise<Modulo> }> = {
  en: { ui: () => import('./diccionarios/en/ui.json'), contenido: () => import('./diccionarios/en/contenido.json') },
  pt: { ui: () => import('./diccionarios/pt/ui.json'), contenido: () => import('./diccionarios/pt/contenido.json') },
  fr: { ui: () => import('./diccionarios/fr/ui.json'), contenido: () => import('./diccionarios/fr/contenido.json') },
  it: { ui: () => import('./diccionarios/it/ui.json'), contenido: () => import('./diccionarios/it/contenido.json') },
  de: { ui: () => import('./diccionarios/de/ui.json'), contenido: () => import('./diccionarios/de/contenido.json') },
}

// ── Estado ──────────────────────────────────────────────────

let idioma: IdiomaCodigo = IDIOMA_BASE
const exactas = new Map<string, string>()
let patrones: Array<{ re: RegExp; destino: string }> = []
const memo = new Map<string, string | null>()
let observador: MutationObserver | null = null

export function idiomaActual(): IdiomaCodigo {
  return idioma
}

/** Código para toLocaleDateString y similares: 'es-ES', 'en-GB'… */
export function localeActual(): string {
  return IDIOMAS.find(i => i.codigo === idioma)?.locale ?? 'es-ES'
}

// ── Elegir idioma ───────────────────────────────────────────

function leerAlmacen(): string | null {
  try { return localStorage.getItem(CLAVE_ALMACEN) } catch { return null }
}

function esRobot(): boolean {
  return typeof navigator !== 'undefined' && /bot|crawl|spider|lighthouse|prerender|headless/i.test(navigator.userAgent)
}

// Lenguas de España que no tenemos: se quedan en español, no en inglés
const COMO_ESPANOL = new Set(['ca', 'gl', 'eu', 'oc', 'ast'])

/**
 * Orden: ?lang=xx de la URL → elección guardada → idioma del navegador → español.
 * Los robots de búsqueda ven siempre español (es el idioma de las páginas indexadas).
 */
export function detectarIdioma(): IdiomaCodigo {
  try {
    const url = new URLSearchParams(window.location.search).get(PARAMETRO_URL)
    if (esIdioma(url)) {
      try { localStorage.setItem(CLAVE_ALMACEN, url) } catch { /* sin almacenamiento */ }
      return url
    }
    const guardado = leerAlmacen()
    if (esIdioma(guardado)) return guardado
    if (esRobot()) return IDIOMA_BASE
    const preferidos = navigator.languages?.length ? navigator.languages : [navigator.language]
    for (const pref of preferidos) {
      const base = (pref || '').toLowerCase().split('-')[0]
      if (esIdioma(base)) return base
      if (COMO_ESPANOL.has(base)) return IDIOMA_BASE
    }
    // Un idioma que no tenemos: el inglés se entiende mejor que el español
    return preferidos.length && preferidos[0] ? 'en' : IDIOMA_BASE
  } catch {
    return IDIOMA_BASE
  }
}

/** Guarda la elección y recarga: así todo (textos, fechas, caché de IA) arranca en el idioma nuevo. */
export function cambiarIdioma(nuevo: IdiomaCodigo): void {
  if (!esIdioma(nuevo)) return
  try { localStorage.setItem(CLAVE_ALMACEN, nuevo) } catch { /* sin almacenamiento */ }
  try {
    const url = new URL(window.location.href)
    url.searchParams.delete(PARAMETRO_URL)
    window.location.assign(url.toString())
  } catch {
    window.location.reload()
  }
}

// ── Traducir ────────────────────────────────────────────────

function normalizar(s: string): string {
  return s.replace(/\s+/g, ' ')
}

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function anadirDiccionario(d: Diccionario): void {
  for (const [es, destino] of Object.entries(d)) {
    if (!destino || destino === es) continue
    const clave = normalizar(es.trim())
    exactas.set(clave, destino)
    if (/\{\d+\}/.test(clave)) {
      const re = new RegExp('^' + clave.split(/\{\d+\}/).map(escaparRegex).join('([\\s\\S]+?)') + '$')
      patrones.push({ re, destino })
    }
  }
  // Los más específicos (más texto fijo) primero
  patrones.sort((a, b) => b.re.source.length - a.re.source.length)
  memo.clear()
}

function buscar(nucleo: string): string | null {
  const clave = normalizar(nucleo)
  const directa = exactas.get(clave)
  if (directa !== undefined) return directa
  if (!patrones.length || clave.length > 400) return null
  const guardada = memo.get(clave)
  if (guardada !== undefined) return guardada
  let res: string | null = null
  for (const p of patrones) {
    const r = p.re.exec(clave)
    if (r) {
      // Las partes variables también se traducen si están en el diccionario (p. ej. un signo)
      res = p.destino.replace(/\{(\d+)\}/g, (_, i) => {
        const parte = r[Number(i) + 1] ?? ''
        return exactas.get(normalizar(parte.trim())) ?? parte
      })
      break
    }
  }
  if (memo.size > 4000) memo.clear()
  memo.set(clave, res)
  return res
}

/** Traduce un texto en español (conserva los espacios de los extremos). Sin traducción: lo devuelve igual. */
export function traducir(es: string): string {
  if (idioma === IDIOMA_BASE || !es) return es
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(es)
  if (!m || !m[2]) return es
  const destino = buscar(m[2])
  return destino === null ? es : m[1] + destino + m[3]
}

/** Para textos que no se pintan como nodo de texto. Admite marcadores: t('Hola {0}', [nombre]). */
export function t(es: string, vars?: ReadonlyArray<string | number>): string {
  const base = traducir(es)
  return vars ? base.replace(/\{(\d+)\}/g, (_, i) => String(vars[Number(i)] ?? '')) : base
}

// ── Traducción de lo que ya está en pantalla ────────────────

const ATRIBUTOS = ['placeholder', 'title', 'aria-label', 'alt']
const ETIQUETAS_IGNORADAS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA'])

/**
 * ¿Se puede traducir lo que hay en este elemento? Un <textarea> no se toca por dentro (es lo que escribe la persona),
 * pero su atributo `placeholder` sí es texto de la interfaz y se traduce (`paraAtributo`).
 */
function permitido(el: Element | null, paraAtributo = false): boolean {
  if (!el) return true
  if (ETIQUETAS_IGNORADAS.has(el.tagName) && !(paraAtributo && el.tagName === 'TEXTAREA')) return false
  return !el.closest('[translate="no"]')
}

function traducirNodo(n: Text): void {
  const v = n.nodeValue
  if (!v || v.length < 2) return
  const nuevo = traducir(v)
  if (nuevo !== v && permitido(n.parentElement)) n.nodeValue = nuevo
}

function traducirAtributo(el: Element, nombre: string): void {
  const v = el.getAttribute(nombre)
  if (!v) return
  const nuevo = traducir(v)
  if (nuevo !== v && permitido(el, true)) el.setAttribute(nombre, nuevo)
}

function procesar(raiz: Node): void {
  if (raiz.nodeType === Node.TEXT_NODE) { traducirNodo(raiz as Text); return }
  if (raiz.nodeType !== Node.ELEMENT_NODE) return
  const el = raiz as Element
  const caminante = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let nodo: Node | null
  while ((nodo = caminante.nextNode())) traducirNodo(nodo as Text)
  const selector = ATRIBUTOS.map(a => `[${a}]`).join(',')
  if (el.matches(selector)) ATRIBUTOS.forEach(a => traducirAtributo(el, a))
  el.querySelectorAll(selector).forEach(e => ATRIBUTOS.forEach(a => traducirAtributo(e, a)))
}

function iniciarObservador(): void {
  if (observador || typeof MutationObserver === 'undefined') return
  observador = new MutationObserver(registros => {
    for (const r of registros) {
      if (r.type === 'childList') r.addedNodes.forEach(procesar)
      else if (r.type === 'characterData') traducirNodo(r.target as Text)
      else if (r.type === 'attributes' && r.attributeName) traducirAtributo(r.target as Element, r.attributeName)
    }
  })
  observador.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS,
  })
}

async function cargar(cargador: () => Promise<Modulo>, etiqueta: string): Promise<void> {
  try {
    const modulo = await cargador()
    anadirDiccionario(modulo.default)
    procesar(document.documentElement)
    window.dispatchEvent(new Event(EVENTO_IDIOMA_LISTO))
  } catch (err) {
    // Sin diccionario la app sigue en español: mejor eso que una pantalla vacía
    console.error(`[i18n] no se pudo cargar ${etiqueta}`, err)
  }
}

/**
 * Se llama una vez antes de pintar la app. Nunca lanza: ante cualquier problema la app arranca en español.
 * El diccionario de interfaz se espera como mucho ESPERA_MAX_MS; el de contenido llega después.
 */
export async function prepararIdioma(): Promise<IdiomaCodigo> {
  try {
    const elegido = detectarIdioma()
    idioma = elegido
    document.documentElement.lang = elegido
    if (elegido === 'es') return elegido
    iniciarObservador()
    const c = CARGADORES[elegido]
    const ui = cargar(c.ui, `${elegido}/ui`)
    void cargar(c.contenido, `${elegido}/contenido`)
    await Promise.race([ui, new Promise<void>(r => setTimeout(r, ESPERA_MAX_MS))])
  } catch (err) {
    console.error('[i18n] arranque en español por un problema', err)
    idioma = IDIOMA_BASE
  }
  return idioma
}
