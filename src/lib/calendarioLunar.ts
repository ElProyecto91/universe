// src/lib/calendarioLunar.ts
// ============================================================
// Semitua — Calendario lunar del mes (/calendario-lunar)
//
// Para cada día del mes: la fase de la Luna, su iluminación y el signo en que está, más la hora exacta de las fases principales y de
// cada cambio de signo. Posiciones reales con astronomy-engine (MIT), calculadas en el navegador: sin IA, sin red y sin coste por
// visita. Módulo puro (sin React) para poder probarlo desde Node y para que lo lea el prerenderizado.
//
// Convenciones:
//   · Los días son los del reloj del dispositivo (la zona horaria local), no los de UTC. La fase y el signo de cada día son los del
//     mediodía local; los cambios de signo y las fases principales llevan su hora exacta.
//   · Signo de la Luna = zodiaco tropical, posición geocéntrica aparente (la misma que usa el resto de las herramientas).
//   · Las fases principales (nueva, cuartos y llena) se marcan el día en que ocurren; el resto de los días llevan la fase intermedia.
//   · No se calcula la «Luna sin curso» (haría falta una lista de aspectos con orbes y no hay un criterio único).
// Todo texto es reflexión sobre los ciclos, nunca predicción.
// ============================================================

import { Body, Illumination, MoonPhase, NextMoonQuarter, SearchMoonQuarter } from 'astronomy-engine'
import { SIGNOS, longitud } from './efemerides'
import type { Pagina } from './seoPaginas'

export type Signo = (typeof SIGNOS)[number]
export { SIGNOS }

export const RUTA_LUNAR = '/calendario-lunar'
/** Meses con página propia (indexable). El cálculo vale para cualquier mes entre 1900 y 2100, pero solo estos entran en el mapa del sitio. */
export const ANIO_MIN = 2026
export const ANIO_MAX = 2030
export const ANIO_LIMITE_MIN = 1900
export const ANIO_LIMITE_MAX = 2100

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const

const DIA_MS = 86_400_000
const PASO_MS = 6 * 3_600_000 // la Luna recorre como mucho ~4° en 6 h: nunca salta un signo entero
const dos = (n: number) => String(n).padStart(2, '0')

export const GLIFOS_SIGNO: Record<Signo, string> = {
  Aries: '♈', Tauro: '♉', Géminis: '♊', Cáncer: '♋', Leo: '♌', Virgo: '♍',
  Libra: '♎', Escorpio: '♏', Sagitario: '♐', Capricornio: '♑', Acuario: '♒', Piscis: '♓',
}

// ── Enlaces ──────────────────────────────────────────────────

export const rutaDeMes = (anio: number, mes: number) => `${RUTA_LUNAR}/${MESES[mes - 1]}-${anio}`

/** «enero-2027» → { anio: 2027, mes: 1 }; cualquier otra cosa → null */
export function parsearMes(slug: string | undefined): { anio: number; mes: number } | null {
  const m = /^([a-z]+)-(\d{4})$/.exec(slug ?? '')
  if (!m) return null
  const mes = (MESES as readonly string[]).indexOf(m[1]) + 1
  const anio = Number(m[2])
  if (mes < 1 || anio < ANIO_LIMITE_MIN || anio > ANIO_LIMITE_MAX) return null
  return { anio, mes }
}

/** El mes anterior y el siguiente (cambian de año en enero y diciembre) */
export const mesVecino = (anio: number, mes: number, paso: -1 | 1): { anio: number; mes: number } => {
  const n = anio * 12 + (mes - 1) + paso
  return { anio: Math.floor(n / 12), mes: (n % 12) + 1 }
}

/** ¿Tiene este mes su propia página indexable? */
export const esMesIndexable = (anio: number, mes: number) => mes >= 1 && mes <= 12 && anio >= ANIO_MIN && anio <= ANIO_MAX

// ── Fases ────────────────────────────────────────────────────

export type IdFase =
  | 'nueva' | 'creciente' | 'cuarto-creciente' | 'gibosa-creciente'
  | 'llena' | 'gibosa-menguante' | 'cuarto-menguante' | 'menguante'

export interface InfoFase {
  icono: string
  nombre: string
  /** Una línea de la tradición: reflexión, no predicción */
  texto: string
  principal: boolean
}

export const FASES: Record<IdFase, InfoFase> = {
  'nueva': { icono: '🌑', nombre: 'Luna nueva', principal: true, texto: 'Tradicionalmente es el momento de empezar y de poner intención en lo que quieres sembrar.' },
  'creciente': { icono: '🌒', nombre: 'Luna creciente', principal: false, texto: 'La luz va creciendo: una etapa para dar los primeros pasos y sostener lo que empiezas.' },
  'cuarto-creciente': { icono: '🌓', nombre: 'Cuarto creciente', principal: true, texto: 'Mitad del camino hacia la llena: suelen aparecer los obstáculos y toca decidir y actuar.' },
  'gibosa-creciente': { icono: '🌔', nombre: 'Gibosa creciente', principal: false, texto: 'Casi llena: una etapa para ajustar, afinar y preparar lo que quieres mostrar.' },
  'llena': { icono: '🌕', nombre: 'Luna llena', principal: true, texto: 'Máxima luz: se ve con claridad lo que ha crecido. Tradicionalmente, un momento para reconocer y celebrar.' },
  'gibosa-menguante': { icono: '🌖', nombre: 'Gibosa menguante', principal: false, texto: 'La luz empieza a bajar: una etapa para compartir lo aprendido y agradecer.' },
  'cuarto-menguante': { icono: '🌗', nombre: 'Cuarto menguante', principal: true, texto: 'Una etapa para revisar, soltar lo que ya no sirve y poner límites.' },
  'menguante': { icono: '🌘', nombre: 'Luna menguante', principal: false, texto: 'El descanso antes de un nuevo ciclo: recoger, cerrar y bajar el ritmo.' },
}

