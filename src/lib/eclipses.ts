// src/lib/eclipses.ts
// ============================================================
// Semitua — Eclipses desde tu ciudad
// Los eclipses solares y lunares de 2026 a 2031, y cómo se ven desde un lugar concreto: a qué hora empiezan, cuándo
// llegan al máximo, cuánto se cubre el Sol y si el astro está sobre el horizonte. Se calcula con astronomy-engine (MIT).
// Módulo puro (sin React ni red) para poder probarlo desde Node y para que lo lea el prerenderizado.
// Sin IA y sin coste por visita. Es información astronómica y reflexión, nunca predicción.
// Todos los textos de este módulo son claves fijas en español (se traducen con el diccionario).
// ============================================================

import {
  Body, EclipseKind, Equator, Horizon, NextGlobalSolarEclipse, NextLocalSolarEclipse, NextLunarEclipse, Observer,
  SearchGlobalSolarEclipse, SearchLocalSolarEclipse, SearchLunarEclipse,
} from 'astronomy-engine'
import { longitud, signoDe } from './efemerides'
import type { Pagina } from './seoPaginas'

export type TipoEclipse = 'solar' | 'lunar'
export type ClaseEclipse = 'total' | 'anular' | 'parcial' | 'penumbral'
export type Visibilidad = 'completa' | 'parcial' | 'ninguna'

/** Lo mínimo que hace falta de una ciudad (compatible con `Ciudad` de ciudades.ts) */
export interface Lugar { nombre: string; latitud: number; longitud: number; zona: string }

export interface Eclipse {
  /** «2027-08-02-solar»: fecha UTC del máximo y tipo. Es la ruta de su página. */
  id: string
  tipo: TipoEclipse
  /** Clase global (la mejor que se ve desde algún punto de la Tierra) */
  clase: ClaseEclipse
  maximo: Date
  /** Signo (en español) y grado donde cae el eclipse: el Sol en uno solar, la Luna en uno lunar */
  signo: string
  grados: number
}

/** Fase de un eclipse: clave en español, instante y altura del astro sobre el horizonte (grados) */
export interface Fase { clave: string; fecha: Date; altura: number }

export interface Vista {
  eclipse: Eclipse
  /** Clase tal como se ve desde ese lugar (un eclipse total global suele verse parcial) */
  clase: ClaseEclipse
  /** Fracción del disco solar cubierta (solar) o de la Luna dentro de la sombra (lunar), de 0 a 1 */
  cubierto: number
  visibilidad: Visibilidad
  fases: Fase[]
  /** Máximo local y altura del astro en ese instante */
  maximo: Date
  alturaMaximo: number
  /** Duración de la fase total o anular, en segundos (solo si el lugar la ve) */
  duracionTotalSeg: number | null
}

export const ANIO_MIN = 2026
export const ANIO_MAX = 2031
export const RUTA_ECLIPSES = '/eclipses'
export const rutaDeEclipse = (e: Eclipse) => `${RUTA_ECLIPSES}/${e.id}`

const DIA = 86_400_000

const CLASE: Record<string, ClaseEclipse> = {
  [EclipseKind.Total]: 'total',
  [EclipseKind.Annular]: 'anular',
  [EclipseKind.Partial]: 'parcial',
  [EclipseKind.Penumbral]: 'penumbral',
}

/** Nombre de la clase, igual que en el calendario astral (ya está en el diccionario) */
export const NOMBRE_CLASE: Record<ClaseEclipse, string> = { total: 'Total', anular: 'Anular', parcial: 'Parcial', penumbral: 'Penumbral' }
export const NOMBRE_TIPO: Record<TipoEclipse, string> = { solar: 'Eclipse solar', lunar: 'Eclipse lunar' }
export const ICONO: Record<TipoEclipse, string> = { solar: '🌒', lunar: '🌘' }
export const claveEvento = (e: { tipo: TipoEclipse; clase: ClaseEclipse }) => `${e.tipo}-${e.clase}`

