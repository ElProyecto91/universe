// src/lib/emociones.ts
// ============================================================
// Semitua — Mapa emocional
// Una rueda sencilla de cinco familias de emociones (alegría, tristeza, miedo, enfado y calma) con cuatro matices cada una. La persona
// elige una familia, un matiz y una intensidad (suave, media o intensa) y recibe una ficha con lo que ese matiz suele señalar y una
// pregunta para pensar. El registro de los últimos días solo vive en este navegador.
// No es un test psicológico ni un diagnóstico, no interpreta a la persona y ninguna emoción es «buena» o «mala». Sin IA y sin red.
// Módulo puro (sin React ni red): lo prueba Node.
// ============================================================

export const RUTA_EMOCIONES = '/mapa-emocional'

export interface Matiz {
  slug: string
  nombre: string
  /** Una frase que describe cómo se vive */
  idea: string
  /** Una pregunta para pensar: siempre «Puede invitarte a…» */
  reflexion: string
}

export interface Familia {
  slug: string
  nombre: string
  icono: string
  /** Lo que esa familia suele señalar, dicho sin dar nada por cierto */
  senal: string
  matices: readonly Matiz[]
}

export const FAMILIAS: readonly Familia[] = [
  {
    slug: 'alegria', nombre: 'Alegría', icono: '☀️',
    senal: 'La alegría suele aparecer cuando algo de lo que te importa avanza o se cuida.',
    matices: [
      { slug: 'ilusion', nombre: 'Ilusión', idea: 'Ganas de que llegue algo que esperas.', reflexion: 'Puede invitarte a pensar qué paso pequeño daría vida hoy a eso que esperas.' },
      { slug: 'gratitud', nombre: 'Gratitud', idea: 'Sensación de haber recibido algo valioso.', reflexion: 'Puede invitarte a pensar a quién le debes unas palabras de agradecimiento.' },
      { slug: 'orgullo', nombre: 'Orgullo', idea: 'Satisfacción por algo que has hecho o por alguien cercano.', reflexion: 'Puede invitarte a reconocer qué esfuerzo hay detrás de lo que celebras.' },
      { slug: 'entusiasmo', nombre: 'Entusiasmo', idea: 'Energía alta y ganas de empezar.', reflexion: 'Puede invitarte a pensar cómo repartir esa energía para que dure.' },
    ],
  },
  {
    slug: 'tristeza', nombre: 'Tristeza', icono: '🌧️',
    senal: 'La tristeza suele aparecer ante una pérdida o una falta, y puede pedir pausa y compañía.',
    matices: [
      { slug: 'nostalgia', nombre: 'Nostalgia', idea: 'Echar de menos un tiempo, un lugar o una persona.', reflexion: 'Puede invitarte a pensar qué parte de aquello puedes llevar contigo ahora.' },
      { slug: 'soledad', nombre: 'Soledad', idea: 'Sentir que te falta compañía o alguien que te entienda.', reflexion: 'Puede invitarte a pensar a quién podrías escribir hoy, aunque sea un mensaje corto.' },
      { slug: 'decepcion', nombre: 'Decepción', idea: 'Lo que esperabas no ha sido como imaginabas.', reflexion: 'Puede invitarte a separar lo que esperabas de lo que de verdad ha ocurrido.' },
      { slug: 'desanimo', nombre: 'Desánimo', idea: 'Cansancio de ánimo y pocas ganas de nada.', reflexion: 'Puede invitarte a pensar qué es lo más pequeño que podrías hacer hoy por ti.' },
    ],
  },
  {
    slug: 'miedo', nombre: 'Miedo', icono: '🌫️',
    senal: 'El miedo suele avisar de algo que sientes en riesgo y que quieres proteger.',
    matices: [
      { slug: 'ansiedad', nombre: 'Ansiedad', idea: 'Mente acelerada por lo que podría pasar.', reflexion: 'Puede invitarte a distinguir qué parte de lo que temes depende de ti hoy y cuál no.' },
      { slug: 'inseguridad', nombre: 'Inseguridad', idea: 'Duda sobre si estarás a la altura.', reflexion: 'Puede invitarte a recordar una vez en que algo parecido te salió mejor de lo que pensabas.' },
      { slug: 'verguenza', nombre: 'Vergüenza', idea: 'Miedo a que los demás te juzguen.', reflexion: 'Puede invitarte a pensar qué le dirías a un amigo que sintiera lo mismo.' },
      { slug: 'incertidumbre', nombre: 'Incertidumbre', idea: 'No saber qué viene y no poder controlarlo.', reflexion: 'Puede invitarte a pensar qué cosas sí están en tus manos en este momento.' },
    ],
  },
  {
    slug: 'enfado', nombre: 'Enfado', icono: '🔥',
    senal: 'El enfado suele señalar que algo cruzó un límite o que una necesidad no está siendo atendida.',
    matices: [
      { slug: 'irritacion', nombre: 'Irritación', idea: 'Poca paciencia y molestia por cosas pequeñas.', reflexion: 'Puede invitarte a comprobar si hay cansancio, hambre o falta de descanso detrás.' },
      { slug: 'frustracion', nombre: 'Frustración', idea: 'Querer algo y encontrar un obstáculo.', reflexion: 'Puede invitarte a pensar qué parte del obstáculo puedes cambiar y cuál toca aceptar.' },
      { slug: 'rabia', nombre: 'Rabia', idea: 'Enfado fuerte ante algo que sientes injusto.', reflexion: 'Puede invitarte a esperar a que baje la intensidad antes de decir o hacer algo que no puedas deshacer.' },
      { slug: 'resentimiento', nombre: 'Resentimiento', idea: 'Un enfado antiguo que sigue ahí.', reflexion: 'Puede invitarte a pensar qué necesitarías oír o sentir para que ese peso fuera más ligero.' },
    ],
  },
  {
    slug: 'calma', nombre: 'Calma', icono: '🌿',
    senal: 'La calma suele aparecer cuando lo que necesitas está, por ahora, cubierto.',
    matices: [
      { slug: 'serenidad', nombre: 'Serenidad', idea: 'Tranquilidad profunda, incluso con cosas por resolver.', reflexion: 'Puede invitarte a notar qué ha hecho posible este momento para poder volver a él.' },
      { slug: 'alivio', nombre: 'Alivio', idea: 'Soltar una tensión que ya ha pasado.', reflexion: 'Puede invitarte a darte un descanso real ahora que ha terminado.' },
      { slug: 'contento', nombre: 'Contento sencillo', idea: 'Estar bien con lo que hay, sin necesitar más.', reflexion: 'Puede invitarte a fijarte en las pequeñas cosas que hoy están funcionando.' },
      { slug: 'ternura', nombre: 'Ternura', idea: 'Cariño suave hacia alguien o hacia ti.', reflexion: 'Puede invitarte a expresar ese cariño de una forma sencilla, hoy mismo.' },
    ],
  },
]

