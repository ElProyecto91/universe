// src/lib/respiracion.ts
// ============================================================
// Semitua — Respiración guiada con burbuja
// Los ritmos de respiración y el reloj de una sesión. Una sesión es una lista de fases (inhala, mantén, exhala, pausa) con su
// duración; la burbuja se agranda al inhalar, se queda grande al mantener, se encoge al exhalar y se queda pequeña en la pausa.
// Módulo puro (sin React, sin red y sin sonido): lo prueba Node. El sonido está en sonidoRespiracion.ts y la pantalla en
// pages/RespiracionGuiada.tsx. Es un ejercicio de calma y atención, no un tratamiento: ningún texto promete efectos sobre la
// salud.
//
// Las retenciones largas (30 a 90 segundos) son la parte delicada: llevan aviso obligatorio, solo se hacen tras una respiración
// lenta (nunca una hiperventilación), siempre se pueden cortar con «Respirar ya» y su tiempo es un tope, no una meta.
// ============================================================

export const RUTA_RESPIRAR = '/respiracion-guiada'

export type TipoFase = 'inhalar' | 'mantener' | 'exhalar' | 'pausar' | 'libre'

export interface Fase {
  tipo: TipoFase
  /** Lo que se lee bajo la burbuja (en español: el motor de idiomas lo traduce) */
  texto: string
  segundos: number
  /** Tamaño de la burbuja al empezar y al acabar la fase (1 = llena) */
  desde: number
  hasta: number
  /** La persona puede acabarla antes con «Respirar ya» (solo las retenciones) */
  retencion?: boolean
  /** Ronda de las retenciones (1 a 3) */
  ronda?: number
}

export const ESCALA_MIN = 0.55
export const ESCALA_MAX = 1
const ESCALA_INICIAL = 0.8

/** Los segundos para acomodarse antes de la primera respiración */
export const PREPARACION_S = 3

const inhala = (segundos: number, ronda?: number): Fase => ({ tipo: 'inhalar', texto: 'Inhala', segundos, desde: ESCALA_MIN, hasta: ESCALA_MAX, ...(ronda ? { ronda } : {}) })
const mantiene = (segundos: number, extra: Partial<Fase> = {}): Fase => ({ tipo: 'mantener', texto: 'Mantén', segundos, desde: ESCALA_MAX, hasta: ESCALA_MAX, ...extra })
const exhala = (segundos: number, ronda?: number): Fase => ({ tipo: 'exhalar', texto: 'Exhala', segundos, desde: ESCALA_MAX, hasta: ESCALA_MIN, ...(ronda ? { ronda } : {}) })
const pausa = (segundos: number): Fase => ({ tipo: 'pausar', texto: 'Pausa', segundos, desde: ESCALA_MIN, hasta: ESCALA_MIN })
const preparacion = (): Fase => ({ tipo: 'libre', texto: 'Prepárate', segundos: PREPARACION_S, desde: ESCALA_INICIAL, hasta: ESCALA_MIN })
const descanso = (segundos: number, ronda: number): Fase => ({ tipo: 'libre', texto: 'Respira con normalidad', segundos, desde: ESCALA_MIN, hasta: ESCALA_MIN, ronda })

// ── Los ritmos ───────────────────────────────────────────────

export type IdModo = 'caja' | '478' | 'coherente' | 'retenciones'

export interface Modo {
  id: IdModo
  nombre: string
  /** Los segundos de cada fase, solo para enseñarlo */
  patron: string
  resumen: string
  /** Un ciclo (solo los tres ritmos suaves: las retenciones se construyen por rondas) */
  ciclo: readonly Fase[]
  /** Hay que leer y aceptar un aviso antes de empezar */
  requiereAviso: boolean
}

export const MODOS: readonly Modo[] = [
  {
    id: 'caja', nombre: 'Respiración en caja', patron: '4 · 4 · 4 · 4', requiereAviso: false,
    resumen: 'Inhala, mantén, exhala y haz una pausa, cuatro segundos cada vez. Un ritmo parejo para centrarte.',
    ciclo: [inhala(4), mantiene(4), exhala(4), pausa(4)],
  },
  {
    id: '478', nombre: 'Respiración 4-7-8', patron: '4 · 7 · 8', requiereAviso: false,
    resumen: 'Inhala cuatro segundos, mantén siete y exhala ocho. La exhalación larga invita a soltar.',
    ciclo: [inhala(4), mantiene(7), exhala(8)],
  },
  {
    id: 'coherente', nombre: 'Respiración coherente', patron: '5 · 5', requiereAviso: false,
    resumen: 'Cinco segundos para inhalar y cinco para exhalar: seis respiraciones por minuto, un ritmo suave y constante.',
    ciclo: [inhala(5), exhala(5)],
  },
  {
    id: 'retenciones', nombre: 'Retenciones largas', patron: '30 – 90 s', requiereAviso: true,
    resumen: 'Respiración lenta y pausas de 30 a 90 segundos. Solo para quien se encuentra bien y ya está acostumbrado a respirar con calma.',
    ciclo: [],
  },
]

export const buscarModo = (id: string): Modo | undefined => MODOS.find(m => m.id === id)

/** Las duraciones que se pueden elegir en los ritmos suaves, en minutos */
export const DURACIONES_MIN = [1, 3, 5, 10] as const
/** El tope de cada retención que se puede elegir, en segundos */
export const RETENCIONES_MAX = [30, 60, 90] as const
export type RetencionMax = (typeof RETENCIONES_MAX)[number]

