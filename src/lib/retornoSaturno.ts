// src/lib/retornoSaturno.ts
// ============================================================
// Semitua — Tu retorno de Saturno
// Saturno tarda unos 29 años y medio en dar la vuelta al zodiaco. Cuando vuelve a la longitud eclíptica que tenía el día que naciste,
// la astrología habla de tu retorno de Saturno (el primero hacia los 29 años, el segundo hacia los 59 y el tercero hacia los 88).
// Como Saturno retrograda unos cuatro meses al año, puede cruzar ese punto exacto una vez o tres. Se calcula con la posición real
// de Saturno (astronomy-engine, vía efemerides.ts): se busca cada cruce y se afina por bisección hasta el minuto.
// Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs. Es una invitación a reflexionar, nunca una
// predicción. Los textos son claves fijas en español (se traducen con el diccionario).
// Precisión: sin la hora de nacimiento se toma el mediodía (UTC) de ese día; Saturno se mueve menos de 0,13° al día, así que el
// error de su posición natal es menor de 0,07° y el de las fechas, de un día o dos (más si Saturno está parado en ese punto).
// ============================================================

import { longitud, normalizar, signoDe, velocidad } from './efemerides'
import { SIGNOS, SLUG_SIGNO, type Signo } from './compatibilidadSignos'
import type { Pagina } from './seoPaginas'

export const RUTA_SATURNO = '/retorno-de-saturno'
export { SIGNOS }
export type { Signo }

const DIA_MS = 86_400_000
const ANIO_MS = 365.25 * DIA_MS
/** Lo que tarda Saturno en dar la vuelta al zodiaco (años) */
export const PERIODO_SATURNO = 29.457
/** El retorno se considera activo mientras Saturno está a menos de estos grados de su posición natal */
export const ORBE = 7
export const NUMEROS = [1, 2, 3] as const
export type NumeroRetorno = (typeof NUMEROS)[number]

export const FECHA_MINIMA = '1900-01-01'

export const slugDe = (s: Signo) => `saturno-en-${SLUG_SIGNO[s]}`
export const rutaDe = (s: Signo) => `${RUTA_SATURNO}/${slugDe(s)}`

/** «saturno-en-aries» → 'Aries'; null si no existe */
export function parsearSlug(slug: string | undefined): Signo | null {
  const m = /^saturno-en-([a-z]+)$/.exec(slug ?? '')
  return m ? SIGNOS.find(s => SLUG_SIGNO[s] === m[1]) ?? null : null
}

// ── Posición natal ───────────────────────────────────────────

export interface SaturnoNatal {
  /** Longitud eclíptica (0-360°) a mediodía UTC del día de nacimiento */
  longitud: number
  signo: Signo
  /** Grados dentro del signo (0-30) */
  grados: number
  /** Si ese día Saturno cambia de signo, los dos signos (antes y después); si no, null */
  signoDudoso: [Signo, Signo] | null
  /** El instante que se toma como nacimiento (mediodía UTC) */
  instante: Date
}

/** `fecha` es AAAA-MM-DD. Devuelve null si no tiene ese formato o no es una fecha real. */
export function saturnoNatal(fecha: string): SaturnoNatal | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  if (!m) return null
  const [a, mes, d] = [+m[1], +m[2], +m[3]]
  const instante = new Date(Date.UTC(a, mes - 1, d, 12))
  if (instante.getUTCFullYear() !== a || instante.getUTCMonth() !== mes - 1 || instante.getUTCDate() !== d) return null
  const lon = longitud('Saturno', instante)
  const { signo, grados } = signoDe(lon)
  const ini = signoDe(longitud('Saturno', new Date(Date.UTC(a, mes - 1, d, 0)))).signo
  const fin = signoDe(longitud('Saturno', new Date(Date.UTC(a, mes - 1, d, 23, 59)))).signo
  return { longitud: lon, signo, grados, signoDudoso: ini !== fin ? [ini, fin] : null, instante }
}

// ── Retornos ─────────────────────────────────────────────────

