// src/lib/miDia.ts
// ============================================================
// Semitua — «Tu día» (la parte personal de /hoy)
// Reúne en una sola mirada lo que la persona ya tiene en otras herramientas: la pregunta del día, el reto de siete días que lleva en curso,
// los hábitos del ciclo lunar y si hoy anotó una emoción. No calcula nada nuevo ni escribe contenido nuevo: lee lo que cada herramienta guarda
// en este navegador y lo ofrece con un enlace. Módulo puro (sin React, sin red, sin IA).
// Es una ayuda para organizar el día, nunca una predicción ni una obligación: nada se reprocha por estar en blanco.
// ============================================================

import { leerEstado as leerHabitos } from './habitos'
import { leerRegistros } from './emociones'
import { preguntaDelDia } from './preguntaDelDia'
import { DIAS_RETO, RETOS, completo, diaActual, leerRetos, type DiaReto } from './retos'

export interface RetoEnCurso {
  id: string
  nombre: string
  icono: string
  /** Día del reto que toca hoy, de 1 a 7 */
  dia: number
  propuesta: DiaReto
  /** Si el día de hoy ya está marcado */
  hechoHoy: boolean
}

export interface TuDia {
  pregunta: string
  /** El reto empezado más recientemente que aún está en sus siete días y sin completar; null si no hay ninguno */
  reto: RetoEnCurso | null
  /** null si la persona aún no ha creado hábitos */
  habitos: { total: number; hechosHoy: number } | null
  /** Si ya hay una emoción anotada hoy */
  emocionHoy: boolean
}

/** Lo guardado por cada herramienta, tal cual está en el navegador (cualquiera puede ser null) */
export interface Guardado {
  retos: string | null
  habitos: string | null
  emociones: string | null
}

export function retoEnCurso(guardado: string | null, hoy: string): RetoEnCurso | null {
  const estado = leerRetos(guardado)
  const activos = RETOS.filter(r => {
    const p = estado[r.id]
    return !!p && !completo(p) && p.inicio <= hoy && diaActual(p, hoy) <= DIAS_RETO
  })
  if (activos.length === 0) return null
  // El que empezó más tarde; si empezaron el mismo día, el primero de la lista
  const reto = activos.reduce((a, b) => (estado[b.id].inicio > estado[a.id].inicio ? b : a))
  const p = estado[reto.id]
  const dia = diaActual(p, hoy)
  return { id: reto.id, nombre: reto.nombre, icono: reto.icono, dia, propuesta: reto.dias[dia - 1], hechoHoy: p.hechos.includes(dia) }
}

export function tuDia(hoy: string, guardado: Guardado): TuDia {
  const h = leerHabitos(guardado.habitos)
  return {
    pregunta: preguntaDelDia(hoy),
    reto: retoEnCurso(guardado.retos, hoy),
    habitos: h.habitos.length === 0 ? null : { total: h.habitos.length, hechosHoy: h.habitos.filter(x => (h.marcas[x.id] ?? []).includes(hoy)).length },
    emocionHoy: leerRegistros(guardado.emociones).some(r => r.fecha === hoy),
  }
}
