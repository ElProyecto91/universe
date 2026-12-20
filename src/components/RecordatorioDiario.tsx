// src/components/RecordatorioDiario.tsx
// ============================================================
// Semitua — Tarjeta del recordatorio diario (notificaciones push) en el Perfil
// ============================================================
// No se enseña nada mientras el servicio no esté configurado (src/lib/push.ts) ni a quien no
// ha iniciado sesión: el aviso es un servicio de la cuenta.
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { registrarEvento } from '../hooks/useAnalytics'
import { activarAviso, avisoConfigurado, desactivarAviso, estadoAviso, type EstadoAviso } from '../lib/push'

export default function RecordatorioDiario() {
  const [estado, setEstado] = useState<EstadoAviso | null>(null)
  const [conSesion, setConSesion] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const configurado = avisoConfigurado()

  useEffect(() => {
    if (!configurado) return
    let vigente = true
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!vigente || !session) return
      setConSesion(true)
      const actual = await estadoAviso()
      if (vigente) setEstado(actual)
    })
    return () => { vigente = false }
  }, [configurado])

  if (!configurado || !conSesion || estado === null || estado === 'sin-clave') return null

  const activar = async () => {
    setTrabajando(true)
    setMensaje('')
    const r = await activarAviso()
    if (r.ok) {
      setEstado(r.estado)
      void registrarEvento({ evento: 'push_activado' })
    } else {
      setEstado(await estadoAviso())
      setMensaje(r.motivo === 'permiso'
        ? 'No se ha activado: el navegador no ha dado permiso para los avisos.'
        : 'No hemos podido activar el aviso. Inténtalo de nuevo en un momento.')
    }
    setTrabajando(false)
  }

  const quitar = async () => {
    setTrabajando(true)
    setMensaje('')
    const r = await desactivarAviso()
    if (r.ok) setEstado(r.estado)
    else setMensaje('No hemos podido quitarlo. Inténtalo de nuevo en un momento.')
    setTrabajando(false)
  }

  return (
    <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4">
      <p className="text-purple-300 text-xs tracking-widest uppercase mb-2">Recordatorio diario</p>
      <p className="text-white/50 text-sm leading-relaxed mb-3">
        Recibe un aviso al día con una invitación para reflexionar: tu carta, la Luna, una afirmación… Cada día de la semana te lleva a una herramienta gratuita.
      </p>

      {estado === 'inactivo' && (
        <button
          onClick={activar}
          disabled={trabajando}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-40"
        >
          {trabajando ? 'Un momento...' : 'Activar el aviso diario'}
        </button>
      )}

      {estado === 'activo' && (
        <div className="flex flex-col gap-3">
          <p className="text-white text-sm">Activado en este dispositivo.</p>
          <button
            onClick={quitar}
            disabled={trabajando}
            className="w-full bg-white/10 border border-white/20 text-white/70 text-sm font-semibold py-3 rounded-xl hover:bg-white/20 transition disabled:opacity-40"
          >
            {trabajando ? 'Un momento...' : 'Quitar el aviso diario'}
          </button>
        </div>
      )}

      {estado === 'denegado' && (
        <p className="text-white/50 text-sm leading-relaxed">
          Has bloqueado los avisos en este navegador. Para activarlos, permítelos para Semitua en los ajustes del navegador.
        </p>
      )}

      {estado === 'ios-instalar' && (
        <p className="text-white/50 text-sm leading-relaxed">
          En iPhone y iPad, primero añade Semitua a tu pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrela desde ahí.
        </p>
      )}

      {estado === 'no-soportado' && (
        <p className="text-white/50 text-sm leading-relaxed">Este navegador no permite recibir avisos.</p>
      )}

      {mensaje && <p className="text-white/50 text-sm leading-relaxed mt-3" role="status">{mensaje}</p>}
    </div>
  )
}