/** Diferencia con signo, en (-180, 180], entre la longitud de Saturno en ese instante y la natal */
const diferencia = (natal: number, ms: number) => {
  const d = normalizar(longitud('Saturno', new Date(ms)) - natal)
  return d > 180 ? d - 360 : d
}

export interface Pase {
  /** El instante exacto (UTC) en que Saturno vuelve al grado natal */
  fecha: Date
  /** true si en ese momento Saturno retrocede */
  retrogrado: boolean
}

export interface Retorno {
  numero: NumeroRetorno
  /** Los cruces exactos: 1 o 3 (uno si Saturno no retrocede sobre el punto; tres si lo cruza, retrocede y vuelve a cruzar) */
  pases: Pase[]
  /** La primera y la última vez que Saturno está a menos de ORBE° de su posición natal */
  desde: Date
  hasta: Date
}

/** Años que han pasado entre dos instantes */
export const edadEn = (natal: Date, fecha: Date) => (+fecha - +natal) / ANIO_MS

/** Calcula el retorno número `n` (1, 2 o 3). Se explora día a día unos dos años y medio a cada lado de la fecha media. */
export function retorno(natal: SaturnoNatal, n: NumeroRetorno): Retorno {
  const centro = +natal.instante + n * PERIODO_SATURNO * ANIO_MS
  const ini = centro - 2.5 * ANIO_MS
  const fin = centro + 2.5 * ANIO_MS
  const pases: Pase[] = []
  let desde = Infinity
  let hasta = -Infinity
  let antes = diferencia(natal.longitud, ini)
  if (Math.abs(antes) <= ORBE) desde = Math.min(desde, ini)
  for (let t = ini + DIA_MS; t <= fin; t += DIA_MS) {
    const ahora = diferencia(natal.longitud, t)
    if (Math.abs(ahora) <= ORBE) { desde = Math.min(desde, t); hasta = Math.max(hasta, t) }
    if (Math.abs(ahora) < 90 && antes < 0 !== ahora < 0) {
      // cruce entre t - 1 día y t: se afina por bisección hasta ~1 minuto
      let a = t - DIA_MS
      let b = t
      const signoAntes = antes < 0
      while (b - a > 60_000) {
        const medio = (a + b) / 2
        if (diferencia(natal.longitud, medio) < 0 === signoAntes) a = medio
        else b = medio
      }
      pases.push({ fecha: new Date((a + b) / 2), retrogrado: antes > 0 })
    }
    antes = ahora
  }
  return { numero: n, pases, desde: new Date(desde), hasta: new Date(hasta) }
}

/** Los tres retornos de quien nació ese día (AAAA-MM-DD); null si la fecha no es válida */
export function retornos(fecha: string): { natal: SaturnoNatal; retornos: Retorno[] } | null {
  const natal = saturnoNatal(fecha)
  if (!natal) return null
  return { natal, retornos: NUMEROS.map(n => retorno(natal, n)) }
}

export type Situacion = 'pasado' | 'en-curso' | 'proximo'

export const situacionDe = (r: Retorno, hoy: Date): Situacion => (hoy < r.desde ? 'proximo' : hoy > r.hasta ? 'pasado' : 'en-curso')

/** El retorno que más importa hoy: el que está en curso; si no, el próximo; si ya pasaron todos, el último. */
export function retornoDestacado(rs: readonly Retorno[], hoy: Date): Retorno {
  return rs.find(r => situacionDe(r, hoy) === 'en-curso') ?? rs.find(r => situacionDe(r, hoy) === 'proximo') ?? rs[rs.length - 1]
}

// ── Cuándo estuvo Saturno en cada signo ──────────────────────

export interface Periodo { desde: Date; hasta: Date }

const INICIO_LINEA = Date.UTC(1900, 0, 1)
const FIN_LINEA = Date.UTC(2046, 0, 1)
const PASO_LINEA = 4 * DIA_MS
/** Si Saturno vuelve a un signo al cabo de menos de este tiempo, se cuenta como la misma etapa (retrogradó y regresó). */
const HUECO_MAXIMO = 1.5 * ANIO_MS

