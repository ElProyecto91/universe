// src/pages/RespiracionGuiada.tsx
// ============================================================
// Semitua — Respiración guiada con burbuja
// Una burbuja hexagonal que se agranda al inhalar y se encoge al exhalar, con un número grande, el nombre de cada fase y notas
// suaves, sobre un fondo de caleidoscopio. Tres ritmos suaves (caja, 4-7-8, coherente) y un modo de retenciones largas que exige
// leer y aceptar un aviso. Todo ocurre en el navegador (src/lib/respiracion.ts y sonidoRespiracion.ts): sin IA, sin red y sin
// coste por visita. No se guarda nada. Es un ejercicio de calma, no un tratamiento: ningún texto promete efectos sobre la salud.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t } from '../i18n/motor'
import {
  AVISO_RETENCION, DURACIONES_MIN, MODOS, RETENCIONES_MAX, acortarRetencion, buscarModo, construirSesion, faseEn, numeroGrande, rondaDe,
  tiempoRestante, type Fase, type IdModo, type Momento, type RetencionMax,
} from '../lib/respiracion'
import { crearSonido, type Sonido } from '../lib/sonidoRespiracion'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'respiracion-guiada'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = `bg-[#0d0015] border border-white/15 rounded-full py-3 px-5 text-white text-sm min-h-[44px] transition hover:border-purple-500/50 ${FOCO}`
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

const reducirMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

interface Sesion { fases: Fase[]; modo: IdModo }

// ── Piezas ───────────────────────────────────────────────────

