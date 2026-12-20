// src/pages/admin/nucleo.ts
// ============================================================
// Semitua — Panel de administración: núcleo compartido
//
// Aquí vive lo que usan todas las pestañas: cómo se cargan los datos sin esconder los fallos,
// cómo se explican a la persona y cómo se dan formato a cifras, fechas y CSV.
//
// PostgREST no lanza excepciones: devuelve { data: null, error }. Si no se mira `error`, una
// consulta fallida se ve como «0 usuarios». `comprobar` lo convierte en una excepción que la
// pantalla muestra con un botón de reintento.
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react'

export type PestanaId = 'resumen' | 'audiencia' | 'analiticas' | 'ia' | 'usuarios' | 'registro'

export class ErrorAdmin extends Error {
  codigo?: string
  constructor(mensaje: string, codigo?: string) {
    super(mensaje)
    this.name = 'ErrorAdmin'
    this.codigo = codigo
  }
}

interface ErrorSupabase { message: string; code?: string }

export function comprobar<T>(r: { data: T | null; error: ErrorSupabase | null }): T {
  if (r.error) throw new ErrorAdmin(r.error.message, r.error.code)
  return r.data as T
}

export function comprobarConteo(r: { count: number | null; error: ErrorSupabase | null }): number {
  if (r.error) throw new ErrorAdmin(r.error.message, r.error.code)
  return r.count ?? 0
}

export interface ErrorVisible {
  mensaje: string
  detalle?: string
  /** La tabla o función aún no existe en la base de datos (migración sin aplicar). */
  faltaObjeto: boolean
}

// Códigos de PostgREST/Postgres: 42P01 tabla inexistente, 42883 función inexistente,
// PGRST205/PGRST202 tabla o función fuera del caché de esquema, 42501 permiso denegado.
const CODIGOS_FALTA = new Set(['42P01', '42883', 'PGRST205', 'PGRST202', 'PGRST200'])
const CODIGOS_PERMISO = new Set(['42501', 'PGRST301', 'PGRST302'])

export function describirError(e: unknown): ErrorVisible {
  const codigo = e instanceof ErrorAdmin ? e.codigo : undefined
  const texto = e instanceof Error ? e.message : String(e)

  if (codigo && CODIGOS_FALTA.has(codigo)) {
    return { mensaje: 'Esta parte aún no está activada en la base de datos.', detalle: codigo, faltaObjeto: true }
  }
  if (codigo && CODIGOS_PERMISO.has(codigo)) {
    return { mensaje: 'La base de datos no te deja ver esto con esta cuenta.', detalle: codigo, faltaObjeto: false }
  }
  if (codigo === 'RLS') {
    // Una escritura que la base de datos bloqueó sin dar error (0 filas): casi siempre es un permiso.
    return { mensaje: 'La base de datos no permitió el cambio: revisa que esta cuenta sea administradora.', detalle: 'sin filas modificadas', faltaObjeto: false }
  }
  if (codigo === 'SIN_FILA') {
    return { mensaje: texto, faltaObjeto: false }
  }
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(texto)) {
    return { mensaje: 'No hay conexión con el servidor. Revisa tu internet y reintenta.', faltaObjeto: false }
  }
  // Mensaje válido tanto al cargar como al guardar: quien lo muestra añade el contexto.
  return { mensaje: 'Algo falló al hablar con la base de datos. Reintenta en un momento.', detalle: codigo ?? texto.slice(0, 120), faltaObjeto: false }
}

export interface Carga<T> {
  datos: T | null
  error: ErrorVisible | null
  cargando: boolean
  recargar: () => void
}

/**
 * Carga datos una vez al montar, y otra vez cuando cambia `refresco` o se pide `recargar`.
 * Si una recarga falla se conservan los datos anteriores y se muestra el error aparte.
 * Con `activo = false` no consulta nada.
 */
export function useCarga<T>(consulta: () => Promise<T>, refresco: number | string = 0, activo = true): Carga<T> {
  const [estado, setEstado] = useState<{ datos: T | null; error: ErrorVisible | null; cargando: boolean }>({
    datos: null, error: null, cargando: activo,
  })
  const [intento, setIntento] = useState(0)
  const consultaRef = useRef(consulta)
  consultaRef.current = consulta

  useEffect(() => {
    if (!activo) return
    let vigente = true
    setEstado(s => ({ ...s, cargando: true, error: null }))
    consultaRef.current()
      .then(datos => { if (vigente) setEstado({ datos, error: null, cargando: false }) })
      .catch(e => { if (vigente) setEstado(s => ({ datos: s.datos, error: describirError(e), cargando: false })) })
    return () => { vigente = false }
  }, [refresco, intento, activo])

  const recargar = useCallback(() => setIntento(n => n + 1), [])
  return { ...estado, recargar }
}

// ── Formatos ────────────────────────────────────────────────
// El panel está solo en español (ver CLAUDE.md, «Fuera de alcance»), por eso el idioma va fijo.

const fmtUsd = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 })
const fmtEntero = new Intl.NumberFormat('es-ES')

export const usd = (n: number | null | undefined) => fmtUsd.format(Number(n ?? 0))
export const entero = (n: number | null | undefined) => fmtEntero.format(Number(n ?? 0))
export const porcentaje = (parte: number, total: number) => (total > 0 ? Math.round((parte / total) * 100) : 0)

export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export const hoyUTC = () => new Date().toISOString().slice(0, 10)

export function haceDias(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString()
}

// ── CSV ─────────────────────────────────────────────────────

/**
 * Convierte filas en CSV que Excel abre bien: comillas escapadas, saltos de línea CRLF, BOM UTF-8,
 * y un apóstrofo delante de los textos que empiezan por = + - @ para que no se ejecuten como fórmula
 * (los campos de analítica los rellena el navegador de cada visitante).
 */
export function aCSV(filas: Record<string, unknown>[]): string {
  if (filas.length === 0) return ''
  const columnas = Object.keys(filas[0])
  const celda = (v: unknown): string => {
    if (v === null || v === undefined) return ''
    let s = typeof v === 'object' ? JSON.stringify(v) : String(v)
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lineas = [columnas.join(','), ...filas.map(f => columnas.map(c => celda(f[c])).join(','))]
  return '﻿' + lineas.join('\r\n')
}

export function descargarCSV(nombre: string, contenido: string) {
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `semitua_${nombre}_${hoyUTC()}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