/** Las fases principales en el orden en que las devuelve astronomy-engine (quarter 0, 1, 2, 3) */
const PRINCIPALES: readonly IdFase[] = ['nueva', 'cuarto-creciente', 'llena', 'cuarto-menguante']

/** La fase intermedia según el ángulo Sol-Luna (0° nueva, 90° cuarto creciente, 180° llena, 270° cuarto menguante) */
export function faseIntermedia(angulo: number): IdFase {
  const a = ((angulo % 360) + 360) % 360
  if (a < 90) return 'creciente'
  if (a < 180) return 'gibosa-creciente'
  if (a < 270) return 'gibosa-menguante'
  return 'menguante'
}

// ── Cómo se siente la Luna en cada signo ─────────────────────
// Texto de tradición para el tono del día, nunca una predicción.

export const TEXTO_LUNA_EN: Record<Signo, string> = {
  Aries: 'Las emociones se sienten rápidas y directas: un buen día para empezar algo pequeño y para notar tu impaciencia.',
  Tauro: 'Pide calma, cuerpo y cosas concretas: comer bien, pasear, disfrutar con los sentidos y no correr.',
  Géminis: 'La mente va deprisa: un día para conversar, escribir y aprender, y también para cuidar la dispersión.',
  Cáncer: 'La sensibilidad sube: hogar, familia y cuidado. Conviene escuchar lo que necesitas para sentirte a salvo.',
  Leo: 'Hay ganas de expresarse y de ser visto: un día para crear, jugar y reconocer lo que mereces.',
  Virgo: 'Un día para ordenar, limpiar y revisar rutinas, con atención al cuerpo y sin exigirte de más.',
  Libra: 'Las relaciones y la armonía pasan al frente: un buen día para acuerdos, para la belleza y para pensar qué necesitas del otro.',
  Escorpio: 'Las emociones se sienten intensas y profundas: un día para mirar lo que se evita, soltar el control y confiar con cuidado.',
  Sagitario: 'Hay ganas de moverse y de ampliar horizontes: un día para aprender, viajar, reírse y volver a creer en algo.',
  Capricornio: 'Foco, orden y responsabilidad: un día para avanzar en las metas con paciencia y sin perder el calor.',
  Acuario: 'Aparece una mirada distinta y ganas de compartir: ideas, amistades y proyectos que importan al grupo.',
  Piscis: 'La intuición y la sensibilidad están al máximo: un día para descansar, crear y poner límites suaves para no absorberlo todo.',
}

// ── Tipos ────────────────────────────────────────────────────

/** Una fase principal con su instante exacto */
export interface FaseExacta { fecha: Date; id: IdFase }

/** El instante en que la Luna entra en un signo */
export interface IngresoLunar { fecha: Date; signo: Signo; desde: Signo }

export interface DiaLunar {
  /** 1..31 */
  dia: number
  /** AAAA-MM-DD con el día civil local */
  iso: string
  /** Mediodía local de ese día: el instante con el que se calculan la fase y el signo */
  mediodia: Date
  fase: IdFase
  /** Si una fase principal ocurre ese día, su instante exacto */
  instante: Date | null
  /** Iluminación del disco al mediodía, 0..100 */
  iluminacion: number
  signo: Signo
  /** Grados dentro del signo al mediodía */
  grados: number
  /** Cambios de signo que ocurren durante ese día (casi siempre 0 o 1; algún día sin cambio en 2-3 días seguidos) */
  cambios: IngresoLunar[]
}

export interface MesLunar {
  anio: number
  mes: number
  dias: DiaLunar[]
  fases: FaseExacta[]
  ingresos: IngresoLunar[]
  /** Casillas vacías antes del día 1 con la semana empezando en lunes (0 = el día 1 es lunes) */
  huecoInicial: number
}

/** AAAA-MM-DD del día civil local de un instante */
export const claveLocal = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

const indiceSigno = (fecha: Date) => Math.floor(longitud('Luna', fecha) / 30) % 12

// ── Cálculo ──────────────────────────────────────────────────

