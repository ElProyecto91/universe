// src/pages/Mitologias.tsx
// ============================================================
// Semitua — Atlas de mitologías
// Buscador de figuras de las mitologías griega, nórdica, egipcia e hindú y una ficha por figura (/mitologias/atenea) que separa lo que
// cuentan las fuentes de una pregunta para reflexionar. Datos propios (src/lib/mitologias.ts): sin IA, sin red y sin coste por visita.
// Los mitos cambian según la fuente y la época, y algunos siguen siendo religión viva: se cuentan con respeto, nunca como predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  PANTEONES, RUTA_MITOLOGIAS, SEO_MITOLOGIAS, TEXTO_NOTA, buscar, figuraPorSlug, relacionadas, rutaDe, seoDeFigura,
  type Figura, type Panteon,
} from '../lib/mitologias'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'mitologias'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function Tarjeta({ s }: { s: Figura }) {
  return (
    <Link to={rutaDe(s)} className={`${card} p-4 flex items-center gap-4 transition hover:border-purple-500/50 ${FOCO}`}>
      <span aria-hidden="true" className="text-3xl leading-none w-10 text-center shrink-0">{s.icono}</span>
      <span className="min-w-0 flex flex-col">
        <span className="text-white font-semibold">{s.nombre}</span>
        <span className="text-white/50 text-xs leading-relaxed">{s.palabras}</span>
      </span>
    </Link>
  )
}

export default function Mitologias() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const ficha = slug === undefined ? null : figuraPorSlug(slug)

  const [consulta, setConsulta] = useState('')
  const [categoria, setCategoria] = useState<Panteon | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && ficha === null) return
    registrarSeo(pathname, ficha === null ? SEO_MITOLOGIAS : seoDeFigura(ficha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, ficha]) // eslint-disable-line react-hooks/exhaustive-deps

  const resultados = useMemo(() => buscar(consulta, categoria, traducir), [consulta, categoria])

  if (slug !== undefined && ficha === null) return <Navigate to={RUTA_MITOLOGIAS} replace />

  // ── Ficha de una figura ─────────────────────────────────────
  if (ficha !== null) {
    const parecidos = relacionadas(ficha)
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Atlas de mitologías" rutaAtras={RUTA_MITOLOGIAS} />

          <div className="text-center">
            <p aria-hidden="true" className="text-6xl leading-none mb-3">{ficha.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{ficha.nombre}</h1>
            <p className="text-purple-300 text-sm mt-2">{ficha.palabras}</p>
            <p className="text-white/50 text-xs mt-1">{ficha.panteon}</p>
          </div>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Lo que cuentan las fuentes</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.relato}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Como figura para reflexionar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.reflexion}</p>
          </section>

          <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>

          <Compartir titulo={ficha.nombre} texto={ficha.relato} hashtags={['Semitua', 'Mitologia']} />

          <section className="flex flex-col gap-3">
            <h2 className={etiqueta}>Otras figuras de esta tradición</h2>
            {parecidos.map(s => <Tarjeta key={s.slug} s={s} />)}
            <Link to={RUTA_MITOLOGIAS} className={`text-purple-300 text-sm underline text-center py-2 ${FOCO}`}>Ver todas las figuras</Link>
          </section>
        </div>
      </PageLayout>
    )
  }

  // ── Buscador ────────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Atlas de mitologías" rutaAtras="/universo" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/mitologias.webp" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Atlas de mitologías</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Quiénes son los dioses y las figuras de las mitologías griega, nórdica, egipcia e hindú según sus fuentes, y una pregunta para pensar en cada una. Es una guía para reflexionar, no una creencia que debas adoptar.
          </p>
        </div>

        <input
          type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
          placeholder="Busca un dios, una diosa o una idea" className={campo} aria-label="Buscar una figura"
        />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Tradiciones">
          {[null, ...PANTEONES].map(c => (
            <button
              key={c ?? 'todos'} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold border transition ${categoria === c ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/50'} ${FOCO}`}
            >
              {c ?? 'Todas las tradiciones'}
            </button>
          ))}
        </div>

        <section className="flex flex-col gap-3" aria-live="polite">
          {resultados.map(s => <Tarjeta key={s.slug} s={s} />)}
          {resultados.length === 0 && (
            <p className="text-white/50 text-sm text-center leading-relaxed">No encontramos esa figura. Prueba con otro nombre o con una palabra como «sol», «sabiduría» o «protección».</p>
          )}
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
