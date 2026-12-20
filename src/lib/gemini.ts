// src/lib/gemini.ts
// ============================================================
// Semitua — Helper centralizado de Gemini
//
// Toda la IA pasa por la Edge Function `gemini`, que es quien aplica el kill switch, el
// presupuesto, el cupo por plan, la caché compartida y el registro de uso. Aquí solo se
// monta la petición y se traduce la respuesta; no se consulta ninguna tabla.
//
// Lo que la persona ve cuando algo no sale:
//  · Un fallo transitorio (red, servicio ocupado) se reintenta una vez sin que lo note.
//  · Los mensajes son siempre tranquilos: nunca «error», nunca un código ni un detalle técnico.
//  · Los avisos de cupo o de presupuesto sí dicen la verdad (qué pasó y qué hacer).
//  · Dos peticiones idénticas a la vez (doble toque) comparten una sola llamada.
//
// Modelos: Flash gemini-3.6-flash ($0.75/$3.75 por 1M tokens)
//          Lite  gemini-3.1-flash-lite ($0.25/$1.50 por 1M tokens)
// ============================================================

import { supabase } from './supabase'
import { registrarEvento } from '../hooks/useAnalytics'
import { idiomaActual } from '../i18n/motor'
import { adaptarPrompt, factorTokens } from '../i18n/ia'

