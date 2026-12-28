// src/pages/PreguntaDelDia.tsx
// ============================================================
// Semitua — Pregunta del día
// Una pregunta de reflexión por día (src/lib/preguntaDelDia.ts), elegida por la fecha del dispositivo. Sin IA, sin red, sin cuenta y sin
// guardar nada. Para escribir la respuesta se enlaza al Diario espiritual (/diario). Las preguntas abren la reflexión: nunca predicen.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual } from '../i18n/motor'
import { TEXTO_NOTA, fechaLocal, preguntaDelDia, preguntaVecina } from '../lib/preguntaDelDia'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'pregunta-del-dia'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full block text-center bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full'
const botonSecundario = 'w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

export default function PreguntaDelDia() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const hoy = useMemo(() => fechaLocal(new Date()), [])
  const [pregunta, setPregunta] = useState(() => preguntaDelDia(hoy))

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const [a, m, d] = hoy.split('-').map(Number)
  const fecha = new Date(a, m - 1, d).toLocaleDateString(localeActual(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Pregunta del día" rutaAtras="/tradiciones" />
        <div className="text-center">
          <FotoTradicion foto="/fotos/pregunta-del-dia.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Una pregunta para hoy</h1>
          <p className="text-purple-300 text-sm mt-2">{fecha}</p>
        </div>

        <section className={`${card} border-purple-500/50 p-6 flex flex-col gap-4`} aria-live="polite">
          <h2 className={etiqueta}>Para pensar con calma</h2>
          <p className="text-white text-xl leading-snug">{pregunta}</p>
        </section>

        <button type="button" onClick={() => setPregunta(preguntaVecina(pregunta))} className={`${botonSecundario} ${FOCO}`}>Otra pregunta</button>

        <Link to="/diario" className={`${botonPrincipal} ${FOCO}`}>Escribir mi respuesta en el diario</Link>

        <Compartir titulo="Pregunta del día" texto={pregunta} hashtags={['Semitua', 'Reflexión']} />

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
