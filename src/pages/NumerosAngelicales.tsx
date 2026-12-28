// src/pages/NumerosAngelicales.tsx
// ============================================================
// Semitua — Números angelicales
// /numeros-angelicales (índice + buscador) y /numeros-angelicales/:numero (una ficha o la lectura de
// cualquier número de hasta 6 dígitos). Son públicas, sin IA y con datos propios
// (src/lib/numerosAngelicales.ts), así que no gastan cupo ni dinero. El significado es simbólico:
// reflexión, nunca predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import NoEncontrada from './NoEncontrada'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { t } from '../i18n/motor'
import FotoTradicion from '../components/FotoTradicion'
import {
  DIGITOS, MAX_DIGITOS, NUMEROS, RUTA_INDICE, SEO_INDICE, buscarNumero, leerNumero, normalizarNumero, rutaDeNumero, seoDeLectura, seoDeNumero,
  type Patron,
} from '../lib/numerosAngelicales'

const HERRAMIENTA = 'numeros-angelicales'

const TEXTO_PATRON: Record<Patron, string> = {
  iguales: 'Todos los dígitos son iguales: el mensaje de ese número se intensifica.',
  ascendente: 'Los dígitos suben en orden: la tradición lo asocia con avanzar paso a paso.',
  descendente: 'Los dígitos bajan en orden: la tradición lo asocia con soltar y simplificar.',
  espejo: 'Se lee igual al revés: la tradición lo asocia con la simetría y la reciprocidad.',
}

function Aviso() {
  return (
    <p className="text-white/50 text-xs leading-relaxed text-center">
      Interpretación simbólica de la numerología y la tradición popular, para la reflexión personal. No es una predicción.
    </p>
  )
}

// ── /numeros-angelicales ─────────────────────────────────────

