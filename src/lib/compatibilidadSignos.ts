// src/lib/compatibilidadSignos.ts
// Compatibilidad entre signos solares: los 78 pares (12 signos, sin contar el orden).
//
// No hay estadística ni puntuaciones: la lectura se construye con tres relaciones que salen de
// la geometría del zodiaco y que la astrología occidental usa desde siempre:
//   · el aspecto entre signos (0°, 30°, 60°, 90°, 120°, 150°, 180°), que depende solo de la distancia,
//   · el par de elementos (Fuego, Tierra, Aire, Agua),
//   · el par de modalidades (Cardinal, Fija, Mutable).
// Los textos son reflexión, nunca predicción. Sin dependencias: no carga el motor de efemérides.

import type { Pagina } from './seoPaginas'

export const SIGNOS = [
  'Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis',
] as const
export type Signo = (typeof SIGNOS)[number]

export const SLUG_SIGNO: Record<Signo, string> = {
  Aries: 'aries', Tauro: 'tauro', Géminis: 'geminis', Cáncer: 'cancer', Leo: 'leo', Virgo: 'virgo',
  Libra: 'libra', Escorpio: 'escorpio', Sagitario: 'sagitario', Capricornio: 'capricornio', Acuario: 'acuario', Piscis: 'piscis',
}

/** Glifos en presentación de texto (U+FE0E), para que el móvil no los pinte como emoji. */
export const GLIFOS: Record<Signo, string> = {
  Aries: '♈︎', Tauro: '♉︎', Géminis: '♊︎', Cáncer: '♋︎', Leo: '♌︎', Virgo: '♍︎',
  Libra: '♎︎', Escorpio: '♏︎', Sagitario: '♐︎', Capricornio: '♑︎', Acuario: '♒︎', Piscis: '♓︎',
}

export const ELEMENTOS = ['Fuego', 'Tierra', 'Aire', 'Agua'] as const
export const MODALIDADES = ['Cardinal', 'Fija', 'Mutable'] as const
export type Elemento = (typeof ELEMENTOS)[number]
export type Modalidad = (typeof MODALIDADES)[number]

export const indiceSigno = (s: Signo): number => SIGNOS.indexOf(s)
export const elementoDe = (s: Signo): Elemento => ELEMENTOS[indiceSigno(s) % 4]
export const modalidadDe = (s: Signo): Modalidad => MODALIDADES[indiceSigno(s) % 3]

/** Regente moderno de cada signo. */
export const REGENTE: Record<Signo, string> = {
  Aries: 'Marte', Tauro: 'Venus', Géminis: 'Mercurio', Cáncer: 'Luna', Leo: 'Sol', Virgo: 'Mercurio',
  Libra: 'Venus', Escorpio: 'Plutón', Sagitario: 'Júpiter', Capricornio: 'Saturno', Acuario: 'Urano', Piscis: 'Neptuno',
}

/** Fechas habituales de cada signo [mes, día] de inicio y de fin. Varían un día según el año. */
export const FECHAS_SIGNO: Record<Signo, readonly [readonly [number, number], readonly [number, number]]> = {
  Aries: [[3, 21], [4, 19]], Tauro: [[4, 20], [5, 20]], Géminis: [[5, 21], [6, 20]], Cáncer: [[6, 21], [7, 22]],
  Leo: [[7, 23], [8, 22]], Virgo: [[8, 23], [9, 22]], Libra: [[9, 23], [10, 22]], Escorpio: [[10, 23], [11, 21]],
  Sagitario: [[11, 22], [12, 21]], Capricornio: [[12, 22], [1, 19]], Acuario: [[1, 20], [2, 18]], Piscis: [[2, 19], [3, 20]],
}

export function signoDeSlug(slug: string | undefined): Signo | null {
  return SIGNOS.find(s => SLUG_SIGNO[s] === slug) ?? null
}

/** Acepta «leo», «Leo», «Géminis»… (lo que guarda la app en localStorage) y devuelve el signo o null. */
export function leerSigno(texto: string | null | undefined): Signo | null {
  if (!texto) return null
  const limpio = texto.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return SIGNOS.find(s => SLUG_SIGNO[s] === limpio) ?? null
}

// ── Aspectos ─────────────────────────────────────────────────

