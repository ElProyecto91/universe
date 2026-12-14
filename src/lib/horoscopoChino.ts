// src/lib/horoscopoChino.ts
// ============================================================
// Semitua — Horóscopo chino: textos, rutas y SEO
//
// Todo lo que se calcula (año nuevo lunar, animal, elemento, relaciones entre animales) vive en
// src/lib/calendarioChino.ts y está verificado. Aquí solo van los textos de reflexión: la tradición china
// compara el animal de cada persona con el del año (el «Tai Sui») y los dos elementos. Son lecturas
// simbólicas y se presentan así: nunca como predicción.
// ============================================================

import type { Pagina } from './seoPaginas'
import {
  ANIMALES, CARACTERES_ANIMAL, SLUG_ANIMAL, animalDeSlug,
  type Animal, type ElementoChino, type RelacionElemental, type TipoRelacion,
} from './calendarioChino'

export const RUTA_CHINO = '/horoscopo-chino'
export const rutaDeAnimal = (a: Animal) => `${RUTA_CHINO}/${SLUG_ANIMAL[a]}`

/** Primer y último año de nacimiento que cubre la herramienta (el cálculo está verificado en este rango). */
export const ANIO_MIN = 1900
export const ANIO_MAX = 2099

export interface FichaAnimal {
  animal: Animal
  caracter: string
  /** Cómo se suele describir a las personas de este animal */
  rasgos: string
  /** Qué invita a hacer su año */
  anio: string
}

const RASGOS: Record<Animal, string> = {
  Rata: 'Ingenio, rapidez para leer las situaciones y olfato para encontrar oportunidades donde otros ven problemas. Se mueve bien entre la gente y valora la seguridad. Su reto es no dispersarse en el cálculo y dejar que alguien entre de verdad.',
  Buey: 'Constancia, fiabilidad y capacidad de trabajo. Avanza paso a paso y cumple lo que promete. Valora la estabilidad, la familia y los compromisos largos. Su reto es la terquedad: cambiar de rumbo a tiempo no es rendirse.',
  Tigre: 'Valentía, magnetismo y ganas de vivir con intensidad. Defiende lo que cree y no teme empezar de cero. Su reto es la impulsividad y aprender a pedir ayuda.',
  Conejo: 'Amabilidad, sensibilidad al ambiente y buen gusto. Busca la armonía, evita el conflicto y cuida con facilidad de los demás. Su reto es no callarse lo que necesita solo por mantener la paz.',
  Dragón: 'Carisma, ambición y energía para liderar. Atraen los proyectos grandes y su entusiasmo contagia a quien tiene cerca. Su reto es escuchar tanto como se habla y no cargar con todo en solitario.',
  Serpiente: 'Reserva, intuición y reflexión. Observa antes de actuar y tiene olfato para lo que no se dice. Su reto es confiar y compartir lo que siente en lugar de analizarlo en silencio.',
  Caballo: 'Libertad, energía y sociabilidad. Necesita movimiento, aire y proyectos que ilusionen; la rutina pesa. Su reto es la constancia: terminar lo empezado cuando se acaba la novedad.',
  Cabra: 'Creatividad, amabilidad y sensibilidad artística. Se lleva bien con la gente y aporta calma a su entorno. Su reto es decidir sin depender tanto de la aprobación ajena y no evitar lo que incomoda.',
  Mono: 'Agilidad mental, curiosidad y sentido del humor. Aprende rápido, se adapta y resuelve con ingenio. Su reto es la inquietud: profundizar en lo que importa en lugar de saltar a lo siguiente.',
  Gallo: 'Meticulosidad, honestidad y gran sentido del orden. Cuida los detalles y dice lo que piensa. Su reto es suavizar la autoexigencia y aprender a descansar.',
  Perro: 'Lealtad, sentido de la justicia e instinto protector. Se entrega a las personas y a las causas en las que cree, y nota enseguida cuando algo no es sincero. Su reto es la desconfianza y la preocupación excesiva.',
  Cerdo: 'Generosidad, calidez y disfrute. Valora los placeres sencillos, la amistad y la sinceridad. Su reto es no darse tanto que se descuide el propio bienestar, y poner límites a quien se aprovecha.',
}

