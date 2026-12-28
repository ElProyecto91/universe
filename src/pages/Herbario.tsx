// src/pages/Herbario.tsx
// ============================================================
// Semitua — Herbario tradicional
// Buscador de doce plantas y una ficha por planta (/herbario/romero) que separa la historia y el folclore de una pregunta para reflexionar.
// Datos propios (src/lib/herbario.ts): sin IA, sin red y sin coste por visita. Es folclore e historia, nunca medicina ni predicción:
// las plantas que pueden hacer daño llevan su aviso.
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
  CATEGORIAS, RUTA_HERBARIO, SEO_HERBARIO, TEXTO_NOTA, buscar, plantaPorSlug, relacionadas, rutaDe, seoDePlanta,
  type Categoria, type Planta,
} from '../lib/herbario'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'herbario'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function Tarjeta({ s }: { s: Planta }) {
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

export default function Herbario() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const ficha = slug === undefined ? null : plantaPorSlug(slug)

  const [consulta, setConsulta] = useState('')
  const [categoria, setCategoria] = useState<Categoria | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && ficha === null) return
    registrarSeo(pathname, ficha === null ? SEO_HERBARIO : seoDePlanta(ficha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, ficha]) // eslint-disable-line react-hooks/exhaustive-deps

  const resultados = useMemo(() => buscar(consulta, categoria, traducir), [consulta, categoria])

  if (slug !== undefined && ficha === null) return <Navigate to={RUTA_HERBARIO} replace />

  // ── Ficha de una planta ─────────────────────────────────────
  if (ficha !== null) {
    const parecidos = relacionadas(ficha)
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Herbario tradicional" rutaAtras={RUTA_HERBARIO} />

          <div className="text-center">
            <p aria-hidden="true" className="text-6xl leading-none mb-3">{ficha.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{ficha.nombre}</h1>
            <p className="text-white/50 text-xs italic mt-1">{ficha.cientifico}</p>
            <p className="text-purple-300 text-sm mt-2">{ficha.palabras}</p>
            <p className="text-white/50 text-xs mt-1">{ficha.categoria}</p>
          </div>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>En la historia y el folclore</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.tradicion}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Como planta para reflexionar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.reflexion}</p>
          </section>

          {ficha.cuidado && (
            <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-2`}>
              <h2 className={etiqueta}>Precaución</h2>
              <p className="text-white/80 text-sm leading-relaxed">{ficha.cuidado}</p>
            </section>
          )}

          <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>

          <Compartir titulo={ficha.nombre} texto={ficha.tradicion} hashtags={['Semitua', 'Herbario']} />

          <section className="flex flex-col gap-3">
            <h2 className={etiqueta}>Otras plantas parecidas</h2>
            {parecidos.map(s => <Tarjeta key={s.slug} s={s} />)}
            <Link to={RUTA_HERBARIO} className={`text-purple-300 text-sm underline text-center py-2 ${FOCO}`}>Ver todas las plantas</Link>
          </section>
        </div>
      </PageLayout>
    )
  }

  // ── Buscador ────────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Herbario tradicional" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/herbario.webp" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Herbario tradicional</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Qué han contado las tradiciones de doce plantas —lavanda, romero, laurel, ruda, muérdago…— y una pregunta para pensar en cada una. Es historia y folclore, no medicina.
          </p>
        </div>

        <input
          type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
          placeholder="Busca una planta o una idea" className={campo} aria-label="Buscar una planta"
        />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Categorías">
          {[null, ...CATEGORIAS].map(c => (
            <button
              key={c ?? 'todos'} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold border transition ${categoria === c ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/50'} ${FOCO}`}
            >
              {c ?? 'Todas las plantas'}
            </button>
          ))}
        </div>

        <section className="flex flex-col gap-3" aria-live="polite">
          {resultados.map(s => <Tarjeta key={s.slug} s={s} />)}
          {resultados.length === 0 && (
            <p className="text-white/50 text-sm text-center leading-relaxed">No encontramos esa planta. Prueba con otra palabra, como «fiesta», «calma» o «protección».</p>
          )}
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
