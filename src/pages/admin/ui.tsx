// src/pages/admin/ui.tsx
// ============================================================
// Semitua — Panel de administración: piezas de interfaz
//
// Estilo de la marca (CLAUDE.md): fondo #0d0015, tarjetas sólidas con borde white/15, texto
// white (secundario mínimo white/50, apoyo purple-300), dorado #C8980A, botón principal en
// degradado morado→rosa, radios rounded-2xl. Sin emojis: el panel es una herramienta de trabajo.
// ============================================================

import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode,
} from 'react'
import type { Carga, ErrorVisible } from './nucleo'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8980A]'

// ── Tarjeta y cifras ────────────────────────────────────────

export function Tarjeta({ titulo, ayuda, accion, children, className = '' }: {
  titulo: string
  ayuda?: string
  accion?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-2xl border border-white/15 bg-[#0d0015] p-4 sm:p-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-purple-300">{titulo}</h2>
          {ayuda && <p className="mt-1 text-xs leading-snug text-white/50">{ayuda}</p>}
        </div>
        {accion}
      </header>
      {children}
    </section>
  )
}

const TONOS_TEXTO = {
  blanco: 'text-white',
  dorado: 'text-[#C8980A]',
  morado: 'text-purple-300',
  verde: 'text-green-400',
  rojo: 'text-red-400',
} as const
export type Tono = keyof typeof TONOS_TEXTO

export function Cifra({ valor, etiqueta, tono = 'blanco' }: { valor: ReactNode; etiqueta: string; tono?: Tono }) {
  return (
    <div className="min-w-0">
      <p className={`font-display text-4xl font-medium leading-none ${TONOS_TEXTO[tono]}`}>{valor}</p>
      <p className="mt-2 text-xs leading-snug text-white/50">{etiqueta}</p>
    </div>
  )
}

const COLORES_BARRA: Record<'morado' | 'dorado' | 'verde' | 'rojo', string> = {
  morado: '#a855f7',
  dorado: '#C8980A',
  verde: '#4ade80',
  rojo: '#f87171',
}

export function Barra({ valor, max, tono = 'morado', etiqueta }: {
  valor: number
  max: number
  tono?: keyof typeof COLORES_BARRA
  etiqueta: string
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(valor, max)}
      className="h-1.5 overflow-hidden rounded-full bg-white/10"
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: COLORES_BARRA[tono] }} />
    </div>
  )
}

/** Fila «nombre — cifra» con una barra proporcional debajo. */
export function FilaBarra({ etiqueta, valor, max, unidad = '', detalle, nota, tono }: {
  etiqueta: string
  valor: number
  max: number
  unidad?: string
  detalle?: string
  /** Texto largo bajo la barra (el detalle de la derecha no se parte y en el móvil desbordaría). */
  nota?: string
  tono?: keyof typeof COLORES_BARRA
}) {
  return (
    <li>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm text-white" title={etiqueta}>{etiqueta}</span>
        <span className="shrink-0 text-sm tabular-nums text-white">
          {valor.toLocaleString('es-ES')}{unidad}
          {detalle && <span className="ml-2 text-xs text-white/50">{detalle}</span>}
        </span>
      </div>
      <Barra valor={valor} max={max} tono={tono} etiqueta={etiqueta} />
      {nota && <p className="mt-1.5 text-xs leading-snug text-white/50">{nota}</p>}
    </li>
  )
}

export interface PuntoBarra { clave: string; valor: number; titulo: string; marca?: string }

/** Barras verticales. `marca` es el rótulo bajo la barra (solo en algunas, para no saturar). */
export function GraficoBarras({ puntos, resumen, alto = 96 }: { puntos: PuntoBarra[]; resumen: string; alto?: number }) {
  const max = Math.max(...puntos.map(p => p.valor), 1)
  return (
    <div role="img" aria-label={resumen}>
      <div className="flex items-end gap-[3px]" style={{ height: alto }}>
        {puntos.map(p => (
          <div
            key={p.clave}
            title={p.titulo}
            className="flex-1 rounded-t-sm"
            style={{
              height: `${p.valor > 0 ? Math.max(4, (p.valor / max) * 100) : 2}%`,
              backgroundColor: p.valor > 0 ? '#a855f7' : 'rgba(255,255,255,0.15)',
            }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px]" aria-hidden="true">
        {puntos.map(p => (
          <span key={p.clave} className="flex-1 overflow-visible whitespace-nowrap text-[10px] text-white/50">{p.marca ?? ''}</span>
        ))}
      </div>
    </div>
  )
}

/** Últimos `dias` días terminando hoy (UTC): rellena con ceros los días sin actividad, que las vistas no devuelven. */
export function serieDiaria(
  filas: { fecha: string; valor: number }[],
  rotulo: (valor: number) => string,
  dias = 30,
): PuntoBarra[] {
  const porFecha = new Map(filas.map(f => [f.fecha, f.valor]))
  const hoy = Date.now()
  return Array.from({ length: dias }, (_, i) => {
    const iso = new Date(hoy - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    const [, mes, dia] = iso.split('-')
    const valor = porFecha.get(iso) ?? 0
    return { clave: iso, valor, titulo: `${dia}/${mes}: ${rotulo(valor)}`, marca: i % 7 === 0 ? `${dia}/${mes}` : undefined }
  })
}

// ── Botones e insignias ─────────────────────────────────────

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:brightness-110',
  secundario: 'border border-white/15 text-white hover:bg-white/10',
  peligro: 'border border-red-400/50 text-red-300 hover:bg-red-500/10',
  fantasma: 'text-purple-300 hover:text-white',
}

export function Boton({ variante = 'secundario', className = '', type = 'button', ...resto }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTES[variante]} ${FOCO} ${className}`}
      {...resto}
    />
  )
}

const TONOS_INSIGNIA = {
  neutro: 'border-white/15 text-white/50',
  dorado: 'border-[#C8980A]/60 text-[#C8980A]',
  morado: 'border-purple-500/50 text-purple-300',
  verde: 'border-green-400/50 text-green-400',
  rojo: 'border-red-400/50 text-red-400',
} as const

export function Insignia({ tono = 'neutro', children }: { tono?: keyof typeof TONOS_INSIGNIA; children: ReactNode }) {
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ${TONOS_INSIGNIA[tono]}`}>
      {children}
    </span>
  )
}

