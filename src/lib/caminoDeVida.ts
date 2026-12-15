// src/lib/caminoDeVida.ts
// ============================================================
// Semitua — Tu camino de vida (numerología pitagórica)
// Con la fecha de nacimiento se suman todas las cifras y se reduce el resultado hasta una sola cifra; el 11, el 22 y el 33
// son números maestros y no se reducen. Es el mismo método que usa la lectura con IA de /numerologia, así que los dos dan
// siempre el mismo número. Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// Los textos de cada número son los de motores/numerologiaVida.ts (ya traducidos). Es una invitación a reflexionar, nunca
// una predicción.
// ============================================================

import { NUMEROS_VIDA } from './motores/numerologiaVida'
import type { Pagina } from './seoPaginas'

export const NUMEROS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33] as const
export type Numero = (typeof NUMEROS)[number]

export const RUTA_CAMINO = '/camino-de-vida'

export const esMaestro = (n: number): n is 11 | 22 | 33 => n === 11 || n === 22 || n === 33
/** El número al que se reduce cada maestro (11 → 2, 22 → 4, 33 → 6): se puede leer también como ese número. */
export const BASE_MAESTRO: Record<11 | 22 | 33, number> = { 11: 2, 22: 4, 33: 6 }

export const FICHAS = NUMEROS_VIDA

export const slugDe = (n: Numero) => `numero-${n}`
export const rutaDe = (n: Numero) => `${RUTA_CAMINO}/${slugDe(n)}`

export function parsearSlug(slug: string | undefined): Numero | null {
  const m = /^numero-([1-9]|11|22|33)$/.exec(slug ?? '')
  return m ? (Number(m[1]) as Numero) : null
}

// ── Cálculo ──────────────────────────────────────────────────

export interface Calculo {
  numero: Numero
  /** Las cifras de la fecha (AAAAMMDD) en orden. */
  cifras: number[]
  /** La suma de todas las cifras. */
  suma: number
  /** Las sumas siguientes hasta llegar al número (vacío si la suma ya es una sola cifra o un maestro). */
  reducciones: number[]
  /** Para un número maestro, el número al que se reduce; si no, null. */
  base: number | null
}

const sumaCifras = (n: number) => String(n).split('').reduce((a, d) => a + Number(d), 0)

/** `fecha` es AAAA-MM-DD. Devuelve null si no tiene ese formato. */
export function calcularCamino(fecha: string): Calculo | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null
  const cifras = fecha.replace(/-/g, '').split('').map(Number)
  const suma = cifras.reduce((a, b) => a + b, 0)
  if (suma === 0) return null
  const reducciones: number[] = []
  let n = suma
  while (n > 9 && !esMaestro(n)) {
    n = sumaCifras(n)
    reducciones.push(n)
  }
  return { numero: n as Numero, cifras, suma, reducciones, base: esMaestro(n) ? BASE_MAESTRO[n] : null }
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_CAMINO: Pagina = {
  titulo: 'Tu camino de vida: calcula tu número en numerología',
  descripcion: 'Calcula tu número del camino de vida con tu fecha de nacimiento y descubre su significado: fortalezas, desafíos y propósito. Gratis y en tu navegador.',
}

export const seoDeNumero = (n: Numero): Pagina => ({
  titulo: 'Camino de vida {0}: significado en numerología',
  descripcion: 'Camino de vida {0}: {1}. Qué significa este número en numerología, sus fortalezas y desafíos, y cómo se calcula con tu fecha de nacimiento.',
  vars: [String(n), NUMEROS_VIDA[n].titulo],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y los 12 números */
export function rutasCamino(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_CAMINO, pagina: SEO_CAMINO }, ...NUMEROS.map(n => ({ ruta: rutaDe(n), pagina: seoDeNumero(n) }))]
}
