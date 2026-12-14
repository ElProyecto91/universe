// src/lib/horasPlanetarias.ts
// ============================================================
// Semitua — Horas planetarias
//
// La tradición astrológica (griega, árabe y medieval) reparte el día en 24 horas regidas por los siete
// planetas visibles. El cálculo es el clásico:
//   · El día planetario va de un amanecer al siguiente, no de medianoche a medianoche.
//   · De amanecer a atardecer hay 12 horas «de día»; de atardecer al amanecer siguiente, 12 «de noche».
//     Todas las de un tramo duran lo mismo, pero el día y la noche no duran igual: por eso no son 60 min.
//   · La primera hora del día la rige el planeta del día de la semana (domingo, Sol; lunes, Luna…) y las
//     siguientes siguen el orden caldeo: Saturno, Júpiter, Marte, Sol, Venus, Mercurio, Luna, y vuelta.
//
// El amanecer y el atardecer salen de `astronomy-engine` (Sol, limbo superior, con refracción estándar),
// para el lugar que elija la persona. Todo se calcula en el navegador, sin enviar el lugar a nadie.
//
// Prueba: `node scripts/horas-planetarias-prueba.mjs`.
// ============================================================

import { Body, Observer, SearchRiseSet } from 'astronomy-engine'
import { localAUtc } from './efemerides'

export const ORDEN_CALDEO = ['Saturno', 'Júpiter', 'Marte', 'Sol', 'Venus', 'Mercurio', 'Luna'] as const
export type Planeta = (typeof ORDEN_CALDEO)[number]

/** Regente de cada día de la semana, empezando en domingo (como `Date.getDay()`). */
export const REGENTE_DIA: readonly Planeta[] = ['Sol', 'Luna', 'Marte', 'Mercurio', 'Júpiter', 'Venus', 'Saturno']

// U+FE0E fuerza la versión de texto del símbolo: sin ella algunos móviles dibujan ♀ y ♂ como emoji de colores
const TEXTO = '︎'
export const GLIFO_PLANETA: Record<Planeta, string> = {
  Sol: '☉' + TEXTO, Luna: '☽' + TEXTO, Mercurio: '☿' + TEXTO, Venus: '♀' + TEXTO,
  Marte: '♂' + TEXTO, Júpiter: '♃' + TEXTO, Saturno: '♄' + TEXTO,
}

/** Para qué se ha usado tradicionalmente cada hora. Es tradición, no un hecho comprobado. */
export const ASOCIACION: Record<Planeta, string> = {
  Sol: 'Identidad, liderazgo y visibilidad',
  Luna: 'Intuición, hogar y descanso',
  Mercurio: 'Comunicación, estudio y viajes',
  Venus: 'Afecto, arte y belleza',
  Marte: 'Acción, deporte y valentía',
  Júpiter: 'Aprendizaje, generosidad y proyectos grandes',
  Saturno: 'Orden, disciplina y límites',
}

export interface Lugar {
  latitud: number
  /** Positiva al este de Greenwich */
  longitud: number
  /** Zona IANA, p. ej. 'Europe/Madrid' */
  zona: string
}

export interface HoraPlanetaria {
  /** 1–12 dentro de su tramo (día o noche) */
  numero: number
  planeta: Planeta
  desde: Date
  hasta: Date
  diurna: boolean
}

export interface DiaPlanetario {
  /** Fecha civil (AAAA-MM-DD) del amanecer, en la zona del lugar */
  fecha: string
  /** 0 = domingo … 6 = sábado */
  diaSemana: number
  regente: Planeta
  amanecer: Date
  atardecer: Date
  amanecerSiguiente: Date
  /** 24 horas: las 12 de día y las 12 de noche */
  horas: HoraPlanetaria[]
  /** Duración de una hora de día y de una de noche, en minutos */
  minutosHoraDia: number
  minutosHoraNoche: number
}

const DIA_MS = 86_400_000

/** Fecha civil AAAA-MM-DD de un instante en la zona dada. */
export function fechaCivil(instante: Date, zona: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(instante).map(x => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}`
}

export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

/**
 * El día planetario que empieza con el primer amanecer posterior a la medianoche local de `fecha`.
 * `null` si el Sol no sale o no se pone (sol de medianoche o noche polar, por encima de ~65° de latitud).
 */
export function diaPlanetario(fecha: string, lugar: Lugar): DiaPlanetario | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Formato esperado: AAAA-MM-DD')
  const observador = new Observer(lugar.latitud, lugar.longitud, 0)
  const inicio = localAUtc(`${fecha}T00:00`, lugar.zona).utc
  const amanecer = SearchRiseSet(Body.Sun, observador, +1, inicio, 1)?.date
  if (!amanecer) return null
  const atardecer = SearchRiseSet(Body.Sun, observador, -1, amanecer, 1)?.date
  if (!atardecer) return null
  const amanecerSiguiente = SearchRiseSet(Body.Sun, observador, +1, atardecer, 1)?.date
  if (!amanecerSiguiente) return null

  const [a, m, d] = fecha.split('-').map(Number)
  const diaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  const regente = REGENTE_DIA[diaSemana]
  const primero = ORDEN_CALDEO.indexOf(regente)

  const largoDia = (+atardecer - +amanecer) / 12
  const largoNoche = (+amanecerSiguiente - +atardecer) / 12
  const horas: HoraPlanetaria[] = []
  for (let i = 0; i < 24; i++) {
    const diurna = i < 12
    const j = diurna ? i : i - 12
    const desde = diurna ? +amanecer + j * largoDia : +atardecer + j * largoNoche
    const largo = diurna ? largoDia : largoNoche
    horas.push({
      numero: j + 1,
      planeta: ORDEN_CALDEO[(primero + i) % 7],
      desde: new Date(desde),
      // la última hora de cada tramo termina exactamente en el siguiente evento, sin acumular redondeos
      hasta: new Date(j === 11 ? (diurna ? +atardecer : +amanecerSiguiente) : desde + largo),
      diurna,
    })
  }
  return {
    fecha, diaSemana, regente, amanecer, atardecer, amanecerSiguiente, horas,
    minutosHoraDia: largoDia / 60_000, minutosHoraNoche: largoNoche / 60_000,
  }
}

export interface Ahora {
  dia: DiaPlanetario
  hora: HoraPlanetaria
  /** Posición dentro de la hora, de 0 a 1 */
  avance: number
}

/**
 * La hora planetaria en vigor en `ahora`. Antes del amanecer todavía manda la noche del día anterior.
 * `null` si en ese lugar y día no hay amanecer o atardecer.
 */
export function horaActual(ahora: Date, lugar: Lugar): Ahora | null {
  const hoy = fechaCivil(ahora, lugar.zona)
  for (const fecha of [hoy, sumarDias(hoy, -1), sumarDias(hoy, 1)]) {
    const dia = diaPlanetario(fecha, lugar)
    if (!dia) continue
    const hora = dia.horas.find(h => +h.desde <= +ahora && +ahora < +h.hasta)
    if (hora) return { dia, hora, avance: (+ahora - +hora.desde) / (+hora.hasta - +hora.desde) }
  }
  return null
}

/** Diferencia en días de calendario entre dos fechas AAAA-MM-DD. */
export function diasEntreFechas(a: string, b: string): number {
  const f = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) }
  return Math.round((f(b) - f(a)) / DIA_MS)
}
