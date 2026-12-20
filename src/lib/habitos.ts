// src/lib/habitos.ts
// ============================================================
// Semitua — Hábitos por ciclos lunares
// La persona elige hasta cinco hábitos y los marca cada día dentro del ciclo lunar actual (de una luna nueva a la siguiente, unos 29 o 30
// días). Se ve cuántos días ha cumplido cada hábito en este ciclo y en el anterior. Es una forma de medir el tiempo con un ritmo natural,
// no un método de eficacia comprobada: no promete resultados. Todo se guarda solo en este dispositivo, sin IA ni red.
// Módulo puro (sin React ni red): las fases salen de calendarioLunar.ts (astronomy-engine). Lo prueba Node.
// ============================================================

import { FASES, fasesEntre, claveLocal, type IdFase } from './calendarioLunar'

export const RUTA_HABITOS = '/habitos'
export const CLAVE_HABITOS = 'semitua_habitos'
export const MAX_HABITOS = 5
export const MAX_NOMBRE = 40
/** Cuántos días hacia atrás se conservan las marcas */
export const DIAS_CONSERVADOS = 400

const DIA_MS = 86_400_000

export interface Habito { id: string; nombre: string }
export interface Estado {
  habitos: Habito[]
  /** Por id de hábito: los días (AAAA-MM-DD, orden ascendente) en que se marcó como hecho */
  marcas: Record<string, string[]>
}

export const estadoVacio = (): Estado => ({ habitos: [], marcas: {} })

// ── Fechas ───────────────────────────────────────────────────

const dos = (n: number) => String(n).padStart(2, '0')

export function fechaValida(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [a, m, d] = iso.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1, d))
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d
}

const numeroDeDia = (iso: string): number => {
  const [a, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(a, m - 1, d) / DIA_MS)
}

/** Suma días a una fecha AAAA-MM-DD (calendario civil, sin husos horarios) */
export function sumarDias(iso: string, n: number): string {
  const f = new Date((numeroDeDia(iso) + n) * DIA_MS)
  return `${f.getUTCFullYear()}-${dos(f.getUTCMonth() + 1)}-${dos(f.getUTCDate())}`
}

// ── Ciclo lunar ──────────────────────────────────────────────

export interface FaseDelCiclo { iso: string; id: IdFase; fecha: Date }

export interface Ciclo {
  /** Día local de la luna nueva que abre el ciclo */
  inicio: string
  /** Último día del ciclo (el día anterior a la luna nueva siguiente) */
  fin: string
  /** Todos los días del ciclo, de inicio a fin */
  dias: string[]
  /** Las fases principales que caen dentro del ciclo (la nueva de apertura incluida) */
  fases: FaseDelCiclo[]
}

/** Los días civiles locales entre dos fechas AAAA-MM-DD, ambas incluidas */
function diasEntre(desde: string, hasta: string): string[] {
  const salida: string[] = []
  for (let i = numeroDeDia(desde); i <= numeroDeDia(hasta); i++) salida.push(sumarDias('1970-01-01', i))
  return salida
}

/**
 * El ciclo lunar que contiene un instante: desde el día de la luna nueva anterior (o la de ese mismo día) hasta el día antes de la
 * siguiente. Los días son los del reloj del dispositivo.
 */
export function cicloLunar(ahora: Date): Ciclo {
  const hoy = claveLocal(ahora)
  const fases = fasesEntre(new Date(+ahora - 40 * DIA_MS), new Date(+ahora + 40 * DIA_MS))
    .map(f => ({ iso: claveLocal(f.fecha), id: f.id, fecha: f.fecha }))
  const nuevas = fases.filter(f => f.id === 'nueva')
  // La luna nueva de apertura: la última cuyo día local es hoy o anterior
  const apertura = [...nuevas].reverse().find(n => n.iso <= hoy)
  const cierre = nuevas.find(n => n.iso > hoy)
  if (!apertura || !cierre) throw new Error('No se encontró el ciclo lunar')
  const fin = sumarDias(cierre.iso, -1)
  return {
    inicio: apertura.iso,
    fin,
    dias: diasEntre(apertura.iso, fin),
    fases: fases.filter(f => f.iso >= apertura.iso && f.iso <= fin),
  }
}

/** El ciclo anterior al de un instante */
export function cicloAnterior(ahora: Date): Ciclo {
  const c = cicloLunar(ahora)
  const [a, m, d] = sumarDias(c.inicio, -1).split('-').map(Number)
  return cicloLunar(new Date(a, m - 1, d, 12))
}

