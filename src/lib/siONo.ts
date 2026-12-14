// src/lib/siONo.ts
// ============================================================
// Semitua — Tarot Sí o No y péndulo digital
// Datos y azar puros (sin IA, sin red, sin guardar nada): la respuesta de cada carta es la que le da la
// tradición del tarot (sí, no o quizá). No predice: es un espejo para contrastar una decisión con la intuición.
// ============================================================

import { ARCANOS_MAYORES } from './motores/tarotDiario'
import { ARCANOS_MENORES } from './motores/taro78'

export type Respuesta = 'si' | 'no' | 'quiza'

export interface CartaSiNo {
  nombre: string
  keywords: string
  imagen: string
  respuesta: Respuesta
  /** Solo los arcanos mayores traen un mensaje propio */
  mensaje?: string
}

/** Arcanos mayores, por nombre. Sí: 13 · No: 3 · Quizá: 6. */
const MAYORES: Record<string, Respuesta> = {
  'El Loco': 'si', 'El Mago': 'si', 'La Sacerdotisa': 'quiza', 'La Emperatriz': 'si', 'El Emperador': 'si',
  'El Sumo Sacerdote': 'si', 'Los Amantes': 'si', 'El Carro': 'si', 'La Fuerza': 'si', 'El Ermitaño': 'quiza',
  'La Rueda de la Fortuna': 'si', 'La Justicia': 'quiza', 'El Colgado': 'quiza', 'La Muerte': 'no',
  'La Templanza': 'quiza', 'El Diablo': 'no', 'La Torre': 'no', 'La Estrella': 'si', 'La Luna': 'quiza',
  'El Sol': 'si', 'El Juicio': 'si', 'El Mundo': 'si',
}

const S: Respuesta = 'si'
const N: Respuesta = 'no'
const Q: Respuesta = 'quiza'

/** Arcanos menores en el orden del mazo: As, 2…10, Sota, Caballero, Reina, Rey. */
const MENORES: Record<keyof typeof ARCANOS_MENORES, Respuesta[]> = {
  bastos:  [S, Q, S, S, N, S, Q, S, Q, N, S, Q, S, S],
  copas:   [S, S, S, N, N, Q, Q, N, S, S, S, S, Q, S],
  espadas: [S, Q, N, Q, N, S, N, N, N, N, Q, Q, Q, Q],
  oros:    [S, Q, S, Q, N, S, Q, S, S, S, S, Q, S, S],
}

// Las láminas de los mayores, en el orden de ARCANOS_MAYORES (están en public/tarot/m/)
const IMAGEN_MAYOR = [
  'fool', 'magician', 'priestess', 'empress', 'emperor', 'hierophant', 'lovers', 'chariot', 'strength', 'hermit', 'wheel',
  'justice', 'hanged', 'death', 'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world',
]

export function mazoSiNo(): CartaSiNo[] {
  const mazo: CartaSiNo[] = ARCANOS_MAYORES.map((c, i) => ({
    nombre: c.nombre, keywords: c.keywords, imagen: `/tarot/m/${IMAGEN_MAYOR[i]}.webp`, respuesta: MAYORES[c.nombre], mensaje: c.mensaje,
  }))
  for (const palo of Object.keys(MENORES) as Array<keyof typeof MENORES>) {
    ARCANOS_MENORES[palo].forEach((c, i) => mazo.push({ nombre: c.nombre, keywords: c.keywords, imagen: c.imagen, respuesta: MENORES[palo][i] }))
  }
  return mazo
}

/** Número en [0, 1) del generador criptográfico del navegador (mejor que Math.random para un sorteo justo). */
export function azar(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
  return Math.random()
}

export function sacarCarta(rand: () => number = azar): CartaSiNo {
  const mazo = mazoSiNo()
  return mazo[Math.min(mazo.length - 1, Math.floor(rand() * mazo.length))]
}

/** Probabilidades del péndulo: sí 40 %, no 40 %, «aún no está claro» 20 %. */
export const PROBABILIDAD_PENDULO: Record<Respuesta, number> = { si: 0.4, no: 0.4, quiza: 0.2 }

export function consultarPendulo(rand: () => number = azar): Respuesta {
  const r = rand()
  if (r < PROBABILIDAD_PENDULO.si) return 'si'
  if (r < PROBABILIDAD_PENDULO.si + PROBABILIDAD_PENDULO.no) return 'no'
  return 'quiza'
}

export const RUTA_TAROT = '/tarot-si-o-no'
export const RUTA_PENDULO = '/pendulo-si-o-no'
