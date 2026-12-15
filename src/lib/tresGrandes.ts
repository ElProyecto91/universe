// src/lib/tresGrandes.ts
// ============================================================
// Semitua — Tus tres grandes: Sol, Luna y Ascendente
// Los tres signos que más se citan de una carta natal, calculados con la fecha (y, si se sabe, la hora y la ciudad)
// de nacimiento con astronomy-engine (vía cartaNatalReal.ts), y un texto de reflexión por cada combinación
// (36 páginas: «Sol en Aries», «Luna en Escorpio», «Ascendente en Leo»…). Módulo puro, sin React ni red; sin IA
// y sin coste por visita. Es una invitación a reflexionar, nunca una predicción.
// Los textos son claves fijas en español (se traducen con el diccionario).
// ============================================================

import { calcularCarta, type DatosNacimiento } from './cartaNatalReal'
import { GLIFOS, REGENTE, SIGNOS, SLUG_SIGNO, elementoDe, modalidadDe, type Elemento, type Modalidad, type Signo } from './compatibilidadSignos'
import type { Pagina } from './seoPaginas'

export const ROLES = ['sol', 'luna', 'ascendente'] as const
export type Rol = (typeof ROLES)[number]

export const RUTA_TRES_GRANDES = '/tus-tres-grandes'
export { GLIFOS, REGENTE, SIGNOS, elementoDe, modalidadDe }
export type { Elemento, Modalidad, Signo }

/** Nombre del rol (clave de diccionario) */
export const NOMBRE_ROL: Record<Rol, string> = { sol: 'Sol', luna: 'Luna', ascendente: 'Ascendente' }
export const ICONO_ROL: Record<Rol, string> = { sol: '☀️', luna: '🌙', ascendente: '🌅' }

export const slugDe = (rol: Rol, signo: Signo) => `${rol}-en-${SLUG_SIGNO[signo]}`
export const rutaDe = (rol: Rol, signo: Signo) => `${RUTA_TRES_GRANDES}/${slugDe(rol, signo)}`

/** «luna-en-escorpio» → { rol: 'luna', signo: 'Escorpio' }; null si no existe */
export function parsearSlug(slug: string | undefined): { rol: Rol; signo: Signo } | null {
  const m = /^(sol|luna|ascendente)-en-([a-z]+)$/.exec(slug ?? '')
  if (!m) return null
  const signo = SIGNOS.find(s => SLUG_SIGNO[s] === m[2])
  return signo ? { rol: m[1] as Rol, signo } : null
}

// ── Qué es cada uno ──────────────────────────────────────────

export const LEMA_ROL: Record<Rol, string> = {
  sol: 'Tu identidad y tu propósito',
  luna: 'Tu mundo emocional',
  ascendente: 'Tu forma de presentarte al mundo',
}

export const EXPLICACION_ROL: Record<Rol, string> = {
  sol: 'El Sol es el signo que casi todo el mundo conoce: marca tu identidad consciente, lo que quieres llegar a ser y la energía con la que te mueves por la vida. Se calcula solo con tu fecha de nacimiento.',
  luna: 'La Luna describe tu mundo emocional: lo que necesitas para sentirte seguro, cómo reaccionas por instinto y qué te reconforta. Cambia de signo cada dos días y medio, así que importa el día exacto y, a veces, la hora.',
  ascendente: 'El Ascendente es el signo que subía por el horizonte este en el momento de tu nacimiento: describe tu forma de presentarte y de afrontar lo nuevo. Necesita la hora y el lugar de nacimiento.',
}

/** Tres rasgos de cada signo (clave de diccionario) */
export const PALABRAS: Record<Signo, string> = {
  Aries: 'Iniciativa, valentía e impulso',
  Tauro: 'Constancia, sensualidad y seguridad',
  Géminis: 'Curiosidad, palabra y movimiento',
  Cáncer: 'Cuidado, memoria e intimidad',
  Leo: 'Creatividad, brillo propio y generosidad',
  Virgo: 'Detalle, servicio y discernimiento',
  Libra: 'Equilibrio, vínculo y belleza',
  Escorpio: 'Intensidad, profundidad y transformación',
  Sagitario: 'Búsqueda, libertad y sentido',
  Capricornio: 'Disciplina, estructura y ambición',
  Acuario: 'Originalidad, independencia y futuro',
  Piscis: 'Sensibilidad, imaginación y compasión',
}

