// src/lib/evolucion.ts
// ============================================================
// Semitua — Mi evolución (/mi-evolucion)
// Una mirada de conjunto a lo que la persona ha hecho en Semitua: la racha de «Hoy», los retos de siete días, las academias, los hábitos de
// los dos últimos ciclos lunares y las emociones anotadas, más una línea temporal con fechas. Todo sale de lo que las demás herramientas ya
// guardan en este navegador: no se sube nada, no hay IA y no hay red. Módulo puro (sin React).
// No es una medida de progreso personal ni de eficacia: cuenta lo hecho, sin comparar con nadie ni dar notas. Un día en blanco no resta.
// ============================================================

import { MAZOS, leerProgreso, resumenProgreso, type MazoId } from './academia'
import { FAMILIAS, leerRegistros, matizPorSlug, familiaPorSlug } from './emociones'
import { cicloAnterior, cicloLunar, leerEstado as leerHabitos } from './habitos'
import { leerEstadoRacha, type EstadoRacha } from './hoy'
import { RETOS, completo, diaActual, DIAS_RETO, fechaDelDia, leerRetos } from './retos'

export const RUTA_EVOLUCION = '/mi-evolucion'
export const MAX_LINEA = 20
export const DIAS_EMOCIONES = 30

/** Lo guardado por cada herramienta, tal cual está en el navegador (cualquiera puede ser null) */
export interface Guardado {
  racha: string | null
  retos: string | null
  academia: string | null
  habitos: string | null
  emociones: string | null
}

const NOMBRES_ACADEMIA: Record<MazoId, string> = { tarot: 'Academia de tarot', runas: 'Academia de runas' }

export type EstadoReto = 'completo' | 'encurso' | 'incompleto' | 'nuevo'

export interface ResumenReto { id: string; nombre: string; icono: string; estado: EstadoReto; hechos: number }
export interface ResumenAcademia { id: MazoId; nombre: string; ruta: string; dominadas: number; total: number; vistas: number }
export interface ResumenHabitos { total: number; cicloActual: number; cicloAnterior: number }
export interface ResumenEmociones { total: number; familiaMayor: string | null }

export type EventoLinea =
  | { fecha: string; tipo: 'reto-empezado'; nombre: string; icono: string }
  | { fecha: string; tipo: 'reto-terminado'; nombre: string; icono: string }
  | { fecha: string; tipo: 'emocion'; familia: string; icono: string; matiz: string }

export interface Evolucion {
  racha: EstadoRacha | null
  retos: ResumenReto[]
  academia: ResumenAcademia[]
  habitos: ResumenHabitos | null
  emociones: ResumenEmociones
  linea: EventoLinea[]
  /** true si no hay nada guardado en ninguna herramienta */
  vacia: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')
const fechaLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function sumarDias(iso: string, n: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const x = new Date(Date.UTC(a, m - 1, d + n))
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`
}

export function evolucion(ahora: Date, g: Guardado): Evolucion {
  const hoy = fechaLocal(ahora)

  const racha = leerEstadoRacha(g.racha)

  const estadoRetos = leerRetos(g.retos)
  const retos: ResumenReto[] = RETOS.map(r => {
    const p = estadoRetos[r.id]
    if (!p) return { id: r.id, nombre: r.nombre, icono: r.icono, estado: 'nuevo', hechos: 0 }
    const estado: EstadoReto = completo(p) ? 'completo' : diaActual(p, hoy) <= DIAS_RETO ? 'encurso' : 'incompleto'
    return { id: r.id, nombre: r.nombre, icono: r.icono, estado, hechos: p.hechos.length }
  })

  const progreso = leerProgreso(g.academia)
  const academia: ResumenAcademia[] = (['tarot', 'runas'] as const).map(id => {
    const mazo = MAZOS[id]
    const r = resumenProgreso(mazo, progreso)
    return { id, nombre: NOMBRES_ACADEMIA[id], ruta: mazo.ruta, dominadas: r.dominadas, total: r.total, vistas: r.total - r.nuevas }
  })

  const estadoHabitos = leerHabitos(g.habitos)
  const marcasEn = (ini: string, fin: string) =>
    estadoHabitos.habitos.reduce((n, h) => n + (estadoHabitos.marcas[h.id] ?? []).filter(d => d >= ini && d <= fin).length, 0)
  const actual = cicloLunar(ahora)
  const previo = cicloAnterior(ahora)
  const habitos: ResumenHabitos | null = estadoHabitos.habitos.length === 0
    ? null
    : { total: estadoHabitos.habitos.length, cicloActual: marcasEn(actual.inicio, actual.fin), cicloAnterior: marcasEn(previo.inicio, previo.fin) }

  const registros = leerRegistros(g.emociones)
  const desde = sumarDias(hoy, -(DIAS_EMOCIONES - 1))
  const recientes = registros.filter(r => r.fecha >= desde && r.fecha <= hoy)
  const cuenta = FAMILIAS.map(f => ({ slug: f.slug, veces: recientes.filter(r => r.familia === f.slug).length }))
  const tope = Math.max(0, ...cuenta.map(c => c.veces))
  const arriba = cuenta.filter(c => c.veces === tope && tope > 0)
  const emociones: ResumenEmociones = { total: recientes.length, familiaMayor: arriba.length === 1 ? arriba[0].slug : null }

  const linea: EventoLinea[] = []
  for (const r of RETOS) {
    const p = estadoRetos[r.id]
    if (!p) continue
    linea.push({ fecha: p.inicio, tipo: 'reto-empezado', nombre: r.nombre, icono: r.icono })
    if (completo(p)) linea.push({ fecha: fechaDelDia(p, Math.max(...p.hechos)), tipo: 'reto-terminado', nombre: r.nombre, icono: r.icono })
  }
  for (const r of registros) {
    const f = familiaPorSlug(r.familia)
    const m = matizPorSlug(r.familia, r.matiz)
    if (f && m) linea.push({ fecha: r.fecha, tipo: 'emocion', familia: f.nombre, icono: f.icono, matiz: m.nombre })
  }
  // Lo más reciente primero; a igual fecha, terminar va antes que empezar
  const peso = (e: EventoLinea) => (e.tipo === 'reto-terminado' ? 2 : e.tipo === 'reto-empezado' ? 0 : 1)
  linea.sort((a, b) => (a.fecha === b.fecha ? peso(b) - peso(a) : a.fecha < b.fecha ? 1 : -1))

  const vacia = !racha && retos.every(r => r.estado === 'nuevo') && academia.every(a => a.vistas === 0) && !habitos && registros.length === 0
  return { racha, retos, academia, habitos, emociones, linea: linea.slice(0, MAX_LINEA), vacia }
}
