// src/components/CookieBanner.tsx
// ============================================================
// Semitua — Banner de cookies (LSSI + RGPD)
// Aparece en el primer acceso, sea cual sea la página por la que se entre, y ocupa lo mínimo.
// La decisión se guarda en consentimiento.ts; la analítica solo se registra si se aceptó.
// ============================================================

import { useState, useEffect } from 'react'
import { leerConsentimiento, guardarConsentimiento, EVENTO_PREFERENCIAS_COOKIES } from '../lib/consentimiento'

export default function CookieBanner() {
  const [visible, setVisible] = useState(false)
  const [mostrarDetalle, setMostrarDetalle] = useState(false)

  useEffect(() => {
    const comprobar = () => setVisible(leerConsentimiento() === null)
    comprobar()
    // Legal › Cookies permite volver a decidir
    window.addEventListener(EVENTO_PREFERENCIAS_COOKIES, comprobar)
    return () => window.removeEventListener(EVENTO_PREFERENCIAS_COOKIES, comprobar)
  }, [])

  const decidir = (analiticas: boolean) => {
    guardarConsentimiento(analiticas)
    setVisible(false)
    setMostrarDetalle(false)
  }

  if (!visible) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center pointer-events-none">
      <div
        className="w-full max-w-sm pointer-events-auto"
        style={{
          background: 'linear-gradient(to top, rgba(0,0,0,0.98), rgba(10,0,20,0.97))',
          borderTop: '1px solid rgba(167,139,250,0.2)',
        }}
      >
        <div className="px-4 py-3 flex flex-col gap-3">

          <p className="text-white/60 text-xs leading-relaxed">
            🍪 Usamos almacenamiento técnico para que la app funcione y, si lo permites, analíticas anónimas para mejorarla. Sin publicidad.{' '}
            <button
              onClick={() => setMostrarDetalle(!mostrarDetalle)}
              className="text-purple-400 underline"
            >
              {mostrarDetalle ? 'Ocultar' : 'Detalle'}
            </button>
          </p>

          {mostrarDetalle && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col gap-2">
              <p className="text-white/60 text-xs leading-relaxed">
                <span className="text-green-400">●</span> <strong className="text-white">Técnicas</strong>: sesión y preferencias. Necesarias; no se pueden desactivar.
              </p>
              <p className="text-white/60 text-xs leading-relaxed">
                <span className="text-amber-400">●</span> <strong className="text-white">Analíticas</strong>: qué herramientas usas, a qué hora y desde qué tipo de dispositivo, sin guardar tu IP. Solo si aceptas.
              </p>
              <p className="text-white/60 text-xs leading-relaxed">
                Puedes cambiar tu decisión cuando quieras en{' '}
                <a href="/legal" className="text-purple-400 underline">Legal › Cookies</a>.
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => decidir(false)}
              className="flex-1 bg-white/10 border border-white/20 text-white/70 text-xs font-semibold py-2.5 rounded-full hover:bg-white/20 transition"
            >
              Solo necesarias
            </button>
            <button
              onClick={() => decidir(true)}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold py-2.5 rounded-full hover:opacity-90 transition"
            >
              Aceptar todas
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}
