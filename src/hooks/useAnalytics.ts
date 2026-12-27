// src/hooks/useAnalytics.ts
// ============================================================
// Semitua — Hook de analíticas
// Registra eventos de uso en analytics_eventos.
// Compatible con RGPD: sin contenido personal y sin enviar la IP a terceros (el país se deduce
// del idioma del navegador, no de una consulta externa).
// ============================================================

import { supabase } from '../lib/supabase'
import { analiticasPermitidas } from '../lib/consentimiento'
import { sesionActual } from '../lib/sesion'
import { origenParaEvento } from '../lib/origen'
import { detalleMedible, rutaMedible } from '../lib/medicion'

// Detectar dispositivo
function getDispositivo(): 'mobile' | 'tablet' | 'desktop' {
  const ua = navigator.userAgent
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet'
  if (/mobile|iphone|ipod|android|blackberry|mini|windows\sce|palm/i.test(ua)) return 'mobile'
  return 'desktop'
}

// Detectar navegador
function getNavegador(): string {
  const ua = navigator.userAgent
  if (ua.includes('Chrome')) return 'chrome'
  if (ua.includes('Safari')) return 'safari'
  if (ua.includes('Firefox')) return 'firefox'
  if (ua.includes('Edge')) return 'edge'
  return 'otro'
}

// Calcular rango de edad desde fecha de nacimiento
function getRangoEdad(fechaNacimiento: string): string {
  if (!fechaNacimiento) return ''
  const edad = new Date().getFullYear() - new Date(fechaNacimiento).getFullYear()
  if (edad < 25) return '<25'
  if (edad < 35) return '25-34'
  if (edad < 45) return '35-44'
  if (edad < 55) return '45-54'
  return '55+'
}

// País aproximado: la región del idioma del navegador (es-MX → MX). No se consulta a ningún
// tercero ni se usa la IP; si el idioma no trae región, queda vacío.
function getPais(): string {
  const m = /[-_]([A-Za-z]{2})$/.exec(navigator.language || '')
  return m ? m[1].toUpperCase() : ''
}

// ── Tipos de eventos ─────────────────────────────────────────
type TipoEvento =
  | 'herramienta_abierta'
  | 'lectura_completada'
  | 'lectura_cacheada'
  | 'paywall_alcanzado'
  | 'valoracion'
  | 'limite_alcanzado'
  // Páginas y acciones (ver src/lib/medicion.ts)
  | 'pagina_vista'
  | 'permanencia'
  | 'instalacion_pwa'
  | 'compartir'
  | 'escucha_voz'
  | 'fallo_ia'
  | 'registro_enviado'
  | 'sesion_iniciada'
  | 'lista_espera'
  | 'push_activado'
  | 'lilith_calculada'
  | 'agrupar_regiones'

interface RegistrarEventoParams {
  evento?: TipoEvento
  herramienta?: string
  esPremium?: boolean
  desdCache?: boolean
  tiempoMs?: number
  modeloIa?: string
  valoracion?: 1 | -1
  llegoPaywall?: boolean
  limiteAlcanzado?: boolean
  completoLectura?: boolean
  herramientaAnterior?: string
  /** Texto corto y controlado: qué botón, qué código de fallo, qué plan. Nunca contenido de la persona. */
  detalle?: string
  /** Ruta de la web donde ocurre. Si no se pasa, se toma la de la pantalla actual. */
  ruta?: string

  // Forma antigua, que aún usan varias páginas. Se traduce a la actual; el resto de campos
  // sueltos (signo, user_id…) se ignoran: el usuario sale de la sesión.
  accion?: string
  desde_cache?: boolean
  tiempo_respuesta_ms?: number
  [otro: string]: unknown
}

// La tabla exige `evento` (NOT NULL): antes, las llamadas con `accion` fallaban sin avisar y
// esos eventos no llegaban nunca.
const ACCION_A_EVENTO: Record<string, string> = {
  paywall_mostrado: 'paywall_alcanzado',
}

function nombreDeEvento(p: RegistrarEventoParams, desdeCache: boolean): string {
  if (p.evento) return p.evento
  if (p.accion === 'lectura_ia') return desdeCache ? 'lectura_cacheada' : 'lectura_completada'
  if (p.accion) return (ACCION_A_EVENTO[p.accion] ?? p.accion).slice(0, 40)
  return 'desconocido'
}

// Tope por pestaña: un bucle con un fallo no debe llenar la tabla
const MAX_EVENTOS_POR_SESION = 400
let eventosEnviados = 0
let avisoFalloEmitido = false
// Si la base aún no tiene las columnas nuevas (origen, campaña, ruta y detalle: migración pendiente), se deja de
// enviarlas: el resto del evento se guarda igual y la analítica no se pierde
let sinColumnasNuevas = false