/** La fase de un día dentro de su ciclo: la principal si cae ese día; si no, la intermedia que sigue a la última principal */
export function faseDeDia(ciclo: Ciclo, iso: string): IdFase {
  const principal = ciclo.fases.find(f => f.iso === iso)
  if (principal) return principal.id
  const previa = [...ciclo.fases].reverse().find(f => f.iso < iso)
  switch (previa?.id) {
    case 'cuarto-creciente': return 'gibosa-creciente'
    case 'llena': return 'gibosa-menguante'
    case 'cuarto-menguante': return 'menguante'
    default: return 'creciente'
  }
}

export const infoFase = (id: IdFase) => FASES[id]

// ── Hábitos ──────────────────────────────────────────────────

const limpiarNombre = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE)

/** Lee lo que había en el almacenamiento: solo hábitos y días válidos */
export function leerEstado(crudo: string | null): Estado {
  if (!crudo) return estadoVacio()
  let x: unknown
  try { x = JSON.parse(crudo) } catch { return estadoVacio() }
  if (!x || typeof x !== 'object') return estadoVacio()
  const { habitos, marcas } = x as { habitos?: unknown; marcas?: unknown }
  const salida = estadoVacio()
  if (!Array.isArray(habitos)) return salida
  for (const h of habitos) {
    if (salida.habitos.length >= MAX_HABITOS) break
    if (!h || typeof h !== 'object') continue
    const { id, nombre } = h as Record<string, unknown>
    if (typeof id !== 'string' || !/^h\d{1,3}$/.test(id) || typeof nombre !== 'string') continue
    const n = limpiarNombre(nombre)
    if (!n || salida.habitos.some(o => o.id === id)) continue
    salida.habitos.push({ id, nombre: n })
    const dias = marcas && typeof marcas === 'object' ? (marcas as Record<string, unknown>)[id] : null
    salida.marcas[id] = Array.isArray(dias) ? [...new Set(dias.filter(fechaValida))].sort() : []
  }
  return salida
}

export const serializarEstado = (e: Estado): string => JSON.stringify(e)

/** Añade un hábito. Devuelve el mismo estado si el nombre está vacío, repetido o ya hay cinco. */
export function agregarHabito(e: Estado, nombre: string): Estado {
  const n = limpiarNombre(nombre)
  if (!n || e.habitos.length >= MAX_HABITOS) return e
  if (e.habitos.some(h => h.nombre.toLowerCase() === n.toLowerCase())) return e
  let k = 1
  while (e.habitos.some(h => h.id === `h${k}`)) k++
  const id = `h${k}`
  return { habitos: [...e.habitos, { id, nombre: n }], marcas: { ...e.marcas, [id]: [] } }
}

export function quitarHabito(e: Estado, id: string): Estado {
  const marcas = { ...e.marcas }
  delete marcas[id]
  return { habitos: e.habitos.filter(h => h.id !== id), marcas }
}

/** Marca o desmarca un día. No deja marcar días futuros ni fechas que no existen. */
export function alternarDia(e: Estado, id: string, iso: string, hoy: string): Estado {
  if (!e.habitos.some(h => h.id === id) || !fechaValida(iso) || iso > hoy) return e
  const actuales = e.marcas[id] ?? []
  const siguientes = actuales.includes(iso) ? actuales.filter(d => d !== iso) : [...actuales, iso].sort()
  const corte = sumarDias(hoy, -DIAS_CONSERVADOS)
  return { ...e, marcas: { ...e.marcas, [id]: siguientes.filter(d => d >= corte) } }
}

export interface ResumenHabito {
  habito: Habito
  /** Días marcados dentro del ciclo */
  hechos: number
  /** Días del ciclo que ya han llegado (hasta hoy), sin contar los futuros */
  transcurridos: number
  /** Días totales del ciclo */
  total: number
}

export function resumenCiclo(e: Estado, ciclo: Ciclo, hoy: string): ResumenHabito[] {
  const transcurridos = ciclo.dias.filter(d => d <= hoy).length
  return e.habitos.map(h => ({
    habito: h,
    hechos: (e.marcas[h.id] ?? []).filter(d => d >= ciclo.inicio && d <= ciclo.fin).length,
    transcurridos,
    total: ciclo.dias.length,
  }))
}

export const TEXTO_NOTA = 'Medir el tiempo en ciclos lunares es una forma tradicional de darle ritmo a los días, no un método de eficacia comprobada. No se trata de hacerlo perfecto: cada día marcado cuenta y uno en blanco no te resta nada. Tus hábitos se guardan solo en este dispositivo.'
