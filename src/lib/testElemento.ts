// src/lib/testElemento.ts
// ============================================================
// Semitua — Test del elemento (Fuego, Tierra, Aire o Agua)
// Ocho preguntas con cuatro respuestas cada una; cada respuesta pertenece a un elemento y el que más se elige es el principal.
// En cada pregunta aparecen los cuatro elementos exactamente una vez (el orden cambia de una pregunta a otra), así que ninguno
// parte con ventaja. Los empates los gana el elemento que se eligió antes. Módulo puro (sin React ni red): lo prueba Node y lo
// lee scripts/prerender-seo.mjs. Los cuatro elementos son una tradición simbólica (astrología, tarot, alquimia): una invitación
// a reflexionar sobre cómo te mueves, nunca un diagnóstico ni una predicción, y las respuestas no salen del dispositivo.
// ============================================================

import type { Pagina } from './seoPaginas'

export const ELEMENTOS = ['fuego', 'tierra', 'aire', 'agua'] as const
export type Elemento = (typeof ELEMENTOS)[number]

export const RUTA_TEST_ELEMENTO = '/test-del-elemento'
export const rutaDeElemento = (e: Elemento) => `${RUTA_TEST_ELEMENTO}/${e}`
export const parsearElemento = (slug: string | undefined): Elemento | null => ELEMENTOS.find(e => e === slug) ?? null

// ── Las preguntas ────────────────────────────────────────────

export interface Respuesta {
  texto: string
  elemento: Elemento
}

export interface Pregunta {
  texto: string
  /** Siempre cuatro, una por elemento, en un orden que cambia de una pregunta a otra */
  respuestas: readonly [Respuesta, Respuesta, Respuesta, Respuesta]
}

const r = (elemento: Elemento, texto: string): Respuesta => ({ elemento, texto })

export const PREGUNTAS: readonly Pregunta[] = [
  {
    texto: 'Tienes un día libre y sin planes. ¿Qué te apetece más?',
    respuestas: [
      r('fuego', 'Lanzarme a algo nuevo y emocionante.'),
      r('tierra', 'Cuidar mi casa o preparar algo con mis manos.'),
      r('aire', 'Quedar con alguien para charlar o aprender algo.'),
      r('agua', 'Quedarme en calma, escuchando música o mirando el mar.'),
    ],
  },
  {
    texto: 'Cuando algo te sale mal, tu primera reacción es…',
    respuestas: [
      r('agua', 'Sentirlo a fondo antes de poder pensar.'),
      r('aire', 'Analizarlo para entender qué ha pasado.'),
      r('fuego', 'Enfadarme un poco y volver a intentarlo ya.'),
      r('tierra', 'Respirar y buscar una solución práctica.'),
    ],
  },
  {
    texto: 'En un grupo de amigos, sueles ser quien…',
    respuestas: [
      r('tierra', 'Organiza y se asegura de que todo funcione.'),
      r('fuego', 'Propone el plan y anima a los demás.'),
      r('agua', 'Nota cómo se siente cada uno.'),
      r('aire', 'Conecta a unos con otros y mantiene la conversación.'),
    ],
  },
  {
    texto: '¿Qué entorno te recarga mejor?',
    respuestas: [
      r('aire', 'Un lugar abierto, con vistas y mucho aire.'),
      r('agua', 'Cerca del agua, con silencio.'),
      r('tierra', 'Un jardín, el campo o un rincón cómodo de casa.'),
      r('fuego', 'Un sitio con energía: música, gente, movimiento.'),
    ],
  },
  {
    texto: 'Para tomar una decisión importante confías sobre todo en…',
    respuestas: [
      r('fuego', 'Mi instinto y mis ganas.'),
      r('tierra', 'Los hechos y la experiencia.'),
      r('aire', 'La lógica y hablarlo con otros.'),
      r('agua', 'Lo que me dice el corazón.'),
    ],
  },
  {
    texto: 'Lo que más te cuesta es…',
    respuestas: [
      r('agua', 'Poner límites cuando alguien me necesita.'),
      r('fuego', 'Esperar y tener paciencia.'),
      r('aire', 'Quedarme quieto o comprometerme a una sola cosa.'),
      r('tierra', 'Cambiar de rutina o improvisar.'),
    ],
  },
  {
    texto: 'Un buen regalo para ti sería…',
    respuestas: [
      r('aire', 'Un libro, un curso o una buena conversación.'),
      r('fuego', 'Una aventura o una experiencia nueva.'),
      r('agua', 'Algo hecho con cariño, con un mensaje personal.'),
      r('tierra', 'Algo útil y bien hecho que dure mucho tiempo.'),
    ],
  },
  {
    texto: 'Cuando sientes estrés, lo que más te ayuda es…',
    respuestas: [
      r('tierra', 'Poner orden y cuidar mi cuerpo: caminar, cocinar, descansar.'),
      r('aire', 'Hablar o escribir para aclarar mis ideas.'),
      r('fuego', 'Moverme, hacer deporte o descargar la energía.'),
      r('agua', 'Llorar, abrazar a alguien o quedarme a solas.'),
    ],
  },
]

