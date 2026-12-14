import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserPlan } from '../hooks/useUserPlan'
import { bloqueaPlan } from '../lib/planUtils'
import { useAnalytics } from '../hooks/useAnalytics'
import { guardarLectura } from '../hooks/useHistorial'
import { llamarGemini } from '../lib/gemini'
import Compartir from '../components/Compartir'
import Valoracion from '../components/Valoracion'
import DisclaimerIA from '../components/DisclaimerIA'
import PageLayout from '../components/PageLayout'
import TextoIA from '../components/TextoIA'
import { localeActual } from '../i18n/motor'
import { calcularTransitos } from '../lib/posicionesPlanetas'

const HERRAMIENTA = 'transitos'

export default function Transitos() {
  const navigate  = useNavigate()
  const userPlan  = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [interpretacion, setInterpretacion] = useState('')
  const [cargando,       setCargando]       = useState(false)
  const [generado,       setGenerado]       = useState(false)
  const [errorMsg,       setErrorMsg]       = useState('')
  const [yaValorado,     setYaValorado]     = useState(false)
  const lecturaGuardadaRef                  = useRef(false)

  const nombre   = localStorage.getItem('nombre') || 'viajero'
  const signo    = localStorage.getItem('signo')  || 'Leo'
  const fechaHoy = new Date().toISOString().split('T')[0]
  const hoy      = new Date()

  const transitos = calcularTransitos(hoy)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
  }, [userPlan.cargando])

  if (!userPlan.cargando && bloqueaPlan(userPlan.esPremium)) {
    analytics.registrarPaywall(); navigate('/premium'); return null
  }

  const generar = async () => {
    setGenerado(true); setCargando(true); setErrorMsg('')
    const t0 = Date.now()

    const resumenTransitos = transitos
      .map(p => `${p.nombre} en ${p.signo} ${p.grado}°${p.retrogrado ? ' (R)' : ''}`)
      .join(', ')

    const retrogrados = transitos.filter(p => p.retrogrado).map(p => p.nombre).join(', ') || 'ninguno'

    try {
      const prompt = [
        'Eres una astróloga experta en tránsitos planetarios y su influencia espiritual.',
        'Responde SOLO con texto en español, en prosa continua. Sin asteriscos, sin guiones, sin cursivas, sin negritas, sin numeración, sin markdown.',
        'No empieces nunca con saludos ni con el nombre del usuario.',
        'Cada párrafo tiene máximo 3 frases cortas. Es obligatorio completar los 3 párrafos.',
        '',
        `El usuario se llama ${nombre}, su signo solar es ${signo}.`,
        `Fecha de hoy: ${fechaHoy}.`,
        `Posiciones planetarias actuales: ${resumenTransitos}.`,
        `Planetas retrógrados: ${retrogrados}.`,
        '',
        'Escribe exactamente 3 párrafos separados por línea en blanco.',
        `Párrafo 1: los tránsitos más significativos de este momento y su energía colectiva general.`,
        `Párrafo 2: cómo estos tránsitos afectan específicamente a ${signo} — oportunidades y desafíos.`,
        'Párrafo 3: un consejo práctico y espiritual para navegar esta energía planetaria hoy.',
        '',
        'Tono astrológico, evocador y práctico. Termina en punto.',
      ].join('\n')

      const result = await llamarGemini({
        herramienta: HERRAMIENTA, prompt,
        userId: userPlan.userId, usarLite: true,
        cacheable: false, maxTokens: 400,
      })

      if (!result.error && result.texto) {
        setInterpretacion(result.texto)
        analytics.registrarLectura({ desdCache: false, tiempoMs: Date.now() - t0, modeloIa: result.modelo })
        if (!lecturaGuardadaRef.current) {
          lecturaGuardadaRef.current = true
          await guardarLectura({
            herramienta: HERRAMIENTA,
            titulo: `Tránsitos · ${signo} · ${fechaHoy}`,
            contenido: `Posiciones: ${resumenTransitos}\n\n${result.texto}`,
            metadatos: { fecha: fechaHoy, nombre, signo },
          })
        }
      } else {
        setErrorMsg(result.error || 'Los planetas guardan silencio. Inténtalo de nuevo.')
      }
    } catch (err) {
      console.error('[Transitos]', err)
      setErrorMsg('El universo necesita un momento. Inténtalo de nuevo en unos segundos.')
    } finally {
      setCargando(false)
    }
  }

  const handleValorar = (valor: 1 | -1) => {
    if (yaValorado) return
    setYaValorado(true)
    analytics.registrarValoracion(valor)
  }

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center">
          <button onClick={() => navigate('/tradiciones')} className="text-purple-300 text-sm">← Volver</button>
          <div className="flex-1 text-center">
            <p className="text-white font-semibold text-sm">Tránsitos Astrales</p>
            <p className="text-purple-300 text-xs">Ciclos planetarios actuales</p>
          </div>
          <span className="text-purple-400 text-xs border border-purple-400/30 rounded-full px-2 py-0.5">✨ Premium</span>
        </div>

        {/* Fecha */}
        <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-4 text-center">
          <p className="text-purple-400 text-xs tracking-widest uppercase mb-1">Posiciones planetarias</p>
          <p className="text-white/50 text-xs">
            {hoy.toLocaleDateString(localeActual(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Planetas */}
        <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
          <div className="flex flex-col gap-3">
            {transitos.map(p => (
              <div key={p.nombre} className="flex items-center gap-3">
                <p className="text-xl w-8 text-center">{p.emoji}</p>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-white text-sm font-semibold">{p.nombre}</p>
                    {p.retrogrado && (
                      <span className="text-red-400 text-xs border border-red-400/30 rounded-full px-1.5 py-0.5">℞</span>
                    )}
                  </div>
                  <p className="text-white/40 text-xs">{p.keywords}</p>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm">{p.signoEmoji} {p.signo}</p>
                  <p className="text-white/40 text-xs">{p.grado}°</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {!generado ? (
          <div className="flex flex-col gap-3">
            <DisclaimerIA compact />
            <button
              onClick={generar}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition"
            >Leer los tránsitos</button>
          </div>
        ) : (
          <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-6">
            <p className="text-purple-400 text-xs tracking-widest uppercase mb-4">Interpretación</p>
            {cargando ? (
              <div className="flex gap-2 py-2">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            ) : errorMsg
              ? <p className="text-red-300 text-sm">{errorMsg}</p>
              : <TextoIA texto={interpretacion} />
            }
          </div>
        )}

        {!cargando && interpretacion && (
          <>
            <DisclaimerIA />
            <Valoracion onValorar={handleValorar} />
            <Compartir
              titulo={`Tránsitos Astrales · ${signo}`}
              texto={interpretacion}
              hashtags={['Semitua', 'Transitos', 'Astrologia']}
            />
            <button onClick={() => navigate('/guia')} className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition">Explorar con mi Guía IA</button>
          </>
        )}
      </div>
    </PageLayout>
  )
}