/** Nombre completo de cada clase de eclipse (frases enteras: cada una tiene su traducción) */
export const NOMBRE_EVENTO: Record<string, string> = {
  'solar-total': 'Eclipse solar total',
  'solar-anular': 'Eclipse solar anular',
  'solar-parcial': 'Eclipse solar parcial',
  'lunar-total': 'Eclipse lunar total',
  'lunar-parcial': 'Eclipse lunar parcial',
  'lunar-penumbral': 'Eclipse lunar penumbral',
}

const idDe = (fecha: Date, tipo: TipoEclipse) => `${fecha.toISOString().slice(0, 10)}-${tipo}`

// ── Los eclipses del periodo ─────────────────────────────────

let cache: Eclipse[] | null = null

/** Todos los eclipses de 2026 a 2031 (el mismo rango para todo el mundo: las rutas no dependen de «hoy»). */
export function eclipsesDelPeriodo(): Eclipse[] {
  if (cache) return cache
  const inicio = new Date(Date.UTC(ANIO_MIN, 0, 1))
  const fin = +new Date(Date.UTC(ANIO_MAX + 1, 0, 1))
  const salida: Eclipse[] = []
  let l = SearchLunarEclipse(inicio)
  while (+l.peak.date < fin) {
    const s = signoDe(longitud('Luna', l.peak.date))
    salida.push({ id: idDe(l.peak.date, 'lunar'), tipo: 'lunar', clase: CLASE[l.kind], maximo: l.peak.date, signo: s.signo, grados: Math.floor(s.grados) })
    l = NextLunarEclipse(l.peak)
  }
  let e = SearchGlobalSolarEclipse(inicio)
  while (+e.peak.date < fin) {
    const s = signoDe(longitud('Sol', e.peak.date))
    salida.push({ id: idDe(e.peak.date, 'solar'), tipo: 'solar', clase: CLASE[e.kind], maximo: e.peak.date, signo: s.signo, grados: Math.floor(s.grados) })
    e = NextGlobalSolarEclipse(e.peak)
  }
  cache = salida.sort((a, b) => +a.maximo - +b.maximo)
  return cache
}

export const eclipsePorId = (id: string) => eclipsesDelPeriodo().find(e => e.id === id) ?? null

/** El primer eclipse cuyo máximo es posterior a `ahora` (o null si ya pasó todo el periodo) */
export const proximoEclipse = (ahora: Date, tipo?: TipoEclipse) =>
  eclipsesDelPeriodo().find(e => +e.maximo > +ahora && (!tipo || e.tipo === tipo)) ?? null

// ── Cómo se ve desde un lugar ────────────────────────────────

const observador = (l: Lugar) => new Observer(l.latitud, l.longitud, 0)

function alturaLuna(fecha: Date, obs: Observer): number {
  const eq = Equator(Body.Moon, fecha, obs, true, true)
  return Horizon(fecha, obs, eq.ra, eq.dec, 'normal').altitude
}

/** Todas las alturas sobre el horizonte (el eclipse se ve de principio a fin), solo algunas, o ninguna */
function visibilidadDe(alturas: number[]): Visibilidad {
  if (alturas.every(a => a <= 0)) return 'ninguna'
  if (alturas.every(a => a > 0)) return 'completa'
  return 'parcial'
}

function vistaSolar(e: Eclipse, obs: Observer): Vista | null {
  let l
  try { l = SearchLocalSolarEclipse(new Date(+e.maximo - 3 * DIA), obs) } catch { return null }
  // Si el lugar no ve este eclipse, la búsqueda devuelve el siguiente que sí vea: se descarta
  if (Math.abs(+l.peak.time.date - +e.maximo) > DIA) return null
  const clase = CLASE[l.kind]
  const fases: Fase[] = [{ clave: 'Empieza el eclipse', fecha: l.partial_begin.time.date, altura: l.partial_begin.altitude }]
  if (l.total_begin) fases.push({ clave: clase === 'anular' ? 'Empieza la fase anular' : 'Empieza la totalidad', fecha: l.total_begin.time.date, altura: l.total_begin.altitude })
  fases.push({ clave: 'Máximo', fecha: l.peak.time.date, altura: l.peak.altitude })
  if (l.total_end) fases.push({ clave: clase === 'anular' ? 'Termina la fase anular' : 'Termina la totalidad', fecha: l.total_end.time.date, altura: l.total_end.altitude })
  fases.push({ clave: 'Termina el eclipse', fecha: l.partial_end.time.date, altura: l.partial_end.altitude })
  return {
    eclipse: e, clase, cubierto: l.obscuration,
    visibilidad: visibilidadDe([l.partial_begin.altitude, l.peak.altitude, l.partial_end.altitude]),
    fases, maximo: l.peak.time.date, alturaMaximo: l.peak.altitude,
    duracionTotalSeg: l.total_begin && l.total_end ? Math.round((+l.total_end.time.date - +l.total_begin.time.date) / 1000) : null,
  }
}

