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

const HERRAMIENTA = 'tarot78'

const IMAGEN_CARTA: Record<string, string> = {
  // ARCANOS MAYORES — minúsculas
  'El Loco':                '/tarot/m/fool.webp',
  'El Mago':                '/tarot/m/magician.webp',
  'La Sacerdotisa':         '/tarot/m/priestess.webp',
  'La Emperatriz':          '/tarot/m/empress.webp',
  'El Emperador':           '/tarot/m/emperor.webp',
  'El Sumo Sacerdote':      '/tarot/m/hierophant.webp',
  'Los Amantes':            '/tarot/m/lovers.webp',
  'El Carro':               '/tarot/m/chariot.webp',
  'La Fuerza':              '/tarot/m/strength.webp',
  'El Ermitaño':            '/tarot/m/hermit.webp',
  'La Rueda de la Fortuna': '/tarot/m/wheel.webp',
  'La Justicia':            '/tarot/m/justice.webp',
  'El Colgado':             '/tarot/m/hanged.webp',
  'La Muerte':              '/tarot/m/death.webp',
  'La Templanza':           '/tarot/m/temperance.webp',
  'El Diablo':              '/tarot/m/devil.webp',
  'La Torre':               '/tarot/m/tower.webp',
  'La Estrella':            '/tarot/m/star.webp',
  'La Luna':                '/tarot/m/moon.webp',
  'El Sol':                 '/tarot/m/sun.webp',
  'El Juicio':              '/tarot/m/judgement.webp',
  'El Mundo':               '/tarot/m/world.webp',
  // BASTOS — mayúscula inicial
  'As de Bastos':           '/tarot/m/Wands01.webp',
  'Dos de Bastos':          '/tarot/m/Wands02.webp',
  'Tres de Bastos':         '/tarot/m/Wands03.webp',
  'Cuatro de Bastos':       '/tarot/m/Wands04.webp',
  'Cinco de Bastos':        '/tarot/m/Wands05.webp',
  'Seis de Bastos':         '/tarot/m/Wands06.webp',
  'Siete de Bastos':        '/tarot/m/Wands07.webp',
  'Ocho de Bastos':         '/tarot/m/Wands08.webp',
  'Nueve de Bastos':        '/tarot/m/Wands09.webp',
  'Diez de Bastos':         '/tarot/m/Wands10.webp',
  'Sota de Bastos':         '/tarot/m/Wands11.webp',
  'Caballero de Bastos':    '/tarot/m/Wands12.webp',
  'Reina de Bastos':        '/tarot/m/Wands13.webp',
  'Rey de Bastos':          '/tarot/m/Wands14.webp',
  // COPAS
  'As de Copas':            '/tarot/m/Cups01.webp',
  'Dos de Copas':           '/tarot/m/Cups02.webp',
  'Tres de Copas':          '/tarot/m/Cups03.webp',
  'Cuatro de Copas':        '/tarot/m/Cups04.webp',
  'Cinco de Copas':         '/tarot/m/Cups05.webp',
  'Seis de Copas':          '/tarot/m/Cups06.webp',
  'Siete de Copas':         '/tarot/m/Cups07.webp',
  'Ocho de Copas':          '/tarot/m/Cups08.webp',
  'Nueve de Copas':         '/tarot/m/Cups09.webp',
  'Diez de Copas':          '/tarot/m/Cups10.webp',
  'Sota de Copas':          '/tarot/m/Cups11.webp',
  'Caballero de Copas':     '/tarot/m/Cups12.webp',
  'Reina de Copas':         '/tarot/m/Cups13.webp',
  'Rey de Copas':           '/tarot/m/Cups14.webp',
  // ESPADAS
  'As de Espadas':          '/tarot/m/Swords01.webp',
  'Dos de Espadas':         '/tarot/m/Swords02.webp',
  'Tres de Espadas':        '/tarot/m/Swords03.webp',
  'Cuatro de Espadas':      '/tarot/m/Swords04.webp',
  'Cinco de Espadas':       '/tarot/m/Swords05.webp',
  'Seis de Espadas':        '/tarot/m/Swords06.webp',
  'Siete de Espadas':       '/tarot/m/Swords07.webp',
  'Ocho de Espadas':        '/tarot/m/Swords08.webp',
  'Nueve de Espadas':       '/tarot/m/Swords09.webp',
  'Diez de Espadas':        '/tarot/m/Swords10.webp',
  'Sota de Espadas':        '/tarot/m/Swords11.webp',
  'Caballero de Espadas':   '/tarot/m/Swords12.webp',
  'Reina de Espadas':       '/tarot/m/Swords13.webp',
  'Rey de Espadas':         '/tarot/m/Swords14.webp',
  // OROS
  'As de Oros':             '/tarot/m/Pents01.webp',
  'Dos de Oros':            '/tarot/m/Pents02.webp',
  'Tres de Oros':           '/tarot/m/Pents03.webp',
  'Cuatro de Oros':         '/tarot/m/Pents04.webp',
  'Cinco de Oros':          '/tarot/m/Pents05.webp',
  'Seis de Oros':           '/tarot/m/Pents06.webp',
  'Siete de Oros':          '/tarot/m/Pents07.webp',
  'Ocho de Oros':           '/tarot/m/Pents08.webp',
  'Nueve de Oros':          '/tarot/m/Pents09.webp',
  'Diez de Oros':           '/tarot/m/Pents10.webp',
  'Sota de Oros':           '/tarot/m/Pents11.webp',
  'Caballero de Oros':      '/tarot/m/Pents12.webp',
  'Reina de Oros':          '/tarot/m/Pents13.webp',
  'Rey de Oros':            '/tarot/m/Pents14.webp',
}

