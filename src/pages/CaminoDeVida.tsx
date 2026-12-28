// src/pages/CaminoDeVida.tsx
// ============================================================
// Semitua — Tu camino de vida
// Con la fecha de nacimiento calcula el número del camino de vida (numerología pitagórica) y lo explica. Además, una página por
// número (/camino-de-vida/numero-7). Todo se calcula en el navegador (src/lib/caminoDeVida.ts): sin IA y sin coste por visita.
// La fecha no sale del dispositivo. Es una invitación a reflexionar, nunca una predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  FICHAS, NUMEROS, RUTA_CAMINO, SEO_CAMINO, calcularCamino, parsearSlug, rutaDe, seoDeNumero, type Calculo, type Numero,
} from '../lib/caminoDeVida'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'camino-de-vida'
const CLAVE_FECHA = 'caminoDeVidaFecha'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** La fecha de una visita anterior; si no hay, la del perfil o la de la carta natal (todas viven solo en este dispositivo). */
function leerFechaGuardada(): string {
  const valida = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)
  try {
    const propia = localStorage.getItem(CLAVE_FECHA)
    if (valida(propia)) return propia
    const perfil = localStorage.getItem('fechaNacimiento')
    if (valida(perfil)) return perfil
    const carta = JSON.parse(localStorage.getItem('cartaNatalDatos') ?? 'null') as { fecha?: unknown } | null
    if (valida(carta?.fecha)) return carta.fecha
  } catch { /* sin almacenamiento: no pasa nada */ }
  return ''
}

function guardarFecha(fecha: string) {
  try { localStorage.setItem(CLAVE_FECHA, fecha) } catch { /* sin almacenamiento: no pasa nada */ }
}

// ── Piezas ───────────────────────────────────────────────────

/** El número grande con su título y su descripción */
function Cabecera({ n, h1 }: { n: Numero; h1: boolean }) {
  const f = FICHAS[n]
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="text-center">
      <p aria-hidden="true" className="text-7xl font-bold leading-none bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent tabular-nums">{n}</p>
      <Titulo className="text-white font-bold text-2xl leading-snug mt-3">{t('Camino de vida {0}', [String(n)])}</Titulo>
      <p className="text-purple-300 text-sm mt-1">{f.titulo}</p>
    </div>
  )
}

