// src/pages/TarotMarsella.tsx
// ============================================================
// Semitua — Tarot de Marsella
// /tarot-marsella (tirada de una o tres cartas + las 78 cartas) y /tarot-marsella/:carta (una ficha).
// Es pública, sin IA y con datos propios (src/lib/marsella.ts), así que no gasta cupo ni dinero.
// Las imágenes son la baraja de Jean Dodal (Lyon, hacia 1701–1715), de dominio público. El significado
// es simbólico: reflexión, nunca predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import NoEncontrada from './NoEncontrada'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { t, traducir } from '../i18n/motor'
import { PALOS_INFO } from '../lib/motores/taro78'
import {
  DORSO, LAMINA, RUTA_MARSELLA, SEO_INDICE_MARSELLA, buscarCarta, grupos, rutaDeCarta, sacar, seoDeCarta, vecinas,
  type CartaMarsella,
} from '../lib/marsella'

const HERRAMIENTA = 'tarot-marsella'

const POSICIONES = ['Lo que traes', 'Lo que está en juego', 'Lo que puedes hacer'] as const

function Aviso() {
  return (
    <p className="text-white/50 text-xs leading-relaxed text-center">
      Interpretación simbólica de la tradición, para la reflexión personal. No es una predicción.
    </p>
  )
}

function Creditos() {
  return (
    <p className="text-white/50 text-xs leading-relaxed text-center">
      Imágenes: baraja de Jean Dodal (Lyon, hacia 1701–1715), Biblioteca Nacional de Francia (Gallica). Dominio público, a través de Wikimedia Commons.
    </p>
  )
}

/** La lámina de una carta. Reserva su hueco para que la página no salte al cargar. */
function Lamina({ carta, className = '', prioridad = false }: { carta: CartaMarsella; className?: string; prioridad?: boolean }) {
  return (
    <img
      src={carta.imagen}
      alt={carta.nombre}
      width={LAMINA.ancho}
      height={LAMINA.alto}
      loading={prioridad ? 'eager' : 'lazy'}
      className={`w-full h-auto rounded-xl border border-white/15 ${className}`}
    />
  )
}

/** Lo que dice la carta: el mensaje de los mayores, y para las menores el palo y su ámbito. */
function Reflexion({ carta }: { carta: CartaMarsella }) {
  if (carta.arcano === 'mayor') {
    return <p className="text-white/80 text-sm leading-relaxed">{carta.mensaje}</p>
  }
  const info = PALOS_INFO[carta.palo!]
  const ambito = t('Es una carta del palo de {0}, que se asocia con: {1}.', [traducir(info.nombre), traducir(info.area)])
  return (
    <div className="flex flex-col gap-2">
      <p className="text-white/80 text-sm leading-relaxed">{ambito}</p>
      <p className="text-white/80 text-sm leading-relaxed">Pregúntate qué relación tienen estas palabras clave con lo que vives ahora en esa área.</p>
    </div>
  )
}

function Etiqueta({ carta }: { carta: CartaMarsella }) {
  const texto = carta.arcano === 'mayor'
    ? t('Arcano mayor número {0}', [carta.numero])
    : t('Palo de {0} · Elemento {1}', [traducir(PALOS_INFO[carta.palo!].nombre), traducir(PALOS_INFO[carta.palo!].elemento)])
  return <span className="text-purple-300 text-xs tracking-widest uppercase">{texto}</span>
}

// ── /tarot-marsella ──────────────────────────────────────────

