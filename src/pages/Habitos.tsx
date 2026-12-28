// src/pages/Habitos.tsx
// ============================================================
// Semitua — Hábitos por ciclos lunares
// Hasta cinco hábitos que se marcan día a día dentro del ciclo lunar actual (de una luna nueva a la siguiente), con el resumen del ciclo
// anterior. Las fases salen de src/lib/habitos.ts (astronomy-engine, en el navegador). Todo se guarda solo en este dispositivo: sin IA,
// sin servidor y sin cuenta. No promete resultados: es una forma de dar ritmo a los días.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t } from '../i18n/motor'
import { claveLocal } from '../lib/calendarioLunar'
import FotoTradicion from '../components/FotoTradicion'
import {
  CLAVE_HABITOS, MAX_HABITOS, MAX_NOMBRE, TEXTO_NOTA, agregarHabito, alternarDia, cicloAnterior, cicloLunar, faseDeDia, infoFase,
  leerEstado, quitarHabito, resumenCiclo, serializarEstado, type Estado,
} from '../lib/habitos'

const HERRAMIENTA = 'habitos'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function leerAlmacen(): Estado {
  try { return leerEstado(localStorage.getItem(CLAVE_HABITOS)) } catch { return leerEstado(null) }
}

function escribirAlmacen(e: Estado): boolean {
  try { localStorage.setItem(CLAVE_HABITOS, serializarEstado(e)); return true } catch { return false }
}

/** «9 de diciembre» en el idioma elegido, a partir de AAAA-MM-DD */
function diaMes(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString(localeActual(), { day: 'numeric', month: 'long' })
}

export default function Habitos() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const ahora = useMemo(() => new Date(), [])
  const hoy = claveLocal(ahora)
  const ciclo = useMemo(() => cicloLunar(ahora), [ahora])
  const previo = useMemo(() => cicloAnterior(ahora), [ahora])
  const [estado, setEstado] = useState<Estado>(leerAlmacen)
  const [nuevo, setNuevo] = useState('')
  const [fallo, setFallo] = useState(false)
  const [confirmar, setConfirmar] = useState<string | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const aplicar = (e: Estado) => {
    setEstado(e)
    setFallo(!escribirAlmacen(e))
  }

  const fase = infoFase(faseDeDia(ciclo, hoy))
  const numeroDia = ciclo.dias.indexOf(hoy) + 1
  const resumen = resumenCiclo(estado, ciclo, hoy)
  const resumenPrevio = resumenCiclo(estado, previo, hoy)
  const lleno = estado.habitos.length >= MAX_HABITOS

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Hábitos por ciclos lunares" rutaAtras="/tradiciones" />
        <div className="text-center">
          <FotoTradicion foto="/fotos/habitos.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Un ciclo, unos pocos hábitos</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Cada ciclo lunar dura unos 29 o 30 días. Elige hasta cinco hábitos pequeños y márcalos día a día hasta la próxima luna nueva.
          </p>
        </div>

        <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-2`}>
          <h2 className={etiqueta}>Tu ciclo actual</h2>
          <p className="text-white text-lg leading-snug">{t('Del {0} al {1}', [diaMes(ciclo.inicio), diaMes(ciclo.fin)])}</p>
          <p className="text-purple-300 text-sm">{t('Hoy es el día {0} de {1}', [String(numeroDia), String(ciclo.dias.length)])}</p>
          <p className="text-white/80 text-sm leading-relaxed mt-1"><span aria-hidden="true">{fase.icono} </span>{fase.nombre}. {fase.texto}</p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Tus hábitos</h2>
          {estado.habitos.length === 0 && (
            <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
              Aún no has añadido ninguno. Empieza por algo muy pequeño: beber un vaso de agua al despertar, estirarte cinco minutos, escribir tres líneas…
            </p>
          )}
          {resumen.map((r, i) => {
            const previoH = resumenPrevio[i]
            const hechosSet = new Set(estado.marcas[r.habito.id] ?? [])
            return (
              <div key={r.habito.id} className={`${card} p-4 flex flex-col gap-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-white font-semibold break-words">{r.habito.nombre}</p>
                    <p className="text-purple-300 text-xs mt-1">{t('{0} de {1} días en este ciclo', [String(r.hechos), String(r.total)])}</p>
                    {previoH && previoH.hechos > 0 && <p className="text-white/50 text-xs mt-1">{t('Ciclo anterior: {0} de {1} días', [String(previoH.hechos), String(previoH.total)])}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-2" role="group" aria-label={r.habito.nombre}>
                  {ciclo.dias.map(d => {
                    const hecho = hechosSet.has(d)
                    const futuro = d > hoy
                    return (
                      <button
                        key={d} type="button" disabled={futuro} aria-pressed={hecho} aria-label={diaMes(d)}
                        onClick={() => aplicar(alternarDia(estado, r.habito.id, d, hoy))}
                        className={`min-h-11 rounded-full border text-sm transition disabled:opacity-30 ${FOCO} ${hecho ? 'bg-purple-600 border-purple-500 text-white font-semibold' : 'bg-[#0d0015] border-white/15 text-white/80'} ${d === hoy ? 'ring-2 ring-purple-300' : ''}`}
                      >{Number(d.slice(8))}</button>
                    )
                  })}
                </div>
                {confirmar === r.habito.id ? (
                  <div className="flex gap-3">
                    <button type="button" onClick={() => { aplicar(quitarHabito(estado, r.habito.id)); setConfirmar(null) }} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm font-semibold ${FOCO}`}>Sí, quitar este hábito</button>
                    <button type="button" onClick={() => setConfirmar(null)} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm ${FOCO}`}>Cancelar</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmar(r.habito.id)} className={`self-start text-white/50 text-xs underline underline-offset-4 min-h-11 ${FOCO}`}>Quitar este hábito</button>
                )}
              </div>
            )
          })}

          {!lleno ? (
            <form
              className={`${card} p-4 flex flex-col gap-3`}
              onSubmit={e => { e.preventDefault(); const siguiente = agregarHabito(estado, nuevo); if (siguiente !== estado) { aplicar(siguiente); setNuevo('') } }}
            >
              <label className="flex flex-col gap-2">
                <span className="text-white/80 text-sm">Un hábito nuevo</span>
                <input
                  type="text" value={nuevo} maxLength={MAX_NOMBRE} onChange={e => setNuevo(e.target.value)} placeholder="Por ejemplo: caminar al aire libre"
                  className={`w-full bg-[#0d0015] border border-white/15 rounded-full px-5 py-3 text-white text-base ${FOCO}`}
                />
              </label>
              <button type="submit" disabled={!nuevo.trim()} className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 rounded-full disabled:opacity-40">Añadir hábito</button>
            </form>
          ) : (
            <p className="text-white/50 text-xs text-center leading-relaxed">{t('Ya tienes {0} hábitos. Quita uno para añadir otro: pocos y pequeños se sostienen mejor.', [String(MAX_HABITOS)])}</p>
          )}
          {fallo && <p className="text-white/80 text-sm text-center" role="status">Tu navegador no ha dejado guardar los cambios. Se perderán al salir.</p>}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Las fases de este ciclo</h2>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            {ciclo.fases.map(f => (
              <div key={f.id + f.iso} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-2xl w-8 text-center">{infoFase(f.id).icono}</span>
                <span className="text-white text-sm">{infoFase(f.id).nombre}</span>
                <span className="text-white/50 text-xs ml-auto">{diaMes(f.iso)}</span>
              </div>
            ))}
          </div>
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
