// src/lib/valores.ts
// ============================================================
// Semitua — Explorador de valores
// La persona elige entre 5 y 10 valores de una lista de 30, los ordena de más a menos importante y ve su jerarquía y las posibles
// tensiones entre sus valores principales. Es una herramienta de reflexión: no es un test psicológico, no mide nada y no hay
// valores «mejores» que otros. Todo se calcula en el navegador, sin IA, sin red y sin coste por visita.
// Módulo puro (sin React ni red): lo prueba Node.
// ============================================================

export const RUTA_VALORES = '/valores'

export const MIN_ELEGIDOS = 5
export const MAX_ELEGIDOS = 10
/** Cuántos de los primeros se consideran «los principales» y se miran para ver tensiones */
export const PRINCIPALES = 5

export interface Valor {
  slug: string
  nombre: string
  /** Qué suele significar, en una frase (una clave del diccionario) */
  idea: string
}

export const VALORES: readonly Valor[] = [
  { slug: 'libertad', nombre: 'Libertad', idea: 'Elegir tu propio camino y tu propio ritmo.' },
  { slug: 'seguridad', nombre: 'Seguridad', idea: 'Sentir que tu vida tiene una base firme y previsible.' },
  { slug: 'familia', nombre: 'Familia', idea: 'Cuidar y sostener a las personas con las que compartes la vida.' },
  { slug: 'amistad', nombre: 'Amistad', idea: 'Tener personas cercanas con las que ser tú sin esfuerzo.' },
  { slug: 'amor', nombre: 'Amor', idea: 'Dar y recibir afecto profundo.' },
  { slug: 'creatividad', nombre: 'Creatividad', idea: 'Inventar, imaginar y expresarte con formas propias.' },
  { slug: 'aprendizaje', nombre: 'Aprendizaje', idea: 'Seguir entendiendo cosas nuevas a lo largo de la vida.' },
  { slug: 'salud', nombre: 'Salud', idea: 'Cuidar el cuerpo y la mente como base de todo lo demás.' },
  { slug: 'logro', nombre: 'Logro', idea: 'Conseguir metas y ver los frutos de tu esfuerzo.' },
  { slug: 'aventura', nombre: 'Aventura', idea: 'Probar lo desconocido y salir de lo habitual.' },
  { slug: 'honestidad', nombre: 'Honestidad', idea: 'Decir la verdad y vivir de acuerdo con lo que piensas.' },
  { slug: 'justicia', nombre: 'Justicia', idea: 'Que las personas sean tratadas con equidad.' },
  { slug: 'disciplina', nombre: 'Disciplina', idea: 'Mantener el esfuerzo constante hacia lo que importa.' },
  { slug: 'calma', nombre: 'Calma', idea: 'Tener tiempo y espacio para descansar y respirar.' },
  { slug: 'generosidad', nombre: 'Generosidad', idea: 'Dar tiempo, atención o recursos sin esperar nada a cambio.' },
  { slug: 'espiritualidad', nombre: 'Espiritualidad', idea: 'Buscar un sentido más amplio que lo cotidiano.' },
  { slug: 'naturaleza', nombre: 'Naturaleza', idea: 'Vivir cerca de lo natural y cuidarlo.' },
  { slug: 'prosperidad', nombre: 'Prosperidad', idea: 'Tener recursos suficientes para vivir con holgura.' },
  { slug: 'reconocimiento', nombre: 'Reconocimiento', idea: 'Que tu trabajo y tu valor sean vistos por los demás.' },
  { slug: 'autonomia', nombre: 'Autonomía', idea: 'Decidir por ti mismo y depender poco de otros.' },
  { slug: 'pertenencia', nombre: 'Pertenencia', idea: 'Formar parte de un grupo o una comunidad.' },
  { slug: 'humor', nombre: 'Humor', idea: 'Reír y no tomarte todo demasiado en serio.' },
  { slug: 'lealtad', nombre: 'Lealtad', idea: 'Mantener tu palabra y estar con quien lo necesita.' },
  { slug: 'respeto', nombre: 'Respeto', idea: 'Tratar con consideración a las personas y a sus límites.' },
  { slug: 'curiosidad', nombre: 'Curiosidad', idea: 'Preguntar, explorar y querer saber cómo funcionan las cosas.' },
  { slug: 'humildad', nombre: 'Humildad', idea: 'Reconocer lo que no sabes y no necesitar destacar.' },
  { slug: 'equilibrio', nombre: 'Equilibrio', idea: 'Repartir tu energía entre las distintas áreas de tu vida.' },
  { slug: 'servicio', nombre: 'Servicio', idea: 'Ayudar a otros y contribuir a algo mayor que tú.' },
  { slug: 'belleza', nombre: 'Belleza', idea: 'Rodearte de lo que te resulta armonioso y estético.' },
  { slug: 'tradicion', nombre: 'Tradición', idea: 'Conservar costumbres y raíces que te dan identidad.' },
]

export interface Tension {
  a: string
  b: string
  /** Lo que puede pasar cuando dos valores piden cosas distintas, y una pregunta para pensar (una clave del diccionario) */
  texto: string
}