function Indice() {
  const navigate = useNavigate()
  const [texto, setTexto] = useState('')
  const [error, setError] = useState(false)

  const buscar = (e: React.FormEvent) => {
    e.preventDefault()
    const n = normalizarNumero(texto)
    if (!n) { setError(true); return }
    navigate(rutaDeNumero(n))
  }

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Números angelicales" rutaAtras="/tradiciones" />
      <FotoTradicion foto="/fotos/numeros-angelicales.webp" />
      <h1 className="text-white font-bold text-2xl text-center leading-snug">Números angelicales</h1>
      <p className="text-white/80 text-sm leading-relaxed text-center">
        Cuando una misma secuencia de números aparece una y otra vez, la tradición popular la llama número angelical.
        Aquí tienes su significado simbólico y una pregunta para reflexionar.
      </p>

      <form onSubmit={buscar} className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
        <label htmlFor="numero" className="text-purple-300 text-xs tracking-widest uppercase">¿Qué número has visto?</label>
        <input
          id="numero"
          value={texto}
          onChange={e => { setTexto(e.target.value); setError(false) }}
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          placeholder="Ej.: 1111 o 11:11"
          className="w-full bg-transparent border border-white/15 rounded-2xl px-4 py-3 text-white text-base outline-none placeholder-white/30 focus:border-purple-500/50"
        />
        {error && <p className="text-purple-300 text-xs">{`Escribe entre 1 y ${MAX_DIGITOS} dígitos.`}</p>}
        <button type="submit" className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 rounded-full hover:opacity-90 transition">
          Ver significado
        </button>
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Los más vistos</h2>
        <ul className="grid grid-cols-2 gap-3">
          {NUMEROS.map(n => (
            <li key={n.numero}>
              <button
                onClick={() => navigate(rutaDeNumero(n.numero))}
                className="w-full h-full bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition"
              >
                <span className="block text-white font-bold text-2xl">{n.numero}</span>
                <span className="block text-white/50 text-xs mt-1 leading-snug">{n.titulo}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={() => navigate('/sincronicidad')}
        className="w-full bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition"
      >
        <span className="block text-white font-semibold text-sm">¿Una coincidencia que no está aquí?</span>
        <span className="block text-white/50 text-xs mt-1 leading-relaxed">Cuéntala en Sincronicidad y recibe una lectura personal.</span>
      </button>

      <Aviso />
    </div>
  )
}

// ── /numeros-angelicales/:numero ─────────────────────────────

function Detalle({ numero }: { numero: string }) {
  const navigate = useNavigate()
  const ficha = buscarNumero(numero)
  const l = leerNumero(numero)
  const i = ficha ? NUMEROS.indexOf(ficha) : -1
  const anterior = i >= 0 ? NUMEROS[(i + NUMEROS.length - 1) % NUMEROS.length] : null
  const siguiente = i >= 0 ? NUMEROS[(i + 1) % NUMEROS.length] : null
  const hayPatron = !!l.patron || l.reduccion.length > 0

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Números angelicales" rutaAtras={RUTA_INDICE} />

      <div className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 text-center flex flex-col items-center gap-3">
        <span className="text-white font-bold text-5xl tracking-wide" aria-hidden="true">{numero}</span>
        <h1 className="text-white font-bold text-2xl">{`Número ${numero}`}</h1>
        {ficha && <p className="text-purple-300 text-sm">{ficha.titulo}</p>}
        {ficha && <p className="text-white/50 text-xs leading-relaxed">{ficha.clave}</p>}
      </div>

      {ficha ? (
        <>
          <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">Significado</h2>
            <p className="text-white/80 text-sm leading-relaxed">{ficha.significado}</p>
          </section>
          <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5 flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">Una pregunta para ti</h2>
            <p className="text-white text-sm leading-relaxed">{ficha.pregunta}</p>
          </section>
        </>
      ) : (
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
          <p className="text-white/80 text-sm leading-relaxed">
            Este número no tiene una ficha propia, pero puedes leerlo dígito a dígito y por la suma de sus cifras.
          </p>
        </section>
      )}

      <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
        <h2 className="text-purple-300 text-xs tracking-widest uppercase">Dígito a dígito</h2>
        {l.digitos.map((d, j) => (
          <div key={d} className={j > 0 ? 'border-t border-white/15 pt-3' : ''}>
            <p className="text-white text-sm font-semibold">{`Dígito ${d}`}</p>
            <p className="text-white/80 text-sm leading-relaxed mt-1">{DIGITOS[d]}</p>
          </div>
        ))}
      </section>

      {hayPatron && (
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Patrón y suma</h2>
          {l.patron && <p className="text-white/80 text-sm leading-relaxed">{TEXTO_PATRON[l.patron]}</p>}
          {l.reduccion.length > 0 && (
            <p className="text-white/80 text-sm leading-relaxed">{`Sumando sus dígitos: ${l.reduccion.join(' → ')}.`}</p>
          )}
          {l.maestro && (
            <p className="text-white/80 text-sm leading-relaxed">{`En la suma aparece el ${l.maestro}, un número maestro en numerología.`}</p>
          )}
        </section>
      )}

      <Compartir
        titulo={t('Número {0}', [numero])}
        texto={ficha ? `${t(ficha.titulo)}. ${t(ficha.pregunta)}` : t(DIGITOS[String(l.raiz)])}
        hashtags={['NúmerosAngelicales', 'Semitua']}
      />

      <button
        onClick={() => navigate('/sincronicidad')}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition"
      >
        Contar mi coincidencia
      </button>

      {anterior && siguiente && (
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => navigate(rutaDeNumero(anterior.numero))} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition">
            <span className="block text-white/50 text-xs">← Anterior</span>
            <span className="block text-white text-sm font-semibold mt-1">{anterior.numero}</span>
          </button>
          <button onClick={() => navigate(rutaDeNumero(siguiente.numero))} className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-right hover:border-purple-500/50 transition">
            <span className="block text-white/50 text-xs">Siguiente →</span>
            <span className="block text-white text-sm font-semibold mt-1">{siguiente.numero}</span>
          </button>
        </div>
      )}

      <Aviso />
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function NumerosAngelicales() {
  const { numero } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  // La ruta solo vale con cifras tal cual (sin «11:11»): el buscador ya las limpia antes de navegar
  const valido = numero === undefined || (/^\d+$/.test(numero) && normalizarNumero(numero) === numero)
  const ficha = numero ? buscarNumero(numero) : undefined

  useEffect(() => {
    if (!valido) return
    if (!numero) registrarSeo(pathname, SEO_INDICE)
    else if (ficha) registrarSeo(pathname, seoDeNumero(ficha))
    else registrarSeo(pathname, { ...seoDeLectura(numero), indexable: false })
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, valido, numero, ficha])

  useEffect(() => {
    if (!userPlan.cargando && valido) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando, pathname])

  if (!valido) return <NoEncontrada />

  return <PageLayout>{numero ? <Detalle numero={numero} /> : <Indice />}</PageLayout>
}