// ── Avisos ──────────────────────────────────────────────────

const ESTILOS_AVISO = {
  info: 'border-purple-500/50',
  alerta: 'border-[#C8980A]/60',
  error: 'border-red-400/50',
  ok: 'border-green-400/50',
} as const

export function Aviso({ tipo = 'info', titulo, children }: {
  tipo?: keyof typeof ESTILOS_AVISO
  titulo?: string
  children: ReactNode
}) {
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-2xl border bg-[#0d0015] p-4 text-sm leading-relaxed ${ESTILOS_AVISO[tipo]}`}>
      {titulo && <p className="mb-1 font-medium text-white">{titulo}</p>}
      <div className="text-white/80">{children}</div>
    </div>
  )
}

interface AvisoFlotante { tipo: 'ok' | 'error' | 'info'; texto: string }
type Avisar = (tipo: AvisoFlotante['tipo'], texto: string) => void

const ContextoAvisos = createContext<Avisar>(() => {})
export const useAviso = () => useContext(ContextoAvisos)

/** Mensaje breve en la parte baja de la pantalla; los errores se quedan más tiempo. */
export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<AvisoFlotante | null>(null)
  const temporizador = useRef<number | undefined>(undefined)

  const avisar = useCallback<Avisar>((tipo, texto) => {
    setAviso({ tipo, texto })
    window.clearTimeout(temporizador.current)
    temporizador.current = window.setTimeout(() => setAviso(null), tipo === 'error' ? 9000 : 4500)
  }, [])
  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  return (
    <ContextoAvisos.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {aviso && (
          <div
            role={aviso.tipo === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border bg-[#0d0015] px-4 py-3 text-sm text-white ${ESTILOS_AVISO[aviso.tipo]}`}
          >
            <span>{aviso.texto}</span>
            <button
              type="button"
              onClick={() => setAviso(null)}
              aria-label="Cerrar aviso"
              className={`-mr-1 shrink-0 rounded-lg px-1.5 text-white/50 hover:text-white ${FOCO}`}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </ContextoAvisos.Provider>
  )
}

// ── Carga de datos ──────────────────────────────────────────

export function Esqueleto({ filas = 3 }: { filas?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-white/10 motion-reduce:animate-none" style={{ width: `${88 - i * 16}%` }} />
      ))}
    </div>
  )
}

export function FalloCarga({ error, alReintentar }: { error: ErrorVisible; alReintentar: () => void }) {
  if (error.faltaObjeto) {
    return (
      <Aviso tipo="info" titulo="Aún no activado">
        {error.mensaje}
      </Aviso>
    )
  }
  return (
    <div role="alert" className="rounded-2xl border border-red-400/50 p-4">
      <p className="text-sm text-white">{error.mensaje}</p>
      {error.detalle && <p className="mt-1 break-words text-xs text-white/50">Detalle: {error.detalle}</p>}
      <Boton variante="secundario" onClick={alReintentar} className="mt-3">Reintentar</Boton>
    </div>
  )
}

/**
 * Pinta el estado de una carga: esqueleto la primera vez, fallo con reintento si no hay datos
 * que enseñar, y los datos (atenuados mientras se refrescan) cuando los hay.
 */
export function Datos<T>({ carga, esVacio, vacio = 'Sin datos todavía.', children }: {
  carga: Carga<T>
  esVacio?: (datos: T) => boolean
  vacio?: string
  children: (datos: T) => ReactNode
}) {
  if (carga.datos === null) {
    if (carga.error) return <FalloCarga error={carga.error} alReintentar={carga.recargar} />
    return <Esqueleto />
  }
  return (
    <div className={carga.cargando ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={carga.cargando}>
      {carga.error && (
        <div className="mb-3"><FalloCarga error={carga.error} alReintentar={carga.recargar} /></div>
      )}
      {esVacio?.(carga.datos)
        ? <p className="py-6 text-center text-sm text-white/50">{vacio}</p>
        : children(carga.datos)}
    </div>
  )
}
