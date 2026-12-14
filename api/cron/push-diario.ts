// api/cron/push-diario.ts
// ============================================================
// Semitua — Recordatorio diario (notificaciones push)
// Vercel Cron Job: una vez al día (ver vercel.json)
// ============================================================
//
// Qué hace: a cada dispositivo suscrito (tabla `push_subscriptions`) le envía UN aviso
// al día, solo si en su zona horaria son entre las 08:00 y las 21:59 y hoy todavía no
// se le ha enviado. Cada día de la semana apunta a una herramienta gratuita distinta y
// el texto es una invitación a reflexionar, nunca una predicción.
//
// Por qué «entre las 08:00 y las 21:59 locales»: en el plan Hobby de Vercel un cron solo
// puede ejecutarse una vez al día, así que todos los avisos salen a la vez. La ventana
// evita despertar a quien esté de madrugada (quien queda fuera esa vez no recibe aviso
// ese día). Si algún día el cron pasa a ejecutarse cada hora (plan Pro, o un
// planificador externo que llame a este mismo endpoint), cada persona recibe el aviso en
// la primera ejecución a partir de las 08:00 de su zona, sin tocar nada más.
//
// Es idempotente: `ultimo_envio` guarda el día local del último aviso, así que volver a
// lanzarlo a mano el mismo día no repite nada.
//
// Mientras no existan las claves VAPID responde {activo:false} y no hace nada: se puede
// desplegar antes de configurarlas.
//
// Variables de entorno (en Vercel):
//   VAPID_PUBLIC_KEY          — clave pública VAPID (la misma que VITE_VAPID_PUBLIC_KEY)
//   VAPID_PRIVATE_KEY         — clave privada VAPID. SIN prefijo VITE_: nunca al navegador.
//   SUPABASE_URL              — ya existe (o VITE_SUPABASE_URL)
//   SUPABASE_SERVICE_ROLE_KEY — clave SERVICE ROLE (no la anon key)
//   CRON_SECRET               — el mismo que usa horoscopo-batch
// ============================================================

import { createClient } from '@supabase/supabase-js'
import { sendNotification, setVapidDetails } from 'web-push'

// ── Parámetros ───────────────────────────────────────────────
export const HORA_MIN = 8            // primera hora local en que se puede enviar
export const HORA_MAX = 22           // no se envía a partir de las 22:00 locales
export const MAX_FALLOS = 5          // envíos fallidos seguidos antes de desactivar el dispositivo
const PAGINA = 500                   // suscripciones leídas por petición
const SIMULTANEOS = 10               // envíos en paralelo
const PRESUPUESTO_MS = 200000        // Vercel corta la función a los 300 s: los que queden se hacen en otra ejecución
const TTL_SEGUNDOS = 6 * 60 * 60     // si el dispositivo está apagado, el aviso caduca a las 6 horas
const SUJETO_VAPID = 'https://semitua.com'

// ── Textos ───────────────────────────────────────────────────
// Un aviso por día de la semana (0 = domingo), en los seis idiomas de la app.
// Solo herramientas gratuitas. Ningún texto predice nada: invitan a mirar y a reflexionar.
export type Idioma = 'es' | 'en' | 'pt' | 'fr' | 'it' | 'de'
export const IDIOMAS: readonly Idioma[] = ['es', 'en', 'pt', 'fr', 'it', 'de']

interface Aviso { ruta: string; titulo: Record<Idioma, string>; cuerpo: Record<Idioma, string> }

