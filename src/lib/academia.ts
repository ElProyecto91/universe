// src/lib/academia.ts
// ============================================================
// Semitua — Academias de tarot y de runas
// Material de estudio con tarjetas (ver y comprobar) y series de preguntas de práctica sobre los 22 arcanos mayores
// y las 24 runas del Futhark antiguo. No se escribe texto nuevo de contenido: se reutilizan los nombres, los números,
// las palabras clave y los significados que ya tienen las demás herramientas (y sus traducciones). Módulo puro (sin
// React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs. El progreso (cuántas veces seguidas se ha
// acertado cada tarjeta) vive solo en localStorage, en este dispositivo.
// ============================================================

import { ARCANOS, rutaDeArcano, slugDeNombre } from './arcanoDeNacimiento'
import { RUNAS } from './motores/runas'
import { enteroAlAzar } from './azar'

export type MazoId = 'tarot' | 'runas'
/** visual: ver la carta o el signo y decir cómo se llama; palabras: unas palabras clave y decir de quién son; clave: el número o la letra. */
export type TipoPregunta = 'visual' | 'palabras' | 'clave'

export interface Tarjeta {
  /** Identificador estable (el mismo trozo de dirección de la ficha) */
  id: string
  nombre: string
  /** «Riqueza · Abundancia · Éxito» tal como está en los datos */
  palabras: string
  /** Número romano de la carta o letra de la runa */
  clave: string
  /** El significado, tal como lo cuenta la herramienta de origen */
  texto: string
  /** Lámina del arcano (public/tarot/m/) */
  imagen?: string
  /** Signo de la runa */
  simbolo?: string
  /** Dirección de la ficha completa */
  ficha: string
}

export interface Mazo {
  id: MazoId
  ruta: string
  tarjetas: readonly Tarjeta[]
  tipos: readonly TipoPregunta[]
  /** Qué es la «clave» de este mazo: «Número» o «Letra» */
  nombreClave: string
}

export const RUTA_ACADEMIA_TAROT = '/academia-de-tarot'
export const RUTA_ACADEMIA_RUNAS = '/academia-de-runas'

const TAROT: Mazo = {
  id: 'tarot',
  ruta: RUTA_ACADEMIA_TAROT,
  nombreClave: 'Número',
  tipos: ['visual', 'palabras', 'clave'],
  tarjetas: ARCANOS.map(a => ({
    id: a.slug, nombre: a.nombre, palabras: a.keywords, clave: a.numero, texto: a.descripcion, imagen: a.imagen, ficha: rutaDeArcano(a),
  })),
}

const RUNAS_MAZO: Mazo = {
  id: 'runas',
  ruta: RUTA_ACADEMIA_RUNAS,
  nombreClave: 'Letra',
  tipos: ['visual', 'palabras', 'clave'],
  tarjetas: RUNAS.map(r => ({
    id: slugDeNombre(r.nombre), nombre: r.nombre, palabras: r.keywords, clave: r.transliteracion, texto: r.significado, simbolo: r.simbolo,
    ficha: `/enciclopedia/runas/${slugDeNombre(r.nombre)}`,
  })),
}

export const MAZOS: Record<MazoId, Mazo> = { tarot: TAROT, runas: RUNAS_MAZO }
export const esMazo = (x: unknown): x is MazoId => x === 'tarot' || x === 'runas'
export const mazoDe = (id: MazoId): Mazo => MAZOS[id]
export const tarjetaPorId = (mazo: Mazo, id: string | undefined): Tarjeta | null => mazo.tarjetas.find(t => t.id === id) ?? null

/** Qué se avisa en cada mazo: los significados cambian según la tradición. */
export const NOTAS: Record<MazoId, string> = {
  tarot: 'Es material de estudio, no una predicción. Los números siguen la baraja Rider-Waite (Fuerza es la VIII y la Justicia la XI; en el Tarot de Marsella van al revés) y los significados cambian según la tradición y la persona que lee.',
  runas: 'Es material de estudio, no una predicción. Son las 24 runas del Futhark antiguo; sus significados actuales son una interpretación moderna de los nombres de las runas y cambian según la fuente.',
}

// ── Azar (inyectable para poder probarlo) ────────────────────

/** Entero al azar en [0, n). En la app es `enteroAlAzar`; las pruebas pasan una versión con semilla. */
export type Azar = (n: number) => number