export type Naturaleza = 'fluye' | 'reta' | 'neutro' | 'espejo'
export type Distancia = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Distancia entre dos signos en pasos de 30°, de 0 a 6 (sin importar el sentido). */
export function distancia(a: Signo, b: Signo): Distancia {
  const d = Math.abs(indiceSigno(a) - indiceSigno(b))
  return Math.min(d, 12 - d) as Distancia
}

export interface Aspecto { nombre: string; grados: number; naturaleza: Naturaleza; texto: string }

export const ASPECTOS: Record<Distancia, Aspecto> = {
  0: {
    nombre: 'Conjunción', grados: 0, naturaleza: 'espejo',
    texto: 'Dos personas del mismo signo se reconocen enseguida: comparten ritmo, valores y también puntos ciegos. Es una relación de espejo: lo que admiras en la otra persona suele ser lo que valoras de ti, y lo que te irrita, lo que te cuesta ver en ti.',
  },
  1: {
    nombre: 'Semisextil', grados: 30, naturaleza: 'neutro',
    texto: 'Son signos vecinos en el zodiaco y, sin embargo, tienen poco en común: distinto elemento y distinta modalidad. Al principio puede costar entenderse, pero hay mucho que aprender el uno del otro. La relación pide curiosidad y paciencia más que afinidad inmediata.',
  },
  2: {
    nombre: 'Sextil', grados: 60, naturaleza: 'fluye',
    texto: 'El sextil es un aspecto de oportunidad: sus elementos se llevan bien y se estimulan. Suele haber buena comunicación y facilidad para colaborar, aunque, como pasa con lo fácil, la relación rinde más cuando ambas personas ponen iniciativa.',
  },
  3: {
    nombre: 'Cuadratura', grados: 90, naturaleza: 'reta',
    texto: 'La cuadratura es un aspecto de fricción: comparten modalidad pero no elemento, así que quieren cosas parecidas de maneras distintas. Es una relación con tensión, y esa tensión puede convertirse en motor si hay respeto y ganas de negociar.',
  },
  4: {
    nombre: 'Trígono', grados: 120, naturaleza: 'fluye',
    texto: 'El trígono es el aspecto más armónico: ambos signos pertenecen al mismo elemento, hablan un lenguaje parecido y se entienden con pocas palabras. El riesgo es la comodidad: lo que fluye tanto puede dejar de cuestionarse.',
  },
  5: {
    nombre: 'Quincuncio', grados: 150, naturaleza: 'neutro',
    texto: 'El quincuncio une signos sin elemento ni modalidad en común: viven y sienten la vida de formas muy distintas. Pide ajustes constantes: aprender a leer lo que le importa a la otra persona sin esperar que se parezca a lo propio.',
  },
  6: {
    nombre: 'Oposición', grados: 180, naturaleza: 'reta',
    texto: 'La oposición une signos enfrentados en el zodiaco que comparten modalidad y polaridad: son espejos complementarios. Atrae mucho, porque cada signo tiene lo que al otro le falta; el reto es pasar de la tensión entre polos a la colaboración.',
  },
}

export const NATURALEZA_ETIQUETA: Record<Naturaleza, string> = {
  fluye: 'Aspecto armónico',
  reta: 'Aspecto de tensión',
  neutro: 'Aspecto de ajuste',
  espejo: 'Mismo signo',
}

// ── Elementos y modalidades del par ──────────────────────────

const parClave = (i: number, j: number) => (i <= j ? `${i}-${j}` : `${j}-${i}`)

