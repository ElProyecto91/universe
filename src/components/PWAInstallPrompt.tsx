// src/components/PWAInstallPrompt.tsx
// ============================================================
// Semitua — Aviso para instalar la app
// Aparece una vez, a los 30 segundos. En Android y escritorio usa el aviso del navegador (`beforeinstallprompt`); en iPhone y
// iPad no existe ese aviso y la única vía es el menú Compartir de Safari, así que allí se explica el paso a paso. Si la persona
// lo rechaza o ya tiene la app instalada, no vuelve a salir.
// ============================================================

import { useState, useEffect } from 'react'
import { registrarEvento } from '../hooks/useAnalytics'

const CLAVE_RECHAZADO = 'pwa_prompt_rechazado'
const ESPERA_MS = 30000

/** iPhone, iPad o iPod (el iPad moderno se presenta como un Mac con pantalla táctil) */
function esIOS(): boolean {
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/** La app ya se abrió desde el icono de la pantalla de inicio */
function yaInstalada(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

type Modo = 'navegador' | 'ios'

export default function PWAInstallPrompt() {
  const [prompt, setPrompt] = useState<any>(null)
  const [modo, setModo] = useState<Modo | null>(null)
  const [visible, setVisible] = useState(false)
  const [instalado, setInstalado] = useState(false)

  useEffect(() => {
    // No mostrar si el usuario lo rechazó o si ya está instalado como app
    try { if (localStorage.getItem(CLAVE_RECHAZADO)) return } catch { /* sin almacenamiento: se muestra igual */ }
    if (yaInstalada()) {
      setInstalado(true)
      return
    }

    let temporizador: ReturnType<typeof setTimeout> | undefined
    const mostrarTras = () => {
      temporizador = setTimeout(() => {
        setVisible(true)
        void registrarEvento({ evento: 'instalacion_pwa', detalle: 'aviso_mostrado' })
      }, ESPERA_MS)
    }

    const alInstalar = (e: Event) => {
      e.preventDefault()
      setPrompt(e)
      setModo('navegador')
      // Mostrar el aviso tras 30 segundos en la app
      clearTimeout(temporizador)
      mostrarTras()
    }
    const alInstalada = () => { setInstalado(true); void registrarEvento({ evento: 'instalacion_pwa', detalle: 'instalada' }) }

    window.addEventListener('beforeinstallprompt', alInstalar)
    window.addEventListener('appinstalled', alInstalada)

    // iPhone y iPad: nunca llega `beforeinstallprompt`, se explica el menú Compartir
    if (esIOS()) {
      setModo('ios')
      mostrarTras()
    }

    return () => {
      clearTimeout(temporizador)
      window.removeEventListener('beforeinstallprompt', alInstalar)
      window.removeEventListener('appinstalled', alInstalada)
    }
  }, [])

  const instalar = async () => {
    if (!prompt) return
    prompt.prompt()
    const { outcome } = await prompt.userChoice
    void registrarEvento({ evento: 'instalacion_pwa', detalle: outcome === 'accepted' ? 'aceptada' : 'rechazada' })
    if (outcome === 'accepted') {
      setVisible(false)
      setInstalado(true)
    } else {
      rechazar()
    }
  }

  const rechazar = () => {
    void registrarEvento({ evento: 'instalacion_pwa', detalle: 'cerrada' })
    try { localStorage.setItem(CLAVE_RECHAZADO, 'true') } catch { /* sin almacenamiento: no pasa nada */ }
    setVisible(false)
  }

  if (!visible || instalado || modo === null) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
      <div
        role="dialog"
        aria-label="Instala Semitua"
        className="w-full max-w-sm pointer-events-auto mx-4 mb-4 rounded-3xl overflow-hidden"
        style={{ background: 'rgba(10,0,25,0.97)', border: '1px solid rgba(167,139,250,0.3)' }}
      >
        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div aria-hidden="true" className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-2xl flex-shrink-0">
              ✨
            </div>
            <div>
              <p className="text-white font-bold text-sm">Instala Semitua</p>
              {modo === 'ios' ? (
                <p className="text-white/60 text-xs mt-0.5 leading-relaxed">
                  Para tenerla en tu pantalla de inicio, pulsa el botón Compartir de tu navegador y elige «Añadir a pantalla de inicio».
                </p>
              ) : (
                <p className="text-white/60 text-xs mt-0.5 leading-relaxed">
                  Accede más rápido, funciona offline y recibe notificaciones.
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={rechazar}
              className="flex-1 bg-white/10 border border-white/20 text-white/60 text-sm font-semibold py-3 rounded-full"
            >
              {modo === 'ios' ? 'Entendido' : 'Ahora no'}
            </button>
            {modo === 'navegador' && (
              <button
                onClick={instalar}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold py-3 rounded-full"
              >
                Instalar app
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