const SUPABASE_FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`

// Versión del protocolo con la función. Desde la 2 el contador diario del perfil lo escribe el
// servidor; la función solo lo hace si el cliente se identifica así (si no, lo contaría doble).
const VERSION_CLIENTE = 2

// La función puede tardar hasta ~80 s en el peor caso (Flash, respaldo en Lite y un reintento).
const LIMITE_ESPERA_MS = 95_000
const PAUSA_REINTENTO_MS = 1500

// Costes (USD por token), solo para estimar el coste que se muestra en el panel
const COSTE = {
  flash: { entrada: 0.00000075, salida: 0.00000375 },
  lite: { entrada: 0.00000025, salida: 0.0000015 },
}

export interface LlamarGeminiParams {
  herramienta: string
  prompt: string
  userId?: string | null
  /** Sin efecto: el plan lo comprueba la Edge Function. Se conserva por compatibilidad. */
  esPremium?: boolean
  usarLite?: boolean
  /** Pide a la Edge Function que reutilice la respuesta de un prompt idéntico (caché compartida). */
  cacheable?: boolean
  /** Horas de vida en la caché; 0 = permanente. */
  cacheExpiraHoras?: number
  maxTokens?: number
  temperatura?: number
}

/** Motivo del fallo, para que cada pantalla decida qué enseñar. */
export type CodigoErrorIA =
  | 'limite_invitado' // sin cuenta: máximo alcanzado → invitar a crear cuenta
  | 'limite_dia' // cupo diario del plan agotado
  | 'limite_hora' // demasiadas seguidas
  | 'presupuesto' // presupuesto global de la comunidad
  | 'pausado' // kill switch
  | 'ia_ocupada' // Gemini saturado
  | 'ia' // Gemini o la función no respondieron
  | 'sin_texto' // Gemini no devolvió texto
  | 'peticion' // petición no válida
  | 'no_autorizado' // clave o sesión no válidas
  | 'interno' // fallo interno de la función
  | 'red' // sin conexión o tiempo agotado
  | 'desconocido'

export interface LlamarGeminiResult {
  texto: string
  fromCache: boolean
  tokensUsados: number
  costeUsd: number
  modelo: 'flash' | 'lite' | 'cache'
  /** Mensaje ya pensado para mostrar a la persona (nunca técnico). */
  error?: string
  codigo?: CodigoErrorIA
}

/** Cupo diario tras una consulta (lo devuelve la función); lo usa useUserPlan. */
export const EVENTO_CUPO = 'semitua:cupo'
export interface CupoDetalle { plan: string; restantes: number; limite: number }

// Solo se reintenta lo que suele arreglarse solo. Un cupo agotado no se arregla repitiendo, y
// «sin_texto» ya lo intentó la función con dos modelos.
const REINTENTABLES: ReadonlySet<CodigoErrorIA> = new Set<CodigoErrorIA>(['ia', 'interno', 'red'])

// Un cupo agotado, una pausa o una petición no válida no se arreglan repitiendo
const SIN_REINTENTO: ReadonlySet<string> = new Set(['limite_invitado', 'limite_dia', 'limite_hora', 'presupuesto', 'pausado', 'peticion'])

/** ¿Tiene sentido ofrecer «inténtalo otra vez» tras este fallo? Lo usan las páginas. */
export function sePuedeReintentar(codigo?: string): boolean {
  return !codigo || !SIN_REINTENTO.has(codigo)
}

// Peticiones en curso, para que un doble toque no pague dos veces la misma consulta
const enVuelo = new Map<string, Promise<LlamarGeminiResult>>()

const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export async function llamarGemini(params: LlamarGeminiParams): Promise<LlamarGeminiResult> {
  const {
    herramienta,
    usarLite = true, // Lite por defecto: Flash solo con `usarLite: false` y decisión expresa
    cacheable = false,
    cacheExpiraHoras = 24,
    temperatura = 0.8,
  } = params

  // En otro idioma el prompt lleva la instrucción de idioma y se da más margen de palabras. En
  // español ambos quedan intactos, así que la caché compartida del servidor sigue valiendo.
  const idioma = idiomaActual()
  const prompt = adaptarPrompt(params.prompt, idioma)
  const maxTokens = Math.round((params.maxTokens ?? (usarLite ? 600 : 1500)) * factorTokens(idioma))

  const clave = [herramienta, usarLite, maxTokens, temperatura, prompt].join('\u0001')
  const pendiente = enVuelo.get(clave)
  if (pendiente) return pendiente

  const trabajo = (async () => {
    const peticion = { herramienta, prompt, usarLite, cacheable, cacheExpiraHoras, maxTokens, temperatura }
    let resultado = await intentar(peticion)
    if (resultado.error && resultado.codigo && REINTENTABLES.has(resultado.codigo)) {
      await pausa(PAUSA_REINTENTO_MS)
      resultado = await intentar(peticion)
    }
    // Un fallo que la persona ve (tras el reintento) se anota con su código; nunca el prompt ni la respuesta
    if (resultado.error) void registrarEvento({ evento: 'fallo_ia', detalle: resultado.codigo ?? 'desconocido' })
    return resultado
  })()

  enVuelo.set(clave, trabajo)
  try {
    return await trabajo
  } finally {
    enVuelo.delete(clave)
  }
}

interface Peticion {
  herramienta: string
  prompt: string
  usarLite: boolean
  cacheable: boolean
  cacheExpiraHoras: number
  maxTokens: number
  temperatura: number
}

async function intentar(p: Peticion): Promise<LlamarGeminiResult> {
  const modelo: 'flash' | 'lite' = p.usarLite ? 'lite' : 'flash'
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), LIMITE_ESPERA_MS)

  try {
    // Si la sesión no se puede leer se sigue como invitado: mejor eso que ninguna respuesta
    let token: string | null = null
    try {
      const { data: { session } } = await supabase.auth.getSession()
      token = session?.access_token ?? null
    } catch (err) {
      console.error('[gemini] no se pudo leer la sesión', err)
    }

    // La clave publicable (sb_publishable_…) NO es un JWT: va en la cabecera apikey, nunca en
    // Authorization (la plataforma la rechazaría con «Invalid JWT»). Authorization solo
    // lleva el JWT de la sesión cuando el usuario ha iniciado sesión.
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    const claveProyecto = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (claveProyecto) headers['apikey'] = claveProyecto
    if (token) headers['Authorization'] = `Bearer ${token}`

    const response = await fetch(`${SUPABASE_FUNCTIONS_URL}/gemini`, {
      method: 'POST',
      headers,
      signal: control.signal,
      body: JSON.stringify({
        prompt: p.prompt,
        herramienta: p.herramienta,
        usarLite: p.usarLite,
        maxTokens: p.maxTokens,
        temperatura: p.temperatura,
        cacheable: p.cacheable,
        cacheHoras: p.cacheExpiraHoras,
        cliente: VERSION_CLIENTE,
      }),
    })

    if (!response.ok) {
      // La función responde { error, codigo }. Si el cuerpo no es suyo (plataforma, proxy) se
      // deduce el motivo del estado HTTP.
      let cuerpo: { error?: string; codigo?: CodigoErrorIA } = {}
      try { cuerpo = await response.json() } catch { /* cuerpo no JSON */ }
      const codigo = cuerpo.codigo ?? codigoDeEstado(response.status)
      console.error(`[gemini/${modelo}] ${p.herramienta}:`, response.status, codigo)
      return fallo(mensajeDeFallo(codigo, response.status, cuerpo.error), codigo)
    }

    const data = await response.json()
    const texto: string = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    if (!texto) return fallo(mensajeDeFallo('sin_texto', 200), 'sin_texto')

    if (data._cupo && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<CupoDetalle>(EVENTO_CUPO, { detail: data._cupo }))
    }

    if (data._cache) {
      return { texto, fromCache: true, tokensUsados: 0, costeUsd: 0, modelo: 'cache' }
    }

    const tokensEntrada: number = data.usageMetadata?.promptTokenCount ?? 0
    const tokensSalida: number = data.usageMetadata?.candidatesTokenCount ?? 0
    const precio = COSTE[modelo]
    return {
      texto,
      fromCache: false,
      tokensUsados: tokensEntrada + tokensSalida,
      costeUsd: tokensEntrada * precio.entrada + tokensSalida * precio.salida,
      modelo,
    }
  } catch (err) {
    console.error(`[gemini/${modelo}] ${p.herramienta}: sin respuesta`, err)
    return fallo(mensajeDeFallo('red', 0), 'red')
  } finally {
    clearTimeout(reloj)
  }
}

// ── Helpers ────────────────────────────────────────────────

function fallo(mensaje: string, codigo: CodigoErrorIA): LlamarGeminiResult {
  return { texto: '', fromCache: false, tokensUsados: 0, costeUsd: 0, modelo: 'flash', error: mensaje, codigo }
}

function codigoDeEstado(estado: number): CodigoErrorIA {
  if (estado === 401 || estado === 403) return 'no_autorizado'
  if (estado === 413) return 'peticion'
  if (estado === 429) return 'ia_ocupada'
  if (estado >= 500) return 'ia'
  return 'desconocido'
}

const MENSAJE_CALMA = 'El universo necesita un momento para responder. Respira hondo e inténtalo de nuevo en unos segundos.'

/**
 * Texto para la persona. Los avisos de cupo y presupuesto vienen redactados por la función y
 * dicen la verdad; el resto se sustituye por un mensaje tranquilo, sin términos técnicos.
 */
function mensajeDeFallo(codigo: CodigoErrorIA, estado: number, deLaFuncion?: string): string {
  switch (codigo) {
    case 'limite_invitado':
      return deLaFuncion || 'Has llegado al máximo de consultas sin cuenta. Crea tu cuenta gratis para seguir.'
    case 'limite_dia':
      return deLaFuncion || 'Has usado tus consultas de hoy. Se renuevan mañana.'
    case 'limite_hora':
      return deLaFuncion || 'Has hecho muchas consultas seguidas. Espera unos minutos y vuelve a intentarlo.'
    case 'presupuesto':
      return deLaFuncion || 'Hoy hemos llegado al límite de consultas de la comunidad. Vuelve mañana.'
    case 'pausado':
      return deLaFuncion || 'La IA está en pausa un rato. Vuelve en unos minutos.'
    case 'peticion':
      return estado === 413
        ? 'Tu consulta es demasiado larga. Acórtala un poco e inténtalo de nuevo.'
        : MENSAJE_CALMA
    case 'no_autorizado':
      return 'No hemos podido identificarte. Recarga la página e inténtalo de nuevo.'
    case 'red':
      return 'Parece que no hay conexión ahora mismo. Cuando vuelva, inténtalo de nuevo.'
    default:
      return MENSAJE_CALMA
  }
}
