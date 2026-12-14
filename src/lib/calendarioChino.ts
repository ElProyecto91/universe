// src/lib/calendarioChino.ts
// ============================================================
// Semitua — Calendario chino: año nuevo lunar, animal y elemento, y relaciones entre animales
//
// El zodiaco chino NO cambia el 1 de enero: cambia con el año nuevo lunar, que cae entre el 21 de enero y
// el 20 de febrero. Quien nace antes de esa fecha pertenece al animal del año anterior. Esta es la regla
// que casi nadie aplica bien con una tabla de años, así que aquí se calcula:
//
//   · El mes lunar empieza el día (en hora de China, UTC+8) de la luna nueva.
//   · El mes 11 es el que contiene el solsticio de invierno. El año nuevo es el primer día del mes 1: dos
//     lunas nuevas después del mes 11 (tres si entre medias hay un mes intercalar, que es el primero sin
//     término solar mayor, es decir, sin que el Sol cruce un múltiplo de 30° de longitud).
//   · Las lunas nuevas y las longitudes del Sol salen de `astronomy-engine`.
//
// Tallo y rama: el animal es la rama terrestre y el elemento sale del tallo celeste del año lunar
// (los dos últimos dígitos del tallo: 0-1 Madera, 2-3 Fuego, 4-5 Tierra, 6-7 Metal, 8-9 Agua; par = yang).
//
// Prueba: `node scripts/calendario-chino-prueba.mjs`.
// ============================================================

import { SearchMoonPhase, SearchSunLongitude } from 'astronomy-engine'
import { longitud } from './efemerides'

const DIA_MS = 86_400_000
/** Hora oficial de China (UTC+8) desde el 1 de enero de 1929. */
const CST_MS = 8 * 3_600_000
/** Antes de 1929 el calendario se calculaba con la hora media de Pekín (UTC+7:45:40). */
const PEKIN_MS = (7 * 3600 + 45 * 60 + 40) * 1000
const CAMBIO_HORA = Math.floor(Date.UTC(1929, 0, 1) / DIA_MS)

export const ANIMALES = ['Rata', 'Buey', 'Tigre', 'Conejo', 'Dragón', 'Serpiente', 'Caballo', 'Cabra', 'Mono', 'Gallo', 'Perro', 'Cerdo'] as const
export type Animal = (typeof ANIMALES)[number]
export const ELEMENTOS_CHINOS = ['Madera', 'Fuego', 'Tierra', 'Metal', 'Agua'] as const
export type ElementoChino = (typeof ELEMENTOS_CHINOS)[number]

export const CARACTERES_ANIMAL = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'] as const

/** Identificador para las rutas: sin tildes ni mayúsculas. */
export const SLUG_ANIMAL: Record<Animal, string> = {
  Rata: 'rata', Buey: 'buey', Tigre: 'tigre', Conejo: 'conejo', Dragón: 'dragon', Serpiente: 'serpiente',
  Caballo: 'caballo', Cabra: 'cabra', Mono: 'mono', Gallo: 'gallo', Perro: 'perro', Cerdo: 'cerdo',
}

export function animalDeSlug(slug: string): Animal | null {
  return ANIMALES.find(a => SLUG_ANIMAL[a] === slug) ?? null
}

// ── Días civiles en hora de China ────────────────────────────

const diaCST = (instante: Date) => {
  const dia = Math.floor((+instante + CST_MS) / DIA_MS)
  return dia < CAMBIO_HORA ? Math.floor((+instante + PEKIN_MS) / DIA_MS) : dia
}
const aIso = (dia: number) => new Date(dia * DIA_MS).toISOString().slice(0, 10)
const deIso = (iso: string) => { const [a, m, d] = iso.split('-').map(Number); return Math.floor(Date.UTC(a, m - 1, d) / DIA_MS) }
const mediaNocheCST = (dia: number) => new Date(dia * DIA_MS - (dia < CAMBIO_HORA ? PEKIN_MS : CST_MS))