export const AVISOS: readonly Aviso[] = [
  { // domingo
    ruta: '/luna',
    titulo: {
      es: 'La Luna de hoy',
      en: "Today's Moon",
      pt: 'A Lua de hoje',
      fr: 'La Lune du jour',
      it: 'La Luna di oggi',
      de: 'Der heutige Mond',
    },
    cuerpo: {
      es: 'Mira en qué fase está y qué te invita a soltar o a empezar.',
      en: "See which phase it's in and what it invites you to release or begin.",
      pt: 'Vê em que fase está e o que te convida a largar ou a começar.',
      fr: "Regarde dans quelle phase elle se trouve et ce qu'elle t'invite à lâcher ou à commencer.",
      it: 'Guarda in che fase si trova e cosa ti invita a lasciare andare o a iniziare.',
      de: 'Sieh nach, in welcher Phase er steht und wozu er dich einlädt: loslassen oder neu beginnen.',
    },
  },
  { // lunes
    ruta: '/tarot-diario',
    titulo: {
      es: 'Tu carta del día',
      en: 'Your card of the day',
      pt: 'A tua carta do dia',
      fr: 'Ta carte du jour',
      it: 'La tua carta del giorno',
      de: 'Deine Tageskarte',
    },
    cuerpo: {
      es: 'Saca una carta y escribe qué te dice sobre cómo quieres vivir el día.',
      en: 'Draw a card and write down what it says about how you want to live today.',
      pt: 'Tira uma carta e escreve o que ela te diz sobre como queres viver o dia.',
      fr: "Tire une carte et note ce qu'elle te dit sur la façon dont tu veux vivre ta journée.",
      it: 'Pesca una carta e scrivi cosa ti dice su come vuoi vivere la giornata.',
      de: 'Zieh eine Karte und schreib auf, was sie dir darüber sagt, wie du den Tag leben möchtest.',
    },
  },
  { // martes
    ruta: '/afirmaciones',
    titulo: {
      es: 'Una afirmación para hoy',
      en: 'An affirmation for today',
      pt: 'Uma afirmação para hoje',
      fr: 'Une affirmation pour aujourd’hui',
      it: 'Un’affermazione per oggi',
      de: 'Eine Affirmation für heute',
    },
    cuerpo: {
      es: 'Elige una frase que te acompañe hoy y repítela despacio.',
      en: 'Choose a phrase to carry with you today and repeat it slowly.',
      pt: 'Escolhe uma frase que te acompanhe hoje e repete-a devagar.',
      fr: 'Choisis une phrase qui t’accompagne aujourd’hui et répète-la lentement.',
      it: 'Scegli una frase che ti accompagni oggi e ripetila lentamente.',
      de: 'Wähle einen Satz, der dich heute begleitet, und wiederhole ihn langsam.',
    },
  },
  { // miércoles
    ruta: '/calendario-astral',
    titulo: {
      es: 'El cielo de esta semana',
      en: "This week's sky",
      pt: 'O céu desta semana',
      fr: 'Le ciel de la semaine',
      it: 'Il cielo di questa settimana',
      de: 'Der Himmel dieser Woche',
    },
    cuerpo: {
      es: 'Consulta los tránsitos y los días clave del calendario astral.',
      en: 'Check the transits and key days in the astral calendar.',
      pt: 'Consulta os trânsitos e os dias importantes do calendário astral.',
      fr: 'Consulte les transits et les jours clés du calendrier astral.',
      it: 'Consulta i transiti e i giorni chiave del calendario astrale.',
      de: 'Sieh dir die Transite und die wichtigen Tage im Astro-Kalender an.',
    },
  },
  { // jueves
    ruta: '/horoscopo',
    titulo: {
      es: 'Tu lectura del día',
      en: 'Your reading of the day',
      pt: 'A tua leitura do dia',
      fr: 'Ta lecture du jour',
      it: 'La tua lettura del giorno',
      de: 'Deine Tageslesung',
    },
    cuerpo: {
      es: 'Lee el horóscopo de tu signo como una invitación a reflexionar.',
      en: 'Read your sign’s horoscope as an invitation to reflect.',
      pt: 'Lê o horóscopo do teu signo como um convite à reflexão.',
      fr: 'Lis l’horoscope de ton signe comme une invitation à réfléchir.',
      it: 'Leggi l’oroscopo del tuo segno come un invito a riflettere.',
      de: 'Lies das Horoskop deines Zeichens als Einladung zum Nachdenken.',
    },
  },
  { // viernes
    ruta: '/meditacion',
    titulo: {
      es: 'Una pausa para ti',
      en: 'A pause for you',
      pt: 'Uma pausa para ti',
      fr: 'Une pause pour toi',
      it: 'Una pausa per te',
      de: 'Eine Pause für dich',
    },
    cuerpo: {
      es: 'Unos minutos de meditación para cerrar la semana con calma.',
      en: 'A few minutes of meditation to close the week calmly.',
      pt: 'Uns minutos de meditação para fechar a semana com calma.',
      fr: 'Quelques minutes de méditation pour clore la semaine en douceur.',
      it: 'Pochi minuti di meditazione per chiudere la settimana con calma.',
      de: 'Ein paar Minuten Meditation, um die Woche in Ruhe abzuschließen.',
    },
  },
  { // sábado
    ruta: '/cristales',
    titulo: {
      es: 'Un cristal para el fin de semana',
      en: 'A crystal for the weekend',
      pt: 'Um cristal para o fim de semana',
      fr: 'Un cristal pour le week-end',
      it: 'Un cristallo per il fine settimana',
      de: 'Ein Kristall für das Wochenende',
    },
    cuerpo: {
      es: 'Descubre qué cristal puede acompañarte hoy.',
      en: 'Find out which crystal could keep you company today.',
      pt: 'Descobre que cristal te pode acompanhar hoje.',
      fr: 'Découvre quel cristal peut t’accompagner aujourd’hui.',
      it: 'Scopri quale cristallo può accompagnarti oggi.',
      de: 'Entdecke, welcher Kristall dich heute begleiten kann.',
    },
  },
]

