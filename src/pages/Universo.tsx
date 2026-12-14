import { useState, useEffect } from 'react'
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

export default function Universo() {
  const nombre = localStorage.getItem('nombre') || 'Viajero'
  const fechaNacimiento = localStorage.getItem('fechaNacimiento') || '1991-08-15'
  const signo = localStorage.getItem('signo') || getSignoSolar(fechaNacimiento)
  const carta = getCartaDiaria()
  const faseLunar = getFaseLunar()
  const afirmacion = getAfirmacionDelDia(signo)
  const [retrogradosActivos, setRetrogradosActivos] = useState<RetrogradoActivo[]>([])
  const [racha, setRacha] = useState<number | null>(null)
  const [esPremium, setEsPremium] = useState(false)

  const SIMBOLOS_SIGNOS: Record<string, string> = {
    Aries: '♈', Tauro: '♉', Géminis: '♊', Cáncer: '♋',
    Leo: '♌', Virgo: '♍', Libra: '♎', Escorpio: '♏',
    Sagitario: '♐', Capricornio: '♑', Acuario: '♒', Piscis: '♓',
  }

  const hoy = new Date().toLocaleDateString(localeActual(), { weekday: 'long', day: 'numeric', month: 'long' })

  const bgStyle = {
    backgroundImage: 'url(/fondo-estrellas.webp)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }

  const ACCESOS_RAPIDOS = [
    { icono: '🃏', label: 'Carta del Día', ruta: '/tarot-diario' },
    { icono: '📊', label: 'Horóscopo', ruta: '/horoscopo' },
    { icono: '🌙', label: 'Luna', ruta: '/luna' },
    { icono: '🔮', label: 'Oracle Mix', ruta: '/oracle-mix' },
    { icono: '✨', label: 'Afirmaciones', ruta: '/afirmaciones' },
    { icono: '📖', label: 'Diario', ruta: '/diario' },
    { icono: '🪐', label: 'Tránsitos', ruta: '/transitos' },
    { icono: '💎', label: 'Cristales', ruta: '/cristales' },
  ]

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
    cargar()
  }, [])

  return (
    <div className="min-h-screen text-white flex flex-col relative" style={bgStyle}>
      <div className="absolute inset-0 bg-black/75" />

      <div className="relative z-10 w-full max-w-sm mx-auto flex flex-col px-4 py-8 gap-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/50 text-xs first-letter:uppercase">{hoy}</p>
            <p className="text-white text-xl font-bold">Hola, {nombre} ✨</p>
          </div>
          <div className="flex items-center gap-2">
            <SelectorIdioma compacto />
            <button
              onClick={() => window.location.href = '/guia'}
              className="bg-purple-600/40 border border-purple-400/50 rounded-full px-4 py-2 text-purple-300 text-xs font-semibold"
            >
              Guía IA
            </button>
            <button
              onClick={() => window.location.href = '/perfil'}
              className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-base hover:bg-white/20 transition"
            >
              {nombre.charAt(0).toUpperCase()}
            </button>
          </div>
        </div>

        {/* Racha de días */}
        {racha !== null && racha > 0 && (
          <div className="bg-amber-500/15 border border-amber-400/30 rounded-2xl p-3 backdrop-blur flex items-center gap-3">
            <span className="text-2xl">🔥</span>
            <div>
              <p className="text-amber-300 text-sm font-semibold">
                {racha} {racha === 1 ? 'día' : 'días'} seguidos
              </p>
              <p className="text-white/50 text-xs">Mantén tu racha espiritual</p>
            </div>
            {racha >= 7 && <span className="ml-auto text-amber-400 text-xs font-bold">🏆 Semana</span>}
            {racha >= 30 && <span className="ml-auto text-amber-400 text-xs font-bold">👑 Mes</span>}
          </div>
        )}

        {/* Banner premium si es free */}
        {!esPremium && (
          <button
            onClick={() => window.location.href = '/premium'}
            className="bg-gradient-to-r from-purple-900/60 to-pink-900/60 border border-purple-400/30 rounded-2xl p-4 text-left flex items-center gap-3"
          >
            <span className="text-2xl">✨</span>
            <div className="flex-1">
              <p className="text-white font-semibold text-sm">Descubre Semitua Premium</p>
              <p className="text-purple-300/70 text-xs">Más consultas con IA y todas las herramientas · desde €4,17/mes</p>
            </div>
            <span className="text-purple-300/50">›</span>
          </button>
        )}

        {/* Alerta retrógrado */}
        {retrogradosActivos.length > 0 && (
          <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-3 backdrop-blur">
            <p className="text-amber-300 text-xs font-semibold">
              ⚠️ {retrogradosActivos.map(r => `${r.planeta} Retrógrado`).join(' · ')}
            </p>
            <p className="text-white/50 text-xs mt-0.5">{retrogradosActivos[0]?.consejo}</p>
          </div>
        )}

        {/* Carta del día */}
        <button
          onClick={() => window.location.href = '/tarot-diario'}
          className="bg-white/8 border border-white/20 rounded-3xl p-5 backdrop-blur text-left hover:bg-white/12 transition"
          style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
        >
          <p className="text-purple-300 text-xs tracking-widest uppercase mb-2">Carta del día</p>
          <div className="flex items-center gap-4">
            <div className="w-12 h-20 rounded-lg overflow-hidden flex-shrink-0"
              style={{ boxShadow: '0 0 15px rgba(192,132,252,0.3)' }}>
              <img
                src={getImagenCarta(carta.nombre)}
                alt={carta.nombre}
                className="w-full h-full object-cover"
                crossOrigin="anonymous"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://www.sacred-texts.com/tarot/pkt/img/ar01.jpg'
                }}
              />
            </div>
            <div>
              <p className="text-white font-bold text-lg">{carta.nombre}</p>
              <p className="text-white/50 text-xs mt-1">{carta.keywords}</p>
              <p className="text-purple-300 text-xs mt-2">Ver interpretación →</p>
            </div>
          </div>
        </button>

        {/* Afirmación del día */}
        <div className="bg-purple-600/20 border border-purple-400/30 rounded-2xl p-4 backdrop-blur">
          <p className="text-purple-300 text-xs tracking-widest uppercase mb-2">Afirmación · {signo}</p>
          <p className="text-white text-sm leading-relaxed italic">"{afirmacion}"</p>
        </div>

        {/* Luna y Signo */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => window.location.href = '/luna'}
            className="bg-white/8 border border-white/20 rounded-2xl p-4 backdrop-blur text-center hover:bg-white/12 transition"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
          >
            <p className="text-3xl mb-1">{faseLunar.simbolo}</p>
            <p className="text-white font-semibold text-sm">{faseLunar.nombre}</p>
            <p className="text-white/40 text-xs mt-0.5">
              {faseLunar.diasHastaLunaLlena > 0
                ? `${faseLunar.diasHastaLunaLlena}d para luna llena`
                : '¡Luna llena hoy!'}
            </p>
          </button>
          <button
            onClick={() => window.location.href = '/horoscopo'}
            className="bg-white/8 border border-white/20 rounded-2xl p-4 backdrop-blur text-center hover:bg-white/12 transition"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
          >
            <p className="text-3xl mb-1" style={{ fontFamily: 'serif' }}>
              {SIMBOLOS_SIGNOS[signo] || '♌'}
            </p>
            <p className="text-white font-semibold text-sm">{signo}</p>
            <p className="text-white/40 text-xs mt-0.5">Tu horóscopo →</p>
          </button>
        </div>

        {/* Accesos rápidos */}
        <div>
          <p className="text-white/60 text-xs tracking-widest uppercase mb-3">Accesos rápidos</p>
          <div className="grid grid-cols-4 gap-2">
            {ACCESOS_RAPIDOS.map(item => (
              <button
                key={item.ruta}
                onClick={() => window.location.href = item.ruta}
                className="bg-white/8 border border-white/20 rounded-2xl py-3 flex flex-col items-center gap-1 hover:bg-white/15 transition backdrop-blur"
                style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
              >
                <span className="text-xl">{item.icono}</span>
                <span className="text-white/60 text-xs leading-tight text-center">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Explorar */}
        <button
          onClick={() => window.location.href = '/tradiciones'}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-5 rounded-full hover:opacity-90 transition"
          style={{ boxShadow: '0 0 20px rgba(139,92,246,0.4)' }}
        >
          Explorar más de 50 tradiciones espirituales
        </button>

        {/* Consulta un experto */}
        <button
          onClick={() => window.location.href = '/expertos'}
          className="bg-white/8 border border-white/20 rounded-3xl p-5 backdrop-blur text-left hover:bg-white/12 transition"
          style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-semibold">Consulta con un Experto</p>
              <p className="text-white/50 text-xs mt-1">Tarotistas y astrólogos reales · Chat en tiempo real</p>
            </div>
            <span className="text-purple-300 text-lg ml-3">›</span>
          </div>
        </button>

        {/* Footer */}
        <div className="flex justify-center gap-6 text-white/60 text-xs">
          <button onClick={() => window.location.href = '/perfil'} className="hover:text-white transition">Mi perfil</button>
          <button onClick={() => window.location.href = '/historial'} className="hover:text-white transition">Historial</button>
          <button onClick={() => window.location.href = '/diario'} className="hover:text-white transition">Diario</button>
          <button onClick={() => window.location.href = '/legal'} className="hover:text-white transition">Legal</button>
        </div>

      </div>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  )
} 