export const NUM_PREGUNTAS = PREGUNTAS.length

// ── La puntuación ────────────────────────────────────────────

export type Conteo = Record<Elemento, number>

export interface Resultado {
  conteo: Conteo
  principal: Elemento
  /** El segundo elemento más elegido, o null si todas las respuestas fueron del mismo */
  secundario: Elemento | null
}

/**
 * `respuestas[i]` es la posición (0 a 3) que se eligió en la pregunta i. Devuelve null si faltan respuestas o alguna no es válida.
 * El elemento con más respuestas es el principal; si hay empate, gana el que se eligió antes.
 */
export function puntuar(respuestas: readonly number[]): Resultado | null {
  if (respuestas.length !== NUM_PREGUNTAS) return null
  const conteo: Conteo = { fuego: 0, tierra: 0, aire: 0, agua: 0 }
  const orden: Elemento[] = []
  for (let i = 0; i < NUM_PREGUNTAS; i++) {
    const elegida = PREGUNTAS[i].respuestas[respuestas[i]]
    if (!Number.isInteger(respuestas[i]) || !elegida) return null
    conteo[elegida.elemento]++
    if (!orden.includes(elegida.elemento)) orden.push(elegida.elemento)
  }
  // Se ordena por cantidad y, a igualdad, por quién apareció antes entre las elecciones
  const clasificados = [...orden].sort((a, b) => conteo[b] - conteo[a] || orden.indexOf(a) - orden.indexOf(b))
  return { conteo, principal: clasificados[0], secundario: clasificados[1] ?? null }
}

// ── Los cuatro elementos ─────────────────────────────────────

export interface Ficha {
  nombre: string
  emoji: string
  /** Dos o tres palabras que resumen el elemento (en minúscula: se usa dentro de frases) */
  lema: string
  descripcion: string
  fortalezas: readonly string[]
  desafios: readonly string[]
  relaciones: string
  /** Una práctica sencilla para cuidar el elemento */
  practica: string
  /** Los signos del zodiaco de ese elemento */
  signos: readonly string[]
  /** El palo del tarot que la tradición le asigna */
  palo: string
  afirmacion: string
}

