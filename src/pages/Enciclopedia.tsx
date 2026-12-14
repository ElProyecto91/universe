// src/pages/Enciclopedia.tsx
// ============================================================
// Semitua — Enciclopedia espiritual
// Tres vistas con la misma página: /enciclopedia (categorías), /enciclopedia/:categoria (fichas)
// y /enciclopedia/:categoria/:slug (una ficha). Son públicas, sin IA y con los textos que ya tiene la
// app (src/lib/enciclopedia.ts), así que no gastan cupo ni dinero.
// ============================================================

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import NoEncontrada from './NoEncontrada'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  CATEGORIAS, SEO_INDICE, buscarFicha, categoriaDe, esCategoria, fichasDe, rutaDeFicha, seoDeCategoria, seoDeFicha, vecinas,
  type CategoriaId, type Ficha,
} from '../lib/enciclopedia'

const HERRAMIENTA = 'enciclopedia'
// Las láminas de runas son negras sobre transparente: se tiñen de morado, como en la herramienta de runas
const FILTRO_RUNA = 'invert(1) sepia(1) saturate(2) hue-rotate(240deg) brightness(1.2)'

function Imagen({ ficha, grande }: { ficha: Ficha; grande?: boolean }) {
  // Si la lámina no carga (o no existe), se pinta el símbolo en su lugar: la ficha nunca queda sin ilustración
  const [fallo, setFallo] = useState(false)
  useEffect(() => { setFallo(false) }, [ficha.slug])
  const lado = grande ? 'w-28 h-28' : 'w-14 h-14'
  const esRuna = ficha.categoria === 'runas'
  if (ficha.imagen && !fallo) {
    return (
      <img
        src={ficha.imagen}
        alt={ficha.titulo}
        loading={grande ? 'eager' : 'lazy'}
        decoding="async"
        className={`${lado} shrink-0 ${esRuna ? 'object-contain p-2' : 'rounded-full object-cover'}`}
        style={esRuna ? { filter: FILTRO_RUNA, opacity: 0.85 } : undefined}
        onError={() => setFallo(true)}
      />
    )
  }
  return (
    <span className={`${lado} shrink-0 flex items-center justify-center ${grande ? 'text-6xl' : 'text-3xl'}`} aria-hidden="true">
      {ficha.simbolo ?? categoriaDe(ficha.categoria).icono}
    </span>
  )
}

function Cabecera({ titulo, rutaAtras }: { titulo: string; rutaAtras: string }) {
  const navigate = useNavigate()
  return (
    <div className="flex items-center">
      <button onClick={() => navigate(rutaAtras)} className="text-purple-300 text-sm py-2 pr-3">← Volver</button>
      <div className="flex-1 text-center pr-10">
        <p className="text-white font-semibold text-sm">{titulo}</p>
      </div>
    </div>
  )
}

// ── /enciclopedia ────────────────────────────────────────────

function Indice() {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col gap-6">
      <Cabecera titulo="Enciclopedia espiritual" rutaAtras="/tradiciones" />
      <h1 className="text-white font-bold text-2xl text-center leading-snug">Enciclopedia espiritual</h1>
      <p className="text-white/80 text-sm leading-relaxed text-center">
        Qué significa cada cristal, chakra, runa y letra del Ogham, explicado con calma y desde la tradición.
      </p>
      <div className="flex flex-col gap-3">
        {CATEGORIAS.map(c => (
          <button
            key={c.id}
            onClick={() => navigate(`/enciclopedia/${c.id}`)}
            className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 text-left flex items-center gap-4 hover:border-purple-500/50 transition"
          >
            <span className="text-4xl w-12 text-center shrink-0" aria-hidden="true">{c.icono}</span>
            <span className="flex-1">
              <span className="block text-white font-semibold">{c.nombre}</span>
              <span className="block text-white/50 text-xs mt-1 leading-relaxed">{c.descripcion}</span>
            </span>
          </button>
        ))}
      </div>
      <Aviso />
    </div>
  )
}

// ── /enciclopedia/:categoria ─────────────────────────────────