/** El texto de cada combinación: dos frases de reflexión, la segunda con el reto de esa posición. */
export const TEXTOS: Record<Rol, Record<Signo, string>> = {
  sol: {
    Aries: 'Tu Sol en Aries te pide empezar: tu identidad se afirma cuando actúas, eliges y te lanzas sin esperar permiso. El reto es aprender a sostener lo que arrancas, no solo a encenderlo.',
    Tauro: 'Tu Sol en Tauro construye su identidad sobre lo concreto: lo que puedes tocar, cuidar y sostener en el tiempo. Tu fuerza es la constancia; tu reto, distinguir la calma de la resistencia al cambio.',
    Géminis: 'Tu Sol en Géminis se reconoce en la curiosidad: preguntas, conectas ideas y necesitas variedad para sentirte vivo. Tu reto es dar profundidad a lo que te interesa sin dispersarte.',
    Cáncer: 'Tu Sol en Cáncer se define por el cuidado: tu identidad crece en los vínculos, la memoria y el hogar, propio o elegido. Tu reto es proteger sin esconderte y cuidar sin olvidarte de ti.',
    Leo: 'Tu Sol en Leo necesita expresarse: tu identidad brilla cuando creas, te muestras y das lo mejor de ti con el corazón. Tu reto es que ese brillo no dependa del aplauso.',
    Virgo: 'Tu Sol en Virgo busca sentido en lo práctico: te realizas mejorando, ayudando y afinando los detalles. Tu reto es dejar de exigirte la perfección y reconocer lo que ya haces bien.',
    Libra: 'Tu Sol en Libra se afirma en la relación: buscas equilibrio, justicia y belleza, y te conoces a través del otro. Tu reto es decidir sin esperar a que todos estén de acuerdo.',
    Escorpio: 'Tu Sol en Escorpio busca lo que hay debajo de la superficie: vives con intensidad y te transformas con cada crisis. Tu reto es confiar sin tener que controlarlo todo.',
    Sagitario: 'Tu Sol en Sagitario busca sentido: viajas, estudias y preguntas para ensanchar tu mirada y tu libertad. Tu reto es comprometerte sin sentir que te encierras.',
    Capricornio: 'Tu Sol en Capricornio construye con paciencia: tu identidad se afirma en el esfuerzo, la responsabilidad y la meta a largo plazo. Tu reto es permitirte descansar y disfrutar del camino.',
    Acuario: 'Tu Sol en Acuario necesita ser fiel a su propia forma de pensar: te mueven la libertad, la originalidad y las causas compartidas. Tu reto es acercarte a los demás sin perder tu independencia.',
    Piscis: 'Tu Sol en Piscis se disuelve en lo sensible: imaginas, sientes y conectas con lo invisible con una compasión enorme. Tu reto es poner límites para no cargar con lo que no es tuyo.',
  },
  luna: {
    Aries: 'Tu Luna en Aries se siente segura cuando puede reaccionar y moverse: tus emociones llegan rápidas, claras y sin filtros. Lo que te calma es la acción; lo que te desgasta, esperar sin poder decidir.',
    Tauro: 'Tu Luna en Tauro se calma con lo estable: una rutina amable, buena comida, el cuerpo y un entorno que sientas tuyo. Tus emociones son lentas y profundas, y se resisten a los cambios bruscos.',
    Géminis: 'Tu Luna en Géminis procesa lo que siente hablándolo, escribiéndolo o entendiéndolo. Necesitas estímulo mental y variedad; si no puedes poner palabras a una emoción, tardas más en asentarla.',
    Cáncer: 'Tu Luna en Cáncer está en casa: sientes hondo, recuerdas todo y necesitas vínculos seguros donde poder bajar la guardia. Cuidar y ser cuidado es tu forma natural de estar bien.',
    Leo: 'Tu Luna en Leo necesita sentirse vista y querida: tus emociones son cálidas, generosas y teatrales. Te nutre el reconocimiento sincero y jugar, crear o dar cariño sin reservas.',
    Virgo: 'Tu Luna en Virgo se tranquiliza con el orden: ser útil, tener un plan y cuidar los detalles te da calma. Tu reto es no analizar cada emoción hasta olvidar que también se puede, simplemente, sentir.',
    Libra: 'Tu Luna en Libra se siente bien en armonía: te afectan los conflictos y necesitas compañía, belleza y trato amable. Tu reto es nombrar lo que quieres aunque eso rompa la calma un momento.',
    Escorpio: 'Tu Luna en Escorpio siente con una intensidad que no le enseña a cualquiera: necesitas confianza total y profundidad emocional. Tu reto es dejar que otros se acerquen sin ponerlos a prueba.',
    Sagitario: 'Tu Luna en Sagitario se alimenta de espacio, humor y horizontes: necesitas libertad para estar bien emocionalmente. Tu reto es quedarte con una emoción incómoda en vez de irte a otra cosa.',
    Capricornio: 'Tu Luna en Capricornio guarda sus emociones con compostura: te sientes seguro cuando tienes control, estructura y metas. Tu reto es permitirte la vulnerabilidad sin vivirla como debilidad.',
    Acuario: 'Tu Luna en Acuario necesita su espacio emocional: sientes con cierta distancia y valoras la amistad y la libertad. Tu reto es acercarte a lo que sientes sin convertirlo todo en una idea.',
    Piscis: 'Tu Luna en Piscis absorbe el ambiente como una esponja: tienes una empatía enorme y una rica vida interior. Tu reto es cuidar tus límites y darte momentos de silencio para descargar.',
  },
  ascendente: {
    Aries: 'Tu Ascendente en Aries se presenta directo y enérgico: la gente te percibe como alguien decidido que va de frente. Tu manera de afrontar lo nuevo es lanzarte primero y ajustar después.',
    Tauro: 'Tu Ascendente en Tauro transmite calma y solidez: se te percibe tranquilo, fiable y con los pies en la tierra. Te acercas a lo nuevo despacio, tomándote tu tiempo para decidir.',
    Géminis: 'Tu Ascendente en Géminis se muestra curioso, ágil y conversador: das una primera impresión ligera y sociable. Te acercas a lo nuevo preguntando, probando y conectando ideas.',
    Cáncer: 'Tu Ascendente en Cáncer se muestra sensible y acogedor, aunque al principio cuides tu intimidad con cautela. Afrontas lo nuevo de lado, protegiéndote hasta sentir confianza.',
    Leo: 'Tu Ascendente en Leo llama la atención sin esfuerzo: se te percibe cálido, seguro y con presencia. Entras en lo nuevo con orgullo y ganas de dejar tu huella.',
    Virgo: 'Tu Ascendente en Virgo da una primera impresión discreta, atenta y cuidadosa. Te acercas a lo nuevo observando, analizando y preparándote antes de dar el paso.',
    Libra: 'Tu Ascendente en Libra transmite amabilidad, estilo y ganas de agradar: se te percibe diplomático y accesible. Afrontas lo nuevo buscando el equilibrio y consultando antes de decidir.',
    Escorpio: 'Tu Ascendente en Escorpio impone: se te percibe reservado, magnético e intenso. Te acercas a lo nuevo observando en silencio y mostrando poco hasta saber en quién confiar.',
    Sagitario: 'Tu Ascendente en Sagitario se muestra optimista, abierto y franco: das la impresión de alguien aventurero. Entras en lo nuevo con entusiasmo y la mirada puesta en el horizonte.',
    Capricornio: 'Tu Ascendente en Capricornio proyecta seriedad, serenidad y madurez, a veces desde joven. Te acercas a lo nuevo con prudencia, planificando y con la vista en el largo plazo.',
    Acuario: 'Tu Ascendente en Acuario se muestra original, independiente y algo distante al principio: tu estilo se sale de lo común. Afrontas lo nuevo con curiosidad y a tu manera.',
    Piscis: 'Tu Ascendente en Piscis suaviza tu presencia: se te percibe soñador, receptivo y empático, y a veces difícil de definir. Te acercas a lo nuevo guiándote por la intuición.',
  },
}