// ── Hora local ───────────────────────────────────────────────
export interface HoraLocal { fecha: string; hora: number; diaSemana: number }

const formatos = new Map<string, Intl.DateTimeFormat>()

function formatoDe(zona: string): Intl.DateTimeFormat {
  let formato = formatos.get(zona)
  if (!formato) {
    const opciones = { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' } as const
    try {
      formato = new Intl.DateTimeFormat('en-CA', { ...opciones, timeZone: zona })
    } catch {
      formato = new Intl.DateTimeFormat('en-CA', { ...opciones, timeZone: 'UTC' })
    }
    formatos.set(zona, formato)
  }
  return formato
}

/**
 * Fecha (AAAA-MM-DD), hora (0–23) y día de la semana (0 = domingo) en la zona IANA indicada.
 * Una zona desconocida o malformada cuenta como UTC: nunca lanza.
 */
export function horaLocal(ahora: Date, zona: string): HoraLocal {
  const partes: Record<string, string> = {}
  for (const p of formatoDe(zona).formatToParts(ahora)) partes[p.type] = p.value
  const fecha = `${partes.year}-${partes.month}-${partes.day}`
  const [a, m, d] = fecha.split('-').map(Number)
  return { fecha, hora: Number(partes.hour) % 24, diaSemana: new Date(Date.UTC(a, m - 1, d)).getUTCDay() }
}

export interface Suscripcion {
  id: string
  endpoint: string
  p256dh: string
  auth: string
  idioma: string
  zona: string
  ultimo_envio: string | null
  fallos: number
}

/** ¿Toca enviarle el aviso ahora? Dentro de la ventana local y solo una vez por día local. */
export function tocaEnviar(s: Pick<Suscripcion, 'zona' | 'ultimo_envio'>, ahora: Date): boolean {
  const l = horaLocal(ahora, s.zona)
  return l.hora >= HORA_MIN && l.hora < HORA_MAX && s.ultimo_envio !== l.fecha
}

/** Rutas internas válidas: empiezan por «/» y no son «//» (que sería otro sitio). */
export function rutaInterna(ruta: string): boolean {
  return ruta.startsWith('/') && !ruta.startsWith('//') && !ruta.includes('\\') && ruta.length <= 200
}

export interface CargaAviso { titulo: string; cuerpo: string; ruta: string; tag: string }

/** El aviso de hoy para este dispositivo (idioma desconocido → español). */
export function construirAviso(idioma: string, diaSemana: number): CargaAviso {
  const lang: Idioma = (IDIOMAS as readonly string[]).includes(idioma) ? (idioma as Idioma) : 'es'
  const aviso = AVISOS[((diaSemana % 7) + 7) % 7]
  return { titulo: aviso.titulo[lang], cuerpo: aviso.cuerpo[lang], ruta: aviso.ruta, tag: 'semitua-diario' }
}

// ── Envío ────────────────────────────────────────────────────
export interface Almacen {
  /** Siguientes suscripciones activas con id mayor que `despuesDe` (orden por id). */
  pagina(despuesDe: string | null, limite: number): Promise<Suscripcion[]>
  marcarEnviado(id: string, fecha: string): Promise<void>
  borrar(id: string): Promise<void>
  /** Guarda el nuevo contador de fallos; con MAX_FALLOS o más desactiva el dispositivo. */
  anotarFallo(id: string, fallos: number): Promise<void>
}

/** Debe lanzar un error con `statusCode` si el servicio push rechaza el envío. */
export type Enviar = (s: Suscripcion, carga: string) => Promise<void>

export interface Resumen {
  revisadas: number
  enviados: number
  fueraDeHorario: number
  yaEnviado: number
  caducados: number
  fallidos: number
  sinTiempo: boolean
}

export async function procesarEnvios(
  almacen: Almacen,
  enviar: Enviar,
  ahora: Date,
  presupuestoMs: number = PRESUPUESTO_MS,
): Promise<Resumen> {
  const inicio = Date.now()
  const r: Resumen = { revisadas: 0, enviados: 0, fueraDeHorario: 0, yaEnviado: 0, caducados: 0, fallidos: 0, sinTiempo: false }
  let ultimoId: string | null = null

  for (;;) {
    const lote = await almacen.pagina(ultimoId, PAGINA)
    if (lote.length === 0) break
    ultimoId = lote[lote.length - 1].id

    const pendientes: Array<{ s: Suscripcion; l: HoraLocal }> = []
    for (const s of lote) {
      r.revisadas++
      const l = horaLocal(ahora, s.zona)
      if (l.hora < HORA_MIN || l.hora >= HORA_MAX) { r.fueraDeHorario++; continue }
      if (s.ultimo_envio === l.fecha) { r.yaEnviado++; continue }
      pendientes.push({ s, l })
    }

    for (let i = 0; i < pendientes.length; i += SIMULTANEOS) {
      if (Date.now() - inicio > presupuestoMs) { r.sinTiempo = true; return r }
      await Promise.all(pendientes.slice(i, i + SIMULTANEOS).map(async ({ s, l }) => {
        const carga = JSON.stringify(construirAviso(s.idioma, l.diaSemana))
        try {
          await enviar(s, carga)
          await almacen.marcarEnviado(s.id, l.fecha)
          r.enviados++
        } catch (error) {
          const estado = (error as { statusCode?: number } | null)?.statusCode
          if (estado === 404 || estado === 410) {
            // El navegador ya no acepta avisos en este dispositivo: se borra.
            await almacen.borrar(s.id)
            r.caducados++
          } else {
            await almacen.anotarFallo(s.id, s.fallos + 1)
            r.fallidos++
          }
        }
      }))
    }

    if (lote.length < PAGINA) break
  }
  return r
}

// ── Base de datos ────────────────────────────────────────────
function crearAlmacen(): Almacen {
  const supabase = createClient(
    process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  )
  return {
    async pagina(despuesDe, limite) {
      let consulta = supabase
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth, idioma, zona, ultimo_envio, fallos')
        .eq('activo', true)
        .order('id', { ascending: true })
        .limit(limite)
      if (despuesDe) consulta = consulta.gt('id', despuesDe)
      const { data, error } = await consulta
      if (error) throw new Error(`No se pudo leer push_subscriptions: ${error.message}`)
      return (data ?? []) as Suscripcion[]
    },
    async marcarEnviado(id, fecha) {
      const { error } = await supabase
        .from('push_subscriptions')
        .update({ ultimo_envio: fecha, fallos: 0 })
        .eq('id', id)
      if (error) console.error('[push-diario] no se pudo anotar el envío:', error.message)
    },
    async borrar(id) {
      const { error } = await supabase.from('push_subscriptions').delete().eq('id', id)
      if (error) console.error('[push-diario] no se pudo borrar el dispositivo:', error.message)
    },
    async anotarFallo(id, fallos) {
      const { error } = await supabase
        .from('push_subscriptions')
        .update({ fallos, activo: fallos < MAX_FALLOS })
        .eq('id', id)
      if (error) console.error('[push-diario] no se pudo anotar el fallo:', error.message)
    },
  }
}

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET
  if (!secreto || request.headers.get('authorization') !== `Bearer ${secreto}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const publica = process.env.VAPID_PUBLIC_KEY
  const privada = process.env.VAPID_PRIVATE_KEY
  if (!publica || !privada) {
    return Response.json({ activo: false, motivo: 'Faltan las claves VAPID: los avisos aún no están activados' })
  }
  setVapidDetails(SUJETO_VAPID, publica, privada)

  const enviar: Enviar = async (s, carga) => {
    await sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      carga,
      { TTL: TTL_SEGUNDOS, urgency: 'low' },
    )
  }

  try {
    const resumen = await procesarEnvios(crearAlmacen(), enviar, new Date())
    console.log(`[push-diario] ${JSON.stringify(resumen)}`)
    return Response.json({ activo: true, ...resumen })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error desconocido'
    console.error('[push-diario] Error:', msg)
    return Response.json({ activo: true, error: msg }, { status: 500 })
  }
}