function vistaLunar(e: Eclipse, obs: Observer): Vista {
  // La búsqueda parte de unos días antes: el siguiente eclipse lunar que encuentra es este
  const l = SearchLunarEclipse(new Date(+e.maximo - 3 * DIA))
  const pico = l.peak.date
  const min = (m: number) => new Date(+pico + m * 60_000)
  const clase = CLASE[l.kind]
  const fases: Fase[] = []
  const poner = (clave: string, fecha: Date) => fases.push({ clave, fecha, altura: alturaLuna(fecha, obs) })
  poner('Entra en la penumbra', min(-l.sd_penum))
  if (l.sd_partial > 0) poner('Empieza el eclipse parcial', min(-l.sd_partial))
  if (l.sd_total > 0) poner('Empieza el eclipse total', min(-l.sd_total))
  poner('Máximo', pico)
  if (l.sd_total > 0) poner('Termina el eclipse total', min(l.sd_total))
  if (l.sd_partial > 0) poner('Termina el eclipse parcial', min(l.sd_partial))
  poner('Sale de la penumbra', min(l.sd_penum))
  // Lo que cuenta es la parte que se nota: la sombra si la hay, y si no, la penumbra
  const ventana = l.sd_partial > 0 ? l.sd_partial : l.sd_penum
  const alturaPico = alturaLuna(pico, obs)
  const visibilidad = visibilidadDe([alturaLuna(min(-ventana), obs), alturaPico, alturaLuna(min(ventana), obs)])
  return {
    eclipse: e, clase, cubierto: l.obscuration, visibilidad, fases, maximo: pico, alturaMaximo: alturaPico,
    duracionTotalSeg: l.sd_total > 0 ? Math.round(l.sd_total * 2 * 60) : null,
  }
}

/** Cómo se ve ese eclipse desde ese lugar; null si el lugar queda fuera de su alcance geométrico. */
export function vistaDesde(e: Eclipse, lugar: Lugar): Vista | null {
  const obs = observador(lugar)
  return e.tipo === 'solar' ? vistaSolar(e, obs) : vistaLunar(e, obs)
}

/** Los próximos eclipses que se ven (entero o en parte) desde el lugar, del más cercano al más lejano. */
export function proximosDesde(lugar: Lugar, ahora: Date, max = 8): Vista[] {
  const salida: Vista[] = []
  for (const e of eclipsesDelPeriodo()) {
    if (+e.maximo + DIA < +ahora) continue
    const v = vistaDesde(e, lugar)
    if (!v || v.visibilidad === 'ninguna') continue
    // Una Luna que ya se ha puesto en el máximo no deja nada que ver; un Sol que se pone con el eclipse en marcha sí
    if (e.tipo === 'lunar' && v.alturaMaximo <= 0) continue
    if (+v.fases[v.fases.length - 1].fecha < +ahora) continue
    salida.push(v)
    if (salida.length >= max) break
  }
  return salida
}

