// src/components/PuertaPlan.tsx
// ============================================================
// Semitua — Puerta de plan por ruta
// Se usa como ruta de diseño (layout route) en App.tsx: envuelve todas las herramientas y
// decide en UN solo sitio si la ruta actual exige Premium (planUtils.RUTAS_PREMIUM).
// Mientras PAGOS_ACTIVOS sea false no consulta nada y deja pasar.
// ============================================================

import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { rutaExigePremium } from '../lib/planUtils'
import { useUserPlan } from '../hooks/useUserPlan'
import Paywall from './Paywall'

function PuertaPremium() {
  const { esPremium, cargando } = useUserPlan()
  const navigate = useNavigate()

  if (cargando) return <div className="min-h-screen" style={{ backgroundColor: '#0d0015' }} />
  if (esPremium) return <Outlet />

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0d0015' }}>
      <Paywall motivo="herramienta" onCerrar={() => navigate('/universo')} />
    </div>
  )
}

export default function PuertaPlan() {
  const { pathname } = useLocation()
  return rutaExigePremium(pathname) ? <PuertaPremium /> : <Outlet />
}
