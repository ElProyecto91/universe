// src/lib/fortalezas.ts
// ============================================================
// Semitua — Mapa de fortalezas
// La persona se valora de 1 a 4 en 24 fortalezas personales, repartidas en cinco áreas (mente, corazón, acción, convivencia y calma),
// y ve las que más la describen y cómo se reparten por áreas. Es una herramienta de reflexión: no es un test psicológico, no mide
// ni diagnostica nada y no hay fortalezas «mejores» que otras. Todo se calcula en el navegador, sin IA, sin red y sin coste por visita.
// Módulo puro (sin React ni red): lo prueba Node.
// ============================================================

export const RUTA_FORTALEZAS = '/fortalezas'

export type IdArea = 'mente' | 'corazon' | 'accion' | 'convivencia' | 'calma'

export interface Area {
  id: IdArea
  nombre: string
  /** Qué reúne el área, en una frase (una clave del diccionario) */
  idea: string
}

export const AREAS: readonly Area[] = [
  { id: 'mente', nombre: 'Mente', idea: 'Cómo piensas, preguntas, aprendes e imaginas.' },
  { id: 'corazon', nombre: 'Corazón', idea: 'Cómo sientes, cuidas y te conectas con los demás.' },
  { id: 'accion', nombre: 'Acción', idea: 'Cómo te pones en marcha y sostienes lo que empiezas.' },
  { id: 'convivencia', nombre: 'Convivencia', idea: 'Cómo te relacionas y aportas dentro de un grupo.' },
  { id: 'calma', nombre: 'Calma', idea: 'Cómo te regulas, decides y te mantienes en equilibrio.' },
]

export interface Fortaleza {
  slug: string
  nombre: string
  area: IdArea
  /** Qué suele significar, en una frase (una clave del diccionario) */
  idea: string
  /** Una invitación a pensar, siempre «Puede invitarte a…» (una clave del diccionario) */
  reflexion: string
}