const TEMA_ANIO: Record<Animal, string> = {
  Rata: 'Un año para empezar, moverse con agilidad y aprovechar ideas nuevas. Invita a ser práctico y a cuidar los recursos.',
  Buey: 'Un año para construir despacio y sobre una base firme. Invita a la constancia, al trabajo bien hecho y a no forzar los ritmos.',
  Tigre: 'Un año de energía, cambios y decisiones valientes. Invita a actuar con convicción y a vigilar los impulsos.',
  Conejo: 'Un año de calma, diplomacia y cuidado de los vínculos. Invita a la prudencia, al hogar y a lo bello.',
  Dragón: 'Un año de visibilidad y de proyectos grandes. Invita a liderar con generosidad y a medir las expectativas.',
  Serpiente: 'Un año de reflexión, estudio y mirada hacia dentro. Invita a profundizar y a elegir con calma.',
  Caballo: 'Un año de movimiento, viajes y ganas de libertad. Invita a lanzarse sin perder el rumbo.',
  Cabra: 'Un año de suavidad, creatividad y cuidado. Invita a escuchar al cuerpo, cultivar lo que se ama y pedir apoyo.',
  Mono: 'Un año de ingenio, cambios rápidos y aprendizaje. Invita a la flexibilidad y a mantener el foco.',
  Gallo: 'Un año de orden, de pulir detalles y de decir las cosas claras. Invita a la disciplina sin perder la ternura.',
  Perro: 'Un año de lealtad, justicia y cuidado de los tuyos. Invita a la honestidad y a soltar la preocupación.',
  Cerdo: 'Un año de abundancia sencilla, de disfrute y de cerrar ciclos. Invita a la generosidad con medida.',
}

export const FICHAS: FichaAnimal[] = ANIMALES.map((animal, i) => ({ animal, caracter: CARACTERES_ANIMAL[i], rasgos: RASGOS[animal], anio: TEMA_ANIO[animal] }))
export const fichaDe = (a: Animal): FichaAnimal => FICHAS[ANIMALES.indexOf(a)]

export const TEMA_ELEMENTO: Record<ElementoChino, string> = {
  Madera: 'La Madera trae crecimiento, planes que echan raíces, creatividad y flexibilidad.',
  Fuego: 'El Fuego trae intensidad, pasión y ganas de visibilidad; conviene canalizar bien la energía.',
  Tierra: 'La Tierra trae estabilidad, cuidado y ganas de consolidar lo que ya existe.',
  Metal: 'El Metal trae claridad, orden y decisiones firmes, y ayuda a soltar lo que sobra.',
  Agua: 'El Agua trae intuición, adaptación y comunicación, y pide mirar en profundidad.',
}

// ── Relación del animal de la persona con el del año ─────────

export interface TextoRelacion { titulo: string; texto: string }

export const TEXTO_RELACION: Record<TipoRelacion | 'ninguna', TextoRelacion> = {
  mismo: {
    titulo: 'Es el año de tu animal',
    texto: 'La tradición lo llama «año de cara al Tai Sui» y lo vive como un tiempo de cambios y de más exposición. En clave de reflexión, es buen momento para revisar quién eres y qué quieres sostener; muchas personas lo marcan con un detalle simbólico, como llevar algo rojo.',
  },
  choque: {
    titulo: 'Tu animal y el del año se enfrentan',
    texto: 'En el círculo de los doce animales estáis en lados opuestos. La tradición lo asocia con movimiento, imprevistos y cambios de rumbo. En clave de reflexión, conviene dejar margen en los planes, hacer pausas y no decidir en caliente.',
  },
  'armonia-seis': {
    titulo: 'Forman una pareja de armonía',
    texto: 'Tu animal y el del año son una de las seis parejas de armonía. La tradición lo ve como un año de apoyo y de buena sintonía con los demás. En clave de reflexión, es buen momento para pedir ayuda, colaborar y reforzar vínculos.',
  },
  'armonia-tres': {
    titulo: 'Comparten triángulo de afinidad',
    texto: 'Tu animal y el del año pertenecen al mismo grupo de tres afines. La tradición lo asocia con facilidad para cooperar y con proyectos que fluyen. En clave de reflexión, es buena época para sumar a otras personas en lo que te importa.',
  },
  dano: {
    titulo: 'Forman una pareja de «daño»',
    texto: 'La tradición habla aquí de roces sutiles, malentendidos o cansancio en la relación con los demás. En clave de reflexión, cuida la comunicación, aclara lo que das por supuesto y no guardes pequeños resentimientos.',
  },
  castigo: {
    titulo: 'Forman un grupo de «castigo»',
    texto: 'La tradición lo asocia con tensiones que piden paciencia y con lecciones sobre la propia exigencia. En clave de reflexión, pregúntate dónde te presionas de más o dónde repites un patrón que ya no te sirve.',
  },
  autocastigo: {
    titulo: 'Tu animal se «castiga» a sí mismo en su año',
    texto: 'Los animales cuyo año coincide con el suyo y forman autocastigo (Dragón, Caballo, Gallo y Cerdo) reciben el aviso de que la exigencia propia puede pasar factura. En clave de reflexión, sé amable contigo, descansa y delega.',
  },
  ruptura: {
    titulo: 'Forman una pareja de «ruptura»',
    texto: 'La tradición la considera la más leve de las tensiones: pequeños cambios de planes o cierres. En clave de reflexión, acepta lo que termina y deja espacio para lo nuevo.',
  },
  ninguna: {
    titulo: 'Sin relación clásica',
    texto: 'Tu animal y el del año no forman ninguna de las relaciones clásicas de armonía o de tensión. La tradición lo ve como un año sin empuje ni freno especiales: lo que ocurra depende sobre todo de tus propias decisiones.',
  },
}

