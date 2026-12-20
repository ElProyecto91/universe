// src/lib/retos.ts
// ============================================================
// Semitua — Retos de siete días
// Tres retos pequeños (gratitud, calma e intención) con una invitación distinta cada día. Se empieza cuando la persona quiere, se marca
// cada día hecho (nunca uno futuro) y todo vive solo en localStorage. Es una forma de dar ritmo a la semana, no un método de eficacia
// comprobada ni un tratamiento. Cada invitación es una sugerencia que se puede cambiar o saltar. Módulo puro (sin React ni red).
// ============================================================

import { fechaValida, sumarDias } from './emociones'

export const RUTA_RETOS = '/retos'
export const DIAS_RETO = 7
export const CLAVE_RETOS = 'semitua_retos'

export interface DiaReto {
  titulo: string
  accion: string
  /** Herramienta de la app que ayuda a hacerlo (siempre una ruta propia) */
  enlace?: { ruta: string; texto: string }
}

export interface Reto {
  id: string
  nombre: string
  icono: string
  resumen: string
  dias: readonly DiaReto[]
}

const DIARIO = { ruta: '/diario', texto: 'Escribir en mi diario' }
const RESPIRAR = { ruta: '/respiracion-guiada', texto: 'Abrir la respiración guiada' }

export const RETOS: readonly Reto[] = [
  {
    id: 'gratitud',
    nombre: 'Siete días de gratitud',
    icono: '🌻',
    resumen: 'Una pequeña práctica diaria para fijarte en lo que ya está bien, sin forzar la sonrisa.',
    dias: [
      { titulo: 'Tres cosas pequeñas', accion: 'Anota tres cosas pequeñas del día que agradeces: un café, un mensaje, un rato de sol.', enlace: DIARIO },
      { titulo: 'Una persona', accion: 'Piensa en alguien que te ayudó alguna vez y mándale unas palabras de agradecimiento.' },
      { titulo: 'Tu cuerpo', accion: 'Dale las gracias a tu cuerpo por algo que hizo hoy: caminar, abrazar, descansar.' },
      { titulo: 'Un lugar', accion: 'Recuerda un lugar donde te sientes bien y anota qué te da.', enlace: DIARIO },
      { titulo: 'Algo difícil', accion: 'Piensa en algo que fue difícil y en lo que te enseñó. No hace falta que te guste.' },
      { titulo: 'Un gesto amable', accion: 'Haz algo amable sin esperar nada a cambio: ceder el paso, escuchar, ayudar.' },
      { titulo: 'Mirar atrás', accion: 'Relee lo que has anotado esta semana y elige lo que más quieres conservar.', enlace: DIARIO },
    ],
  },
  {
    id: 'calma',
    nombre: 'Siete días de calma',
    icono: '🌊',
    resumen: 'Pausas cortas y sencillas para darle un respiro al día, una cada jornada.',
    dias: [
      { titulo: 'Una pausa', accion: 'Haz una pausa de tres minutos sin pantallas: siéntate y fíjate en lo que oyes.' },
      { titulo: 'Respirar despacio', accion: 'Dedica unos minutos a respirar despacio, acompañado de la burbuja guiada.', enlace: RESPIRAR },
      { titulo: 'Un paseo', accion: 'Da un paseo corto sin música ni móvil y fíjate en tres cosas que casi nunca ves.' },
      { titulo: 'Una cosa a la vez', accion: 'Elige una tarea de hoy y hazla sin atender nada más hasta terminarla.' },
      { titulo: 'Un rincón', accion: 'Ordena un rincón pequeño: un cajón, la mesa o la mochila.' },
      { titulo: 'Una noche tranquila', accion: 'Esta noche deja las pantallas un rato antes de acostarte y prepara algo que te guste: leer, música suave…' },
      { titulo: 'Qué te sentó bien', accion: 'Repasa la semana: ¿qué pausa te sentó mejor? Elige una para mantener.', enlace: DIARIO },
    ],
  },
  {
    id: 'intencion',
    nombre: 'Siete días de intención',
    icono: '🧭',
    resumen: 'Elige algo que quieres cuidar esta semana y dale un gesto pequeño cada día.',
    dias: [
      { titulo: 'Elige una intención', accion: 'Escribe en una frase lo que quieres cuidar esta semana. Por ejemplo: «Escuchar más».', enlace: DIARIO },
      { titulo: 'Hazla pequeña', accion: 'Define el gesto más pequeño que podrías hacer hoy para vivir tu intención.' },
      { titulo: 'Un recordatorio', accion: 'Pon tu intención donde la veas: una nota en el espejo o el fondo del móvil.' },
      { titulo: 'Un obstáculo', accion: 'Piensa en lo que suele apartarte de tu intención y en qué podrías hacer distinto.' },
      { titulo: 'Cuéntaselo a alguien', accion: 'Cuéntale tu intención a alguien de confianza: decirla en voz alta la hace más real.' },
      { titulo: 'Una pequeña victoria', accion: 'Anota algo, por pequeño que sea, que hiciste en línea con tu intención.', enlace: DIARIO },
      { titulo: 'Y ahora, ¿qué?', accion: 'Decide si sigues con la misma intención, la cambias o eliges otra. Cualquiera vale.' },
    ],
  },
]

