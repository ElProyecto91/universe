// src/lib/arcanoDeNacimiento.ts
// ============================================================
// Semitua — Tu arcano de nacimiento (tarot)
// Con la fecha de nacimiento se suman todas las cifras; si el resultado pasa de 22 se vuelven a sumar sus cifras hasta que quede
// un número de 1 a 22 (el 22 es El Loco, el arcano 0): es el arcano de la personalidad. Si ese número tiene dos cifras, al
// sumarlas aparece el arcano del alma. Es el método de las «cartas de nacimiento» del tarot moderno, con la baraja Rider-Waite
// (Fuerza es el VIII y la Justicia el XI). Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// Los nombres y las palabras clave son los de motores/tarotDiario.tsx (ya traducidos). Es una invitación a reflexionar, nunca
// una predicción.
// ============================================================

import { ARCANOS_MAYORES } from './motores/tarotDiario'
import type { Pagina } from './seoPaginas'

export const RUTA_ARCANO = '/arcano-de-nacimiento'

/** Las imágenes de los 22 arcanos mayores (public/tarot/m/), en el mismo orden que ARCANOS_MAYORES */
const IMAGENES = [
  'fool', 'magician', 'priestess', 'empress', 'emperor', 'hierophant', 'lovers', 'chariot', 'strength', 'hermit', 'wheel',
  'justice', 'hanged', 'death', 'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world',
] as const

export interface Arcano {
  /** Posición en la baraja, de 0 (El Loco) a 21 (El Mundo) */
  indice: number
  nombre: string
  /** Número romano de la carta ('0', 'I'… 'XXI') */
  numero: string
  keywords: string
  slug: string
  imagen: string
  descripcion: string
  don: string
  reto: string
}

// ── Los textos de cada arcano (reflexión, nunca predicción) ──

