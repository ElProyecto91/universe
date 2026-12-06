// src/hooks/useUserPlan.ts
// ============================================================
// Semitua — Hook de plan del usuario
// Lee el plan desde Supabase profiles y expone helpers. Los cupos salen de planUtils y el
// recuento de consultas lo mantiene la Edge Function `gemini` (no el navegador).
// ============================================================

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { limiteDiario } from '../lib/planUtils'
import { EVENTO_CUPO, type CupoDetalle } from '../lib/gemini'

export interface UserPlan {
  plan: 'free' | 'premium'
  esPremium: boolean
  planFin: Date | null
  consultasHoy: number
  limiteConsultasDia: number
  consultasRestantes: number
  puedeConsultar: boolean
  stripeCustomerId: string | null
  userId: string | null
  cargando: boolean
}

// El día de la base de datos es UTC (CURRENT_DATE), igual que el cupo de la función
const hoyUtc = () => new Date().toISOString().slice(0, 10)

export function useUserPlan(): UserPlan {
  const [plan, setPlan] = useState<'free' | 'premium'>('free')
  const [planFin, setPlanFin] = useState<Date | null>(null)
  const [consultasHoy, setConsultasHoy] = useState(0)
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function cargar() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user || cancelled) { setCargando(false); return }

        setUserId(user.id)

        const { data: profile } = await supabase
          .from('profiles')
          .select('plan, plan_fin, consultas_hoy, consultas_hoy_fecha, stripe_customer_id')
          .eq('id', user.id)
          .single()

        if (!profile || cancelled) { setCargando(false); return }

        // Verificar si el plan premium ha expirado
        const finDate = profile.plan_fin ? new Date(profile.plan_fin) : null
        const planActivo = profile.plan === 'premium' && finDate && finDate > new Date()
          ? 'premium'
          : 'free'

        // Si expiró, actualizar en Supabase
        if (profile.plan === 'premium' && planActivo === 'free') {
          supabase.from('profiles').update({ plan: 'free', plan_fin: null }).eq('id', user.id).then(() => {})
        }

        // Un contador de otro día no cuenta: solo se reinicia al escribir, así que sin esta
        // comprobación quien agotó el cupo ayer lo vería agotado hoy.
        const esDeHoy = String(profile.consultas_hoy_fecha ?? '').slice(0, 10) === hoyUtc()

        if (!cancelled) {
          setPlan(planActivo)
          setPlanFin(finDate)
          setConsultasHoy(esDeHoy ? (profile.consultas_hoy ?? 0) : 0)
          setStripeCustomerId(profile.stripe_customer_id)
          setCargando(false)
        }
      } catch (err) {
        console.error('[useUserPlan]', err)
        if (!cancelled) setCargando(false)
      }
    }

    cargar()
    return () => { cancelled = true }
  }, [])

  // Tras cada consulta la función devuelve el cupo que queda: se refleja al momento
  useEffect(() => {
    const alerta = (e: Event) => {
      const { restantes, limite } = (e as CustomEvent<CupoDetalle>).detail
      setConsultasHoy(Math.max(0, limite - restantes))
    }
    window.addEventListener(EVENTO_CUPO, alerta)
    return () => window.removeEventListener(EVENTO_CUPO, alerta)
  }, [])

  const esPremium = plan === 'premium'
  const limiteConsultasDia = limiteDiario(esPremium)
  const consultasRestantes = Math.max(0, limiteConsultasDia - consultasHoy)
  const puedeConsultar = consultasRestantes > 0

  return {
    plan,
    esPremium,
    planFin,
    consultasHoy,
    limiteConsultasDia,
    consultasRestantes,
    puedeConsultar,
    stripeCustomerId,
    userId,
    cargando,
  }
}
