// src/pages/admin/TabIA.tsx
// Control de la IA: interruptor general, límites de gasto y a dónde se va el dinero.
//
// La Edge Function `gemini` es quien aplica estos valores (kill switch y presupuesto en cada
// llamada); aquí solo se editan. Cada cambio queda anotado en el registro de actividad por un
// trigger de la base de datos (migración 20261207000000_auditoria_admin).

import { useEffect, useState } from 'react'
import {
  cargarConfigIA, cargarCostes, guardarEstadoIA, guardarPresupuestos,
  type ConfigIA, type CostesIA,
} from './consultas'
import SaludIA from './SaludIA'
import { describirError, entero, usd, useCarga } from './nucleo'
import { Aviso, Barra, Boton, Cifra, Datos, GraficoBarras, Insignia, Tarjeta, useAviso, type PuntoBarra } from './ui'

const LIMITE_MAXIMO_USD = 10_000

function aNumero(texto: string): number {
  return Number(texto.trim().replace(',', '.'))
}

/** Devuelve el motivo por el que los límites no son válidos, o null si lo son. */
function validar(diario: string, mensual: string): string | null {
  const d = aNumero(diario)
  const m = aNumero(mensual)
  if (!diario.trim() || !mensual.trim() || !Number.isFinite(d) || !Number.isFinite(m) || d <= 0 || m <= 0) {
    return 'Escribe dos números mayores que 0.'
  }
  if (d > LIMITE_MAXIMO_USD || m > LIMITE_MAXIMO_USD) return `Ningún límite puede pasar de ${usd(LIMITE_MAXIMO_USD)}.`
  if (m < d) return 'El límite mensual no puede ser menor que el diario.'
  return null
}

