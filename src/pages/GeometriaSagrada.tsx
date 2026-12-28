// src/pages/GeometriaSagrada.tsx
// ============================================================
// Semitua — Geometría sagrada
// Índice de diez figuras (cinco planas y los cinco sólidos platónicos) y una ficha por figura (/geometria-sagrada/flor-de-la-vida).
// Las figuras planas se dibujan paso a paso con un deslizador; los sólidos se giran arrastrando. Todo se calcula en el navegador
// (src/lib/geometriaSagrada.ts): sin IA, sin red y sin coste por visita. Cada ficha separa lo que se puede comprobar, lo que dice la
// historia y una pregunta para reflexionar; nunca promete efectos de las formas.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  CATEGORIAS, RUTA_GEOMETRIA, SEO_GEOMETRIA, TEXTO_NOTA, buscar, construirPlana, construirSolido, datosSolido, figuraPorSlug, girarSolido,
  relacionadas, rutaDe, seoDeFigura,
  type Categoria, type Figura, type Plana, type Solido,
} from '../lib/geometriaSagrada'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'geometria-sagrada'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const botonCircular = `w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white text-lg flex items-center justify-center transition hover:border-purple-500/50 ${FOCO}`
const botonSecundario = `px-5 py-3 rounded-2xl bg-[#0d0015] border border-white/15 text-white text-sm font-semibold transition hover:border-purple-500/50 ${FOCO}`

const sinMovimiento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ── Dibujos ─────────────────────────────────────────────────

function DibujoPlano({ plana, paso, etiquetaImg }: { plana: Plana; paso: number; etiquetaImg: string }) {
  const [x, y, w, h] = plana.vista
  const grueso = w / 180
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={etiquetaImg} className="w-full h-auto text-purple-300">
      {plana.elementos.slice(0, paso).map((e, i) => {
        const trazo = { stroke: 'currentColor', strokeWidth: e.fino ? grueso * 0.6 : grueso, strokeOpacity: e.fino ? 0.55 : 1, fill: 'none', strokeLinecap: 'round' as const }
        if (e.t === 'c') return <circle key={i} cx={e.cx} cy={e.cy} r={e.r} {...trazo} />
        if (e.t === 'l') return <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} {...trazo} />
        return <path key={i} d={e.d} {...trazo} />
      })}
    </svg>
  )
}

function DibujoSolido({ solido, ax, ay, etiquetaImg, grueso = 0.012, punto = 0.03 }: { solido: Solido; ax: number; ay: number; etiquetaImg: string; grueso?: number; punto?: number }) {
  const ps = girarSolido(solido, ax, ay)
  const opacidad = (z: number) => 0.3 + 0.7 * ((z + 1) / 2)
  // Las aristas más lejanas se pintan primero
  const aristas = solido.aristas.map(([i, j]) => ({ i, j, z: (ps[i][2] + ps[j][2]) / 2 })).sort((a, b) => a.z - b.z)
  return (
    <svg viewBox="-1.3 -1.3 2.6 2.6" role="img" aria-label={etiquetaImg} className="w-full h-auto text-purple-300">
      {aristas.map(a => (
        <line key={`${a.i}-${a.j}`} x1={ps[a.i][0]} y1={-ps[a.i][1]} x2={ps[a.j][0]} y2={-ps[a.j][1]} stroke="currentColor" strokeWidth={grueso} strokeOpacity={opacidad(a.z)} strokeLinecap="round" />
      ))}
      {ps.map((p, i) => <circle key={i} cx={p[0]} cy={-p[1]} r={punto} fill="currentColor" fillOpacity={opacidad(p[2])} />)}
    </svg>
  )
}

function Miniatura({ f }: { f: Figura }) {
  const plana = useMemo(() => construirPlana(f.slug), [f.slug])
  const solido = useMemo(() => construirSolido(f.slug), [f.slug])
  return (
    <span aria-hidden="true" className="w-14 h-14 shrink-0 block">
      {plana && <DibujoPlano plana={plana} paso={plana.elementos.length} etiquetaImg="" />}
      {solido && <DibujoSolido solido={solido} ax={0.5} ay={0.6} etiquetaImg="" grueso={0.05} punto={0.07} />}
    </span>
  )
}

