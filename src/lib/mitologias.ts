// src/lib/mitologias.ts
// ============================================================
// Semitua — Atlas de mitologías
// Fichas de figuras de cuatro tradiciones (griega, nórdica, egipcia e hindú). Cada ficha separa dos capas:
//   · «relato»: lo que cuentan las fuentes de esa tradición (con el nombre de la fuente cuando se conoce);
//   · «reflexion»: una pregunta para pensar. Nunca una predicción, una creencia que adoptar ni un consejo.
// Varias de estas tradiciones siguen vivas como religión (el hinduismo): se cuentan con respeto y sin mezclarlas ni jerarquizarlas.
// Sin IA y sin red: los datos son propios y los textos son claves fijas en español (se traducen con el diccionario).
// Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import type { Pagina } from './seoPaginas'

export const RUTA_MITOLOGIAS = '/mitologias'

export const PANTEONES = ['Mitología griega', 'Mitología nórdica', 'Mitología egipcia', 'Mitología hindú'] as const
export type Panteon = (typeof PANTEONES)[number]

export interface Figura {
  slug: string
  nombre: string
  panteon: Panteon
  icono: string
  /** Tres ideas asociadas, en una sola frase (una clave del diccionario) */
  palabras: string
  /** Lo que cuentan las fuentes */
  relato: string
  /** Una pregunta para pensar */
  reflexion: string
}

