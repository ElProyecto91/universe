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
// - Reserva el cupo de forma atómica (RPC reservar_consulta, con candado por usuario): sin
//   esto, 100 peticiones simultáneas veían «0 usadas» y se saltaban el cupo diario
// - Resiliencia: si Flash falla se prueba Lite, se reintenta lo transitorio y, si todo falla,
//   se sirve la respuesta caducada de la caché. Un fallo no gasta cupo del usuario
// - Flash con pensamiento mínimo: los tokens de «pensar» se facturan como salida y se comían
//   el límite de salida (respuestas cortadas o vacías)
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
// gastoDiaUsd es el TECHO DE GASTO por persona y día (ai_usage): corta aunque queden consultas. Una consulta
// típica con Lite cuesta ~0,0004 USD y una lectura larga ~0,005 USD, así que el uso normal queda muy por debajo.
const PLANES = {
  free: { hora: 6, dia: 10, gastoDiaUsd: 0.05 },
  premium: { hora: 15, dia: 80, gastoDiaUsd: 0.3 },
}

// Invitados: por IP (en memoria, por instancia; best-effort) y un tope global durable
// (se cuenta en ai_usage con user_id null) para que ningún grupo de IPs agote el presupuesto.
const INVITADOS_POR_HORA = 3
const INVITADOS_POR_DIA = 6
const INVITADOS_TOTAL_DIA = 150
const ipHits = new Map<string, number[]>()

// Sufijo de ai_usage para consultas que fallaron habiendo gastado tokens: cuentan para el
// gasto y para el límite por hora, pero no para el cupo diario del usuario.
const SUFIJO_FALLO = '/fallo'

type Modelo = 'flash' | 'lite'

// Si Gemini rechaza thinkingConfig para Flash se deja de enviar (por instancia)
let pensamientoAceptado = true

const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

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

// ── Llamada a Gemini (un intento, con su propia protección) ─────────────────
interface Intento {
  modelo: Modelo
  texto: string
  finishReason: string | null
  status: number // 0 = sin respuesta (red / tiempo agotado)
  tin: number
  tout: number
  tpens: number
  bloqueado: boolean // el propio prompt fue rechazado por seguridad: repetirlo no sirve
  reintentable: boolean
}

const FINISH_BLOQUEO = ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'IMAGE_SAFETY']

