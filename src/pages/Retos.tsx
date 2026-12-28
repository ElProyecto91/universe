// src/pages/Retos.tsx
// ============================================================
// Semitua — Retos de siete días (/retos)
// Tres retos pequeños (gratitud, calma e intención) con una invitación distinta cada día. Se empieza cuando la persona quiere y se marca
// cada día hecho (nunca uno futuro). Los textos y el seguimiento viven en src/lib/retos.ts; todo se guarda solo en este navegador
// (`semitua_retos`). Sin IA, sin red y sin coste por visita. No es un método de eficacia comprobada: cada propuesta se puede saltar.
// ============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t } from '../i18n/motor'
import { fechaLocal } from '../lib/emociones'
import FotoTradicion from '../components/FotoTradicion'
import {
  CLAVE_RETOS, DIAS_RETO, RETOS, TEXTO_NOTA, alternarDia, completo, diaActual, diaParaMostrar, empezarReto, estadoDelDia, fechaDelDia,
  leerRetos, puedeMarcar, reiniciarReto, retoPorId, serializarRetos, type EstadoRetos, type Reto,
} from '../lib/retos'

const HERRAMIENTA = 'retos'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = `w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50 ${FOCO}`
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function leer(): EstadoRetos {
  try { return leerRetos(localStorage.getItem(CLAVE_RETOS)) } catch { return {} }
}
function guardar(e: EstadoRetos): boolean {
  try { localStorage.setItem(CLAVE_RETOS, serializarRetos(e)); return true } catch { return false }
}

/** «9 de diciembre» en el idioma elegido, a partir de AAAA-MM-DD */
function diaMes(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString(localeActual(), { day: 'numeric', month: 'long' })
}

