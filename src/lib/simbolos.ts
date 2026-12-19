// src/lib/simbolos.ts
// ============================================================
// Semitua — Diccionario universal de símbolos
// Fichas de símbolos que aparecen en muchas culturas (animales, elementos y naturaleza, objetos y formas). Cada ficha separa dos capas:
//   · «tradicion»: lo que ese símbolo ha significado en la historia y en culturas concretas (con ejemplos que se pueden comprobar);
//   · «reflexion»: una pregunta para pensar. Nunca una predicción ni un diagnóstico.
// Los significados cambian según la época y el lugar: se citan casos, no se fija «el» significado. Sin IA y sin red: los datos son
// propios y los textos son claves fijas en español (se traducen con el diccionario).
// Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import type { Pagina } from './seoPaginas'

export const RUTA_SIMBOLOS = '/simbolos'

export const CATEGORIAS = ['Animales', 'Naturaleza', 'Objetos', 'Formas'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export interface Simbolo {
  slug: string
  nombre: string
  categoria: Categoria
  icono: string
  /** Tres ideas asociadas, en una sola frase (una clave del diccionario) */
  palabras: string
  /** Historia y culturas */
  tradicion: string
  /** Una pregunta para pensar */
  reflexion: string
}

export const SIMBOLOS: readonly Simbolo[] = [
  // ── Animales ──
  {
    slug: 'serpiente', nombre: 'Serpiente', categoria: 'Animales', icono: '🐍',
    palabras: 'Renovación, transformación y sabiduría',
    tradicion: 'Muda la piel, y por eso muchas culturas la asocian con la renovación. En la Grecia antigua, la vara de Asclepio, con una serpiente enroscada, era el emblema de la medicina; en otras tradiciones aparece como guardiana o como figura temida.',
    reflexion: 'Puede invitarte a preguntarte qué piel ya te queda pequeña y qué estás listo para soltar.',
  },
  {
    slug: 'buho', nombre: 'Búho', categoria: 'Animales', icono: '🦉',
    palabras: 'Sabiduría, noche e intuición',
    tradicion: 'En la Grecia antigua el mochuelo acompañaba a Atenea, diosa de la sabiduría. En otras culturas, en cambio, se ha ligado a la noche y a los presagios, de modo que su sentido cambia mucho de un lugar a otro.',
    reflexion: 'Puede invitarte a mirar con calma lo que la oscuridad deja ver y a fiarte de lo que observas.',
  },
  {
    slug: 'lobo', nombre: 'Lobo', categoria: 'Animales', icono: '🐺',
    palabras: 'Instinto, manada y libertad',
    tradicion: 'Roma honró a la loba que amamantó a Rómulo y Remo, mientras que en la mitología nórdica Fenrir y los lobos de Odín muestran a la vez su cara temible y su lealtad.',
    reflexion: 'Puede invitarte a pensar qué te pide el instinto y qué lugar ocupan en tu vida la manada y la soledad.',
  },
  {
    slug: 'mariposa', nombre: 'Mariposa', categoria: 'Animales', icono: '🦋',
    palabras: 'Cambio, ligereza y renacer',
    tradicion: 'En griego antiguo, psique significa a la vez «mariposa» y «alma», y por eso la mariposa se ha usado durante siglos como imagen del alma y de la metamorfosis.',
    reflexion: 'Puede invitarte a mirar un cambio reciente como una etapa más de un proceso, sin prisa por terminarlo.',
  },
  {
    slug: 'cuervo', nombre: 'Cuervo', categoria: 'Animales', icono: '🐦',
    palabras: 'Mensaje, misterio e inteligencia',
    tradicion: 'Los dos cuervos de Odín, Huginn y Muninn («pensamiento» y «memoria»), le traían noticias del mundo. En otras tradiciones se le ha tenido por mensajero entre mundos y también por ave de mal agüero.',
    reflexion: 'Puede invitarte a prestar atención a lo que recuerdas y a lo que piensas antes de decidir.',
  },
  {
    slug: 'gato', nombre: 'Gato', categoria: 'Animales', icono: '🐈',
    palabras: 'Independencia, misterio y protección',
    tradicion: 'En el Antiguo Egipto la diosa Bastet se representaba con cabeza de gata y se asociaba con el hogar y la protección. En la Europa medieval, en cambio, el gato llegó a mirarse con recelo.',
    reflexion: 'Puede invitarte a pensar cuánta independencia necesitas y cómo cuidas tu propio espacio.',
  },
  {
    slug: 'aguila', nombre: 'Águila', categoria: 'Animales', icono: '🦅',
    palabras: 'Perspectiva, fuerza y libertad',
    tradicion: 'Fue emblema de poder en Roma, y en varias culturas indígenas de América del Norte sus plumas se honran como signo de respeto. Su vista aguda la convirtió en imagen de la visión amplia.',
    reflexion: 'Puede invitarte a subir un poco para ver tu situación desde más lejos.',
  },
  {
    slug: 'tortuga', nombre: 'Tortuga', categoria: 'Animales', icono: '🐢',
    palabras: 'Paciencia, longevidad y hogar',
    tradicion: 'En varias mitologías, como la china y la de algunos pueblos indígenas de América del Norte, la tierra descansa sobre el caparazón de una tortuga gigante. Su lentitud se asocia con la paciencia.',
    reflexion: 'Puede invitarte a preguntarte qué ganarías si fueras más despacio.',
  },
  {
    slug: 'abeja', nombre: 'Abeja', categoria: 'Animales', icono: '🐝',
    palabras: 'Comunidad, trabajo y dulzura',
    tradicion: 'En el Antiguo Egipto fue emblema del Bajo Egipto, y en la Grecia antigua se asociaba con las sacerdotisas y con la miel. En muchas tradiciones simboliza el trabajo en comunidad.',
    reflexion: 'Puede invitarte a pensar qué parte de tu trabajo te gustaría compartir y qué dulzura merece más atención.',
  },
  // ── Naturaleza ──
  {
    slug: 'arbol', nombre: 'Árbol', categoria: 'Naturaleza', icono: '🌳',
    palabras: 'Raíces, crecimiento y conexión',
    tradicion: 'Casi todas las culturas tienen un árbol sagrado: el Yggdrasil nórdico une los mundos, bajo el árbol de Bodhi se dice que Buda alcanzó la iluminación y el roble fue venerado por los celtas.',
    reflexion: 'Puede invitarte a pensar qué te sostiene, tus raíces, y hacia dónde quieres crecer.',
  },
  {
    slug: 'sol', nombre: 'Sol', categoria: 'Naturaleza', icono: '☀️',
    palabras: 'Vida, claridad y energía',
    tradicion: 'Es un símbolo central en el Antiguo Egipto (Ra), entre los incas (Inti) y en Japón (Amaterasu), casi siempre ligado a la vida, al orden y a la autoridad.',
    reflexion: 'Puede invitarte a pensar qué te da luz y energía, y a quién se la das tú.',
  },
  {
    slug: 'luna', nombre: 'Luna', categoria: 'Naturaleza', icono: '🌙',
    palabras: 'Ciclos, intuición y reflejo',
    tradicion: 'Sus fases han servido de calendario en muchas culturas y se asocia con diosas como Selene, Diana o Chang\'e. Su luz es un reflejo de la del Sol, y de ahí viene la imagen de la intuición.',
    reflexion: 'Puede invitarte a mirar tus propios ciclos con la paciencia con que la Luna cambia de fase.',
  },
  {
    slug: 'agua', nombre: 'Agua', categoria: 'Naturaleza', icono: '💧',
    palabras: 'Pureza, emoción y flujo',
    tradicion: 'Aparece en rituales de purificación como el bautismo, las abluciones del islam o el baño en el Ganges, y en muchas tradiciones es imagen de la emoción y de lo que fluye.',
    reflexion: 'Puede invitarte a notar qué emociones estás conteniendo y cuáles dejas fluir.',
  },
  {
    slug: 'fuego', nombre: 'Fuego', categoria: 'Naturaleza', icono: '🔥',
    palabras: 'Transformación, calor y luz',
    tradicion: 'En la mitología griega, Prometeo roba el fuego a los dioses; en el zoroastrismo es un símbolo de pureza y de luz, y en muchas culturas la vida del hogar giraba alrededor de la hoguera.',
    reflexion: 'Puede invitarte a pensar qué te gustaría mantener encendido y qué puedes dejar atrás.',
  },
  {
    slug: 'montana', nombre: 'Montaña', categoria: 'Naturaleza', icono: '⛰️',
    palabras: 'Ascenso, firmeza y lo sagrado',
    tradicion: 'Se ha visto como puente entre la tierra y el cielo: el Olimpo para los griegos, el Sinaí en la Biblia o el monte Kailash para hinduistas y budistas.',
    reflexion: 'Puede invitarte a pensar qué cima te importa y en qué punto de la subida estás.',
  },
  {
    slug: 'loto', nombre: 'Loto', categoria: 'Naturaleza', icono: '🪷',
    palabras: 'Pureza, nacimiento y despertar',
    tradicion: 'Nace del barro y se abre limpio sobre el agua, por eso en el budismo y en el hinduismo es imagen del despertar. En el Antiguo Egipto se ligaba al sol que renace cada mañana.',
    reflexion: 'Puede invitarte a pensar en lo que ha crecido en ti a partir de una etapa difícil.',
  },
  {
    slug: 'rosa', nombre: 'Rosa', categoria: 'Naturaleza', icono: '🌹',
    palabras: 'Amor, belleza y secreto',
    tradicion: 'En Occidente es la flor del amor y se ha asociado con Afrodita y con la Virgen María. La expresión «sub rosa» viene de la Roma antigua y alude al secreto, y sus espinas la ligan a la belleza que también hiere.',
    reflexion: 'Puede invitarte a pensar qué belleza cuidas en tu vida y qué límites pones para protegerla.',
  },
  // ── Objetos ──
  {
    slug: 'llave', nombre: 'Llave', categoria: 'Objetos', icono: '🗝️',
    palabras: 'Acceso, secreto y libertad',
    tradicion: 'Abre y cierra: en la Grecia antigua Hécate se representaba con llaves, y en la tradición cristiana san Pedro guarda las llaves del cielo. En muchas culturas simboliza el acceso a lo oculto.',
    reflexion: 'Puede invitarte a preguntarte qué puerta quieres abrir y qué te falta para hacerlo.',
  },
  {
    slug: 'espejo', nombre: 'Espejo', categoria: 'Objetos', icono: '🪞',
    palabras: 'Reflejo, verdad y límite',
    tradicion: 'Los espejos de metal y de obsidiana se usaron en rituales de muchas culturas. En el mito, Narciso se pierde mirando su reflejo y Perseo usa un escudo pulido para no mirar de frente a Medusa.',
    reflexion: 'Puede invitarte a mirarte con honestidad y con ternura a la vez.',
  },
  {
    slug: 'espada', nombre: 'Espada', categoria: 'Objetos', icono: '🗡️',
    palabras: 'Decisión, justicia y corte',
    tradicion: 'Es imagen de la decisión que corta y de la justicia: Excalibur en las leyendas artúricas, la espada de la Justicia en las alegorías europeas y las espadas rituales de muchas culturas.',
    reflexion: 'Puede invitarte a pensar qué decisión pendiente necesita más claridad que fuerza.',
  },
  {
    slug: 'corona', nombre: 'Corona', categoria: 'Objetos', icono: '👑',
    palabras: 'Autoridad, logro y responsabilidad',
    tradicion: 'Ha marcado el poder real y también el triunfo: la corona de laurel premiaba a los vencedores en Grecia y en Roma, y la corona de espinas es una imagen central del cristianismo.',
    reflexion: 'Puede invitarte a pensar qué responsabilidades has asumido y cuáles te pesan sin ser tuyas.',
  },
  {
    slug: 'puente', nombre: 'Puente', categoria: 'Objetos', icono: '🌉',
    palabras: 'Paso, unión y transición',
    tradicion: 'Une dos orillas y por eso marca el tránsito: en la mitología nórdica el puente Bifröst une la Tierra con el hogar de los dioses, y en el zoroastrismo el puente Chinvat es el que cruzan las almas tras la muerte.',
    reflexion: 'Puede invitarte a pensar qué orilla estás dejando y a cuál te acercas.',
  },
  {
    slug: 'caracol', nombre: 'Caracol', categoria: 'Animales', icono: '🐌',
    palabras: 'Hogar, ritmo y paciencia',
    tradicion: 'Lleva la casa a cuestas y su concha forma una espiral, y por eso se asocia con el hogar, la lentitud y los ciclos. En la Mesoamérica prehispánica la concha de caracol se vinculaba con la Luna y con el nacimiento.',
    reflexion: 'Puede invitarte a pensar qué te hace sentir en casa allí donde estés.',
  },
  // ── Formas ──
  {
    slug: 'circulo', nombre: 'Círculo', categoria: 'Formas', icono: '⭕',
    palabras: 'Totalidad, ciclo y protección',
    tradicion: 'No tiene principio ni fin, y por eso representa la totalidad y el ciclo. Aparece en los círculos de piedra, en los mandalas, en el yin-yang y en los círculos de protección de muchas tradiciones.',
    reflexion: 'Puede invitarte a pensar qué ciclo estás cerrando y cuál empieza.',
  },
  {
    slug: 'espiral', nombre: 'Espiral', categoria: 'Formas', icono: '🌀',
    palabras: 'Evolución, ciclo y camino',
    tradicion: 'Aparece en el arte de culturas muy distantes, desde los petroglifos y las tumbas neolíticas como Newgrange hasta los koru maoríes. Se interpreta como un camino que vuelve sin repetirse.',
    reflexion: 'Puede invitarte a pensar que volver a un tema no es retroceder, sino pasar a otro nivel.',
  },
  {
    slug: 'cruz', nombre: 'Cruz', categoria: 'Formas', icono: '✚',
    palabras: 'Encuentro, orientación y centro',
    tradicion: 'Es anterior al cristianismo: la cruz ansada egipcia (anj) simbolizaba la vida, la cruz solar aparece en la prehistoria y sus cuatro brazos se han asociado con las direcciones y los elementos.',
    reflexion: 'Puede invitarte a pensar qué cruces de caminos tienes por delante y hacia dónde quieres ir.',
  },
  {
    slug: 'ouroboros', nombre: 'Ouroboros', categoria: 'Formas', icono: '♾️',
    palabras: 'Ciclo, eternidad y renovación',
    tradicion: 'Una serpiente que se muerde la cola aparece en el Antiguo Egipto y en la alquimia, donde simbolizaba el ciclo eterno y la unidad de todo.',
    reflexion: 'Puede invitarte a pensar qué ciclos se repiten en tu vida y cuáles puedes cambiar.',
  },
  {
    slug: 'ojo', nombre: 'Ojo', categoria: 'Formas', icono: '👁️',
    palabras: 'Protección, atención y mirada',
    tradicion: 'El ojo de Horus egipcio simbolizaba protección y sanación. En Oriente Próximo y en el Mediterráneo, el ojo turco o nazar se usa como amuleto frente a la mirada envidiosa.',
    reflexion: 'Puede invitarte a pensar a qué prestas atención y qué miradas dejas pasar.',
  },
  {
    slug: 'laberinto', nombre: 'Laberinto', categoria: 'Formas', icono: '🧭',
    palabras: 'Camino, búsqueda y centro',
    tradicion: 'El de Cnosos, con el Minotauro, es el más famoso. En catedrales medievales como la de Chartres se recorría a pie como un camino de recogimiento hacia un centro.',
    reflexion: 'Puede invitarte a pensar que recorrer un laberinto no es perderse, sino llegar al centro por un camino que gira.',
  },
  {
    slug: 'mandala', nombre: 'Mandala', categoria: 'Formas', icono: '🌸',
    palabras: 'Centro, totalidad y atención',
    tradicion: 'En el budismo tibetano se hacen con arena de colores como práctica de atención y se deshacen al terminar. En la psicología de Jung aparecen como imagen espontánea del centro de la persona.',
    reflexion: 'Puede invitarte a dedicar un rato a dibujar o colorear con atención, sin buscar un resultado.',
  },
  {
    slug: 'arbol-de-la-vida', nombre: 'Árbol de la vida', categoria: 'Formas', icono: '🌿',
    palabras: 'Conexión, raíces y ciclo',
    tradicion: 'Aparece en tradiciones tan distintas como la cábala, con sus diez sefirot, la mitología nórdica y el arte celta o anatolio, casi siempre como imagen de lo que une el cielo y la tierra.',
    reflexion: 'Puede invitarte a pensar qué te une con tu familia, tu comunidad y tu entorno.',
  },
]

export const TEXTO_NOTA = 'Los significados de un símbolo cambian según la cultura y la época. Aquí tienes ejemplos de la historia y una pregunta para pensar, no una definición cerrada ni una predicción.'

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const rutaDe = (s: Simbolo) => `${RUTA_SIMBOLOS}/${s.slug}`

export function simboloPorSlug(slug: string | undefined): Simbolo | null {
  return SIMBOLOS.find(s => s.slug === slug) ?? null
}

/** Símbolos de una categoría, o todos si no hay filtro */
export const porCategoria = (c: Categoria | null) => (c ? SIMBOLOS.filter(s => s.categoria === c) : [...SIMBOLOS])

/**
 * Busca por nombre, ideas asociadas y categoría, sin tildes ni mayúsculas. `textos` permite pasar los textos ya traducidos al idioma
 * elegido (nombre y palabras) para que la persona busque en su idioma; sin él se busca en español.
 */
export function buscar(consulta: string, categoria: Categoria | null = null, textos?: (clave: string) => string): Simbolo[] {
  const q = quitarTildes(consulta.trim())
  const base = porCategoria(categoria)
  if (!q) return base
  const tr = textos ?? ((x: string) => x)
  return base.filter(s => {
    const campos = [s.nombre, s.palabras, s.categoria, tr(s.nombre), tr(s.palabras), tr(s.categoria)]
    return campos.some(c => quitarTildes(c).includes(q))
  })
}

/** Otros símbolos de la misma categoría (para enlazar desde una ficha), empezando por el siguiente en la lista */
export function relacionados(s: Simbolo, cuantos = 4): Simbolo[] {
  const misma = SIMBOLOS.filter(x => x.categoria === s.categoria && x.slug !== s.slug)
  const i = SIMBOLOS.filter(x => x.categoria === s.categoria).findIndex(x => x.slug === s.slug)
  return [...misma.slice(i), ...misma.slice(0, i)].slice(0, cuantos)
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_SIMBOLOS: Pagina = {
  titulo: 'Diccionario de símbolos: animales, objetos y formas',
  descripcion: 'Qué han significado la serpiente, el árbol, el espejo o la espiral en distintas culturas. Historia, tradición y una pregunta para reflexionar en cada ficha. Gratis.',
}

export const seoDeSimbolo = (s: Simbolo): Pagina => ({
  titulo: '{0}: significado simbólico y cultural',
  descripcion: 'Qué ha significado {0} en distintas culturas y qué invita a pensar como símbolo: historia, tradición y reflexión personal. Gratis y sin registrarte.',
  vars: [s.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): el buscador y una ficha por símbolo */
export function rutasSimbolos(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_SIMBOLOS, pagina: SEO_SIMBOLOS }, ...SIMBOLOS.map(s => ({ ruta: rutaDe(s), pagina: seoDeSimbolo(s) }))]
}
