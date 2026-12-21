// src/lib/calendarioAstral.ts
// ============================================================
// Semitua — Calendario astral calculado en el navegador
//
// Fases lunares, retrogradaciones, eclipses e ingresos del Sol de un año, con `astronomy-engine`
// (vía src/lib/efemerides.ts). No llama a ningún servicio ni a la IA: cuesta 0 y no envía nada
// de la persona a terceros. Las horas son instantes reales; la pantalla las enseña en la hora
// del dispositivo.
//
// Todos los textos de un evento son claves fijas en español (se traducen con el diccionario);
// el signo y el planeta van en campos aparte para no construir frases pegando trozos.
// ============================================================

import {
  Body, EclipseKind, Illumination, MoonPhase, NextGlobalSolarEclipse, NextLunarEclipse, NextMoonQuarter,
  SearchGlobalSolarEclipse, SearchLunarEclipse, SearchMoonQuarter, SearchSunLongitude,
} from 'astronomy-engine'
import { estaciones, esRetrogrado, longitud, signoDe, SIGNOS, type Cuerpo } from './efemerides'

export type TipoEvento = 'luna' | 'retrogrado' | 'eclipse' | 'ingreso' | 'lilith'
export type Signo = (typeof SIGNOS)[number]

export interface Evento {
  fecha: Date
  tipo: TipoEvento
  icono: string
  /** Clave de diccionario: «Luna nueva», «Eclipse solar», «Mercurio»… */
  titulo: string
  /** Clave de diccionario: «Inicia su retrogradación», «Total»… */
  subtitulo?: string
  signo?: Signo
  grados?: number
  /** Solo las lunas y los eclipses tienen hora útil; las estaciones planetarias se muestran por día. */
  conHora: boolean
}

export interface PeriodoRetrogrado {
  cuerpo: Cuerpo
  desde: Date
  hasta: Date
  signoDesde: Signo
  gradoDesde: number
  signoHasta: Signo
  gradoHasta: number
}

/** Planetas con retrogradación aparente (el Sol y la Luna nunca retroceden). */
export const PLANETAS_RETROGRADOS: readonly Cuerpo[] = ['Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón']

const DIA_MS = 86_400_000

// ── Retrogradaciones ─────────────────────────────────────────

/**
 * Periodos retrógrados que tocan el año dado. Se exploran desde el año anterior hasta el siguiente
 * para no cortar uno que empezó en diciembre o termina en enero (el más largo, Plutón, dura ~6 meses).
 */
export function retrogradaciones(cuerpo: Cuerpo, anio: number): PeriodoRetrogrado[] {
  const inicioAnio = Date.UTC(anio, 0, 1)
  const finAnio = Date.UTC(anio + 1, 0, 1)
  const est = estaciones(cuerpo, new Date(Date.UTC(anio - 1, 0, 1)), new Date(Date.UTC(anio + 1, 11, 31)))
  const periodos: PeriodoRetrogrado[] = []
  for (let i = 0; i < est.length - 1; i++) {
    if (est[i].tipo !== 'retrograda' || est[i + 1].tipo !== 'directa') continue
    const desde = est[i].fecha
    const hasta = est[i + 1].fecha
    if (+hasta < inicioAnio || +desde >= finAnio) continue
    const a = signoDe(longitud(cuerpo, desde))
    const b = signoDe(longitud(cuerpo, hasta))
    periodos.push({ cuerpo, desde, hasta, signoDesde: a.signo, gradoDesde: Math.floor(a.grados), signoHasta: b.signo, gradoHasta: Math.floor(b.grados) })
  }
  return periodos
}

export interface EstadoRetrogrado {
  retrogrado: boolean
  /** Periodo en curso (si está retrógrado). */
  actual?: PeriodoRetrogrado
  /** Primer periodo que empieza después de `ahora`. */
  siguiente?: PeriodoRetrogrado
  /** Último periodo que terminó antes de `ahora`. */
  anterior?: PeriodoRetrogrado
}

export function estadoRetrogrado(cuerpo: Cuerpo, ahora: Date): EstadoRetrogrado {
  const anio = ahora.getUTCFullYear()
  const periodos = [...retrogradaciones(cuerpo, anio), ...retrogradaciones(cuerpo, anio + 1)]
    .filter((p, i, todos) => todos.findIndex(q => +q.desde === +p.desde) === i)
    .sort((a, b) => +a.desde - +b.desde)
  const actual = periodos.find(p => +p.desde <= +ahora && +ahora <= +p.hasta)
  return {
    retrogrado: !!actual,
    actual,
    siguiente: periodos.find(p => +p.desde > +ahora),
    anterior: [...periodos].reverse().find(p => +p.hasta < +ahora) ?? retrogradaciones(cuerpo, anio - 1).filter(p => +p.hasta < +ahora).pop(),
  }
}

/** Días enteros (redondeados hacia arriba) entre dos instantes. */
export const diasEntre = (a: Date, b: Date) => Math.ceil((+b - +a) / DIA_MS)

// ── Lunas ────────────────────────────────────────────────────

const FASES_CUARTO: ReadonlyArray<{ icono: string; titulo: string }> = [
  { icono: '🌑', titulo: 'Luna nueva' },
  { icono: '🌓', titulo: 'Cuarto creciente' },
  { icono: '🌕', titulo: 'Luna llena' },
  { icono: '🌗', titulo: 'Cuarto menguante' },
]