// ── Cálculo ──────────────────────────────────────────────────

export interface PosicionSigno { signo: Signo; grados: number }

export interface TresGrandes {
  horaConocida: boolean
  /** Con hora, el signo exacto; sin hora, el del mediodía local (y `dudosos` avisa si ese día cambió). */
  sol: PosicionSigno
  luna: PosicionSigno
  ascendente: PosicionSigno | null
  /** Sin hora: el Sol o la Luna cambiaron de signo ese día; estos son los dos signos entre los que oscilan. */
  solDudoso: [Signo, Signo] | null
  lunaDudosa: [Signo, Signo] | null
  avisoHorario: 'ambigua' | 'inexistente' | null
}

export function calcularTresGrandes(datos: DatosNacimiento): TresGrandes {
  const carta = calcularCarta(datos)
  const de = (id: 'Sol' | 'Luna'): PosicionSigno => {
    const p = carta.puntos.find(x => x.id === id)!
    return { signo: p.signo, grados: p.grados }
  }
  const dudoso = (id: 'Sol' | 'Luna'): [Signo, Signo] | null => {
    const d = carta.signosDudosos.find(x => x.id === id)
    return d ? [d.signos[0], d.signos[1]] : null
  }
  return {
    horaConocida: carta.horaConocida,
    sol: de('Sol'),
    luna: de('Luna'),
    ascendente: carta.ascendente ? { signo: carta.ascendente.signo, grados: carta.ascendente.grados } : null,
    solDudoso: dudoso('Sol'),
    lunaDudosa: dudoso('Luna'),
    avisoHorario: carta.avisoHorario,
  }
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_TRES_GRANDES: Pagina = {
  titulo: 'Tus tres grandes: calcula tu Sol, Luna y Ascendente',
  descripcion: 'Calcula tu signo solar, tu signo lunar y tu ascendente con tu fecha, hora y ciudad de nacimiento, y lee qué significa cada uno. Cálculo astronómico propio, gratis y en tu navegador.',
}

const SEO_ROL: Record<Rol, Pagina> = {
  sol: {
    titulo: 'Sol en {0}: significado y características',
    descripcion: 'Sol en {0}: {1}. Qué significa tener el Sol en este signo, cómo se vive y qué te pide. Calcula el tuyo gratis con tu fecha de nacimiento.',
  },
  luna: {
    titulo: 'Luna en {0}: significado y características',
    descripcion: 'Luna en {0}: {1}. Qué significa esta Luna, cómo se sienten las emociones y qué necesitas. Calcula la tuya gratis con tu fecha de nacimiento.',
  },
  ascendente: {
    titulo: 'Ascendente en {0}: significado y características',
    descripcion: 'Ascendente en {0}: {1}. Qué significa este ascendente y cómo te presentas al mundo. Calcula el tuyo gratis con la hora y el lugar de nacimiento.',
  },
}

export const seoDeRol = (rol: Rol, signo: Signo): Pagina => ({ ...SEO_ROL[rol], vars: [signo, PALABRAS[signo]] })

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y las 36 combinaciones */
export function rutasTresGrandes(): { ruta: string; pagina: Pagina }[] {
  const filas: { ruta: string; pagina: Pagina }[] = [{ ruta: RUTA_TRES_GRANDES, pagina: SEO_TRES_GRANDES }]
  for (const rol of ROLES) for (const signo of SIGNOS) filas.push({ ruta: rutaDe(rol, signo), pagina: seoDeRol(rol, signo) })
  return filas
}
