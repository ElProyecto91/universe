// src/lib/push.ts
// ============================================================
// Semitua — Recordatorio diario (cliente de las notificaciones push)
// ============================================================
// El navegador crea la suscripción y la guardamos en `push_subscriptions` (una fila por
// dispositivo). El envío lo hace el servidor (api/cron/push-diario.ts) y el aviso lo muestra
// public/push-sw.js. Aquí solo se decide si el aviso está disponible y se activa o desactiva.
//
// Hasta que exista VITE_VAPID_PUBLIC_KEY (la clave PÚBLICA de las claves VAPID; es pública por
// diseño y puede ir en el JavaScript), el estado es «sin-clave» y la tarjeta no se enseña.
// ============================================================

import { supabase } from './supabase'
import { idiomaActual } from '../i18n/motor'

export type EstadoAviso =
  | 'sin-clave'       // el servicio aún no está configurado: no se enseña nada
  | 'no-soportado'    // este navegador no puede recibir avisos
  | 'ios-instalar'    // iPhone/iPad: hay que añadir Semitua a la pantalla de inicio primero
  | 'denegado'        // la persona bloqueó los avisos en el navegador
  | 'inactivo'        // se puede activar
  | 'activo'          // este dispositivo recibe el aviso

export type ResultadoAviso = { ok: true; estado: EstadoAviso } | { ok: false; motivo: 'permiso' | 'fallo' }

const CLAVE_PUBLICA: string = (import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim()
const ESPERA_SW_MS = 4000

/** Convierte la clave VAPID (base64url) en los bytes que pide el navegador. */
export function claveABytes(base64url: string): Uint8Array {
  const relleno = '='.repeat((4 - (base64url.length % 4)) % 4)
  const base64 = (base64url + relleno).replace(/-/g, '+').replace(/_/g, '/')
  const binario = atob(base64)
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
  return bytes
}

function esIOS(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function esAppInstalada(): boolean {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  } catch {
    return false
  }
}

function puedeRecibirAvisos(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined'
}

/** El service worker de la PWA. En desarrollo no hay ninguno: se devuelve null en vez de esperar para siempre. */
async function registroSW(): Promise<ServiceWorkerRegistration | null> {
  try {
    const ya = await navigator.serviceWorker.getRegistration()
    if (ya) return ya.active ? ya : await navigator.serviceWorker.ready
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>(resolve => setTimeout(() => resolve(null), ESPERA_SW_MS)),
    ])
  } catch {
    return null
  }
}

function zonaHoraria(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

/** ¿Está configurado el servicio? Si no, la tarjeta ni se enseña. */
export function avisoConfigurado(): boolean {
  return CLAVE_PUBLICA.length > 0
}

/** Estado actual de este dispositivo. Requiere sesión iniciada para poder decir «activo». */
export async function estadoAviso(): Promise<EstadoAviso> {
  if (!avisoConfigurado()) return 'sin-clave'
  if (!puedeRecibirAvisos()) return esIOS() && !esAppInstalada() ? 'ios-instalar' : 'no-soportado'
  if (Notification.permission === 'denied') return 'denegado'

  const registro = await registroSW()
  if (!registro) return 'no-soportado'
  const suscripcion = await registro.pushManager.getSubscription()
  if (!suscripcion) return 'inactivo'

  // La suscripción del navegador solo vale si está guardada para esta cuenta.
  const { data } = await supabase.from('push_subscriptions').select('id, idioma, zona').eq('endpoint', suscripcion.endpoint).maybeSingle()
  if (!data) return 'inactivo'

  // Si ha cambiado el idioma o la zona horaria del dispositivo, se actualiza en silencio.
  const idioma = idiomaActual()
  const zona = zonaHoraria()
  if (data.idioma !== idioma || data.zona !== zona) {
    await supabase.from('push_subscriptions').update({ idioma, zona }).eq('endpoint', suscripcion.endpoint)
  }
  return 'activo'
}

/** Pide permiso, crea la suscripción y la guarda. Hay que llamarla desde un toque de la persona. */
export async function activarAviso(): Promise<ResultadoAviso> {
  try {
    if (!avisoConfigurado() || !puedeRecibirAvisos()) return { ok: false, motivo: 'fallo' }

    const permiso = await Notification.requestPermission()
    if (permiso !== 'granted') return { ok: false, motivo: 'permiso' }

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { ok: false, motivo: 'fallo' }

    const registro = await registroSW()
    if (!registro) return { ok: false, motivo: 'fallo' }

    // Una suscripción nueva cada vez: así una dirección vieja, de otra cuenta, no choca con la nueva.
    const previa = await registro.pushManager.getSubscription()
    if (previa) await previa.unsubscribe()

    const suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: claveABytes(CLAVE_PUBLICA) as BufferSource,
    })
    const json = suscripcion.toJSON()
    const p256dh = json.keys?.p256dh
    const auth = json.keys?.auth
    if (!json.endpoint || !p256dh || !auth) {
      await suscripcion.unsubscribe()
      return { ok: false, motivo: 'fallo' }
    }

    const { data, error } = await supabase
      .from('push_subscriptions')
      .insert({ user_id: session.user.id, endpoint: json.endpoint, p256dh, auth, idioma: idiomaActual(), zona: zonaHoraria() })
      .select('id')
    if (error || !data || data.length === 0) {
      await suscripcion.unsubscribe()
      return { ok: false, motivo: 'fallo' }
    }
    return { ok: true, estado: 'activo' }
  } catch {
    return { ok: false, motivo: 'fallo' }
  }
}

/** Quita este dispositivo: borra la fila y cancela la suscripción del navegador. */
export async function desactivarAviso(): Promise<ResultadoAviso> {
  try {
    if (!puedeRecibirAvisos()) return { ok: true, estado: 'inactivo' }
    const registro = await registroSW()
    const suscripcion = registro ? await registro.pushManager.getSubscription() : null
    if (suscripcion) {
      const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', suscripcion.endpoint)
      if (error) return { ok: false, motivo: 'fallo' }
      await suscripcion.unsubscribe()
    }
    return { ok: true, estado: 'inactivo' }
  } catch {
    return { ok: false, motivo: 'fallo' }
  }
}

/**
 * Para cerrar sesión o eliminar la cuenta: que el dispositivo deje de recibir avisos de esa
 * cuenta. Nunca lanza ni bloquea: si algo falla, el servidor lo limpia solo cuando el
 * navegador rechace el envío.
 */
export async function olvidarAvisos(): Promise<void> {
  try {
    if (!puedeRecibirAvisos()) return
    await Promise.race([desactivarAviso(), new Promise(resolve => setTimeout(resolve, ESPERA_SW_MS))])
  } catch {
    // nada
  }
}