function Tirada() {
  const [cartas, setCartas] = useState<CartaMarsella[]>([])

  const tirar = (n: number) => setCartas(sacar(n))

  return (
    <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-4">
      <h2 className="text-purple-300 text-xs tracking-widest uppercase">Tu tirada</h2>

      {cartas.length === 0 ? (
        <>
          <div className="flex justify-center">
            <img src={DORSO} alt="Dorso de una carta del Tarot de Marsella" width={LAMINA.ancho} height={LAMINA.alto} className="w-32 h-auto rounded-xl border border-white/15" />
          </div>
          <p className="text-white/80 text-sm leading-relaxed text-center">
            Respira, piensa en lo que quieres mirar con calma y elige cuántas cartas sacar.
          </p>
        </>
      ) : (
        <div className="flex flex-col gap-5">
          <div className={cartas.length === 1 ? 'flex justify-center' : 'grid grid-cols-3 gap-3'}>
            {cartas.map((c, i) => (
              <div key={c.id} className={cartas.length === 1 ? 'w-40' : 'flex flex-col gap-2'}>
                <Lamina carta={c} prioridad />
                {cartas.length === 3 && <p className="text-white/80 text-xs text-center leading-snug">{POSICIONES[i]}</p>}
              </div>
            ))}
          </div>
          {cartas.map((c, i) => (
            <div key={c.id} className="border-t border-white/15 pt-4 flex flex-col gap-2">
              {cartas.length === 3 && <p className="text-purple-300 text-xs tracking-widest uppercase">{POSICIONES[i]}</p>}
              <Link to={rutaDeCarta(c)} className="text-white font-semibold text-lg hover:text-purple-300 transition">{c.nombre}</Link>
              <p className="text-white/50 text-xs">{c.original}</p>
              <p className="text-white/80 text-sm leading-relaxed">{c.keywords}</p>
              <Reflexion carta={c} />
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => tirar(1)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-3 rounded-full hover:opacity-90 transition">
          Una carta
        </button>
        <button onClick={() => tirar(3)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-3 rounded-full hover:opacity-90 transition">
          Tres cartas
        </button>
      </div>
    </section>
  )
}

function Indice() {
  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Tarot de Marsella" rutaAtras="/tradiciones" />
      <h1 className="text-white font-bold text-2xl text-center leading-snug">Tarot de Marsella</h1>
      <p className="text-white/80 text-sm leading-relaxed text-center">
        La baraja de tarot más clásica: 22 arcanos mayores y 56 menores en cuatro palos. Saca una carta o una tirada de tres y consulta las 78 con su significado para reflexionar.
      </p>

      <Tirada />

      {grupos().map(g => (
        <section key={g.id} className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">{g.titulo}</h2>
          <div className="grid grid-cols-4 gap-2">
            {g.cartas.map(c => (
              <Link key={c.id} to={rutaDeCarta(c)} title={c.nombre} className="block hover:opacity-80 transition">
                <img
                  src={`/marsella/p/${c.id}.webp`}
                  alt={c.nombre}
                  width={LAMINA.ancho / 2}
                  height={LAMINA.alto / 2}
                  loading="lazy"
                  className="w-full h-auto rounded-lg border border-white/15"
                />
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Sobre esta baraja</h2>
        <p className="text-white/80 text-sm leading-relaxed">
          Es la baraja de Jean Dodal, naipero de Lyon, impresa hacia 1701–1715 y conservada en la Biblioteca Nacional de Francia. Pertenece a la familia de barajas que hoy llamamos Tarot de Marsella.
        </p>
        <p className="text-white/80 text-sm leading-relaxed">
          Las cartas numeradas de los palos no llevan escenas, solo los símbolos repetidos, y tradicionalmente se leen por su número y su palo. Los significados que ves aquí son los de la tradición moderna, no los de la baraja de 1700.
        </p>
      </section>

      <Creditos />
      <Aviso />
    </div>
  )
}

// ── /tarot-marsella/:carta ───────────────────────────────────

function Detalle({ carta }: { carta: CartaMarsella }) {
  const navigate = useNavigate()
  const { anterior, siguiente } = vecinas(carta)
  const numerada = carta.arcano === 'menor' && /^\d+$/.test(carta.numero) && carta.numero !== '1'
  const textoCompartir = `${t(carta.nombre)} (${carta.original}). ${t(carta.keywords)}`

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo={t('Tarot de Marsella')} rutaAtras={RUTA_MARSELLA} />

      <div className="flex flex-col items-center gap-3">
        <div className="w-48"><Lamina carta={carta} prioridad /></div>
        <Etiqueta carta={carta} />
        <h1 className="text-white font-bold text-2xl text-center leading-snug">{carta.nombre}</h1>
        <p className="text-white/50 text-sm text-center">{carta.original}</p>
      </div>

      <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-2">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Palabras clave</h2>
        <p className="text-white text-base leading-relaxed">{carta.keywords}</p>
      </section>

      <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-2">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Para reflexionar</h2>
        <Reflexion carta={carta} />
      </section>

      {numerada && (
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-2">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Cómo se lee en el Marsella</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            En el Tarot de Marsella las cartas numeradas no tienen escena: solo muestran los símbolos del palo repetidos tantas veces como indica el número. Por eso tradicionalmente se leen por su número y su palo.
          </p>
        </section>
      )}

      <Compartir titulo={t('{0} en el Tarot de Marsella', [carta.nombre])} texto={textoCompartir} hashtags={['TarotDeMarsella', 'Semitua']} />

      <button
        onClick={() => navigate(RUTA_MARSELLA)}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition"
      >
        Sacar una carta
      </button>

      <div className="grid grid-cols-2 gap-3">
        <Link to={rutaDeCarta(anterior)} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition">
          <span className="block text-white/50 text-xs">← Anterior</span>
          <span className="block text-white text-sm font-semibold mt-1">{anterior.nombre}</span>
        </Link>
        <Link to={rutaDeCarta(siguiente)} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-right hover:border-purple-500/50 transition">
          <span className="block text-white/50 text-xs">Siguiente →</span>
          <span className="block text-white text-sm font-semibold mt-1">{siguiente.nombre}</span>
        </Link>
      </div>

      <Creditos />
      <Aviso />
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function TarotMarsella() {
  const { carta: slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const carta = slug ? buscarCarta(slug) : undefined

  useEffect(() => {
    if (slug && !carta) return
    registrarSeo(pathname, carta ? seoDeCarta(carta) : SEO_INDICE_MARSELLA)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, carta])

  useEffect(() => {
    if (!userPlan.cargando && (!slug || carta)) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando, pathname])

  if (slug && !carta) return <NoEncontrada />

  return <PageLayout>{carta ? <Detalle carta={carta} /> : <Indice />}</PageLayout>
}

