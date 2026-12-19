// src/lib/retornosPlanetarios.ts
// ============================================================
// Semitua — Retornos planetarios (Venus, Marte y Júpiter)
// Un planeta «vuelve» cuando regresa a la longitud eclíptica que tenía el día que naciste. Se calcula con la posición real del planeta
// (astronomy-engine, vía efemerides.ts): se buscan los cruces día a día y se afinan por bisección hasta el minuto, igual que en
// retornoSaturno.ts (que sigue siendo la herramienta del retorno de Saturno).
// Visto desde la Tierra, Venus da la vuelta al zodiaco en torno a una vez al año (unos meses antes o después según el momento del ciclo),
// Marte en unos dos años y Júpiter en casi doce. Como los tres retroceden durante unas semanas, cada retorno puede cruzar el grado
// exacto una vez o tres: se agrupan los cruces cercanos en un mismo retorno.
// Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs. Es una invitación a reflexionar, nunca una
// predicción. Los textos son claves fijas en español (se traducen con el diccionario).
// Precisión: sin la hora de nacimiento se toma el mediodía (UTC) de ese día. Venus se mueve hasta 1,25° al día: la posición natal
// puede errar hasta ~0,6° y las fechas, un par de días (más si el planeta está parado sobre ese punto).
// ============================================================

import { longitud, normalizar, signoDe } from './efemerides'
import type { Pagina } from './seoPaginas'
import type { Signo } from './compatibilidadSignos'

export const RUTA_RETORNOS = '/retornos-planetarios'
export type { Signo }

export const PLANETAS = ['Venus', 'Marte', 'Júpiter'] as const
export type PlanetaRetorno = (typeof PLANETAS)[number]

const DIA_MS = 86_400_000
const ANIO_MS = 365.25 * DIA_MS
export const FECHA_MINIMA = '1900-01-01'

export const GLIFO: Record<PlanetaRetorno, string> = { Venus: '♀︎', Marte: '♂︎', Júpiter: '♃︎' }
export const SLUG_PLANETA: Record<PlanetaRetorno, string> = { Venus: 'venus', Marte: 'marte', Júpiter: 'jupiter' }
/** Mientras el planeta está a menos de estos grados de su posición natal, el retorno se considera activo */
export const ORBE: Record<PlanetaRetorno, number> = { Venus: 3, Marte: 5, Júpiter: 7 }
/** Dos cruces separados por menos de estos días son el mismo retorno (el planeta retrocedió y volvió a pasar) */
const HUECO_DIAS: Record<PlanetaRetorno, number> = { Venus: 100, Marte: 200, Júpiter: 400 }
/** Meses de calendario que se enseñan por delante */
export const MESES_CALENDARIO = 24

export const rutaDe = (p: PlanetaRetorno) => `${RUTA_RETORNOS}/${SLUG_PLANETA[p]}`

/** «jupiter» → 'Júpiter'; null si no existe */
export function parsearSlug(slug: string | undefined): PlanetaRetorno | null {
  return PLANETAS.find(p => SLUG_PLANETA[p] === slug) ?? null
}

// ── Posición natal ───────────────────────────────────────────

export interface PlanetaNatal {
  planeta: PlanetaRetorno
  /** Longitud eclíptica (0-360°) a mediodía UTC del día de nacimiento */
  longitud: number
  signo: Signo
  /** Grados dentro del signo (0-30) */
  grados: number
  /** Si ese día el planeta cambia de signo, los dos signos (antes y después); si no, null */
  signoDudoso: [Signo, Signo] | null
  /** El instante que se toma como nacimiento (mediodía UTC) */
  instante: Date
}

/** Instante de nacimiento (mediodía UTC) de una fecha AAAA-MM-DD; null si no es una fecha real */
export function instanteDe(fecha: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  if (!m) return null
  const [a, mes, d] = [+m[1], +m[2], +m[3]]
  const instante = new Date(Date.UTC(a, mes - 1, d, 12))
  if (instante.getUTCFullYear() !== a || instante.getUTCMonth() !== mes - 1 || instante.getUTCDate() !== d) return null
  return instante
}

export function natalDe(planeta: PlanetaRetorno, fecha: string): PlanetaNatal | null {
  const instante = instanteDe(fecha)
  if (!instante) return null
  const lon = longitud(planeta, instante)
  const { signo, grados } = signoDe(lon)
  const dia = (h: number, min = 0) => new Date(Date.UTC(instante.getUTCFullYear(), instante.getUTCMonth(), instante.getUTCDate(), h, min))
  const ini = signoDe(longitud(planeta, dia(0))).signo
  const fin = signoDe(longitud(planeta, dia(23, 59))).signo
  return { planeta, longitud: lon, signo, grados, signoDudoso: ini !== fin ? [ini, fin] : null, instante }
}

// ── Retornos ─────────────────────────────────────────────────