export default function Retos() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const hoy = fechaLocal(new Date())
  const [estado, setEstado] = useState<EstadoRetos>(leer)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [dia, setDia] = useState(1)
  const [confirmar, setConfirmar] = useState(false)
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [abierto])

  const aplicar = (e: EstadoRetos) => {
    setEstado(e)
    setFallo(!guardar(e))
  }

  const abrir = (reto: Reto) => {
    let e = estado
    if (!e[reto.id]) { e = empezarReto(e, reto.id, hoy); aplicar(e) }
    setDia(diaParaMostrar(e[reto.id], hoy))
    setConfirmar(false)
    setAbierto(reto.id)
  }

  const reto = retoPorId(abierto ?? undefined)
  const progreso = reto ? estado[reto.id] : undefined

  // ── Un reto ──
  if (reto && progreso) {
    const accionDia = reto.dias[dia - 1]
    const hecho = progreso.hechos.includes(dia)
    const listo = completo(progreso)
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Retos de siete días" rutaAtras="/tradiciones" />
          <div className="text-center">
            <p aria-hidden="true" className="text-5xl mb-2">{reto.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{reto.nombre}</h1>
            <p className="text-purple-300 text-sm mt-2">{t('{0} de {1} días hechos', [String(progreso.hechos.length), String(DIAS_RETO)])}</p>
          </div>

          <div className="grid grid-cols-7 gap-2" role="group" aria-label="Los siete días">
            {reto.dias.map((_, i) => {
              const n = i + 1
              const e = estadoDelDia(progreso, n, hoy)
              const estilo = e === 'hecho' ? 'bg-purple-600 border-purple-500 text-white font-semibold' : 'bg-[#0d0015] border-white/15 text-white/80'
              return (
                <button key={n} type="button" aria-pressed={e === 'hecho'} aria-current={n === dia ? 'step' : undefined} aria-label={t('Día {0}', [String(n)])}
                  onClick={() => setDia(n)}
                  className={`min-h-11 rounded-full border text-sm transition ${estilo} ${e === 'futuro' ? 'opacity-50' : ''} ${n === dia ? 'ring-2 ring-purple-300' : ''} ${FOCO}`}>{n}</button>
              )
            })}
          </div>

          <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-3`}>
            <h2 className={etiqueta}>{t('Día {0} · {1}', [String(dia), diaMes(fechaDelDia(progreso, dia))])}</h2>
            <p className="text-white font-semibold text-lg leading-snug">{accionDia.titulo}</p>
            <p className="text-white/80 text-sm leading-relaxed">{accionDia.accion}</p>
            {accionDia.enlace && (
              <Link to={accionDia.enlace.ruta} className={`text-purple-300 text-sm underline underline-offset-4 min-h-11 inline-flex items-center ${FOCO}`}>{accionDia.enlace.texto}</Link>
            )}
            {estadoDelDia(progreso, dia, hoy) === 'futuro' ? (
              <p className="text-white/50 text-sm leading-relaxed">Este día aún no ha llegado. Vuelve cuando toque: cada cosa a su tiempo.</p>
            ) : (
              <button
                type="button" disabled={!puedeMarcar(progreso, dia, hoy)} aria-pressed={hecho}
                onClick={() => aplicar(alternarDia(estado, reto.id, dia, hoy))}
                className={hecho ? botonSecundario : botonPrincipal}
              >{hecho ? 'Hecho: tocar para desmarcar' : 'Marcar como hecho'}</button>
            )}
          </section>

          {listo && (
            <section className={`${card} p-5 text-center`} role="status">
              <p className="text-white font-semibold">Has completado el reto.</p>
              <p className="text-white/80 text-sm leading-relaxed mt-1">Lo que hayas notado, poco o mucho, es tuyo. Si quieres, escríbelo en tu diario.</p>
              <Link to="/diario" className={`text-purple-300 text-sm underline underline-offset-4 min-h-11 inline-flex items-center ${FOCO}`}>Escribir en mi diario</Link>
            </section>
          )}

          <p className="text-white/50 text-xs text-center leading-relaxed">{t('Hoy es el día {0} del reto.', [String(diaActual(progreso, hoy))])}</p>
          {fallo && <p className="text-white/80 text-sm text-center" role="status">Tu navegador no ha dejado guardar los cambios. Se perderán al salir.</p>}

          <button type="button" onClick={() => setAbierto(null)} className={botonSecundario}>Ver todos los retos</button>
          {confirmar ? (
            <div className="flex gap-3">
              <button type="button" onClick={() => { aplicar(reiniciarReto(estado, reto.id)); setConfirmar(false); setAbierto(null) }} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm font-semibold ${FOCO}`}>Sí, empezar de nuevo</button>
              <button type="button" onClick={() => setConfirmar(false)} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm ${FOCO}`}>Cancelar</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmar(true)} className={`self-center text-white/50 text-xs underline underline-offset-4 min-h-11 ${FOCO}`}>Empezar este reto de nuevo</button>
          )}
        </div>
      </PageLayout>
    )
  }

  // ── Lista ──
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Retos de siete días" rutaAtras="/tradiciones" />
        <div className="text-center">
          <FotoTradicion foto="/fotos/retos.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Siete días, una pequeña práctica cada uno</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Elige un reto y empieza cuando quieras. Cada día trae una propuesta corta que puedes hacer en pocos minutos.</p>
        </div>

        <div className="flex flex-col gap-3">
          {RETOS.map(r => {
            const p = estado[r.id]
            const estadoTexto = !p ? 'Sin empezar' : completo(p) ? 'Completado' : t('{0} de {1} días hechos', [String(p.hechos.length), String(DIAS_RETO)])
            return (
              <button key={r.id} type="button" onClick={() => abrir(r)}
                className={`${card} p-5 flex items-start gap-4 text-left transition hover:border-purple-500/50 ${p && !completo(p) ? 'border-purple-500/50' : ''} ${FOCO}`}>
                <span aria-hidden="true" className="text-3xl leading-none w-10 text-center shrink-0">{r.icono}</span>
                <span className="min-w-0 flex flex-col gap-1">
                  <span className="text-white font-semibold">{r.nombre}</span>
                  <span className="text-white/80 text-sm leading-relaxed">{r.resumen}</span>
                  <span className="text-purple-300 text-xs">{estadoTexto}</span>
                </span>
              </button>
            )
          })}
        </div>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
        <p className="text-white/50 text-xs text-center leading-relaxed">Tu avance se guarda solo en este dispositivo.</p>
        {fallo && <p className="text-white/80 text-sm text-center" role="status">Tu navegador no ha dejado guardar los cambios. Se perderán al salir.</p>}
      </div>
    </PageLayout>
  )
}
