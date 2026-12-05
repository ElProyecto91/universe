// src/pages/Runas.tsx

import { useState } from 'react'
import { limpiarMarkdown } from '../components/TextoIA'
import { sacarRunas, RUNAS } from '../lib/motores/runas'
import Compartir from '../components/Compartir'
import Paywall from '../components/Paywall'
import { bloqueaPlan } from '../lib/planUtils'
import Valoracion from '../components/Valoracion'
import DisclaimerIA from '../components/DisclaimerIA'
import { llamarGemini, useUserPlan, useAnalytics, registrarEvento } from '../lib/paginaHelper'
import { sePuedeReintentar } from '../lib/gemini'
import { guardarLectura } from '../hooks/useHistorial'

const RUNA_SVG: Record<string, string> = {
  'Fehu': '/runas/fehu.svg',
  'Uruz': '/runas/uruz.svg',
  'Thurisaz': '/runas/thurisaz.svg',
  'Ansuz': '/runas/ansuz.svg',
  'Raidho': '/runas/raido.svg',
  'Kenaz': '/runas/kaunaz.svg',
  'Gebo': '/runas/gebo.svg',
  'Wunjo': '/runas/wunjo.svg',
  'Hagalaz': '/runas/haglaz.svg',
  'Nauthiz': '/runas/naudiz.svg',
  'Isa': '/runas/isa.svg',
  'Jera': '/runas/jeran.svg',
  'Eihwaz': '/runas/iwaz.svg',
  'Perthro': '/runas/pertho.svg',
  'Algiz': '/runas/algiz.svg',
  'Sowilo': '/runas/sowilo.svg',
  'Tiwaz': '/runas/tiwaz.svg',
  'Berkano': '/runas/berkanan.svg',
  'Ehwaz': '/runas/ehwaz.svg',
  'Mannaz': '/runas/mannaz.svg',
  'Laguz': '/runas/laukaz.svg',
  'Ingwaz': '/runas/ingwaz.svg',
  'Dagaz': '/runas/dagaz.svg',
  'Othala': '/runas/othalan.svg',
}

const TIRADAS = [
  { id: 'una', nombre: '1 Runa', descripcion: 'Mensaje del día', cantidad: 1, premium: false },
  { id: 'tres', nombre: '3 Runas', descripcion: 'Pasado · Presente · Futuro', cantidad: 3, premium: true },
  { id: 'cinco', nombre: '5 Runas', descripcion: 'Lectura profunda', cantidad: 5, premium: true },
]

function RunaSVG({ nombre, invertida, size = 80 }: { nombre: string, invertida: boolean, size?: number }) {
  const src = RUNA_SVG[nombre]
  return (
    <div style={{
      width: size,
      height: size * 1.3,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at center, rgba(88,28,135,0.3) 0%, rgba(13,0,21,0.95) 70%)',
      borderRadius: 12,
      border: '1px solid rgba(139,92,246,0.4)',
      transform: invertida ? 'rotate(180deg)' : 'none',
      flexShrink: 0,
    }}>
      {src ? (
        <img
          src={src}
          alt={nombre}
          style={{
            width: size * 0.5,
            height: size * 0.7,
            objectFit: 'contain',
            filter: 'invert(1) sepia(1) saturate(2) hue-rotate(240deg) brightness(1.4)',
          }}
        />
      ) : (
        <span style={{ fontSize: size * 0.45, color: 'rgba(167,139,250,0.9)', fontFamily: 'serif' }}>
          {RUNAS.find(r => r.nombre === nombre)?.simbolo || '?'}
        </span>
      )}
    </div>
  )
}