export const FIGURAS: readonly Figura[] = [
  // ── Mitología griega ──
  {
    slug: 'atenea', nombre: 'Atenea', panteon: 'Mitología griega', icono: '🦉',
    palabras: 'Sabiduría, estrategia y artesanía',
    relato: 'Según Hesíodo, nació de la cabeza de Zeus. Era la diosa protectora de Atenas, que se llama así por ella: su regalo a la ciudad fue el olivo. El Partenón se levantó en su honor y el mochuelo era su ave.',
    reflexion: 'Puede invitarte a pensar cuándo te sirve más pensar con calma que actuar deprisa.',
  },
  {
    slug: 'apolo', nombre: 'Apolo', panteon: 'Mitología griega', icono: '☀️',
    palabras: 'Luz, música y profecía',
    relato: 'Dios de la luz, de la música y de la lira. Su santuario de Delfos albergaba al oráculo, donde la Pitia respondía a las consultas; en el templo se leía la máxima «conócete a ti mismo».',
    reflexion: 'Puede invitarte a pensar qué parte de ti conoces menos y cómo podrías mirarla con curiosidad.',
  },
  {
    slug: 'artemisa', nombre: 'Artemisa', panteon: 'Mitología griega', icono: '🏹',
    palabras: 'Naturaleza, independencia y Luna',
    relato: 'Hermana gemela de Apolo, era la diosa de la caza y de los animales salvajes. Su templo de Éfeso se contaba entre las siete maravillas del mundo antiguo, y con el tiempo se la asoció con la Luna.',
    reflexion: 'Puede invitarte a pensar cuánto espacio propio necesitas y cuánto tiempo pasas en contacto con la naturaleza.',
  },
  {
    slug: 'hermes', nombre: 'Hermes', panteon: 'Mitología griega', icono: '👟',
    palabras: 'Mensaje, caminos y ingenio',
    relato: 'Mensajero de los dioses y protector de viajeros y comerciantes, llevaba un bastón con dos serpientes entrelazadas, el caduceo. También guiaba a las almas hacia el mundo de los muertos.',
    reflexion: 'Puede invitarte a pensar qué mensaje te falta decir o escuchar y a quién te gustaría decírselo.',
  },
  {
    slug: 'demeter', nombre: 'Deméter', panteon: 'Mitología griega', icono: '🌾',
    palabras: 'Cosecha, madre y ciclos',
    relato: 'Diosa del grano y de la cosecha. Cuando Hades se llevó a su hija Perséfone, buscó por toda la tierra y los campos se secaron; el acuerdo final explica el paso de las estaciones. Los misterios de Eleusis la honraban.',
    reflexion: 'Puede invitarte a pensar qué época de espera estás atravesando y qué estás cultivando durante ella.',
  },
  {
    slug: 'prometeo', nombre: 'Prometeo', panteon: 'Mitología griega', icono: '🔥',
    palabras: 'Fuego, ingenio y sacrificio',
    relato: 'El titán que, según Hesíodo y Esquilo, robó el fuego a los dioses para dárselo a la humanidad. Zeus lo castigó encadenándolo a una roca. Se le ha visto como imagen del progreso y de su precio.',
    reflexion: 'Puede invitarte a pensar qué te ha costado algo valioso que has aprendido y si valió la pena.',
  },
  // ── Mitología nórdica ──
  {
    slug: 'odin', nombre: 'Odín', panteon: 'Mitología nórdica', icono: '👁️',
    palabras: 'Sabiduría, runas y sacrificio',
    relato: 'Padre de los dioses nórdicos. Según los poemas de la Edda, entregó un ojo en el pozo de Mímir a cambio de sabiduría y se colgó nueve noches del árbol del mundo para descubrir las runas. Lo acompañan dos cuervos.',
    reflexion: 'Puede invitarte a pensar qué serías capaz de dejar a un lado para aprender algo que te importa.',
  },
  {
    slug: 'thor', nombre: 'Thor', panteon: 'Mitología nórdica', icono: '⚡',
    palabras: 'Protección, trueno y fuerza',
    relato: 'Dios del trueno, protector de los dioses y de los humanos, con su martillo Mjölnir. En las leyendas se enfrenta a gigantes que amenazan el orden del mundo. Los amuletos con forma de martillo eran frecuentes en la Escandinavia vikinga.',
    reflexion: 'Puede invitarte a pensar a quién o a qué protegerías con tu fuerza y dónde basta con la calma.',
  },
  {
    slug: 'freya', nombre: 'Freya', panteon: 'Mitología nórdica', icono: '🐈',
    palabras: 'Amor, belleza y magia',
    relato: 'Diosa de los vanir ligada al amor, a la belleza y a una magia llamada seiðr. Su carro lo tiraban gatos y, según el Grímnismál, recibía a la mitad de los guerreros caídos en su salón de Fólkvangr.',
    reflexion: 'Puede invitarte a pensar qué te gusta de verdad, sin que nadie tenga que aprobarlo.',
  },
  {
    slug: 'loki', nombre: 'Loki', panteon: 'Mitología nórdica', icono: '🎭',
    palabras: 'Astucia, cambio y ambigüedad',
    relato: 'Embaucador que cambia de forma. En unos relatos ayuda a los dioses con su ingenio y en otros les causa graves problemas; en el Ragnarök aparece en el bando contrario. Su ambigüedad lo hace una figura difícil de clasificar.',
    reflexion: 'Puede invitarte a pensar qué papel tiene en tu vida el humor o la astucia, y cuándo te juegan una mala pasada.',
  },
  {
    slug: 'heimdall', nombre: 'Heimdall', panteon: 'Mitología nórdica', icono: '🌈',
    palabras: 'Vigilancia, límites y atención',
    relato: 'Vigilante de los dioses, guarda el puente Bifröst. Según la Edda, oye la hierba crecer y ve a gran distancia; con su cuerno, el Gjallarhorn, avisará del comienzo del Ragnarök.',
    reflexion: 'Puede invitarte a pensar a qué señales conviene que prestes atención antes de que sean urgentes.',
  },
  {
    slug: 'frigg', nombre: 'Frigg', panteon: 'Mitología nórdica', icono: '🧶',
    palabras: 'Hogar, destino y familia',
    relato: 'Esposa de Odín y madre de Baldr. Según la Edda, conocía el destino, pero no lo contaba. Para proteger a su hijo hizo jurar a todas las cosas que no le harían daño, aunque pasó por alto el muérdago.',
    reflexion: 'Puede invitarte a pensar qué puedes proteger y qué debes aceptar que no depende de ti.',
  },
  // ── Mitología egipcia ──
  {
    slug: 'ra', nombre: 'Ra', panteon: 'Mitología egipcia', icono: '🌅',
    palabras: 'Sol, creación y renacer',
    relato: 'Dios del sol en el Antiguo Egipto. Cruzaba el cielo de día en su barca y atravesaba el inframundo de noche para renacer cada amanecer. Muchos faraones se llamaron «hijo de Ra».',
    reflexion: 'Puede invitarte a pensar qué ha terminado en ti esta temporada y qué empieza como un nuevo amanecer.',
  },
  {
    slug: 'isis', nombre: 'Isis', panteon: 'Mitología egipcia', icono: '👑',
    palabras: 'Magia, lealtad y renacimiento',
    relato: 'Esposa de Osiris y madre de Horus. En el mito reunió las partes del cuerpo de Osiris y lo devolvió a la vida. Su culto salió de Egipto y llegó a todo el Mediterráneo, hasta la Roma imperial.',
    reflexion: 'Puede invitarte a pensar qué has reunido de nuevo después de un periodo de pérdida.',
  },
  {
    slug: 'osiris', nombre: 'Osiris', panteon: 'Mitología egipcia', icono: '🌿',
    palabras: 'Renacimiento, justicia y más allá',
    relato: 'Dios de la vegetación y señor del reino de los muertos. En su tribunal se pesaba el corazón de cada persona. Su historia de muerte y regreso se ligaba a la crecida anual del Nilo y a la renovación de la tierra.',
    reflexion: 'Puede invitarte a pensar qué ciclos de muerte y renacer reconoces en tu propia vida.',
  },
  {
    slug: 'horus', nombre: 'Horus', panteon: 'Mitología egipcia', icono: '🦅',
    palabras: 'Realeza, vista y justicia',
    relato: 'Dios con cabeza de halcón e hijo de Isis y Osiris. Disputó el trono a su tío Set y venció. El faraón en vida se consideraba un Horus, y su ojo era un amuleto de protección.',
    reflexion: 'Puede invitarte a pensar qué te gustaría mirar con más claridad y qué lugar te toca reclamar.',
  },
  {
    slug: 'anubis', nombre: 'Anubis', panteon: 'Mitología egipcia', icono: '🐕',
    palabras: 'Guía, embalsamamiento y umbral',
    relato: 'Dios con cabeza de chacal, protector de los embalsamadores y guía de las almas. En el juicio de los muertos pesaba el corazón frente a la pluma de Maat, símbolo de la verdad y el equilibrio.',
    reflexion: 'Puede invitarte a pensar qué pesa más en tu corazón hoy: lo que sientes o lo que tienes que dejar atrás.',
  },
  {
    slug: 'thot', nombre: 'Thot', panteon: 'Mitología egipcia', icono: '📜',
    palabras: 'Escritura, conocimiento y medida',
    relato: 'Dios representado como ibis o como babuino, patrón de la escritura, del cálculo y del calendario. En el juicio de los muertos anotaba el resultado de la pesada del corazón.',
    reflexion: 'Puede invitarte a pensar qué te gustaría escribir o registrar para entenderlo mejor.',
  },
  // ── Mitología hindú ──
  {
    slug: 'ganesha', nombre: 'Ganesha', panteon: 'Mitología hindú', icono: '🐘',
    palabras: 'Comienzos, obstáculos y sabiduría',
    relato: 'Hijo de Shiva y Parvati, con cabeza de elefante. En el hinduismo, tradición viva de millones de personas, se le invoca al empezar algo nuevo porque se le atribuye la capacidad de quitar obstáculos.',
    reflexion: 'Puede invitarte a pensar qué comienzo tienes pendiente y qué obstáculo es en realidad miedo.',
  },
  {
    slug: 'shiva', nombre: 'Shiva', panteon: 'Mitología hindú', icono: '🔱',
    palabras: 'Transformación, quietud y danza',
    relato: 'Una de las grandes deidades del hinduismo. Como Nataraja, el señor de la danza, baila el ciclo de creación y disolución. Se le asocia con la transformación y con la meditación.',
    reflexion: 'Puede invitarte a pensar qué debe terminar en ti para que pueda empezar algo nuevo.',
  },
  {
    slug: 'vishnu', nombre: 'Vishnu', panteon: 'Mitología hindú', icono: '🐚',
    palabras: 'Orden, conservación y equilibrio',
    relato: 'En el hinduismo es quien preserva el orden del mundo y, según la tradición, desciende en diez avatares, entre ellos Rama y Krishna, cuando el equilibrio se pierde.',
    reflexion: 'Puede invitarte a pensar qué sostiene el equilibrio de tu vida y qué cuidado necesita.',
  },
  {
    slug: 'lakshmi', nombre: 'Lakshmi', panteon: 'Mitología hindú', icono: '🌸',
    palabras: 'Prosperidad, belleza y gratitud',
    relato: 'Diosa de la prosperidad y de la belleza, se la representa sobre un loto. En el Diwali, la fiesta de las luces, se encienden lámparas para recibirla en el hogar.',
    reflexion: 'Puede invitarte a pensar qué consideras abundancia más allá del dinero y qué te despierta gratitud.',
  },
  {
    slug: 'saraswati', nombre: 'Saraswati', panteon: 'Mitología hindú', icono: '🎶',
    palabras: 'Conocimiento, música y aprendizaje',
    relato: 'Diosa del conocimiento, de las artes y de la música, suele representarse con la vīṇā, un instrumento de cuerda. En Vasant Panchami, estudiantes y artistas le ofrecen sus libros y sus instrumentos.',
    reflexion: 'Puede invitarte a pensar qué te gustaría aprender solo por el placer de aprenderlo.',
  },
  {
    slug: 'hanuman', nombre: 'Hanuman', panteon: 'Mitología hindú', icono: '🐒',
    palabras: 'Devoción, fuerza y servicio',
    relato: 'En el Ramayana es el fiel compañero de Rama y salta el océano para llegar a Lanka. En el hinduismo se le venera como modelo de devoción, de fuerza y de humildad.',
    reflexion: 'Puede invitarte a pensar a qué o a quién te gustaría entregarte con constancia, y qué fuerza descubres al hacerlo.',
  },
]

