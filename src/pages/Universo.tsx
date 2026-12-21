import { useState, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import { getCartaDiaria } from '../lib/motores/tarotDiario'
import { getFaseLunar } from '../lib/motores/luna'
import { getSignoSolar } from '../lib/motores/horoscopo'
import { getAfirmacionDelDia } from '../lib/motores/afirmaciones'
import { getRetrogradosActivos, type RetrogradoActivo } from '../lib/motores/transitos'
import { getImagenCarta } from '../components/svg/TarotSVG'
import PWAInstallPrompt from '../components/PWAInstallPrompt'
import { supabase } from '../lib/supabase'
import { localeActual } from '../i18n/motor'
import SelectorIdioma from '../components/SelectorIdioma'
import OpinionBeta from '../components/OpinionBeta'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8980A]'
const TARJETA = 'rounded-3xl border border-white/15 bg-[#0d0015]'
const ETIQUETA = 'text-xs font-medium uppercase tracking-[0.3em] text-[#C8980A]'

const SIMBOLOS_SIGNOS: Record<string, string> = {
  Aries: '♈', Tauro: '♉', Géminis: '♊', Cáncer: '♋',
  Leo: '♌', Virgo: '♍', Libra: '♎', Escorpio: '♏',
  Sagitario: '♐', Capricornio: '♑', Acuario: '♒', Piscis: '♓',
}

/** Destello dorado del banner Premium (icono de línea propio: los emojis cambian de aspecto según el móvil). */
function Destello({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9z" />
    </svg>
  )
}

// Fotografías de Unsplash con el mismo tono que las de la portada. Se sirven desde /public
// (/portada y /fotos); los créditos van en Landing.tsx.
const ACCESOS_RAPIDOS = [
  { foto: '/fotos/tarot-diario.webp', label: 'Carta del Día', ruta: '/tarot-diario' },
  { foto: '/fotos/horoscopo.webp', label: 'Horóscopo', ruta: '/horoscopo' },
  { foto: '/portada/luna.webp', label: 'Luna', ruta: '/luna' },
  { foto: '/fotos/oracle-mix.webp', label: 'Oracle Mix', ruta: '/oracle-mix' },
  { foto: '/fotos/afirmaciones.webp', label: 'Afirmaciones', ruta: '/afirmaciones' },
  { foto: '/fotos/diario.webp', label: 'Diario', ruta: '/diario' },
  { foto: '/fotos/transitos.webp', label: 'Tránsitos', ruta: '/transitos' },
  { foto: '/fotos/cristales.webp', label: 'Cristales', ruta: '/cristales' },
]

function leer(clave: string): string | null {
  try { return localStorage.getItem(clave) } catch { return null }
}