/** Todo lo que se dice de un número: se usa en el resultado y en cada ficha */
function Ficha({ n }: { n: Numero }) {
  const f = FICHAS[n]
  return (
    <div className="flex flex-col gap-4">
      <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-3`}>
        <p className="text-white/80 text-sm leading-relaxed">{f.descripcion}</p>
      </section>

      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex flex-col gap-2">
          <h2 className={etiqueta}>Tus fortalezas</h2>
          <ul className="flex flex-wrap gap-2">
            {f.fortalezas.map(x => <li key={x} className="rounded-full border border-purple-500/40 px-3 py-1.5 text-xs text-white">{x}</li>)}
          </ul>
        </div>
        <div className="flex flex-col gap-2 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Tus desafíos</h2>
          <ul className="flex flex-wrap gap-2">
            {f.desafios.map(x => <li key={x} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80">{x}</li>)}
          </ul>
        </div>
      </section>

      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <h2 className={etiqueta}>Propósito</h2>
          <p className="text-white/80 text-sm leading-relaxed">{f.proposito}</p>
        </div>
        <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Relaciones</h2>
          <p className="text-white/80 text-sm leading-relaxed">{f.relaciones}</p>
        </div>
        <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Carrera</h2>
          <p className="text-white/80 text-sm leading-relaxed">{f.carrera}</p>
        </div>
      </section>

      <section className={`${card} p-5 flex flex-col gap-1.5`}>
        <h2 className={etiqueta}>Afirmación</h2>
        <p className="text-white text-base leading-relaxed italic">{f.afirmacion}</p>
      </section>
    </div>
  )
}

/** Cómo salió el número: la suma de las cifras y, si hace falta, cada reducción */
function Calculado({ c }: { c: Calculo }) {
  const pasos = [c.suma, ...c.reducciones]
  return (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <h2 className={etiqueta}>Cómo se calcula</h2>
      <p className="text-white text-base tabular-nums leading-relaxed">
        {`${c.cifras.join(' + ')} = ${c.suma}`}
        {pasos.slice(0, -1).map((p, i) => <span key={i} className="block">{`${String(p).split('').join(' + ')} = ${pasos[i + 1]}`}</span>)}
      </p>
      <p className="text-white/80 text-sm leading-relaxed">
        Sumamos todas las cifras de tu fecha de nacimiento y reducimos el resultado hasta una sola cifra. Los números 11, 22 y 33 son números maestros y no se reducen.
      </p>
      {c.base !== null && (
        <p className="text-purple-300 text-sm leading-relaxed">{t('El {0} es un número maestro: también puede leerse como un {1}, su número base.', [String(c.numero), String(c.base)])}</p>
      )}
    </section>
  )
}

/** Los doce números, cada uno con su título */
function Numeros({ actual }: { actual?: Numero }) {
  return (
    <nav aria-label={t('Explora cada número')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Explora cada número</h2>
      <div className="grid grid-cols-2 gap-3">
        {NUMEROS.map(n => (
          <Link key={n} to={rutaDe(n)} aria-current={n === actual ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 flex items-center gap-3 transition hover:border-purple-500/50 ${n === actual ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            <span aria-hidden="true" className="text-purple-300 text-2xl font-bold tabular-nums w-9 text-center shrink-0">{n}</span>
            <span className="text-white text-xs leading-snug">{FICHAS[n].titulo}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function CaminoDeVida() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const numeroFicha = slug === undefined ? null : parsearSlug(slug)

  const [fecha, setFecha] = useState(leerFechaGuardada)
  const [resultado, setResultado] = useState<Calculo | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && numeroFicha === null) return
    registrarSeo(pathname, numeroFicha === null ? SEO_CAMINO : seoDeNumero(numeroFicha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, numeroFicha]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && numeroFicha === null) return <Navigate to={RUTA_CAMINO} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const c = calcularCamino(fecha)
    if (!c) return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    guardarFecha(fecha)
    setResultado(c)
    setTimeout(() => document.getElementById('resultado-camino')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Página de un número ─────────────────────────────────────
  if (numeroFicha !== null) {
    const n = numeroFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Tu camino de vida" rutaAtras={RUTA_CAMINO} />
          <Cabecera n={n} h1 />
          <Ficha n={n} />

          <Link to={RUTA_CAMINO} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Calcula tu número</Link>

          <Numeros actual={n} />

          <Compartir titulo={t('Camino de vida {0}', [String(n)])} texto={FICHAS[n].descripcion} hashtags={['Semitua', 'Numerologia']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ningún número te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Tu camino de vida" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/camino-de-vida.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tu camino de vida</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">El número que se desprende de tu fecha de nacimiento en la numerología pitagórica: una tradición para mirarte con calma, no para predecir nada.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className={etiqueta}>Fecha de nacimiento</span>
            <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Calcular mi camino de vida</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha no se envía a ningún sitio. Se guarda solo en este navegador para que no tengas que repetirla.
        </p>

        {resultado && (
          <section id="resultado-camino" className="flex flex-col gap-4 scroll-mt-4">
            <Cabecera n={resultado.numero} h1={false} />
            <Calculado c={resultado} />
            <Ficha n={resultado.numero} />
            <Compartir titulo={t('Camino de vida {0}', [String(resultado.numero)])} texto={FICHAS[resultado.numero].descripcion} hashtags={['Semitua', 'Numerologia']} />
            <Link to={rutaDe(resultado.numero)} className={`bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`}>Ver la ficha de tu número</Link>
            <Link to="/numerologia" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`}>Hacer una lectura personalizada</Link>
          </section>
        )}

        <Numeros />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Numerología pitagórica, calculada en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