const TEXTOS: readonly { descripcion: string; don: string; reto: string }[] = [
  { // 0 El Loco
    descripcion: 'El Loco es el comienzo sin mapa: la curiosidad de quien se atreve a dar el primer paso sin tener todas las respuestas. Esta carta habla de espontaneidad, de ligereza y de confiar en el camino mientras se recorre.',
    don: 'Frescura y valentía para empezar de nuevo.',
    reto: 'Mirar dónde pisas sin perder la ligereza.',
  },
  { // 1 El Mago
    descripcion: 'El Mago une lo que hay arriba y lo que hay abajo: tiene recursos, ideas y la capacidad de convertirlos en algo concreto. Esta carta habla de iniciativa, de comunicación y de usar bien el talento propio.',
    don: 'Iniciativa y habilidad para dar forma a una idea.',
    reto: 'Poner tu talento al servicio de algo y no solo del efecto.',
  },
  { // 2 La Sacerdotisa
    descripcion: 'La Sacerdotisa guarda silencio porque escucha. Representa la intuición, lo que se sabe sin poder explicarlo del todo y el valor de la vida interior. Es una carta de observación, de sueños y de misterios que no hace falta resolver.',
    don: 'Intuición fina y capacidad de escuchar lo que no se dice.',
    reto: 'Salir de tu mundo interior para compartir lo que sabes.',
  },
  { // 3 La Emperatriz
    descripcion: 'La Emperatriz es la abundancia que nace del cuidado: la creatividad, los sentidos, la naturaleza y el gusto por nutrir lo que se ama. Esta carta habla de calidez, de belleza y de dar a cada cosa el tiempo que necesita para crecer.',
    don: 'Calidez, sensibilidad y talento para hacer crecer lo que cuidas.',
    reto: 'Cuidarte a ti con el mismo mimo con que cuidas a los demás.',
  },
  { // 4 El Emperador
    descripcion: 'El Emperador pone orden: crea estructura, marca límites y protege lo que construye. Esta carta habla de liderazgo, de responsabilidad y de la serenidad que da tener unas bases sólidas.',
    don: 'Constancia, criterio y capacidad para sostener un proyecto.',
    reto: 'Aflojar el control para que quepa lo imprevisto.',
  },
  { // 5 El Sumo Sacerdote
    descripcion: 'El Sumo Sacerdote es el puente entre la tradición y la persona: el maestro, el consejo y el sentido de pertenecer a algo mayor. Esta carta habla de aprender, de enseñar y de buscar valores en los que apoyarse.',
    don: 'Capacidad de enseñar, aconsejar y transmitir lo aprendido.',
    reto: 'Cuestionar lo heredado para quedarte solo con lo que te sirve.',
  },
  { // 6 Los Amantes
    descripcion: 'Los Amantes hablan de vínculos y de elecciones: decidir con el corazón y con la cabeza a la vez, y ser coherente con lo que uno valora. Esta carta habla de unión, de honestidad en las relaciones y de decisiones que reflejan quién eres.',
    don: 'Facilidad para conectar y para ver lo que de verdad importa.',
    reto: 'Elegir desde tus valores sin esperar a que otros elijan por ti.',
  },
  { // 7 El Carro
    descripcion: 'El Carro avanza por la voluntad de quien lo conduce. Representa el empuje, la disciplina y la capacidad de dirigir fuerzas distintas hacia una misma meta. Esta carta habla de determinación y de seguir adelante con la mirada puesta en el destino.',
    don: 'Determinación y enfoque para llegar a lo que te propones.',
    reto: 'Parar a descansar y revisar el rumbo cuando haga falta.',
  },
  { // 8 La Fuerza
    descripcion: 'La Fuerza no empuja: acompaña. Es el coraje sereno de quien trata con ternura lo que más teme, la paciencia que convierte el impulso en bondad. Esta carta habla de valentía interior, de compasión y de dominio de uno mismo.',
    don: 'Paciencia, ternura y una valentía que no necesita ruido.',
    reto: 'Reconocer tu vulnerabilidad sin sentir que te debilita.',
  },
  { // 9 El Ermitaño
    descripcion: 'El Ermitaño sube a la montaña con una linterna para ver con claridad. Representa la búsqueda interior, la prudencia y la sabiduría que se gana con tiempo y silencio. Esta carta habla de profundidad, de soledad elegida y de guía discreta.',
    don: 'Profundidad, criterio propio y una mirada reflexiva.',
    reto: 'Volver con los demás y compartir lo que has descubierto.',
  },
  { // 10 La Rueda de la Fortuna
    descripcion: 'La Rueda gira y recuerda que todo es ciclo: lo que sube baja, y lo que baja vuelve a subir. Esta carta habla de cambio, de oportunidad y de la capacidad de adaptarte a lo que no depende de ti.',
    don: 'Adaptabilidad y buen ojo para reconocer el momento de cada cosa.',
    reto: 'Soltar la idea de controlarlo todo y confiar en el ritmo de los ciclos.',
  },
  { // 11 La Justicia
    descripcion: 'La Justicia sostiene una balanza: busca la verdad, la equidad y la coherencia entre lo que se hace y lo que se dice. Esta carta habla de responsabilidad, de actuar con integridad y de asumir las consecuencias de las propias decisiones.',
    don: 'Sentido de la equidad, honestidad y claridad al decidir.',
    reto: 'Ser justo contigo mismo, no solo con los demás.',
  },
  { // 12 El Colgado
    descripcion: 'El Colgado ve el mundo del revés y por eso lo ve distinto. Representa la pausa elegida, la entrega y la sabiduría de cambiar de perspectiva. Esta carta habla de paciencia, de soltar y de encontrar sentido en lo que parece detenido.',
    don: 'Originalidad y capacidad de ver lo que otros no ven.',
    reto: 'Distinguir entre esperar con sentido y quedarte parado por miedo.',
  },
  { // 13 La Muerte
    descripcion: 'La Muerte no anuncia un final: habla de transformación. Representa lo que termina para que otra cosa empiece, la limpieza necesaria y el valor de dejar atrás lo que ya no encaja. Esta carta habla de renovación y de ciclos que se cierran.',
    don: 'Capacidad de renovarte y de acompañar los cambios profundos.',
    reto: 'Dejar ir lo viejo sin quedarte aferrado a lo conocido.',
  },
  { // 14 La Templanza
    descripcion: 'La Templanza mezcla los dos líquidos sin perder una gota: es el arte de equilibrar, de integrar los opuestos y de encontrar la medida justa. Esta carta habla de paciencia, de armonía y de avanzar sin prisa.',
    don: 'Serenidad, armonía y facilidad para mediar.',
    reto: 'Atreverte a tomar partido cuando la calma no basta.',
  },
  { // 15 El Diablo
    descripcion: 'El Diablo muestra las cadenas y deja ver que están sueltas. Representa los apegos, los deseos y lo que más pesa, y también la fuerza que hay al mirarlo de frente. Esta carta habla de la sombra, del placer y de la libertad que se gana al comprenderse.',
    don: 'Magnetismo, intensidad y lucidez para mirar tu propia sombra.',
    reto: 'Ver qué hábitos o vínculos te atan y elegir cuáles quieres seguir sosteniendo.',
  },
  { // 16 La Torre
    descripcion: 'La Torre cae cuando sus cimientos ya no sostienen. Representa las sacudidas que dejan al descubierto lo que no era verdad y abren espacio para algo más auténtico. Esta carta habla de despertar, de liberación y de reconstruirse sobre bases reales.',
    don: 'Franqueza y capacidad de reconstruirte tras los cambios bruscos.',
    reto: 'Revisar a tiempo lo que no se sostiene, antes de que se caiga solo.',
  },
  { // 17 La Estrella
    descripcion: 'La Estrella aparece cuando la tormenta ya pasó: es la esperanza serena, la inspiración y la confianza en que hay cosas que se renuevan. Esta carta habla de generosidad, de calma y de una luz que no se impone.',
    don: 'Esperanza, sensibilidad y una confianza que contagia.',
    reto: 'Dar un paso concreto con lo que imaginas, además de soñarlo.',
  },
  { // 18 La Luna
    descripcion: 'La Luna ilumina a medias y todo se vuelve ambiguo: sueños, emociones y miedos que no siempre se dejan nombrar. Representa la imaginación, la intuición y el mundo subterráneo del inconsciente. Esta carta habla de sensibilidad y de aprender a caminar entre sombras.',
    don: 'Imaginación rica, empatía y una sensibilidad muy despierta.',
    reto: 'Separar lo que sientes de lo que temes, sobre todo en la oscuridad.',
  },
  { // 19 El Sol
    descripcion: 'El Sol lo ilumina todo y no esconde nada: alegría, claridad y vitalidad compartida. Representa la sencillez, el entusiasmo y el disfrute de estar vivo. Esta carta habla de confianza, de calidez y de la fuerza de ser uno mismo.',
    don: 'Optimismo, calidez y una energía que ilumina a los demás.',
    reto: 'Permitirte también los días grises sin forzar la alegría.',
  },
  { // 20 El Juicio
    descripcion: 'El Juicio es la llamada que despierta: una voz que invita a levantarse y a asumir lo vivido. Representa la reflexión, el perdón y la vocación. Esta carta habla de revisar la propia historia y de responder a lo que de verdad te llama.',
    don: 'Capacidad de renacer y de reconciliarte con tu historia.',
    reto: 'Perdonarte lo vivido en lugar de juzgarte por ello.',
  },
  { // 21 El Mundo
    descripcion: 'El Mundo es la danza de quien ha completado un ciclo: integración, plenitud y sensación de pertenecer. Representa la meta lograda y, a la vez, el umbral del siguiente viaje. Esta carta habla de realización, de visión amplia y de cerrar etapas con gratitud.',
    don: 'Visión amplia, sentido de cierre y capacidad de integrarlo todo.',
    reto: 'Disfrutar de lo logrado sin dejar de estar abierto a lo nuevo.',
  },
]

