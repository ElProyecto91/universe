// src/pages/Hoy.tsx
// ============================================================
// Semitua — Tu cielo de hoy
// Una sola pantalla que cambia cada día: la Luna, Mercurio, tu carta, tu afirmación y el número del día.
// Todo se calcula en el navegador (src/lib/hoy.ts): sin IA, sin servidor y sin coste por visita.
// Es reflexión, nunca predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import Compartir from '../components/Compartir'
import PWAInstallPrompt from '../components/PWAInstallPrompt'
import RecordatorioDiario from '../components/RecordatorioDiario'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { SIGNOS } from '../lib/efemerides'
import { CLAVE_RETOS } from '../lib/retos'
import { CLAVE_HABITOS } from '../lib/habitos'
import { CLAVE_EMOCIONES } from '../lib/emociones'
import { tuDia, type TuDia } from '../lib/miDia'
import { CLAVE_RACHA, GLIFOS_SIGNO, fechaLocal, hoy as calcularHoy, leerEstadoRacha, registrarVisita, type EstadoRacha, type Hoy as DatosHoy } from '../lib/hoy'

const HERRAMIENTA = 'hoy'
const FOCO_ENLACE = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const enlaceDia = `flex items-start gap-3 border border-white/15 rounded-2xl p-4 transition hover:border-purple-500/50 ${FOCO_ENLACE}`
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'

/** El signo que la persona ya eligió en otra parte de la app (o aquí), si es válido */
function signoGuardado(): (typeof SIGNOS)[number] | null {
  try {
    const s = localStorage.getItem('signo')
    return (SIGNOS as readonly string[]).includes(s ?? '') ? (s as (typeof SIGNOS)[number]) : null
  } catch {
    return null
  }
}