/** El hexágono de la burbuja: dos contornos y un relleno suave de azul a morado */
function Hexagono() {
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="burbuja-relleno" cx="50%" cy="38%" r="75%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#7c3aed" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.5" />
        </radialGradient>
        <linearGradient id="burbuja-borde" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <polygon points="100,8 180,54 180,146 100,192 20,146 20,54" fill="url(#burbuja-relleno)" stroke="url(#burbuja-borde)" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points="100,34 158,67 158,133 100,166 42,133 42,67" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

/** Lo que se lee antes de las retenciones: hay que marcar que se ha leído para poder empezar */
function AvisoRetencion({ alAceptar, alCancelar }: { alAceptar: () => void; alCancelar: () => void }) {
  const [leido, setLeido] = useState(false)
  const botonCancelar = useRef<HTMLButtonElement>(null)
  useEffect(() => { botonCancelar.current?.focus() }, [])
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') alCancelar() }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [alCancelar])
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.92)' }} role="dialog" aria-modal="true" aria-label={t('Antes de empezar')}>
      <div className={`${card} border-purple-500/50 p-5 w-full max-w-md max-h-[92vh] overflow-y-auto flex flex-col gap-4`}>
        <h2 className="text-white font-bold text-xl">Antes de empezar</h2>
        <ul className="flex flex-col gap-2.5">
          {AVISO_RETENCION.map(a => (
            <li key={a} className="text-white/80 text-sm leading-relaxed flex gap-2.5"><span aria-hidden="true" className="text-purple-300">•</span><span>{a}</span></li>
          ))}
        </ul>
        <label className="flex items-start gap-3 text-white text-sm leading-relaxed cursor-pointer">
          <input type="checkbox" checked={leido} onChange={e => setLeido(e.target.checked)} className="mt-1 w-5 h-5 accent-purple-500 shrink-0" />
          <span>He leído esto y me encuentro bien para hacerlo.</span>
        </label>
        <div className="flex flex-col gap-2">
          <button onClick={alAceptar} disabled={!leido} className={botonPrincipal}>Empezar</button>
          <button ref={botonCancelar} onClick={alCancelar} className={`${botonSecundario} w-full`}>Cancelar</button>
        </div>
      </div>
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function RespiracionGuiada() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [modoId, setModoId] = useState<IdModo>('caja')
  const [minutos, setMinutos] = useState<number>(3)
  const [retencionMax, setRetencionMax] = useState<RetencionMax>(60)
  const [sonido, setSonido] = useState(true)
  const [avisoAbierto, setAvisoAbierto] = useState(false)

  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [momento, setMomento] = useState<Momento | null>(null)
  const [fin, setFin] = useState(false)
  const [listo, setListo] = useState(false)

  const inicioRef = useRef(0)
  const indiceRef = useRef(-1)
  const sonidoRef = useRef<Sonido | null>(null)
  const sonidoActivoRef = useRef(true)
  const botonTerminar = useRef<HTMLButtonElement>(null)
  const reducido = useMemo(reducirMovimiento, [])

  const modo = buscarModo(modoId) ?? MODOS[0]

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { sonidoActivoRef.current = sonido }, [sonido])
  useEffect(() => () => { sonidoRef.current?.cerrar(); sonidoRef.current = null }, [])

  // ── Empezar y terminar ──
  const empezar = () => {
    const fases = construirSesion(modoId, { minutos, retencionMax })
    sonidoRef.current?.cerrar()
    sonidoRef.current = sonido ? crearSonido() : null // se crea aquí porque el navegador solo deja sonar tras un toque
    inicioRef.current = Date.now()
    indiceRef.current = -1
    setAvisoAbierto(false)
    setFin(false)
    setListo(false)
    setSesion({ fases, modo: modoId })
    setMomento(faseEn(fases, 0))
  }

  const pulsarComenzar = () => (modo.requiereAviso ? setAvisoAbierto(true) : empezar())

  const terminar = () => {
    sonidoRef.current?.cerrar()
    sonidoRef.current = null
    setSesion(null)
    setMomento(null)
    setFin(false)
  }

  const alternarSonido = () => {
    const nuevo = !sonido
    setSonido(nuevo)
    if (nuevo && sesion && !sonidoRef.current) sonidoRef.current = crearSonido()
  }

  const respirarYa = () => {
    if (!sesion) return
    inicioRef.current = acortarRetencion(inicioRef.current, sesion.fases, Date.now())
    setMomento(faseEn(sesion.fases, Date.now() - inicioRef.current))
  }

  // ── El reloj: cada décima de segundo mira en qué fase está (por la hora, no sumando: no se desfasa) ──
  useEffect(() => {
    if (!sesion || fin) return
    const id = window.setInterval(() => {
      const m = faseEn(sesion.fases, Date.now() - inicioRef.current)
      setMomento(previo => (previo && previo.indice === m.indice && previo.terminado === m.terminado && numeroGrande(previo) === numeroGrande(m) ? previo : m))
      if (m.indice !== indiceRef.current) {
        indiceRef.current = m.indice
        if (!m.terminado && sonidoActivoRef.current) sonidoRef.current?.fase(m.fase.tipo)
      }
      if (m.terminado) {
        setFin(true)
        if (sonidoActivoRef.current) sonidoRef.current?.final()
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [sesion, fin])

  // La burbuja parte de su tamaño inicial y, ya pintada, pasa al de la primera fase (así la transición se ve)
  useEffect(() => {
    if (!sesion) return
    const id = window.setTimeout(() => setListo(true), 60)
    return () => window.clearTimeout(id)
  }, [sesion])

  // Pantalla encendida durante la sesión; Escape termina; y si se sale de la pantalla en plena retención, se corta
  useEffect(() => {
    if (!sesion) return
    let cerrojo: { release: () => Promise<void> } | null = null
    const pedirPantalla = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (tipo: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
        cerrojo = (await wl?.request('screen')) ?? null
      } catch { cerrojo = null }
    }
    void pedirPantalla()
    const alCambiarVisibilidad = () => {
      if (document.hidden) inicioRef.current = acortarRetencion(inicioRef.current, sesion.fases, Date.now())
      else void pedirPantalla()
    }
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') terminar() }
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    document.addEventListener('keydown', alTeclear)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    botonTerminar.current?.focus()
    return () => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = overflow
      void cerrojo?.release().catch(() => undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion])

  // ── La sesión: pantalla completa ──
  if (sesion && momento) {
    const fase = momento.fase
    const ronda = rondaDe(momento)
    const enRetencion = fase.retencion === true
    const esRetenciones = sesion.modo === 'retenciones'
    return (
      <div className="fixed inset-0 z-50 flex flex-col text-white" style={{ backgroundColor: '#0d0015' }} role="dialog" aria-modal="true" aria-label={t('Respiración guiada')}>
        <div className="caleidoscopio" aria-hidden="true" />

        <div className="relative flex items-center justify-between gap-3 p-4">
          <p className="text-white/80 text-sm tabular-nums min-h-[44px] flex items-center">
            {fin ? '' : ronda ? t('Ronda {0} de {1}', [ronda.ronda, ronda.total]) : t('Quedan {0}', [tiempoRestante(sesion.fases, Date.now() - inicioRef.current)])}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={alternarSonido} role="switch" aria-checked={sonido} aria-label={t('Sonido')} className={`${botonSecundario} px-4`}>
              <span aria-hidden="true">{sonido ? '🔊' : '🔇'}</span>
            </button>
            <button ref={botonTerminar} onClick={terminar} className={botonSecundario}>Terminar</button>
          </div>
        </div>

        {fin ? (
          <div className="relative flex-1 flex flex-col items-center justify-center text-center gap-4 px-6">
            <h2 className="text-3xl font-bold">Has terminado</h2>
            <p className="text-white/80 text-base leading-relaxed max-w-xs">
              {esRetenciones ? 'Respira con normalidad unos instantes antes de levantarte.' : 'Tómate un momento antes de volver a lo tuyo.'}
            </p>
            <div className="flex flex-col gap-3 w-full max-w-xs mt-2">
              <button onClick={() => (modo.requiereAviso ? (terminar(), setAvisoAbierto(true)) : empezar())} className={botonPrincipal}>Repetir</button>
              <button onClick={terminar} className={`${botonSecundario} w-full`}>Volver</button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative flex-1 flex flex-col items-center justify-center gap-6 px-4">
              <div className="relative w-[min(78vw,340px)] aspect-square">
                <div
                  className="absolute inset-0"
                  style={{
                    transform: `scale(${listo ? fase.hasta : fase.desde})`,
                    transition: reducido ? 'none' : `transform ${fase.segundos}s ease-in-out`,
                    filter: 'drop-shadow(0 0 28px rgba(139, 92, 246, 0.55))',
                    willChange: 'transform',
                  }}
                >
                  <Hexagono />
                </div>
                <p className="absolute inset-0 flex items-center justify-center text-7xl font-light tabular-nums" aria-hidden="true">{numeroGrande(momento)}</p>
              </div>

              <div className="text-center min-h-[84px]">
                <p className="text-3xl font-semibold" aria-live="polite">{fase.texto}</p>
                <p className="text-white/70 text-sm mt-2">
                  {enRetencion ? t('Hasta {0} s o hasta que lo necesites', [fase.segundos]) : 'Sigue el ritmo de la burbuja'}
                </p>
              </div>
            </div>

            <div className="relative p-4 min-h-[88px] flex items-center justify-center">
              {enRetencion && <button onClick={respirarYa} className={`${botonPrincipal} max-w-xs py-5 text-lg`}>Respirar ya</button>}
            </div>
          </>
        )}
      </div>
    )
  }

  // ── La elección del ritmo ──
  const pulsadoDuracion = (m: number) => `min-h-[44px] px-4 rounded-full border text-sm transition ${FOCO} ${m === minutos ? 'border-purple-500/50 text-white bg-purple-500/20' : 'border-white/15 text-white/80 hover:border-purple-500/50'}`
  const pulsadoRetencion = (s: number) => `min-h-[44px] px-4 rounded-full border text-sm transition ${FOCO} ${s === retencionMax ? 'border-purple-500/50 text-white bg-purple-500/20' : 'border-white/15 text-white/80 hover:border-purple-500/50'}`

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Respiración guiada" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/respiracion-guiada.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Respiración guiada</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Una burbuja que se agranda y se encoge para que respires a su ritmo. Sin cuenta y sin coste: todo ocurre en tu dispositivo.</p>
        </div>

        <section className="flex flex-col gap-3" aria-labelledby="titulo-ritmo">
          <h2 id="titulo-ritmo" className={etiqueta}>Elige tu ritmo</h2>
          <div className="flex flex-col gap-3">
            {MODOS.map(m => (
              <button key={m.id} onClick={() => setModoId(m.id)} aria-pressed={m.id === modoId}
                className={`${card} p-4 text-left flex flex-col gap-1.5 transition hover:border-purple-500/50 ${FOCO} ${m.id === modoId ? 'border-purple-500/50' : ''}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-white font-semibold text-base">{m.nombre}</span>
                  <span className="text-purple-300 text-sm tabular-nums shrink-0">{m.patron}</span>
                </span>
                <span className="text-white/80 text-sm leading-relaxed">{m.resumen}</span>
                {m.requiereAviso && <span className="text-amber-300 text-xs">Antes de empezar hay que leer un aviso de seguridad.</span>}
              </button>
            ))}
          </div>
        </section>

        <section className={`${card} p-4 flex flex-col gap-4`}>
          {modo.requiereAviso ? (
            <div className="flex flex-col gap-2">
              <h2 className={etiqueta}>Retención máxima</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('Retención máxima')}>
                {RETENCIONES_MAX.map(s => <button key={s} onClick={() => setRetencionMax(s)} aria-pressed={s === retencionMax} className={pulsadoRetencion(s)}>{`${s} s`}</button>)}
              </div>
              <p className="text-white/50 text-xs leading-relaxed">Son tres rondas: respiración lenta, una pausa que sube desde 30 segundos hasta tu tope y un descanso. Es un tope, no una meta: puedes cortar la pausa cuando quieras con «Respirar ya».</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <h2 className={etiqueta}>Duración</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('Duración')}>
                {DURACIONES_MIN.map(m => <button key={m} onClick={() => setMinutos(m)} aria-pressed={m === minutos} className={pulsadoDuracion(m)}>{`${m} min`}</button>)}
              </div>
            </div>
          )}
          <label className="flex items-center justify-between gap-3 border-t border-white/15 pt-4 cursor-pointer">
            <span className="text-white text-sm">Sonido suave</span>
            <input type="checkbox" role="switch" checked={sonido} onChange={e => setSonido(e.target.checked)} className="w-6 h-6 accent-purple-500" />
          </label>
        </section>

        <button onClick={pulsarComenzar} className={botonPrincipal}>Comenzar</button>

        <section className={`${card} p-5 flex flex-col gap-2`}>
          <h2 className={etiqueta}>Cómo funciona</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            La burbuja se agranda cuando inhalas, se queda grande cuando mantienes, se encoge cuando exhalas y se queda pequeña en la pausa. Sigue su ritmo y ve soltando cualquier esfuerzo.
          </p>
          <p className="text-white/80 text-sm leading-relaxed">
            Respira por la nariz si puedes y sin forzar. Si notas mareo, hormigueo o incomodidad, para y respira con normalidad.
          </p>
        </section>

        <Link to="/meditacion" className={`${botonSecundario} text-center flex items-center justify-center w-full`}>Hacer una meditación guiada</Link>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Un ejercicio de calma y atención, no un tratamiento médico. Si tienes dudas sobre tu salud, consúltalas con un profesional.
        </p>
      </div>

      {avisoAbierto && <AvisoRetencion alAceptar={empezar} alCancelar={() => setAvisoAbierto(false)} />}
    </PageLayout>
  )
}