/** Ciudades de referencia para la tabla de cada eclipse (coordenadas y zonas del buscador de ciudades) */
export const CIUDADES_REFERENCIA: Lugar[] = [
  { nombre: 'Madrid', latitud: 40.417, longitud: -3.703, zona: 'Europe/Madrid' },
  { nombre: 'Barcelona', latitud: 41.389, longitud: 2.159, zona: 'Europe/Madrid' },
  { nombre: 'Valencia', latitud: 39.47, longitud: -0.376, zona: 'Europe/Madrid' },
  { nombre: 'Sevilla', latitud: 37.389, longitud: -5.984, zona: 'Europe/Madrid' },
  { nombre: 'Zaragoza', latitud: 41.649, longitud: -0.889, zona: 'Europe/Madrid' },
  { nombre: 'Málaga', latitud: 36.721, longitud: -4.421, zona: 'Europe/Madrid' },
  { nombre: 'Bilbao', latitud: 43.263, longitud: -2.935, zona: 'Europe/Madrid' },
  { nombre: 'Valladolid', latitud: 41.652, longitud: -4.724, zona: 'Europe/Madrid' },
  { nombre: 'Palma', latitud: 39.57, longitud: 2.65, zona: 'Europe/Madrid' },
  { nombre: 'Cádiz', latitud: 36.527, longitud: -6.289, zona: 'Europe/Madrid' },
  { nombre: 'Lisboa', latitud: 38.722, longitud: -9.139, zona: 'Europe/Lisbon' },
  { nombre: 'Ciudad de México', latitud: 19.428, longitud: -99.128, zona: 'America/Mexico_City' },
  { nombre: 'Bogotá', latitud: 4.61, longitud: -74.082, zona: 'America/Bogota' },
  { nombre: 'Lima', latitud: -12.043, longitud: -77.028, zona: 'America/Lima' },
  { nombre: 'Santiago', latitud: -33.457, longitud: -70.648, zona: 'America/Santiago' },
  { nombre: 'Buenos Aires', latitud: -34.613, longitud: -58.377, zona: 'America/Argentina/Buenos_Aires' },
]

/** Las ciudades de referencia desde las que se ve el eclipse, de mayor a menor cobertura (las que ven la totalidad, primero). */
export function tablaDeCiudades(e: Eclipse): { lugar: Lugar; vista: Vista }[] {
  const filas: { lugar: Lugar; vista: Vista }[] = []
  for (const lugar of CIUDADES_REFERENCIA) {
    const vista = vistaDesde(e, lugar)
    if (vista && vista.visibilidad !== 'ninguna') filas.push({ lugar, vista })
  }
  const peso = (v: Vista) => (v.clase === 'total' || v.clase === 'anular' ? 2 : 1) + v.cubierto
  return filas.sort((a, b) => peso(b.vista) - peso(a.vista))
}

/** Todas las ciudades de referencia con lo que ven (o no) de ese eclipse: las que lo ven entero, primero. Sirve sobre todo en los lunares. */
export function visibilidadPorCiudad(e: Eclipse): { lugar: Lugar; vista: Vista | null }[] {
  const orden: Record<string, number> = { completa: 0, parcial: 1, ninguna: 2 }
  return CIUDADES_REFERENCIA
    .map(lugar => ({ lugar, vista: vistaDesde(e, lugar) }))
    .sort((a, b) => (orden[a.vista?.visibilidad ?? 'ninguna'] - orden[b.vista?.visibilidad ?? 'ninguna']))
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_ECLIPSES: Pagina = {
  titulo: 'Próximos eclipses desde tu ciudad: hora y visibilidad',
  descripcion: 'Los eclipses solares y lunares de 2026 a 2031: a qué hora empiezan en tu ciudad, cuánto se cubre el Sol y cómo verlos con seguridad. Cálculo propio, gratis y en tu navegador.',
}

const SEO_CLASE: Record<string, Pagina> = {
  'solar-total': {
    titulo: 'Eclipse solar total del {0}',
    descripcion: 'Eclipse solar total del {0}: dónde se ve la totalidad, a qué hora llega a tu ciudad, cuánto se cubre el Sol y cómo mirarlo con seguridad. Cálculo propio y gratis.',
  },
  'solar-anular': {
    titulo: 'Eclipse solar anular del {0}',
    descripcion: 'Eclipse solar anular del {0}: dónde se ve el anillo de fuego, a qué hora llega a tu ciudad, cuánto se cubre el Sol y cómo mirarlo con seguridad. Cálculo propio y gratis.',
  },
  'solar-parcial': {
    titulo: 'Eclipse solar parcial del {0}',
    descripcion: 'Eclipse solar parcial del {0}: a qué hora lo verás desde tu ciudad, cuánto se cubre el Sol y cómo mirarlo con seguridad. Cálculo propio y gratis.',
  },
  'lunar-total': {
    titulo: 'Eclipse lunar total del {0}',
    descripcion: 'Eclipse lunar total del {0}: a qué hora empieza en tu ciudad, cuánto dura la totalidad y si la Luna está sobre el horizonte. Cálculo propio y gratis.',
  },
  'lunar-parcial': {
    titulo: 'Eclipse lunar parcial del {0}',
    descripcion: 'Eclipse lunar parcial del {0}: a qué hora empieza en tu ciudad y si la Luna está sobre el horizonte. Cálculo propio y gratis.',
  },
  'lunar-penumbral': {
    titulo: 'Eclipse lunar penumbral del {0}',
    descripcion: 'Eclipse lunar penumbral del {0}: a qué hora llega al máximo en tu ciudad y por qué casi no se nota a simple vista. Cálculo propio y gratis.',
  },
}

/** Fecha (UTC, como el id de la ruta) del máximo en el idioma pedido; en español es lo que ven los buscadores */
function fechaDelMaximo(f: Date, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(f)
  } catch {
    return f.toISOString().slice(0, 10)
  }
}