export const TENSIONES: readonly Tension[] = [
  { a: 'libertad', b: 'seguridad', texto: 'Tu libertad y tu seguridad pueden pedirte cosas distintas: salir a explorar o quedarte donde estás a salvo. No hay que elegir una para siempre; puede ayudarte decidir en qué áreas de tu vida pesa más cada una.' },
  { a: 'aventura', b: 'familia', texto: 'La aventura y la familia pueden competir por tu tiempo y tu energía. Puede ayudarte pensar qué formas de aventura caben en la vida que compartes con los tuyos.' },
  { a: 'logro', b: 'calma', texto: 'El logro y la calma tiran en sentidos distintos: uno empuja a hacer más y la otra pide parar. Puede ayudarte pensar qué metas merecen tu esfuerzo y cuándo descansar forma parte del camino.' },
  { a: 'autonomia', b: 'pertenencia', texto: 'La autonomía y la pertenencia pueden chocar: decidir por ti mismo y formar parte de un grupo a veces piden cosas opuestas. Puede ayudarte pensar cuánta distancia necesitas dentro de cada vínculo.' },
  { a: 'honestidad', b: 'lealtad', texto: 'La honestidad y la lealtad pueden entrar en conflicto cuando decir la verdad incomoda a alguien a quien quieres proteger. Puede ayudarte pensar cómo ser fiel a ambas con cuidado.' },
  { a: 'tradicion', b: 'creatividad', texto: 'La tradición conserva lo heredado y la creatividad busca lo nuevo. Puede ayudarte pensar qué quieres mantener y qué te gustaría reinventar.' },
  { a: 'disciplina', b: 'libertad', texto: 'La disciplina pide constancia y la libertad pide flexibilidad. Puede ayudarte pensar en qué terrenos una rutina te libera y en cuáles te limita.' },
  { a: 'generosidad', b: 'prosperidad', texto: 'La generosidad y la prosperidad pueden tensarse cuando dar a otros reduce lo que tienes para ti. Puede ayudarte pensar qué cantidad de entrega te resulta sostenible.' },
  { a: 'reconocimiento', b: 'humildad', texto: 'El reconocimiento y la humildad pueden parecer opuestos: uno busca ser visto y la otra no necesita destacar. Puede ayudarte pensar qué reconocimiento te importa de verdad y de quién.' },
  { a: 'servicio', b: 'salud', texto: 'El servicio a otros y el cuidado de tu salud compiten a veces por la misma energía. Puede ayudarte pensar cuánto necesitas cuidarte para poder seguir ayudando.' },
  { a: 'logro', b: 'familia', texto: 'El logro y la familia pueden pedirte tiempo a la vez. Puede ayudarte pensar qué compromisos no negociables tienes con cada uno y dónde hay margen.' },
  { a: 'justicia', b: 'lealtad', texto: 'La justicia y la lealtad pueden separarse cuando alguien cercano actúa de una manera que consideras injusta. Puede ayudarte pensar qué harías en ese caso y por qué.' },
]

export const valorPorSlug = (slug: string): Valor | null => VALORES.find(v => v.slug === slug) ?? null

/** ¿La lista es una elección válida? Entre 5 y 10 valores distintos y existentes. */
export function eleccionValida(slugs: readonly string[]): boolean {
  return slugs.length >= MIN_ELEGIDOS && slugs.length <= MAX_ELEGIDOS && new Set(slugs).size === slugs.length && slugs.every(s => valorPorSlug(s) !== null)
}

/** Añade o quita un valor de la elección; no deja pasar de 10. Devuelve una lista nueva. */
export function alternar(slugs: readonly string[], slug: string): string[] {
  if (slugs.includes(slug)) return slugs.filter(s => s !== slug)
  if (slugs.length >= MAX_ELEGIDOS || valorPorSlug(slug) === null) return [...slugs]
  return [...slugs, slug]
}

/** Mueve el valor de la posición `i` una casilla arriba (-1) o abajo (+1). Devuelve una lista nueva y no se sale de los límites. */
export function mover(slugs: readonly string[], i: number, delta: -1 | 1): string[] {
  const j = i + delta
  const lista = [...slugs]
  if (i < 0 || i >= lista.length || j < 0 || j >= lista.length) return lista
  ;[lista[i], lista[j]] = [lista[j], lista[i]]
  return lista
}

/** Las tensiones entre los valores principales del orden dado (los 5 primeros), de la más cercana a tu primer valor a la menos. */
export function tensionesEntre(ordenados: readonly string[]): Tension[] {
  const principales = ordenados.slice(0, PRINCIPALES)
  const puesto = (s: string) => principales.indexOf(s)
  return TENSIONES
    .filter(t => puesto(t.a) >= 0 && puesto(t.b) >= 0)
    .sort((x, y) => Math.min(puesto(x.a), puesto(x.b)) - Math.min(puesto(y.a), puesto(y.b)) || Math.max(puesto(x.a), puesto(x.b)) - Math.max(puesto(y.a), puesto(y.b)))
}
