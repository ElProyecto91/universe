// src/pages/CompatibilidadSignos.tsx
// Compatibilidad de signos solares, sin IA y gratis.
//   /compatibilidad-signos            elige tu signo → lista de 12 combinaciones + cuadrícula 12×12
//   /compatibilidad-signos/aries-leo  ficha de un par (78 en total): aspecto, elementos, modalidades y qué aporta cada signo
//
// Todo sale de la geometría del zodiaco (lib/compatibilidadSignos.ts). Es reflexión, no predicción.

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import NoEncontrada from './NoEncontrada'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { localeActual, t, traducir } from '../i18n/motor'
import FotoTradicion from '../components/FotoTradicion'
import {
  ASPECTOS, FECHAS_SIGNO, GLIFOS, NATURALEZA_ETIQUETA, REGENTE, RUTA_SIGNOS, SEO_INDICE_SIGNOS, SIGNOS, TEXTO_SIGNO,
  distancia, elementoDe, leerSigno, modalidadDe, parDeSlug, relacionDe, rutaDePar, seoDePar, slugDePar, textoElementos, textoModalidades,
  type Naturaleza, type Signo,
} from '../lib/compatibilidadSignos'

const HERRAMIENTA = 'compatibilidad-signos'

const tarjeta = 'bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3'

/** Color del texto según la naturaleza del aspecto. Siempre acompañado de texto: el color no es el único aviso. */
const COLOR_TEXTO: Record<Naturaleza, string> = {
  fluye: 'text-purple-300',
  reta: 'text-[#C8980A]',
  neutro: 'text-white/50',
  espejo: 'text-white',
}
const COLOR_CELDA: Record<Naturaleza, string> = {
  fluye: 'text-purple-300 bg-purple-500/20',
  reta: 'text-[#C8980A] bg-[#C8980A]/15',
  neutro: 'text-white/50 bg-white/10',
  espejo: 'text-white bg-white/25',
}
const NATURALEZAS: Naturaleza[] = ['fluye', 'reta', 'neutro', 'espejo']

