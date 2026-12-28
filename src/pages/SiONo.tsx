// src/pages/SiONo.tsx
// ============================================================
// Semitua — Tarot Sí o No (/tarot-si-o-no) y péndulo digital (/pendulo-si-o-no)
// Un mismo componente con dos modos. Públicas, sin IA y sin guardar la pregunta: no sale del dispositivo.
// La respuesta de cada carta es la de la tradición del tarot; el péndulo lo decide el azar y lo dice con
// claridad. Reflexión, nunca predicción (src/lib/siONo.ts).
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t } from '../i18n/motor'
import { RUTA_PENDULO, RUTA_TAROT, consultarPendulo, sacarCarta, type CartaSiNo, type Respuesta } from '../lib/siONo'
import FotoTradicion from '../components/FotoTradicion'

type Modo = 'tarot' | 'pendulo'
type Fase = 'inicio' | 'esperando' | 'resultado'

const ETIQUETA: Record<Respuesta, string> = { si: 'Sí', no: 'No', quiza: 'Quizá' }

const COLOR: Record<Respuesta, { borde: string; texto: string }> = {
  si: { borde: 'border-emerald-400/50', texto: 'text-emerald-300' },
  no: { borde: 'border-rose-400/50', texto: 'text-rose-300' },
  quiza: { borde: 'border-amber-400/50', texto: 'text-amber-300' },
}

const EXPLICACION_TAROT: Record<Respuesta, string> = {
  si: 'La carta apoya esta decisión: la energía que muestra va en la dirección de avanzar. Aun así, la decisión es tuya y conviene mirar los detalles.',
  no: 'La carta pide frenar: lo que muestra sugiere que ahora no es el mejor momento o que hay algo que revisar antes de seguir.',
  quiza: 'La carta no se inclina hacia ningún lado: pide más información, más tiempo o formular mejor la pregunta.',
}

const EXPLICACION_PENDULO: Record<Respuesta, string> = {
  si: 'El péndulo se balancea de arriba abajo: la respuesta es sí.',
  no: 'El péndulo se balancea de lado a lado: la respuesta es no.',
  quiza: 'El péndulo gira en círculos: aún no está claro. Prueba a plantear la pregunta de otra forma o a esperar.',
}

const PREGUNTA: Record<Respuesta, string> = {
  si: '¿Qué sentiste al verlo: alivio o una duda? Esa reacción también cuenta.',
  no: '¿Qué sentiste al verlo: decepción o alivio? Esa reacción también cuenta.',
  quiza: '¿Qué información te falta para poder decidir?',
}

const MOVIMIENTO: Record<Respuesta, string> = { si: '↕', no: '↔', quiza: '⟳' }

const sinMovimiento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ── Péndulo ──────────────────────────────────────────────────

const RADIO = 80

/** Fotogramas de la bolita vista desde arriba: sube y baja (sí), va y viene de lado (no) o gira (quizá / espera). */
function fotogramas(modo: Respuesta | 'espera'): Keyframe[] {
  const giro = (r: number): Keyframe[] => [
    { transform: `rotate(0deg) translateX(${r}px) rotate(0deg)` },
    { transform: `rotate(360deg) translateX(${r}px) rotate(-360deg)` },
  ]
  if (modo === 'espera') return giro(18)
  if (modo === 'quiza') return giro(RADIO - 10)
  const eje = modo === 'si' ? 'Y' : 'X'
  return [
    { transform: `translate${eje}(0)`, easing: 'ease-out' },
    { transform: `translate${eje}(-${RADIO}px)`, easing: 'ease-in-out' },
    { transform: `translate${eje}(0)`, easing: 'ease-in' },
    { transform: `translate${eje}(${RADIO}px)`, easing: 'ease-in-out' },
    { transform: `translate${eje}(0)` },
  ]
}

