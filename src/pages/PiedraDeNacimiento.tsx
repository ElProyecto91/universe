// src/pages/PiedraDeNacimiento.tsx
// ============================================================
// Semitua — Piedra, flor y color de tu mes de nacimiento
// Con la fecha de nacimiento (o eligiendo el mes) enseña la piedra, la flor y el color que la tradición asocia a ese mes, con su
// significado. Además, una página por mes (/piedra-de-nacimiento/enero). Todo está en el navegador (src/lib/piedraDeNacimiento.ts):
// sin IA y sin coste por visita. La fecha no sale del dispositivo. Es simbolismo para reflexionar: ninguna promesa sobre la salud,
// la suerte ni el carácter, y ninguna predicción.
// ============================================================

import { useEffect, useState } from 'react'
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
  MESES_NACIMIENTO, RUTA_PIEDRA, SEO_PIEDRA, buscarMes, mesDeNacimiento, nombreDeMes, rutaDeMes, seoDeMes,
  type Elemento, type MesNacimiento,
} from '../lib/piedraDeNacimiento'

const HERRAMIENTA = 'piedra-de-nacimiento'
const CLAVE_FECHA = 'piedraNacimientoFecha'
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

/** La fecha de una visita anterior; si no hay, la de otra herramienta, la del perfil o la de la carta natal (todas viven solo en este dispositivo). */
function leerFechaGuardada(): string {
  const valida = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)
  try {
    for (const clave of [CLAVE_FECHA, 'arcanoNacimientoFecha', 'caminoDeVidaFecha', 'fechaNacimiento']) {
      const guardada = localStorage.getItem(clave)
      if (valida(guardada)) return guardada
    }
    const carta = JSON.parse(localStorage.getItem('cartaNatalDatos') ?? 'null') as { fecha?: unknown } | null
    if (valida(carta?.fecha)) return carta.fecha
  } catch { /* sin almacenamiento: no pasa nada */ }
  return ''
}

function guardarFecha(fecha: string) {
  try { localStorage.setItem(CLAVE_FECHA, fecha) } catch { /* sin almacenamiento: no pasa nada */ }
}

// ── Piezas ───────────────────────────────────────────────────

/** La muestra del color del mes: un círculo, solo decorativo (el nombre del color va escrito al lado) */
function Muestra({ hex, tamano }: { hex: string; tamano: string }) {
  return <span aria-hidden="true" className={`${tamano} rounded-full border border-white/25 shrink-0 inline-block`} style={{ backgroundColor: hex }} />
}

/** Una tarjeta de la piedra o de la flor: nombre, las alternativas de la tradición y su significado */
function Tarjeta({ titulo, nombre, otras, texto, muestra }: { titulo: string; nombre: string; otras: string[]; texto: string; muestra?: string }) {
  return (
    <section className={`${card} p-5 flex flex-col gap-2`}>
      <h2 className={etiqueta}>{titulo}</h2>
      <div className="flex items-center gap-3">
        {muestra && <Muestra hex={muestra} tamano="w-7 h-7" />}
        <p className="text-white font-bold text-xl leading-snug">{traducir(nombre)}</p>
      </div>
      {otras.length > 0 && <p className="text-purple-300 text-xs leading-relaxed">{t('También se asocia: {0}', [otras.map(traducir).join(', ')])}</p>}
      <p className="text-white/80 text-sm leading-relaxed">{texto}</p>
    </section>
  )
}

/** Lo que se dice de un mes: se usa en el resultado y en cada ficha */
function Ficha({ m }: { m: MesNacimiento }) {
  const piedra: Elemento = m.piedra
  return (
    <div className="flex flex-col gap-4">
      <section className={`${card} border-purple-500/50 p-5`}>
        <p className="text-white/80 text-sm leading-relaxed">{m.resumen}</p>
      </section>
      <Tarjeta titulo="Piedra de nacimiento" nombre={piedra.nombre} otras={piedra.otras} texto={piedra.texto} />
      <Tarjeta titulo="Flor de nacimiento" nombre={m.flor.nombre} otras={m.flor.otras} texto={m.flor.texto} />
      <Tarjeta titulo="Color de nacimiento" nombre={m.color.nombre} otras={[]} texto={m.color.texto} muestra={m.color.hex} />
    </div>
  )
}

/** El mes con su muestra de color */
function Cabecera({ m, h1, locale }: { m: MesNacimiento; h1: boolean; locale: string }) {
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="flex flex-col items-center text-center gap-3">
      <Muestra hex={m.color.hex} tamano="w-20 h-20" />
      <Titulo className="text-white font-bold text-3xl leading-snug">{nombreDeMes(m.mes, locale, true)}</Titulo>
      <p className="text-purple-300 text-sm">{`${traducir(m.piedra.nombre)} · ${traducir(m.flor.nombre)} · ${traducir(m.color.nombre)}`}</p>
    </div>
  )
}

