// api/cron/horoscopo-batch.ts
// ============================================================
// Semitua — Batch diario de horóscopos
// Vercel Cron Job: se ejecuta cada día a las 06:00 UTC
// ============================================================
//
// vercel.json:
// {
//   "crons": [{
//     "path": "/api/cron/horoscopo-batch",
//     "schedule": "0 6 * * *"
//   }]
// }
//
// Variables de entorno necesarias (en Vercel):
//   GEMINI_API_KEY            — clave de Gemini (sin prefijo VITE_: nunca debe
//                               llegar al navegador). Si no existe, se usa
//                               VITE_GEMINI_API_KEY solo como transición.
//   SUPABASE_URL              — ya existe (o VITE_SUPABASE_URL)
//   SUPABASE_SERVICE_ROLE_KEY — clave SERVICE ROLE (no la anon key)
//   CRON_SECRET               — string aleatorio para proteger el endpoint
//   HOROSCOPO_MODEL           — opcional; por defecto el modelo Lite, el mismo que usa por
//                               defecto la Edge Function `gemini` (más barato y rápido)
//
// Es idempotente: los signos que ya tienen horóscopo de hoy se saltan, así que
// se puede volver a lanzar a mano para rellenar los que fallaron.
// ============================================================

import { createClient } from '@supabase/supabase-js'

const SIGNOS = [
  'aries', 'tauro', 'géminis', 'cáncer', 'leo', 'virgo',
  'libra', 'escorpio', 'sagitario', 'capricornio', 'acuario', 'piscis'
]

// Lite: el horóscopo es un texto corto y no necesita Flash. Con Flash el cron fallaba casi a diario
// (tiempos de espera de 20 s y errores 503 por demanda) y dejaba días enteros sin horóscopo guardado.
const MODELO_POR_DEFECTO = 'gemini-3.1-flash-lite'

// Errores transitorios de Gemini: se reintentan con espera creciente.
const ESTADOS_REINTENTABLES = [429, 500, 502, 503, 504]
const MAX_INTENTOS = 3
const ESPERAS_REINTENTO_MS = [4000, 10000]
const TIMEOUT_PETICION_MS = 30000

// Separación mínima entre CUALQUIER petición a Gemini (también los reintentos).
// La clave de este proyecto está en el plan gratuito de Gemini, que permite 5
// peticiones por minuto y modelo: 60 s / 5 = 12 s, con un margen de 0,5 s.
// Si se pasa a un plan de pago, puede bajarse con HOROSCOPO_INTERVALO_MS.
const INTERVALO_MIN_MS = Number(process.env.HOROSCOPO_INTERVALO_MS ?? 12500)
// Tope de espera cuando Gemini indica cuánto esperar tras un 429.
const MAX_ESPERA_429_MS = 40000

// Vercel corta la función a los 300 s. No se empieza un signo nuevo pasado este
// tiempo; los que queden se completan en la siguiente ejecución.
const PRESUPUESTO_MS = 215000

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

let ultimaPeticion = 0
let pensamientoAceptado = true

// Espera lo necesario para respetar INTERVALO_MIN_MS desde la petición anterior.
async function esperarTurno() {
  const espera = ultimaPeticion + INTERVALO_MIN_MS - Date.now()
  if (espera > 0) await sleep(espera)
  ultimaPeticion = Date.now()
}

// Gemini responde a un 429 con `"retryDelay": "29s"`: se respeta (con tope).
function retrasoSugeridoMs(cuerpo: string): number {
  const m = cuerpo.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/)
  if (!m) return 0
  return Math.min(MAX_ESPERA_429_MS, Math.ceil(Number(m[1]) * 1000) + 1000)
}