export default function Runas() {
  const [fase, setFase] = useState<'elegir' | 'resultado'>('elegir')
  const [runas, setRunas] = useState<any[]>([])
  const [interpretacion, setInterpretacion] = useState('')
  const [cargando, setCargando] = useState(false)
  const [mostrarPaywall, setMostrarPaywall] = useState(false)
  const [tiradaActual, setTiradaActual] = useState<typeof TIRADAS[0] | null>(null)
  const [avisoFallo, setAvisoFallo] = useState('')
  const [reintentoPosible, setReintentoPosible] = useState(false)
  const nombre = localStorage.getItem('nombre') || 'viajero'

  const { esPremium, userId } = useUserPlan()
  useAnalytics('runas')

  const bgStyle = {
    backgroundImage: 'url(/fondo-estrellas.webp)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }

  const lanzar = async (t: typeof TIRADAS[0]) => {
    if (t.premium && bloqueaPlan(esPremium)) {
      setMostrarPaywall(true)
      registrarEvento({ herramienta: 'runas', accion: 'paywall_mostrado', user_id: userId })
      return
    }

    const runasSeleccionadas = sacarRunas(t.cantidad)
    setRunas(runasSeleccionadas)
    setTiradaActual(t)
    setFase('resultado')
    registrarEvento({ herramienta: 'runas', accion: 'tirada_iniciada', user_id: userId })
    await interpretar(t, runasSeleccionadas)
  }

  // Pide la interpretación de unas runas ya sacadas. Si falla, las runas se conservan para
  // reintentar sin volver a tirar. Un fallo no se presenta nunca como lectura.
  const interpretar = async (t: typeof TIRADAS[0], runasSeleccionadas: any[]) => {
    const t0 = Date.now()
    setCargando(true)
    setAvisoFallo('')
    setReintentoPosible(false)

    const descripcionRunas = runasSeleccionadas.map(r =>
      `${r.simbolo} ${r.nombre}${r.estaInvertida ? ' (invertida)' : ''}: ${r.keywords}`
    ).join('\n')

    const result = await llamarGemini({
      herramienta: 'runas',
      prompt: [
        'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.',
        'Eres un experto en runas germánicas con conocimiento profundo tanto de su historia como de su uso moderno en adivinación.',
        '',
        `Nombre: ${nombre}`,
        `Tirada: ${t.descripcion}`,
        'Runas obtenidas:',
        descripcionRunas,
        '',
        `Escribe una interpretación rúnica de 3-4 párrafos. Primero describe la energía general de la tirada. Luego interpreta cada runa en su posición. Conecta los mensajes entre sí. Termina con una pregunta de reflexión. Habla directamente a ${nombre}.`,
      ].join('\n'),
      userId,
      usarLite: false,
      cacheable: false,
      maxTokens: 3200,
    })

    if (!result.error && result.texto) {
      setInterpretacion(limpiarMarkdown(result.texto))
      registrarEvento({ herramienta: 'runas', accion: 'lectura_ia', tiempo_respuesta_ms: Date.now() - t0, user_id: userId })
      guardarLectura({
        herramienta: 'runas',
        titulo: `Tirada: ${t.descripcion} · ${runasSeleccionadas.map(r => r.simbolo).join(' ')}`,
        contenido: result.texto,
        metadatos: { tirada: t.id, runas: runasSeleccionadas.map(r => ({ nombre: r.nombre, simbolo: r.simbolo, invertida: r.estaInvertida })) },
      })
    } else {
      setInterpretacion('')
      setAvisoFallo(result.error || 'Las runas necesitan un momento. Inténtalo de nuevo en unos segundos.')
      // Un cupo agotado no se arregla repitiendo; lo demás suele arreglarse en segundos
      setReintentoPosible(sePuedeReintentar(result.codigo))
    }
    setCargando(false)
  }

  return (
    <div className="min-h-screen text-white flex flex-col relative" style={bgStyle}>
      <div className="absolute inset-0 bg-black/75" />

      {mostrarPaywall && (
        <Paywall
          motivo="herramienta"
          herramienta="Tiradas de Runas completas"
          onCerrar={() => setMostrarPaywall(false)}
        />
      )}

      <div className="relative z-10 w-full max-w-sm mx-auto flex flex-col px-6 py-10 gap-6">

        <div className="flex items-center">
          <button onClick={() => window.location.href = '/tradiciones'} className="text-purple-300 text-sm">← Volver</button>
          <div className="flex-1 text-center">
            <p className="text-white font-semibold text-sm">Runas · ᚠᚢᚦᚨᚱ</p>
            <p className="text-purple-300 text-xs">Tradición germánica · Reconstrucción moderna</p>
          </div>
        </div>

        {fase === 'elegir' && (
          <div className="flex flex-col gap-5">

            {/* Hero — muestra 8 runas decorativas */}
            <div className="flex justify-center gap-3 flex-wrap py-2">
              {RUNAS.slice(0, 8).map(r => (
                <div key={r.nombre} style={{
                  width: 44, height: 58,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(88,28,135,0.2)',
                  borderRadius: 8,
                  border: '1px solid rgba(139,92,246,0.25)',
                }}>
                  {RUNA_SVG[r.nombre] ? (
                    <img
                      src={RUNA_SVG[r.nombre]}
                      alt={r.nombre}
                      style={{
                        width: 22, height: 30,
                        objectFit: 'contain',
                        filter: 'invert(1) sepia(1) saturate(2) hue-rotate(240deg) brightness(1.2)',
                        opacity: 0.7,
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: 20, color: 'rgba(167,139,250,0.6)', fontFamily: 'serif' }}>{r.simbolo}</span>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur">
              <p className="text-white/60 text-sm leading-relaxed">
                Las runas son un sistema de escritura germánico histórico. Su uso moderno en adivinación es principalmente una reconstrucción contemporánea inspirada en fuentes históricas y poéticas nórdicas.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {TIRADAS.map(t => (
                <button
                  key={t.id}
                  onClick={() => lanzar(t)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-left hover:bg-purple-600/20 hover:border-purple-500/40 transition backdrop-blur"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-semibold">{t.nombre}</p>
                      <p className="text-purple-300/70 text-xs mt-1">{t.descripcion}</p>
                    </div>
                    {t.premium && bloqueaPlan(esPremium) && (
                      <span className="text-xs bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full">✨ Premium</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {fase === 'resultado' && (
          <div className="flex flex-col gap-5">

            {/* Runas con imagen real */}
            <div className="flex gap-3 flex-wrap justify-center py-2">
              {runas.map((r, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <RunaSVG nombre={r.nombre} invertida={r.estaInvertida} size={runas.length === 1 ? 120 : runas.length <= 3 ? 80 : 64} />
                  <p className="text-white text-xs font-medium text-center" style={{ maxWidth: 80 }}>{r.nombre}</p>
                  {r.estaInvertida && <p className="text-purple-400 text-xs">Invertida</p>}
                  <p className="text-white/40 text-xs text-center" style={{ maxWidth: 80 }}>
                    {r.keywords.split(' · ')[0]}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur">
              <p className="text-purple-300 text-xs tracking-widest uppercase mb-3">Interpretación</p>
              {cargando ? (
                <div className="flex gap-2 py-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              ) : avisoFallo ? (
                <div className="flex flex-col gap-3">
                  <p className="text-white/50 text-sm leading-relaxed">{avisoFallo}</p>
                  {reintentoPosible && tiradaActual && (
                    <button onClick={() => interpretar(tiradaActual, runas)}
                      className="self-start bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-2 px-5 rounded-full hover:opacity-90 transition">
                      Pedir la interpretación otra vez
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap">{interpretacion}</p>
              )}
            </div>

            {!cargando && interpretacion && !avisoFallo && (
              <>
                <DisclaimerIA />
                <Valoracion herramienta="runas" userId={userId} />
                <Compartir
                  titulo={`Mi tirada de Runas: ${runas.map(r => r.simbolo).join(' ')}`}
                  texto={interpretacion}
                  hashtags={['Runas', 'Universe', 'Norse', 'Runes']}
                />
              </>
            )}

            <div className="flex flex-col gap-3">
              <button onClick={() => window.location.href = '/guia'}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full">
                Explorar con mi Guía IA
              </button>
              <button onClick={() => { setFase('elegir'); setRunas([]); setInterpretacion(''); setAvisoFallo('') }}
                className="w-full text-purple-300/60 text-sm py-2">
                Nueva tirada
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}