// src/lib/origen.ts
// ============================================================
// Semitua — De dónde llega cada visita (para saber qué publicación o enlace trae gente)
//
// Módulo puro (sin React ni Supabase) para poder probarlo desde Node. Guarda solo dos cosas, ambas cortas:
//   · origen:  la fuente del enlace (`?utm_source=` o `?ref=`) o, si no hay, el DOMINIO desde el que llegó la
//              persona (nunca la dirección completa, ni su ruta ni lo que lleve detrás), o «directo».
//   · campana: el nombre de campaña del enlace (`?utm_campaign=`), si lo trae.
// No se consulta a ningún tercero y no se usa la IP.
//
// Cómo se respeta el consentimiento: `iniciarCapturaDeOrigen` solo guarda el resultado en MEMORIA (una
// variable del módulo, que desaparece al cerrar la pestaña). Nada llega a `sessionStorage` ni a la base de
// datos hasta que `origenParaEvento` se llama, y `useAnalytics` solo lo llama después de comprobar que la
// persona aceptó las analíticas.
// ============================================================

export interface Origen {
  origen: string
  campana: string | null
}

export interface Almacen {
  getItem(clave: string): string | null
  setItem(clave: string, valor: string): void
}

export const CLAVE_ORIGEN = 'universe_origen'
const MAX = 40

/** Dominios de la propia web: llegar desde ellos no es una fuente nueva. */
const PROPIOS = ['semitua.com']

// Buscadores y redes: varios dominios (l.instagram.com, lm.facebook.com, t.co…) cuentan como una sola fuente.
const ALIAS: [RegExp, string][] = [
  [/(^|\.)google\./, 'google'],
  [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  [/(^|\.)ecosia\.org$/, 'ecosia'],
  [/(^|\.)yahoo\./, 'yahoo'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(facebook|fb)\.com$/, 'facebook'],
  [/^(t\.co|twitter\.com|x\.com)$/, 'x'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)pinterest\./, 'pinterest'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
  [/(^|\.)(t\.me|telegram\.org)$/, 'telegram'],
]

/** Deja solo minúsculas, cifras, punto, guion y guion bajo; recorta a 40. Vacío → null. */
export function limpiar(valor: string | null | undefined): string | null {
  if (!valor) return null
  const s = String(valor)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_.-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, MAX)
    .replace(/[-.]+$/g, '')
  return s || null
}

/** Dominio del referrer sin «www.», o null si no es una URL válida. */
export function dominioDe(referrer: string | null | undefined): string | null {
  if (!referrer) return null
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '')
    return host || null
  } catch {
    return null
  }
}

const esPropio = (host: string, hostPropio: string) => {
  const propios = [...PROPIOS, hostPropio.toLowerCase().replace(/^www\./, '')]
  return propios.some(p => p && (host === p || host.endsWith('.' + p)))
}

/**
 * @param search     `location.search`
 * @param referrer   `document.referrer`
 * @param hostPropio `location.hostname` (para no contar la navegación interna como fuente)
 */
export function detectarOrigen(search: string, referrer: string, hostPropio: string): Origen {
  let params: URLSearchParams
  try { params = new URLSearchParams(search || '') } catch { params = new URLSearchParams() }

  const campana = limpiar(params.get('utm_campaign'))
  const fuente = limpiar(params.get('utm_source')) ?? limpiar(params.get('ref'))
  if (fuente) return { origen: fuente, campana }

  const host = dominioDe(referrer)
  if (host && !esPropio(host, hostPropio)) {
    const alias = ALIAS.find(([re]) => re.test(host))
    return { origen: alias ? alias[1] : (limpiar(host) ?? 'directo'), campana }
  }
  return { origen: 'directo', campana }
}

// ── Captura en memoria al arrancar y lectura por sesión ──────────────────────────────────────

let pendiente: Origen | null = null

/** Se llama una vez al arrancar la app. Solo guarda en memoria: no escribe nada en el dispositivo. */
export function iniciarCapturaDeOrigen(search: string, referrer: string, hostPropio: string): void {
  try {
    pendiente = detectarOrigen(search, referrer, hostPropio)
  } catch {
    pendiente = null
  }
}

function leer(almacen: Almacen): Origen | null {
  try {
    const crudo = almacen.getItem(CLAVE_ORIGEN)
    if (!crudo) return null
    const o = JSON.parse(crudo)
    const origen = limpiar(o?.o)
    return origen ? { origen, campana: limpiar(o?.c) } : null
  } catch {
    return null
  }
}

/**
 * Origen que debe llevar el evento. Solo se llama con consentimiento.
 * Dentro de una sesión siempre es el mismo (el que la abrió). Al abrir una sesión se usa el de esta
 * carga de la página, una sola vez: una sesión posterior en la misma pestaña (tras 30 min parado)
 * cuenta como «directo», porque el enlace con el que se entró ya no es el motivo de la visita.
 */
export function origenParaEvento(almacen: Almacen, nuevaSesion: boolean): Origen {
  const guardado = leer(almacen)
  if (!nuevaSesion && guardado) {
    pendiente = null // la carga de esta página ya no abre ninguna sesión: no debe aplicarse a una posterior
    return guardado
  }

  const o = pendiente ?? { origen: 'directo', campana: null }
  pendiente = null
  try { almacen.setItem(CLAVE_ORIGEN, JSON.stringify({ o: o.origen, c: o.campana })) } catch { /* sin almacenamiento */ }
  return o
}