function lunas(inicio: Date, fin: Date): Evento[] {
  const salida: Evento[] = []
  let q = SearchMoonQuarter(inicio)
  while (+q.time.date < +fin) {
    const fecha = q.time.date
    const s = signoDe(longitud('Luna', fecha))
    const f = FASES_CUARTO[q.quarter]
    salida.push({ fecha, tipo: 'luna', icono: f.icono, titulo: f.titulo, signo: s.signo, grados: Math.floor(s.grados), conHora: true })
    q = NextMoonQuarter(q)
  }
  return salida
}

/** La próxima fase principal de la Luna (nueva, cuarto creciente, llena o cuarto menguante) después de ese instante. Es barata: no calcula el año entero. */
export function proximaLuna(ahora: Date): Evento {
  // Entre dos fases principales pasan unos 7,4 días como mucho: diez bastan siempre
  return lunas(ahora, new Date(+ahora + 10 * DIA_MS))[0]
}

// ── Eclipses ─────────────────────────────────────────────────

const TIPO_ECLIPSE: Record<string, string> = {
  [EclipseKind.Total]: 'Total',
  [EclipseKind.Partial]: 'Parcial',
  [EclipseKind.Penumbral]: 'Penumbral',
  [EclipseKind.Annular]: 'Anular',
}

function eclipses(inicio: Date, fin: Date): Evento[] {
  const salida: Evento[] = []
  let l = SearchLunarEclipse(inicio)
  while (+l.peak.date < +fin) {
    const s = signoDe(longitud('Luna', l.peak.date))
    salida.push({ fecha: l.peak.date, tipo: 'eclipse', icono: '🌘', titulo: 'Eclipse lunar', subtitulo: TIPO_ECLIPSE[l.kind], signo: s.signo, grados: Math.floor(s.grados), conHora: true })
    l = NextLunarEclipse(l.peak)
  }
  let e = SearchGlobalSolarEclipse(inicio)
  while (+e.peak.date < +fin) {
    const s = signoDe(longitud('Sol', e.peak.date))
    salida.push({ fecha: e.peak.date, tipo: 'eclipse', icono: '🌒', titulo: 'Eclipse solar', subtitulo: TIPO_ECLIPSE[e.kind], signo: s.signo, grados: Math.floor(s.grados), conHora: true })
    e = NextGlobalSolarEclipse(e.peak)
  }
  return salida
}

// ── Ingresos del Sol ─────────────────────────────────────────

function ingresosSolares(inicio: Date, fin: Date): Evento[] {
  const salida: Evento[] = []
  for (let k = 0; k < 12; k++) {
    const t = SearchSunLongitude(k * 30, inicio, 366)
    if (t && +t.date < +fin) {
      salida.push({ fecha: t.date, tipo: 'ingreso', icono: '☀️', titulo: 'El Sol entra en', signo: SIGNOS[k], conHora: true })
    }
  }
  return salida
}

// ── Año completo ─────────────────────────────────────────────

/** Todos los eventos del año, ordenados por fecha. */
export function eventosDelAnio(anio: number): Evento[] {
  const inicio = new Date(Date.UTC(anio, 0, 1))
  const fin = new Date(Date.UTC(anio + 1, 0, 1))
  const eventos: Evento[] = [...lunas(inicio, fin), ...eclipses(inicio, fin), ...ingresosSolares(inicio, fin)]
  for (const cuerpo of PLANETAS_RETROGRADOS) {
    for (const p of retrogradaciones(cuerpo, anio)) {
      if (+p.desde >= +inicio && +p.desde < +fin) {
        eventos.push({ fecha: p.desde, tipo: 'retrogrado', icono: '🔄', titulo: cuerpo, subtitulo: 'Inicia su retrogradación', signo: p.signoDesde, grados: p.gradoDesde, conHora: false })
      }
      if (+p.hasta >= +inicio && +p.hasta < +fin) {
        eventos.push({ fecha: p.hasta, tipo: 'retrogrado', icono: '➡️', titulo: cuerpo, subtitulo: 'Vuelve a movimiento directo', signo: p.signoHasta, grados: p.gradoHasta, conHora: false })
      }
    }
  }
  return eventos.sort((a, b) => +a.fecha - +b.fecha)
}

// ── El cielo de hoy ──────────────────────────────────────────

const FASES_8: ReadonlyArray<{ icono: string; nombre: string }> = [
  { icono: '🌑', nombre: 'Luna nueva' },
  { icono: '🌒', nombre: 'Luna creciente' },
  { icono: '🌓', nombre: 'Cuarto creciente' },
  { icono: '🌔', nombre: 'Gibosa creciente' },
  { icono: '🌕', nombre: 'Luna llena' },
  { icono: '🌖', nombre: 'Gibosa menguante' },
  { icono: '🌗', nombre: 'Cuarto menguante' },
  { icono: '🌘', nombre: 'Luna menguante' },
]

export interface CieloDeHoy {
  luna: { icono: string; nombre: string; signo: Signo; iluminacion: number }
  sol: { signo: Signo; grados: number }
  retrogrados: Cuerpo[]
}

export function cieloDeHoy(ahora: Date): CieloDeHoy {
  const angulo = MoonPhase(ahora) // 0 nueva, 90 cuarto creciente, 180 llena, 270 cuarto menguante
  const fase = FASES_8[Math.floor((((angulo + 22.5) % 360) + 360) % 360 / 45)]
  const sol = signoDe(longitud('Sol', ahora))
  return {
    luna: {
      icono: fase.icono,
      nombre: fase.nombre,
      signo: signoDe(longitud('Luna', ahora)).signo,
      iluminacion: Math.round(Illumination(Body.Moon, ahora).phase_fraction * 100),
    },
    sol: { signo: sol.signo, grados: Math.floor(sol.grados) },
    retrogrados: PLANETAS_RETROGRADOS.filter(c => esRetrogrado(c, ahora)),
  }
}
