// src/pages/SolsticiosEquinoccios.tsx
// ============================================================
// Semitua — Solsticios y equinoccios
// La hora exacta de los cuatro momentos del año en que cambia la estación, la cuenta atrás hasta el próximo y su
// significado tradicional. Todo se calcula en el navegador (src/lib/estaciones.ts): sin IA y sin coste por visita.
// Es reflexión sobre los ciclos del año, nunca predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { SABBATS } from '../lib/motores/ruedaDelAno'
import FotoTradicion from '../components/FotoTradicion'
import {
  ANIO_MAX, ANIO_MIN, ICONO, RUTA_ESTACIONES, SEO_ESTACIONES, alrededorDe, celebracionDe, cuentaAtras, estacionQueEmpieza,
  hemisferioProbable, momentosDelAnio, nombreMomento, rutaDeAnio, seoDeAnio, type Hemisferio,
} from '../lib/estaciones'

const HERRAMIENTA = 'solsticios-equinoccios'
const CLAVE_HEMISFERIO = 'hemisferio'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'

function hemisferioGuardado(): Hemisferio {
  try {
    const g = localStorage.getItem(CLAVE_HEMISFERIO)
    if (g === 'norte' || g === 'sur') return g
  } catch { /* sin almacenamiento: se deduce de la zona horaria */ }
  try {
    return hemisferioProbable(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return 'norte'
  }
}

export default function SolsticiosEquinoccios() {
  const { anio: parametro } = useParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [ahora, setAhora] = useState(() => new Date())
  const [hem, setHem] = useState<Hemisferio>(hemisferioGuardado)
  const locale = localeActual()

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // La cuenta atrás se refresca cada medio minuto: llega para mostrar minutos y no gasta batería
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 30000)
    return () => window.clearInterval(id)
  }, [])

  const anio = parametro === undefined ? ahora.getFullYear() : Number(parametro)
  const valido = Number.isInteger(anio) && anio >= 1900 && anio <= 2200 && (parametro === undefined || /^\d{4}$/.test(parametro))

  // Cada año tiene su título; fuera de 2026-2035 se puede leer, pero no se indexa
  useEffect(() => {
    if (!valido) return
    if (parametro === undefined) registrarSeo(pathname, SEO_ESTACIONES)
    else registrarSeo(pathname, anio >= ANIO_MIN && anio <= ANIO_MAX ? seoDeAnio(anio) : { ...seoDeAnio(anio), indexable: false })
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, parametro, anio, valido])

  const momentos = useMemo(() => (valido ? momentosDelAnio(anio) : []), [anio, valido])
  const { siguiente } = useMemo(() => alrededorDe(ahora), [ahora])
  const faltan = useMemo(() => cuentaAtras(ahora, siguiente.fecha), [ahora, siguiente])

  if (!valido) return <Navigate to={RUTA_ESTACIONES} replace />

  const elegir = (h: Hemisferio) => {
    try { localStorage.setItem(CLAVE_HEMISFERIO, h) } catch { /* vale para esta visita */ }
    setHem(h)
  }

  const cuando = (f: Date) => f.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  const nombreSiguiente = t(nombreMomento(siguiente.id, hem))
  const textoCompartir = t('Próximo momento del año: {0}, el {1}.', [nombreSiguiente, siguiente.fecha.toLocaleDateString(locale, { day: 'numeric', month: 'long' })])
  const anioAnterior = anio - 1
  const anioSiguiente = anio + 1
  const anios = Array.from({ length: ANIO_MAX - ANIO_MIN + 1 }, (_, i) => ANIO_MIN + i)

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">

        <div className="flex items-center">
          <button onClick={() => navigate('/tradiciones')} className={`text-purple-300 text-sm py-2 pr-3 ${FOCO}`}>← Volver</button>
          <div className="flex-1 text-center pr-10">
            <p className="text-white font-semibold text-sm">Solsticios y equinoccios</p>
            <p className="text-purple-300 text-xs">{anio}</p>
          </div>
        </div>

        <FotoTradicion foto="/fotos/solsticios-equinoccios.webp" />
        <h1 className="text-white font-bold text-2xl text-center leading-snug">{`Solsticios y equinoccios de ${anio}`}</h1>

        {/* Hemisferio: las estaciones van al revés */}
        <div role="group" aria-label={t('Hemisferio')} className="grid grid-cols-2 gap-2">
          {(['norte', 'sur'] as const).map(h => (
            <button
              key={h}
              onClick={() => elegir(h)}
              aria-pressed={hem === h}
              className={`rounded-2xl border py-3 text-sm transition ${hem === h ? 'border-purple-500/50 bg-[#0d0015] text-white font-semibold' : 'border-white/15 bg-[#0d0015] text-white/50 hover:border-purple-400'} ${FOCO}`}
            >
              {h === 'norte' ? 'Hemisferio norte' : 'Hemisferio sur'}
            </button>
          ))}
        </div>

        {/* Cuenta atrás hasta el próximo */}
        <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-1">El próximo momento</h2>
          <p className="text-white font-semibold text-lg leading-snug">{nombreSiguiente}</p>
          <p className="text-white/50 text-xs mt-1 first-letter:uppercase">{cuando(siguiente.fecha)}</p>
          <div className="grid grid-cols-3 gap-3 mt-4" role="timer" aria-live="off">
            {([['Días', faltan.dias], ['Horas', faltan.horas], ['Minutos', faltan.minutos]] as const).map(([etiqueta, valor]) => (
              <div key={etiqueta} className="border border-white/15 rounded-2xl py-3 text-center">
                <p className="text-3xl font-bold text-[#C8980A] tabular-nums">{valor}</p>
                <p className="text-white/50 text-xs mt-1">{etiqueta}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Los cuatro momentos del año */}
        <section className="flex flex-col gap-4">
          {momentos.map(m => {
            const celebracion = SABBATS.find(s => s.nombre === celebracionDe(m.id, hem))
            const estacion = estacionQueEmpieza(m.id, hem)
            const pasado = +m.fecha < +ahora
            return (
              <article key={m.id} className={`bg-[#0d0015] border rounded-3xl p-5 ${+m.fecha === +siguiente.fecha ? 'border-purple-500/50' : 'border-white/15'}`}>
                <div className="flex items-start gap-4">
                  <p aria-hidden="true" className="text-4xl leading-none">{ICONO[estacion]}</p>
                  <div className="min-w-0">
                    <h2 className="text-white font-semibold text-base leading-snug">{nombreMomento(m.id, hem)}</h2>
                    <p className="text-white/50 text-xs mt-1 first-letter:uppercase">{cuando(m.fecha)}</p>
                    {pasado && <p className="text-purple-300 text-xs mt-1">Ya ha pasado</p>}
                  </div>
                </div>
                {celebracion && (
                  <div className="border-t border-white/15 mt-4 pt-4">
                    <p className="text-purple-300 text-xs tracking-widest uppercase mb-2">{`Celebración tradicional: ${celebracion.nombre}`}</p>
                    <p className="text-white/80 text-sm leading-relaxed">{celebracion.descripcion}</p>
                    <p className="text-white/80 text-sm leading-relaxed mt-3">{celebracion.practica}</p>
                  </div>
                )}
              </article>
            )
          })}
        </section>

        {/* Qué son */}
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Qué son</h2>
          <p className="text-white/80 text-sm leading-relaxed">En un solsticio el Sol llega a su punto más alto o más bajo del cielo: es el día más largo o la noche más larga del año. En un equinoccio el día y la noche duran casi lo mismo.</p>
          <p className="text-white/80 text-sm leading-relaxed">La hora exacta cambia de un año a otro y aquí se muestra en la zona horaria de tu dispositivo. En el hemisferio sur las estaciones van al revés que en el norte.</p>
        </section>

        <Compartir titulo="Solsticios y equinoccios" texto={textoCompartir} hashtags={['Semitua', 'Solsticio', 'Equinoccio']} />

        {/* Años: enlaces reales, para que se pueda navegar y los buscadores los sigan */}
        <nav aria-label={t('Años')} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            {anioAnterior >= ANIO_MIN
              ? <Link to={rutaDeAnio(anioAnterior)} className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 text-center text-white text-sm hover:border-purple-500/50 transition ${FOCO}`}>{`← ${anioAnterior}`}</Link>
              : <span />}
            {anioSiguiente <= ANIO_MAX
              ? <Link to={rutaDeAnio(anioSiguiente)} className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 text-center text-white text-sm hover:border-purple-500/50 transition ${FOCO}`}>{`${anioSiguiente} →`}</Link>
              : <span />}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {anios.map(a => (
              <Link key={a} to={rutaDeAnio(a)} aria-current={a === anio ? 'page' : undefined} className={`rounded-full border px-3 py-1.5 text-xs transition ${a === anio ? 'border-purple-500/50 text-white' : 'border-white/15 text-white/50 hover:text-white'} ${FOCO}`}>{a}</Link>
            ))}
          </div>
        </nav>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/calendario-astral" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>Calendario astral</Link>
          <Link to="/rueda" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>Rueda del Año</Link>
        </div>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>

      </div>
    </PageLayout>
  )
}