/** Los doce meses, cada uno con la muestra de su color y su piedra */
function Meses({ actual, locale }: { actual?: MesNacimiento; locale: string }) {
  return (
    <nav aria-label={t('Elige tu mes')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Elige tu mes</h2>
      <div className="grid grid-cols-2 gap-3">
        {MESES_NACIMIENTO.map(m => (
          <Link key={m.slug} to={rutaDeMes(m)} aria-current={m.slug === actual?.slug ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 flex items-center gap-3 transition hover:border-purple-500/50 ${m.slug === actual?.slug ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            <Muestra hex={m.color.hex} tamano="w-8 h-8" />
            <span className="flex flex-col min-w-0">
              <span className="text-white text-sm leading-snug">{nombreDeMes(m.mes, locale, true)}</span>
              <span className="text-white/50 text-xs leading-snug">{traducir(m.piedra.nombre)}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

/** Las listas cambian según el país y la época: se dice claro */
function Aviso() {
  return (
    <section className={`${card} p-5 flex flex-col gap-2`}>
      <h2 className={etiqueta}>Cómo se elige</h2>
      <p className="text-white/80 text-sm leading-relaxed">
        Las piedras y las flores de nacimiento son una tradición, no una ciencia: las listas cambian según el país y la época, y aquí usamos la más extendida. El color de cada mes es el de su piedra. Todo es simbolismo, sin efecto demostrado sobre la salud, la suerte ni el carácter.
      </p>
    </section>
  )
}

const tituloCompartir = (m: MesNacimiento, locale: string) => t('Mi mes de nacimiento: {0}', [nombreDeMes(m.mes, locale, true)])
const textoCompartir = (m: MesNacimiento) =>
  t('Mi piedra: {0}, mi flor: {1} y mi color: {2}.', [traducir(m.piedra.nombre), traducir(m.flor.nombre), traducir(m.color.nombre)])

// ── Página ───────────────────────────────────────────────────

export default function PiedraDeNacimiento() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const locale = localeActual()
  const mesFicha = slug === undefined ? null : buscarMes(slug) ?? null

  const [fecha, setFecha] = useState(leerFechaGuardada)
  const [resultado, setResultado] = useState<MesNacimiento | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && mesFicha === null) return
    registrarSeo(pathname, mesFicha === null ? SEO_PIEDRA : seoDeMes(mesFicha, locale))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, mesFicha, locale]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && mesFicha === null) return <Navigate to={RUTA_PIEDRA} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const m = mesDeNacimiento(fecha)
    if (!m) return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    guardarFecha(fecha)
    setResultado(m)
    setTimeout(() => document.getElementById('resultado-piedra')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Página de un mes ────────────────────────────────────────
  if (mesFicha !== null) {
    const m = mesFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Piedra, flor y color de nacimiento" rutaAtras={RUTA_PIEDRA} />
          <p className={`${etiqueta} text-center`}>Mes de nacimiento</p>
          <Cabecera m={m} h1 locale={locale} />
          <Ficha m={m} />

          <Link to={RUTA_PIEDRA} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Busca tu mes con tu fecha</Link>

          <Meses actual={m} locale={locale} />
          <Aviso />

          <Compartir titulo={tituloCompartir(m, locale)} texto={textoCompartir(m)} hashtags={['Semitua', 'Piedras']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ninguna piedra, flor o color te define.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Piedra, flor y color de nacimiento" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/piedra-de-nacimiento.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tu piedra, tu flor y tu color de nacimiento</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Cada mes tiene, según la tradición, su piedra, su flor y su color. Escribe tu fecha o elige tu mes: son símbolos para mirarte con calma, no para predecir nada.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className={etiqueta}>Fecha de nacimiento</span>
            <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Ver mi piedra, mi flor y mi color</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          Solo se usa el mes de tu fecha y se mira en tu dispositivo: no se envía a ningún sitio. Se guarda solo en este navegador para que no tengas que repetirla.
        </p>

        {resultado && (
          <section id="resultado-piedra" className="flex flex-col gap-6 scroll-mt-4">
            <p className={`${etiqueta} text-center`}>Tu mes de nacimiento</p>
            <Cabecera m={resultado} h1={false} locale={locale} />
            <Ficha m={resultado} />
            <Compartir titulo={tituloCompartir(resultado, locale)} texto={textoCompartir(resultado)} hashtags={['Semitua', 'Piedras']} />
            <Link to={rutaDeMes(resultado)} className={enlaceSecundario}>Ver la ficha de tu mes</Link>
            <Link to="/cristales" className={enlaceSecundario}>Explorar los cristales</Link>
          </section>
        )}

        <Meses locale={locale} />
        <Aviso />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Piedras, flores y colores de nacimiento según la tradición, calculados en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
