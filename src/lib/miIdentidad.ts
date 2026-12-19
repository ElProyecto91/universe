// src/lib/miIdentidad.ts
// ============================================================
// Semitua — Mi identidad simbólica
// Junta en una sola tarjeta lo que las herramientas públicas de Semitua calculan con la fecha de nacimiento: Sol, Luna y (con hora y
// ciudad) Ascendente; camino de vida; arcano de nacimiento; animal y elemento del año chino; piedra del mes; y el último resultado
// del test del elemento si la persona lo hizo en este dispositivo. No inventa nada nuevo: reutiliza los motores y los textos ya
// existentes, así cada pieza enlaza con su ficha. Cada tradición mira una parte distinta de la persona y pueden no coincidir: la
// tarjeta es un retrato simbólico para reflexionar, nunca una predicción, un diagnóstico ni una definición.
// Sin IA y sin red. Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import { calcularTresGrandes, type TresGrandes } from './tresGrandes'
import { calcularCamino, type Calculo as CaminoCalculo } from './caminoDeVida'
import { calcularArcano, type Calculo as ArcanoCalculo } from './arcanoDeNacimiento'
import { anioChinoDe, type AnioChino } from './calendarioChino'
import { mesDeNacimiento, type MesNacimiento } from './piedraDeNacimiento'
import { ELEMENTOS, type Elemento } from './testElemento'

export const RUTA_IDENTIDAD = '/mi-identidad'

/** Primer día admitido: el año nuevo chino está verificado de 1900 a 2099 */
export const FECHA_MINIMA = '1901-01-01'
export const FECHA_MAXIMA = '2099-12-31'

export interface EntradaIdentidad {
  /** AAAA-MM-DD */
  fecha: string
  /** HH:mm, o null si no se sabe */
  hora: string | null
  zona: string
  latitud: number
  longitud: number
}

export interface Identidad {
  fecha: string
  tresGrandes: TresGrandes
  camino: CaminoCalculo
  arcano: ArcanoCalculo
  chino: AnioChino
  mes: MesNacimiento
}

/** ¿Es una fecha real, entre 1901 y 2099 y no posterior a `hoy`? */
export function fechaValida(fecha: string, hoy: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
  const d = new Date(`${fecha}T00:00:00Z`)
  if (Number.isNaN(+d) || d.toISOString().slice(0, 10) !== fecha) return false
  return fecha >= FECHA_MINIMA && fecha <= FECHA_MAXIMA && fecha <= hoy
}

/** Calcula todas las piezas. Devuelve null si la fecha no vale. */
export function calcularIdentidad(e: EntradaIdentidad, hoy: string): Identidad | null {
  if (!fechaValida(e.fecha, hoy)) return null
  const camino = calcularCamino(e.fecha)
  const arcano = calcularArcano(e.fecha)
  const mes = mesDeNacimiento(e.fecha)
  if (!camino || !arcano || !mes) return null
  return {
    fecha: e.fecha,
    tresGrandes: calcularTresGrandes({ fecha: e.fecha, hora: e.hora, zona: e.zona, latitud: e.latitud, longitud: e.longitud }),
    camino,
    arcano,
    chino: anioChinoDe(e.fecha),
    mes,
  }
}

export interface ResultadoElemento { principal: Elemento; secundario: Elemento | null }

/** Lee el resultado guardado por el test del elemento (JSON de `localStorage`); null si no hay o no es válido. */
export function leerResultadoElemento(json: string | null): ResultadoElemento | null {
  if (!json) return null
  try {
    const g = JSON.parse(json) as { principal?: unknown; secundario?: unknown } | null
    const el = (x: unknown): Elemento | null => ELEMENTOS.find(e => e === x) ?? null
    const principal = el(g?.principal)
    if (!principal) return null
    const secundario = el(g?.secundario)
    return { principal, secundario: secundario && secundario !== principal ? secundario : null }
  } catch {
    return null
  }
}

export const TEXTO_NOTA = 'Cada tradición mira una parte distinta de ti y es normal que no coincidan. Esta tarjeta es un retrato simbólico para reflexionar, no una definición ni una predicción: tú decides qué piezas te dicen algo.'