// Índice del elemento: 0 Fuego, 1 Tierra, 2 Aire, 3 Agua
export const TEXTO_ELEMENTOS: Record<string, string> = {
  [parClave(0, 0)]: 'Dos signos de Fuego se contagian el entusiasmo: hay energía, impulso y ganas de hacer cosas juntos. Conviene cuidar que la intensidad no se convierta en competencia ni en discusiones que se encienden rápido.',
  [parClave(1, 1)]: 'Dos signos de Tierra comparten el gusto por lo concreto: estabilidad, constancia y planes que se sostienen. Conviene dejar sitio a la espontaneidad para que la rutina no lo apague todo.',
  [parClave(2, 2)]: 'Dos signos de Aire se entienden a través de las ideas: conversación, curiosidad y mucha libertad. Conviene que lo hablado se traduzca también en gestos y en compromisos.',
  [parClave(3, 3)]: 'Dos signos de Agua conectan desde la intuición y la emoción: hay empatía y una comprensión que casi no necesita palabras. Conviene no ahogarse en el mismo ánimo y salir de vez en cuando a la superficie.',
  [parClave(0, 2)]: 'El Aire aviva el Fuego: las ideas de un signo encienden la acción del otro. Es una combinación ágil, sociable y entusiasta, que pide cuidar que el entusiasmo no se quede solo en palabras.',
  [parClave(1, 3)]: 'El Agua nutre la Tierra: la sensibilidad de un signo encuentra suelo firme en la constancia del otro. Es una combinación cuidadosa y estable, que pide no encerrarse en la seguridad.',
  [parClave(0, 1)]: 'El Fuego quiere avanzar ya y la Tierra prefiere asegurar cada paso. Se complementan si el impulso se apoya en la paciencia y la paciencia se contagia de ganas; se frustran si no respetan el ritmo ajeno.',
  [parClave(0, 3)]: 'El Fuego actúa y el Agua siente: dos maneras muy distintas de reaccionar. Pueden aprender mucho, uno de calor y el otro de profundidad, pero conviene cuidar cómo se dicen las cosas para no apagar ni evaporar a la otra persona.',
  [parClave(1, 2)]: 'La Tierra pide hechos y el Aire vive de ideas: uno baja a tierra lo que el otro imagina. Funciona cuando se valoran la practicidad y la flexibilidad en lugar de verlas como falta de profundidad o de compromiso.',
  [parClave(2, 3)]: 'El Aire piensa y el Agua siente: un signo racionaliza lo que el otro vive. Se complementan si se escuchan sin juzgar la manera ajena de entender las cosas.',
}

// Índice de la modalidad: 0 Cardinal, 1 Fija, 2 Mutable
export const TEXTO_MODALIDADES: Record<string, string> = {
  [parClave(0, 0)]: 'Los dos signos son cardinales: les gusta iniciar y tomar la iniciativa. Hay empuje de sobra, y la pregunta es quién lidera y quién sostiene lo que se empieza.',
  [parClave(1, 1)]: 'Los dos signos son fijos: constantes, leales y firmes en lo que creen. Hay solidez, y el riesgo es la terquedad cuando ninguno quiere ceder.',
  [parClave(2, 2)]: 'Los dos signos son mutables: flexibles, adaptables y abiertos al cambio. Hay facilidad para acomodarse, y la pregunta es quién decide cuando hace falta decidir.',
  [parClave(0, 1)]: 'Un signo cardinal inicia y uno fijo sostiene: se complementan si quien empieza respeta la constancia del otro y quien sostiene acepta cambios de rumbo.',
  [parClave(0, 2)]: 'Un signo cardinal marca el rumbo y uno mutable se adapta: la relación fluye si quien se adapta no se diluye y quien lidera escucha.',
  [parClave(1, 2)]: 'Un signo fijo mantiene y uno mutable cambia: se compensan cuando la constancia de uno encuentra la flexibilidad del otro, y chocan cuando uno ve rigidez o falta de compromiso en el otro.',
}

export const textoElementos = (a: Signo, b: Signo): string => TEXTO_ELEMENTOS[parClave(indiceSigno(a) % 4, indiceSigno(b) % 4)]
export const textoModalidades = (a: Signo, b: Signo): string => TEXTO_MODALIDADES[parClave(indiceSigno(a) % 3, indiceSigno(b) % 3)]

// ── Qué aporta y qué necesita cada signo ─────────────────────

