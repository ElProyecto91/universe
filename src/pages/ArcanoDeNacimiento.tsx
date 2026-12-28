// src/pages/ArcanoDeNacimiento.tsx
// ============================================================
// Semitua — Tu arcano de nacimiento
// Con la fecha de nacimiento calcula la carta del tarot de tu personalidad y la de tu alma (las «cartas de nacimiento») y las
// explica. Además, una página por arcano mayor (/arcano-de-nacimiento/el-mago). Todo se calcula en el navegador
// (src/lib/arcanoDeNacimiento.ts): sin IA y sin coste por visita. La fecha no sale del dispositivo. Es una invitación a
// reflexionar, nunca una predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import {
  ARCANOS, RUTA_ARCANO, SEO_ARCANO, buscarArcano, calcularArcano, rutaDeArcano, seoDeArcano, type Arcano, type Calculo,
} from '../lib/arcanoDeNacimiento'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'arcano-de-nacimiento'
const CLAVE_FECHA = 'arcanoNacimientoFecha'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const enlaceSecundario = `bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50 ${FOCO}`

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
    const camino = localStorage.getItem('caminoDeVidaFecha')
    if (valida(camino)) return camino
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

/** La carta con su nombre, su número y sus palabras clave */
function Carta({ a, h1 }: { a: Arcano; h1: boolean }) {
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="flex flex-col items-center text-center gap-3">
      <img src={a.imagen} alt={a.nombre} width={400} height={671} decoding="async" className="w-36 h-auto rounded-xl border border-white/15" />
      <div>
        <Titulo className="text-white font-bold text-2xl leading-snug">{a.nombre}</Titulo>
        <p className="text-white/50 text-xs mt-1">{`Arcano mayor número ${a.numero}`}</p>
        <p className="text-purple-300 text-sm mt-2">{a.keywords}</p>
      </div>
    </div>
  )
}

/** Lo que se dice de un arcano: se usa en el resultado y en cada ficha */
function Ficha({ a }: { a: Arcano }) {
  return (
    <div className="flex flex-col gap-4">
      <section className={`${card} border-purple-500/50 p-5`}>
        <p className="text-white/80 text-sm leading-relaxed">{a.descripcion}</p>
      </section>
      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <h2 className={etiqueta}>Tu don</h2>
          <p className="text-white/80 text-sm leading-relaxed">{a.don}</p>
        </div>
        <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Tu reto</h2>
          <p className="text-white/80 text-sm leading-relaxed">{a.reto}</p>
        </div>
      </section>
    </div>
  )
}

/** Cómo salieron las cartas: la suma de las cifras y cada reducción */
function Calculado({ c }: { c: Calculo }) {
  const mismo = c.principal.indice === c.alma.indice
  return (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <h2 className={etiqueta}>Cómo se calcula</h2>
      <p className="text-white text-base tabular-nums leading-relaxed">
        {`${c.cifras.join(' + ')} = ${c.cadena[0]}`}
        {c.cadena.slice(0, -1).map((p, i) => <span key={i} className="block">{`${String(p).split('').join(' + ')} = ${c.cadena[i + 1]}`}</span>)}
      </p>
      <p className="text-white/80 text-sm leading-relaxed">
        Sumamos todas las cifras de tu fecha de nacimiento. Si el resultado pasa de 22, volvemos a sumar sus cifras hasta que quede un número de 1 a 22: es tu arcano de nacimiento. El 22 corresponde a El Loco, el arcano 0.
      </p>
      <p className="text-purple-300 text-sm leading-relaxed">
        {mismo
          ? 'Tu resultado ya es de una sola cifra: tu arcano de nacimiento es también el de tu alma.'
          : 'Tu resultado tiene dos cifras: al sumarlas aparece el arcano de tu alma, lo que va por dentro.'}
      </p>
    </section>
  )
}

/** Los 22 arcanos mayores, cada uno con su número */
function Arcanos({ actual }: { actual?: Arcano }) {
  return (
    <nav aria-label={t('Explora cada arcano')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Explora cada arcano</h2>
      <div className="grid grid-cols-2 gap-3">
        {ARCANOS.map(a => (
          <Link key={a.slug} to={rutaDeArcano(a)} aria-current={a.slug === actual?.slug ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 flex items-center gap-3 transition hover:border-purple-500/50 ${a.slug === actual?.slug ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            <span aria-hidden="true" className="text-purple-300 text-sm font-bold w-9 text-center shrink-0">{a.numero}</span>
            <span className="text-white text-xs leading-snug">{a.nombre}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

const tituloCompartir = (a: Arcano) => t('Arcano de nacimiento: {0}', [traducir(a.nombre)])

// ── Página ───────────────────────────────────────────────────

export default function ArcanoDeNacimiento() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const arcanoFicha = slug === undefined ? null : buscarArcano(slug) ?? null

  const [fecha, setFecha] = useState(leerFechaGuardada)
  const [resultado, setResultado] = useState<Calculo | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && arcanoFicha === null) return
    registrarSeo(pathname, arcanoFicha === null ? SEO_ARCANO : seoDeArcano(arcanoFicha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, arcanoFicha]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && arcanoFicha === null) return <Navigate to={RUTA_ARCANO} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const c = calcularArcano(fecha)
    if (!c) return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    guardarFecha(fecha)
    setResultado(c)
    setTimeout(() => document.getElementById('resultado-arcano')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Página de un arcano ─────────────────────────────────────
  if (arcanoFicha !== null) {
    const a = arcanoFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Tu arcano de nacimiento" rutaAtras={RUTA_ARCANO} />
          <p className={`${etiqueta} text-center`}>Arcano de nacimiento</p>
          <Carta a={a} h1 />
          <Ficha a={a} />

          <Link to={RUTA_ARCANO} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Calcula tu arcano</Link>

          <Arcanos actual={a} />

          <Compartir titulo={tituloCompartir(a)} texto={a.descripcion} hashtags={['Semitua', 'Tarot']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ninguna carta te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Tu arcano de nacimiento" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/arcano-de-nacimiento.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tu arcano de nacimiento</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">La carta del tarot que se desprende de tu fecha de nacimiento: una tradición para mirarte con calma, no para predecir nada.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className={etiqueta}>Fecha de nacimiento</span>
            <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Calcular mi arcano de nacimiento</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha no se envía a ningún sitio. Se guarda solo en este navegador para que no tengas que repetirla.
        </p>

        {resultado && (
          <section id="resultado-arcano" className="flex flex-col gap-6 scroll-mt-4">
            <div className="flex flex-col gap-4">
              <p className={`${etiqueta} text-center`}>Tu arcano de nacimiento</p>
              <Carta a={resultado.principal} h1={false} />
              <Ficha a={resultado.principal} />
            </div>

            {resultado.alma.indice !== resultado.principal.indice && (
              <div className="flex flex-col gap-4">
                <p className={`${etiqueta} text-center`}>Tu arcano del alma</p>
                <Carta a={resultado.alma} h1={false} />
                <Ficha a={resultado.alma} />
              </div>
            )}

            <Calculado c={resultado} />

            <Compartir titulo={tituloCompartir(resultado.principal)} texto={resultado.principal.descripcion} hashtags={['Semitua', 'Tarot']} />
            <Link to={rutaDeArcano(resultado.principal)} className={enlaceSecundario}>Ver la ficha de tu arcano</Link>
            <Link to="/tarot" className={enlaceSecundario}>Hacer una lectura de tarot</Link>
          </section>
        )}

        <Arcanos />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Arcanos mayores de la baraja Rider-Waite, calculados en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
