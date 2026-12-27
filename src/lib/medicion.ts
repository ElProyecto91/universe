// src/lib/medicion.ts
// ============================================================
// Semitua — Qué páginas se miden y cuánto tiempo se pasa en ellas
//
// Módulo puro (sin React ni Supabase) para poder probarlo desde Node. Lo usan `useAnalytics` (cada evento
// lleva la ruta donde ocurrió) y `MedirNavegacion` (una «página vista» por cambio de pantalla y el tiempo
// que la pantalla estuvo a la vista).
//
// Qué se guarda (solo si la persona aceptó las analíticas): la RUTA de la web, como `/hoy` o
// `/simbolos/serpiente`. Nunca el `?` ni el `#` (ahí van correos, códigos y utm), nunca lo que la persona
// escribe, y las partes de la ruta que parecen un identificador privado se sustituyen por `:id`.
// Las pantallas internas (administración, panel de expertos, sesiones con un experto, retorno de la
// autenticación) no se miden.
// ============================================================

import { limpiar } from './origen'

const MAX_RUTA = 60
const MAX_DETALLE = 40

/** Pantallas que nunca se miden: son internas o llevan datos de una sola persona. */
const NO_MEDIBLES: RegExp[] = [
  /^\/admin(\/|$)/,
  /^\/panel-experto(\/|$)/,
  /^\/auth\/callback(\/|$)/,
  /^\/sesion(\/|$)/,
]

const PARECE_ID = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{24,}|\d{6,})$/i

/**
 * Ruta normalizada para guardarla, o null si esa pantalla no se mide.
 * `/Hoy/?utm_source=x#a` → `/hoy`; `/experto/3f2c…uuid` → `/experto/:id`.
 */
export function rutaMedible(pathname: string | null | undefined): string | null {
  if (!pathname || typeof pathname !== 'string') return null
  // Por si llega una dirección completa: solo cuenta la ruta, sin consulta ni fragmento
  let ruta = pathname.split('#')[0].split('?')[0].trim().toLowerCase()
  if (!ruta.startsWith('/')) return null
  ruta = ruta.replace(/\/{2,}/g, '/')
  if (ruta.length > 1) ruta = ruta.replace(/\/+$/, '')
  if (NO_MEDIBLES.some(r => r.test(ruta))) return null
  const partes = ruta.split('/').map(p => (PARECE_ID.test(p) ? ':id' : p.replace(/[^a-z0-9_.:-]+/g, '-')))
  const limpia = partes.join('/').slice(0, MAX_RUTA).replace(/\/$/, '')
  return limpia === '' ? '/' : limpia
}

/** Texto corto y controlado para el campo `detalle` (qué botón, qué código, qué plan). Vacío → null. */
export function detalleMedible(valor: string | null | undefined): string | null {
  const limpio = limpiar(valor)
  return limpio ? limpio.slice(0, MAX_DETALLE) : null
}

/** Acciones que se anotan además de las aperturas y lecturas. El nombre es el `evento` guardado. */
export const EVENTOS_ACCION = [
  'instalacion_pwa',
  'compartir',
  'escucha_voz',
  'fallo_ia',
  'registro_enviado',
  'sesion_iniciada',
  'lista_espera',
  'push_activado',
  'lilith_calculada',
  'agrupar_regiones',
] as const
export type EventoAccion = (typeof EVENTOS_ACCION)[number]

// ── Tiempo a la vista ───────────────────────────────────────

/** Por debajo de esto no se anota (un rebote al instante) y por encima se descarta (pestaña olvidada). */
export const PERMANENCIA_MIN_MS = 1_000
export const PERMANENCIA_MAX_MS = 30 * 60 * 1000

/** Devuelve los milisegundos si son una permanencia creíble; si no, null. */
export function permanenciaValida(ms: number): number | null {
  if (!Number.isFinite(ms)) return null
  const redondeada = Math.round(ms)
  return redondeada >= PERMANENCIA_MIN_MS && redondeada <= PERMANENCIA_MAX_MS ? redondeada : null
}

/**
 * Cronómetro que solo cuenta el tiempo con la pantalla a la vista (una pestaña en segundo plano no suma).
 * Recibe el reloj como parámetro para poder probarlo.
 */
export function crearCronometro(ahora: number, visible = true) {
  let acumulado = 0
  let desde: number | null = visible ? ahora : null
  return {
    /** La pantalla pasa a segundo plano. */
    pausar(t: number) {
      if (desde !== null) { acumulado += Math.max(0, t - desde); desde = null }
    },
    /** La pantalla vuelve a verse. */
    seguir(t: number) {
      if (desde === null) desde = t
    },
    /** Milisegundos a la vista hasta ahora. */
    leer(t: number): number {
      return acumulado + (desde !== null ? Math.max(0, t - desde) : 0)
    },
    /** Pone a cero (tras anotar la permanencia sin cambiar de pantalla). */
    reiniciar(t: number, sigueVisible: boolean) {
      acumulado = 0
      desde = sigueVisible ? t : null
    },
  }
}
