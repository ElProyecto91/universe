// src/pages/Premium.tsx
// ============================================================
// Semitua — Página de planes Premium
// Lista de espera hasta que esté activo el cobro (ver PAGOS_ACTIVOS en lib/planUtils)
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { registrarEvento } from '../hooks/useAnalytics'
import { LIMITES } from '../lib/planUtils'
import Emblema from '../components/Emblema'

const BENEFICIOS_FREE = [
  `${LIMITES.free.porDia} consultas con IA al día`,
  'Horóscopo diario',
  'Astro Daily',
  'Afirmaciones del día',
  'Luna Oracle',
  'Tarot (1 carta)',
  'Runas (1 runa)',
  'Wheel of Year',
  'Numerología Universal',
  'Año Personal',
  'Horóscopo Céltico',
  'Biorritmos',
  'Color Oracle',
  'Element Oracle',
  'Meditación',
]

const BENEFICIOS_PREMIUM = [
  `Hasta ${LIMITES.premium.porDia} consultas con IA al día`,
  'Todo lo del plan gratuito',
  'Tiradas de Tarot completas (3 y 5 cartas)',
  'Tiradas de Runas completas (3 y 5 runas)',
  'Carta Natal completa con IA',
  'I Ching · El Libro de los Cambios',
  'Guía IA con tu cupo ampliado',
  'Caminos Paganos (6 tradiciones)',
  'Oracle de Dados y Monedas',
  'Interpretación de sueños con IA',
  'BaZi · Zi Wei · Tzolkin',
  'Compatibilidad astrológica',
  'Tránsitos planetarios',
  'Oracle Mix completo',
  'Y el resto de herramientas Premium',
]

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Premium() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const [planSeleccionado, setPlanSeleccionado] = useState<'monthly' | 'yearly'>('yearly')

  const bgStyle = {
    backgroundImage: 'url(/fondo-estrellas.webp)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }

  const emailLimpio = email.trim().toLowerCase()
  const emailOk = emailLimpio.length <= 254 && EMAIL_VALIDO.test(emailLimpio)

  const apuntarseListaEspera = async () => {
    if (!emailOk || enviando) return
    setEnviando(true)
    setErrorEnvio(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { error } = await supabase.from('lista_espera').insert({
        email: emailLimpio,
        plan: planSeleccionado,
        user_id: user?.id ?? null,
      })
      // 23505 = ese email ya estaba apuntado: para quien se apunta, es lo mismo que haberlo logrado
      if (error && error.code !== '23505') {
        console.error('[premium] lista de espera:', error.message)
        setErrorEnvio('No hemos podido apuntarte ahora mismo. Inténtalo de nuevo en unos minutos.')
      } else {
        setEnviado(true)
        void registrarEvento({ evento: 'lista_espera', detalle: String(planSeleccionado) })
      }
    } catch (err) {
      console.error('[premium] lista de espera:', err)
      setErrorEnvio('No hemos podido apuntarte ahora mismo. Comprueba tu conexión e inténtalo de nuevo.')
    }
    setEnviando(false)
  }

  // Si ya hay sesión, se rellena el email
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setEmail(user.email)
    })
  }, [])

  return (
    <div className="min-h-screen text-white flex flex-col relative" style={bgStyle}>
      <div className="absolute inset-0 bg-black/90" />

      <div className="relative z-10 w-full max-w-sm mx-auto flex flex-col px-4 py-8 gap-6">

        {/* Header */}
        <div className="flex items-center">
          <button onClick={() => window.history.back()} className="text-purple-300 text-sm">← Volver</button>
          <div className="flex-1 text-center">
            <p className="text-white font-semibold text-sm">Semitua Premium</p>
          </div>
          <div className="w-16" />
        </div>

        {/* Hero */}
        <div className="text-center py-4">
          <Emblema simbolo="estrella" className="mb-3" />
          <h1 className="text-2xl font-bold text-white mb-2">Más consultas, más profundidad</h1>
          <p className="text-white/60 text-sm leading-relaxed">
            Premium sube tu cupo diario de consultas con IA de {LIMITES.free.porDia} a {LIMITES.premium.porDia} y desbloquea todas las herramientas.
          </p>
        </div>

        {/* Selector de plan */}
        <div className="flex gap-3">
          <button
            onClick={() => setPlanSeleccionado('monthly')}
            className={`flex-1 rounded-2xl p-4 text-center border transition ${planSeleccionado === 'monthly' ? 'bg-white/15 border-purple-400' : 'bg-white/8 border-white/20'}`}
            style={{ backgroundColor: planSeleccionado === 'monthly' ? undefined : 'rgba(255,255,255,0.08)' }}
          >
            <p className="text-white font-bold text-2xl">€6,99</p>
            <p className="text-white/50 text-xs">por mes</p>
          </button>
          <button
            onClick={() => setPlanSeleccionado('yearly')}
            className={`flex-1 rounded-2xl p-4 text-center border transition relative ${planSeleccionado === 'yearly' ? 'bg-purple-600/40 border-purple-400' : 'bg-white/8 border-white/20'}`}
            style={{ backgroundColor: planSeleccionado === 'yearly' ? undefined : 'rgba(255,255,255,0.08)' }}
          >
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-amber-400 text-black text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
              Ahorra 40%
            </div>
            <p className="text-white font-bold text-2xl">€4,17</p>
            <p className="text-white/50 text-xs">al mes · €49,99/año</p>
          </button>
        </div>

        {/* Próximamente */}
        <div className="bg-purple-600/15 border border-purple-400/30 rounded-2xl p-4 text-center">
          <p className="text-purple-300 text-xs tracking-widest uppercase mb-1">Estado actual</p>
          <p className="text-white font-semibold">Sistema de pago en preparación</p>
          <p className="text-white/50 text-xs mt-1 leading-relaxed">
            Todavía no se puede contratar. Apúntate a la lista de espera y te avisamos por email cuando se abra.
          </p>
        </div>

        {/* Lista de espera */}
        {!enviado ? (
          <div className="flex flex-col gap-3">
            <p className="text-white/60 text-xs text-center">Apúntate y te avisamos cuando esté disponible</p>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="flex-1 bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-white text-sm outline-none focus:border-purple-400 placeholder-white/30"
              />
              <button
                onClick={apuntarseListaEspera}
                disabled={!emailOk || enviando}
                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold px-4 py-3 rounded-2xl disabled:opacity-40 flex-shrink-0"
              >
                {enviando ? '...' : '→'}
              </button>
            </div>
            {errorEnvio && <p className="text-red-300 text-xs text-center" role="alert">{errorEnvio}</p>}
          </div>
        ) : (
          <div className="bg-green-500/15 border border-green-400/30 rounded-2xl p-4 text-center">
            <p className="text-green-300 font-semibold">¡Apuntado! 🎉</p>
            <p className="text-white/60 text-xs mt-1">Te avisaremos por email cuando se pueda contratar.</p>
          </div>
        )}

        {/* Comparativa */}
        <div className="flex flex-col gap-4">

          {/* Premium */}
          <div className="bg-white/8 border border-purple-400/30 rounded-2xl p-4"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <p className="text-purple-300 text-xs tracking-widest uppercase mb-3">✨ Premium — Todo incluido</p>
            <div className="flex flex-col gap-1.5">
              {BENEFICIOS_PREMIUM.map((b, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-purple-400 text-xs mt-0.5 flex-shrink-0">✓</span>
                  <p className="text-white/80 text-xs">{b}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Free */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-white/40 text-xs tracking-widest uppercase mb-3">Plan gratuito — Siempre gratis</p>
            <div className="flex flex-col gap-1.5">
              {BENEFICIOS_FREE.map((b, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-white/30 text-xs mt-0.5 flex-shrink-0">✓</span>
                  <p className="text-white/40 text-xs">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-white/25 text-xs text-center leading-relaxed">
          Precios con IVA incluido. Cuando se abra la contratación: sin permanencia y cancelas cuando quieras. Tu email solo se usará para avisarte de esto.
        </p>

      </div>
    </div>
  )
}
