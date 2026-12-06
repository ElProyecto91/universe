// src/i18n/idiomas.ts
// ============================================================
// Semitua — Idiomas disponibles
//
// El español es el idioma de origen: el texto del código ES la clave del diccionario, así que
// el español no necesita diccionario ni cambia en nada. Los demás idiomas viven en
// src/i18n/diccionarios/<idioma>/{ui,contenido}.json.
// ============================================================

export const IDIOMAS = [
  { codigo: 'es', nombre: 'Español', locale: 'es-ES' },
  { codigo: 'en', nombre: 'English', locale: 'en-GB' },
  { codigo: 'pt', nombre: 'Português', locale: 'pt-PT' },
  { codigo: 'fr', nombre: 'Français', locale: 'fr-FR' },
  { codigo: 'it', nombre: 'Italiano', locale: 'it-IT' },
  { codigo: 'de', nombre: 'Deutsch', locale: 'de-DE' },
] as const

export type IdiomaCodigo = typeof IDIOMAS[number]['codigo']
export type IdiomaExtranjero = Exclude<IdiomaCodigo, 'es'>

export const IDIOMA_BASE: IdiomaCodigo = 'es'

export function esIdioma(valor: unknown): valor is IdiomaCodigo {
  return typeof valor === 'string' && IDIOMAS.some(i => i.codigo === valor)
}