export const FORTALEZAS: readonly Fortaleza[] = [
  // Mente
  { slug: 'curiosidad', nombre: 'Curiosidad', area: 'mente', idea: 'Te atrae preguntar, explorar y entender cómo funcionan las cosas.', reflexion: 'Puede invitarte a dedicar un rato esta semana a algo que no sabes y te intriga.' },
  { slug: 'creatividad', nombre: 'Creatividad', area: 'mente', idea: 'Se te ocurren formas nuevas de resolver, hacer o expresar algo.', reflexion: 'Puede invitarte a darle un espacio fijo a lo que imaginas, aunque todavía no sirva para nada.' },
  { slug: 'criterio', nombre: 'Criterio', area: 'mente', idea: 'Antes de opinar, miras los hechos desde varios lados.', reflexion: 'Puede invitarte a preguntarte qué te haría cambiar de opinión en algo que das por seguro.' },
  { slug: 'ganas-de-aprender', nombre: 'Ganas de aprender', area: 'mente', idea: 'Disfrutas incorporando conocimientos y habilidades nuevas, también por tu cuenta.', reflexion: 'Puede invitarte a elegir una habilidad pequeña y practicarla un poco cada día.' },
  { slug: 'vision-de-conjunto', nombre: 'Visión de conjunto', area: 'mente', idea: 'Ves cómo encajan las piezas y los demás suelen pedirte perspectiva.', reflexion: 'Puede invitarte a anotar qué ves tú que otros no ven en un asunto reciente.' },
  // Corazón
  { slug: 'bondad', nombre: 'Bondad', area: 'corazon', idea: 'Te nace ayudar y cuidar a los demás sin pedir nada a cambio.', reflexion: 'Puede invitarte a pensar a quién podrías ayudar esta semana y cómo cuidarte tú mientras lo haces.' },
  { slug: 'empatia', nombre: 'Empatía', area: 'corazon', idea: 'Notas lo que sienten los demás y sabes ponerte en su lugar.', reflexion: 'Puede invitarte a distinguir lo que sienten los demás de lo que sientes tú.' },
  { slug: 'gratitud', nombre: 'Gratitud', area: 'corazon', idea: 'Reparas en lo bueno que tienes y sueles darlo a conocer.', reflexion: 'Puede invitarte a escribir tres cosas pequeñas que agradeces hoy.' },
  { slug: 'esperanza', nombre: 'Esperanza', area: 'corazon', idea: 'Esperas lo mejor y trabajas para que ocurra.', reflexion: 'Puede invitarte a pensar qué pequeño paso daría hoy esa esperanza.' },
  { slug: 'sentido-del-humor', nombre: 'Sentido del humor', area: 'corazon', idea: 'Sabes reír y aligerar los momentos pesados.', reflexion: 'Puede invitarte a notar cuándo tu humor te une a los demás y cuándo los aparta.' },
  // Acción
  { slug: 'valentia', nombre: 'Valentía', area: 'accion', idea: 'Actúas aunque tengas miedo, sobre todo si lo que importa está en juego.', reflexion: 'Puede invitarte a poner nombre a un miedo concreto y a dar un paso pequeño hacia él.' },
  { slug: 'perseverancia', nombre: 'Perseverancia', area: 'accion', idea: 'Sigues adelante con lo que empiezas, aunque cueste.', reflexion: 'Puede invitarte a revisar qué metas aún merecen tu esfuerzo y cuáles puedes soltar.' },
  { slug: 'iniciativa', nombre: 'Iniciativa', area: 'accion', idea: 'Das el primer paso sin esperar a que te lo pidan.', reflexion: 'Puede invitarte a elegir hoy una tarea pendiente y empezarla durante cinco minutos.' },
  { slug: 'vitalidad', nombre: 'Vitalidad', area: 'accion', idea: 'Afrontas el día con energía y con ganas.', reflexion: 'Puede invitarte a observar qué te da energía y qué te la quita.' },
  { slug: 'autenticidad', nombre: 'Autenticidad', area: 'accion', idea: 'Eres como eres y dices lo que piensas con sinceridad.', reflexion: 'Puede invitarte a pensar en qué ámbito te cuesta más mostrarte tal cual eres.' },
  // Convivencia
  { slug: 'liderazgo', nombre: 'Liderazgo', area: 'convivencia', idea: 'Sabes animar a un grupo y ayudarle a avanzar unido.', reflexion: 'Puede invitarte a preguntar a alguien de tu grupo qué necesita para dar lo mejor de sí.' },
  { slug: 'trabajo-en-equipo', nombre: 'Trabajo en equipo', area: 'convivencia', idea: 'Das lo mejor de ti cuando formas parte de un grupo.', reflexion: 'Puede invitarte a pensar qué papel te sale mejor dentro de un equipo.' },
  { slug: 'sentido-de-justicia', nombre: 'Sentido de justicia', area: 'convivencia', idea: 'Tratas a todos con equidad y das a cada persona su oportunidad.', reflexion: 'Puede invitarte a pensar qué situación de tu entorno te parece injusta y qué está en tu mano.' },
  { slug: 'saber-reconocer', nombre: 'Saber reconocer', area: 'convivencia', idea: 'Celebras los logros ajenos y lo dices en voz alta.', reflexion: 'Puede invitarte a reconocer hoy algo concreto que alguien cercano hizo bien.' },
  { slug: 'saber-escuchar', nombre: 'Saber escuchar', area: 'convivencia', idea: 'Prestas atención de verdad y los demás se sienten escuchados.', reflexion: 'Puede invitarte a conversar hoy sin preparar tu respuesta mientras la otra persona habla.' },
  // Calma
  { slug: 'autocontrol', nombre: 'Autocontrol', area: 'calma', idea: 'Sabes esperar y elegir tu respuesta cuando la emoción es fuerte.', reflexion: 'Puede invitarte a notar qué señal te avisa antes de reaccionar y qué te ayuda a respirar primero.' },
  { slug: 'prudencia', nombre: 'Prudencia', area: 'calma', idea: 'Piensas antes de decidir y calculas lo que puede pasar.', reflexion: 'Puede invitarte a preguntarte en qué decisión de esta semana conviene esperar un día.' },
  { slug: 'humildad', nombre: 'Humildad', area: 'calma', idea: 'Reconoces lo que no sabes y aprendes de cualquiera.', reflexion: 'Puede invitarte a pedir consejo en algo donde sueles arreglártelas a solas.' },
  { slug: 'serenidad', nombre: 'Serenidad', area: 'calma', idea: 'Mantienes la calma cuando todo se agita alrededor.', reflexion: 'Puede invitarte a buscar un gesto breve, como respirar despacio, que te devuelva a la calma.' },
]