function Tarjeta({ f }: { f: Figura }) {
  return (
    <Link to={rutaDe(f)} className={`${card} p-4 flex items-center gap-4 transition hover:border-purple-500/50 ${FOCO}`}>
      <Miniatura f={f} />
      <span className="min-w-0 flex flex-col">
        <span className="text-white font-semibold">{f.nombre}</span>
        <span className="text-white/50 text-xs leading-relaxed">{f.palabras}</span>
      </span>
    </Link>
  )
}

// ── Interactivos de cada ficha ───────────────────────────────

function ConstruccionPlana({ plana, nombre }: { plana: Plana; nombre: string }) {
  const total = plana.elementos.length
  const [paso, setPaso] = useState(total)
  return (
    <div className="flex flex-col gap-3">
      <div className={`${card} p-3`}>
        <DibujoPlano plana={plana} paso={paso} etiquetaImg={t('Ilustración geométrica de {0}', [traducir(nombre)])} />
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-white/80 text-sm text-center">{t('Paso {0} de {1}', [paso, total])}</span>
        <input
          type="range" min={1} max={total} step={1} value={paso} onChange={e => setPaso(Number(e.target.value))}
          aria-label={t('Construcción paso a paso')} className={`w-full accent-purple-500 ${FOCO}`}
        />
      </label>
      <div className="flex gap-3 justify-center">
        <button type="button" onClick={() => setPaso(1)} className={botonSecundario}>Empezar de nuevo</button>
        <button type="button" onClick={() => setPaso(total)} className={botonSecundario}>Ver la figura completa</button>
      </div>
    </div>
  )
}

