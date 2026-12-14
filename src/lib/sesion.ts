// src/lib/sesion.ts
// ============================================================
// Semitua — Sesión de analítica y número de sesión (cuántas veces ha vuelto este dispositivo)
//
// Módulo puro (sin React ni Supabase) para poder probarlo desde Node: recibe los almacenes como parámetro.
//
// Antes, `useAnalytics` leía `universe_num_sesiones` pero nada lo escribía: toda sesión salía como «primera»
// y no se podía saber si alguien volvía. Ahora una sesión nueva empieza cuando no hay sesión en la pestaña o
// han pasado más de 30 minutos sin actividad (la definición habitual), y cada sesión nueva suma uno al contador.
//
// Solo se debe llamar después de comprobar el consentimiento de analíticas: no guarda nada antes.
// ============================================================

export interface Almacen {
  getItem(clave: string): string | null
  setItem(clave: string, valor: string): void
}

export const CLAVE_ID = 'universe_session_id'
export const CLAVE_ULTIMA = 'universe_ultima_actividad'
export const CLAVE_NUM_SESIONES = 'universe_num_sesiones'

/** Sin actividad durante este tiempo, el siguiente evento abre una sesión nueva. */
export const INACTIVIDAD_MS = 30 * 60 * 1000

export interface Sesion {
  id: string
  /** 1 la primera vez que se ve este dispositivo, 2 la segunda sesión… */
  numero: number
  /** true solo en el evento que abre la sesión */
  nueva: boolean
}

const entero = (valor: string | null): number => {
  const n = parseInt(valor ?? '', 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * @param local   almacén que sobrevive al cierre (localStorage): guarda el contador
 * @param sesion  almacén de la pestaña (sessionStorage): guarda el id y la última actividad
 * @param ahora   instante actual, en milisegundos
 * @param nuevoId generador del id (inyectable para las pruebas)
 */
export function sesionActual(
  local: Almacen,
  sesion: Almacen,
  ahora: number,
  nuevoId: () => string = () => Math.random().toString(36).substring(2) + ahora.toString(36),
): Sesion {
  const id = sesion.getItem(CLAVE_ID)
  const ultima = entero(sesion.getItem(CLAVE_ULTIMA))
  const caducada = !id || ahora - ultima > INACTIVIDAD_MS

  sesion.setItem(CLAVE_ULTIMA, String(ahora))

  if (!caducada) return { id, numero: Math.max(entero(local.getItem(CLAVE_NUM_SESIONES)), 1), nueva: false }

  const numero = entero(local.getItem(CLAVE_NUM_SESIONES)) + 1
  const idNuevo = nuevoId()
  local.setItem(CLAVE_NUM_SESIONES, String(numero))
  sesion.setItem(CLAVE_ID, idNuevo)
  return { id: idNuevo, numero, nueva: true }
}