/** Diferencia con signo, en (-180, 180], entre la longitud del planeta en ese instante y la natal */
const diferencia = (n: PlanetaNatal, ms: number) => {
  const d = normalizar(longitud(n.planeta, new Date(ms)) - n.longitud)
  return d > 180 ? d - 360 : d
}

export interface Pase {
  /** El instante exacto (UTC) en que el planeta vuelve al grado natal */
  fecha: Date
  /** true si en ese momento el planeta retrocede */
  retrogrado: boolean
}

export interface RetornoPlanetario {
  planeta: PlanetaRetorno
  /** Los cruces exactos: 1 o 3 (uno si no retrocede sobre el punto; tres si lo cruza, retrocede y vuelve a cruzar) */
  pases: Pase[]
  /** La primera y la última vez que el planeta está a menos de ORBE° de su posición natal en esta vuelta */
  desde: Date
  hasta: Date
}

/** Años que han pasado entre dos instantes */
export const edadEn = (natal: Date, fecha: Date) => (+fecha - +natal) / ANIO_MS

/**
 * Los retornos cuya etapa activa (±ORBE°) toca el intervalo [desde, hasta]. Se explora día a día, con margen por los dos lados
 * para no partir un retorno en dos, y cada cruce se afina por bisección hasta ~1 minuto.
 */
export function retornosEntre(natal: PlanetaNatal, desde: Date, hasta: Date): RetornoPlanetario[] {
  const margen = HUECO_DIAS[natal.planeta] * DIA_MS
  const ini = +desde - margen
  const fin = +hasta + margen
  const pases: Pase[] = []
  let antes = diferencia(natal, ini)
  for (let t = ini + DIA_MS; t <= fin; t += DIA_MS) {
    const ahora = diferencia(natal, t)
    if (Math.abs(ahora) < 90 && antes < 0 !== ahora < 0) {
      let a = t - DIA_MS
      let b = t
      const signoAntes = antes < 0
      while (b - a > 60_000) {
        const medio = (a + b) / 2
        if (diferencia(natal, medio) < 0 === signoAntes) a = medio
        else b = medio
      }
      pases.push({ fecha: new Date((a + b) / 2), retrogrado: antes > 0 })
    }
    antes = ahora
  }

  // Los cruces cercanos son un solo retorno
  const grupos: Pase[][] = []
  for (const p of pases) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && +p.fecha - +ultimo[ultimo.length - 1].fecha < HUECO_DIAS[natal.planeta] * DIA_MS) ultimo.push(p)
    else grupos.push([p])
  }

  const orbe = ORBE[natal.planeta]
  const limite = 600 * DIA_MS
  const resultado: RetornoPlanetario[] = []
  for (const g of grupos) {
    // Ventana activa: desde el primer cruce hacia atrás y desde el último hacia delante, mientras siga a menos de ORBE°
    let a = +g[0].fecha
    while (+g[0].fecha - a < limite && Math.abs(diferencia(natal, a - DIA_MS)) <= orbe) a -= DIA_MS
    let b = +g[g.length - 1].fecha
    while (b - +g[g.length - 1].fecha < limite && Math.abs(diferencia(natal, b + DIA_MS)) <= orbe) b += DIA_MS
    if (b < +desde || a > +hasta) continue
    resultado.push({ planeta: natal.planeta, pases: g, desde: new Date(a), hasta: new Date(b) })
  }
  return resultado
}

export type Situacion = 'pasado' | 'en-curso' | 'proximo'
export const situacionDe = (r: RetornoPlanetario, hoy: Date): Situacion => (hoy < r.desde ? 'proximo' : hoy > r.hasta ? 'pasado' : 'en-curso')

export interface ResumenPlaneta {
  natal: PlanetaNatal
  /** El que está en curso hoy, si lo hay */
  enCurso: RetornoPlanetario | null
  /** El último que terminó antes de hoy */
  anterior: RetornoPlanetario | null
  /** El siguiente que empieza después de hoy */
  siguiente: RetornoPlanetario | null
}

/** Años que se miran hacia cada lado de hoy para encontrar el anterior y el siguiente */
const VENTANA_ANIOS: Record<PlanetaRetorno, number> = { Venus: 3, Marte: 5, Júpiter: 14 }

export function resumenDe(natal: PlanetaNatal, hoy: Date): ResumenPlaneta {
  const v = VENTANA_ANIOS[natal.planeta] * ANIO_MS
  const lista = retornosEntre(natal, new Date(Math.max(+natal.instante, +hoy - v)), new Date(+hoy + v))
  const enCurso = lista.find(r => situacionDe(r, hoy) === 'en-curso') ?? null
  const anterior = [...lista].reverse().find(r => situacionDe(r, hoy) === 'pasado') ?? null
  const siguiente = lista.find(r => situacionDe(r, hoy) === 'proximo') ?? null
  return { natal, enCurso, anterior, siguiente }
}

export interface Calendario {
  natales: PlanetaNatal[]
  resumenes: ResumenPlaneta[]
  /** Los retornos que tocan los próximos MESES_CALENDARIO meses, de los tres planetas, por orden de inicio */
  proximos: RetornoPlanetario[]
}