function Pendulo({ movimiento }: { movimiento: Respuesta | 'espera' | null }) {
  const bola = useRef<HTMLDivElement>(null)
  const anim = useRef<Animation | null>(null)

  useEffect(() => {
    anim.current?.cancel()
    anim.current = null
    const el = bola.current
    if (!movimiento || !el || !el.animate || sinMovimiento()) return
    const duracion = movimiento === 'espera' ? 1200 : movimiento === 'quiza' ? 3200 : 2200
    anim.current = el.animate(fotogramas(movimiento), { duration: duracion, iterations: Infinity, easing: 'linear' })
    return () => { anim.current?.cancel() }
  }, [movimiento])

  return (
    <div
      className="relative mx-auto rounded-full border border-white/15 bg-[#0d0015]"
      style={{ width: RADIO * 2 + 56, height: RADIO * 2 + 56 }}
      role="img"
      aria-label="Péndulo visto desde arriba"
    >
      <div className="absolute left-1/2 top-3 bottom-3 w-px bg-white/15" />
      <div className="absolute top-1/2 left-3 right-3 h-px bg-white/15" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          ref={bola}
          className="w-9 h-9 rounded-full"
          style={{ background: 'radial-gradient(circle at 35% 30%, #f6d36b, #C8980A 60%, #7a5a05)', boxShadow: '0 0 18px rgba(200,152,10,0.55)' }}
        />
      </div>
    </div>
  )
}

// ── Carta ────────────────────────────────────────────────────

function Dorso() {
  return (
    <div className="mx-auto w-40 aspect-[2/3] rounded-2xl bg-[#0d0015] border border-purple-500/50 flex items-center justify-center animate-pulse motion-reduce:animate-none">
      <span className="text-purple-300 text-5xl" aria-hidden="true">✦</span>
    </div>
  )
}

