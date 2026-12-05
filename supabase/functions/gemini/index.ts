import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

// ============================================================
// Semitua — Proxy de Gemini con controles en servidor
// Es el ÚNICO punto de entrada a Gemini y el único sitio donde se aplican los límites:
// - Autoriza ella misma (se despliega con verify_jwt = false, ver «Identidad»):
//   usuario logueado (JWT de sesión) o invitado (clave de proyecto válida)
// - Limita tamaño de prompt y maxTokens; los invitados usan siempre el modelo barato
// - Kill switch, presupuesto diario/mensual global
// - Cupo por plan (invitado / gratis / premium) en llamadas y en dólares por usuario;
//   los valores de ai_config solo pueden BAJAR estos topes, nunca subirlos
// - Caché compartida en servidor (ai_cache, clave = hash del prompt): las respuestas
//   repetidas no cuestan nada y el navegador no escribe nunca en la caché
// - Registra el uso en ai_usage, también el de invitados (user_id null)
// ============================================================

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') ?? ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const MODEL_FLASH = 'gemini-3.6-flash'
const MODEL_LITE = 'gemini-3.1-flash-lite'

// USD por token
const PRECIOS = {
  flash: { input: 0.00000075, output: 0.00000375 },
  lite: { input: 0.00000025, output: 0.0000015 },
}

const ALLOWED_ORIGINS = [
  'https://semitua.com',
  'https://www.semitua.com',
  'https://universe-three-alpha.vercel.app',
]

// Límites duros por petición
const LIMITES = {
  usuario: { prompt: 16000, maxTokens: 3200 },
  invitado: { prompt: 6000, maxTokens: 1000 },
}

// Cupo por plan. Son TECHOS del código: ai_config puede bajarlos pero no subirlos, así una
// fila mal editada no abre el grifo. El mismo reparto está en src/lib/planUtils.ts.
const PLANES = {
  free: { hora: 6, dia: 10, gastoDiaUsd: 0.1 },
  premium: { hora: 40, dia: 200, gastoDiaUsd: 1.5 },
}

// Invitados: por IP (en memoria, por instancia; best-effort) y un tope global durable
// (se cuenta en ai_usage con user_id null) para que ningún grupo de IPs agote el presupuesto.
const INVITADOS_POR_HORA = 3
const INVITADOS_POR_DIA = 6
const INVITADOS_TOTAL_DIA = 300
const ipHits = new Map<string, number[]>()

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

function json(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function numero(v: unknown, def: number, min: number, max: number) {
  const n = Number(v)
  if (!Number.isFinite(n)) return def
  return Math.min(max, Math.max(min, n))
}

function ipDe(req: Request) {
  const xff = req.headers.get('x-forwarded-for') ?? ''
  return xff.split(',')[0].trim() || 'desconocida'
}

function invitadoExcedido(ip: string) {
  const ahora = Date.now()
  const hits = (ipHits.get(ip) ?? []).filter((t) => ahora - t < 24 * 3600_000)
  const ultimaHora = hits.filter((t) => ahora - t < 3600_000).length
  if (ultimaHora >= INVITADOS_POR_HORA || hits.length >= INVITADOS_POR_DIA) {
    ipHits.set(ip, hits)
    return true
  }
  hits.push(ahora)
  ipHits.set(ip, hits)
  if (ipHits.size > 5000) ipHits.clear()
  return false
}

// ── Clave de proyecto de los invitados ───────────────────────────────────────
// La plataforma solo verifica (verify_jwt) las claves JWT antiguas (anon/service_role) y
// rechaza las nuevas claves publicables (sb_publishable_…) con «Invalid JWT» antes de que
// la función se ejecute. Por eso la función se despliega con --no-verify-jwt y comprueba
// ella misma la clave: se valida contra el Auth del propio proyecto y se recuerda 10 min.
const FORMATO_CLAVE = /^(sb_publishable_[A-Za-z0-9_-]{10,200}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/
const CLAVES_VALIDAS_TTL_MS = 10 * 60 * 1000
const clavesValidas = new Map<string, number>()

async function claveDeProyectoValida(clave: string): Promise<boolean> {
  if (!FORMATO_CLAVE.test(clave)) return false // basura: ni siquiera se consulta
  const caduca = clavesValidas.get(clave)
  if (caduca && caduca > Date.now()) return true
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: clave },
      signal: AbortSignal.timeout(5000),
    })
    if (!r.ok) return false
    if (clavesValidas.size > 20) clavesValidas.clear()
    clavesValidas.set(clave, Date.now() + CLAVES_VALIDAS_TTL_MS)
    return true
  } catch (err) {
    // Si no se puede comprobar, se rechaza (más vale un invitado sin IA que una puerta abierta)
    console.error('[gemini] no se pudo validar la clave de proyecto:', err instanceof Error ? err.message : err)
    return false
  }
}

