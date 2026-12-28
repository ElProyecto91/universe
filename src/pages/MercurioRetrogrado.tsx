// src/pages/MercurioRetrogrado.tsx
// ============================================================
// Semitua — ¿Está Mercurio retrógrado hoy?
// Responde sí o no con las fechas reales (calculadas en el navegador, sin IA ni coste) y explica
// qué es, separando el hecho astronómico de la tradición astrológica.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t } from '../i18n/motor'
import { diasEntre, estadoRetrogrado, retrogradaciones, type EstadoRetrogrado, type PeriodoRetrogrado } from '../lib/calendarioAstral'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'mercurio-retrogrado'

interface Datos { estado: EstadoRetrogrado; proximos: PeriodoRetrogrado[] }

export default function MercurioRetrogrado() {
  const navigate = useNavigate()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const ahora = useMemo(() => new Date(), [])
  const locale = localeActual()
  const [datos, setDatos] = useState<Datos | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    const id = window.setTimeout(() => {
      const estado = estadoRetrogrado('Mercurio', ahora)
      const anio = ahora.getFullYear()
      const proximos = [...retrogradaciones('Mercurio', anio), ...retrogradaciones('Mercurio', anio + 1)]
        .filter((p, i, todos) => todos.findIndex(q => +q.desde === +p.desde) === i)
        .filter(p => +p.hasta >= +ahora)
        .sort((a, b) => +a.desde - +b.desde)
        .slice(0, 4)
      setDatos({ estado, proximos })
    }, 30)
    return () => window.clearTimeout(id)
  }, [ahora])

  const dia = (f: Date) => f.toLocaleDateString(locale, { day: 'numeric', month: 'long' })
  const diaAnio = (f: Date) => f.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  const { estado } = datos ?? {}
  const actual = estado?.actual
  const siguiente = estado?.siguiente
  const anterior = estado?.anterior

  const textoCompartir = !estado ? '' : actual
    ? t('Sí. Mercurio está retrógrado hasta el {0}.', [diaAnio(actual.hasta)])
    : siguiente
      ? t('No. El próximo periodo de Mercurio retrógrado empieza el {0}.', [diaAnio(siguiente.desde)])
      : t('No. Mercurio avanza en movimiento directo.')

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">

        <div className="flex items-center">
          <button onClick={() => navigate('/tradiciones')} className="text-purple-300 text-sm py-2 pr-3">← Volver</button>
          <div className="flex-1 text-center pr-10">
            <p className="text-white font-semibold text-sm">Mercurio retrógrado</p>
            <p className="text-purple-300 text-xs first-letter:uppercase">{ahora.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
        </div>

        <FotoTradicion foto="/fotos/mercurio-retrogrado.webp" />
        <h1 className="text-white font-bold text-2xl text-center leading-snug">¿Está Mercurio retrógrado hoy?</h1>

        {/* Respuesta */}
        {!datos ? (
          <p className="text-white/50 text-sm text-center py-10">Calculando el cielo…</p>
        ) : (
          <div className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 text-center">
            <p className="text-6xl font-bold text-white mb-2">{actual ? 'Sí' : 'No'}</p>
            {actual ? (
              <>
                <p className="text-white/80 text-sm leading-relaxed">{`Mercurio está retrógrado desde el ${dia(actual.desde)} hasta el ${dia(actual.hasta)}.`}</p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="border border-white/15 rounded-2xl py-3">
                    <p className="text-white text-xl font-bold">{Math.max(diasEntre(ahora, actual.hasta), 0)}</p>
                    <p className="text-white/50 text-xs mt-1">Días restantes</p>
                  </div>
                  <div className="border border-white/15 rounded-2xl py-3">
                    <p className="text-purple-300 text-base font-bold">{actual.signoDesde}</p>
                    <p className="text-white/50 text-xs mt-1">Signo al empezar</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="text-white/80 text-sm leading-relaxed">Mercurio avanza en movimiento directo.</p>
                {siguiente && (
                  <>
                    <p className="text-white/80 text-sm leading-relaxed mt-2">{`El próximo periodo empieza el ${diaAnio(siguiente.desde)} y termina el ${diaAnio(siguiente.hasta)}.`}</p>
                    <div className="grid grid-cols-2 gap-3 mt-5">
                      <div className="border border-white/15 rounded-2xl py-3">
                        <p className="text-white text-xl font-bold">{Math.max(diasEntre(ahora, siguiente.desde), 0)}</p>
                        <p className="text-white/50 text-xs mt-1">Días para que empiece</p>
                      </div>
                      <div className="border border-white/15 rounded-2xl py-3">
                        <p className="text-purple-300 text-base font-bold">{siguiente.signoDesde}</p>
                        <p className="text-white/50 text-xs mt-1">Signo al empezar</p>
                      </div>
                    </div>
                  </>
                )}
                {anterior && (
                  <p className="text-white/50 text-xs mt-4">{`El último periodo terminó el ${diaAnio(anterior.hasta)}.`}</p>
                )}
              </>
            )}
          </div>
        )}

        {/* Próximos periodos */}
        {datos && datos.proximos.length > 0 && (
          <section>
            <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Próximos periodos</h2>
            <ul className="flex flex-col gap-2">
              {datos.proximos.map(p => {
                const enCurso = +p.desde <= +ahora && +ahora <= +p.hasta
                return (
                  <li key={+p.desde} className={`bg-[#0d0015] border rounded-2xl p-4 ${enCurso ? 'border-purple-500/50' : 'border-white/15'}`}>
                    <p className="text-white text-sm font-semibold">{`${dia(p.desde)} → ${diaAnio(p.hasta)}`}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-purple-300 text-xs">{p.signoDesde}</span>
                      <span className="text-white/50 text-xs">{p.gradoDesde}°</span>
                      <span className="text-white/50 text-xs">→</span>
                      <span className="text-purple-300 text-xs">{p.signoHasta}</span>
                      <span className="text-white/50 text-xs">{p.gradoHasta}°</span>
                      {enCurso && <span className="text-xs text-purple-300">En curso</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* Explicación */}
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-white font-semibold">Qué es, en realidad</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Mercurio no retrocede. Es un efecto de perspectiva: cada cuatro meses aproximadamente, Mercurio adelanta a la Tierra en su órbita y, durante unas tres semanas, parece moverse hacia atrás sobre el fondo de estrellas. Ocurre unas tres veces al año y se puede calcular con exactitud.
          </p>
          <h2 className="text-white font-semibold mt-2">Qué dice la tradición</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            En astrología, Mercurio se asocia con la comunicación, los viajes y los acuerdos. Su etapa retrógrada se vive como un tiempo simbólico para revisar, repasar y no precipitarse. Es una tradición para reflexionar, no un hecho comprobado ni una predicción.
          </p>
          <h2 className="text-white font-semibold mt-2">Una idea práctica</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Aprovecha estas semanas para releer antes de firmar, hacer copia de tus archivos y dejar margen en los planes. Son buenos hábitos en cualquier momento del año.
          </p>
        </section>

        {datos && (
          <Compartir
            titulo="¿Está Mercurio retrógrado hoy?"
            texto={textoCompartir}
            hashtags={['MercurioRetrógrado', 'Semitua', 'Astrología']}
          />
        )}

        <button
          onClick={() => navigate('/calendario-astral')}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition"
        >
          Ver el calendario astral
        </button>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Las fechas son las de tu zona horaria.
        </p>

      </div>
    </PageLayout>
  )
}