export const retoPorId = (id: string | undefined): Reto | null => RETOS.find(r => r.id === id) ?? null

export const TEXTO_NOTA = 'Es una invitación a practicar durante una semana, no un método de eficacia comprobada ni un tratamiento. Cada propuesta se puede cambiar o saltar: si algo te resulta difícil, déjalo y sigue otro día.'

// ── Progreso (solo en este dispositivo) ──────────────────────

export interface ProgresoReto {
  /** Fecha local (AAAA-MM-DD) del día 1 */
  inicio: string
  /** Días hechos, de 1 a 7, sin repetir y ordenados */
  hechos: number[]
}
export type EstadoRetos = Record<string, ProgresoReto>

const esDia = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= DIAS_RETO

function progresoValido(p: unknown): p is ProgresoReto {
  const x = p as ProgresoReto
  return !!x && fechaValida(x.inicio) && Array.isArray(x.hechos) && x.hechos.every(esDia)
}

export function leerRetos(bruto: string | null): EstadoRetos {
  if (!bruto) return {}
  try {
    const x = JSON.parse(bruto) as Record<string, unknown>
    if (!x || typeof x !== 'object' || Array.isArray(x)) return {}
    const r: EstadoRetos = {}
    for (const [id, v] of Object.entries(x)) {
      if (retoPorId(id) && progresoValido(v)) r[id] = { inicio: v.inicio, hechos: [...new Set(v.hechos)].sort((a, b) => a - b) }
    }
    return r
  } catch { return {} }
}

export const serializarRetos = (e: EstadoRetos): string => JSON.stringify(e)

/** Días de calendario entre dos fechas AAAA-MM-DD (b − a), sin que el cambio de hora influya */
export function diasEntre(a: string, b: string): number {
  const [aa, am, ad] = a.split('-').map(Number)
  const [ba, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(ba, bm - 1, bd) - Date.UTC(aa, am - 1, ad)) / 86_400_000)
}

/** El día del reto que corresponde a `hoy` (1 el día que se empieza; puede pasar de 7) */
export const diaActual = (p: ProgresoReto, hoy: string): number => Math.max(1, diasEntre(p.inicio, hoy) + 1)

/** La fecha del día número `dia` del reto */
export const fechaDelDia = (p: ProgresoReto, dia: number): string => sumarDias(p.inicio, dia - 1)

export function empezarReto(e: EstadoRetos, id: string, hoy: string): EstadoRetos {
  if (!retoPorId(id) || e[id] || !fechaValida(hoy)) return e
  return { ...e, [id]: { inicio: hoy, hechos: [] } }
}

export function reiniciarReto(e: EstadoRetos, id: string): EstadoRetos {
  if (!e[id]) return e
  const { [id]: _quitado, ...resto } = e
  return resto
}

/** Solo se marcan los días ya llegados (nunca uno futuro) */
export const puedeMarcar = (p: ProgresoReto, dia: number, hoy: string): boolean => esDia(dia) && dia <= diaActual(p, hoy)

export function alternarDia(e: EstadoRetos, id: string, dia: number, hoy: string): EstadoRetos {
  const p = e[id]
  if (!p || !puedeMarcar(p, dia, hoy)) return e
  const hechos = p.hechos.includes(dia) ? p.hechos.filter(d => d !== dia) : [...p.hechos, dia].sort((a, b) => a - b)
  return { ...e, [id]: { ...p, hechos } }
}

export const completo = (p: ProgresoReto): boolean => p.hechos.length >= DIAS_RETO

export type EstadoDia = 'hecho' | 'hoy' | 'pendiente' | 'futuro'

/** `hecho` si está marcado; `hoy` el día de hoy; `pendiente` un día pasado sin marcar; `futuro` uno que aún no llega */
export function estadoDelDia(p: ProgresoReto, dia: number, hoy: string): EstadoDia {
  if (p.hechos.includes(dia)) return 'hecho'
  const actual = diaActual(p, hoy)
  if (dia > actual) return 'futuro'
  return dia === actual ? 'hoy' : 'pendiente'
}

/** El día que toca mostrar abierto: el de hoy (o el 7 si el reto ya pasó) */
export const diaParaMostrar = (p: ProgresoReto, hoy: string): number => Math.min(diaActual(p, hoy), DIAS_RETO)