function lunasNuevas(desde: Date, hasta: Date): Date[] {
  const salida: Date[] = []
  let inicio = desde
  for (;;) {
    const t = SearchMoonPhase(0, inicio, 40)
    if (!t || +t.date > +hasta) break
    salida.push(t.date)
    inicio = new Date(+t.date + 20 * DIA_MS)
  }
  return salida
}

const solsticioDeInvierno = (anio: number): Date => {
  const t = SearchSunLongitude(270, new Date(Date.UTC(anio, 10, 25)), 60)
  if (!t) throw new Error(`Sin solsticio de invierno en ${anio}`)
  return t.date
}

/** ¿Contiene el mes [inicio, fin) (días CST) un término solar mayor, es decir, un múltiplo de 30° del Sol? */
function tieneTerminoMayor(inicio: number, fin: number): boolean {
  const a = Math.floor(longitud('Sol', mediaNocheCST(inicio)) / 30)
  const b = Math.floor(longitud('Sol', mediaNocheCST(fin)) / 30)
  return a !== b
}

export interface InicioAnioChino {
  /** Fecha civil (AAAA-MM-DD) del primer día del año lunar, en hora de China */
  fecha: string
  /** Instante exacto (UTC) de la luna nueva con que empieza */
  lunaNueva: Date
}

const cacheInicios = new Map<number, InicioAnioChino>()

/** Año nuevo lunar del año gregoriano dado (1850–2200). */
export function inicioAnioChino(anio: number): InicioAnioChino {
  const guardado = cacheInicios.get(anio)
  if (guardado) return guardado

  const sol0 = solsticioDeInvierno(anio - 1)
  const sol1 = solsticioDeInvierno(anio)
  const lunas = lunasNuevas(new Date(+sol0 - 45 * DIA_MS), new Date(+sol1 + 45 * DIA_MS))
  const dias = lunas.map(diaCST)
  const d0 = diaCST(sol0), d1 = diaCST(sol1)
  const mes = (d: number) => { let k = -1; for (let i = 0; i < dias.length; i++) if (dias[i] <= d) k = i; return k }
  const m11a = mes(d0), m11b = mes(d1)
  if (m11a < 0 || m11b < 0 || m11b + 1 >= dias.length) throw new Error(`Sin datos lunares suficientes para ${anio}`)

  // De un mes 11 al siguiente hay 12 o 13 meses; en el segundo caso, el primero sin término mayor es el intercalar
  const hayIntercalar = m11b - m11a === 13
  let numero = 11
  let intercalarVisto = false
  for (let j = m11a + 1; j <= m11b; j++) {
    const esIntercalar = hayIntercalar && !intercalarVisto && !tieneTerminoMayor(dias[j], dias[j + 1])
    if (esIntercalar) { intercalarVisto = true; continue }
    numero = numero === 12 ? 1 : numero + 1
    if (numero === 1) {
      const r = { fecha: aIso(dias[j]), lunaNueva: lunas[j] }
      cacheInicios.set(anio, r)
      return r
    }
  }
  throw new Error(`No se encontró el año nuevo lunar de ${anio}`)
}

// ── Año chino, animal y elemento ─────────────────────────────

export interface AnioChino {
  /** Año gregoriano en que empieza */
  anio: number
  /** Primer día (AAAA-MM-DD, hora de China) */
  inicio: string
  /** Último día (AAAA-MM-DD) */
  fin: string
  animal: Animal
  /** Índice 0–11 (Rata = 0) */
  indiceAnimal: number
  elemento: ElementoChino
  /** Yang: tallo par (Madera yang, Fuego yang…); yin: tallo impar */
  polaridad: 'yang' | 'yin'
}

export function indiceAnimalDeAnio(anio: number): number { return (((anio - 4) % 12) + 12) % 12 }
export function indiceTalloDeAnio(anio: number): number { return (((anio - 4) % 10) + 10) % 10 }

/** Los datos del año chino que empieza en el año gregoriano indicado. */
export function anioChino(anio: number): AnioChino {
  const i = indiceAnimalDeAnio(anio)
  const t = indiceTalloDeAnio(anio)
  const fin = deIso(inicioAnioChino(anio + 1).fecha) - 1
  return {
    anio,
    inicio: inicioAnioChino(anio).fecha,
    fin: aIso(fin),
    animal: ANIMALES[i],
    indiceAnimal: i,
    elemento: ELEMENTOS_CHINOS[Math.floor(t / 2)],
    polaridad: t % 2 === 0 ? 'yang' : 'yin',
  }
}