export const fortalezaPorSlug = (slug: string): Fortaleza | null => FORTALEZAS.find(f => f.slug === slug) ?? null
export const areaPorId = (id: string): Area | null => AREAS.find(a => a.id === id) ?? null
export const fortalezasDeArea = (id: IdArea): Fortaleza[] => FORTALEZAS.filter(f => f.area === id)

/** Los cuatro niveles de la valoración, de menos a más */
export const NIVELES: readonly { valor: number; texto: string }[] = [
  { valor: 1, texto: 'Poco' },
  { valor: 2, texto: 'A veces' },
  { valor: 3, texto: 'Bastante' },
  { valor: 4, texto: 'Mucho' },
]

export type Respuestas = Record<string, number>

/** Cuántas fortalezas se han valorado ya */
export function contestadas(r: Respuestas): number {
  return FORTALEZAS.filter(f => esNivel(r[f.slug])).length
}

const esNivel = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 4

/** Una valoración está completa cuando las 24 fortalezas tienen un nivel de 1 a 4 */
export const respuestasCompletas = (r: Respuestas): boolean => contestadas(r) === FORTALEZAS.length

/** Lee algo que viene de fuera (localStorage) y devuelve solo las respuestas válidas */
export function limpiarRespuestas(x: unknown): Respuestas {
  const salida: Respuestas = {}
  if (!x || typeof x !== 'object' || Array.isArray(x)) return salida
  for (const f of FORTALEZAS) {
    const n = (x as Record<string, unknown>)[f.slug]
    if (esNivel(n)) salida[f.slug] = n
  }
  return salida
}

export interface PromedioArea { area: Area; promedio: number }

/** Promedio de cada área (de 1 a 4), en el orden de AREAS */
export function promediosPorArea(r: Respuestas): PromedioArea[] {
  return AREAS.map(area => {
    const fs = fortalezasDeArea(area.id)
    const suma = fs.reduce((s, f) => s + (r[f.slug] ?? 0), 0)
    return { area, promedio: fs.length ? suma / fs.length : 0 }
  })
}

/**
 * Las fortalezas que más te describen: todas las del nivel más alto, y si son menos de tres se baja un nivel hasta llegar
 * a tres. Sin sorteos ni desempates por el orden de la lista: dos fortalezas con el mismo nivel salen las dos.
 * Si todas las respuestas son iguales no hay fortalezas destacadas (devuelve []).
 */
export function destacadas(r: Respuestas): Fortaleza[] {
  if (!respuestasCompletas(r)) return []
  const niveles = FORTALEZAS.map(f => r[f.slug])
  if (new Set(niveles).size === 1) return []
  let corte = 4
  while (corte > 1 && FORTALEZAS.filter(f => r[f.slug] >= corte).length < 3) corte--
  return FORTALEZAS.filter(f => r[f.slug] >= corte).sort((a, b) => r[b.slug] - r[a.slug])
}

/** El área con el promedio más bajo, si lo hay claro (no empata con otra y no es igual a las demás); si no, null */
export function areaConMasEspacio(r: Respuestas): Area | null {
  if (!respuestasCompletas(r)) return null
  const ps = promediosPorArea(r)
  const min = Math.min(...ps.map(p => p.promedio))
  const max = Math.max(...ps.map(p => p.promedio))
  if (max - min < 0.4) return null
  const bajas = ps.filter(p => p.promedio === min)
  return bajas.length === 1 ? bajas[0].area : null
}

export const TEXTO_NOTA = 'Esto no es un test psicológico: es una forma de mirar lo que ya haces bien. Tus respuestas dependen de cómo te sientas hoy y no hay fortalezas mejores que otras.'