function Interruptor({ config, alCambiar }: { config: ConfigIA; alCambiar: (activo: boolean) => void }) {
  const avisar = useAviso()
  const [confirmando, setConfirmando] = useState(false)
  const [guardando, setGuardando] = useState(false)

  async function aplicar(activo: boolean) {
    setGuardando(true)
    try {
      const guardado = await guardarEstadoIA(activo)
      alCambiar(guardado)
      avisar('ok', guardado ? 'IA reactivada.' : 'IA desactivada para todo el mundo.')
      setConfirmando(false)
    } catch (e) {
      avisar('error', `No se pudo cambiar el estado de la IA. ${describirError(e).mensaje}`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Tarjeta
      titulo="Interruptor de la IA"
      ayuda="Apaga o enciende todas las lecturas con IA a la vez."
      accion={config.activo ? <Insignia tono="verde">Activa</Insignia> : <Insignia tono="rojo">Desactivada</Insignia>}
    >
      {!config.activo ? (
        <div className="flex flex-col gap-4">
          <Aviso tipo="error">Ahora mismo todas las lecturas con IA fallan para todo el mundo.</Aviso>
          <Boton variante="primario" onClick={() => aplicar(true)} disabled={guardando}>
            {guardando ? 'Reactivando…' : 'Reactivar IA'}
          </Boton>
        </div>
      ) : confirmando ? (
        <div className="flex flex-col gap-4">
          <Aviso tipo="alerta" titulo="¿Desactivar la IA?">
            Las lecturas con IA dejarán de funcionar para todas las personas hasta que la reactives.
          </Aviso>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Boton variante="peligro" onClick={() => aplicar(false)} disabled={guardando} className="sm:flex-1">
              {guardando ? 'Desactivando…' : 'Sí, desactivar'}
            </Boton>
            <Boton onClick={() => setConfirmando(false)} disabled={guardando} className="sm:flex-1">Cancelar</Boton>
          </div>
        </div>
      ) : (
        <Boton variante="peligro" onClick={() => setConfirmando(true)} className="w-full sm:w-auto">Desactivar IA</Boton>
      )}
    </Tarjeta>
  )
}

function Presupuestos({ config, alGuardar }: { config: ConfigIA; alGuardar: (diario: number, mensual: number) => void }) {
  const avisar = useAviso()
  const [diario, setDiario] = useState(String(config.presupuesto_diario_usd))
  const [mensual, setMensual] = useState(String(config.presupuesto_mensual_usd))
  const [guardando, setGuardando] = useState(false)

  // Si el valor guardado cambia desde fuera (recarga), el formulario lo refleja.
  useEffect(() => {
    setDiario(String(config.presupuesto_diario_usd))
    setMensual(String(config.presupuesto_mensual_usd))
  }, [config.presupuesto_diario_usd, config.presupuesto_mensual_usd])

  const problema = validar(diario, mensual)
  const cambiado = aNumero(diario) !== config.presupuesto_diario_usd || aNumero(mensual) !== config.presupuesto_mensual_usd

  async function guardar() {
    if (problema) return
    setGuardando(true)
    try {
      const g = await guardarPresupuestos(aNumero(diario), aNumero(mensual))
      alGuardar(g.diario, g.mensual)
      avisar('ok', 'Límites guardados.')
    } catch (e) {
      avisar('error', `No se pudieron guardar los límites. ${describirError(e).mensaje}`)
    } finally {
      setGuardando(false)
    }
  }

  const campo = 'min-h-11 w-full rounded-2xl border border-white/15 bg-[#0d0015] px-4 text-base text-white outline-none focus:border-purple-500/50 focus-visible:outline-2 focus-visible:outline-[#C8980A]'

  return (
    <Tarjeta titulo="Límites de gasto" ayuda="Al llegar a cualquiera de los dos, el servidor deja de llamar a Gemini hasta que acabe el día o el mes (UTC).">
      <form
        className="flex flex-col gap-4"
        onSubmit={e => { e.preventDefault(); void guardar() }}
        noValidate
      >
        <label className="block">
          <span className="mb-1.5 block text-xs text-white/50">Límite diario (US$)</span>
          <input inputMode="decimal" autoComplete="off" value={diario} onChange={e => setDiario(e.target.value)} className={campo} aria-invalid={!!problema} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-white/50">Límite mensual (US$)</span>
          <input inputMode="decimal" autoComplete="off" value={mensual} onChange={e => setMensual(e.target.value)} className={campo} aria-invalid={!!problema} />
        </label>
        {problema && cambiado && <p role="alert" className="text-sm text-red-400">{problema}</p>}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Boton type="submit" variante="primario" disabled={guardando || !!problema || !cambiado} className="sm:flex-1">
            {guardando ? 'Guardando…' : 'Guardar límites'}
          </Boton>
          {cambiado && (
            <Boton
              onClick={() => { setDiario(String(config.presupuesto_diario_usd)); setMensual(String(config.presupuesto_mensual_usd)) }}
              disabled={guardando}
              className="sm:flex-1"
            >
              Descartar cambios
            </Boton>
          )}
        </div>
      </form>
    </Tarjeta>
  )
}

function Costes({ costes }: { costes: CostesIA }) {
  const dias = costes.dias
  const porFecha = new Map(costes.porDia.map(d => [d.fecha, d]))
  const hoy = Date.now()
  const puntos: PuntoBarra[] = Array.from({ length: dias }, (_, i) => {
    const iso = new Date(hoy - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    const [, mes, dia] = iso.split('-')
    const d = porFecha.get(iso)
    return {
      clave: iso,
      valor: d?.coste ?? 0,
      titulo: `${dia}/${mes}: ${usd(d?.coste ?? 0)} · ${d?.llamadas ?? 0} llamadas`,
      marca: i % 5 === 0 ? `${dia}/${mes}` : undefined,
    }
  })
  const totalCoste = costes.porDia.reduce((s, d) => s + d.coste, 0)
  const totalLlamadas = costes.porDia.reduce((s, d) => s + d.llamadas, 0)
  const maxHerramienta = Math.max(...costes.porHerramienta.map(h => h.coste), 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4">
        <Cifra valor={usd(totalCoste)} etiqueta={`Gastado en ${dias} días`} tono="morado" />
        <Cifra valor={entero(totalLlamadas)} etiqueta="Llamadas a Gemini" />
      </div>
      <GraficoBarras puntos={puntos} resumen={`Gasto diario de los últimos ${dias} días. Total ${usd(totalCoste)}.`} />
      <div>
        <h3 className="mb-3 text-xs text-white/50">Dónde se va el gasto</h3>
        <ul className="flex flex-col gap-4">
          {costes.porHerramienta.map(h => (
            <li key={h.herramienta}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-sm text-white" title={h.herramienta}>{h.herramienta}</span>
                <span className="shrink-0 text-sm tabular-nums text-white">
                  {usd(h.coste)}<span className="ml-2 text-xs text-white/50">{entero(h.llamadas)} llamadas</span>
                </span>
              </div>
              <Barra valor={h.coste} max={maxHerramienta} etiqueta={`${h.herramienta}: ${usd(h.coste)}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function LimitesPorPlan({ config }: { config: ConfigIA }) {
  const dato = (v: number | null, unidad: string) => (v === null ? `${unidad}: valor por defecto` : `${entero(v)} ${unidad}`)
  const filas = [
    { plan: 'Free', hora: config.limite_calls_hora_free, dia: config.limite_calls_dia_free },
    { plan: 'Premium', hora: config.limite_calls_hora_premium, dia: config.limite_calls_dia_premium },
  ]
  return (
    <Tarjeta titulo="Límites de uso por plan" ayuda="Solo lectura. Los aplica la función de IA; para cambiarlos hay que editar la base de datos.">
      <dl className="divide-y divide-white/15">
        {filas.map(f => (
          <div key={f.plan} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-sm text-white">{f.plan}</dt>
            <dd className="text-right text-sm tabular-nums text-white">
              {dato(f.hora, 'por hora')}
              <span className="text-white/50"> · </span>
              {dato(f.dia, 'por día')}
            </dd>
          </div>
        ))}
      </dl>
    </Tarjeta>
  )
}

export default function TabIA({ refresco, alCambiar }: { refresco: number; alCambiar: () => void }) {
  const carga = useCarga(cargarConfigIA, refresco)
  const costes = useCarga(cargarCostes, refresco)
  // Copia local: tras guardar se enseña lo que devolvió la base de datos sin esperar a otra carga.
  const [local, setLocal] = useState<ConfigIA | null>(null)
  useEffect(() => { if (carga.datos) setLocal(carga.datos) }, [carga.datos])
  const config = local ?? carga.datos

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {config === null ? (
        <div className="md:col-span-2">
          <Tarjeta titulo="Configuración de la IA">
            <Datos carga={carga}>{() => null}</Datos>
          </Tarjeta>
        </div>
      ) : (
        <>
          <Interruptor config={config} alCambiar={activo => { setLocal({ ...config, activo }); alCambiar() }} />
          <Presupuestos
            config={config}
            alGuardar={(d, m) => { setLocal({ ...config, presupuesto_diario_usd: d, presupuesto_mensual_usd: m }); alCambiar() }}
          />
        </>
      )}

      <Tarjeta titulo="Gasto de los últimos 14 días" className="md:col-span-2">
        <Datos carga={costes} esVacio={c => c.porDia.length === 0} vacio="Sin gasto registrado en este periodo.">
          {c => <Costes costes={c} />}
        </Datos>
      </Tarjeta>

      <SaludIA refresco={refresco} />

      {config && (
        <div className="md:col-span-2">
          <LimitesPorPlan config={config} />
        </div>
      )}
    </div>
  )
}