export function mezclar<T>(lista: readonly T[], azar: Azar = enteroAlAzar): T[] {
  const r = [...lista]
  for (let i = r.length - 1; i > 0; i--) {
    const j = azar(i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

// ── Preguntas ────────────────────────────────────────────────

export const OPCIONES = 4
export const PREGUNTAS_POR_SERIE = 10

export interface Pregunta {
  tipo: TipoPregunta
  /** La tarjeta por la que se pregunta */
  id: string
  /** Lo que se ofrece: nombres (visual y palabras) o números/letras (clave); siempre 4 y todas distintas */
  opciones: string[]
  /** Posición de la opción correcta */
  correcta: number
}

/** Lo que aparece en el botón de una opción para esta pregunta */
export const textoDeOpcion = (tipo: TipoPregunta, t: Tarjeta): string => (tipo === 'clave' ? t.clave : t.nombre)

export function crearPregunta(mazo: Mazo, id: string, tipo: TipoPregunta, azar: Azar = enteroAlAzar): Pregunta {
  const t = tarjetaPorId(mazo, id)
  if (!t) throw new Error(`Tarjeta desconocida: ${id}`)
  const correcta = textoDeOpcion(tipo, t)
  const vistos = new Set<string>([correcta])
  const distractores: string[] = []
  for (const otra of mezclar(mazo.tarjetas, azar)) {
    const texto = textoDeOpcion(tipo, otra)
    if (vistos.has(texto)) continue
    vistos.add(texto)
    distractores.push(texto)
    if (distractores.length === OPCIONES - 1) break
  }
  const opciones = mezclar([correcta, ...distractores], azar)
  return { tipo, id, opciones, correcta: opciones.indexOf(correcta) }
}

/** Una serie de preguntas de tarjetas distintas: primero las que menos se dominan (con desempate al azar) y un tipo por turno. */
export function crearSerie(mazo: Mazo, progreso: Progreso, n = PREGUNTAS_POR_SERIE, azar: Azar = enteroAlAzar): Pregunta[] {
  const tope = Math.min(n, mazo.tarjetas.length)
  const orden = mezclar(mazo.tarjetas, azar)
    .map((t, i) => ({ t, i, nivel: Math.min(progreso[mazo.id][t.id]?.racha ?? 0, RACHA_DOMINADA) }))
    .sort((a, b) => a.nivel - b.nivel || a.i - b.i)
    .slice(0, tope)
  const tipos = mezclar(mazo.tipos, azar)
  return mezclar(orden, azar).map((x, k) => crearPregunta(mazo, x.t.id, tipos[k % tipos.length], azar))
}

// ── Progreso (solo en este dispositivo) ──────────────────────

/** Cuántas veces seguidas se ha acertado una tarjeta y cuántas veces se ha preguntado */
export interface Avance { racha: number; vistas: number }
export type Progreso = Record<MazoId, Record<string, Avance>>

export const CLAVE_ACADEMIA = 'semitua_academia'
/** Con esta racha una tarjeta se da por aprendida (y deja de salir antes que las demás) */
export const RACHA_DOMINADA = 2
const TOPE_CONTADOR = 999

export const progresoVacio = (): Progreso => ({ tarot: {}, runas: {} })

const avanceValido = (a: unknown): a is Avance => {
  const x = a as Avance
  return !!x && Number.isInteger(x.racha) && Number.isInteger(x.vistas) && x.racha >= 0 && x.vistas >= x.racha && x.vistas <= TOPE_CONTADOR && x.racha <= TOPE_CONTADOR
}

export function leerProgreso(bruto: string | null): Progreso {
  const p = progresoVacio()
  if (!bruto) return p
  try {
    const x = JSON.parse(bruto) as Record<string, unknown>
    if (!x || typeof x !== 'object') return p
    for (const id of Object.keys(MAZOS) as MazoId[]) {
      const m = x[id]
      if (!m || typeof m !== 'object') continue
      for (const [k, v] of Object.entries(m as Record<string, unknown>)) {
        if (tarjetaPorId(MAZOS[id], k) && avanceValido(v)) p[id][k] = { racha: v.racha, vistas: v.vistas }
      }
    }
    return p
  } catch { return progresoVacio() }
}

export const serializarProgreso = (p: Progreso): string => JSON.stringify(p)

export function registrarRespuesta(p: Progreso, mazo: Mazo, id: string, acierto: boolean): Progreso {
  if (!tarjetaPorId(mazo, id)) return p
  const antes = p[mazo.id][id] ?? { racha: 0, vistas: 0 }
  const despues: Avance = { racha: acierto ? Math.min(antes.racha + 1, TOPE_CONTADOR) : 0, vistas: Math.min(antes.vistas + 1, TOPE_CONTADOR) }
  return { ...p, [mazo.id]: { ...p[mazo.id], [id]: despues } }
}

export const reiniciarMazo = (p: Progreso, mazo: Mazo): Progreso => ({ ...p, [mazo.id]: {} })

export interface ResumenProgreso { total: number; dominadas: number; enRepaso: number; nuevas: number }

export function resumenProgreso(mazo: Mazo, p: Progreso): ResumenProgreso {
  let dominadas = 0, enRepaso = 0, nuevas = 0
  for (const t of mazo.tarjetas) {
    const a = p[mazo.id][t.id]
    if (!a || a.vistas === 0) nuevas++
    else if (a.racha >= RACHA_DOMINADA) dominadas++
    else enRepaso++
  }
  return { total: mazo.tarjetas.length, dominadas, enRepaso, nuevas }
}

/** Resultado de una serie: aciertos y las tarjetas que conviene repasar (sin repetir, en el orden en que salieron) */
export function resultadoSerie(respuestas: readonly { id: string; acierto: boolean }[]): { aciertos: number; total: number; repasar: string[] } {
  const repasar: string[] = []
  for (const r of respuestas) if (!r.acierto && !repasar.includes(r.id)) repasar.push(r.id)
  return { aciertos: respuestas.filter(r => r.acierto).length, total: respuestas.length, repasar }
}
