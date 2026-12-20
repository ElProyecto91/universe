// src/lib/herbario.ts
// ============================================================
// Semitua — Herbario tradicional
// Fichas de doce plantas que aparecen en el folclore, los rituales y las fiestas de muchas culturas. Cada ficha separa dos capas:
//   · «tradicion»: lo que cuentan las fuentes y las costumbres de culturas concretas (con ejemplos que se pueden comprobar);
//   · «reflexion»: una pregunta para pensar («Puede invitarte a…»). Nunca una predicción.
// Es folclore e historia, NO medicina: ninguna ficha dice que una planta cure, trate o prevenga nada, y las plantas que pueden hacer daño llevan
// su aviso. Sin IA y sin red. Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import type { Pagina } from './seoPaginas'

export const RUTA_HERBARIO = '/herbario'

export const CATEGORIAS = ['Aromáticas', 'Plantas de fiesta y leyenda'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export interface Planta {
  slug: string
  nombre: string
  /** Nombre científico (no se traduce) */
  cientifico: string
  categoria: Categoria
  icono: string
  /** Tres ideas asociadas, en una sola frase */
  palabras: string
  /** Historia y culturas */
  tradicion: string
  /** Una pregunta para pensar */
  reflexion: string
  /** Aviso de seguridad propio de la planta (solo las que lo necesitan) */
  cuidado?: string
}

export const PLANTAS: readonly Planta[] = [
  // ── Aromáticas ──
  {
    slug: 'lavanda', nombre: 'Lavanda', cientifico: 'Lavandula angustifolia', categoria: 'Aromáticas', icono: '💜',
    palabras: 'Limpieza, calma y hogar',
    tradicion: 'Su nombre viene del latín lavare, «lavar»: los romanos la echaban al agua del baño. En Europa se guardaba en saquitos entre la ropa para perfumarla, y los campos de lavanda de la Provenza son hoy un símbolo de la región.',
    reflexion: 'Puede invitarte a crear un rincón o un gesto pequeño que te recuerde que puedes parar un momento.',
  },
  {
    slug: 'romero', nombre: 'Romero', cientifico: 'Rosmarinus officinalis', categoria: 'Aromáticas', icono: '🌿',
    palabras: 'Memoria, recuerdo y despedida',
    tradicion: 'Su nombre latino significa «rocío del mar». Se asociaba con el recuerdo: en Hamlet, Ofelia dice que el romero «es para el recuerdo», y en Europa se usaba tanto en bodas como en despedidas.',
    reflexion: 'Puede invitarte a pensar qué recuerdo quieres mantener cerca y cómo cuidarlo.',
  },
  {
    slug: 'laurel', nombre: 'Laurel', cientifico: 'Laurus nobilis', categoria: 'Aromáticas', icono: '🍃',
    palabras: 'Victoria, honor y esfuerzo',
    tradicion: 'En la Grecia antigua, los ganadores de los Juegos Píticos recibían una corona de laurel, consagrado a Apolo. El mito cuenta que la ninfa Dafne se convirtió en laurel para huir de él, y de ahí viene la expresión «dormirse en los laureles».',
    reflexion: 'Puede invitarte a reconocer un logro tuyo, sin quitarle valor, y a pensar qué viene después.',
  },
  {
    slug: 'albahaca', nombre: 'Albahaca', cientifico: 'Ocimum basilicum', categoria: 'Aromáticas', icono: '🌱',
    palabras: 'Hogar, hospitalidad y cuidado',
    tradicion: 'Su nombre procede del griego basilikon, «real». En la India, la albahaca sagrada o tulsi (otra especie, Ocimum tenuiflorum) se cultiva en el patio de muchas casas hindúes y se venera como planta sagrada. En Italia es una hierba central de la cocina.',
    reflexion: 'Puede invitarte a pensar qué cuidado cotidiano, como regar una planta, te da un ritmo tranquilo.',
  },
  {
    slug: 'menta', nombre: 'Menta', cientifico: 'Mentha × piperita', categoria: 'Aromáticas', icono: '🌿',
    palabras: 'Frescura, hospitalidad y claridad',
    tradicion: 'Según un mito griego, la ninfa Minte fue transformada en esta planta. En la antigua Roma se usaba para perfumar las mesas de los banquetes, y en el norte de África y Oriente Próximo el té de menta es hoy un gesto de hospitalidad.',
    reflexion: 'Puede invitarte a pensar a quién podrías recibir con un gesto de acogida sencillo.',
  },
  {
    slug: 'manzanilla', nombre: 'Manzanilla', cientifico: 'Matricaria chamomilla', categoria: 'Aromáticas', icono: '🌼',
    palabras: 'Descanso, sencillez y sol',
    tradicion: 'Su nombre griego, khamaimelon, significa «manzana de tierra» por su olor. Según fuentes clásicas, el Antiguo Egipto la consagraba al dios del Sol, Ra, y en toda Europa la infusión de manzanilla es una bebida popular de sobremesa.',
    reflexion: 'Puede invitarte a darte un rato de pausa, con una bebida caliente y sin pantallas.',
  },
  {
    slug: 'salvia', nombre: 'Salvia', cientifico: 'Salvia officinalis', categoria: 'Aromáticas', icono: '🍃',
    palabras: 'Sabiduría, respeto y ceremonia',
    tradicion: 'Su nombre viene del latín salvere, «estar a salvo». Plinio describe que los romanos la recogían con un rito de purificación. Algunos pueblos indígenas de Norteamérica usan la salvia blanca (otra especie, Salvia apiana) en ceremonias propias, y hoy su recolección masiva preocupa a esas comunidades.',
    reflexion: 'Puede invitarte a pensar qué prácticas de otros pueblos te interesan y cómo acercarte a ellas con respeto, sin apropiarlas.',
    cuidado: 'Algunas salvias contienen tuyona y no conviene abusar de ellas.',
  },
  {
    slug: 'tomillo', nombre: 'Tomillo', cientifico: 'Thymus vulgaris', categoria: 'Aromáticas', icono: '🌿',
    palabras: 'Valentía, humo y campo',
    tradicion: 'Se cree que su nombre viene del griego thymon, ligado a «quemar» perfume como ofrenda. En la Edad Media se le atribuía el valor: las damas bordaban ramitas de tomillo en los pañuelos que daban a los caballeros.',
    reflexion: 'Puede invitarte a pensar qué pequeño acto de valentía, aunque nadie lo vea, te gustaría hacer esta semana.',
  },
  // ── Plantas de fiesta y leyenda ──
  {
    slug: 'artemisa', nombre: 'Artemisa común', cientifico: 'Artemisia vulgaris', categoria: 'Plantas de fiesta y leyenda', icono: '🌾',
    palabras: 'Noche, camino y protección',
    tradicion: 'Su nombre se asocia a la diosa griega Artemisa. En Europa se hacían coronas y cinturones de artemisa en la noche de San Juan, como amuleto contra el mal. En Asia oriental, sus hojas son la base de la moxa, que forma parte de una medicina tradicional.',
    reflexion: 'Puede invitarte a pensar qué viaje o cambio de ciclo estás cruzando y qué te gustaría llevar contigo.',
    cuidado: 'No se recomienda durante el embarazo.',
  },
  {
    slug: 'ruda', nombre: 'Ruda', cientifico: 'Ruta graveolens', categoria: 'Plantas de fiesta y leyenda', icono: '🌱',
    palabras: 'Amuleto, arrepentimiento y gracia',
    tradicion: 'En el Mediterráneo y en América Latina se cuelga o se lleva una ramita de ruda como amuleto de protección. En Hamlet, Ofelia dice que la ruda es «para el arrepentimiento», y en inglés antiguo se la llamó «hierba de la gracia».',
    reflexion: 'Puede invitarte a pensar qué te gustaría perdonarte o reparar, a tu ritmo.',
    cuidado: 'Su savia puede irritar la piel con el sol y no debe ingerirse, sobre todo durante el embarazo.',
  },
  {
    slug: 'hierba-de-san-juan', nombre: 'Hierba de San Juan', cientifico: 'Hypericum perforatum', categoria: 'Plantas de fiesta y leyenda', icono: '🌻',
    palabras: 'Verano, fuego y fiesta',
    tradicion: 'Florece hacia el 24 de junio, fecha de San Juan, y por eso se recogía en la víspera de la fiesta. Su nombre griego, hypericum, se explica a menudo como «sobre una imagen», porque se colgaba sobre los iconos para alejar el mal.',
    reflexion: 'Puede invitarte a pensar qué te gustaría celebrar en la mitad del año y con quién.',
    cuidado: 'Interactúa con muchos medicamentos, entre ellos anticonceptivos y antidepresivos. No la tomes sin preguntar antes a un profesional sanitario.',
  },
  {
    slug: 'muerdago', nombre: 'Muérdago', cientifico: 'Viscum album', categoria: 'Plantas de fiesta y leyenda', icono: '🎄',
    palabras: 'Invierno, encuentro y misterio',
    tradicion: 'Plinio el Viejo cuenta que los druidas lo cortaban del roble con una hoz de oro. En la mitología nórdica, una rama de muérdago mató a Baldr, y en Inglaterra besarse bajo el muérdago en Navidad es una costumbre de siglos.',
    reflexion: 'Puede invitarte a pensar qué te une con quienes compartes el invierno y cómo cuidarlo.',
    cuidado: 'Sus bayas son tóxicas: nunca se ingieren y deben guardarse fuera del alcance de niños y mascotas.',
  },
]

export const TEXTO_NOTA = 'Esto es historia y folclore, no medicina. Aquí se cuenta lo que dicen las tradiciones: no lo uses para tratar nada, y no tomes ni apliques una planta por lo que diga una tradición, porque algunas son tóxicas o interactúan con medicamentos. Ante cualquier duda, consulta a un profesional sanitario.'

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const rutaDe = (p: Planta) => `${RUTA_HERBARIO}/${p.slug}`

export function plantaPorSlug(slug: string | undefined): Planta | null {
  return PLANTAS.find(p => p.slug === slug) ?? null
}

export const porCategoria = (c: Categoria | null) => (c ? PLANTAS.filter(p => p.categoria === c) : [...PLANTAS])

/** Busca por nombre, nombre científico, ideas y categoría, sin tildes ni mayúsculas; `textos` busca también en el idioma elegido */
export function buscar(consulta: string, categoria: Categoria | null = null, textos?: (clave: string) => string): Planta[] {
  const q = quitarTildes(consulta.trim())
  const base = porCategoria(categoria)
  if (!q) return base
  const tr = textos ?? ((x: string) => x)
  return base.filter(p => [p.nombre, p.cientifico, p.palabras, p.categoria, tr(p.nombre), tr(p.palabras), tr(p.categoria)].some(c => quitarTildes(c).includes(q)))
}

/** Otras plantas de la misma categoría (para enlazar desde una ficha), empezando por la siguiente en la lista */
export function relacionadas(p: Planta, cuantas = 4): Planta[] {
  const misma = PLANTAS.filter(x => x.categoria === p.categoria && x.slug !== p.slug)
  const i = PLANTAS.filter(x => x.categoria === p.categoria).findIndex(x => x.slug === p.slug)
  return [...misma.slice(i), ...misma.slice(0, i)].slice(0, cuantas)
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_HERBARIO: Pagina = {
  titulo: 'Herbario tradicional: plantas en el folclore y la historia',
  descripcion: 'Lavanda, romero, laurel, ruda o muérdago: qué han significado doce plantas en distintas culturas, con su historia y una pregunta para pensar. Folclore, no medicina. Gratis.',
}

export const seoDePlanta = (p: Planta): Pagina => ({
  titulo: '{0}: historia y folclore de la planta',
  descripcion: 'Qué han contado las tradiciones de {0}: su historia, sus costumbres y una pregunta para reflexionar. Folclore e historia, no medicina. Gratis y sin registrarte.',
  vars: [p.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): el buscador y una ficha por planta */
export function rutasHerbario(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_HERBARIO, pagina: SEO_HERBARIO }, ...PLANTAS.map(p => ({ ruta: rutaDe(p), pagina: seoDePlanta(p) }))]
}