async function llamarModelo(
  modelo: Modelo, prompt: string, temperatura: number, maxTokens: number, limiteMs: number,
): Promise<Intento> {
  const fallo = (status: number, reintentable: boolean): Intento => ({
    modelo, texto: '', finishReason: null, status, tin: 0, tout: 0, tpens: 0, bloqueado: false, reintentable,
  })
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo === 'lite' ? MODEL_LITE : MODEL_FLASH}:generateContent`

  // Hasta dos pasadas: la segunda solo ocurre si Gemini rechaza thinkingConfig (400)
  for (let pasada = 0; pasada < 2; pasada++) {
    const conPensamiento = modelo === 'flash' && pensamientoAceptado
    const generationConfig: Record<string, unknown> = { temperature: temperatura, maxOutputTokens: maxTokens }
    // Lite ya trabaja en mínimo por defecto; solo Flash gasta pensamiento de más
    if (conPensamiento) generationConfig.thinkingConfig = { thinkingLevel: 'minimal' }

    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig }),
        signal: AbortSignal.timeout(Math.max(1000, limiteMs)),
      })
    } catch (err) {
      console.error(`[gemini] ${modelo}: sin respuesta`, err instanceof Error ? err.message : err)
      return fallo(0, true)
    }

    if (!response.ok) {
      const err = await response.text().catch(() => '')
      if (response.status === 400 && conPensamiento && /thinking/i.test(err)) {
        pensamientoAceptado = false
        console.warn('[gemini] flash no admite thinkingLevel: se reintenta sin él')
        continue
      }
      console.error('Gemini error:', modelo, response.status, err.slice(0, 300))
      return fallo(response.status, response.status === 429 || response.status >= 500)
    }

    let data: Record<string, any>
    try {
      data = await response.json()
    } catch {
      return fallo(502, true)
    }
    const cand = data?.candidates?.[0]
    const partes = Array.isArray(cand?.content?.parts) ? cand.content.parts : []
    const texto = partes
      .filter((p: Record<string, unknown>) => p.thought !== true && typeof p.text === 'string')
      .map((p: Record<string, unknown>) => p.text as string)
      .join('')
      .trim()
    const finishReason: string | null = cand?.finishReason ?? null
    const bloqueado = !!data?.promptFeedback?.blockReason || (!texto && FINISH_BLOQUEO.includes(finishReason ?? ''))

    // Diagnóstico solo cuando algo es raro (la FORMA de la respuesta, nunca el contenido)
    if (!texto || (finishReason && finishReason !== 'STOP')) {
      console.log('[gemini] respuesta anómala', JSON.stringify({
        modelo,
        candidatos: Array.isArray(data?.candidates) ? data.candidates.length : 0,
        finishReason,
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

    return {
      modelo, texto, finishReason, status: 200,
      tin: Number(data?.usageMetadata?.promptTokenCount ?? 0),
      tout: Number(data?.usageMetadata?.candidatesTokenCount ?? 0),
      tpens: Number(data?.usageMetadata?.thoughtsTokenCount ?? 0),
      bloqueado,
      reintentable: false,
    }
  }
  return fallo(400, false)
}

const costeDe = (i: Intento) => i.tin * PRECIOS[i.modelo].input + (i.tout + i.tpens) * PRECIOS[i.modelo].output

// ── Reserva atómica del cupo ────────────────────────────────────────────────
// La función SQL reservar_consulta cuenta y reserva bajo un candado por usuario, así que una
// ráfaga de peticiones simultáneas no puede pasar de golpe. Si la función aún no existe en la
// base (migración pendiente) se usa el recuento antiguo, que funciona pero admite ráfagas.
type Reserva =
  | { ok: true; id: string | null; dia: number }
  | { ok: false; codigo: 'limite_dia' | 'limite_hora' }

async function reservarCupo(
  userId: string, etiqueta: string, limDia: number, limHora: number, gastoMaxDia: number,
  inicioDia: Date, haceUnaHora: Date,
): Promise<Reserva> {
  const { data, error } = await admin.rpc('reservar_consulta', {
    p_user: userId, p_herramienta: etiqueta, p_dia_max: limDia, p_hora_max: limHora, p_gasto_max: gastoMaxDia,
  })
  if (!error && data && typeof data === 'object') {
    if (data.ok === true && typeof data.id === 'string') return { ok: true, id: data.id, dia: Number(data.dia ?? 1) }
    if (data.ok === false && (data.codigo === 'limite_dia' || data.codigo === 'limite_hora')) {
      return { ok: false, codigo: data.codigo }
    }
  }
  if (error) console.error('[gemini] reservar_consulta no disponible, recuento sin candado:', error.message)

  const desde = new Date(Math.min(inicioDia.getTime(), haceUnaHora.getTime()))
  const { data: filas } = await admin.from('ai_usage').select('coste_usd, created_at, herramienta')
    .eq('user_id', userId).gte('created_at', desde.toISOString()).limit(2000)
  const todas = (filas ?? []) as { coste_usd: number | null; created_at: string; herramienta: string | null }[]
  const deHoy = todas.filter((f) => new Date(f.created_at) >= inicioDia)
  const dia = deHoy.filter((f) => !(f.herramienta ?? '').endsWith(SUFIJO_FALLO)).length
  const hora = todas.filter((f) => new Date(f.created_at) >= haceUnaHora).length
  const gasto = deHoy.reduce((a, f) => a + Number(f.coste_usd ?? 0), 0)
  if (dia >= limDia || gasto >= gastoMaxDia) return { ok: false, codigo: 'limite_dia' }
  if (hora >= limHora) return { ok: false, codigo: 'limite_hora' }
  return { ok: true, id: null, dia: dia + 1 }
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

  // Fila de ai_usage reservada para esta consulta: si algo revienta, se libera en el catch
  let reservaId: string | null = null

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

    // Lite es el modelo por defecto: Flash solo si la petición lo pide de forma expresa (`usarLite: false`).
    // Los invitados usan siempre el modelo barato: quien no ha creado cuenta no gasta Flash.
    const usarLite = esInvitado ? true : body?.usarLite !== false
    const maxTokens = Math.round(numero(body?.maxTokens, 1500, 1, lim.maxTokens))
    const temperatura = numero(body?.temperatura, 0.8, 0, 1.5)
    const herramienta =
      typeof body?.herramienta === 'string' ? body.herramienta.slice(0, 60) : 'desconocida'
    const modelo = usarLite ? 'lite' : 'flash'
    const cacheable = body?.cacheable === true
    const cacheHoras = Math.round(numero(body?.cacheHoras, 24, 0, 24 * 365)) // 0 = permanente
    // Versión de la app. Desde la 2 el contador de pantalla lo escribe el servidor; las
    // versiones antiguas aún lo suman ellas mismas (rpc) y escribirlo aquí lo contaría doble.
    const clienteV2 = Number(body?.cliente) >= 2

    // ── 3. Configuración y presupuesto global (en paralelo) ──────────────────────────
    const inicioDia = new Date()
    inicioDia.setUTCHours(0, 0, 0, 0)
    const haceUnaHora = new Date(Date.now() - 3600_000)

    const [cfgR, gastoHoy, gastoMes, perfilR, invitadosR] = await Promise.all([
      admin.from('ai_config').select('*').eq('id', 1).maybeSingle(),
      valorVista('ai_gasto_hoy', ['gasto_usd_hoy', 'total_usd', 'total_eur']),
      valorVista('ai_gasto_mes', ['gasto_usd_mes', 'total_usd', 'total_eur']),
      esInvitado
        ? Promise.resolve({ data: null })
        : admin.from('profiles').select('plan, plan_fin').eq('id', userId).maybeSingle(),
      esInvitado
        ? admin.from('ai_usage').select('*', { count: 'exact', head: true })
          .is('user_id', null).gte('created_at', inicioDia.toISOString())
        : Promise.resolve({ count: 0 }),
    ])

    const cfg = cfgR?.data
    const config = {
      activo: cfg?.activo ?? true,
      presupuesto_diario_usd: Number(cfg?.presupuesto_diario_usd ?? 1),
      presupuesto_mensual_usd: Number(cfg?.presupuesto_mensual_usd ?? 15),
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
    // Una entrada CADUCADA se guarda aparte: si luego no se puede generar (cupo, presupuesto
    // o fallo de Gemini) es mejor servir el texto de ayer que un error. No cuesta nada.
    let claveCache = ''
    let respuestaCaducada: string | null = null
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
      if (hit?.respuesta) respuestaCaducada = hit.respuesta
    }
    const servirCaducada = () => respuestaCaducada === null ? null : json({
      candidates: [{ content: { parts: [{ text: respuestaCaducada }] }, finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 0, candidatesTokenCount: 0 },
      _cache: true,
      _caducada: true,
    }, 200, cors)

    // Si la vista falla se registra y se deja pasar (fail-open) para no tumbar la app
    if (
      (gastoHoy !== null && gastoHoy >= config.presupuesto_diario_usd) ||
      (gastoMes !== null && gastoMes >= config.presupuesto_mensual_usd)
    ) {
      return servirCaducada() ?? json({
        error: 'Hoy hemos llegado al límite de consultas de la comunidad. Vuelve mañana.',
        codigo: 'presupuesto',
      }, 429, cors)
    }

    // ── 5. Cupo por plan ─────────────────────────────────────
    let cupo: { plan: string; restantes: number; limite: number } | null = null
    let usadasHoy = 0
    if (esInvitado) {
      if ((invitadosR?.count ?? 0) >= INVITADOS_TOTAL_DIA || invitadoExcedido(ipDe(req))) {
        return servirCaducada() ?? json({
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

      const reserva = await reservarCupo(
        userId as string, `${herramienta}/${modelo}`, limDia, limHora, PLANES[plan].gastoDiaUsd, inicioDia, haceUnaHora,
      )
      if (!reserva.ok) {
        const caducada = servirCaducada()
        if (caducada) return caducada
        if (reserva.codigo === 'limite_dia') {
          return json({
            error: premium
              ? `Has usado tus ${limDia} consultas de hoy. Se renuevan mañana.`
              : `Has usado tus ${limDia} consultas gratis de hoy. Se renuevan mañana, o pásate a Premium para tener más.`,
            codigo: 'limite_dia',
          }, 429, cors)
        }
        return json({
          error: 'Has hecho muchas consultas seguidas. Espera unos minutos y vuelve a intentarlo.',
          codigo: 'limite_hora',
        }, 429, cors)
      }
      reservaId = reserva.id
      usadasHoy = reserva.dia
      cupo = { plan, restantes: Math.max(0, limDia - usadasHoy), limite: limDia }
    }

    // ── 6. Llamada a Gemini, con respaldo ────────────────────
    // Flash falla → se prueba Lite (más barato y con cuota propia). Un fallo transitorio
    // (red, 429, 5xx) se reintenta una vez. Un prompt rechazado por seguridad no se repite.
    const inicio = Date.now()
    const modeloInicial: Modelo = usarLite ? 'lite' : 'flash'
    const intentos: Intento[] = []
    let ultimo = await llamarModelo(modeloInicial, prompt, temperatura, maxTokens, 28_000)
    intentos.push(ultimo)
    if (!ultimo.texto && !ultimo.bloqueado && modeloInicial === 'flash') {
      console.warn('[gemini] flash sin texto (estado', ultimo.status, ') → se prueba lite')
      ultimo = await llamarModelo('lite', prompt, temperatura, maxTokens, 25_000)
      intentos.push(ultimo)
    }
    if (!ultimo.texto && !ultimo.bloqueado && ultimo.reintentable && Date.now() - inicio < 40_000) {
      await pausa(700)
      ultimo = await llamarModelo(ultimo.modelo, prompt, temperatura, maxTokens, 25_000)
      intentos.push(ultimo)
    }

    const texto = ultimo.texto
    const modeloFinal: Modelo = ultimo.modelo
    const tin = intentos.reduce((a, i) => a + i.tin, 0)
    const tsal = intentos.reduce((a, i) => a + i.tout + i.tpens, 0)
    const coste = intentos.reduce((a, i) => a + costeDe(i), 0)

    // ── 7. Registro de uso ───────────────────────────────────
    // Gemini factura como salida también los tokens de «pensamiento». Los invitados se
    // registran con user_id null: las vistas ai_gasto_hoy/mes suman toda la tabla, así que su
    // gasto cuenta para el presupuesto. Todos los intentos se suman en una sola fila.
    //  · éxito → la fila reservada pasa a su etiqueta final con los tokens reales
    //  · fallo sin gasto → no queda rastro (ni gasta cupo ni cuenta para la hora)
    //  · fallo con gasto → fila «…/fallo»: cuenta para el gasto y la hora, no para el cupo diario
    const etiqueta = `${herramienta}/${modeloFinal}`
    const fila = {
      herramienta: texto ? etiqueta : `${herramienta}/${modeloInicial}${SUFIJO_FALLO}`,
      tokens_input: tin,
      tokens_output: tsal,
      coste_usd: coste,
    }
    if (reservaId) {
      const idReservado = reservaId
      reservaId = null
      const { error: errUso } = !texto && coste === 0
        ? await admin.from('ai_usage').delete().eq('id', idReservado)
        : await admin.from('ai_usage').update(fila).eq('id', idReservado)
      if (errUso) console.error('[gemini] no se pudo cerrar el registro de uso:', errUso.message)
    } else if (texto || coste > 0) {
      const { error: errUso } = await admin.from('ai_usage').insert({ user_id: userId, ...fila })
      if (errUso) console.error('[gemini] no se pudo registrar uso:', errUso.message)
    }

    if (!texto) {
      // Último recurso: el texto caducado de esta misma consulta, si lo hay
      const caducada = servirCaducada()
      if (caducada) return caducada
      if (ultimo.status === 429) {
        return json({ error: 'Demasiadas consultas. Inténtalo en unos segundos.', codigo: 'ia_ocupada' }, 429, cors)
      }
      if (ultimo.status !== 200) {
        return json({ error: 'Error al conectar con el servicio de IA.', codigo: 'ia' }, 502, cors)
      }
      return json({ error: 'La IA no pudo escribir esta vez. Inténtalo de nuevo.', codigo: 'sin_texto' }, 502, cors)
    }

    // El contador que enseña la app (profiles.consultas_hoy) lo escribe el servidor, no el
    // navegador: así no se puede manipular y no se cuenta dos veces. Día en UTC, como la base.
    if (userId && clienteV2) {
      const { error: errPerfil } = await admin.from('profiles')
        .update({ consultas_hoy: usadasHoy, consultas_hoy_fecha: new Date().toISOString().slice(0, 10) })
        .eq('id', userId)
      if (errPerfil) console.error('[gemini] no se pudo actualizar el contador:', errPerfil.message)
    }

    // ── 8. Guardar en la caché compartida (solo respuestas completas y del modelo pedido) ──
    // Un texto de Lite que hizo de respaldo de Flash no se guarda: no debe servirse a todos.
    if (cacheable && ultimo.finishReason === 'STOP' && modeloFinal === modeloInicial) {
      const { error: errCache } = await admin.from('ai_cache').upsert({
        cache_key: claveCache,
        herramienta,
        prompt_hash: claveCache,
        respuesta: texto,
        tokens_used: tin + tsal,
        hits: 1,
        expires_at: cacheHoras === 0 ? null : new Date(Date.now() + cacheHoras * 3600_000).toISOString(),
      }, { onConflict: 'cache_key' })
      if (errCache) console.error('[gemini] no se pudo guardar en caché:', errCache.message)
    }

    // Respuesta con la misma forma que Gemini (compatible con versiones antiguas de la app),
    // reducida al texto: no se reenvían firmas de pensamiento ni metadatos internos.
    return json({
      candidates: [{ content: { parts: [{ text: texto }] }, finishReason: ultimo.finishReason ?? 'STOP' }],
      usageMetadata: { promptTokenCount: tin, candidatesTokenCount: tsal },
      _cupo: cupo,
    }, 200, cors)
  } catch (err) {
    console.error('Edge function error:', err)
    // Una consulta que no llegó a hacerse no debe gastar cupo
    if (reservaId) {
      await admin.from('ai_usage').delete().eq('id', reservaId).then(() => {}, () => {})
    }
    return json({ error: 'Error interno.', codigo: 'interno' }, 500, cors)
  }
})
