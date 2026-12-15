// src/lib/estaciones.ts
// ============================================================
// Semitua — Solsticios y equinoccios
// Los cuatro momentos del año en que cambia la estación, con la hora exacta, calculados con astronomy-engine
// (MIT). Módulo puro (sin React ni red) para poder probarlo desde Node y para que lo lea el prerenderizado.
// Sin IA y sin coste por visita. Es reflexión sobre los ciclos del año, nunca predicción.
// ============================================================

import { Seasons } from 'astronomy-engine'
import type { Pagina } from './seoPaginas'

export type Hemisferio = 'norte' | 'sur'
export type IdEstacion = 'marzo' | 'junio' | 'septiembre' | 'diciembre'

export interface MomentoEstacional {
  id: IdEstacion
  tipo: 'equinoccio' | 'solsticio'
  /** Instante exacto (se pinta en la zona horaria del dispositivo) */
  fecha: Date
}

/** Años con página propia (indexable). El cálculo vale para cualquier año, pero solo estos entran en el mapa del sitio. */
export const ANIO_MIN = 2026
export const ANIO_MAX = 2035
export const RUTA_ESTACIONES = '/solsticios-equinoccios'
export const rutaDeAnio = (anio: number) => `${RUTA_ESTACIONES}/${anio}`

export const IDS: readonly IdEstacion[] = ['marzo', 'junio', 'septiembre', 'diciembre']

/** Los cuatro momentos de un año, en orden cronológico */
export function momentosDelAnio(anio: number): MomentoEstacional[] {
  const s = Seasons(anio)
  return [
    { id: 'marzo', tipo: 'equinoccio', fecha: s.mar_equinox.date },
    { id: 'junio', tipo: 'solsticio', fecha: s.jun_solstice.date },
    { id: 'septiembre', tipo: 'equinoccio', fecha: s.sep_equinox.date },
    { id: 'diciembre', tipo: 'solsticio', fecha: s.dec_solstice.date },
  ]
}

// La estación que EMPIEZA en cada momento depende del hemisferio: lo que es verano al norte es invierno al sur.
const NOMBRES: Record<Hemisferio, Record<IdEstacion, string>> = {
  norte: { marzo: 'Equinoccio de primavera', junio: 'Solsticio de verano', septiembre: 'Equinoccio de otoño', diciembre: 'Solsticio de invierno' },
  sur: { marzo: 'Equinoccio de otoño', junio: 'Solsticio de invierno', septiembre: 'Equinoccio de primavera', diciembre: 'Solsticio de verano' },
}
export const nombreMomento = (id: IdEstacion, hem: Hemisferio): string => NOMBRES[hem][id]

export type Estacion = 'primavera' | 'verano' | 'otoño' | 'invierno'
const ESTACION_QUE_EMPIEZA: Record<Hemisferio, Record<IdEstacion, Estacion>> = {
  norte: { marzo: 'primavera', junio: 'verano', septiembre: 'otoño', diciembre: 'invierno' },
  sur: { marzo: 'otoño', junio: 'invierno', septiembre: 'primavera', diciembre: 'verano' },
}
export const estacionQueEmpieza = (id: IdEstacion, hem: Hemisferio): Estacion => ESTACION_QUE_EMPIEZA[hem][id]

/** La celebración tradicional de cada momento (los nombres coinciden con SABBATS de motores/ruedaDelAno) */
const CELEBRACION: Record<Hemisferio, Record<IdEstacion, 'Ostara' | 'Litha' | 'Mabon' | 'Yule'>> = {
  norte: { marzo: 'Ostara', junio: 'Litha', septiembre: 'Mabon', diciembre: 'Yule' },
  sur: { marzo: 'Mabon', junio: 'Yule', septiembre: 'Ostara', diciembre: 'Litha' },
}
export const celebracionDe = (id: IdEstacion, hem: Hemisferio) => CELEBRACION[hem][id]

export const ICONO: Record<Estacion, string> = { primavera: '🌱', verano: '☀️', otoño: '🍂', invierno: '❄️' }

/** El siguiente momento estacional posterior a `ahora` y el último ya pasado */
export function alrededorDe(ahora: Date): { anterior: MomentoEstacional; siguiente: MomentoEstacional } {
  const anio = ahora.getUTCFullYear()
  const todos = [...momentosDelAnio(anio - 1), ...momentosDelAnio(anio), ...momentosDelAnio(anio + 1)]
  const i = todos.findIndex(m => +m.fecha > +ahora)
  return { anterior: todos[i - 1], siguiente: todos[i] }
}

export interface CuentaAtras { dias: number; horas: number; minutos: number; pasado: boolean }

export function cuentaAtras(ahora: Date, destino: Date): CuentaAtras {
  const ms = +destino - +ahora
  const pasado = ms <= 0
  const total = Math.floor(Math.abs(ms) / 60000)
  return { dias: Math.floor(total / 1440), horas: Math.floor((total % 1440) / 60), minutos: total % 60, pasado }
}

/** Una conjetura prudente del hemisferio por la zona horaria del dispositivo (la persona puede cambiarla). */
export function hemisferioProbable(zona: string | undefined): Hemisferio {
  if (!zona) return 'norte'
  const sur = /^(Australia\/|Pacific\/(Auckland|Fiji|Tongatapu|Apia|Noumea|Port_Moresby|Guam)|Antarctica\/|Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Luanda|Kinshasa|Lubumbashi)|America\/(Argentina\/|Buenos_Aires|Santiago|Montevideo|Asuncion|La_Paz|Lima|Sao_Paulo|Cuiaba|Campo_Grande|Bahia|Recife|Fortaleza|Maceio|Belem|Manaus|Porto_Velho|Rio_Branco)|Indian\/(Antananarivo|Mauritius|Reunion|Maldives|Comoro|Mayotte)|Atlantic\/(Stanley|St_Helena))/
  return sur.test(zona) ? 'sur' : 'norte'
}

// ── SEO ──────────────────────────────────────────────────────────────────────

export const SEO_ESTACIONES: Pagina = {
  titulo: 'Solsticios y equinoccios: fechas y hora exacta',
  descripcion: 'Cuándo son los solsticios y los equinoccios, con la hora exacta en tu zona horaria, la cuenta atrás hasta el próximo y su significado tradicional. Gratis y en tu navegador.',
}

export const SEO_ESTACIONES_ANIO: Pagina = {
  titulo: 'Solsticios y equinoccios de {0}',
  descripcion: 'Fechas de los solsticios y equinoccios de {0}: {1}. Con la hora exacta en tu zona horaria, la cuenta atrás y su significado tradicional.',
}

/** Día de cada momento en España peninsular, en español, para el resumen que ven los buscadores */
function diaEnEspana(fecha: Date): string {
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(fecha)
}

export function seoDeAnio(anio: number): Pagina {
  const f = momentosDelAnio(anio).map(m => diaEnEspana(m.fecha))
  return { ...SEO_ESTACIONES_ANIO, vars: [String(anio), `${f[0]}, ${f[1]}, ${f[2]} y ${f[3]}`] }
}

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap) */
export function rutasEstaciones(): { ruta: string; pagina: Pagina }[] {
  const anios: number[] = []
  for (let a = ANIO_MIN; a <= ANIO_MAX; a++) anios.push(a)
  return [{ ruta: RUTA_ESTACIONES, pagina: SEO_ESTACIONES }, ...anios.map(a => ({ ruta: rutaDeAnio(a), pagina: seoDeAnio(a) }))]
}