/** Título y descripción de la página de un eclipse. La fecha va en el idioma de la persona; los robots la ven en español. */
export function seoDeEclipse(e: Eclipse, locale = 'es-ES'): Pagina {
  return { ...SEO_CLASE[claveEvento(e)], vars: [fechaDelMaximo(e.maximo, locale)] }
}

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap) */
export function rutasEclipses(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_ECLIPSES, pagina: SEO_ECLIPSES }, ...eclipsesDelPeriodo().map(e => ({ ruta: rutaDeEclipse(e), pagina: seoDeEclipse(e) }))]
}

// ── Textos fijos por clase (claves en español) ───────────────

export const DESCRIPCION_CLASE: Record<string, string> = {
  'solar-total': 'La Luna tapa por completo el disco del Sol durante unos minutos: el día se oscurece, baja la temperatura y aparece la corona solar. Solo se ve desde una franja estrecha de la Tierra; fuera de ella el eclipse es parcial.',
  'solar-anular': 'La Luna está lejos de la Tierra y no llega a tapar todo el Sol: queda un anillo de luz alrededor. Solo se ve desde una franja estrecha; fuera de ella el eclipse es parcial. Nunca se puede mirar sin filtro.',
  'solar-parcial': 'La Luna tapa solo una parte del Sol. Desde la mayor parte de la zona de visibilidad el cielo apenas se oscurece, así que conviene mirar siempre con gafas de eclipse certificadas.',
  'lunar-total': 'La Luna atraviesa por completo la sombra de la Tierra y se tiñe de rojo cobrizo. Se ve desde cualquier lugar donde la Luna esté sobre el horizonte y es seguro mirarlo a simple vista.',
  'lunar-parcial': 'Una parte de la Luna entra en la sombra de la Tierra y parece que le falta un bocado. Se ve desde cualquier lugar donde la Luna esté sobre el horizonte y es seguro mirarlo a simple vista.',
  'lunar-penumbral': 'La Luna pasa solo por la penumbra de la Tierra y se oscurece muy poco: a simple vista casi no se nota. Es el eclipse más discreto.',
}

export const TRADICION_TIPO: Record<TipoEclipse, string> = {
  solar: 'En la tradición astrológica un eclipse solar cae en luna nueva y se vive como un umbral: un momento para soltar lo que ya no sirve y plantar una intención nueva. Es una invitación a observar qué empieza en ti, no una predicción de lo que ocurrirá.',
  lunar: 'En la tradición astrológica un eclipse lunar cae en luna llena y se vive como un cierre: un momento para ver con claridad lo que se ha completado y dejarlo ir. Es una invitación a mirar qué soltar, no una predicción de lo que ocurrirá.',
}