function Veredicto({ r }: { r: Respuesta }) {
  return (
    <div className={`bg-[#0d0015] border ${COLOR[r].borde} rounded-3xl p-6 text-center`}>
      <p className={`${COLOR[r].texto} font-bold text-5xl`}>{ETIQUETA[r]}</p>
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function SiONo({ modo }: { modo: Modo }) {
  const navigate = useNavigate()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(modo === 'tarot' ? 'tarot-si-o-no' : 'pendulo-si-o-no', userPlan.esPremium)

  const [pregunta, setPregunta] = useState('')
  const [fase, setFase] = useState<Fase>('inicio')
  const [carta, setCarta] = useState<CartaSiNo | null>(null)
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const esTarot = modo === 'tarot'

  // Al cambiar de modo (misma página, otra ruta) se vuelve al principio
  useEffect(() => {
    setFase('inicio'); setCarta(null); setRespuesta(null)
    return () => { if (temporizador.current) clearTimeout(temporizador.current) }
  }, [modo])

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const consultar = () => {
    if (fase === 'esperando') return
    setFase('esperando'); setCarta(null); setRespuesta(null)
    const espera = sinMovimiento() ? 500 : esTarot ? 1300 : 2600
    temporizador.current = setTimeout(() => {
      if (esTarot) { const c = sacarCarta(); setCarta(c); setRespuesta(c.respuesta) }
      else setRespuesta(consultarPendulo())
      setFase('resultado')
      analytics.registrarLectura({ desdCache: false })
    }, espera)
  }

  const otraRuta = esTarot ? RUTA_PENDULO : RUTA_TAROT
  const titulo = esTarot ? 'Tarot Sí o No' : 'Péndulo Sí o No'
  const textoCompartir = respuesta
    ? esTarot && carta ? t('{0}: {1}.', [t(carta.nombre), t(ETIQUETA[respuesta])]) : t('El péndulo dice: {0}.', [t(ETIQUETA[respuesta])])
    : ''

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Sí o No" rutaAtras="/tradiciones" />

        <FotoTradicion foto={esTarot ? '/fotos/tarot-si-o-no.webp' : '/fotos/pendulo.webp'} />
        <h1 className="text-white font-bold text-2xl text-center leading-snug">{titulo}</h1>
        <p className="text-white/80 text-sm leading-relaxed text-center">
          {esTarot
            ? 'Haz una pregunta que se pueda responder con sí o no y saca una carta. Es una guía rápida para tu reflexión, no una predicción.'
            : 'Haz una pregunta que se pueda responder con sí o no y consulta el péndulo. Es una guía rápida para tu reflexión, no una predicción.'}
        </p>

        {fase === 'inicio' && (
          <>
            <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
              <label htmlFor="pregunta" className="text-purple-300 text-xs tracking-widest uppercase">Tu pregunta (opcional)</label>
              <input
                id="pregunta"
                value={pregunta}
                onChange={e => setPregunta(e.target.value)}
                maxLength={140}
                autoComplete="off"
                placeholder="Ej.: ¿Me conviene dar este paso ahora?"
                className="w-full bg-transparent border border-white/15 rounded-2xl px-4 py-3 text-white text-base outline-none placeholder-white/30 focus:border-purple-500/50"
              />
              <p className="text-white/50 text-xs leading-relaxed">
                Funciona mejor con decisiones que con futuros: «¿Me conviene aceptar esta oferta?» tiene sentido; «¿Me dejará mi pareja?» no. Tu pregunta no sale de tu dispositivo.
              </p>
            </div>
            {!esTarot && <Pendulo movimiento={null} />}
          </>
        )}

        {fase === 'esperando' && (
          <>
            {pregunta.trim() && <p className="text-white/80 text-sm text-center italic">«{pregunta.trim()}»</p>}
            {esTarot ? <Dorso /> : <Pendulo movimiento="espera" />}
            <p className="text-purple-300 text-sm text-center">{esTarot ? 'Barajando las cartas…' : 'El péndulo se mueve…'}</p>
          </>
        )}

        {fase === 'resultado' && respuesta && (
          <>
            {pregunta.trim() && <p className="text-white/80 text-sm text-center italic">«{pregunta.trim()}»</p>}

            {esTarot && carta ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <img src={carta.imagen} alt={carta.nombre} decoding="async" className="w-40 rounded-2xl border border-white/15" />
                <h2 className="text-white font-bold text-xl">{carta.nombre}</h2>
                <p className="text-white/50 text-xs leading-relaxed">{carta.keywords}</p>
              </div>
            ) : (
              <Pendulo movimiento={respuesta} />
            )}

            <Veredicto r={respuesta} />
            {!esTarot && (
              <p className="text-white/50 text-xs text-center -mt-3" aria-hidden="true">{MOVIMIENTO[respuesta]}</p>
            )}

            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
              <p className="text-white/80 text-sm leading-relaxed">{esTarot ? EXPLICACION_TAROT[respuesta] : EXPLICACION_PENDULO[respuesta]}</p>
              {esTarot && carta?.mensaje && (
                <>
                  <h2 className="text-purple-300 text-xs tracking-widest uppercase pt-2">Lo que dice la carta</h2>
                  <p className="text-white/80 text-sm leading-relaxed">{carta.mensaje}</p>
                </>
              )}
            </section>

            <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5 flex flex-col gap-3">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase">Una pregunta para ti</h2>
              <p className="text-white text-sm leading-relaxed">{PREGUNTA[respuesta]}</p>
            </section>

            <Compartir titulo={titulo} texto={textoCompartir} hashtags={['Semitua', esTarot ? 'TarotSíoNo' : 'Péndulo']} />
          </>
        )}

        <button
          onClick={consultar}
          disabled={fase === 'esperando'}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40 hover:opacity-90 transition"
        >
          {fase === 'resultado' ? 'Preguntar de nuevo' : esTarot ? 'Sacar una carta' : 'Consultar el péndulo'}
        </button>

        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Cómo funciona</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            {esTarot
              ? 'La carta se elige al azar entre las 78 del tarot. Cada una tiene, según la tradición, una respuesta de sí, no o quizá: por ejemplo, El Sol y El Mundo se leen como un sí, La Torre y La Muerte como un no, y La Luna o La Justicia como un quizá. No todas pesan igual: hay más cartas de sí que de no. No predice nada: sirve para poner tu decisión frente a algo y notar cómo reaccionas.'
              : 'En el péndulo de verdad, el movimiento es un gesto muy pequeño e involuntario de tu mano que refleja lo que ya intuyes. Aquí lo decide el azar: sí y no con la misma probabilidad, y a veces un «aún no está claro». Lo valioso no es la respuesta, sino cómo reaccionas al verla.'}
          </p>
        </section>

        <button
          onClick={() => navigate(otraRuta)}
          className="w-full bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition"
        >
          <span className="block text-white font-semibold text-sm">{esTarot ? 'Probar el péndulo' : 'Probar el tarot Sí o No'}</span>
          <span className="block text-white/50 text-xs mt-1 leading-relaxed">{esTarot ? 'Otra forma de consultar una decisión.' : 'Una carta con su respuesta tradicional.'}</span>
        </button>

        {esTarot && (
          <button
            onClick={() => navigate('/tarot')}
            className="w-full bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-left hover:border-purple-500/50 transition"
          >
            <span className="block text-white font-semibold text-sm">¿Quieres algo más que un sí o un no?</span>
            <span className="block text-white/50 text-xs mt-1 leading-relaxed">Haz una tirada de tarot completa.</span>
          </button>
        )}

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Una guía para la reflexión personal. No sustituye el consejo médico, legal ni financiero.
        </p>
      </div>
    </PageLayout>
  )
}