// ── Función principal ────────────────────────────────────────
export async function registrarEvento(params: RegistrarEventoParams): Promise<void> {
  try {
    // Sin consentimiento (sin decidir o «Solo necesarias») no se guarda ningún evento de uso
    if (!analiticasPermitidas()) return
    if (eventosEnviados >= MAX_EVENTOS_POR_SESION) return
    eventosEnviados++

    // La sesión se lee del almacenamiento local: getUser() hacía una llamada de red por evento
    const { data: { session } } = await supabase.auth.getSession()
    const userId = session?.user?.id ?? null

    // Datos del perfil del usuario
    const fechaNacimiento = localStorage.getItem('fechaNacimiento') || ''
    const signo = localStorage.getItem('signo') || ''
    const intencion = localStorage.getItem('intencion') || ''

    // Sesión anónima y número de sesión (cuántas veces ha vuelto este dispositivo). Se calcula aquí,
    // después de comprobar el consentimiento, porque guarda un contador en el dispositivo.
    const sesion = sesionActual(localStorage, sessionStorage, Date.now())
    const numSesion = sesion.numero
    const esNuevoUsuario = numSesion === 1

    const now = new Date()

    const desdeCache = params.desdCache ?? params.desde_cache ?? false
    const evento = nombreDeEvento(params, desdeCache)
    const tiempo = params.tiempoMs ?? params.tiempo_respuesta_ms
    const esLectura = evento === 'lectura_completada' || evento === 'lectura_cacheada'
    const { origen, campana } = origenParaEvento(sessionStorage, sesion.nueva)
    // Solo la ruta (sin «?» ni «#»); las pantallas internas devuelven null y no se anotan con ruta
    const ruta = params.ruta !== undefined ? rutaMedible(params.ruta) : rutaMedible(window.location.pathname)
    if (ruta === null && (evento === 'pagina_vista' || evento === 'permanencia')) return
    const detalle = detalleMedible(params.detalle)

    const fila = {
      user_id:              userId,
      session_id:           sesion.id,
      es_nuevo_usuario:     esNuevoUsuario,
      num_sesion:           numSesion,
      es_premium:           params.esPremium ?? false,

      evento,
      herramienta:          params.herramienta ?? null,
      herramienta_anterior: params.herramientaAnterior ?? localStorage.getItem('universe_ultima_herramienta'),

      desde_cache:          desdeCache,
      tiempo_ms:            typeof tiempo === 'number' && Number.isFinite(tiempo) ? Math.round(tiempo) : null,
      modelo_ia:            params.modeloIa ?? null,

      valoracion:           params.valoracion ?? null,
      llego_paywall:        params.llegoPaywall ?? evento === 'paywall_alcanzado',
      limite_alcanzado:     params.limiteAlcanzado ?? false,
      completo_lectura:     params.completoLectura ?? esLectura,

      signo_zodiacal:       signo || null,
      rango_edad:           getRangoEdad(fechaNacimiento) || null,
      intencion:            intencion || null,

      pais_iso:             getPais() || null,
      dispositivo:          getDispositivo(),
      navegador:            getNavegador(),
      idioma:               navigator.language?.substring(0, 2) || null,
      hora_dia:             now.getUTCHours(),
      dia_semana:           now.getDay(),
    }

    let { error } = await supabase.from('analytics_eventos')
      .insert((sinColumnasNuevas ? fila : { ...fila, origen, campana, ruta, detalle }) as typeof fila)
    if (error && !sinColumnasNuevas && /origen|campana|ruta|detalle/i.test(error.message ?? '')) {
      sinColumnasNuevas = true
      ;({ error } = await supabase.from('analytics_eventos').insert(fila))
    }

    // Supabase no lanza: devuelve el fallo. Se avisa una vez por pestaña para que se vea en consola.
    if (error && !avisoFalloEmitido) {
      avisoFalloEmitido = true
      console.warn('[analytics] no se pudo registrar el evento:', error.message)
    }

    // Actualizar última herramienta visitada
    if (params.herramienta) {
      localStorage.setItem('universe_ultima_herramienta', params.herramienta)
    }

  } catch (err) {
    // Silencioso — las analíticas nunca deben romper la app
    console.warn('[analytics]', err)
  }
}

/**
 * Como registrarEvento, pero espera (como mucho `maxMs`) a que salga la petición. Sirve justo antes de cambiar de
 * página (`window.location.href = …`), donde el navegador cancelaría un envío en curso. Nunca lanza.
 */
export async function registrarEventoYEsperar(params: RegistrarEventoParams, maxMs = 800): Promise<void> {
  await Promise.race([
    registrarEvento(params),
    new Promise<void>(r => setTimeout(r, maxMs)),
  ])
}

// ── Hook React para uso en componentes ──────────────────────
export function useAnalytics(herramienta: string, esPremium: boolean) {
  // Registrar apertura de herramienta al montar
  const registrarApertura = () => {
    registrarEvento({ evento: 'herramienta_abierta', herramienta, esPremium })
  }

  const registrarLectura = (params: {
    desdCache?: boolean
    tiempoMs?: number
    modeloIa?: string
  }) => {
    registrarEvento({
      evento: params.desdCache ? 'lectura_cacheada' : 'lectura_completada',
      herramienta,
      esPremium,
      desdCache: params.desdCache,
      tiempoMs: params.tiempoMs,
      modeloIa: params.modeloIa,
      completoLectura: true,
    })
  }

  const registrarPaywall = () => {
    registrarEvento({ evento: 'paywall_alcanzado', herramienta, esPremium: false, llegoPaywall: true })
  }

  const registrarValoracion = (valor: 1 | -1) => {
    registrarEvento({ evento: 'valoracion', herramienta, esPremium, valoracion: valor })
  }

  const registrarLimite = () => {
    registrarEvento({ evento: 'limite_alcanzado', herramienta, esPremium: false, limiteAlcanzado: true })
  }

  return { registrarApertura, registrarLectura, registrarPaywall, registrarValoracion, registrarLimite }
}