export const TEXTO_SIGNO: Record<Signo, string> = {
  Aries: 'Aries aporta iniciativa, franqueza y ganas de empezar. Necesita libertad para actuar y que se reconozca su impulso.',
  Tauro: 'Tauro aporta constancia, sensualidad y una calma que da seguridad. Necesita tiempo, estabilidad y gestos concretos de cariño.',
  Géminis: 'Géminis aporta curiosidad, humor y conversación. Necesita variedad, libertad y alguien con quien hablar de todo.',
  Cáncer: 'Cáncer aporta cuidado, memoria emocional y sentido de hogar. Necesita sentir seguridad y que se valore su sensibilidad.',
  Leo: 'Leo aporta calidez, generosidad y orgullo por lo que ama. Necesita reconocimiento y afecto expresado sin reservas.',
  Virgo: 'Virgo aporta atención al detalle, servicio y un cariño práctico. Necesita orden, sinceridad y que se valoren sus gestos de cuidado.',
  Libra: 'Libra aporta encanto, equilibrio y voluntad de entenderse. Necesita armonía, compañía y poder decidir sin presiones.',
  Escorpio: 'Escorpio aporta intensidad, lealtad y profundidad emocional. Necesita confianza plena y una relación sin dobles lecturas.',
  Sagitario: 'Sagitario aporta optimismo, franqueza y espíritu aventurero. Necesita libertad, horizontes y compartir el sentido del humor.',
  Capricornio: 'Capricornio aporta compromiso, responsabilidad y planes a largo plazo. Necesita respeto, estabilidad y tiempo para abrirse.',
  Acuario: 'Acuario aporta originalidad, amistad y una mirada que cuestiona lo establecido. Necesita independencia y que se respeten sus ideas.',
  Piscis: 'Piscis aporta ternura, imaginación y una gran empatía. Necesita comprensión, espacios de calma y relaciones sin dureza.',
}

// ── Pares y rutas ────────────────────────────────────────────

export const RUTA_SIGNOS = '/compatibilidad-signos'

export type Par = readonly [Signo, Signo]

/** Los 78 pares sin orden, siempre con el primer signo antes que el segundo en el zodiaco. */
export function todosLosPares(): Par[] {
  const pares: Par[] = []
  for (let i = 0; i < 12; i++) for (let j = i; j < 12; j++) pares.push([SIGNOS[i], SIGNOS[j]])
  return pares
}

/** Ordena un par según el zodiaco (Aries antes que Leo, aunque se pida «leo-aries»). */
export const ordenarPar = (a: Signo, b: Signo): Par => (indiceSigno(a) <= indiceSigno(b) ? [a, b] : [b, a])

export const slugDePar = (a: Signo, b: Signo): string => {
  const [x, y] = ordenarPar(a, b)
  return `${SLUG_SIGNO[x]}-${SLUG_SIGNO[y]}`
}
export const rutaDePar = (a: Signo, b: Signo): string => `${RUTA_SIGNOS}/${slugDePar(a, b)}`

/** «aries-leo» → [Aries, Leo]. Devuelve null si no son dos signos. El orden puede venir invertido. */
export function parDeSlug(slug: string | undefined): Par | null {
  if (!slug) return null
  const trozos = slug.split('-')
  if (trozos.length !== 2) return null
  const a = signoDeSlug(trozos[0]); const b = signoDeSlug(trozos[1])
  return a && b ? ordenarPar(a, b) : null
}

export interface Relacion {
  distancia: Distancia
  aspecto: Aspecto
  elementos: readonly [Elemento, Elemento]
  modalidades: readonly [Modalidad, Modalidad]
}

export function relacionDe(a: Signo, b: Signo): Relacion {
  const d = distancia(a, b)
  return { distancia: d, aspecto: ASPECTOS[d], elementos: [elementoDe(a), elementoDe(b)], modalidades: [modalidadDe(a), modalidadDe(b)] }
}

// ── SEO ──────────────────────────────────────────────────────


export const SEO_INDICE_SIGNOS: Pagina = {
  titulo: 'Compatibilidad de signos del zodiaco: los 78 pares',
  descripcion: 'Compara dos signos del zodiaco: aspecto, elementos y modalidades, con una lectura para reflexionar sobre cómo se complementan y qué les reta.',
}

export const seoDePar = (a: Signo, b: Signo): Pagina => ({
  titulo: 'Compatibilidad {0} y {1}: aspecto, elementos y modalidad',
  descripcion: 'Cómo se relacionan {0} y {1} según su aspecto, sus elementos y sus modalidades: lo que les une, lo que les reta y qué aporta cada signo.',
  vars: [a, b],
})

export function rutasSignos(): { ruta: string; pagina: Pagina }[] {
  return [
    { ruta: RUTA_SIGNOS, pagina: SEO_INDICE_SIGNOS },
    ...todosLosPares().map(([a, b]) => ({ ruta: rutaDePar(a, b), pagina: seoDePar(a, b) })),
  ]
}