export default function Universo() {
  const nombre = leer('nombre') || 'Viajero'
  const fechaNacimiento = leer('fechaNacimiento') || '1991-08-15'
  const signo = leer('signo') || getSignoSolar(fechaNacimiento)
  const carta = getCartaDiaria()
  const faseLunar = getFaseLunar()
  const afirmacion = getAfirmacionDelDia(signo)
  const [retrogradosActivos, setRetrogradosActivos] = useState<RetrogradoActivo[]>([])
  const [racha, setRacha] = useState<number | null>(null)
  const [esPremium, setEsPremium] = useState(false)

  const hoy = new Date().toLocaleDateString(localeActual(), { weekday: 'long', day: 'numeric', month: 'long' })

  // Planetas retrógrados ahora (efemérides reales, cargadas bajo demanda)
  useEffect(() => {
    let vivo = true
    getRetrogradosActivos().then(r => { if (vivo) setRetrogradosActivos(r) }).catch(() => { /* sin aviso si el motor no carga */ })
    return () => { vivo = false }
  }, [])

  // Cargar racha de días y plan
  useEffect(() => {
    async function cargar() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('profiles')
        .select('plan')
        .eq('id', user.id)
        .maybeSingle()

      if (data?.plan === 'premium') setEsPremium(true)

      // Calcular racha desde historial de lecturas
      const { data: lecturas } = await supabase
        .from('historial_lecturas')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(60)

      if (!lecturas || lecturas.length === 0) { setRacha(0); return }

      // Calcular días únicos consecutivos
      const diasUnicos = [...new Set(lecturas.map(l =>
        new Date(l.created_at).toISOString().split('T')[0]
      ))].sort().reverse()

      let rachaActual = 0
      const hoyStr = new Date().toISOString().split('T')[0]
      let diaEsperado = hoyStr

      for (const dia of diasUnicos) {
        if (dia === diaEsperado) {
          rachaActual++
          const d = new Date(diaEsperado)
          d.setDate(d.getDate() - 1)
          diaEsperado = d.toISOString().split('T')[0]
        } else break
      }

      setRacha(rachaActual)
    }
    cargar().catch(() => { /* sin red o sin sesión: la pantalla funciona igual */ })
  }, [])

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-[#0d0015] text-white">

      {/* Foto del cielo: se funde con el fondo hacia abajo */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[26rem]">
        <img
          src="/portada/cielo-720.webp"
          srcSet="/portada/cielo-720.webp 720w, /portada/cielo-1280.webp 1280w"
          sizes="100vw"
          width={1280}
          height={1707}
          alt=""
          className="h-full w-full object-cover object-[30%_40%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0015]/55 via-[#0d0015]/25 to-[#0d0015]" />
      </div>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] md:max-w-3xl">

        {/* Cabecera */}
        <header className="flex flex-wrap items-center justify-end gap-2">
          <SelectorIdioma compacto />
          <Link
            to="/guia"
            className={`whitespace-nowrap rounded-full border border-purple-500/50 bg-[#0d0015] px-4 py-2 text-xs font-semibold text-purple-300 transition hover:text-white ${FOCO}`}
          >
            Guía IA
          </Link>
          <Link
            to="/perfil"
            aria-label="Mi perfil"
            className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0d0015] text-sm text-white transition hover:border-purple-500/50 ${FOCO}`}
          >
            <span aria-hidden="true" translate="no">{nombre.charAt(0).toUpperCase()}</span>
          </Link>
        </header>

        <div className="mb-2 mt-12">
          <p className="text-sm text-white [text-shadow:0_1px_12px_rgba(13,0,21,0.95)] first-letter:uppercase">{hoy}</p>
          <h1 className="mt-2 break-words font-display text-[clamp(2.25rem,10vw,3rem)] font-medium italic leading-[1.08] text-white [text-shadow:0_2px_28px_rgba(13,0,21,0.95)]">
            Hola, {nombre}
          </h1>
        </div>

        {/* Lo que cambia cada día: una razón para abrir la app todos los días (gratis, sin IA) */}
        <Link
          to="/hoy"
          className={`flex items-center gap-3 rounded-3xl border border-purple-500/50 bg-[#0d0015] p-4 text-left transition hover:border-purple-400 ${FOCO}`}
        >
          <span aria-hidden="true" className="text-2xl">🌙</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-white">Tu cielo de hoy</p>
            <p className="mt-0.5 text-xs text-purple-300">La Luna, Mercurio, tu carta y tu afirmación, en diez segundos</p>
          </div>
          <span aria-hidden="true" className="text-purple-300">›</span>
        </Link>

        {/* Racha de días */}
        {racha !== null && racha > 0 && (
          <div className="flex items-center gap-3 rounded-3xl border border-[#C8980A]/50 bg-[#0d0015] p-4">
            <div>
              <p className="text-sm font-semibold text-[#C8980A]">
                {racha} {racha === 1 ? 'día' : 'días'} seguidos
              </p>
              <p className="mt-0.5 text-xs text-white/50">Mantén tu racha espiritual</p>
            </div>
            {racha >= 30
              ? <span className="ml-auto text-xs font-semibold text-[#C8980A]">👑 Mes</span>
              : racha >= 7 && <span className="ml-auto text-xs font-semibold text-[#C8980A]">🏆 Semana</span>}
          </div>
        )}

        {/* Banner premium si es free */}
        {!esPremium && (
          <Link
            to="/premium"
            className={`flex items-center gap-3 rounded-3xl border border-purple-500/50 bg-[#0d0015] p-4 text-left transition hover:border-purple-400 ${FOCO}`}
          >
            <Destello className="h-6 w-6 flex-shrink-0 text-[#C8980A]" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Semitua Premium, próximamente</p>
              <p className="mt-0.5 text-xs text-purple-300">Apúntate a la lista de espera y te avisamos cuando se abra.</p>
            </div>
            <span aria-hidden="true" className="text-purple-300">›</span>
          </Link>
        )}

        {/* Beta: canal de opiniones */}
        <OpinionBeta />

        {/* Alerta retrógrado */}
        {retrogradosActivos.length > 0 && (
          <div className="rounded-2xl border border-[#C8980A]/50 bg-[#0d0015] p-4">
            <p className="text-sm font-semibold text-[#C8980A]">
              {retrogradosActivos.map(r => `${r.planeta} Retrógrado`).join(' · ')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">{retrogradosActivos[0]?.consejo}</p>
          </div>
        )}

        {/* Carta del día + afirmación */}
        <div className="flex flex-col gap-4 md:grid md:grid-cols-2">
          <Link
            to="/tarot-diario"
            className={`${TARJETA} flex flex-wrap items-center gap-5 p-5 text-left transition hover:border-purple-500/50 ${FOCO}`}
          >
            <img
              src={getImagenCarta(carta.nombre)}
              alt={carta.nombre}
              width={400}
              height={686}
              decoding="async"
              className="h-32 w-auto flex-shrink-0 rounded-xl border border-white/15 object-cover"
              style={{ boxShadow: '0 0 24px rgba(168,85,247,0.3)' }}
            />
            <div className="min-w-[11rem] flex-1">
              <h2 className={ETIQUETA}>Carta del día</h2>
              <p className="mt-2 break-words font-display text-2xl font-medium leading-tight text-white">{carta.nombre}</p>
              <p className="mt-1 text-xs text-white/50">{carta.keywords}</p>
              <p className="mt-3 text-sm text-purple-300">Ver interpretación →</p>
            </div>
          </Link>

          <div className={`${TARJETA} flex flex-col justify-center p-5`}>
            <h2 className={ETIQUETA}>Afirmación · {signo}</h2>
            <p className="mt-3 font-display text-2xl font-medium italic leading-snug text-white">“{afirmacion}”</p>
          </div>
        </div>

        {/* Luna y signo */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/luna"
            className={`rounded-2xl border border-white/15 bg-[#0d0015] p-4 text-center transition hover:border-purple-500/50 ${FOCO}`}
          >
            <p className="text-3xl" aria-hidden="true">{faseLunar.simbolo}</p>
            <p className="mt-2 text-sm font-semibold text-white">{faseLunar.nombre}</p>
            <p className="mt-0.5 text-xs text-white/50">
              {faseLunar.diasHastaLunaLlena > 0
                ? `${faseLunar.diasHastaLunaLlena}d para luna llena`
                : '¡Luna llena hoy!'}
            </p>
          </Link>
          <Link
            to="/horoscopo"
            className={`rounded-2xl border border-white/15 bg-[#0d0015] p-4 text-center transition hover:border-purple-500/50 ${FOCO}`}
          >
            <p className="font-display text-4xl leading-none text-[#C8980A]" aria-hidden="true">
              {(SIMBOLOS_SIGNOS[signo] || '♌') + '︎'}
            </p>
            <p className="mt-2 text-sm font-semibold text-white">{signo}</p>
            <p className="mt-0.5 text-xs text-white/50">Tu horóscopo →</p>
          </Link>
        </div>

        {/* Accesos rápidos */}
        <section className="mt-2">
          <h2 className={`${ETIQUETA} mb-3`}>Accesos rápidos</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-3 pb-7 md:grid-cols-4">
            {ACCESOS_RAPIDOS.map((item, i) => (
              <li key={item.ruta} className={i % 2 ? 'translate-y-6' : ''}>
                <Link
                  to={item.ruta}
                  className={`group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/15 bg-[#0d0015] ${FOCO}`}
                >
                  <img
                    src={item.foto}
                    width={520}
                    height={650}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0d0015] from-5% via-[#0d0015]/30 via-50% to-transparent" />
                  <span aria-hidden="true" className="absolute left-3 top-3 font-display text-lg italic text-[#C8980A] [text-shadow:0_1px_8px_rgba(13,0,21,0.95)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="absolute inset-x-0 bottom-0 p-3 font-display text-[1.35rem] font-medium leading-tight text-white [hyphens:auto] [overflow-wrap:anywhere]">
                    {item.label}
                  </h3>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Explorar */}
        <Link
          to="/tradiciones"
          className={`mt-2 flex w-full items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-5 text-base font-medium text-white transition hover:brightness-110 ${FOCO}`}
        >
          <span>Explorar más de 50 tradiciones espirituales</span>
          <span aria-hidden="true">→</span>
        </Link>

        {/* Consulta un experto */}
        <Link
          to="/expertos"
          className={`${TARJETA} flex items-center justify-between gap-3 p-5 text-left transition hover:border-purple-500/50 ${FOCO}`}
        >
          <div>
            <p className="font-display text-2xl font-medium leading-tight text-white">Consulta con un Experto</p>
            <p className="mt-1 text-xs text-white/50">Tarotistas y astrólogos reales · Chat en tiempo real</p>
          </div>
          <span aria-hidden="true" className="text-xl text-purple-300">›</span>
        </Link>

        {/* Pie */}
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/50">
          <Link to="/perfil" className={`transition hover:text-white ${FOCO}`}>Mi perfil</Link>
          <Link to="/historial" className={`transition hover:text-white ${FOCO}`}>Historial</Link>
          <Link to="/diario" className={`transition hover:text-white ${FOCO}`}>Diario</Link>
          <Link to="/legal" className={`transition hover:text-white ${FOCO}`}>Legal</Link>
        </div>

      </main>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  )
}
