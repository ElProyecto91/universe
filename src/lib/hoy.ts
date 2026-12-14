// src/lib/hoy.ts
// ============================================================
// Semitua — «Tu cielo de hoy» (/hoy)
//
// Todo lo que enseña la página sale de módulos propios y se calcula en el navegador: sin IA, sin red, sin
// Edge Function y sin guardar nada en el servidor. Por eso abrirla un millón de veces cuesta lo mismo que una.
// Módulo puro (sin React) para poder probarlo desde Node.
//
// · La luna, Mercurio y la próxima fase salen de calendarioAstral.ts (astronomy-engine).
// · La carta y la afirmación dependen del día y del signo: la misma persona ve lo mismo todo el día y, al día
//   siguiente, otra cosa. La carta recorre las 22 cartas sin repetir una hasta haberlas visto todas.
// · El número del día es la raíz digital de la fecha (numerología universal del día).
// · La racha de días solo vive en el dispositivo (localStorage): no se envía a ningún sitio.
// Reutiliza los textos que ya están traducidos (cartas, afirmaciones, dígitos) en vez de escribir otros.
// Todo es reflexión, nunca predicción.
// ============================================================

import { cieloDeHoy, estadoRetrogrado, proximaLuna, type Signo } from './calendarioAstral'
import { SIGNOS } from './efemerides'
import { AFIRMACIONES } from './motores/afirmaciones'
import { ARCANOS_MAYORES } from './motores/tarotDiario'
import { DIGITOS } from './numerosAngelicales'
import { mazoSiNo } from './siONo'

export const RUTA_HOY = '/hoy'
export const CLAVE_RACHA = 'semitua_hoy'
export const GLIFOS_SIGNO: Record<Signo, string> = {
  Aries: '♈', Tauro: '♉', Géminis: '♊', Cáncer: '♋', Leo: '♌', Virgo: '♍',
  Libra: '♎', Escorpio: '♏', Sagitario: '♐', Capricornio: '♑', Acuario: '♒', Piscis: '♓',
}

const DIA_MS = 86_400_000
const dos = (n: number) => String(n).padStart(2, '0')

// ── Fechas civiles (las del reloj de quien mira, no las de UTC) ──

/** «2026-12-14» con el día, mes y año locales. */
export const fechaLocal = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

/** Número de día desde 1970 de una fecha civil «AAAA-MM-DD». */
export function diaCivil(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(a, m - 1, d) / DIA_MS)
}

/** Días de calendario (no horas) de aquí a otra fecha, en hora local. 0 = hoy, 1 = mañana. */
export const diasHasta = (desde: Date, hasta: Date) => diaCivil(fechaLocal(hasta)) - diaCivil(fechaLocal(desde))

// ── Número del día ───────────────────────────────────────────

/** Raíz digital de la fecha: 14/12/2026 → 1+4+1+2+2+0+2+6 = 18 → 9. Siempre entre 1 y 9. */
export function numeroDelDia(fecha: Date): number {
  const suma = fechaLocal(fecha).replace(/\D/g, '').split('').reduce((s, c) => s + Number(c), 0)
  return ((suma - 1) % 9) + 1
}

// ── Carta del día ────────────────────────────────────────────

export interface CartaHoy {
  nombre: string
  numero: string
  keywords: string
  mensaje: string
  imagen: string
}

const NUM_CARTAS = ARCANOS_MAYORES.length // 22