function ListaCategoria({ id }: { id: CategoriaId }) {
  const navigate = useNavigate()
  const cat = categoriaDe(id)
  return (
    <div className="flex flex-col gap-6">
      <Cabecera titulo="Enciclopedia espiritual" rutaAtras="/enciclopedia" />
      <div className="text-center">
        <span className="text-4xl" aria-hidden="true">{cat.icono}</span>
        <h1 className="text-white font-bold text-2xl mt-2">{cat.nombre}</h1>
        <p className="text-white/50 text-sm mt-2 leading-relaxed">{cat.descripcion}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {fichasDe(id).map(f => (
          <li key={f.slug}>
            <button
              onClick={() => navigate(rutaDeFicha(f))}
              className="w-full bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left flex items-center gap-4 hover:border-purple-500/50 transition"
            >
              <Imagen ficha={f} />
              <span className="flex-1 min-w-0">
                <span className="block text-white font-semibold text-sm">{f.titulo}</span>
                {f.subtitulo && <span className="block text-purple-300 text-xs mt-0.5">{f.subtitulo}</span>}
                <span className="block text-white/50 text-xs mt-1">{f.palabrasClave}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Aviso />
    </div>
  )
}

// ── /enciclopedia/:categoria/:slug ───────────────────────────

function FichaDetalle({ ficha }: { ficha: Ficha }) {
  const navigate = useNavigate()
  const cat = categoriaDe(ficha.categoria)
  const { anterior, siguiente } = vecinas(ficha)
  return (
    <div className="flex flex-col gap-6">
      <Cabecera titulo={cat.nombre} rutaAtras={`/enciclopedia/${ficha.categoria}`} />

      <div className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 text-center flex flex-col items-center gap-3">
        <Imagen ficha={ficha} grande />
        <h1 className="text-white font-bold text-2xl">{ficha.titulo}</h1>
        {ficha.subtitulo && <p className="text-purple-300 text-sm">{ficha.subtitulo}</p>}
        <p className="text-white/50 text-xs leading-relaxed">{ficha.palabrasClave}</p>
      </div>

      {ficha.secciones.map((s, i) => (
        <section key={i} className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">{s.titulo}</h2>
          {s.texto && <p className="text-white/80 text-sm leading-relaxed">{s.texto}</p>}
          {s.lista && (
            <ul className="flex flex-col gap-2">
              {s.lista.map((x, j) => <li key={j} className="text-white/80 text-sm leading-relaxed">{x}</li>)}
            </ul>
          )}
          {s.items && s.items.map((it, j) => (
            <div key={j} className={j > 0 ? 'border-t border-white/15 pt-3' : ''}>
              <p className="text-white text-sm font-semibold">{it.titulo}</p>
              <p className="text-white/80 text-sm leading-relaxed mt-1">{it.texto}</p>
            </div>
          ))}
        </section>
      ))}

      <button
        onClick={() => navigate(cat.herramienta)}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition"
      >
        {cat.llamada}
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => navigate(rutaDeFicha(anterior))} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition">
          <span className="block text-white/50 text-xs">← Anterior</span>
          <span className="block text-white text-sm font-semibold mt-1 truncate">{anterior.titulo}</span>
        </button>
        <button onClick={() => navigate(rutaDeFicha(siguiente))} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-right hover:border-purple-500/50 transition">
          <span className="block text-white/50 text-xs">Siguiente →</span>
          <span className="block text-white text-sm font-semibold mt-1 truncate">{siguiente.titulo}</span>
        </button>
      </div>

      <Aviso />
    </div>
  )
}

function Aviso() {
  return (
    <p className="text-white/50 text-xs leading-relaxed text-center">
      Contenido de simbolismo y tradición para la reflexión personal. No es consejo médico ni una predicción.
    </p>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function Enciclopedia() {
  const { categoria, slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const cat = esCategoria(categoria) ? categoria : undefined
  const ficha = cat && slug ? buscarFicha(cat, slug) : undefined
  const existe = !categoria || (!!cat && (!slug || !!ficha))

  useEffect(() => {
    if (!existe) return
    if (ficha) registrarSeo(pathname, seoDeFicha(ficha))
    else if (cat) registrarSeo(pathname, seoDeCategoria(cat))
    else registrarSeo(pathname, SEO_INDICE)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, existe, ficha, cat])

  useEffect(() => {
    if (!userPlan.cargando && existe) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando, pathname])

  if (!existe) return <NoEncontrada />

  return (
    <PageLayout>
      {ficha ? <FichaDetalle ficha={ficha} /> : cat ? <ListaCategoria id={cat} /> : <Indice />}
    </PageLayout>
  )
}
