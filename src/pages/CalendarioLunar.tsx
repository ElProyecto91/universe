// src/pages/CalendarioLunar.tsx
// ============================================================
// Semitua — Calendario lunar del mes
// Cada día del mes con la fase de la Luna, su iluminación y el signo en que está, y la hora de las fases principales y de cada cambio
// de signo. Una página por mes (/calendario-lunar/enero-2027). Todo se calcula en el navegador (src/lib/calendarioLunar.ts, posiciones
// reales de astronomy-engine): sin IA y sin coste por visita. Es una tradición para mirar los ciclos, nunca una predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  ANIO_MAX, ANIO_MIN, FASES, GLIFOS_SIGNO, RUTA_LUNAR, SEO_LUNAR, TEXTO_LUNA_EN, claveLocal, esMesIndexable, mesLunar, mesVecino,
  parsearMes, rutaDeMes, seoDeMes, type DiaLunar,
} from '../lib/calendarioLunar'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'calendario-lunar'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const enlaceSecundario = `bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`

/** Lunes a domingo, en el idioma elegido (el 1 de enero de 2024 fue lunes) */
const diasDeLaSemana = (locale: string) => {
  const f = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 1 + i)))
}

export default function CalendarioLunar() {
  const { mes: parametro } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const locale = localeActual()

  const [ahora] = useState(() => new Date())
  const hoy = claveLocal(ahora)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // Sin parámetro: el mes en que estamos. Con parámetro: «enero-2027» (si no se entiende, vuelve al mes actual)
  const pedido = parametro === undefined ? { anio: ahora.getFullYear(), mes: ahora.getMonth() + 1 } : parsearMes(parametro)
  const anio = pedido?.anio ?? 0
  const mes = pedido?.mes ?? 0

  useEffect(() => {
    if (!pedido) return
    if (parametro === undefined) registrarSeo(pathname, SEO_LUNAR)
    else registrarSeo(pathname, esMesIndexable(anio, mes) ? seoDeMes(anio, mes, locale) : { ...seoDeMes(anio, mes, locale), indexable: false })
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, parametro, anio, mes, locale])

  // `pedido` es un objeto nuevo en cada pintado: se depende de sus números, no de él, o el mes se recalcularía (y se perdería el día elegido) cada vez
  const valido = pedido !== null
  const datos = useMemo(() => (valido ? mesLunar(anio, mes) : null), [valido, anio, mes])

  // El día elegido: hoy si el mes es el actual; si no, el día 1
  const [elegido, setElegido] = useState<string>('')
  useEffect(() => {
    if (!datos) return
    setElegido(datos.dias.some(d => d.iso === hoy) ? hoy : datos.dias[0].iso)
  }, [datos, hoy])

  if (!pedido || !datos) return <Navigate to={RUTA_LUNAR} replace />

  const nombreMes = (a: number, m: number, formato: 'long' | 'short' = 'long') =>
    new Intl.DateTimeFormat(locale, { month: formato, ...(formato === 'long' ? { year: 'numeric' as const } : {}) }).format(new Date(a, m - 1, 15))
  const hora = (f: Date) => f.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const diaYHora = (f: Date) => f.toLocaleString(locale, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  const diaLargo = (d: DiaLunar) => d.mediodia.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })

  const dia = datos.dias.find(d => d.iso === elegido) ?? datos.dias[0]
  const fase = FASES[dia.fase]
  const anterior = mesVecino(anio, mes, -1)
  const siguiente = mesVecino(anio, mes, 1)
  const esActual = anio === ahora.getFullYear() && mes === ahora.getMonth() + 1
  const semana = diasDeLaSemana(locale)
  const titulo = t('Calendario lunar de {0}', [nombreMes(anio, mes)])
  const textoCompartir = t('{0}: {1}, Luna en {2}.', [diaLargo(dia), traducir(fase.nombre), traducir(dia.signo)])

  const botonMes = (destino: { anio: number; mes: number }, flecha: 'izq' | 'der') => (
    <Link
      to={rutaDeMes(destino.anio, destino.mes)}
      aria-label={t(flecha === 'izq' ? 'Mes anterior' : 'Mes siguiente')}
      className={`bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3 text-white text-sm transition hover:border-purple-500/50 ${FOCO}`}
    >
      <span className="first-letter:uppercase">{flecha === 'izq' ? `← ${nombreMes(destino.anio, destino.mes, 'short')}` : `${nombreMes(destino.anio, destino.mes, 'short')} →`}</span>
    </Link>
  )

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Calendario lunar" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/calendario-lunar.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug first-letter:uppercase">{titulo}</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Cada día del mes con la fase de la Luna y el signo en que está. Toca un día para ver el detalle.</p>
        </div>

        {/* Mes anterior / siguiente: enlaces reales, para que se pueda navegar y los buscadores los sigan */}
        <nav aria-label={t('Meses')} className="flex items-center justify-between gap-3">
          {botonMes(anterior, 'izq')}
          {!esActual && <Link to={RUTA_LUNAR} className={`text-purple-300 text-xs underline ${FOCO}`}>Ir al mes actual</Link>}
          {botonMes(siguiente, 'der')}
        </nav>

        {/* El mes */}
        <section aria-label={t('Días del mes')} className={`${card} p-3`}>
          <div className="grid grid-cols-7 gap-1 mb-1" aria-hidden="true">
            {semana.map((s, i) => <p key={i} className="text-white/50 text-xs text-center uppercase py-1">{s}</p>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: datos.huecoInicial }, (_, i) => <span key={`h${i}`} />)}
            {datos.dias.map(d => {
              const info = FASES[d.fase]
              const sel = d.iso === dia.iso
              const esHoy = d.iso === hoy
              return (
                <button
                  key={d.iso}
                  onClick={() => setElegido(d.iso)}
                  aria-pressed={sel}
                  aria-label={[diaLargo(d), traducir(info.nombre), traducir(d.signo)].join(', ')}
                  className={`relative flex flex-col items-center rounded-xl border py-1.5 transition ${sel ? 'border-purple-500/60 bg-white/10' : esHoy ? 'border-[#C8980A]/70' : 'border-transparent hover:border-white/15'} ${FOCO}`}
                >
                  <span className={`text-xs tabular-nums ${esHoy ? 'text-[#C8980A] font-semibold' : 'text-white/80'}`}>{d.dia}</span>
                  <span aria-hidden="true" className="text-xl leading-tight">{info.icono}</span>
                  <span aria-hidden="true" className="text-xs leading-none text-purple-300">{GLIFOS_SIGNO[d.signo]}</span>
                  {d.cambios.length > 0 && <span aria-hidden="true" className="absolute top-1 right-1.5 w-1 h-1 rounded-full bg-purple-300" />}
                </button>
              )
            })}
          </div>
        </section>

        {/* El día elegido */}
        <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-4`}>
          <h2 className={`${etiqueta} first-letter:uppercase`}>{diaLargo(dia)}</h2>
          <div className="flex items-center gap-4">
            <p aria-hidden="true" className="text-5xl leading-none">{fase.icono}</p>
            <div className="min-w-0">
              <p className="text-white font-semibold text-lg leading-snug">{fase.nombre}</p>
              <p className="text-white/50 text-xs mt-1">{t('Iluminación: {0}%', [dia.iluminacion])}</p>
              {dia.instante && <p className="text-purple-300 text-xs mt-1">{t('Fase exacta a las {0}', [hora(dia.instante)])}</p>}
            </div>
          </div>
          <p className="text-white/80 text-sm leading-relaxed">{fase.texto}</p>

          <div className="border-t border-white/15 pt-4 flex flex-col gap-2">
            <h3 className="text-white font-semibold text-base">
              <span aria-hidden="true" className="text-[#C8980A] mr-2">{GLIFOS_SIGNO[dia.signo]}</span>
              {t('Luna en {0}', [traducir(dia.signo)])}
            </h3>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_LUNA_EN[dia.signo]}</p>
            {dia.cambios.map(c => (
              <p key={+c.fecha} className="text-purple-300 text-sm">{t('A las {0} la Luna entra en {1}.', [hora(c.fecha), traducir(c.signo)])}</p>
            ))}
          </div>
        </section>

        {/* Fases principales */}
        <section className={`${card} p-5 flex flex-col gap-3`}>
          <h2 className={etiqueta}>Fases de la Luna</h2>
          <ul className="flex flex-col gap-3">
            {datos.fases.map(f => (
              <li key={+f.fecha} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-2xl leading-none">{FASES[f.id].icono}</span>
                <div className="min-w-0">
                  <p className="text-white text-sm font-semibold leading-snug">{FASES[f.id].nombre}</p>
                  <p className="text-white/50 text-xs first-letter:uppercase">{diaYHora(f.fecha)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Cambios de signo */}
        <section className={`${card} p-5 flex flex-col gap-3`}>
          <h2 className={etiqueta}>La Luna cambia de signo</h2>
          <ul className="flex flex-col gap-3">
            {datos.ingresos.map(g => (
              <li key={+g.fecha} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-2xl leading-none text-[#C8980A] w-8 text-center">{GLIFOS_SIGNO[g.signo]}</span>
                <div className="min-w-0">
                  <p className="text-white text-sm font-semibold leading-snug">{t('Entra en {0}', [traducir(g.signo)])}</p>
                  <p className="text-white/50 text-xs first-letter:uppercase">{diaYHora(g.fecha)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Compartir titulo="Calendario lunar" texto={textoCompartir} hashtags={['Semitua', 'Luna']} />

        {/* Cómo se calcula */}
        <section className={`${card} p-5 flex flex-col gap-3`}>
          <h2 className={etiqueta}>Cómo se calcula</h2>
          <p className="text-white/80 text-sm leading-relaxed">La fase y el signo de cada día son los del mediodía en la zona horaria de tu dispositivo. Las fases principales y los cambios de signo llevan su hora exacta. El signo es el del zodiaco tropical, con la posición real de la Luna.</p>
          <p className="text-white/50 text-xs leading-relaxed">Los iconos de las fases se ven como en el hemisferio norte: en el sur, la luz crece por el otro lado. No calculamos la «Luna sin curso».</p>
        </section>

        {/* Los meses del año: enlaces reales */}
        <nav aria-label={t('Otros meses')} className="flex flex-col gap-3">
          <p className="text-white text-sm font-semibold text-center">{anio}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <Link
                key={m}
                to={rutaDeMes(anio, m)}
                aria-current={m === mes ? 'page' : undefined}
                className={`rounded-full border px-3 py-1.5 text-xs transition first-letter:uppercase ${m === mes ? 'border-purple-500/50 text-white' : 'border-white/15 text-white/50 hover:border-purple-400'} ${FOCO}`}
              >
                {nombreMes(anio, m, 'short')}
              </Link>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {anio - 1 >= ANIO_MIN ? <Link to={rutaDeMes(anio - 1, mes)} className={enlaceSecundario}>{`← ${anio - 1}`}</Link> : <span />}
            {anio + 1 <= ANIO_MAX ? <Link to={rutaDeMes(anio + 1, mes)} className={enlaceSecundario}>{`${anio + 1} →`}</Link> : <span />}
          </div>
        </nav>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/calendario-astral" className={enlaceSecundario}>Calendario astral</Link>
          <Link to="/hoy" className={enlaceSecundario}>Tu cielo de hoy</Link>
        </div>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
