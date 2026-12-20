// src/lib/consentimiento.ts
// ============================================================
// Semitua — Consentimiento de cookies y analítica
//
// Un solo lugar para leer y guardar la decisión de la persona. La analítica (useAnalytics)
// solo se registra si dijo que sí: antes de decidir, o si eligió «Solo necesarias», no se
// guarda ningún evento de uso.
// ============================================================

const CLAVE = 'cookies_consentimiento'
export const EVENTO_PREFERENCIAS_COOKIES = 'semitua:cookies'
/** Se emite al guardar una decisión: así la pantalla que ya está abierta se anota (sin esto, la primera página vista se perdía). */
export const EVENTO_CONSENTIMIENTO = 'semitua:consentimiento'

export interface Consentimiento {
  fecha: string
  tecnicas: boolean
  analiticas: boolean
  version: string
}

export function leerConsentimiento(): Consentimiento | null {
  try {
    const crudo = localStorage.getItem(CLAVE)
    if (!crudo) return null
    const c = JSON.parse(crudo)
    return c && typeof c === 'object' ? (c as Consentimiento) : null
  } catch {
    return null
  }
}

export function guardarConsentimiento(analiticas: boolean): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({
      fecha: new Date().toISOString(),
      tecnicas: true,
      analiticas,
      version: '1.0',
    } satisfies Consentimiento))
  } catch { /* sin almacenamiento: la decisión no se podrá recordar */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_CONSENTIMIENTO))
}

/** ¿Ha aceptado la analítica? Sin decisión previa cuenta como que no. */
export function analiticasPermitidas(): boolean {
  return leerConsentimiento()?.analiticas === true
}

/** Borra la decisión y vuelve a enseñar el banner. */
export function reabrirPreferenciasCookies(): void {
  try { localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_PREFERENCIAS_COOKIES))
}