function fnv(texto: string): number {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

function mulberry32(semilla: number): () => number {
  let a = semilla
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** El orden de las 22 cartas en un ciclo de 22 días: una baraja barajada con semilla (Fisher–Yates). */
function barajaDelCiclo(ciclo: number, clave: string): number[] {
  const azar = mulberry32(fnv(`${clave}|${ciclo}`))
  const orden = Array.from({ length: NUM_CARTAS }, (_, i) => i)
  for (let i = NUM_CARTAS - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    ;[orden[i], orden[j]] = [orden[j], orden[i]]
  }
  return orden
}

/** Índice de la carta de un día. En cada ciclo de 22 días salen las 22 cartas, y nunca la misma dos días seguidos. */
export function indiceCarta(dia: number, clave: string): number {
  const ciclo = Math.floor(dia / NUM_CARTAS)
  const orden = barajaDelCiclo(ciclo, clave)
  // La última del ciclo anterior no puede abrir este (solo cambian las posiciones 0 y 1: la última nunca se mueve)
  if (orden[0] === barajaDelCiclo(ciclo - 1, clave)[NUM_CARTAS - 1]) [orden[0], orden[1]] = [orden[1], orden[0]]
  return orden[dia - ciclo * NUM_CARTAS]
}

const esSigno = (s: string | null | undefined): s is Signo => !!s && (SIGNOS as readonly string[]).includes(s)
const claveDe = (signo: string | null | undefined) => (esSigno(signo) ? signo : 'universal')

let laminas: string[] | null = null
const lamina = (i: number) => (laminas ??= mazoSiNo().slice(0, NUM_CARTAS).map(c => c.imagen))[i]

export function cartaDelDia(fecha: Date, signo: string | null): CartaHoy {
  const i = indiceCarta(diaCivil(fechaLocal(fecha)), claveDe(signo))
  const c = ARCANOS_MAYORES[i]
  return { nombre: c.nombre, numero: c.numero, keywords: c.keywords, mensaje: c.mensaje, imagen: lamina(i) }
}

// ── Afirmación del día ───────────────────────────────────────

export function afirmacionDelDia(fecha: Date, signo: string | null): string {
  const lista = AFIRMACIONES[esSigno(signo) ? signo : 'Universal']
  return lista[diaCivil(fechaLocal(fecha)) % lista.length]
}

// ── Racha de días (solo en el dispositivo) ───────────────────

export interface EstadoRacha {
  /** Último día en que se abrió «Hoy» («AAAA-MM-DD») */
  ultimo: string
  racha: number
  mejor: number
}

const ES_FECHA = /^\d{4}-\d{2}-\d{2}$/

/** Lee lo guardado sin fiarse de él: si no es un estado válido, devuelve null. */
export function leerEstadoRacha(texto: string | null): EstadoRacha | null {
  if (!texto) return null
  try {
    const e = JSON.parse(texto) as Partial<EstadoRacha>
    if (typeof e.ultimo !== 'string' || !ES_FECHA.test(e.ultimo)) return null
    if (!Number.isInteger(e.racha) || !Number.isInteger(e.mejor)) return null
    if ((e.racha as number) < 1 || (e.mejor as number) < (e.racha as number)) return null
    return { ultimo: e.ultimo, racha: e.racha as number, mejor: e.mejor as number }
  } catch {
    return null
  }
}

/** Suma el día de hoy a la racha: seguido, igual o roto. Con el reloj atrasado no se rompe nada. */
export function registrarVisita(previo: EstadoRacha | null, hoy: string): EstadoRacha {
  if (!previo) return { ultimo: hoy, racha: 1, mejor: 1 }
  const salto = diaCivil(hoy) - diaCivil(previo.ultimo)
  if (salto <= 0) return previo
  const racha = salto === 1 ? previo.racha + 1 : 1
  return { ultimo: hoy, racha, mejor: Math.max(previo.mejor, racha) }
}

// ── Todo junto ───────────────────────────────────────────────

export interface Hoy {
  fechaIso: string
  signo: Signo | null
  luna: { icono: string; nombre: string; signo: Signo; iluminacion: number }
  mercurio: { retrogrado: boolean; hasta: Date | null; proximoInicio: Date | null }
  proximaLuna: { icono: string; titulo: string; signo: Signo | null; fecha: Date; dias: number }
  numero: { valor: number; texto: string }
  carta: CartaHoy
  afirmacion: string
}

export function hoy(ahora: Date, signo: string | null): Hoy {
  const cielo = cieloDeHoy(ahora)
  const merc = estadoRetrogrado('Mercurio', ahora)
  const luna = proximaLuna(ahora)
  const valor = numeroDelDia(ahora)
  return {
    fechaIso: fechaLocal(ahora),
    signo: esSigno(signo) ? signo : null,
    luna: cielo.luna,
    mercurio: { retrogrado: merc.retrogrado, hasta: merc.actual?.hasta ?? null, proximoInicio: merc.siguiente?.desde ?? null },
    proximaLuna: { icono: luna.icono, titulo: luna.titulo, signo: luna.signo ?? null, fecha: luna.fecha, dias: diasHasta(ahora, luna.fecha) },
    numero: { valor, texto: DIGITOS[String(valor)] },
    carta: cartaDelDia(ahora, signo),
    afirmacion: afirmacionDelDia(ahora, signo),
  }
}