function GiroSolido({ solido, nombre }: { solido: Solido; nombre: string }) {
  const [giro, setGiro] = useState({ ax: 0.5, ay: 0.7 })
  const [auto, setAuto] = useState(() => !sinMovimiento())
  const arrastre = useRef<{ x: number; y: number } | null>(null)
  const datos = useMemo(() => datosSolido(solido), [solido])

  useEffect(() => {
    if (!auto) return
    let id = 0
    const paso = () => {
      if (arrastre.current === null) setGiro(g => ({ ...g, ay: g.ay + 0.008 }))
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [auto])

  const girar = (dax: number, day: number) => setGiro(g => ({ ax: g.ax + dax, ay: g.ay + day }))
  const PASO = 0.3

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`${card} p-3 touch-none cursor-grab select-none`}
        onPointerDown={e => { arrastre.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={e => {
          const a = arrastre.current
          if (a === null) return
          girar((e.clientY - a.y) * 0.01, (e.clientX - a.x) * 0.01)
          arrastre.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => { arrastre.current = null }}
        onPointerCancel={() => { arrastre.current = null }}
      >
        <DibujoSolido solido={solido} ax={giro.ax} ay={giro.ay} etiquetaImg={t('Ilustración geométrica de {0}', [traducir(nombre)])} />
      </div>
      <p className="text-white/50 text-xs text-center">Arrastra el sólido para girarlo.</p>
      <div className="flex gap-3 justify-center items-center">
        <button type="button" className={botonCircular} onClick={() => girar(0, -PASO)} aria-label={t('Girar a la izquierda')}>←</button>
        <button type="button" className={botonCircular} onClick={() => girar(-PASO, 0)} aria-label={t('Girar hacia arriba')}>↑</button>
        <button type="button" className={botonCircular} onClick={() => girar(PASO, 0)} aria-label={t('Girar hacia abajo')}>↓</button>
        <button type="button" className={botonCircular} onClick={() => girar(0, PASO)} aria-label={t('Girar a la derecha')}>→</button>
      </div>
      <div className="flex justify-center">
        <button type="button" aria-pressed={auto} onClick={() => setAuto(a => !a)} className={botonSecundario}>
          {auto ? 'Parar el giro' : 'Girar solo'}
        </button>
      </div>
      <div className={`${card} p-4 text-center flex flex-col gap-1`}>
        <p className="text-white font-semibold">{t('{0} caras · {1} aristas · {2} vértices', [datos.caras, datos.aristas, datos.vertices])}</p>
        <p className="text-white/50 text-xs">Vértices − aristas + caras = 2 en todos los sólidos convexos.</p>
      </div>
    </div>
  )
}

// ── Página ──────────────────────────────────────────────────

export default function GeometriaSagrada() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const ficha = slug === undefined ? null : figuraPorSlug(slug)

  const [consulta, setConsulta] = useState('')
  const [categoria, setCategoria] = useState<Categoria | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && ficha === null) return
    registrarSeo(pathname, ficha === null ? SEO_GEOMETRIA : seoDeFigura(ficha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, ficha]) // eslint-disable-line react-hooks/exhaustive-deps

  const resultados = useMemo(() => buscar(consulta, categoria, traducir), [consulta, categoria])
  const plana = useMemo(() => (ficha ? construirPlana(ficha.slug) : null), [ficha])
  const solido = useMemo(() => (ficha ? construirSolido(ficha.slug) : null), [ficha])

  if (slug !== undefined && ficha === null) return <Navigate to={RUTA_GEOMETRIA} replace />

  // ── Ficha de una figura ─────────────────────────────────────
  if (ficha !== null) {
    const parecidas = relacionadas(ficha)
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Geometría sagrada" rutaAtras={RUTA_GEOMETRIA} />

          <div className="text-center">
            <h1 className="text-white font-bold text-2xl leading-snug">{ficha.nombre}</h1>
            <p className="text-purple-300 text-sm mt-2">{ficha.palabras}</p>
            <p className="text-white/50 text-xs mt-1">{ficha.categoria}</p>
          </div>

          {plana && <ConstruccionPlana key={ficha.slug} plana={plana} nombre={ficha.nombre} />}
          {solido && <GiroSolido key={ficha.slug} solido={solido} nombre={ficha.nombre} />}

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Lo que se puede comprobar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.matematica}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>En la historia y las culturas</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.historia}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Como símbolo para reflexionar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.reflexion}</p>
          </section>

          <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>

          <Compartir titulo={ficha.nombre} texto={ficha.historia} hashtags={['Semitua', 'GeometriaSagrada']} />

          <section className="flex flex-col gap-3">
            <h2 className={etiqueta}>Otras figuras relacionadas</h2>
            {parecidas.map(f => <Tarjeta key={f.slug} f={f} />)}
            <Link to={RUTA_GEOMETRIA} className={`text-purple-300 text-sm underline text-center py-2 ${FOCO}`}>Ver todas las figuras</Link>
          </section>
        </div>
      </PageLayout>
    )
  }

  // ── Índice ──────────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Geometría sagrada" rutaAtras="/universo" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/geometria-sagrada.webp" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Geometría sagrada</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Dibuja paso a paso la flor de la vida, el cubo de Metatrón o la espiral áurea y gira los cinco sólidos platónicos. En cada figura separamos lo que se puede comprobar, lo que cuenta la historia y una pregunta para pensar.
          </p>
        </div>

        <input
          type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
          placeholder="Busca una figura o una idea" className={campo} aria-label="Buscar una figura"
        />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Categorías">
          {[null, ...CATEGORIAS].map(c => (
            <button
              key={c ?? 'todas'} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold border transition ${categoria === c ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/50'} ${FOCO}`}
            >
              {c ?? 'Todas las figuras'}
            </button>
          ))}
        </div>

        <section className="flex flex-col gap-3" aria-live="polite">
          {resultados.map(f => <Tarjeta key={f.slug} f={f} />)}
          {resultados.length === 0 && (
            <p className="text-white/50 text-sm text-center leading-relaxed">No encontramos esa figura. Prueba con otro nombre o con una palabra como «fuego», «espiral» o «círculos».</p>
          )}
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
