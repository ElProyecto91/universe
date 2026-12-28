// src/pages/RetornoDeSaturno.tsx
// ============================================================
// Semitua — Tu retorno de Saturno
// Con la fecha de nacimiento calcula dónde estaba Saturno y cuándo vuelve a ese grado (primer, segundo y tercer retorno, con cada
// cruce exacto), y lo explica. Además, una página por signo de Saturno (/retorno-de-saturno/saturno-en-aries) con las generaciones
// que nacieron con él ahí. Todo se calcula en el navegador (src/lib/retornoSaturno.ts, posiciones reales de astronomy-engine):
// sin IA y sin coste por visita. La fecha no sale del dispositivo. Es una invitación a reflexionar, nunca una predicción.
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
import FotoTradicion from '../components/FotoTradicion'
import {
  FECHA_MINIMA, NUMEROS, PERIODO_SATURNO, PREGUNTAS, RUTA_SATURNO, SEO_SATURNO, SIGNOS, TEXTO_RETORNO, TEXTO_SIGNO,
  edadEn, parsearSlug, periodosEnSigno, retornoDestacado, retornos, rutaDe, seoDeSigno, situacionDe,
  type NumeroRetorno, type Retorno, type SaturnoNatal, type Signo,
} from '../lib/retornoSaturno'

