// src/lib/decisiones.ts
// ============================================================
// Semitua — Laboratorio de decisiones
// Ayuda a pensar una decisión con una matriz sencilla: entre 2 y 4 opciones, entre 2 y 6 criterios con un peso del 1 al 5 y una nota del 1 al 5
// de cada opción en cada criterio. El resultado es una suma ponderada y una comprobación de qué criterio inclina la balanza.
// Es una herramienta para ordenar el pensamiento, no un oráculo: no predice qué saldrá bien, no decide por la persona y avisa cuando la
// diferencia es pequeña. Sin IA y sin red; lo que se escribe solo vive en este navegador.
// Módulo puro (sin React ni red): lo prueba Node.
// ============================================================

export const RUTA_DECISIONES = '/laboratorio-de-decisiones'

export const MIN_OPCIONES = 2
export const MAX_OPCIONES = 4
export const MIN_CRITERIOS = 2
export const MAX_CRITERIOS = 6
export const MAX_TEXTO = 60
export const MAX_PREGUNTA = 120

/** Criterios de ejemplo para tocar y añadir (son claves del diccionario) */
export const CRITERIOS_SUGERIDOS: readonly string[] = [
  'Dinero', 'Tiempo libre', 'Ilusión', 'Seguridad', 'Salud', 'Relaciones', 'Aprender', 'Libertad', 'Familia', 'Tranquilidad',
]

export const NIVELES_PESO: readonly string[] = ['Poco importante', 'Algo importante', 'Importante', 'Muy importante', 'Imprescindible']
export const NIVELES_NOTA: readonly string[] = ['Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien']

export interface Criterio { nombre: string; peso: number }

export interface Decision {
  pregunta: string
  opciones: string[]
  criterios: Criterio[]
  /** notas[i][j]: nota de la opción i en el criterio j (1 a 5; 0 = sin puntuar) */
  notas: number[][]
}

export const decisionVacia = (): Decision => ({ pregunta: '', opciones: ['', ''], criterios: [], notas: [[], []] })

const limpiar = (s: unknown, max: number): string => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const entero = (n: unknown, min: number, max: number): number | null => (typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : null)

/** Cuántas opciones tienen nombre */
export const opcionesNombradas = (d: Decision): number => d.opciones.filter(o => limpiar(o, MAX_TEXTO) !== '').length

/** Hay entre 2 y 4 opciones con nombre y no se repite ninguna (sin mayúsculas ni tildes) */
export function opcionesValidas(opciones: readonly string[]): boolean {
  const hechas = opciones.map(o => limpiar(o, MAX_TEXTO)).filter(Boolean)
  if (hechas.length < MIN_OPCIONES || hechas.length > MAX_OPCIONES) return false
  return new Set(hechas.map(clave)).size === hechas.length
}

