// src/lib/revolucionSolar.ts
// ============================================================
// Semitua — Revolución solar
// La revolución solar es la carta del instante exacto en que el Sol vuelve, cada año, a la longitud eclíptica que tenía el día que naciste
// (tu «cumpleaños astrológico»). Se levanta para un lugar: la tradición moderna usa donde estás ese día; la clásica, el lugar de nacimiento.
// Aquí se deja elegir. Los planetas salen de efemerides.ts (astronomy-engine), el ascendente y las casas Placidus de cartaNatalReal.ts.
// Se compara con la carta natal: en qué casa natal cae cada planeta de la revolución y qué aspectos hace a los puntos natales.
// Módulo puro (sin React ni red). Es una invitación a reflexionar sobre el año que empieza, nunca una predicción.
// Precisión: el instante del retorno depende de la hora de nacimiento (el Sol se mueve ~1° al día). Sin hora se toma el mediodía local:
// el momento puede variar hasta medio día y, por eso, no se calculan ascendente ni casas de la revolución.
// ============================================================

import { SearchSunLongitude } from 'astronomy-engine'
import { normalizar, longitud } from './efemerides'
import {
  ASPECTOS, calcularCartaEnInstante, casaDe, type CartaCalculada, type IdAspecto, type IdPunto,
} from './cartaNatalReal'
import { CASAS_ASTROLOGICAS } from './motores/cartaNatal'

export const RUTA_REVOLUCION = '/revolucion-solar'

export interface LugarRevolucion {
  latitud: number
  longitud: number
  zona: string
}

export interface PlanetaRevolucion {
  id: IdPunto
  signo: CartaCalculada['puntos'][number]['signo']
  grados: number
  retrogrado: boolean
  /** Casa de la revolución (1–12), o null si no hay hora */
  casaRevolucion: number | null
  /** Casa de la carta NATAL donde cae este punto (1–12), o null si no hay casas natales */
  casaNatal: number | null
}

export interface AspectoRevolucion {
  /** Punto de la revolución */
  revolucion: IdPunto
  /** Punto de la carta natal */
  natal: IdPunto
  tipo: IdAspecto
  orbe: number
}

export interface Revolucion {
  anio: number
  /** Edad que se cumple en este cumpleaños astrológico */
  edad: number
  /** Instante exacto del retorno del Sol (UTC) */
  instante: Date
  /** Sin hora de nacimiento el instante es aproximado y no hay ascendente ni casas */
  aproximada: boolean
  carta: CartaCalculada
  planetas: PlanetaRevolucion[]
  ascendente: PlanetaRevolucion | null
  medioCielo: PlanetaRevolucion | null
  /** Casa natal donde cae el ascendente de la revolución */
  casaNatalDelAscendente: number | null
  /** Los aspectos más exactos entre los planetas de la revolución y los puntos de la carta natal */
  aspectos: AspectoRevolucion[]
  lugar: LugarRevolucion
}

/** Orbe máximo con la carta natal: 3° para todos (más estrecho que dentro de una carta: aquí solo importan los aspectos exactos) */
const ORBE_NATAL = 3