export const TEXTO_ELEMENTAL: Record<RelacionElemental, TextoRelacion> = {
  igual: {
    titulo: 'Tu elemento y el del año coinciden',
    texto: 'La tradición lo lee como un refuerzo: tus rasgos se notan más, para bien y para mal. En clave de reflexión, observa qué cualidades se amplifican y cuáles conviene suavizar.',
  },
  'el-anio-te-nutre': {
    titulo: 'El elemento del año alimenta al tuyo',
    texto: 'En el ciclo de generación, el elemento del año nutre al tuyo (por ejemplo, el Agua alimenta a la Madera). La tradición lo lee como un año de apoyo y de recursos. En clave de reflexión, aprovecha lo que llega y agradécelo.',
  },
  'tu-nutres-al-anio': {
    titulo: 'Tu elemento alimenta al del año',
    texto: 'En el ciclo de generación, tu elemento nutre al del año: das más de lo que recibes. La tradición lo lee como un año de entrega. En clave de reflexión, da, pero cuida tus reservas.',
  },
  'el-anio-te-controla': {
    titulo: 'El elemento del año controla al tuyo',
    texto: 'En el ciclo de control, el elemento del año contiene al tuyo (por ejemplo, el Metal corta la Madera). La tradición lo lee como un año de presión o de límites. En clave de reflexión, pon orden, prioriza y pide apoyo.',
  },
  'controlas-al-anio': {
    titulo: 'Tu elemento controla al del año',
    texto: 'En el ciclo de control, tu elemento contiene al del año: tienes ventaja para dirigir lo que llega. La tradición lo lee como un año de iniciativa y de logros con esfuerzo. En clave de reflexión, aprovecha el impulso sin querer controlarlo todo.',
  },
}

/** Orden en que se muestran las relaciones cuando hay varias. */
export const ORDEN_RELACIONES: TipoRelacion[] = ['mismo', 'autocastigo', 'choque', 'castigo', 'dano', 'ruptura', 'armonia-seis', 'armonia-tres']

// ── Tipos de relación para las fichas de cada animal ─────────

export const ETIQUETA_AFINIDAD: Record<'armonia-seis' | 'armonia-tres', string> = {
  'armonia-seis': 'Su pareja de armonía',
  'armonia-tres': 'Su triángulo de afinidad',
}
export const ETIQUETA_TENSION: Record<'choque' | 'dano' | 'castigo' | 'ruptura', string> = {
  choque: 'Su opuesto',
  dano: 'Animal de «daño»',
  castigo: 'Animales de «castigo»',
  ruptura: 'Animal de «ruptura»',
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_INDICE_CHINO: Pagina = {
  titulo: 'Horóscopo chino: tu animal y tu año',
  descripcion: 'Descubre tu animal del zodiaco chino con el año nuevo lunar real, cómo se relaciona con el año en curso y con el que viene, y la ficha de cada uno de los doce animales.',
}

export const seoDeAnimal = (a: Animal): Pagina => ({
  titulo: '{0} en el zodiaco chino: carácter y años',
  descripcion: 'Carácter, años de nacimiento y afinidades de {0} en el zodiaco chino, y cómo se relaciona con el año en curso y con el que viene.',
  vars: [a],
})

export function rutasChino(): { ruta: string; pagina: Pagina }[] {
  return [
    { ruta: RUTA_CHINO, pagina: SEO_INDICE_CHINO },
    ...ANIMALES.map(a => ({ ruta: rutaDeAnimal(a), pagina: seoDeAnimal(a) })),
  ]
}

export { animalDeSlug }