let lineaGuardada: { signo: number; ms: number }[] | null = null

/** Las veces que Saturno cambia de signo (en cualquier sentido) entre 1900 y 2045, con el signo al que pasa */
function cambiosDeSigno(): { signo: number; ms: number }[] {
  if (lineaGuardada) return lineaGuardada
  const cambios: { signo: number; ms: number }[] = []
  const indice = (ms: number) => Math.floor(longitud('Saturno', new Date(ms)) / 30)
  let antes = indice(INICIO_LINEA)
  cambios.push({ signo: antes, ms: INICIO_LINEA })
  for (let t = INICIO_LINEA + PASO_LINEA; t <= FIN_LINEA; t += PASO_LINEA) {
    const ahora = indice(t)
    if (ahora !== antes) {
      let a = t - PASO_LINEA
      let b = t
      while (b - a > 60_000) {
        const medio = (a + b) / 2
        if (indice(medio) === antes) a = medio
        else b = medio
      }
      cambios.push({ signo: ahora, ms: Math.round((a + b) / 2) })
      antes = ahora
    }
  }
  lineaGuardada = cambios
  return cambios
}

/** Las etapas en que Saturno estuvo (o estará) en ese signo entre 1900 y 2045. Las idas y vueltas por retrogradación se unen. */
export function periodosEnSigno(signo: Signo): Periodo[] {
  const cambios = cambiosDeSigno()
  const idx = SIGNOS.indexOf(signo)
  const crudos: Periodo[] = []
  cambios.forEach((c, i) => {
    if (c.signo !== idx) return
    const hasta = cambios[i + 1]?.ms ?? FIN_LINEA
    crudos.push({ desde: new Date(c.ms), hasta: new Date(hasta) })
  })
  const unidos: Periodo[] = []
  for (const p of crudos) {
    const ultimo = unidos[unidos.length - 1]
    if (ultimo && +p.desde - +ultimo.hasta < HUECO_MAXIMO) ultimo.hasta = p.hasta
    else unidos.push({ ...p })
  }
  // la primera etapa (ya empezada en 1900) y la última (sin terminar en 2045) no están completas: no se enseñan
  return unidos.filter(p => +p.desde > INICIO_LINEA && +p.hasta < FIN_LINEA)
}

// ── Textos (reflexión, nunca predicción) ─────────────────────

/** Lo que suele pedir cada retorno, según la tradición */
export const TEXTO_RETORNO: Record<NumeroRetorno, string> = {
  1: 'El primer retorno, hacia los 29 años, suele vivirse como el paso a la vida adulta: se revisa lo construido hasta ahora (trabajo, pareja, lugar donde vives) y aparece la pregunta de si de verdad es tuyo. Es una etapa de decisiones y de asumir responsabilidades.',
  2: 'El segundo retorno, hacia los 59 años, se asocia con un balance de la madurez: qué se ha cosechado, qué se quiere conservar y cómo se quiere vivir la etapa siguiente. Suele traer preguntas sobre el trabajo, la salud y lo que uno deja a los demás.',
  3: 'El tercer retorno, hacia los 88 años, es una etapa poco frecuente. La tradición la relaciona con la sabiduría acumulada, con el cierre de ciclos largos y con la manera de mirar la propia historia.',
}