/** Todo lo que enseña la calculadora; null si la fecha no es válida */
export function calendarioDe(fecha: string, hoy: Date): Calendario | null {
  const natales = PLANETAS.map(p => natalDe(p, fecha))
  if (natales.some(n => n === null)) return null
  const ns = natales as PlanetaNatal[]
  const fin = new Date(+hoy + MESES_CALENDARIO * 30.44 * DIA_MS)
  const proximos = ns.flatMap(n => retornosEntre(n, hoy, fin)).sort((x, y) => +x.desde - +y.desde)
  return { natales: ns, resumenes: ns.map(n => resumenDe(n, hoy)), proximos }
}

/** Todos los retornos de Júpiter de una vida (hasta los 100 años), para ver el ciclo completo */
export function cicloDeJupiter(natal: PlanetaNatal): RetornoPlanetario[] {
  return retornosEntre(natal, natal.instante, new Date(+natal.instante + 100 * ANIO_MS)).filter(r => r.pases.length > 0 && +r.pases[0].fecha > +natal.instante + 5 * ANIO_MS)
}

// ── Textos (reflexión, nunca predicción) ─────────────────────

/** Qué es el retorno de cada planeta y cada cuánto llega */
export const TEXTO_PLANETA: Record<PlanetaRetorno, string> = {
  Venus: 'Visto desde la Tierra, Venus da la vuelta al zodiaco más o menos una vez al año, y retrocede unas seis semanas cada diecinueve meses. Su retorno, cuando vuelve al grado donde estaba el día que naciste, se asocia en la tradición con los vínculos, el placer y los valores: una ocasión para revisar qué y a quién valoras.',
  Marte: 'Marte tarda de media unos dos años en dar la vuelta al zodiaco, y retrocede unos dos meses y medio cada poco más de dos años. Su retorno, cuando vuelve al grado donde estaba el día que naciste, se asocia en la tradición con la energía, la iniciativa y la manera de afrontar lo que te enfrenta: una ocasión para preguntarte hacia dónde diriges tu fuerza.',
  Júpiter: 'Júpiter tarda casi doce años en dar la vuelta al zodiaco, y retrocede unos cuatro meses cada año. Su retorno llega hacia los 12, 24, 36, 47, 59, 71, 83 y 95 años y se asocia en la tradición con el crecimiento, el aprendizaje y el sentido: una etapa para preguntarte qué has aprendido y qué quieres expandir.',
}

/** Lo que suele invitar a mirar cada retorno, según la tradición */
export const TEXTO_RETORNO: Record<PlanetaRetorno, string> = {
  Venus: 'Un retorno de Venus suele vivirse como un momento para revisar tus vínculos y tus gustos: qué te nutre, qué te cuesta soltar y qué quieres cuidar. Es una ocasión de reflexión, no una promesa.',
  Marte: 'Un retorno de Marte suele vivirse como un momento para revisar tu energía y tus decisiones: qué empujas, qué defiendes y qué te desgasta. Es una ocasión de reflexión, no una promesa.',
  Júpiter: 'Un retorno de Júpiter suele vivirse como un momento para mirar tu crecimiento: qué has aprendido desde el anterior, qué quieres abrir y qué merece más espacio. Es una ocasión de reflexión, no una promesa.',
}

/** Preguntas para llevarse (cada una es una clave de diccionario) */
export const PREGUNTAS: Record<PlanetaRetorno, readonly string[]> = {
  Venus: [
    '¿Qué vínculo te nutre hoy y cuál mantienes solo por costumbre?',
    '¿Qué te gustaría cuidar con más atención en los próximos meses?',
  ],
  Marte: [
    '¿Hacia dónde diriges tu energía y qué te devuelve?',
    '¿Qué estás dispuesto a defender y qué conflicto has evitado demasiado tiempo?',
  ],
  Júpiter: [
    '¿Qué has aprendido desde tu último retorno de Júpiter?',
    '¿Qué merece más espacio en tu vida para poder crecer?',
  ],
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_RETORNOS: Pagina = {
  titulo: 'Retornos planetarios: Venus, Marte y Júpiter',
  descripcion: 'Calcula cuándo Venus, Marte y Júpiter vuelven al grado de tu carta natal: fechas exactas, calendario de los próximos meses y qué suele significar cada retorno. Gratis y en tu navegador.',
}

export const seoDePlaneta = (p: PlanetaRetorno): Pagina => ({
  titulo: 'Retorno de {0}: cada cuánto ocurre y qué significa',
  descripcion: 'Retorno de {0}: cada cuánto vuelve a su posición natal, cuándo es tu retorno según tu fecha de nacimiento y qué suele significar esta etapa.',
  vars: [p],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y una ficha por planeta */
export function rutasRetornos(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_RETORNOS, pagina: SEO_RETORNOS }, ...PLANETAS.map(p => ({ ruta: rutaDe(p), pagina: seoDePlaneta(p) }))]
}