/** Las fases principales con instante entre dos fechas (ambas incluidas por el inicio, excluida la del final) */
export function fasesEntre(desde: Date, hasta: Date): FaseExacta[] {
  const salida: FaseExacta[] = []
  // Se empieza un día antes por si la búsqueda cae justo después de una fase
  let q = SearchMoonQuarter(new Date(+desde - DIA_MS))
  while (+q.time.date < +hasta) {
    if (+q.time.date >= +desde) salida.push({ fecha: q.time.date, id: PRINCIPALES[q.quarter] })
    q = NextMoonQuarter(q)
  }
  return salida
}

/** Cada cambio de signo de la Luna entre dos instantes, con su hora exacta (bisección hasta ~1 s) */
export function ingresosEntre(desde: Date, hasta: Date): IngresoLunar[] {
  const salida: IngresoLunar[] = []
  let t0 = +desde - PASO_MS
  let i0 = indiceSigno(new Date(t0))
  while (t0 < +hasta) {
    const t1 = t0 + PASO_MS
    const i1 = indiceSigno(new Date(t1))
    if (i1 !== i0) {
      let a = t0, b = t1
      for (let k = 0; k < 15; k++) {
        const m = (a + b) / 2
        if (indiceSigno(new Date(m)) === i0) a = m
        else b = m
      }
      const instante = new Date(b)
      if (+instante >= +desde && +instante < +hasta) salida.push({ fecha: instante, signo: SIGNOS[i1], desde: SIGNOS[i0] })
    }
    t0 = t1
    i0 = i1
  }
  return salida
}

/** Todo lo del mes: un registro por día más las fases principales y los cambios de signo con su hora */
export function mesLunar(anio: number, mes: number): MesLunar {
  const inicio = new Date(anio, mes - 1, 1)
  const fin = new Date(anio, mes, 1)
  const numDias = new Date(anio, mes, 0).getDate()
  const fases = fasesEntre(inicio, fin)
  const ingresos = ingresosEntre(inicio, fin)
  const fasePorDia = new Map(fases.map(f => [claveLocal(f.fecha), f]))

  const dias: DiaLunar[] = []
  for (let dia = 1; dia <= numDias; dia++) {
    const mediodia = new Date(anio, mes - 1, dia, 12)
    const iso = `${anio}-${dos(mes)}-${dos(dia)}`
    const exacta = fasePorDia.get(iso) ?? null
    const lon = longitud('Luna', mediodia)
    const i = Math.floor(lon / 30) % 12
    dias.push({
      dia,
      iso,
      mediodia,
      fase: exacta ? exacta.id : faseIntermedia(MoonPhase(mediodia)),
      instante: exacta ? exacta.fecha : null,
      iluminacion: Math.round(Illumination(Body.Moon, mediodia).phase_fraction * 100),
      signo: SIGNOS[i],
      grados: lon - i * 30,
      cambios: ingresos.filter(g => claveLocal(g.fecha) === iso),
    })
  }
  return { anio, mes, dias, fases, ingresos, huecoInicial: (inicio.getDay() + 6) % 7 }
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_LUNAR: Pagina = {
  titulo: 'Calendario lunar: fases y signo de la Luna',
  descripcion: 'El calendario lunar del mes: la fase de la Luna de cada día, en qué signo está, cuándo es la luna nueva y la llena y la hora de cada cambio de signo. Gratis y en tu navegador.',
}

export const SEO_LUNAR_MES: Pagina = {
  titulo: 'Calendario lunar de {0}: fases y signos',
  descripcion: 'Fases de la Luna de {0}. Luna nueva: {1}. Luna llena: {2}. Con el signo de la Luna de cada día y la hora de cada cambio. Gratis.',
}

/** Las fases principales del mes tal como las vería quien vive en España peninsular: así el resumen para buscadores es siempre el mismo */
function diasMadrid(anio: number, mes: number, id: IdFase, locale: string): string {
  const trozos = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' })
  const mesDe = new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Europe/Madrid' })
  const dias = fasesEntre(new Date(Date.UTC(anio, mes - 1, 1) - 2 * DIA_MS), new Date(Date.UTC(anio, mes, 1) + 2 * DIA_MS))
    .filter(f => f.id === id && Number(mesDe.format(f.fecha)) === mes)
    .map(f => trozos.format(f.fecha))
  // Dos lunas del mismo tipo en un mes (luna azul): «1 de enero y 31 de enero»
  return dias.length ? dias.join(' / ') : '—'
}

/** `locale` solo cambia cómo se escriben el mes y los días; el título y la descripción en español son los que ve el buscador */
export function seoDeMes(anio: number, mes: number, locale = 'es-ES'): Pagina {
  const nombre = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(anio, mes - 1, 15)))
  return { ...SEO_LUNAR_MES, vars: [nombre, diasMadrid(anio, mes, 'nueva', locale), diasMadrid(anio, mes, 'llena', locale)] }
}

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap) */
export function rutasLunar(): { ruta: string; pagina: Pagina }[] {
  const salida: { ruta: string; pagina: Pagina }[] = [{ ruta: RUTA_LUNAR, pagina: SEO_LUNAR }]
  for (let a = ANIO_MIN; a <= ANIO_MAX; a++) {
    for (let m = 1; m <= 12; m++) salida.push({ ruta: rutaDeMes(a, m), pagina: seoDeMes(a, m) })
  }
  return salida
}