/** Lo que Saturno pide en cada signo: la lección de quien nació con él ahí y de su retorno */
export const TEXTO_SIGNO: Record<Signo, string> = {
  Aries: 'Con Saturno en Aries, la lección gira en torno a la iniciativa: aprender a actuar sin esperar permiso y a sostener lo que empiezas. Su retorno invita a preguntarte cómo usas tu impulso y qué estás dispuesto a asumir por ti mismo.',
  Tauro: 'Con Saturno en Tauro, la lección gira en torno a la seguridad: construir con paciencia, valorar lo que tienes y distinguir lo estable de lo que solo es costumbre. Su retorno invita a revisar tu relación con el dinero, el cuerpo y los recursos.',
  Géminis: 'Con Saturno en Géminis, la lección gira en torno a la mente: ordenar las ideas, elegir qué aprender y comunicar con responsabilidad. Su retorno invita a preguntarte qué sabes de verdad, qué dices y a quién escuchas.',
  Cáncer: 'Con Saturno en Cáncer, la lección gira en torno a la seguridad emocional: construir un hogar interior y aprender a cuidar sin cargar con todo. Su retorno invita a revisar tus raíces, tu familia y lo que te hace sentir a salvo.',
  Leo: 'Con Saturno en Leo, la lección gira en torno a la expresión: mostrarte sin necesitar aplauso y crear con constancia. Su retorno invita a preguntarte qué quieres expresar, cómo te valoras y qué merece tu esfuerzo.',
  Virgo: 'Con Saturno en Virgo, la lección gira en torno al trabajo y al detalle: perfeccionar sin exigirte de más y servir sin olvidarte de ti. Su retorno invita a revisar tus rutinas, tu salud y el sentido de lo que haces cada día.',
  Libra: 'Con Saturno en Libra, la lección gira en torno a los vínculos: equilibrar lo que das y lo que recibes y asumir los compromisos que eliges. Su retorno invita a revisar tus relaciones, tus acuerdos y tu manera de ser justo.',
  Escorpio: 'Con Saturno en Escorpio, la lección gira en torno a la profundidad: confiar, soltar el control y atravesar las crisis sin esconderte. Su retorno invita a mirar lo que has evitado, tus vínculos íntimos y lo que necesita transformarse.',
  Sagitario: 'Con Saturno en Sagitario, la lección gira en torno al sentido: dar forma a tus creencias y comprometerte con lo que crees. Su retorno invita a preguntarte qué verdades sostienes, qué quieres aprender y hacia dónde vas.',
  Capricornio: 'Con Saturno en Capricornio, su propio signo, la lección gira en torno a la responsabilidad: construir con disciplina sin perder la calidez. Su retorno invita a revisar tus metas, tus logros y el precio que pagas por ellos.',
  Acuario: 'Con Saturno en Acuario, la lección gira en torno al lugar que ocupas entre los demás: ser fiel a tu originalidad sin aislarte. Su retorno invita a preguntarte a qué comunidades perteneces y qué ideales quieres sostener.',
  Piscis: 'Con Saturno en Piscis, la lección gira en torno a la fe y la sensibilidad: poner límites sin cerrar el corazón y dar forma a lo que imaginas. Su retorno invita a revisar tus sueños, tus escapes y tu relación con lo invisible.',
}

/** Preguntas para llevarse (cada una es una clave de diccionario) */
export const PREGUNTAS = [
  '¿Qué has construido que de verdad es tuyo y qué has heredado sin elegirlo?',
  '¿A qué compromiso le debes más atención y de cuál necesitas despedirte?',
  '¿Qué responsabilidad estás evitando y cuál estás cargando sin que te toque?',
  '¿Qué harías distinto si el tiempo que tienes fuera más corto?',
] as const

// ── SEO ──────────────────────────────────────────────────────

export const SEO_SATURNO: Pagina = {
  titulo: 'Retorno de Saturno: cuándo es el tuyo y qué significa',
  descripcion: 'Calcula cuándo es tu retorno de Saturno con tu fecha de nacimiento: las fechas exactas de cada paso, cuánto dura y qué suele significar esta etapa. Gratis y en tu navegador.',
}

export const seoDeSigno = (s: Signo): Pagina => ({
  titulo: 'Saturno en {0}: retorno de Saturno y significado',
  descripcion: 'Saturno en {0}: qué significa nacer con este Saturno, entre qué años nació cada generación y cómo se vive su retorno de Saturno.',
  vars: [s],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y los 12 signos */
export function rutasSaturno(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_SATURNO, pagina: SEO_SATURNO }, ...SIGNOS.map(s => ({ ruta: rutaDe(s), pagina: seoDeSigno(s) }))]
}

// Se exporta para las pruebas: la velocidad (negativa = retrógrado) de Saturno en un instante
export const velocidadSaturno = (fecha: Date) => velocidad('Saturno', fecha)