async function generarHoroscopo(signo: string): Promise<{ texto: string; tokens: number }> {
  const apiKey = process.env.GEMINI_API_KEY ?? process.env.VITE_GEMINI_API_KEY
  if (!apiKey) throw new Error('Falta GEMINI_API_KEY en las variables de entorno')

  const modelo = process.env.HOROSCOPO_MODEL ?? MODELO_POR_DEFECTO

  const prompt = [
    'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.',
    `Eres un astrólogo simbólico. Genera el horóscopo diario para ${signo} de hoy.`,
    '',
    'Escribe 3-4 párrafos cortos sobre: energía general del día, amor/relaciones, trabajo/creatividad, y un mensaje de cierre.',
    '',
    'Tono: reflexivo, simbólico, nunca predictivo ni alarmante. Invita a la introspección.',
    'Evita frases como "hoy te pasará X" o predicciones absolutas.',
    'Máximo 200 palabras. Responde solo el texto del horóscopo, sin título ni encabezado.',
  ].join('\n')

  let ultimoError = 'Error desconocido'

  for (let intento = 1; intento <= MAX_INTENTOS; intento++) {
    let reintentable = true
    let esperaSugerida = 0
    try {
      await esperarTurno()
      // La clave va en cabecera, no en la URL (las URLs acaban en logs).
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          signal: AbortSignal.timeout(TIMEOUT_PETICION_MS),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.8,
              maxOutputTokens: 400,
              // Los tokens de «pensar» se facturan como salida y cuentan para el límite de 400:
              // sin esto pueden dejar el horóscopo cortado o vacío
              // (Lite ya trabaja en mínimo por defecto: solo Flash lo necesita)
              ...(pensamientoAceptado && !/lite/i.test(modelo) ? { thinkingConfig: { thinkingLevel: 'minimal' } } : {}),
            }
          })
        }
      )

      if (response.ok) {
        const data = await response.json()
        const texto = (data.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim()
        const tokens = data.usageMetadata?.totalTokenCount ?? 0
        // Nunca se guarda una respuesta vacía en la caché: la verían todos los usuarios.
        if (!texto) throw new Error('Gemini devolvió una respuesta vacía')
        return { texto, tokens }
      }

      reintentable = ESTADOS_REINTENTABLES.includes(response.status)
      const cuerpo = await response.text()
      // Si Gemini no admite thinkingLevel para este modelo, se repite sin él (sin gastar intento)
      if (response.status === 400 && pensamientoAceptado && /thinking/i.test(cuerpo)) {
        pensamientoAceptado = false
        intento--
        continue
      }
      if (response.status === 429) esperaSugerida = retrasoSugeridoMs(cuerpo)
      ultimoError = `Gemini error ${response.status}: ${cuerpo.slice(0, 200)}`
    } catch (error) {
      // Timeout o fallo de red: también es transitorio. Una respuesta vacía no.
      const msg = error instanceof Error ? error.message : 'Error desconocido'
      if (msg.startsWith('Gemini devolvió')) throw error
      ultimoError = msg
    }

    if (!reintentable || intento === MAX_INTENTOS) break
    await sleep(Math.max(ESPERAS_REINTENTO_MS[intento - 1] ?? 10000, esperaSugerida))
  }

  throw new Error(ultimoError)
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient(
    process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  )

  const inicio = Date.now()
  const hoy = new Date().toISOString().split('T')[0]
  const resultados: Array<{ signo: string; ok: boolean; tokens?: number; error?: string }> = []
  let tokensTotal = 0

  for (let i = 0; i < SIGNOS.length; i++) {
    const signo = SIGNOS[i]

    if (Date.now() - inicio > PRESUPUESTO_MS) {
      resultados.push({ signo, ok: false, error: 'Sin tiempo: se completará en la próxima ejecución' })
      continue
    }

    try {
      // Comprobar si ya existe en cache para hoy
      const { data: existe } = await supabase
        .from('horoscopo_cache')
        .select('id')
        .eq('signo', signo)
        .eq('fecha', hoy)
        .eq('tipo', 'diario')
        .maybeSingle()

      if (existe) {
        resultados.push({ signo, ok: true, tokens: 0 })
        continue
      }

      // Generar con Gemini (con reintentos ante errores transitorios)
      const { texto, tokens } = await generarHoroscopo(signo)

      // Guardar en cache
      const { error: errorGuardado } = await supabase.from('horoscopo_cache').insert({
        signo,
        fecha: hoy,
        tipo: 'diario',
        contenido: texto,
        tokens_used: tokens
      })
      if (errorGuardado) throw new Error(`No se pudo guardar en horoscopo_cache: ${errorGuardado.message}`)

      tokensTotal += tokens
      resultados.push({ signo, ok: true, tokens })

    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error desconocido'
      resultados.push({ signo, ok: false, error: msg })
      console.error(`[horoscopo-batch] Error en ${signo}:`, msg)
    }
  }

  // Limpiar cache antiguo (más de 7 días)
  const hace7dias = new Date()
  hace7dias.setDate(hace7dias.getDate() - 7)
  await supabase
    .from('horoscopo_cache')
    .delete()
    .lt('fecha', hace7dias.toISOString().split('T')[0])

  // Limpieza de datos caducados (caché de IA y analítica antigua). Si la función SQL aún no
  // existe porque la migración está pendiente, se anota y no se interrumpe nada.
  let limpieza = 'ok'
  try {
    const { error: errorLimpieza } = await supabase.rpc('limpiar_datos_caducados')
    if (errorLimpieza) limpieza = errorLimpieza.message
  } catch (error) {
    limpieza = error instanceof Error ? error.message : 'Error desconocido'
  }
  if (limpieza !== 'ok') console.error('[horoscopo-batch] limpieza de datos caducados:', limpieza)

  const exitosos = resultados.filter(r => r.ok).length
  const pendientes = resultados.filter(r => !r.ok).map(r => r.signo)
  console.log(`[horoscopo-batch] ${hoy}: ${exitosos}/${SIGNOS.length} signos OK, ${tokensTotal} tokens totales` +
    (pendientes.length ? `, pendientes: ${pendientes.join(', ')}` : ''))

  return Response.json({
    fecha: hoy,
    resultados,
    tokens_total: tokensTotal,
    exitosos,
    fallidos: SIGNOS.length - exitosos,
    pendientes,
    limpieza
  })
}
