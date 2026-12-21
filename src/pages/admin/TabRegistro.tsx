// src/pages/admin/TabRegistro.tsx
// Quién cambió qué (plan de una persona, interruptor y límites de la IA, exportaciones) y la
// descarga de datos en CSV. Los cambios los anotan triggers de la base de datos; las
// exportaciones, el propio panel mediante admin_registrar(). Todo viene de la migración
// 20261207000000_auditoria_admin: mientras no esté aplicada, la tabla no existe y esta pestaña
// lo dice en vez de enseñar una lista vacía que parecería «no ha pasado nada».

import { useState } from 'react'
import {
  cargarAuditoria, cargarOpiniones, exportar, MAX_FILAS_EXPORTACION, PERIODOS, registrarExportacion,
  type FilaAuditoria, type FilaOpinion, type Periodo, type TipoExportacion,
} from './consultas'
import { aCSV, descargarCSV, describirError, entero, fechaCorta, fechaHora, useCarga, usd } from './nucleo'
import { Aviso, Boton, Datos, Insignia, Tarjeta, useAviso } from './ui'

type Filtro = 'todo' | 'plan' | 'ia' | 'exportacion'

const FILTROS: { id: Filtro; etiqueta: string }[] = [
  { id: 'todo', etiqueta: 'Todo' },
  { id: 'plan', etiqueta: 'Planes' },
  { id: 'ia', etiqueta: 'IA' },
  { id: 'exportacion', etiqueta: 'Exportaciones' },
]

const coincide = (f: FilaAuditoria, filtro: Filtro) =>
  filtro === 'todo' || (filtro === 'ia' ? f.accion === 'ia_estado' || f.accion === 'ia_presupuesto' : f.accion === filtro)

function describir(f: FilaAuditoria): string {
  const antes = f.antes ?? {}
  const despues = f.despues ?? {}
  switch (f.accion) {
    case 'plan': {
      const hasta = despues.plan_fin ? ` hasta el ${fechaCorta(String(despues.plan_fin))}` : ''
      return `Plan de ${f.objetivo_email ?? 'una persona'}: ${String(antes.plan ?? '—')} → ${String(despues.plan ?? '—')}${hasta}`
    }
    case 'ia_estado':
      return despues.activo === false ? 'IA desactivada para todo el mundo' : 'IA reactivada'
    case 'ia_presupuesto':
      return `Límites de gasto: diario ${usd(Number(antes.diario_usd))} → ${usd(Number(despues.diario_usd))} · mensual ${usd(Number(antes.mensual_usd))} → ${usd(Number(despues.mensual_usd))}`
    case 'exportacion':
      return `Exportación de ${String(despues.tipo ?? 'datos')}${despues.filas != null ? ` (${entero(Number(despues.filas))} filas)` : ''}`
    default:
      return String(f.accion)
  }
}

const TIPO_OPINION: Record<FilaOpinion['tipo'], { etiqueta: string; tono: 'rojo' | 'morado' | 'neutro' }> = {
  fallo: { etiqueta: 'Algo no funciona', tono: 'rojo' },
  idea: { etiqueta: 'Idea', tono: 'morado' },
  otro: { etiqueta: 'Otra cosa', tono: 'neutro' },
}

const ORIGEN = {
  admin: { etiqueta: 'Admin', tono: 'morado' },
  usuario: { etiqueta: 'La propia persona', tono: 'neutro' },
  sistema: { etiqueta: 'Sistema', tono: 'neutro' },
} as const

const EXPORTACIONES: { tipo: TipoExportacion; etiqueta: string; archivo: string; periodo: boolean }[] = [
  { tipo: 'usuarios', etiqueta: 'Personas', archivo: 'personas', periodo: false },
  { tipo: 'eventos', etiqueta: 'Eventos de analítica', archivo: 'eventos', periodo: true },
  { tipo: 'ia', etiqueta: 'Costes de IA (para la asesoría)', archivo: 'costes_ia', periodo: true },
]