const HERRAMIENTA = 'retorno-de-saturno'
const CLAVE_FECHA = 'retornoSaturnoFecha'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const enlaceSecundario = `bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`
const GLIFO = '♄︎'
const DIA_MS = 86_400_000

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** La fecha de una visita anterior; si no hay, la del perfil o la de la carta natal (todas viven solo en este dispositivo). */
function leerFechaGuardada(): string {
  const valida = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)
  try {
    for (const clave of [CLAVE_FECHA, 'caminoDeVidaFecha', 'arcanoNacimientoFecha', 'fechaNacimiento']) {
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
const mesYAnio = (d: Date) => new Intl.DateTimeFormat(localeActual(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
const numero = (n: number, decimales = 1) => new Intl.NumberFormat(localeActual(), { maximumFractionDigits: decimales }).format(n)

/** Cuánto falta para una fecha futura, en una frase */
function tiempoRestante(hoy: Date, hasta: Date): string {
  const meses = Math.round((+hasta - +hoy) / (30.44 * DIA_MS))
  if (meses < 1) return t('Falta menos de un mes.')
  if (meses === 1) return t('Falta aproximadamente un mes.')
  if (meses < 24) return t('Faltan unos {0} meses.', [meses])
  return t('Faltan unos {0} años.', [Math.round(meses / 12)])
}

const TITULO_RETORNO: Record<NumeroRetorno, string> = {
  1: 'Tu primer retorno de Saturno',
  2: 'Tu segundo retorno de Saturno',
  3: 'Tu tercer retorno de Saturno',
}

// ── Piezas ───────────────────────────────────────────────────

function Cabecera({ signo, grados, h1 }: { signo: Signo; grados?: number; h1: boolean }) {
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="text-center">
      <p aria-hidden="true" className="text-6xl leading-none text-[#C8980A]">{GLIFO}</p>
      <Titulo className="text-white font-bold text-2xl leading-snug mt-3">{t('Saturno en {0}', [traducir(signo)])}</Titulo>
      {grados !== undefined && <p className="text-purple-300 text-sm mt-1">{t('{0}° dentro del signo', [numero(grados, 1)])}</p>}
    </div>
  )
}

/** Lo que Saturno pide en ese signo */
function TextoDeSigno({ signo }: { signo: Signo }) {
  return (
    <section className={`${card} border-purple-500/50 p-5`}>
      <p className="text-white/80 text-sm leading-relaxed">{TEXTO_SIGNO[signo]}</p>
    </section>
  )
}

/** Un retorno: cuándo empieza y acaba, cada cruce exacto y lo que suele pedir esa etapa */
function TarjetaRetorno({ r, natal, hoy, destacado }: { r: Retorno; natal: SaturnoNatal; hoy: Date; destacado: boolean }) {
  const situacion = situacionDe(r, hoy)
  // «Próxima etapa» solo para la que viene primero: las siguientes no llevan etiqueta (no son «la próxima»)
  const etiquetaSituacion = situacion === 'pasado' ? 'Etapa terminada' : situacion === 'en-curso' ? 'Etapa en curso' : destacado ? 'Próxima etapa' : null
  return (
    <section className={`${card} ${destacado ? 'border-purple-500/50' : ''} p-5 flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-white font-semibold text-base leading-snug">{TITULO_RETORNO[r.numero]}</h3>
        {etiquetaSituacion && (
          <span className={`shrink-0 rounded-full border px-3 py-1 text-xs ${situacion === 'en-curso' ? 'border-purple-500/50 text-purple-300' : 'border-white/15 text-white/70'}`}>{etiquetaSituacion}</span>
        )}
      </div>

      <p className="text-white text-sm leading-relaxed">{t('Del {0} al {1}', [fechaLarga(r.desde), fechaLarga(r.hasta)])}</p>

      <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4">
        <h4 className={etiqueta}>{r.pases.length === 1 ? 'Fecha exacta' : 'Fechas exactas'}</h4>
        <ul className="flex flex-col gap-2">
          {r.pases.map((p, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
              <span className="text-white tabular-nums">{fechaLarga(p.fecha)}</span>
              <span className="text-purple-300 text-xs">{p.retrogrado ? 'Saturno retrocede' : 'Saturno avanza'}</span>
              <span className="text-white/50 text-xs">{t('A los {0} años', [numero(edadEn(natal.instante, p.fecha), 1)])}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-white/80 text-sm leading-relaxed border-t border-white/15 pt-4">{TEXTO_RETORNO[r.numero]}</p>
    </section>
  )
}

/** Los doce signos, para ver el texto de cada Saturno */
function Signos({ actual }: { actual?: Signo }) {
  return (
    <nav aria-label={t('Explora cada signo')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Explora cada signo</h2>
      <div className="grid grid-cols-2 gap-3">
        {SIGNOS.map(s => (
          <Link key={s} to={rutaDe(s)} aria-current={s === actual ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 text-center text-white text-sm transition hover:border-purple-500/50 ${s === actual ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            {t('Saturno en {0}', [traducir(s)])}
          </Link>
        ))}
      </div>
    </nav>
  )
}

function Preguntas() {
  return (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <h2 className={etiqueta}>Preguntas para llevarte</h2>
      <ul className="flex flex-col gap-3">
        {PREGUNTAS.map(p => <li key={p} className="text-white text-sm leading-relaxed italic">{p}</li>)}
      </ul>
    </section>
  )
}

/** Los nacidos con Saturno en un signo: cada etapa en que estuvo ahí y cuándo vivieron su primer retorno */
function Generaciones({ signo }: { signo: Signo }) {
  const periodos = useMemo(() => periodosEnSigno(signo), [signo])
  return (
    <section className={`${card} p-5 flex flex-col gap-4`}>
      <h2 className={etiqueta}>Quién nació con este Saturno</h2>
      <ul className="flex flex-col gap-4">
        {periodos.map(p => {
          const retornoDesde = new Date(+p.desde + PERIODO_SATURNO * 365.25 * DIA_MS)
          const retornoHasta = new Date(+p.hasta + PERIODO_SATURNO * 365.25 * DIA_MS)
          return (
            <li key={+p.desde} className="flex flex-col gap-0.5">
              <span className="text-white text-sm">{t('De {0} a {1}', [mesYAnio(p.desde), mesYAnio(p.hasta)])}</span>
              <span className="text-white/50 text-xs">{t('Su primer retorno llega entre {0} y {1}', [retornoDesde.getUTCFullYear(), retornoHasta.getUTCFullYear()])}</span>
            </li>
          )
        })}
      </ul>
      <p className="text-white/50 text-xs leading-relaxed">
        Saturno retrocede unos meses al año y puede volver un tiempo al signo anterior: las fechas de un signo se solapan con las del siguiente. Las fechas son astronómicas y el signo es el zodiaco tropical.
      </p>
    </section>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function RetornoDeSaturno() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const signoFicha = slug === undefined ? null : parsearSlug(slug)

  const [fecha, setFecha] = useState(leerFechaGuardada)
  const [resultado, setResultado] = useState<ReturnType<typeof retornos>>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && signoFicha === null) return
    registrarSeo(pathname, signoFicha === null ? SEO_SATURNO : seoDeSigno(signoFicha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, signoFicha]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && signoFicha === null) return <Navigate to={RUTA_SATURNO} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < FECHA_MINIMA) return setError('Esa fecha no es válida: usa una entre 1900 y hoy.')
    const r = retornos(fecha)
    if (!r) return setError('Esa fecha no es válida: usa una entre 1900 y hoy.')
    guardarFecha(fecha)
    setResultado(r)
    setTimeout(() => document.getElementById('resultado-saturno')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Página de un signo ──────────────────────────────────────
  if (signoFicha !== null) {
    const s = signoFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Tu retorno de Saturno" rutaAtras={RUTA_SATURNO} />
          <Cabecera signo={s} h1 />
          <TextoDeSigno signo={s} />
          <Generaciones signo={s} />

          <Link to={RUTA_SATURNO} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Calcula tu retorno de Saturno</Link>

          <Signos actual={s} />

          <Compartir titulo={t('Saturno en {0}', [traducir(s)])} texto={TEXTO_SIGNO[s]} hashtags={['Semitua', 'Astrologia']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ninguna posición de Saturno te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  const hoy = new Date()
  const destacado = resultado ? retornoDestacado(resultado.retornos, hoy) : null
  const situacionDestacada = destacado ? situacionDe(destacado, hoy) : null
  const tresPases = resultado?.retornos.some(r => r.pases.length === 3) ?? false

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Tu retorno de Saturno" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/retorno-de-saturno.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tu retorno de Saturno</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Saturno tarda unos 29 años y medio en dar la vuelta al zodiaco. Cuando vuelve al punto donde estaba el día que naciste, la astrología habla de tu retorno de Saturno: una etapa para revisar lo construido. Es una tradición para reflexionar, no una predicción.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className={etiqueta}>Fecha de nacimiento</span>
            <input type="date" value={fecha} min={FECHA_MINIMA} max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Calcular mi retorno de Saturno</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha no se envía a ningún sitio. Se guarda solo en este navegador para que no tengas que repetirla.
        </p>

        {resultado && destacado && (
          <section id="resultado-saturno" className="flex flex-col gap-6 scroll-mt-4">
            <div className="flex flex-col gap-4">
              <Cabecera signo={resultado.natal.signo} grados={resultado.natal.grados} h1={false} />
              {resultado.natal.signoDudoso && (
                <p className="text-purple-300 text-sm leading-relaxed text-center">
                  {t('Naciste el día en que Saturno cambia de signo: estuvo en {0} y pasó a {1}. Sin la hora exacta no podemos saber cuál es el tuyo; las fechas se calculan con el mediodía.', [traducir(resultado.natal.signoDudoso[0]), traducir(resultado.natal.signoDudoso[1])])}
                </p>
              )}
              <TextoDeSigno signo={resultado.natal.signo} />
            </div>

            <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-2`}>
              <h2 className={etiqueta}>Tu momento</h2>
              {situacionDestacada === 'en-curso' && (
                <p className="text-white text-base leading-relaxed">{t('Estás en tu retorno de Saturno número {0}: empezó el {1} y dura hasta el {2}.', [destacado.numero, fechaLarga(destacado.desde), fechaLarga(destacado.hasta)])}</p>
              )}
              {situacionDestacada === 'proximo' && (
                <>
                  <p className="text-white text-base leading-relaxed">{t('Tu próximo retorno de Saturno es el número {0} y empieza el {1}.', [destacado.numero, fechaLarga(destacado.desde)])}</p>
                  <p className="text-purple-300 text-sm">{tiempoRestante(hoy, destacado.desde)}</p>
                </>
              )}
              {situacionDestacada === 'pasado' && (
                <p className="text-white text-base leading-relaxed">Tus tres retornos de Saturno ya han pasado.</p>
              )}
            </section>

            <div className="flex flex-col gap-4">
              {NUMEROS.map(n => <TarjetaRetorno key={n} r={resultado.retornos[n - 1]} natal={resultado.natal} hoy={hoy} destacado={resultado.retornos[n - 1].numero === destacado.numero} />)}
            </div>

            <section className={`${card} p-5 flex flex-col gap-3`}>
              <h2 className={etiqueta}>Cómo se calcula</h2>
              <p className="text-white/80 text-sm leading-relaxed">
                Calculamos dónde estaba Saturno el día que naciste y buscamos, con las posiciones astronómicas reales, cada momento en que vuelve a ese mismo grado. Consideramos que el retorno está activo mientras Saturno está a menos de 7° de su posición natal.
              </p>
              <p className="text-white/80 text-sm leading-relaxed">
                {tresPases
                  ? 'Saturno retrocede unos cuatro meses al año, así que puede pasar por tu grado exacto tres veces: cuando avanza, cuando retrocede y cuando vuelve a avanzar.'
                  : 'Saturno retrocede unos cuatro meses al año, así que a veces pasa por el grado exacto una sola vez y otras tres: cuando avanza, cuando retrocede y cuando vuelve a avanzar.'}
              </p>
              <p className="text-white/50 text-xs leading-relaxed">Sin la hora de nacimiento usamos el mediodía de ese día: las fechas pueden variar uno o dos días.</p>
            </section>

            <Preguntas />

            <Compartir titulo={t('Saturno en {0}', [traducir(resultado.natal.signo)])} texto={TEXTO_RETORNO[destacado.numero]} hashtags={['Semitua', 'Astrologia']} />
            <Link to={rutaDe(resultado.natal.signo)} className={enlaceSecundario}>{t('Más sobre Saturno en {0}', [traducir(resultado.natal.signo)])}</Link>
            <Link to="/carta-natal" className={enlaceSecundario}>Calcular mi carta natal</Link>
          </section>
        )}

        <Signos />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Posiciones reales de Saturno calculadas en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
