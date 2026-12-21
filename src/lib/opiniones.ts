// src/lib/opiniones.ts
// ============================================================
// Semitua — Opiniones de la beta (módulo puro, sin React ni Supabase, para probarlo desde Node)
//
// Qué se guarda: lo que la persona escribe a propósito, el tipo, la ruta de la pantalla (solo la ruta,
// ver `medicion.ts`) y el idioma. La tabla es `beta_opiniones` (migración 20261222000000).
// ============================================================

export const MAX_OPINION = 1000
export const MIN_OPINION = 3
/** Segundos mínimos entre dos envíos desde el mismo dispositivo (evita pulsar dos veces y el ruido). */
export const ESPERA_ENTRE_ENVIOS_S = 30

export type TipoOpinion = 'fallo' | 'idea' | 'otro'

export const TIPOS_OPINION: { id: TipoOpinion; etiqueta: string }[] = [
  { id: 'fallo', etiqueta: 'Algo no funciona' },
  { id: 'idea', etiqueta: 'Una idea' },
  { id: 'otro', etiqueta: 'Otra cosa' },
]

/** Quita espacios sobrantes, unifica saltos de línea, colapsa líneas en blanco y corta al máximo. */
export function limpiarOpinion(texto: string): string {
  return String(texto ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_OPINION)
}

export function opinionValida(texto: string): boolean {
  const n = limpiarOpinion(texto).length
  return n >= MIN_OPINION && n <= MAX_OPINION
}

export function tipoValido(t: unknown): t is TipoOpinion {
  return t === 'fallo' || t === 'idea' || t === 'otro'
}

/** ¿Han pasado los segundos de espera desde el último envío? (`ultimoMs` = 0 si nunca se envió) */
export function puedeEnviar(ultimoMs: number, ahoraMs: number): boolean {
  if (!Number.isFinite(ultimoMs) || ultimoMs <= 0) return true
  if (ultimoMs > ahoraMs) return true // reloj cambiado: no bloquees a nadie para siempre
  return ahoraMs - ultimoMs >= ESPERA_ENTRE_ENVIOS_S * 1000
}
