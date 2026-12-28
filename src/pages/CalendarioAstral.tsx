// src/pages/CalendarioAstral.tsx
// ============================================================
// Semitua — Calendario astral
// Fases lunares, retrogradaciones, eclipses e ingresos del Sol de cada año, calculados en el
// navegador (src/lib/calendarioAstral.ts). No usa IA: no gasta cupo ni dinero.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual } from '../i18n/motor'
import { cieloDeHoy, eventosDelAnio, type Evento, type TipoEvento } from '../lib/calendarioAstral'
import { eventosLilith } from '../lib/lilithCalendario'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'calendario-astral'

type Filtro = 'todo' | TipoEvento
const FILTROS: ReadonlyArray<{ id: Filtro; etiqueta: string }> = [
  { id: 'todo', etiqueta: 'Todo' },
  { id: 'luna', etiqueta: 'Lunas' },
  { id: 'retrogrado', etiqueta: 'Retrógrados' },
  { id: 'eclipse', etiqueta: 'Eclipses' },
  { id: 'ingreso', etiqueta: 'Ingresos del Sol' },
  { id: 'lilith', etiqueta: 'Lilith' },
]

export default function CalendarioAstral() {
  const navigate = useNavigate()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const ahora = useMemo(() => new Date(), [])
  const anioActual = ahora.getFullYear()
  const [anio, setAnio] = useState(anioActual)
  const [filtro, setFiltro] = useState<Filtro>('todo')
  const [eventos, setEventos] = useState<Evento[] | null>(null)
  const memoria = useRef(new Map<number, Evento[]>())
  // Los eventos de Lilith (unos 50 al año) solo se calculan y se enseñan al elegir su filtro: no llenan «Todo»
  const memoriaLilith = useRef(new Map<number, Evento[]>())
  const [eventosLilithAnio, setEventosLilithAnio] = useState<Evento[] | null>(null)
  const proximoRef = useRef<HTMLLIElement | null>(null)

  const cielo = useMemo(() => cieloDeHoy(ahora), [ahora])
  const locale = localeActual()

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // El cálculo de un año tarda unas décimas: se hace tras pintar la pantalla y se recuerda
  useEffect(() => {
    const guardado = memoria.current.get(anio)
    if (guardado) { setEventos(guardado); return }
    setEventos(null)
    const id = window.setTimeout(() => {
      const calculado = eventosDelAnio(anio)
      memoria.current.set(anio, calculado)
      setEventos(calculado)
    }, 30)
    return () => window.clearTimeout(id)
  }, [anio])

  useEffect(() => {
    if (filtro !== 'lilith') return
    const guardado = memoriaLilith.current.get(anio)
    if (guardado) { setEventosLilithAnio(guardado); return }
    setEventosLilithAnio(null)
    const id = window.setTimeout(() => {
      const calculado = eventosLilith(anio)
      memoriaLilith.current.set(anio, calculado)
      setEventosLilithAnio(calculado)
    }, 30)
    return () => window.clearTimeout(id)
  }, [anio, filtro])

  const calculando = eventos === null || (filtro === 'lilith' && eventosLilithAnio === null)
  const visibles = useMemo(
    () => (filtro === 'lilith' ? (eventosLilithAnio ?? []) : (eventos ?? []).filter(e => filtro === 'todo' || e.tipo === filtro)),
    [eventos, eventosLilithAnio, filtro],
  )

  // El primer evento que aún no ha pasado se destaca y se enseña al abrir el año actual
  const proximo = useMemo(() => (anio === anioActual ? visibles.find(e => +e.fecha >= +ahora) : undefined), [visibles, anio, anioActual, ahora])
  useEffect(() => {
    if (proximo && proximoRef.current) proximoRef.current.scrollIntoView({ block: 'center', behavior: 'auto' })
  }, [proximo, filtro])

  const porMes = useMemo(() => {
    const grupos: { clave: string; titulo: string; eventos: Evento[] }[] = []
    for (const e of visibles) {
      const clave = `${e.fecha.getFullYear()}-${e.fecha.getMonth()}`
      let g = grupos[grupos.length - 1]
      if (!g || g.clave !== clave) {
        g = { clave, titulo: e.fecha.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), eventos: [] }
        grupos.push(g)
      }
      g.eventos.push(e)
    }
    return grupos
  }, [visibles, locale])

  const hora = (f: Date) => f.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">

        <div className="flex items-center">
          <button onClick={() => navigate('/tradiciones')} className="text-purple-300 text-sm py-2 pr-3">← Volver</button>
          <div className="flex-1 text-center pr-10">
            <p className="text-white font-semibold text-sm">Calendario astral</p>
            <p className="text-purple-300 text-xs">{anio}</p>
          </div>
        </div>

        <FotoTradicion foto="/fotos/calendario-astral.webp" />

        {/* El cielo de hoy */}
        <div className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5">
          <p className="text-purple-300 text-xs tracking-widest uppercase mb-3">El cielo de hoy</p>
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden="true">{cielo.luna.icono}</span>
            <div className="flex-1">
              <p className="text-white font-bold">{cielo.luna.nombre}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-purple-300 text-sm">{cielo.luna.signo}</span>
                <span className="text-white/50 text-xs">{cielo.luna.iluminacion}%</span>
              </div>
            </div>
          </div>
          <div className="border-t border-white/15 mt-4 pt-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-white/50 text-sm">Sol en</span>
              <span className="text-white text-sm"><span>{cielo.sol.signo}</span> <span className="text-white/50">{cielo.sol.grados}°</span></span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-white/50 text-sm shrink-0">Retrógrados ahora</span>
              {cielo.retrogrados.length === 0
                ? <span className="text-white text-sm">Ninguno</span>
                : <span className="text-white text-sm text-right flex flex-wrap justify-end gap-x-2">
                    {cielo.retrogrados.map(p => <span key={p}>{p}</span>)}
                  </span>}
            </div>
          </div>
          <button
            onClick={() => navigate('/mercurio-retrogrado')}
            className="w-full mt-4 border border-white/15 text-white text-sm font-semibold py-3 rounded-full hover:border-purple-500/50 transition"
          >
            ¿Está Mercurio retrógrado hoy?
          </button>
        </div>

        {/* Año */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setAnio(a => a - 1)}
            disabled={anio <= anioActual - 1}
            aria-label="Año anterior"
            className="w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white disabled:opacity-30"
          >‹</button>
          <p className="text-white font-bold text-lg">{anio}</p>
          <button
            onClick={() => setAnio(a => a + 1)}
            disabled={anio >= anioActual + 5}
            aria-label="Año siguiente"
            className="w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white disabled:opacity-30"
          >›</button>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2">
          {FILTROS.map(f => (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              aria-pressed={filtro === f.id}
              className={`px-4 py-2.5 rounded-full text-sm font-medium transition ${
                filtro === f.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                  : 'bg-[#0d0015] border border-white/15 text-white/50'
              }`}
            >{f.etiqueta}</button>
          ))}
        </div>

        {filtro === 'lilith' && (
          <p className="text-white/50 text-xs leading-relaxed">
            Lilith es un punto: la dirección del apogeo de la Luna. La media avanza casi a ritmo constante; la verdadera oscila, cambia de signo muchas veces al año y a veces retrocede. Aquí salen los cambios de signo de las dos y los momentos en que la verdadera cambia de dirección.
          </p>
        )}

        {/* Eventos por mes */}
        {calculando ? (
          <p className="text-white/50 text-sm text-center py-10">Calculando el cielo…</p>
        ) : porMes.length === 0 ? (
          <p className="text-white/50 text-sm text-center py-10">No hay eventos de este tipo este año.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {porMes.map(g => (
              <section key={g.clave}>
                <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3 first-letter:uppercase">{g.titulo}</h2>
                <ul className="flex flex-col gap-2">
                  {g.eventos.map(e => {
                    const esProximo = e === proximo
                    return (
                      <li
                        key={`${e.tipo}-${e.titulo}-${e.subtitulo ?? ''}-${+e.fecha}`}
                        ref={esProximo ? proximoRef : undefined}
                        className={`bg-[#0d0015] border rounded-2xl p-4 flex items-center gap-4 ${esProximo ? 'border-purple-500/50' : 'border-white/15'}`}
                      >
                        <div className="w-12 text-center shrink-0">
                          <p className="text-white font-bold text-lg leading-none">{e.fecha.toLocaleDateString(locale, { day: 'numeric' })}</p>
                          <p className="text-white/50 text-xs uppercase mt-1">{e.fecha.toLocaleDateString(locale, { month: 'short' })}</p>
                        </div>
                        <span className="text-2xl shrink-0" aria-hidden="true">{e.icono}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm font-semibold">{e.titulo}</p>
                          {e.subtitulo && <p className="text-white/50 text-xs mt-0.5">{e.subtitulo}</p>}
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {e.signo && <span className="text-purple-300 text-xs">{e.signo}</span>}
                            {e.grados !== undefined && <span className="text-white/50 text-xs">{e.grados}°</span>}
                            {e.conHora && <span className="text-white/50 text-xs">{hora(e.fecha)}</span>}
                          </div>
                        </div>
                        {esProximo && <span className="text-xs text-purple-300 shrink-0">Próximo</span>}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Las horas son las de tu dispositivo. Los cálculos son astronómicos y se hacen en tu navegador, sin enviar nada a ningún servicio. La astrología es una tradición simbólica para reflexionar, no una predicción.
        </p>

      </div>
    </PageLayout>
  )
}