export default function Hoy() {
  const navigate = useNavigate()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const ahora = useMemo(() => new Date(), [])
  const locale = localeActual()
  const [signo, setSigno] = useState(signoGuardado)
  const [eligiendo, setEligiendo] = useState(false)
  const [datos, setDatos] = useState<DatosHoy | null>(null)
  const [racha, setRacha] = useState<EstadoRacha | null>(null)
  const [tuDia_, setTuDia_] = useState<TuDia | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // El cálculo astronómico se aplaza un momento para que la pantalla pinte antes
  useEffect(() => {
    const id = window.setTimeout(() => setDatos(calcularHoy(ahora, signo)), 30)
    return () => window.clearTimeout(id)
  }, [ahora, signo])

  // La racha vive solo en este dispositivo: nunca se envía a ningún sitio
  useEffect(() => {
    try {
      const nueva = registrarVisita(leerEstadoRacha(localStorage.getItem(CLAVE_RACHA)), fechaLocal(ahora))
      localStorage.setItem(CLAVE_RACHA, JSON.stringify(nueva))
      setRacha(nueva)
    } catch {
      // Sin almacenamiento (modo privado…): la página funciona igual, sin racha
    }
  }, [ahora])

  // «Tu día»: lo que cada herramienta ya guarda en este navegador. Nada sale del dispositivo.
  useEffect(() => {
    const leer = (clave: string) => { try { return localStorage.getItem(clave) } catch { return null } }
    setTuDia_(tuDia(fechaLocal(ahora), { retos: leer(CLAVE_RETOS), habitos: leer(CLAVE_HABITOS), emociones: leer(CLAVE_EMOCIONES) }))
  }, [ahora])

  const elegir = (s: (typeof SIGNOS)[number]) => {
    try { localStorage.setItem('signo', s) } catch { /* sin almacenamiento: vale para esta visita */ }
    setSigno(s)
    setEligiendo(false)
  }

  const dia = (f: Date) => f.toLocaleDateString(locale, { day: 'numeric', month: 'long' })
  const carta = datos?.carta
  const proxima = datos?.proximaLuna
  const cuando = !proxima ? '' : proxima.dias === 0 ? 'Hoy' : proxima.dias === 1 ? 'Mañana' : `En ${proxima.dias} días`
  const textoCompartir = carta ? t('Mi carta de hoy: {0}. {1}', [t(carta.nombre), t(carta.mensaje)]) : ''

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">

        <div className="flex items-center">
          <button onClick={() => navigate('/tradiciones')} className={`text-purple-300 text-sm py-2 pr-3 ${FOCO}`}>← Volver</button>
          <div className="flex-1 text-center pr-10">
            <p className="text-white font-semibold text-sm">Hoy</p>
            <p className="text-purple-300 text-xs first-letter:uppercase">{ahora.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
        </div>

        <h1 className="text-white font-bold text-2xl text-center leading-snug">Tu cielo de hoy</h1>

        {/* Signo */}
        {signo && !eligiendo ? (
          <div className="flex items-center justify-between gap-3 bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3">
            <p className="text-white text-sm font-semibold"><span aria-hidden="true" translate="no" className="text-purple-300 mr-2">{GLIFOS_SIGNO[signo]}</span>{signo}</p>
            <button onClick={() => setEligiendo(true)} className={`text-purple-300 text-xs py-1 pl-3 ${FOCO}`}>Cambiar</button>
          </div>
        ) : (
          <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5">
            <p className="text-white text-sm font-semibold mb-4 text-center">Elige tu signo para ver lo de hoy</p>
            <div className="grid grid-cols-3 gap-2">
              {SIGNOS.map(s => (
                <button
                  key={s}
                  onClick={() => elegir(s)}
                  aria-pressed={signo === s}
                  className={`flex flex-col items-center gap-1 rounded-2xl border py-3 text-white text-xs transition hover:border-purple-400 ${signo === s ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}
                >
                  <span aria-hidden="true" translate="no" className="text-xl text-purple-300">{GLIFOS_SIGNO[s]}</span>
                  {s}
                </button>
              ))}
            </div>
            {signo && <button onClick={() => setEligiendo(false)} className={`block mx-auto mt-4 text-white/50 text-xs py-1 ${FOCO}`}>Cancelar</button>}
          </section>
        )}

        {!datos || !carta || !proxima ? (
          <p className="text-white/50 text-sm text-center py-10">Calculando el cielo…</p>
        ) : (
          <>
            {/* El cielo ahora */}
            <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">El cielo ahora</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-white/15 rounded-2xl p-4 text-center">
                  <p aria-hidden="true" className="text-4xl">{datos.luna.icono}</p>
                  <p className="text-white text-sm font-semibold mt-2">{datos.luna.nombre}</p>
                  <p className="text-white/50 text-xs mt-1">{`Luna en ${datos.luna.signo}`}</p>
                  <p className="text-purple-300 text-xs mt-1">{`Iluminación: ${datos.luna.iluminacion} %`}</p>
                </div>
                <div className="border border-white/15 rounded-2xl p-4 text-center">
                  <p aria-hidden="true" translate="no" className="text-4xl text-purple-300">☿</p>
                  <p className="text-white text-sm font-semibold mt-2">Mercurio</p>
                  <p className="text-white/50 text-xs mt-1">{datos.mercurio.retrogrado ? 'Retrógrado' : 'Directo'}</p>
                  <p className="text-purple-300 text-xs mt-1">
                    {datos.mercurio.retrogrado && datos.mercurio.hasta
                      ? `Hasta el ${dia(datos.mercurio.hasta)}`
                      : datos.mercurio.proximoInicio ? `Próximo periodo: ${dia(datos.mercurio.proximoInicio)}` : ''}
                  </p>
                </div>
              </div>
            </section>

            {/* Tu carta de hoy */}
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Tu carta de hoy</h2>
              <div className="flex gap-4 items-start">
                <img
                  src={carta.imagen}
                  alt={carta.nombre}
                  width={400}
                  height={671}
                  decoding="async"
                  className="w-28 h-auto flex-shrink-0 rounded-xl border border-white/15"
                />
                <div className="min-w-0">
                  <p className="text-white font-semibold text-lg leading-snug">{carta.nombre}</p>
                  <p className="text-white/50 text-xs mt-1">{`Arcano mayor número ${carta.numero}`}</p>
                  <p className="text-purple-300 text-xs mt-2">{carta.keywords}</p>
                  <p className="text-white/80 text-sm leading-relaxed mt-3">{carta.mensaje}</p>
                </div>
              </div>
            </section>

            {/* Afirmación y número del día */}
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-5">
              <div>
                <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-2">Tu afirmación de hoy</h2>
                <p className="text-white text-base leading-relaxed">{datos.afirmacion}</p>
              </div>
              <div className="border-t border-white/15 pt-5 flex gap-4 items-center">
                <p aria-hidden="true" className="text-5xl font-bold text-[#C8980A] w-12 text-center flex-shrink-0">{datos.numero.valor}</p>
                <div>
                  <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-1">El número del día</h2>
                  <p className="text-white/80 text-sm leading-relaxed">{datos.numero.texto}</p>
                </div>
              </div>
            </section>

            {/* Próxima fase de la Luna: una razón para volver */}
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex items-center gap-4">
              <p aria-hidden="true" className="text-4xl">{proxima.icono}</p>
              <div>
                <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-1">Próxima fase de la Luna</h2>
                <p className="text-white text-sm font-semibold">{proxima.titulo}</p>
                <p className="text-white/50 text-xs mt-1">{cuando} · {dia(proxima.fecha)}</p>
              </div>
            </section>

            {/* Racha */}
            {racha && (
              <div className="flex items-center gap-3 rounded-3xl border border-[#C8980A]/50 bg-[#0d0015] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#C8980A]">
                    {racha.racha === 1 ? 'Llevas 1 día seguido' : `Llevas ${racha.racha} días seguidos`}
                  </p>
                  <p className="mt-0.5 text-xs text-white/50">Vuelve mañana: tu carta y tu afirmación cambian cada día.</p>
                </div>
                {racha.racha >= 30
                  ? <span className="ml-auto text-xs font-semibold text-[#C8980A]">👑 Mes</span>
                  : racha.racha >= 7 && <span className="ml-auto text-xs font-semibold text-[#C8980A]">🏆 Semana</span>}
              </div>
            )}

            {/* Tu día: la pregunta, el reto, los hábitos y la emoción de hoy, con un enlace a cada herramienta */}
            {tuDia_ && (
              <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
                <h2 className="text-purple-300 text-xs tracking-widest uppercase">Tu día</h2>
                <Link to="/pregunta-del-dia" className={enlaceDia}>
                  <span aria-hidden="true" className="text-xl">💭</span>
                  <span className="min-w-0">
                    <span className="block text-white/50 text-xs">Pregunta de hoy</span>
                    <span className="block text-white text-sm leading-relaxed mt-1">{tuDia_.pregunta}</span>
                  </span>
                </Link>
                {tuDia_.reto ? (
                  <Link to="/retos" className={enlaceDia}>
                    <span aria-hidden="true" className="text-xl">{tuDia_.reto.icono}</span>
                    <span className="min-w-0">
                      <span className="block text-white/50 text-xs">{`Día ${tuDia_.reto.dia} de 7 · ${traducir(tuDia_.reto.nombre)}`}</span>
                      <span className="block text-white text-sm font-semibold mt-1">{tuDia_.reto.propuesta.titulo}</span>
                      <span className="block text-purple-300 text-xs mt-1">{tuDia_.reto.hechoHoy ? 'Hecho hoy' : 'Pendiente de hoy'}</span>
                    </span>
                  </Link>
                ) : (
                  <Link to="/retos" className={enlaceDia}>
                    <span aria-hidden="true" className="text-xl">🌱</span>
                    <span className="text-white text-sm">Empieza un reto de siete días</span>
                  </Link>
                )}
                <Link to="/habitos" className={enlaceDia}>
                  <span aria-hidden="true" className="text-xl">🌙</span>
                  <span className="text-white text-sm">
                    {tuDia_.habitos ? `Hábitos de hoy: ${tuDia_.habitos.hechosHoy} de ${tuDia_.habitos.total}` : 'Elige tus hábitos del ciclo lunar'}
                  </span>
                </Link>
                <Link to="/mapa-emocional" className={enlaceDia}>
                  <span aria-hidden="true" className="text-xl">🧭</span>
                  <span className="text-white text-sm">{tuDia_.emocionHoy ? 'Ya anotaste cómo te sientes hoy' : '¿Cómo te sientes hoy?'}</span>
                </Link>
                <Link to="/mi-evolucion" className={`text-purple-300 text-sm text-center py-2 ${FOCO}`}>Mira tu evolución en Semitua</Link>
              </section>
            )}

            <Compartir
              titulo="Mi cielo de hoy"
              texto={textoCompartir}
              hashtags={['Semitua', 'CartaDelDia', 'Astrología']}
            />

            <RecordatorioDiario />

            {/* Siguientes pasos, todos gratuitos salvo la lectura con IA de la carta */}
            <div className="flex flex-col gap-3">
              <Link to="/tarot-diario" className={`w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full text-center hover:opacity-90 transition ${FOCO}`}>
                Profundiza con tu carta del día
              </Link>
              <div className="grid grid-cols-2 gap-3">
                <Link to="/mercurio-retrogrado" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>¿Está Mercurio retrógrado hoy?</Link>
                <Link to="/calendario-astral" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>Calendario astral</Link>
              </div>
            </div>
          </>
        )}

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>

      </div>
      <PWAInstallPrompt />
    </PageLayout>
  )
}