export const INTENSIDADES = ['Suave', 'Media', 'Intensa'] as const
export type Intensidad = 1 | 2 | 3

export const familiaPorSlug = (slug: string | undefined): Familia | null => FAMILIAS.find(f => f.slug === slug) ?? null
export const matizPorSlug = (familia: string | undefined, slug: string | undefined): Matiz | null => familiaPorSlug(familia)?.matices.find(m => m.slug === slug) ?? null

/** Cuando la emoción es muy intensa se añade un recordatorio de cuidado (nunca un diagnóstico) */
export const AVISO_INTENSA = 'Si lo que sientes es muy intenso o dura mucho tiempo, hablarlo con alguien de confianza o con un profesional de la salud mental puede ayudarte. Si estás en peligro o piensas en hacerte daño, llama ya al servicio de emergencias de tu país.'

export const TEXTO_NOTA = 'Ninguna emoción es buena ni mala: todas traen información. Esto no es un test ni un diagnóstico ni sustituye a una terapia. Es una forma de ponerle nombre a lo que sientes.'

// ── Registro (solo en este navegador) ───────────────────────

export interface Registro { fecha: string; familia: string; matiz: string; intensidad: Intensidad }

export const CLAVE_EMOCIONES = 'semitua_emociones'
export const MAX_REGISTROS = 200
export const DIAS_RESUMEN = 14

const pad = (n: number) => String(n).padStart(2, '0')
/** Fecha local como AAAA-MM-DD (nunca la fecha UTC) */
export const fechaLocal = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function fechaValida(f: unknown): f is string {
  if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false
  const [a, m, d] = f.split('-').map(Number)
  const x = new Date(a, m - 1, d)
  return x.getFullYear() === a && x.getMonth() === m - 1 && x.getDate() === d
}

export function registroValido(r: unknown): r is Registro {
  const x = r as Registro
  return !!x && fechaValida(x.fecha) && matizPorSlug(x.familia, x.matiz) !== null && (x.intensidad === 1 || x.intensidad === 2 || x.intensidad === 3)
}

export function leerRegistros(bruto: string | null): Registro[] {
  if (!bruto) return []
  try {
    const x = JSON.parse(bruto) as unknown
    return Array.isArray(x) ? x.filter(registroValido).slice(-MAX_REGISTROS) : []
  } catch { return [] }
}

export const serializarRegistros = (r: readonly Registro[]): string => JSON.stringify(r.slice(-MAX_REGISTROS))

export function agregarRegistro(registros: readonly Registro[], nuevo: Registro): Registro[] {
  if (!registroValido(nuevo)) return [...registros]
  return [...registros, nuevo].slice(-MAX_REGISTROS)
}

export const quitarRegistro = (registros: readonly Registro[], i: number): Registro[] => registros.filter((_, k) => k !== i)

export function sumarDias(fecha: string, n: number): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return fechaLocal(new Date(a, m - 1, d + n))
}

/** Registros de los últimos `dias` días (incluido hoy) */
export function recientes(registros: readonly Registro[], hoy: string, dias = DIAS_RESUMEN): Registro[] {
  const desde = sumarDias(hoy, -(dias - 1))
  return registros.filter(r => r.fecha >= desde && r.fecha <= hoy)
}

export interface Resumen {
  total: number
  /** Cuántas veces sale cada familia (en el orden de FAMILIAS) */
  porFamilia: { familia: string; veces: number }[]
  /** Familia más repetida: null si no hay registros o hay empate */
  mayor: string | null
  /** Matiz más repetido: null si no hay registros o hay empate */
  matizFrecuente: { familia: string; matiz: string } | null
}

export function resumen(lista: readonly Registro[]): Resumen {
  const porFamilia = FAMILIAS.map(f => ({ familia: f.slug, veces: lista.filter(r => r.familia === f.slug).length }))
  const tope = Math.max(0, ...porFamilia.map(x => x.veces))
  const arriba = porFamilia.filter(x => x.veces === tope && tope > 0)
  const cuenta = new Map<string, number>()
  for (const r of lista) cuenta.set(`${r.familia}/${r.matiz}`, (cuenta.get(`${r.familia}/${r.matiz}`) ?? 0) + 1)
  const topeM = Math.max(0, ...cuenta.values())
  const matices = [...cuenta.entries()].filter(([, v]) => v === topeM && topeM > 0)
  const m = matices.length === 1 ? matices[0][0].split('/') : null
  return { total: lista.length, porFamilia, mayor: arriba.length === 1 ? arriba[0].familia : null, matizFrecuente: m ? { familia: m[0], matiz: m[1] } : null }
}