export const FICHAS: Record<Elemento, Ficha> = {
  fuego: {
    nombre: 'Fuego',
    emoji: '🔥',
    lema: 'impulso y entusiasmo',
    descripcion: 'El Fuego es energía en movimiento: iniciativa, entusiasmo y ganas de vivir con intensidad. Las personas de este elemento suelen ser quienes dan el primer paso, contagian ánimo y se sienten vivas cuando hay un reto delante. Su luz calienta a los demás cuando se dirige bien.',
    fortalezas: ['Iniciativa', 'Valentía', 'Entusiasmo', 'Liderazgo'],
    desafios: ['Impaciencia', 'Impulsividad', 'Cansarse de golpe'],
    relaciones: 'Te entregas con pasión y generosidad, y necesitas sentirte admirado y libre. Puede ayudarte escuchar con calma y recordar que no todo el mundo va a tu ritmo.',
    practica: 'Antes de lanzarte, haz tres respiraciones lentas y pregúntate qué quieres de verdad. Después, mueve el cuerpo: caminar rápido o bailar descarga la energía que sobra.',
    signos: ['Aries', 'Leo', 'Sagitario'],
    palo: 'Bastos',
    afirmacion: 'Dirijo mi energía con calma y con propósito.',
  },
  tierra: {
    nombre: 'Tierra',
    emoji: '🌱',
    lema: 'constancia y calma',
    descripcion: 'La Tierra es estabilidad: paciencia, sentido práctico y cuidado de lo concreto. Las personas de este elemento construyen poco a poco, cumplen lo que dicen y ofrecen un suelo firme a quienes las rodean. Su fuerza está en la constancia y en disfrutar de lo sencillo.',
    fortalezas: ['Constancia', 'Fiabilidad', 'Sentido práctico', 'Paciencia'],
    desafios: ['Rigidez', 'Apego a la rutina', 'Resistencia al cambio'],
    relaciones: 'Quieres a través de los hechos: estás, ayudas y cuidas. A veces te cuesta decir lo que sientes con palabras o salir de lo conocido; un pequeño cambio compartido puede sentar bien.',
    practica: 'Dedica diez minutos al día a algo con las manos o al aire libre: cocinar, regar una planta, caminar descalzo en el césped. Y prueba a cambiar una pequeña rutina esta semana.',
    signos: ['Tauro', 'Virgo', 'Capricornio'],
    palo: 'Oros',
    afirmacion: 'Avanzo a mi paso y confío en lo que construyo.',
  },
  aire: {
    nombre: 'Aire',
    emoji: '🌬️',
    lema: 'mente y conexión',
    descripcion: 'El Aire es pensamiento y comunicación: curiosidad, ideas y gusto por conectar con los demás. Las personas de este elemento observan, preguntan y entienden las cosas desde varios puntos de vista. Su ligereza abre ventanas allí donde todo parecía cerrado.',
    fortalezas: ['Curiosidad', 'Comunicación', 'Adaptabilidad', 'Objetividad'],
    desafios: ['Dispersión', 'Pensar demasiado', 'Evitar lo emocional'],
    relaciones: 'Necesitas conversación, espacio y variedad. A veces explicas lo que sientes en lugar de sentirlo; permitirte quedarte un rato en la emoción puede acercarte más a los demás.',
    practica: 'Escribe a mano durante cinco minutos lo que tienes en la cabeza, sin ordenarlo. Luego sal a respirar aire fresco y deja que las ideas se asienten antes de decidir.',
    signos: ['Géminis', 'Libra', 'Acuario'],
    palo: 'Espadas',
    afirmacion: 'Dejo que mis ideas respiren y se asienten.',
  },
  agua: {
    nombre: 'Agua',
    emoji: '💧',
    lema: 'emoción e intuición',
    descripcion: 'El Agua es sensibilidad: emoción, intuición y empatía. Las personas de este elemento perciben los matices de un ambiente, cuidan los vínculos y tienen una gran vida interior. Su profundidad acompaña a quien necesita sentirse comprendido.',
    fortalezas: ['Empatía', 'Intuición', 'Imaginación', 'Cuidado'],
    desafios: ['Absorber las emociones ajenas', 'Dificultad para poner límites', 'Cambios de ánimo'],
    relaciones: 'Te vinculas de forma profunda y notas lo que no se dice. Poner límites con cariño y cuidar tus momentos de soledad te ayuda a no diluirte en las emociones de los demás.',
    practica: 'Al terminar el día, date un baño o una ducha tranquila y suelta lo que hayas absorbido. Anota qué sentías tú y qué era de otra persona.',
    signos: ['Cáncer', 'Escorpio', 'Piscis'],
    palo: 'Copas',
    afirmacion: 'Siento con profundidad y me cuido con ternura.',
  },
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_TEST_ELEMENTO: Pagina = {
  titulo: 'Test del elemento: ¿eres Fuego, Tierra, Aire o Agua?',
  descripcion: 'Ocho preguntas para descubrir tu elemento predominante: Fuego, Tierra, Aire o Agua. Qué significa cada uno, sus fortalezas y desafíos. Gratis y sin cuenta.',
}

export const seoDeElemento = (e: Elemento): Pagina => ({
  titulo: 'Elemento {0}: significado, fortalezas y desafíos',
  descripcion: 'Elemento {0}: {1}. Qué significa en la tradición, sus fortalezas y desafíos, los signos del zodiaco y el palo del tarot que le corresponden.',
  vars: [FICHAS[e].nombre, FICHAS[e].lema],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): el test y los cuatro elementos */
export function rutasTestElemento(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_TEST_ELEMENTO, pagina: SEO_TEST_ELEMENTO }, ...ELEMENTOS.map(e => ({ ruta: rutaDeElemento(e), pagina: seoDeElemento(e) }))]
}