function fechaCorta(mes: number, dia: number, locale: string): string {
  return new Date(Date.UTC(2001, mes - 1, dia)).toLocaleDateString(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' })
}

/** «21 mar – 19 abr», en el idioma de la persona. */
function rangoFechas(s: Signo, locale: string): string {
  const [[m1, d1], [m2, d2]] = FECHAS_SIGNO[s]
  return `${fechaCorta(m1, d1, locale)} – ${fechaCorta(m2, d2, locale)}`
}

const Glifo = ({ s, className = '' }: { s: Signo; className?: string }) => (
  <span className={`text-purple-300 ${className}`} aria-hidden="true" translate="no">{GLIFOS[s]}</span>
)

// ── Piezas comunes ───────────────────────────────────────────

function Explicacion() {
  return (
    <section className={tarjeta}>
      <h2 className="text-white font-semibold">Qué compara esta lectura</h2>
      <p className="text-white/80 text-sm leading-relaxed">Compara solo el signo solar de cada persona, es decir, dónde estaba el Sol cuando nació. Es la forma más sencilla de la astrología de pareja y también la más limitada: una sinastría completa compara los diez planetas de dos cartas natales, con su hora y su lugar de nacimiento.</p>
      <h2 className="text-white font-semibold mt-2">Cómo se calcula</h2>
      <p className="text-white/80 text-sm leading-relaxed">No hay puntuaciones ni porcentajes. La lectura sale de tres relaciones del zodiaco: el aspecto entre los dos signos (su distancia en pasos de 30°), sus elementos y sus modalidades. Las fechas de cada signo pueden variar un día según el año; si naciste en el límite entre dos signos, comprueba el tuyo con tu carta natal.</p>
      <h2 className="text-white font-semibold mt-2">Para qué sirve</h2>
      <p className="text-white/80 text-sm leading-relaxed">Para reflexionar y conversar, no para decidir si una relación funcionará. Dos personas de cualquier combinación de signos pueden entenderse bien o mal: lo que cuenta es lo que hacen con lo que sienten.</p>
    </section>
  )
}

function CtaCartaNatal() {
  return (
    <Link to="/carta-natal" className="block w-full text-center bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition">
      Calcular mi carta natal
    </Link>
  )
}

// ── /compatibilidad-signos ───────────────────────────────────

function Cuadricula() {
  return (
    <section className={tarjeta}>
      <h2 className="text-white font-semibold">Los 78 pares de un vistazo</h2>
      <p className="text-white/50 text-xs leading-relaxed">Cada casilla muestra el aspecto entre dos signos, en grados. Toca una para ver la ficha de la pareja.</p>
      <p className="text-white/50 text-xs leading-relaxed">Desliza hacia los lados para ver todos los signos.</p>
      <div className="overflow-x-auto -mx-2 px-2 pb-1">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              <td className="w-9" />
              {SIGNOS.map(s => <th key={s} scope="col" className="w-9 h-9 text-lg font-normal text-purple-300" aria-label={s}><span translate="no">{GLIFOS[s]}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {SIGNOS.map(fila => (
              <tr key={fila}>
                <th scope="row" className="sticky left-0 z-10 bg-[#0d0015] shadow-[4px_0_0_#0d0015] w-9 h-9 text-lg font-normal text-purple-300" aria-label={fila}><span translate="no">{GLIFOS[fila]}</span></th>
                {SIGNOS.map(col => {
                  const asp = ASPECTOS[distancia(fila, col)]
                  return (
                    <td key={col}>
                      <Link to={rutaDePar(fila, col)} aria-label={t('{0} y {1}', [traducir(fila), traducir(col)])}
                        className={`flex items-center justify-center w-9 h-9 rounded-lg text-[11px] font-semibold ${COLOR_CELDA[asp.naturaleza]}`}>
                        {asp.grados}°
                      </Link>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {NATURALEZAS.map(n => (
          <li key={n} className="flex items-center gap-2 text-xs">
            <span className={`inline-block w-3 h-3 rounded ${COLOR_CELDA[n].split(' ')[1]}`} aria-hidden="true" />
            <span className={COLOR_TEXTO[n]}>{NATURALEZA_ETIQUETA[n]}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Indice() {
  const [elegido, setElegido] = useState<Signo | null>(() => {
    try { return leerSigno(localStorage.getItem('signo')) } catch { return null }
  })

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Compatibilidad de signos" rutaAtras="/tradiciones" />

      <FotoTradicion foto="/fotos/compatibilidad-signos.webp" />
      <div className="text-center">
        <h1 className="text-white font-bold text-2xl leading-snug">Compatibilidad de signos</h1>
        <p className="text-white/80 text-sm leading-relaxed mt-2">Elige un signo y mira cómo se relaciona con los otros once: el aspecto, los elementos y las modalidades de cada pareja.</p>
      </div>

      <section className={tarjeta}>
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Elige un signo</h2>
        <div className="grid grid-cols-3 gap-2">
          {SIGNOS.map(s => (
            <button key={s} type="button" aria-pressed={elegido === s} onClick={() => setElegido(s)}
              className={`rounded-2xl border px-2 py-3 flex flex-col items-center gap-1 ${elegido === s ? 'border-purple-500/50 bg-purple-500/20' : 'border-white/15 active:bg-white/10'}`}>
              <Glifo s={s} className="text-2xl" />
              <span className="text-white text-sm">{s}</span>
            </button>
          ))}
        </div>
      </section>

      {elegido && (
        <section className={tarjeta}>
          <h2 className="text-white font-semibold flex flex-wrap gap-x-1.5"><span>{elegido}</span><span>con cada signo</span></h2>
          <ul className="flex flex-col gap-2">
            {SIGNOS.map(otro => {
              const asp = ASPECTOS[distancia(elegido, otro)]
              return (
                <li key={otro}>
                  <Link to={rutaDePar(elegido, otro)} className="flex items-center gap-3 border border-white/15 rounded-2xl px-4 py-3 active:bg-white/10">
                    <Glifo s={otro} className="text-2xl w-8 text-center shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-white">{otro}</span>
                      <span className={`block text-xs ${COLOR_TEXTO[asp.naturaleza]}`}><span>{asp.nombre}</span><span translate="no"> · {asp.grados}°</span></span>
                    </span>
                    <span className="text-white/50 shrink-0" aria-hidden="true">›</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <Cuadricula />
      <Explicacion />
      <CtaCartaNatal />
    </div>
  )
}

// ── /compatibilidad-signos/:par ──────────────────────────────

function TarjetaSigno({ s }: { s: Signo }) {
  const locale = localeActual()
  return (
    <section className={tarjeta}>
      <div className="flex items-center gap-4">
        <Glifo s={s} className="text-5xl" />
        <div>
          <h3 className="text-white text-xl font-bold">{s}</h3>
          <p className="text-white/50 text-xs" translate="no">{rangoFechas(s, locale)}</p>
          <p className="text-sm"><span className="text-purple-300">{elementoDe(s)}</span> <span className="text-white/50">·</span> <span className="text-purple-300">{modalidadDe(s)}</span></p>
          <p className="text-sm"><span className="text-white/50">Regente</span> <span className="text-purple-300">{REGENTE[s]}</span></p>
        </div>
      </div>
      <p className="text-white/80 text-sm leading-relaxed">{TEXTO_SIGNO[s]}</p>
    </section>
  )
}

function OtrasCombinaciones({ s, excluir }: { s: Signo; excluir: Signo[] }) {
  const otros = SIGNOS.filter(x => !excluir.includes(x))
  return (
    <section className={tarjeta}>
      <h2 className="text-white font-semibold">{t('Otras combinaciones de {0}', [traducir(s)])}</h2>
      <div className="flex flex-wrap gap-2">
        {otros.map(o => (
          <Link key={o} to={rutaDePar(s, o)} className="px-4 py-2 rounded-full border border-white/15 text-white text-sm active:bg-white/10">
            <Glifo s={o} className="mr-1" />{o}
          </Link>
        ))}
      </div>
    </section>
  )
}

function VistaPar({ a, b }: { a: Signo; b: Signo }) {
  const rel = relacionDe(a, b)
  const asp = rel.aspecto
  const mismo = a === b
  // Fuera del JSX: el extractor de idiomas no mira dentro de atributos como `texto=`
  const textoCompartir = t('{0} y {1}: {2} ({3}°).', [traducir(a), traducir(b), traducir(asp.nombre), asp.grados])

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Compatibilidad de signos" rutaAtras={RUTA_SIGNOS} />

      <div className="text-center">
        <p className="text-5xl" aria-hidden="true" translate="no"><span className="text-purple-300">{GLIFOS[a]}</span><span className="text-white/50 text-3xl mx-3">+</span><span className="text-purple-300">{GLIFOS[b]}</span></p>
        <h1 className="text-white font-bold text-2xl mt-3">{t('{0} y {1}', [traducir(a), traducir(b)])}</h1>
        <p className="text-white/50 text-sm mt-1">Compatibilidad de signos solares</p>
      </div>

      <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 flex flex-col gap-3">
        <p className={`text-xs tracking-widest uppercase ${COLOR_TEXTO[asp.naturaleza]}`}>{NATURALEZA_ETIQUETA[asp.naturaleza]}</p>
        <div className="flex items-baseline gap-3">
          <span className={`text-4xl font-bold ${COLOR_TEXTO[asp.naturaleza]}`} translate="no">{asp.grados}°</span>
          <h2 className="text-white text-2xl font-bold">{asp.nombre}</h2>
        </div>
        <p className="text-white/80 text-sm leading-relaxed">{asp.texto}</p>
      </section>

      <section className={tarjeta}>
        <h2 className="text-white font-semibold">Los elementos</h2>
        <p className="text-sm"><span className="text-purple-300">{rel.elementos[0]}</span> <span className="text-white/50">·</span> <span className="text-purple-300">{rel.elementos[1]}</span></p>
        <p className="text-white/80 text-sm leading-relaxed">{textoElementos(a, b)}</p>
        <h2 className="text-white font-semibold mt-2">Las modalidades</h2>
        <p className="text-sm"><span className="text-purple-300">{rel.modalidades[0]}</span> <span className="text-white/50">·</span> <span className="text-purple-300">{rel.modalidades[1]}</span></p>
        <p className="text-white/80 text-sm leading-relaxed">{textoModalidades(a, b)}</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Qué aporta cada signo</h2>
        <TarjetaSigno s={a} />
        {!mismo && <TarjetaSigno s={b} />}
      </section>

      <OtrasCombinaciones s={a} excluir={[mismo ? a : b]} />
      {!mismo && <OtrasCombinaciones s={b} excluir={[a]} />}

      <Compartir
        titulo="Compatibilidad de signos"
        texto={textoCompartir}
        hashtags={['Compatibilidad', 'Semitua', 'Astrología']}
      />

      <p className="text-white/50 text-xs leading-relaxed text-center">Es una lectura simbólica para reflexionar sobre la relación: no dice si dos personas se llevarán bien o mal.</p>

      <Explicacion />
      <CtaCartaNatal />
    </div>
  )
}

// ── Ruta ─────────────────────────────────────────────────────

export default function CompatibilidadSignos() {
  const { par: slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const par = useMemo(() => (slug ? parDeSlug(slug) : null), [slug])

  useEffect(() => {
    if (slug && !par) return
    if (par && slug !== slugDePar(par[0], par[1])) return
    registrarSeo(pathname, par ? seoDePar(par[0], par[1]) : SEO_INDICE_SIGNOS)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, par])

  useEffect(() => {
    if (!userPlan.cargando && (!slug || par)) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando, pathname])

  if (slug && !par) return <NoEncontrada />
  // «leo-aries» → «aries-leo»: una sola dirección por pareja
  if (par && slug !== slugDePar(par[0], par[1])) return <Navigate to={rutaDePar(par[0], par[1])} replace />
  return <PageLayout>{par ? <VistaPar a={par[0]} b={par[1]} /> : <Indice />}</PageLayout>
}