export const TEXTO_NOTA = 'Los mitos cambian según la fuente y la época, y algunos relatos siguen siendo parte de religiones vivas. Aquí tienes un resumen respetuoso y una pregunta para pensar, no una creencia que debas adoptar ni una predicción.'

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const rutaDe = (f: Figura) => `${RUTA_MITOLOGIAS}/${f.slug}`

export function figuraPorSlug(slug: string | undefined): Figura | null {
  return FIGURAS.find(f => f.slug === slug) ?? null
}

/** Figuras de un panteón, o todas si no hay filtro */
export const porPanteon = (p: Panteon | null) => (p ? FIGURAS.filter(f => f.panteon === p) : [...FIGURAS])

/**
 * Busca por nombre, ideas asociadas y panteón, sin tildes ni mayúsculas. `textos` permite pasar los textos ya traducidos al idioma
 * elegido para que la persona busque en su idioma; sin él se busca en español.
 */
export function buscar(consulta: string, panteon: Panteon | null = null, textos?: (clave: string) => string): Figura[] {
  const q = quitarTildes(consulta.trim())
  const base = porPanteon(panteon)
  if (!q) return base
  const tr = textos ?? ((x: string) => x)
  return base.filter(f => {
    const campos = [f.nombre, f.palabras, f.panteon, tr(f.nombre), tr(f.palabras), tr(f.panteon)]
    return campos.some(c => quitarTildes(c).includes(q))
  })
}