/** El año chino al que pertenece una fecha civil (AAAA-MM-DD). Antes del año nuevo lunar sigue siendo el año anterior. */
export function anioChinoDe(fecha: string): AnioChino {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Formato esperado: AAAA-MM-DD')
  const anio = Number(fecha.slice(0, 4))
  return anioChino(deIso(fecha) >= deIso(inicioAnioChino(anio).fecha) ? anio : anio - 1)
}

/** Años gregorianos en que empezó un año de ese animal, entre `desde` y `hasta` (ambos inclusive). */
export function aniosDelAnimal(animal: Animal, desde: number, hasta: number): number[] {
  const i = ANIMALES.indexOf(animal)
  const salida: number[] = []
  for (let a = desde; a <= hasta; a++) if (indiceAnimalDeAnio(a) === i) salida.push(a)
  return salida
}

// ── Relaciones entre animales (tradición del Tai Sui) ────────

export type TipoRelacion = 'mismo' | 'choque' | 'armonia-seis' | 'armonia-tres' | 'dano' | 'castigo' | 'autocastigo' | 'ruptura'

const PARES_RUPTURA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]]
const GRUPOS_CASTIGO = [[2, 5, 8], [1, 7, 10]]
const PARES_CASTIGO = [[0, 3]]
const AUTOCASTIGO = new Set([4, 6, 9, 11])

/** Todas las relaciones tradicionales entre el animal de una persona y el animal de un año (índices 0–11). */
export function relaciones(persona: number, anio: number): TipoRelacion[] {
  const r: TipoRelacion[] = []
  const par = (lista: number[][]) => lista.some(([a, b]) => (a === persona && b === anio) || (a === anio && b === persona))
  if (persona === anio) {
    r.push('mismo')
    if (AUTOCASTIGO.has(persona)) r.push('autocastigo')
    return r
  }
  if (((persona + 6) % 12) === anio) r.push('choque')
  if ((persona + anio) % 12 === 1) r.push('armonia-seis')
  if (persona % 4 === anio % 4) r.push('armonia-tres')
  if ((persona + anio) % 12 === 7) r.push('dano')
  if (GRUPOS_CASTIGO.some(g => g.includes(persona) && g.includes(anio)) || par(PARES_CASTIGO)) r.push('castigo')
  if (par(PARES_RUPTURA)) r.push('ruptura')
  return r
}

/** Los animales que forman con `animal` cada tipo de relación (para las fichas). */
export function animalesEnRelacion(animal: number, tipo: Exclude<TipoRelacion, 'mismo' | 'autocastigo'>): number[] {
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(o => o !== animal && relaciones(animal, o).includes(tipo))
}

// ── Elementos: ciclo de generación y de control ──────────────

export type RelacionElemental = 'igual' | 'el-anio-te-nutre' | 'tu-nutres-al-anio' | 'el-anio-te-controla' | 'controlas-al-anio'

/** Madera → Fuego → Tierra → Metal → Agua → Madera (cada uno nutre al siguiente). */
const GENERA: Record<ElementoChino, ElementoChino> = { Madera: 'Fuego', Fuego: 'Tierra', Tierra: 'Metal', Metal: 'Agua', Agua: 'Madera' }
/** Madera → Tierra → Agua → Fuego → Metal → Madera (cada uno controla al siguiente). */
const CONTROLA: Record<ElementoChino, ElementoChino> = { Madera: 'Tierra', Tierra: 'Agua', Agua: 'Fuego', Fuego: 'Metal', Metal: 'Madera' }

export function relacionElemental(persona: ElementoChino, anio: ElementoChino): RelacionElemental {
  if (persona === anio) return 'igual'
  if (GENERA[anio] === persona) return 'el-anio-te-nutre'
  if (GENERA[persona] === anio) return 'tu-nutres-al-anio'
  if (CONTROLA[anio] === persona) return 'el-anio-te-controla'
  return 'controlas-al-anio'
}