export function clave(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function criteriosValidos(criterios: readonly Criterio[]): boolean {
  if (criterios.length < MIN_CRITERIOS || criterios.length > MAX_CRITERIOS) return false
  if (!criterios.every(c => limpiar(c.nombre, MAX_TEXTO) !== '' && entero(c.peso, 1, 5) !== null)) return false
  return new Set(criterios.map(c => clave(c.nombre))).size === criterios.length
}

/** Añade un criterio (con peso 3) si cabe y no está repetido */
export function agregarCriterio(criterios: readonly Criterio[], nombre: string): Criterio[] {
  const n = limpiar(nombre, MAX_TEXTO)
  if (!n || criterios.length >= MAX_CRITERIOS || criterios.some(c => clave(c.nombre) === clave(n))) return [...criterios]
  return [...criterios, { nombre: n, peso: 3 }]
}

export const quitarCriterio = (criterios: readonly Criterio[], i: number): Criterio[] => criterios.filter((_, k) => k !== i)

/** Deja la matriz de notas con la forma justa (opciones × criterios), conservando lo ya puntuado */
export function ajustarNotas(d: Decision): Decision {
  const notas = d.opciones.map((_, i) => d.criterios.map((__, j) => entero(d.notas[i]?.[j], 0, 5) ?? 0))
  return { ...d, notas }
}

/** Todas las casillas de la matriz tienen una nota de 1 a 5 */
export function notasCompletas(d: Decision): boolean {
  if (d.notas.length !== d.opciones.length) return false
  return d.notas.every(fila => fila.length === d.criterios.length && fila.every(n => entero(n, 1, 5) !== null))
}

export const decisionCompleta = (d: Decision): boolean => opcionesValidas(d.opciones) && criteriosValidos(d.criterios) && notasCompletas(d)

/** Puntos de cada opción sobre 100: suma de peso × nota dividida entre el máximo posible (todo en 5) */
export function totales(d: Decision, sin: number | null = null): number[] {
  const usados = d.criterios.map((c, j) => ({ c, j })).filter(x => x.j !== sin)
  const maximo = usados.reduce((s, x) => s + x.c.peso * 5, 0)
  if (maximo === 0) return d.opciones.map(() => 0)
  return d.opciones.map((_, i) => Math.round((usados.reduce((s, x) => s + x.c.peso * (d.notas[i]?.[x.j] ?? 0), 0) / maximo) * 100))
}

/** Posiciones de las opciones de mejor a peor (a igualdad, se respeta el orden en que se escribieron) */
export function ranking(d: Decision): number[] {
  const t = totales(d)
  return t.map((_, i) => i).sort((a, b) => t[b] - t[a] || a - b)
}

export type Claridad = 'clara' | 'ajustada' | 'empate'

/** Diferencia entre la primera y la segunda opción: ≥10 puntos es clara, de 1 a 9 es ajustada y 0 es empate */
export function claridad(d: Decision): { tipo: Claridad; diferencia: number } {
  const t = totales(d).sort((a, b) => b - a)
  const diferencia = t.length < 2 ? 0 : t[0] - t[1]
  return { tipo: diferencia >= 10 ? 'clara' : diferencia === 0 ? 'empate' : 'ajustada', diferencia }
}

/** Opciones que quedan primeras (más de una si hay empate) */
export function primeras(d: Decision, sin: number | null = null): number[] {
  const t = totales(d, sin)
  const m = Math.max(...t)
  return t.map((_, i) => i).filter(i => t[i] === m)
}

/**
 * Criterios que inclinan la balanza: los que, al quitarlos del cálculo, cambian quién queda primero. Si ninguno lo hace, la
 * conclusión es sólida con respecto a cada criterio por separado.
 */
export function criteriosDecisivos(d: Decision): number[] {
  const base = primeras(d).join(',')
  return d.criterios.map((_, j) => j).filter(j => primeras(d, j).join(',') !== base)
}

/** Cuánto puntúa cada opción en cada criterio, ponderado, para ver de dónde sale la ventaja de la primera */
export function aportes(d: Decision, opcion: number): { criterio: number; puntos: number }[] {
  const maximo = d.criterios.reduce((s, c) => s + c.peso * 5, 0) || 1
  return d.criterios.map((c, criterio) => ({ criterio, puntos: Math.round(((c.peso * (d.notas[opcion]?.[criterio] ?? 0)) / maximo) * 100) }))
}

/** Criterios en que la primera opción puntúa claramente más que la segunda (nota al menos 2 puntos mayor) */
export function ventajasDe(d: Decision, a: number, b: number): number[] {
  return d.criterios.map((_, j) => j).filter(j => (d.notas[a]?.[j] ?? 0) - (d.notas[b]?.[j] ?? 0) >= 2)
}

// ── Lo que se guarda en este navegador ──────────────────────

export const CLAVE_DECISION = 'semitua_decision'

export function leerDecision(bruto: string | null): Decision | null {
  if (!bruto) return null
  try {
    const x = JSON.parse(bruto) as Partial<Decision>
    if (!x || !Array.isArray(x.opciones) || !Array.isArray(x.criterios) || !Array.isArray(x.notas)) return null
    const opciones = x.opciones.slice(0, MAX_OPCIONES).map(o => limpiar(o, MAX_TEXTO))
    const criterios: Criterio[] = x.criterios.slice(0, MAX_CRITERIOS).map(c => ({
      nombre: limpiar((c as Criterio)?.nombre, MAX_TEXTO), peso: entero((c as Criterio)?.peso, 1, 5) ?? 3,
    })).filter(c => c.nombre !== '')
    if (opciones.length < MIN_OPCIONES) return null
    const base: Decision = {
      pregunta: limpiar(x.pregunta, MAX_PREGUNTA), opciones, criterios,
      notas: x.notas.map(f => (Array.isArray(f) ? f.map(n => (typeof n === 'number' ? n : 0)) : [])),
    }
    return ajustarNotas(base)
  } catch { return null }
}

export const serializarDecision = (d: Decision): string => JSON.stringify(ajustarNotas(d))

export const TEXTO_NOTA = 'Esto no decide por ti ni dice qué saldrá bien: solo ordena lo que ya piensas. Si el resultado te sorprende, o te decepciona, esa reacción también es información. Las decisiones importantes de salud, dinero o ley conviene hablarlas con alguien de confianza o con un profesional.'