/** Otras figuras del mismo panteón (para enlazar desde una ficha), empezando por la siguiente en la lista */
export function relacionadas(f: Figura, cuantas = 4): Figura[] {
  const mismo = FIGURAS.filter(x => x.panteon === f.panteon && x.slug !== f.slug)
  const i = FIGURAS.filter(x => x.panteon === f.panteon).findIndex(x => x.slug === f.slug)
  return [...mismo.slice(i), ...mismo.slice(0, i)].slice(0, cuantas)
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_MITOLOGIAS: Pagina = {
  titulo: 'Atlas de mitologías: griega, nórdica, egipcia e hindú',
  descripcion: 'Quiénes son Atenea, Odín, Isis o Ganesha según sus tradiciones. Relato, fuentes y una pregunta para reflexionar en cada ficha. Gratis y sin registrarte.',
}

export const seoDeFigura = (f: Figura): Pagina => ({
  titulo: '{0}: mito y significado',
  descripcion: 'Quién es {0} en su tradición y qué invita a pensar: relato, fuentes y reflexión personal. Gratis y sin registrarte.',
  vars: [f.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): el atlas y una ficha por figura */
export function rutasMitologias(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_MITOLOGIAS, pagina: SEO_MITOLOGIAS }, ...FIGURAS.map(f => ({ ruta: rutaDe(f), pagina: seoDeFigura(f) }))]
}