const CARTAS_VALIDAS = Object.keys(IMAGEN_CARTA)

function CartaImagen({ nombre }: { nombre: string }) {
  const src = IMAGEN_CARTA[nombre]
  const [error, setError] = useState(false)

  if (src && !error) {
    return (
      <img
        src={src}
        alt={nombre}
        className="w-full h-full object-cover rounded-xl"
        onError={() => setError(true)}
      />
    )
  }

  return (
    <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="120" height="200" fill="#1a0f2e" rx="8"/>
      <rect x="4" y="4" width="112" height="192" fill="none" stroke="#c084fc" strokeWidth="1" rx="6"/>
      {[...Array(5)].map((_, i) => (
        <ellipse key={i} cx="60" cy="90" rx={15 + i * 12} ry={20 + i * 15} fill="none" stroke="#7c3aed" strokeWidth="0.5" opacity={0.7 - i * 0.1}/>
      ))}
      <circle cx="60" cy="90" r="3" fill="#c084fc"/>
      <text x="60" y="155" textAnchor="middle" fill="#c084fc" fontSize="7" fontFamily="serif">{nombre}</text>
    </svg>
  )
}

export default function Tarot78() {
  const navigate  = useNavigate()
  const userPlan  = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [pregunta,       setPregunta]       = useState('')
  const [interpretacion, setInterpretacion] = useState('')
  const [cartaNombre,    setCartaNombre]    = useState('')
  const [cargando,       setCargando]       = useState(false)
  const [fase,           setFase]           = useState<'preguntar' | 'resultado'>('preguntar')
  const [errorMsg,       setErrorMsg]       = useState('')
  const [yaValorado,     setYaValorado]     = useState(false)
  const lecturaGuardadaRef                  = useRef(false)

  const nombre   = localStorage.getItem('nombre') || 'viajero'
  const signo    = localStorage.getItem('signo')  || 'Leo'
  const fechaHoy = new Date().toISOString().split('T')[0]

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
  }, [userPlan.cargando])

  if (!userPlan.cargando && bloqueaPlan(userPlan.esPremium)) {
    analytics.registrarPaywall(); navigate('/premium'); return null
  }

  const consultar = async () => {
    if (!pregunta.trim()) return
    setFase('resultado'); setCargando(true); setErrorMsg('')
    const t0 = Date.now()

    try {
      // ── Llamada 1: elegir la carta (Flash) ─────────────
      const promptCarta = [
        'Responde ÚNICAMENTE con el nombre de una carta de tarot. NADA MÁS.',
        'Sin JSON, sin explicaciones, sin puntos, sin comillas, sin markdown.',
        'EJEMPLO de respuesta correcta: La Fuerza',
        'EJEMPLO de respuesta incorrecta: {"carta": "La Fuerza"}',
        '',
        `Consulta: "${pregunta}". Signo: ${signo}.`,
        '',
        'Elige la carta más relevante de esta lista y escribe SOLO su nombre:',
        CARTAS_VALIDAS.join(', '),
      ].join('\n')

      const resultCarta = await llamarGemini({
        herramienta: HERRAMIENTA, prompt: promptCarta,
        userId: userPlan.userId, usarLite: false,
        cacheable: false, maxTokens: 30,
      })

      const nombreRaw = resultCarta.texto
        ?.trim()
        .replace(/["\{\}\[\]]/g, '')
        .replace(/\n/g, '')
        .trim() ?? ''

      const cartaValida = CARTAS_VALIDAS.find(
        c => nombreRaw.toLowerCase().includes(c.toLowerCase())
      ) ?? CARTAS_VALIDAS.find(
        c => c.toLowerCase().includes(nombreRaw.toLowerCase())
      ) ?? nombreRaw

      setCartaNombre(cartaValida)

      await new Promise(r => setTimeout(r, 500))

      // ── Llamada 2: interpretación (Lite) ────────────────
      const promptLectura = [
        'Eres un tarotista experto en las 78 cartas del Tarot Rider-Waite.',
        'Responde SOLO con texto en español, en prosa continua. Sin asteriscos, sin guiones, sin cursivas, sin negritas, sin numeración, sin markdown.',
        'No empieces nunca con saludos ni con el nombre del usuario.',
        'Cada párrafo tiene máximo 3 frases cortas. Es obligatorio completar los 3 párrafos.',
        '',
        `El usuario se llama ${nombre}, su signo es ${signo}.`,
        `Consulta: "${pregunta}"`,
        `La carta elegida es: ${cartaValida}`,
        '',
        'Escribe exactamente 3 párrafos separados por línea en blanco.',
        'Párrafo 1: la energía de esta carta y su simbolismo principal.',
        'Párrafo 2: el mensaje de esta carta en relación directa con la consulta.',
        'Párrafo 3: un consejo o acción concreta que la carta sugiere para este momento.',
        '',
        'Tono sabio, poético y directo. Termina en punto.',
      ].join('\n')

      const resultLectura = await llamarGemini({
        herramienta: HERRAMIENTA, prompt: promptLectura,
        userId: userPlan.userId, usarLite: true,
        cacheable: false, maxTokens: 400,
      })

      if (!resultLectura.error && resultLectura.texto) {
        setInterpretacion(resultLectura.texto)
        analytics.registrarLectura({ desdCache: false, tiempoMs: Date.now() - t0, modeloIa: resultLectura.modelo })
        if (!lecturaGuardadaRef.current) {
          lecturaGuardadaRef.current = true
          await guardarLectura({
            herramienta: HERRAMIENTA,
            titulo: `Tarot 78: ${cartaValida} · ${fechaHoy}`,
            contenido: `Consulta: "${pregunta}"\nCarta: ${cartaValida}\n\n${resultLectura.texto}`,
            metadatos: { pregunta, fecha: fechaHoy, nombre, signo, carta: cartaValida },
          })
        }
      } else {
        setErrorMsg(resultLectura.error || 'El universo guarda silencio. Inténtalo de nuevo.')
      }
    } catch (err) {
      console.error('[Tarot78]', err)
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

  const resetear = () => {
    setFase('preguntar')
    setInterpretacion('')
    setCartaNombre('')
    setErrorMsg('')
    lecturaGuardadaRef.current = false
  }

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center">
          <button
            onClick={() => fase === 'resultado' ? resetear() : navigate('/tradiciones')}
            className="text-purple-300 text-sm"
          >← Volver</button>
          <div className="flex-1 text-center">
            <p className="text-white font-semibold text-sm">Tarot 78 Cartas</p>
            <p className="text-purple-300 text-xs">Arcanos mayores y menores</p>
          </div>
          <span className="text-purple-400 text-xs border border-purple-400/30 rounded-full px-2 py-0.5">✨ Premium</span>
        </div>

        {fase === 'preguntar' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-6">
              <p className="text-purple-400 text-xs tracking-widest uppercase mb-3">Tu pregunta o situación</p>
              <textarea
                value={pregunta}
                onChange={e => setPregunta(e.target.value)}
                placeholder="¿Qué quieres explorar?"
                rows={4}
                className="w-full bg-transparent text-white text-sm resize-none outline-none placeholder-white/30"
              />
            </div>
            <DisclaimerIA compact />
            <button
              onClick={consultar}
              disabled={!pregunta.trim()}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition disabled:opacity-40"
            >Consultar</button>
          </div>
        )}

        {fase === 'resultado' && (
          <div className="flex flex-col gap-4">
            <div className="bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3">
              <p className="text-white/50 text-xs italic">"{pregunta}"</p>
            </div>

            {cartaNombre ? (
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-36 h-56 rounded-xl overflow-hidden"
                  style={{ boxShadow: '0 0 40px rgba(192,132,252,0.5)' }}
                >
                  <CartaImagen nombre={cartaNombre} />
                </div>
                <p className="text-white font-bold text-xl text-center">{cartaNombre}</p>
              </div>
            ) : (
              <div className="flex justify-center py-4">
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}

            <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-6">
              <p className="text-purple-400 text-xs tracking-widest uppercase mb-4">Interpretación</p>
              {cargando && !interpretacion ? (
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

            {!cargando && interpretacion && (
              <>
                <DisclaimerIA />
                <Valoracion onValorar={handleValorar} />
                <Compartir
                  titulo={`Tarot 78: ${cartaNombre}`}
                  texto={`${cartaNombre}\n\n${interpretacion}`}
                  hashtags={['Semitua', 'Tarot78']}
                />
                <button onClick={() => navigate('/guia')} className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition">Explorar con mi Guía IA</button>
                <button onClick={resetear} className="w-full text-purple-300/60 text-sm py-2">Nueva consulta</button>
              </>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  )
}