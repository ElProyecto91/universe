// src/lib/gemini.ts
// ============================================================
// Semitua — Helper centralizado de Gemini
//
// Toda la IA pasa por la Edge Function `gemini`, que es quien aplica el kill switch, el
// presupuesto, el cupo por plan, la caché compartida y el registro de uso. Aquí solo se
// monta la petición y se traduce la respuesta; no se consulta ninguna tabla.
//
// Modelos: Flash gemini-3.6-flash ($0.75/$3.75 por 1M tokens)
//          Lite  gemini-3.1-flash-lite ($0.25/$1.50 por 1M tokens)
// ============================================================

import { supabase } from './supabase'

const SUPABASE_FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`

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
  | 'ia' // error de Gemini
  | 'sin_texto' // Gemini no devolvió texto
  | 'peticion' // petición no válida
  | 'red' // sin conexión
  | 'desconocido'

export interface LlamarGeminiResult {
  texto: string
  fromCache: boolean
  tokensUsados: number
  costeUsd: number
  modelo: 'flash' | 'lite' | 'cache'
  error?: string
  codigo?: CodigoErrorIA
}

/** Cupo diario tras una consulta (lo devuelve la función); lo usa useUserPlan. */
export const EVENTO_CUPO = 'semitua:cupo'
export interface CupoDetalle { plan: string; restantes: number; limite: number }

export async function llamarGemini(params: LlamarGeminiParams): Promise<LlamarGeminiResult> {
  const {
    herramienta,
    prompt,
    usarLite = false,
    cacheable = false,
    cacheExpiraHoras = 24,
    maxTokens = usarLite ? 600 : 1500,
    temperatura = 0.8,
  } = params

  const modelo: 'flash' | 'lite' = usarLite ? 'lite' : 'flash'

  try {
    const { data: { session } } = await supabase.auth.getSession()

    // La clave publicable (sb_publishable_…) NO es un JWT: va en la cabecera apikey, nunca en
    // Authorization (la plataforma la rechazaría con «Invalid JWT»). Authorization solo
    // lleva el JWT de la sesión cuando el usuario ha iniciado sesión.
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    const claveProyecto = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (claveProyecto) headers['apikey'] = claveProyecto
    if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`

    const response = await fetch(`${SUPABASE_FUNCTIONS_URL}/gemini`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt,
        herramienta,
        usarLite,
        maxTokens,
        temperatura,
        cacheable,
        cacheHoras: cacheExpiraHoras,
      }),
    })

    if (!response.ok) {
      // La función responde { error, codigo } con un mensaje ya pensado para la persona.
      let cuerpo: { error?: string; codigo?: CodigoErrorIA } = {}
      try { cuerpo = await response.json() } catch { /* cuerpo no JSON */ }
      console.error(`[gemini/${modelo}] ${herramienta}:`, response.status, cuerpo.codigo ?? '')
      return fallo(mensajeDeFallo(response.status, cuerpo), cuerpo.codigo ?? 'desconocido')
    }

    const data = await response.json()
    const texto: string = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    if (!texto) return fallo('La IA no pudo escribir esta vez. Inténtalo de nuevo.', 'sin_texto')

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
    console.error(`[gemini/${modelo}] ${herramienta}: error de red`, err)
    return fallo('Error de conexión. Comprueba tu internet e inténtalo de nuevo.', 'red')
  }
}

// ── Helpers ────────────────────────────────────────────────

function fallo(mensaje: string, codigo: CodigoErrorIA): LlamarGeminiResult {
  return { texto: '', fromCache: false, tokensUsados: 0, costeUsd: 0, modelo: 'flash', error: mensaje, codigo }
}

function mensajeDeFallo(estado: number, cuerpo: { error?: string }): string {
  if (cuerpo.error && estado !== 401 && estado !== 403 && estado < 500) return cuerpo.error
  if (estado === 429) return 'Demasiadas consultas. Inténtalo en unos segundos.'
  if (estado === 503 && cuerpo.error) return cuerpo.error
  return 'Error al conectar con el servicio de IA. Inténtalo de nuevo.'
}