/** Puntos natales con los que se compara: los personales y los ángulos */
const NATALES_CLAVE: IdPunto[] = ['Sol', 'Luna', 'Mercurio', 'Venus', 'Marte', 'Ascendente', 'Medio Cielo']
/** Planetas de la revolución que se comparan: los lentos son los que marcan el año, más Sol y Luna */
const REVOLUCION_CLAVE: IdPunto[] = ['Sol', 'Luna', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón']

const anioDeNacimiento = (natal: CartaCalculada) => Number(natal.datos.fecha.slice(0, 4))

/** Años con revolución disponible: desde el cumpleaños del año anterior a hoy hasta 5 años por delante */
export function aniosDisponibles(natal: CartaCalculada, hoy: Date): number[] {
  const nacio = anioDeNacimiento(natal)
  const actual = hoy.getUTCFullYear()
  const inicio = Math.max(nacio + 1, actual - 1)
  return Array.from({ length: 7 }, (_, i) => inicio + i)
}

/** El año cuyo cumpleaños astrológico es el siguiente (o el de hoy mismo) */
export function anioProximo(natal: CartaCalculada, hoy: Date): number {
  const a = hoy.getUTCFullYear()
  const r = instanteDelRetorno(natal, a)
  return r && r.getTime() > hoy.getTime() ? a : a + 1
}

/**
 * Instante exacto (UTC) en que el Sol vuelve a su longitud natal cerca del cumpleaños del año `anio`.
 * Se busca desde 4 días antes del cumpleaños del CALENDARIO LOCAL (no del UTC): quien nació a las 00:30 del 1 de enero en Madrid nació
 * el 31 de diciembre en UTC, y su cumpleaños astrológico es el de enero. El Sol tarda ~365,24 días: el cruce cae a ±2 días del cumpleaños (según la hora y el ciclo de bisiestos).
 */
function instanteDelRetorno(natal: CartaCalculada, anio: number): Date | null {
  const [, mes, dia] = natal.datos.fecha.split('-').map(Number)
  const objetivo = longitud('Sol', natal.instante)
  const inicio = new Date(Date.UTC(anio, mes - 1, dia - 4))
  return SearchSunLongitude(objetivo, inicio, 10)?.date ?? null
}

export function calcularRevolucion(natal: CartaCalculada, anio: number, lugar: LugarRevolucion): Revolucion | null {
  const nacio = anioDeNacimiento(natal)
  if (!Number.isInteger(anio) || anio <= nacio || anio > nacio + 130) return null
  const instante = instanteDelRetorno(natal, anio)
  if (!instante) return null
  const aproximada = !natal.horaConocida
  const carta = calcularCartaEnInstante(instante, lugar, !aproximada)

  const planetas: PlanetaRevolucion[] = carta.puntos.map(p => ({
    id: p.id, signo: p.signo, grados: p.grados, retrogrado: p.retrogrado,
    casaRevolucion: p.casa,
    casaNatal: natal.casas ? casaDe(p.longitud, natal.casas) : null,
  }))
  const punto = (p: CartaCalculada['ascendente']): PlanetaRevolucion | null => p && {
    id: p.id, signo: p.signo, grados: p.grados, retrogrado: false,
    casaRevolucion: p.casa, casaNatal: natal.casas ? casaDe(p.longitud, natal.casas) : null,
  }
  const ascendente = punto(carta.ascendente)
  const medioCielo = punto(carta.medioCielo)

  // Aspectos de la revolución a la carta natal
  const natales = new Map<IdPunto, number>()
  for (const p of natal.puntos) if (NATALES_CLAVE.includes(p.id)) natales.set(p.id, p.longitud)
  if (natal.ascendente) natales.set('Ascendente', natal.ascendente.longitud)
  if (natal.medioCielo) natales.set('Medio Cielo', natal.medioCielo.longitud)
  const deRevolucion = new Map<IdPunto, number>()
  for (const p of carta.puntos) if (REVOLUCION_CLAVE.includes(p.id)) deRevolucion.set(p.id, p.longitud)
  const aspectos: AspectoRevolucion[] = []
  for (const [r, lr] of deRevolucion) {
    for (const [n, ln] of natales) {
      const d = Math.abs(normalizar(lr - ln + 180) - 180)
      for (const asp of ASPECTOS) {
        const orbe = Math.abs(d - asp.angulo)
        if (orbe <= (asp.id === 'sextil' ? 2 : ORBE_NATAL)) { aspectos.push({ revolucion: r, natal: n, tipo: asp.id, orbe }); break }
      }
    }
  }
  aspectos.sort((x, y) => x.orbe - y.orbe)

  return {
    anio, edad: anio - nacio, instante, aproximada, carta, planetas, ascendente, medioCielo,
    casaNatalDelAscendente: ascendente?.casaNatal ?? null,
    aspectos: aspectos.slice(0, 12), lugar,
  }
}

/** Comprobación independiente: el Sol de la revolución debe estar en la longitud natal (error en grados) */
export function errorDelSol(natal: CartaCalculada, rev: Revolucion): number {
  const d = normalizar(longitud('Sol', rev.instante) - longitud('Sol', natal.instante) + 180) - 180
  return Math.abs(d)
}

/** Área de vida de una casa (1–12), en una clave del diccionario */
export const areaDeCasa = (n: number): string => CASAS_ASTROLOGICAS[n - 1]?.area ?? ''