export default function TabRegistro({ refresco }: { refresco: number }) {
  const avisar = useAviso()
  const registro = useCarga(() => cargarAuditoria(100), refresco)
  const opiniones = useCarga(() => cargarOpiniones(50), refresco)
  const [filtro, setFiltro] = useState<Filtro>('todo')
  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const [exportando, setExportando] = useState<TipoExportacion | null>(null)

  async function descargar(e: (typeof EXPORTACIONES)[number]) {
    setExportando(e.tipo)
    try {
      const r = await exportar(e.tipo, periodo)
      if (r.filas.length === 0) {
        avisar('info', 'No hay datos en ese periodo.')
        return
      }
      descargarCSV(e.periodo ? `${e.archivo}_${periodo}` : e.archivo, aCSV(r.filas))
      const anotado = await registrarExportacion({ tipo: e.tipo, periodo: r.periodo, filas: r.filas.length, truncado: r.truncado })
      avisar('ok', `CSV descargado: ${entero(r.filas.length)} filas${r.truncado ? `. Es el máximo (${entero(MAX_FILAS_EXPORTACION)}): hay más datos sin incluir` : ''}.`)
      if (anotado) registro.recargar()
    } catch (err) {
      avisar('error', `No se pudo exportar. ${describirError(err).mensaje}`)
    } finally {
      setExportando(null)
    }
  }

  const sinActivar = registro.datos === null && registro.error?.faltaObjeto

  const opinionesSinActivar = opiniones.datos === null && opiniones.error?.faltaObjeto

  return (
    <div className="flex flex-col gap-4">
      <Tarjeta titulo="Opiniones de la beta" ayuda="Lo que la gente escribe desde el botón «Semitua está en pruebas». Las últimas 50, la más reciente primero.">
        {opinionesSinActivar ? (
          <Aviso tipo="alerta" titulo="Las opiniones aún no están activadas">
            Hasta que se aplique la migración <span className="break-all">20261222000000_beta_opiniones</span>, el formulario no puede guardar nada.
          </Aviso>
        ) : (
          <Datos carga={opiniones} esVacio={filas => filas.length === 0} vacio="Aún no ha llegado ninguna opinión.">
            {filas => (
              <ul className="divide-y divide-white/15">
                {filas.map(o => {
                  const tipo = TIPO_OPINION[o.tipo] ?? TIPO_OPINION.otro
                  return (
                    <li key={o.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="whitespace-pre-wrap break-words text-sm text-white">{o.mensaje}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/50">
                        <span>{fechaHora(o.created_at)}</span>
                        <Insignia tono={tipo.tono}>{tipo.etiqueta}</Insignia>
                        {o.ruta && <span className="break-all">{o.ruta}</span>}
                        {o.idioma && <span>{o.idioma}</span>}
                        <span>{o.user_id ? 'Con sesión' : 'Anónima'}</span>
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </Datos>
        )}
      </Tarjeta>

      <Tarjeta titulo="Registro de actividad" ayuda="Últimos 100 cambios. Nadie puede editarlo ni borrarlo desde la aplicación.">
        {sinActivar ? (
          <Aviso tipo="alerta" titulo="El registro aún no está activado">
            Hasta que se aplique la migración <span className="break-all">20261207000000_auditoria_admin</span>, los cambios de plan, de la IA y las exportaciones no dejan rastro.
          </Aviso>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
              {FILTROS.map(f => (
                <Boton
                  key={f.id}
                  variante={filtro === f.id ? 'primario' : 'secundario'}
                  aria-pressed={filtro === f.id}
                  onClick={() => setFiltro(f.id)}
                  className="px-4"
                >
                  {f.etiqueta}
                </Boton>
              ))}
            </div>
            <Datos carga={registro} esVacio={filas => filas.filter(f => coincide(f, filtro)).length === 0} vacio="Aún no hay actividad registrada.">
              {filas => (
                <ul className="divide-y divide-white/15">
                  {filas.filter(f => coincide(f, filtro)).map(f => {
                    const origen = ORIGEN[f.origen] ?? ORIGEN.sistema
                    return (
                      <li key={f.id} className="py-3 first:pt-0 last:pb-0">
                        <p className="break-words text-sm text-white">{describir(f)}</p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/50">
                          <span>{fechaHora(f.created_at)}</span>
                          <Insignia tono={origen.tono}>{origen.etiqueta}</Insignia>
                          {f.actor_email && <span className="break-all">{f.actor_email}</span>}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Datos>
          </>
        )}
      </Tarjeta>

      <Tarjeta
        titulo="Exportar datos"
        ayuda="Descarga en CSV. El archivo de personas contiene emails: trátalo como dato personal."
      >
        <label className="mb-4 block">
          <span className="mb-1.5 block text-xs text-white/50">Periodo (eventos y costes)</span>
          <select
            value={periodo}
            onChange={e => setPeriodo(e.target.value as Periodo)}
            className="min-h-11 w-full rounded-2xl border border-white/15 bg-[#0d0015] px-3 text-base text-white outline-none focus:border-purple-500/50 focus-visible:outline-2 focus-visible:outline-[#C8980A] sm:w-auto"
          >
            {PERIODOS.map(p => <option key={p.id} value={p.id}>{p.etiqueta}</option>)}
          </select>
        </label>
        <div className="flex flex-col gap-2">
          {EXPORTACIONES.map(e => (
            <Boton key={e.tipo} onClick={() => descargar(e)} disabled={exportando !== null} className="w-full justify-between">
              <span>{e.etiqueta}</span>
              <span className="text-purple-300">{exportando === e.tipo ? 'Preparando…' : 'Descargar'}</span>
            </Boton>
          ))}
        </div>
      </Tarjeta>
    </div>
  )
}
