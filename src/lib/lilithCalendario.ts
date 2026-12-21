// src/lib/lilithCalendario.ts
// ============================================================
// Semitua — Lilith en el calendario: ingresos en un signo y cambios de dirección (estaciones) de un año.
//   · Lilith MEDIA: avanza casi a ritmo constante, entra en un signo cada ~269 días. Los instantes salen resolviendo la fórmula de Meeus.
//   · Lilith VERDADERA: oscila alrededor de la media, así que entra y sale de los signos y cambia de dirección muchas veces al año.
//     Se recorre el año de 6 en 6 horas y cada cambio se afina por bisección hasta el minuto.
// Módulo puro (sin React). No toca `eventosDelAnio` de calendarioAstral.ts: los eventos de Lilith solo se piden con el filtro «Lilith».
// Prueba: `node scripts/lilith-prueba.mjs`.
// ============================================================

import type { Evento } from './calendarioAstral'
import { difAngular, lilithMedia, lilithVerdadera } from './lilith'
import { signoDe } from './efemerides'

const DIA_MS = 86_400_000
const PASO_MS = 6 * 3_600_000

const verdadera = (ms: number) => lilithVerdadera(new Date(ms)).longitud
const signoIdx = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30)

/** Bisección de un cambio entre dos instantes hasta la precisión indicada (ms). */
function afinar(a: number, b: number, hayCambio: (ms: number) => boolean, precision = 30_000): number {
  while (b - a > precision) {
    const m = Math.floor((a + b) / 2)
    if (hayCambio(m)) b = m
    else a = m
  }
  return b
}

export interface EventoLilith extends Evento {
  tipo: 'lilith'
  metodo: 'media' | 'verdadera'
  clase: 'ingreso' | 'estacion-directa' | 'estacion-retrograda'
}

const evento = (ms: number, metodo: 'media' | 'verdadera', clase: EventoLilith['clase'], titulo: string, subtitulo: string | undefined, lon: number): EventoLilith => {
  const s = signoDe(lon)
  return { fecha: new Date(ms), tipo: 'lilith', icono: '⚸', titulo, subtitulo, signo: s.signo, grados: Math.floor(s.grados), conHora: true, metodo, clase }
}

/** Ingresos de la Lilith media en un signo durante el año `anio` (hora local del dispositivo). */
export function ingresosLilithMedia(anio: number): EventoLilith[] {
  const ini = new Date(anio, 0, 1).getTime()
  const fin = new Date(anio + 1, 0, 1).getTime()
  const salida: EventoLilith[] = []
  let ms = ini
  const idx = (t: number) => signoIdx(lilithMedia(new Date(t)))
  while (ms < fin) {
    const siguiente = Math.min(ms + 30 * DIA_MS, fin)
    if (idx(ms) !== idx(siguiente)) {
      const cambio = afinar(ms, siguiente, t => idx(t) !== idx(ms))
      const lon = lilithMedia(new Date(cambio))
      salida.push(evento(cambio, 'media', 'ingreso', 'Lilith media cambia de signo', undefined, lon))
    }
    ms = siguiente
  }
  return salida
}

/** Ingresos y cambios de dirección de la Lilith verdadera durante el año `anio`. */
export function eventosLilithVerdadera(anio: number): EventoLilith[] {
  const ini = new Date(anio, 0, 1).getTime() - PASO_MS
  const fin = new Date(anio + 1, 0, 1).getTime()
  const salida: EventoLilith[] = []
  const vel = (ms: number) => difAngular(verdadera(ms + 1_800_000), verdadera(ms - 1_800_000))
  let ms = ini
  let lonAnt = verdadera(ms)
  let velAnt = vel(ms)
  while (ms < fin) {
    const sig = ms + PASO_MS
    const lonSig = verdadera(sig)
    const velSig = vel(sig)
    if (signoIdx(lonAnt) !== signoIdx(lonSig)) {
      const base = signoIdx(lonAnt)
      const cambio = afinar(ms, sig, t => signoIdx(verdadera(t)) !== base)
      if (cambio >= new Date(anio, 0, 1).getTime()) salida.push(evento(cambio, 'verdadera', 'ingreso', 'Lilith verdadera cambia de signo', undefined, verdadera(cambio)))
    }
    if ((velAnt < 0) !== (velSig < 0)) {
      const sentidoAnt = velAnt < 0
      const cambio = afinar(ms, sig, t => (vel(t) < 0) !== sentidoAnt)
      if (cambio >= new Date(anio, 0, 1).getTime()) {
        salida.push(evento(cambio, 'verdadera', sentidoAnt ? 'estacion-directa' : 'estacion-retrograda',
          sentidoAnt ? 'Lilith verdadera se detiene y vuelve a avanzar' : 'Lilith verdadera se detiene y retrocede', undefined, verdadera(cambio)))
      }
    }
    ms = sig; lonAnt = lonSig; velAnt = velSig
  }
  return salida
}

/** Todos los eventos de Lilith de un año, en orden cronológico. */
export function eventosLilith(anio: number): EventoLilith[] {
  return [...ingresosLilithMedia(anio), ...eventosLilithVerdadera(anio)].sort((a, b) => +a.fecha - +b.fecha)
}
