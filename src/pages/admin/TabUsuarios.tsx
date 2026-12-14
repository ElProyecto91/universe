// src/pages/admin/TabUsuarios.tsx
// Buscar personas y cambiar su plan. Cada cambio pide confirmación y se muestra tal como quedó
// guardado en la base de datos (no tal como se esperaba). Queda anotado en el registro de
// actividad por un trigger (migración 20261207000000_auditoria_admin).

import { useEffect, useState } from 'react'
import {
  buscarPersonas, cambiarPlan, DURACIONES_PREMIUM, finPremium, TAM_PAGINA_PERSONAS, type Persona,
} from './consultas'
import { describirError, entero, fechaCorta, useCarga } from './nucleo'
import { Boton, Datos, FalloCarga, Insignia, useAviso } from './ui'

type Edicion = Pick<Persona, 'plan' | 'plan_inicio' | 'plan_fin'>

function FilaPersona({ persona, esYo, alCambiar }: { persona: Persona; esYo: boolean; alCambiar: (id: string, e: Edicion) => void }) {
  const avisar = useAviso()
  const [modo, setModo] = useState<'premium' | 'free' | null>(null)
  const [dias, setDias] = useState<number>(30)
  const [guardando, setGuardando] = useState(false)

  const esPremium = persona.plan === 'premium'
  const caducado = esPremium && !!persona.plan_fin && new Date(persona.plan_fin).getTime() < Date.now()
  const nombre = persona.email || 'Sin email'

  async function confirmar(plan: 'free' | 'premium') {
    setGuardando(true)
    try {
      const fila = await cambiarPlan(persona.id, plan, dias)
      alCambiar(persona.id, { plan: fila.plan, plan_inicio: fila.plan_inicio, plan_fin: fila.plan_fin })
      avisar('ok', plan === 'premium' ? `${nombre} es Premium hasta el ${fechaCorta(fila.plan_fin)}.` : `${nombre} pasó a Free.`)
      setModo(null)
    } catch (e) {
      avisar('error', `No se pudo cambiar el plan. ${describirError(e).mensaje}`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <li className="rounded-2xl border border-white/15 bg-[#0d0015] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-all text-sm font-medium text-white">
            {nombre}
            {esYo && <span className="ml-2 align-middle"><Insignia tono="morado">Tú</Insignia></span>}
          </p>
          <p className="mt-1 text-xs text-white/50">
            Alta el {fechaCorta(persona.created_at)} · {entero(persona.consultas_hoy)} consultas hoy
          </p>
          {esPremium && persona.plan_fin && (
            <p className={`mt-1 text-xs ${caducado ? 'text-red-400' : 'text-white/50'}`}>
              {caducado ? 'Caducó el' : 'Premium hasta el'} {fechaCorta(persona.plan_fin)}
            </p>
          )}
        </div>
        {esPremium ? <Insignia tono="dorado">Premium</Insignia> : <Insignia>Free</Insignia>}
      </div>

      {modo === null && (
        <div className="mt-3">
          {esPremium
            ? <Boton onClick={() => setModo('free')} className="w-full">Bajar a Free</Boton>
            : <Boton onClick={() => setModo('premium')} className="w-full">Dar Premium</Boton>}
        </div>
      )}

      {modo === 'premium' && (
        <div className="mt-3 flex flex-col gap-3 border-t border-white/15 pt-3">
          <p className="text-sm text-white">¿Por cuánto tiempo?</p>
          <div className="grid grid-cols-3 gap-2">
            {DURACIONES_PREMIUM.map(d => (
              <Boton
                key={d.dias}
                variante={dias === d.dias ? 'primario' : 'secundario'}
                aria-pressed={dias === d.dias}
                onClick={() => setDias(d.dias)}
                className="px-2"
              >
                {d.etiqueta}
              </Boton>
            ))}
          </div>
          <p className="text-xs text-white/50">Premium hasta el {fechaCorta(finPremium(dias))}.</p>
          <div className="flex gap-2">
            <Boton variante="primario" onClick={() => confirmar('premium')} disabled={guardando} className="flex-1">
              {guardando ? 'Guardando…' : 'Confirmar'}
            </Boton>
            <Boton onClick={() => setModo(null)} disabled={guardando} className="flex-1">Cancelar</Boton>
          </div>
        </div>
      )}

      {modo === 'free' && (
        <div className="mt-3 flex flex-col gap-3 border-t border-white/15 pt-3">
          <p className="text-sm text-white">Esta persona perderá el acceso Premium ahora mismo.</p>
          <div className="flex gap-2">
            <Boton variante="peligro" onClick={() => confirmar('free')} disabled={guardando} className="flex-1">
              {guardando ? 'Guardando…' : 'Bajar a Free'}
            </Boton>
            <Boton onClick={() => setModo(null)} disabled={guardando} className="flex-1">Cancelar</Boton>
          </div>
        </div>
      )}
    </li>
  )
}

export default function TabUsuarios({ refresco, yo, alCambiar }: { refresco: number; yo: string | null; alCambiar: () => void }) {
  const avisar = useAviso()
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [mas, setMas] = useState<Persona[]>([])
  const [cargandoMas, setCargandoMas] = useState(false)
  const [editadas, setEditadas] = useState<Record<string, Edicion>>({})

  // Se busca 350 ms después de la última tecla para no lanzar una consulta por letra.
  useEffect(() => {
    const t = window.setTimeout(() => setBusqueda(texto), 350)
    return () => window.clearTimeout(t)
  }, [texto])

  const primera = useCarga(() => buscarPersonas(busqueda, 0), `${refresco}|${busqueda}`)

  // Una carga nueva (otra búsqueda o «Actualizar») sustituye la lista: se descartan páginas y cambios locales.
  useEffect(() => { setMas([]); setEditadas({}) }, [primera.datos])

  const lista = primera.datos ? [...primera.datos.filas, ...mas] : []
  const total = primera.datos?.total ?? 0

  async function cargarMas() {
    setCargandoMas(true)
    try {
      const r = await buscarPersonas(busqueda, lista.length)
      setMas(prev => [...prev, ...r.filas])
    } catch (e) {
      avisar('error', `No se pudieron cargar más personas. ${describirError(e).mensaje}`)
    } finally {
      setCargandoMas(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={texto}
        onChange={e => setTexto(e.target.value)}
        placeholder="Buscar por email"
        aria-label="Buscar personas por email"
        autoComplete="off"
        className="min-h-11 w-full rounded-2xl border border-white/15 bg-[#0d0015] px-4 text-base text-white outline-none placeholder:text-white/50 focus:border-purple-500/50 focus-visible:outline-2 focus-visible:outline-[#C8980A]"
      />

      {primera.datos === null ? (
        <Datos carga={primera}>{() => null}</Datos>
      ) : (
        <>
          {primera.error && <FalloCarga error={primera.error} alReintentar={primera.recargar} />}
          <p className="text-xs text-white/50" aria-live="polite">
            {busqueda.trim()
              ? `${entero(total)} ${total === 1 ? 'coincidencia' : 'coincidencias'}`
              : `${entero(total)} ${total === 1 ? 'persona' : 'personas'}`}
          </p>

          {lista.length === 0 ? (
            <p className="py-8 text-center text-sm text-white/50">
              {busqueda.trim() ? 'Nadie coincide con esa búsqueda.' : 'Todavía no hay personas registradas.'}
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {lista.map(p => (
                <FilaPersona
                  key={p.id}
                  persona={{ ...p, ...editadas[p.id] }}
                  esYo={p.id === yo}
                  alCambiar={(id, e) => { setEditadas(prev => ({ ...prev, [id]: e })); alCambiar() }}
                />
              ))}
            </ul>
          )}

          {lista.length < total && (
            <Boton onClick={cargarMas} disabled={cargandoMas} className="w-full md:w-auto md:self-center">
              {cargandoMas ? 'Cargando…' : `Cargar ${Math.min(TAM_PAGINA_PERSONAS, total - lista.length)} más`}
            </Boton>
          )}
        </>
      )}
    </div>
  )
}