/** Un nombre de carta convertido en trozo de dirección: «La Rueda de la Fortuna» → «la-rueda-de-la-fortuna» */
export function slugDeNombre(nombre: string): string {
  return nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export const ARCANOS: readonly Arcano[] = ARCANOS_MAYORES.map((a, i) => ({
  indice: i,
  nombre: a.nombre,
  numero: a.numero,
  keywords: a.keywords,
  slug: slugDeNombre(a.nombre),
  imagen: `/tarot/m/${IMAGENES[i]}.webp`,
  ...TEXTOS[i],
}))

export const buscarArcano = (slug: string | undefined): Arcano | undefined => ARCANOS.find(a => a.slug === slug)
export const rutaDeArcano = (a: Pick<Arcano, 'slug'>) => `${RUTA_ARCANO}/${a.slug}`

// ── Cálculo ──────────────────────────────────────────────────

export interface Calculo {
  /** El arcano de la personalidad (el primer resultado de 1 a 22) */
  principal: Arcano
  /** El arcano del alma (el resultado de una sola cifra); es el mismo si la personalidad ya es de una cifra */
  alma: Arcano
  /** Las cifras de la fecha (AAAAMMDD) en orden. */
  cifras: number[]
  /** Las sumas sucesivas, de la suma de todas las cifras hasta el resultado de una sola cifra (ej. [34, 7] o [29, 11, 2]). */
  cadena: number[]
}

const sumaCifras = (n: number) => String(n).split('').reduce((a, d) => a + Number(d), 0)

/** El número de 1 a 22 al que corresponde una carta: el 22 es El Loco (posición 0). */
export const arcanoDeNumero = (n: number): Arcano => ARCANOS[n === 22 ? 0 : n]

/** `fecha` es AAAA-MM-DD. Devuelve null si no tiene ese formato. */
export function calcularArcano(fecha: string): Calculo | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null
  const cifras = fecha.replace(/-/g, '').split('').map(Number)
  const suma = cifras.reduce((a, b) => a + b, 0)
  if (suma === 0) return null
  const cadena = [suma]
  while (cadena[cadena.length - 1] > 9) cadena.push(sumaCifras(cadena[cadena.length - 1]))
  const primero = cadena.find(n => n <= 22) ?? cadena[cadena.length - 1]
  return { principal: arcanoDeNumero(primero), alma: arcanoDeNumero(cadena[cadena.length - 1]), cifras, cadena }
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_ARCANO: Pagina = {
  titulo: 'Tu arcano de nacimiento: calcúlalo con tu fecha',
  descripcion: 'Calcula tu arcano de nacimiento con tu fecha de nacimiento: la carta del tarot de tu personalidad y la de tu alma, con su significado. Gratis y en tu navegador.',
}

export const seoDeArcano = (a: Arcano): Pagina => ({
  titulo: 'Arcano de nacimiento: {0}, significado',
  descripcion: 'Arcano de nacimiento {0}: qué significa esta carta del tarot, su don y su reto, y cómo se calcula con tu fecha de nacimiento.',
  vars: [a.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y los 22 arcanos */
export function rutasArcano(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_ARCANO, pagina: SEO_ARCANO }, ...ARCANOS.map(a => ({ ruta: rutaDeArcano(a), pagina: seoDeArcano(a) }))]
}
