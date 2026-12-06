// src/lib/actualizacion.ts
// ============================================================
// Semitua — Versión nueva de la app instalada (PWA)
//
// El service worker (vite-plugin-pwa, skipWaiting + clientsClaim) descarga la versión nueva en
// segundo plano y toma el control solo, pero la pantalla que ya está abierta sigue ejecutando el
// JavaScript antiguo hasta que se recarga. Una app instalada que casi nunca se cierra podía quedarse
// semanas en una versión vieja. Este módulo cierra ese hueco sin molestar a nadie:
//
//  · Busca versión nueva al volver a la app y cada 30 minutos mientras está abierta.
//  · Si la versión nueva llega nada más abrir (primeros segundos y sin que la persona haya tocado
//    nada), recarga en el acto: no se nota.
//  · Si llega más tarde, NO recarga a mitad de una lectura. Espera a la siguiente navegación
//    (cuando la persona pasa a otra pantalla) y recarga ahí, con la ruta nueva ya puesta.
//
// No muestra ningún texto, así que no necesita traducción. Nunca lanza: ante cualquier problema la
// app sigue como estaba.
// ============================================================

/** Cada cuánto se busca versión nueva mientras la app está visible */
const INTERVALO_COMPROBACION_MS = 30 * 60 * 1000
/** Mínimo entre dos búsquedas (volver a la app muchas veces seguidas no debe pedir nada cada vez) */
const ESPERA_MIN_ENTRE_COMPROBACIONES_MS = 10 * 60 * 1000
/** Hasta cuándo, desde que se abrió la app, una versión nueva se aplica en el acto */
const VENTANA_INICIAL_MS = 8000
/** Freno: nunca recargar dos veces seguidas por versión en menos de este tiempo */
const FRENO_MS = 60 * 1000
const CLAVE_FRENO = 'semitua_recarga_por_version'

let iniciado = false
let hayControlador = false
let huboInteraccion = false
let versionNuevaPendiente = false
let ultimaComprobacion = 0

function recargar(): void {
  try {
    const ultima = Number(sessionStorage.getItem(CLAVE_FRENO) ?? 0)
    if (Date.now() - ultima < FRENO_MS) return
    sessionStorage.setItem(CLAVE_FRENO, String(Date.now()))
  } catch { /* sin almacenamiento: se recarga igualmente, una vez por evento */ }
  window.location.reload()
}

/** ¿Está la persona escribiendo? No se recarga con un texto a medias. */
function estaEscribiendo(): boolean {
  const el = document.activeElement as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
}

function comprobarVersionNueva(forzar = false): void {
  const ahora = Date.now()
  if (!forzar && ahora - ultimaComprobacion < ESPERA_MIN_ENTRE_COMPROBACIONES_MS) return
  ultimaComprobacion = ahora
  navigator.serviceWorker
    .getRegistration()
    .then(registro => registro?.update())
    .catch(() => { /* sin red u otro problema: se intentará más tarde */ })
}

function alCambiarControlador(): void {
  // La primera instalación también cambia de controlador (de ninguno al nuevo): no es una actualización
  if (!hayControlador) { hayControlador = true; return }
  versionNuevaPendiente = true
  if (!huboInteraccion && performance.now() < VENTANA_INICIAL_MS && !estaEscribiendo()) recargar()
}

/** Se llama una vez al arrancar la app. */
export function iniciarActualizacionAutomatica(): void {
  if (iniciado) return
  iniciado = true
  try {
    if (!('serviceWorker' in navigator)) return
    hayControlador = !!navigator.serviceWorker.controller
    navigator.serviceWorker.addEventListener('controllerchange', alCambiarControlador)

    const alTocar = () => { huboInteraccion = true }
    window.addEventListener('pointerdown', alTocar, { once: true, passive: true })
    window.addEventListener('keydown', alTocar, { once: true, passive: true })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') comprobarVersionNueva()
    })
    window.setInterval(() => {
      if (document.visibilityState === 'visible') comprobarVersionNueva(true)
    }, INTERVALO_COMPROBACION_MS)
  } catch { /* la app sigue funcionando sin actualización automática */ }
}

/**
 * Se llama cuando la persona pasa a otra pantalla. Si hay versión nueva esperando, recarga ahí:
 * la ruta ya está puesta, así que solo parece una navegación un poco más lenta.
 */
export function aplicarVersionNuevaAlNavegar(): void {
  if (versionNuevaPendiente && !estaEscribiendo()) recargar()
}
