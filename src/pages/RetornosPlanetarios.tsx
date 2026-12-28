// src/pages/RetornosPlanetarios.tsx
// ============================================================
// Semitua — Retornos planetarios (Venus, Marte y Júpiter)
// Con la fecha de nacimiento calcula dónde estaba cada planeta y cuándo vuelve a ese grado: el retorno en curso, el último y el
// próximo, un calendario de los próximos 24 meses y el ciclo completo de Júpiter. Además, una ficha por planeta
// (/retornos-planetarios/jupiter). Todo se calcula en el navegador (src/lib/retornosPlanetarios.ts, posiciones reales de
// astronomy-engine): sin IA y sin coste por visita. La fecha no sale del dispositivo. Es una invitación a reflexionar, nunca una
// predicción. El retorno de Saturno tiene su propia herramienta (/retorno-de-saturno).
// ============================================================

import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import FotoTradicion from '../components/FotoTradicion'
import {
  FECHA_MINIMA, GLIFO, MESES_CALENDARIO, ORBE, PLANETAS, PREGUNTAS, RUTA_RETORNOS, SEO_RETORNOS, TEXTO_PLANETA, TEXTO_RETORNO,
  calendarioDe, cicloDeJupiter, edadEn, parsearSlug, rutaDe, seoDePlaneta, situacionDe,
  type Calendario, type PlanetaNatal, type PlanetaRetorno, type ResumenPlaneta, type RetornoPlanetario,
} from '../lib/retornosPlanetarios'

const HERRAMIENTA = 'retornos-planetarios'
const CLAVE_FECHA = 'retornosPlanetariosFecha'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const enlaceSecundario = `bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`
const DIA_MS = 86_400_000

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** La fecha de una visita anterior; si no hay, la de otra herramienta (todas viven solo en este dispositivo). */
function leerFechaGuardada(): string {
  const valida = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)
  try {
    for (const clave of [CLAVE_FECHA, 'retornoSaturnoFecha', 'caminoDeVidaFecha', 'arcanoNacimientoFecha', 'fechaNacimiento']) {
      const v = localStorage.getItem(clave)
      if (valida(v)) return v
    }
    const carta = JSON.parse(localStorage.getItem('cartaNatalDatos') ?? 'null') as { fecha?: unknown } | null
    if (valida(carta?.fecha)) return carta.fecha
  } catch { /* sin almacenamiento: no pasa nada */ }
  return ''
}

function guardarFecha(fecha: string) {
  try { localStorage.setItem(CLAVE_FECHA, fecha) } catch { /* sin almacenamiento: no pasa nada */ }
}

// ── Formatos ─────────────────────────────────────────────────