// Límite de intentos con clave inválida por IP, para que no se use la función para
// disparar consultas al Auth del proyecto. En memoria de la instancia (best-effort).
const FALLOS_CLAVE_POR_HORA = 20
const fallosClave = new Map<string, number[]>()

function demasiadosFallosDeClave(ip: string) {
  const ahora = Date.now()
  return (fallosClave.get(ip) ?? []).filter((t) => ahora - t < 3600_000).length >= FALLOS_CLAVE_POR_HORA
}

function anotarFalloDeClave(ip: string) {
  const ahora = Date.now()
  const hits = (fallosClave.get(ip) ?? []).filter((t) => ahora - t < 3600_000)
  hits.push(ahora)
  fallosClave.set(ip, hits)
  if (fallosClave.size > 5000) fallosClave.clear()
}

async function hashCache(texto: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function valorVista(vista: string, claves: string[]): Promise<number | null> {
  const { data, error } = await admin.from(vista).select('*').limit(1).maybeSingle()
  if (error) {
    console.error(`[gemini] no se pudo leer ${vista}:`, error.message)
    return null
  }
  for (const c of claves) {
    if (data && data[c] != null) return Number(data[c])
  }
  return 0
}

serve(async (req) => {
  const origin = req.headers.get('origin') ?? ''
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  const cors = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405, cors)

  // Origen: rechaza llamadas de navegador desde dominios no permitidos
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return json({ error: 'Origen no permitido.' }, 403, cors)
  }

  if (!GEMINI_API_KEY || !SUPABASE_URL || !SERVICE_KEY) {
    console.error('[gemini] faltan variables de entorno')
    return json({ error: 'Servicio no disponible.' }, 500, cors)
  }

  try {
    // ── 1. Identidad ─────────────────────────────────────────
    // - Con sesión: Authorization: Bearer <JWT del usuario>, validado con auth.getUser().
    // - Invitado: una clave de proyecto válida en la cabecera apikey o, por compatibilidad
    //   con versiones antiguas de la app, en Authorization: Bearer.
    const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
    const apikey = req.headers.get('apikey') ?? ''
    let userId: string | null = null
    if (bearer && !bearer.startsWith('sb_')) {
      const { data } = await admin.auth.getUser(bearer)
      userId = data?.user?.id ?? null
    }
    const esInvitado = !userId
    if (esInvitado) {
      const ip = ipDe(req)
      if (demasiadosFallosDeClave(ip)) return json({ error: 'Demasiados intentos.', codigo: 'intentos' }, 429, cors)
      if (!(await claveDeProyectoValida(apikey || bearer))) {
        anotarFalloDeClave(ip)
        return json({ error: 'No autorizado.', codigo: 'no_autorizado' }, 401, cors)
      }
    }
    const lim = esInvitado ? LIMITES.invitado : LIMITES.usuario

    // ── 2. Validación de entrada ─────────────────────────────
    const body = await req.json()
    const prompt = typeof body?.prompt === 'string' ? body.prompt : ''
    if (!prompt) return json({ error: 'prompt requerido', codigo: 'peticion' }, 400, cors)
    if (prompt.length > lim.prompt) {
      return json({ error: 'Consulta demasiado larga.', codigo: 'peticion' }, 413, cors)
    }

    // Los invitados usan siempre el modelo barato: quien no ha creado cuenta no gasta Flash.
    const usarLite = esInvitado ? true : body?.usarLite === true
    const maxTokens = Math.round(numero(body?.maxTokens, 1500, 1, lim.maxTokens))
    const temperatura = numero(body?.temperatura, 0.8, 0, 1.5)
    const herramienta =
      typeof body?.herramienta === 'string' ? body.herramienta.slice(0, 60) : 'desconocida'
    const modelo = usarLite ? 'lite' : 'flash'
    const cacheable = body?.cacheable === true
    const cacheHoras = Math.round(numero(body?.cacheHoras, 24, 0, 24 * 365)) // 0 = permanente

    // ── 3. Configuración, presupuesto global y uso del usuario (en paralelo) ─────────
    const inicioDia = new Date()
    inicioDia.setUTCHours(0, 0, 0, 0)
    const haceUnaHora = new Date(Date.now() - 3600_000)
    const desdeUso = new Date(Math.min(inicioDia.getTime(), haceUnaHora.getTime()))

    const [cfgR, gastoHoy, gastoMes, perfilR, usoR, invitadosR] = await Promise.all([
      admin.from('ai_config').select('*').eq('id', 1).maybeSingle(),
      valorVista('ai_gasto_hoy', ['gasto_usd_hoy', 'total_usd', 'total_eur']),
      valorVista('ai_gasto_mes', ['gasto_usd_mes', 'total_usd', 'total_eur']),
      esInvitado
        ? Promise.resolve({ data: null })
        : admin.from('profiles').select('plan, plan_fin').eq('id', userId).maybeSingle(),
      esInvitado
        ? Promise.resolve({ data: null })
        : admin.from('ai_usage').select('coste_usd, created_at')
          .eq('user_id', userId).gte('created_at', desdeUso.toISOString()).limit(2000),
      esInvitado
        ? admin.from('ai_usage').select('*', { count: 'exact', head: true })
          .is('user_id', null).gte('created_at', inicioDia.toISOString())
        : Promise.resolve({ count: 0 }),
    ])

    const cfg = cfgR?.data
    const config = {
      activo: cfg?.activo ?? true,
      presupuesto_diario_usd: Number(cfg?.presupuesto_diario_usd ?? 5),
      presupuesto_mensual_usd: Number(cfg?.presupuesto_mensual_usd ?? 50),
      hora_free: Number(cfg?.limite_calls_hora_free ?? PLANES.free.hora),
      dia_free: Number(cfg?.limite_calls_dia_free ?? PLANES.free.dia),
      hora_premium: Number(cfg?.limite_calls_hora_premium ?? PLANES.premium.hora),
      dia_premium: Number(cfg?.limite_calls_dia_premium ?? PLANES.premium.dia),
    }
    if (!config.activo) {
      return json({ error: 'El servicio de IA está temporalmente pausado.', codigo: 'pausado' }, 503, cors)
    }

    // ── 4. Caché compartida (antes de límites y presupuesto: un acierto no cuesta nada) ──
    // La clave es el hash del prompt, modelo y tamaño: nadie puede escribir texto propio bajo
    // la clave de otro, y un prompt con datos personales solo vuelve a acertar para sí mismo.
    let claveCache = ''
    if (cacheable) {
      claveCache = await hashCache(`${herramienta}::${modelo}::${maxTokens}::${prompt}`)
      const { data: hit } = await admin.from('ai_cache')
        .select('respuesta, tokens_used, hits, expires_at').eq('cache_key', claveCache).maybeSingle()
      const vigente = hit && (!hit.expires_at || new Date(hit.expires_at) > new Date())
      if (vigente && hit.respuesta) {
        admin.from('ai_cache').update({ hits: (hit.hits ?? 0) + 1 }).eq('cache_key', claveCache)
          .then(() => {}, () => {})
        return json({
          candidates: [{ content: { parts: [{ text: hit.respuesta }] }, finishReason: 'STOP' }],
          usageMetadata: { promptTokenCount: 0, candidatesTokenCount: 0 },
          _cache: true,
        }, 200, cors)
      }
    }

    // Si la vista falla se registra y se deja pasar (fail-open) para no tumbar la app
    if (
      (gastoHoy !== null && gastoHoy >= config.presupuesto_diario_usd) ||
      (gastoMes !== null && gastoMes >= config.presupuesto_mensual_usd)
    ) {
      return json({
        error: 'Hoy hemos llegado al límite de consultas de la comunidad. Vuelve mañana.',
        codigo: 'presupuesto',
      }, 429, cors)
    }

    // ── 5. Cupo por plan ─────────────────────────────────────
    let cupo: { plan: string; restantes: number; limite: number } | null = null
    let usadasHoy = 0
    if (esInvitado) {
      if ((invitadosR?.count ?? 0) >= INVITADOS_TOTAL_DIA || invitadoExcedido(ipDe(req))) {
        return json({
          error: 'Has llegado al máximo de consultas sin cuenta. Crea tu cuenta gratis para seguir.',
          codigo: 'limite_invitado',
        }, 429, cors)
      }
    } else {
      const perfil = perfilR?.data
      const premium = !!(perfil?.plan === 'premium' && perfil?.plan_fin && new Date(perfil.plan_fin) > new Date())
      const plan = premium ? 'premium' : 'free'
      const limHora = Math.min(premium ? config.hora_premium : config.hora_free, PLANES[plan].hora)
      const limDia = Math.min(premium ? config.dia_premium : config.dia_free, PLANES[plan].dia)

      const filas = (usoR?.data ?? []) as { coste_usd: number | null; created_at: string }[]
      const deHoy = filas.filter((f) => new Date(f.created_at) >= inicioDia)
      const dia = deHoy.length
      const hora = filas.filter((f) => new Date(f.created_at) >= haceUnaHora).length
      const gastoDia = deHoy.reduce((a, f) => a + Number(f.coste_usd ?? 0), 0)

      if (dia >= limDia || gastoDia >= PLANES[plan].gastoDiaUsd) {
        return json({
          error: premium
            ? `Has usado tus ${limDia} consultas de hoy. Se renuevan mañana.`
            : `Has usado tus ${limDia} consultas gratis de hoy. Se renuevan mañana, o pásate a Premium para tener más.`,
          codigo: 'limite_dia',
        }, 429, cors)
      }
      if (hora >= limHora) {
        return json({
          error: 'Has hecho muchas consultas seguidas. Espera unos minutos y vuelve a intentarlo.',
          codigo: 'limite_hora',
        }, 429, cors)
      }
      cupo = { plan, restantes: Math.max(0, limDia - dia - 1), limite: limDia }
      usadasHoy = dia + 1
    }

    // ── 6. Llamada a Gemini ──────────────────────────────────
    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${usarLite ? MODEL_LITE : MODEL_FLASH}:generateContent`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: temperatura, maxOutputTokens: maxTokens },
      }),
      signal: AbortSignal.timeout(55_000),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('Gemini error:', response.status, err.slice(0, 300))
      if (response.status === 429) {
        return json({ error: 'Demasiadas consultas. Inténtalo en unos segundos.', codigo: 'ia_ocupada' }, 429, cors)
      }
      return json({ error: 'Error al conectar con el servicio de IA.', codigo: 'ia' }, 502, cors)
    }

    const data = await response.json()
    const cand = data?.candidates?.[0]
    const partes = Array.isArray(cand?.content?.parts) ? cand.content.parts : []
    const texto = partes
      .filter((p: Record<string, unknown>) => p.thought !== true && typeof p.text === 'string')
      .map((p: Record<string, unknown>) => p.text as string)
      .join('')
      .trim()

    // Diagnóstico solo cuando algo es raro (la FORMA de la respuesta, nunca el contenido)
    if (!texto || (cand?.finishReason && cand.finishReason !== 'STOP')) {
      console.log('[gemini] respuesta anómala', JSON.stringify({
        modelo,
        candidatos: Array.isArray(data?.candidates) ? data.candidates.length : 0,
        finishReason: cand?.finishReason ?? null,
        partes: partes.map((p: Record<string, unknown>) => ({
          claves: Object.keys(p),
          longitudTexto: typeof p.text === 'string' ? p.text.length : null,
          pensamiento: p.thought === true,
        })),
        tokens: {
          entrada: data?.usageMetadata?.promptTokenCount ?? null,
          salida: data?.usageMetadata?.candidatesTokenCount ?? null,
          pensamiento: data?.usageMetadata?.thoughtsTokenCount ?? null,
        },
        bloqueo: data?.promptFeedback?.blockReason ?? null,
      }))
    }

    // ── 7. Registro de uso (usuarios e invitados) ────────────
    // Gemini factura como salida también los tokens de «pensamiento». Los invitados se
    // registran con user_id null: las vistas ai_gasto_hoy/mes suman toda la tabla, así que su
    // gasto cuenta para el presupuesto. El cupo por usuario filtra por user_id.
    const tin = Number(data?.usageMetadata?.promptTokenCount ?? 0)
    const tout = Number(data?.usageMetadata?.candidatesTokenCount ?? 0)
    const tpens = Number(data?.usageMetadata?.thoughtsTokenCount ?? 0)
    const coste = tin * PRECIOS[modelo].input + (tout + tpens) * PRECIOS[modelo].output
    const { error: errUso } = await admin.from('ai_usage').insert({
      user_id: userId, // null si es invitado
      herramienta: `${herramienta}/${modelo}`,
      tokens_input: tin,
      tokens_output: tout + tpens,
      coste_usd: coste,
    })
    if (errUso) console.error('[gemini] no se pudo registrar uso:', errUso.message)

    // El contador que enseña la app (profiles.consultas_hoy) lo escribe el servidor, no el
    // navegador: así no se puede manipular y no se cuenta dos veces. Día en UTC, como la base.
    if (userId) {
      const { error: errPerfil } = await admin.from('profiles')
        .update({ consultas_hoy: usadasHoy, consultas_hoy_fecha: new Date().toISOString().slice(0, 10) })
        .eq('id', userId)
      if (errPerfil) console.error('[gemini] no se pudo actualizar el contador:', errPerfil.message)
    }

    if (!texto) {
      return json({
        error: 'La IA no pudo escribir esta vez. Inténtalo de nuevo.',
        codigo: 'sin_texto',
      }, 502, cors)
    }

    // ── 8. Guardar en la caché compartida (solo respuestas completas) ────────────────
    if (cacheable && cand?.finishReason === 'STOP') {
      const { error: errCache } = await admin.from('ai_cache').upsert({
        cache_key: claveCache,
        herramienta,
        prompt_hash: claveCache,
        respuesta: texto,
        tokens_used: tin + tout + tpens,
        hits: 1,
        expires_at: cacheHoras === 0 ? null : new Date(Date.now() + cacheHoras * 3600_000).toISOString(),
      }, { onConflict: 'cache_key' })
      if (errCache) console.error('[gemini] no se pudo guardar en caché:', errCache.message)
    }

    // Respuesta con la misma forma que Gemini (compatible con versiones antiguas de la app),
    // reducida al texto: no se reenvían firmas de pensamiento ni metadatos internos.
    return json({
      candidates: [{ content: { parts: [{ text: texto }] }, finishReason: cand?.finishReason ?? 'STOP' }],
      usageMetadata: { promptTokenCount: tin, candidatesTokenCount: tout + tpens },
      _cupo: cupo,
    }, 200, cors)
  } catch (err) {
    console.error('Edge function error:', err)
    return json({ error: 'Error interno.', codigo: 'interno' }, 500, cors)
  }
})