export const RONDAS = 3
export const RESPIRACIONES_POR_RONDA = 6
/** Lo que dura cada inhalación y exhalación de las respiraciones lentas previas a una retención */
export const SEGUNDOS_RESPIRACION_LENTA = 4
export const SEGUNDOS_EXHALACION_FINAL = 6
export const SEGUNDOS_DESCANSO = 20

/** Los avisos que hay que leer y aceptar antes de las retenciones. Se enseñan tal cual en pantalla. */
export const AVISO_RETENCION: readonly string[] = [
  'Hazlo sentado o tumbado, en un lugar seguro.',
  'Nunca en el agua (bañera, piscina, mar), conduciendo ni de pie.',
  'Evítalo si hay embarazo, epilepsia o problemas de corazón o de tensión arterial.',
  'Si tienes cualquier duda sobre tu salud, consúltalo antes con un profesional sanitario.',
  'Para en cuanto notes mareo, hormigueo o malestar y respira con normalidad. El tiempo de la retención es un tope, no una meta.',
]

/** El tope de cada una de las tres rondas: empieza en 30 s y sube hasta el tope elegido (30 → 30·30·30; 60 → 30·45·60; 90 → 30·60·90) */
export function topesDeRetencion(max: RetencionMax): [number, number, number] {
  return [30, Math.round((30 + max) / 2), max]
}

// ── Una sesión ───────────────────────────────────────────────

export interface OpcionesSesion {
  /** Duración deseada de los ritmos suaves, en minutos */
  minutos?: number
  /** El tope de la retención en las retenciones largas */
  retencionMax?: RetencionMax
}

export const segundosDeCiclo = (ciclo: readonly Fase[]) => ciclo.reduce((a, f) => a + f.segundos, 0)

/** Cuántos ciclos completos se acercan más a la duración pedida (al menos uno) */
export const ciclosPara = (ciclo: readonly Fase[], minutos: number) => Math.max(1, Math.round((minutos * 60) / segundosDeCiclo(ciclo)))

export function construirSesion(id: IdModo, opciones: OpcionesSesion = {}): Fase[] {
  const modo = buscarModo(id)
  if (!modo) return []
  if (id !== 'retenciones') {
    const fases: Fase[] = [preparacion()]
    const veces = ciclosPara(modo.ciclo, opciones.minutos ?? 3)
    for (let i = 0; i < veces; i++) fases.push(...modo.ciclo.map(f => ({ ...f })))
    return fases
  }
  const topes = topesDeRetencion(opciones.retencionMax ?? 60)
  const fases: Fase[] = [preparacion()]
  for (let r = 1; r <= RONDAS; r++) {
    for (let i = 0; i < RESPIRACIONES_POR_RONDA; i++) fases.push(inhala(SEGUNDOS_RESPIRACION_LENTA, r), exhala(SEGUNDOS_RESPIRACION_LENTA, r))
    fases.push(inhala(SEGUNDOS_RESPIRACION_LENTA, r), mantiene(topes[r - 1], { retencion: true, ronda: r }), exhala(SEGUNDOS_EXHALACION_FINAL, r))
    if (r < RONDAS) fases.push(descanso(SEGUNDOS_DESCANSO, r))
  }
  return fases
}

export const duracionMs = (fases: readonly Fase[]) => fases.reduce((a, f) => a + f.segundos * 1000, 0)

export interface Momento {
  indice: number
  fase: Fase
  /** Milisegundos que lleva la fase */
  transcurridoMs: number
  /** Milisegundos que le quedan a la fase */
  restanteMs: number
  /** La sesión ya ha acabado */
  terminado: boolean
}

/** En qué fase está la sesión `ms` milisegundos después de empezar */
export function faseEn(fases: readonly Fase[], ms: number): Momento {
  let acumulado = 0
  for (let i = 0; i < fases.length; i++) {
    const duracion = fases[i].segundos * 1000
    if (ms < acumulado + duracion) return { indice: i, fase: fases[i], transcurridoMs: Math.max(0, ms - acumulado), restanteMs: acumulado + duracion - ms, terminado: false }
    acumulado += duracion
  }
  const ultima = fases.length - 1
  return { indice: ultima, fase: fases[ultima], transcurridoMs: fases[ultima].segundos * 1000, restanteMs: 0, terminado: true }
}

/** «Respirar ya»: si ahora toca una retención, devuelve el nuevo instante de inicio que salta lo que le quedaba; si no, el mismo. */
export function acortarRetencion(inicio: number, fases: readonly Fase[], ahora: number): number {
  const m = faseEn(fases, ahora - inicio)
  return !m.terminado && m.fase.retencion ? inicio - m.restanteMs : inicio
}

/** El número grande de la burbuja: lo que queda de la fase y, en una retención, los segundos que lleva (sube) */
export function numeroGrande(m: Momento): number {
  return m.fase.retencion ? Math.floor(m.transcurridoMs / 1000) : Math.max(1, Math.ceil(m.restanteMs / 1000))
}

/** Lo que queda de sesión sin contar las retenciones que la persona decida cortar, como «2:15» */
export function tiempoRestante(fases: readonly Fase[], ms: number): string {
  const restante = Math.max(0, Math.ceil((duracionMs(fases) - ms) / 1000))
  return `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, '0')}`
}

/** En una retención, la ronda y las rondas que hay; si no, null */
export function rondaDe(m: Momento): { ronda: number; total: number } | null {
  return m.fase.ronda ? { ronda: m.fase.ronda, total: RONDAS } : null
}