const fechaLarga = (d: Date) => new Intl.DateTimeFormat(localeActual(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
const numero = (n: number, decimales = 1) => new Intl.NumberFormat(localeActual(), { maximumFractionDigits: decimales }).format(n)

/** Cuánto falta para una fecha futura, en una frase */
function tiempoRestante(hoy: Date, hasta: Date): string {
  const meses = Math.round((+hasta - +hoy) / (30.44 * DIA_MS))
  if (meses < 1) return t('Falta menos de un mes.')
  if (meses === 1) return t('Falta aproximadamente un mes.')
  if (meses < 24) return t('Faltan unos {0} meses.', [meses])
  return t('Faltan unos {0} años.', [Math.round(meses / 12)])
}

// ── Piezas ───────────────────────────────────────────────────

function Cabecera({ planeta, natal, h1 }: { planeta: PlanetaRetorno; natal?: PlanetaNatal; h1: boolean }) {
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="text-center">
      <p aria-hidden="true" className="text-6xl leading-none text-[#C8980A]">{GLIFO[planeta]}</p>
      <Titulo className="text-white font-bold text-2xl leading-snug mt-3">
        {natal ? t('{0} en {1}', [traducir(planeta), traducir(natal.signo)]) : t('Retorno de {0}', [traducir(planeta)])}
      </Titulo>
      {natal && <p className="text-purple-300 text-sm mt-1">{t('{0}° dentro del signo', [numero(natal.grados, 1)])}</p>}
    </div>
  )
}

/** Un retorno: cuándo empieza y acaba y cada cruce exacto */
function BloqueRetorno({ r, natal, hoy, titulo }: { r: RetornoPlanetario; natal: PlanetaNatal; hoy: Date; titulo: string }) {
  const situacion = situacionDe(r, hoy)
  return (
    <div className="flex flex-col gap-2 border-t border-white/15 pt-4">
      <div className="flex items-start justify-between gap-3">
        <h4 className={etiqueta}>{titulo}</h4>
        {situacion === 'en-curso' && <span className="shrink-0 rounded-full border border-purple-500/50 px-3 py-1 text-xs text-purple-300">Etapa en curso</span>}
      </div>
      <p className="text-white text-sm leading-relaxed">{t('Del {0} al {1}', [fechaLarga(r.desde), fechaLarga(r.hasta)])}</p>
      <ul className="flex flex-col gap-1.5">
        {r.pases.map((p, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
            <span className="text-white tabular-nums">{fechaLarga(p.fecha)}</span>
            <span className="text-purple-300 text-xs">{p.retrogrado ? t('{0} retrocede', [traducir(r.planeta)]) : t('{0} avanza', [traducir(r.planeta)])}</span>
            <span className="text-white/50 text-xs">{t('A los {0} años', [numero(edadEn(natal.instante, p.fecha), 1)])}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Un planeta: dónde estaba, su momento y el último y el próximo retorno */
function TarjetaPlaneta({ res, hoy }: { res: ResumenPlaneta; hoy: Date }) {
  const { natal, enCurso, anterior, siguiente } = res
  const p = natal.planeta
  return (
    <section className={`${card} p-5 flex flex-col gap-4`}>
      <Cabecera planeta={p} natal={natal} h1={false} />
      {natal.signoDudoso && (
        <p className="text-purple-300 text-sm leading-relaxed text-center">
          {t('Naciste el día en que {0} cambia de signo: estuvo en {1} y pasó a {2}. Sin la hora exacta no podemos saber cuál es el tuyo; las fechas se calculan con el mediodía.', [traducir(p), traducir(natal.signoDudoso[0]), traducir(natal.signoDudoso[1])])}
        </p>
      )}

      <div className="flex flex-col gap-1 rounded-2xl border border-purple-500/50 p-4">
        <h3 className={etiqueta}>Tu momento</h3>
        {enCurso ? (
          <p className="text-white text-sm leading-relaxed">{t('Estás en tu retorno de {0}: empezó el {1} y dura hasta el {2}.', [traducir(p), fechaLarga(enCurso.desde), fechaLarga(enCurso.hasta)])}</p>
        ) : siguiente ? (
          <>
            <p className="text-white text-sm leading-relaxed">{t('Tu próximo retorno de {0} empieza el {1}.', [traducir(p), fechaLarga(siguiente.desde)])}</p>
            <p className="text-purple-300 text-sm">{tiempoRestante(hoy, siguiente.desde)}</p>
          </>
        ) : (
          <p className="text-white text-sm leading-relaxed">{t('Tu último retorno de {0} terminó el {1}.', [traducir(p), anterior ? fechaLarga(anterior.hasta) : ''])}</p>
        )}
      </div>

      {enCurso && <BloqueRetorno r={enCurso} natal={natal} hoy={hoy} titulo="Retorno en curso" />}
      {siguiente && <BloqueRetorno r={siguiente} natal={natal} hoy={hoy} titulo="Próximo retorno" />}
      {anterior && <BloqueRetorno r={anterior} natal={natal} hoy={hoy} titulo="Último retorno" />}

      <p className="text-white/80 text-sm leading-relaxed border-t border-white/15 pt-4">{TEXTO_RETORNO[p]}</p>
      <Link to={rutaDe(p)} className={enlaceSecundario}>{t('Más sobre el retorno de {0}', [traducir(p)])}</Link>
    </section>
  )
}

/** Los retornos de los tres planetas en los próximos 24 meses, por orden de fecha */
function CalendarioProximo({ cal }: { cal: Calendario }) {
  return (
    <section className={`${card} p-5 flex flex-col gap-4`}>
      <h2 className={etiqueta}>{t('Tu calendario de los próximos {0} meses', [MESES_CALENDARIO])}</h2>
      {cal.proximos.length === 0 ? (
        <p className="text-white/80 text-sm leading-relaxed">{t('No hay retornos de Venus, Marte ni Júpiter en los próximos {0} meses.', [MESES_CALENDARIO])}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {cal.proximos.map((r, i) => (
            <li key={i} className="flex flex-col gap-0.5">
              <span className="text-white text-sm"><span aria-hidden="true" className="text-[#C8980A] mr-2">{GLIFO[r.planeta]}</span>{t('Retorno de {0}', [traducir(r.planeta)])}</span>
              <span className="text-white/50 text-xs">{t('Del {0} al {1}', [fechaLarga(r.desde), fechaLarga(r.hasta)])}</span>
              <span className="text-purple-300 text-xs">{r.pases.map(p => fechaLarga(p.fecha)).join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Los retornos de Júpiter de toda una vida */
function CicloJupiter({ natal, hoy }: { natal: PlanetaNatal; hoy: Date }) {
  const ciclo = cicloDeJupiter(natal)
  return (
    <section className={`${card} p-5 flex flex-col gap-4`}>
      <h2 className={etiqueta}>El ciclo completo de Júpiter</h2>
      <ul className="flex flex-col gap-3">
        {ciclo.map((r, i) => {
          const s = situacionDe(r, hoy)
          return (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="text-white text-sm">{t('A los {0} años', [numero(edadEn(natal.instante, r.pases[0].fecha), 0)])}</span>
              <span className="text-white/50 text-xs tabular-nums">{fechaLarga(r.pases[0].fecha)}</span>
              <span className={`text-xs ${s === 'en-curso' ? 'text-purple-300' : 'text-white/50'}`}>{s === 'pasado' ? 'Etapa terminada' : s === 'en-curso' ? 'Etapa en curso' : 'Próxima etapa'}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Planetas({ actual }: { actual?: PlanetaRetorno }) {
  return (
    <nav aria-label={t('Explora cada planeta')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Explora cada planeta</h2>
      <div className="grid grid-cols-2 gap-3">
        {PLANETAS.map(p => (
          <Link key={p} to={rutaDe(p)} aria-current={p === actual ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 text-center text-white text-sm transition hover:border-purple-500/50 ${p === actual ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            {t('Retorno de {0}', [traducir(p)])}
          </Link>
        ))}
        <Link to="/retorno-de-saturno" className={`bg-[#0d0015] border border-white/15 rounded-2xl p-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`}>
          {t('Retorno de {0}', [traducir('Saturno')])}
        </Link>
      </div>
    </nav>
  )
}

function Preguntas({ planetas }: { planetas: readonly PlanetaRetorno[] }) {
  return (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <h2 className={etiqueta}>Preguntas para llevarte</h2>
      <ul className="flex flex-col gap-3">
        {planetas.flatMap(p => PREGUNTAS[p]).map(q => <li key={q} className="text-white text-sm leading-relaxed italic">{q}</li>)}
      </ul>
    </section>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function RetornosPlanetarios() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const planetaFicha = slug === undefined ? null : parsearSlug(slug)

  const [fecha, setFecha] = useState(leerFechaGuardada)
  const [resultado, setResultado] = useState<Calendario | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && planetaFicha === null) return
    registrarSeo(pathname, planetaFicha === null ? SEO_RETORNOS : seoDePlaneta(planetaFicha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, planetaFicha]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && planetaFicha === null) return <Navigate to={RUTA_RETORNOS} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < FECHA_MINIMA) return setError('Esa fecha no es válida: usa una entre 1900 y hoy.')
    const r = calendarioDe(fecha, new Date())
    if (!r) return setError('Esa fecha no es válida: usa una entre 1900 y hoy.')
    guardarFecha(fecha)
    setResultado(r)
    setTimeout(() => document.getElementById('resultado-retornos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Ficha de un planeta ─────────────────────────────────────
  if (planetaFicha !== null) {
    const p = planetaFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Retornos planetarios" rutaAtras={RUTA_RETORNOS} />
          <Cabecera planeta={p} h1 />
          <section className={`${card} border-purple-500/50 p-5`}>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_PLANETA[p]}</p>
          </section>
          <section className={`${card} p-5`}>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_RETORNO[p]}</p>
          </section>
          <Preguntas planetas={[p]} />

          <Link to={RUTA_RETORNOS} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Calcula tus retornos planetarios</Link>

          <Planetas actual={p} />

          <Compartir titulo={t('Retorno de {0}', [traducir(p)])} texto={TEXTO_PLANETA[p]} hashtags={['Semitua', 'Astrologia']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ningún planeta te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  const hoy = new Date()
  const jupiter = resultado?.natales.find(n => n.planeta === 'Júpiter')

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Retornos planetarios" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/retornos-planetarios.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Retornos planetarios</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Cada planeta vuelve, tarde o temprano, al grado donde estaba el día que naciste. Venus lo hace cada año o poco más, Marte cada dos años y Júpiter cada doce. La astrología los toma como etapas para revisar algo concreto: los vínculos, la energía o el crecimiento. Es una tradición para reflexionar, no una predicción.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className={etiqueta}>Fecha de nacimiento</span>
            <input type="date" value={fecha} min={FECHA_MINIMA} max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Calcular mis retornos</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha no se envía a ningún sitio. Se guarda solo en este navegador para que no tengas que repetirla.
        </p>

        {resultado && (
          <section id="resultado-retornos" className="flex flex-col gap-6 scroll-mt-4">
            <CalendarioProximo cal={resultado} />
            {resultado.resumenes.map(res => <TarjetaPlaneta key={res.natal.planeta} res={res} hoy={hoy} />)}
            {jupiter && <CicloJupiter natal={jupiter} hoy={hoy} />}

            <section className={`${card} p-5 flex flex-col gap-3`}>
              <h2 className={etiqueta}>Cómo se calcula</h2>
              <p className="text-white/80 text-sm leading-relaxed">
                Calculamos dónde estaba cada planeta el día que naciste y buscamos, con las posiciones astronómicas reales, cada momento en que vuelve a ese mismo grado. Consideramos activo el retorno mientras el planeta está a menos de {ORBE.Venus}° (Venus), {ORBE.Marte}° (Marte) o {ORBE['Júpiter']}° (Júpiter) de su posición natal.
              </p>
              <p className="text-white/80 text-sm leading-relaxed">
                Los planetas retroceden durante unas semanas, así que un retorno puede pasar por tu grado exacto una vez o tres: cuando avanza, cuando retrocede y cuando vuelve a avanzar.
              </p>
              <p className="text-white/50 text-xs leading-relaxed">Sin la hora de nacimiento usamos el mediodía de ese día: con Venus, que se mueve deprisa, las fechas pueden variar un par de días.</p>
            </section>

            <Preguntas planetas={PLANETAS} />

            <Compartir titulo="Retornos planetarios" texto={TEXTO_PLANETA['Júpiter']} hashtags={['Semitua', 'Astrologia']} />
            <Link to="/retorno-de-saturno" className={enlaceSecundario}>{t('Retorno de {0}', [traducir('Saturno')])}</Link>
            <Link to="/carta-natal" className={enlaceSecundario}>Calcular mi carta natal</Link>
          </section>
        )}

        <Planetas />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Posiciones reales de los planetas calculadas en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
