// src/lib/rezados.ts
// ============================================================
// Semitua — Rezados y ensalmos de tradición oral
// Rezados, santiguados y ensalmos de Asturias, Galicia, Portugal, Chile y Escocia, agrupados por región y por lo que se pedía con ellos.
// Solo están las palabras: las «curas» y remedios que las fuentes describen junto a ellas NO se publican (alguno es peligroso).
// Es patrimonio y fe popular, NO medicina.
// Los textos viven en rezados-textos.json a propósito: no se traducen (se rezan en su lengua) y así el extractor de traducciones no los toca.
// La pantalla no muestra la fuente de cada rezado. La procedencia queda anotada en el campo `fuente` de cada uno:
//   llano        → A. de Llano Roza de Ampudia, «Del folklore asturiano» (1922)
//   rodriguez    → J. Rodríguez López, «Supersticiones de Galicia y preocupaciones vulgares» (1910)
//   vasconcellos → J. Leite de Vasconcellos (dir.), «Annuario para o estudo das tradições populares portuguezas» (1882)
//   laval        → R. A. Laval, «Oraciones, ensalmos i conjuros del pueblo chileno» (1910)
//   carmichael   → A. Carmichael, «Carmina Gadelica», vol. I (1900), versión inglesa del propio recopilador
// SOLO entran textos de dominio público (decisión del dueño): estas cinco obras, de autores muertos antes de 1945, cotejadas con las
// páginas escaneadas en archive.org. No añadas textos de libros, estudios o webs modernos: tienen derechos aunque la oración sea antigua.
// Canarias tiene página e historia, pero ningún texto: no se ha encontrado una fuente libre comprobable.
// Sin IA y sin red. Módulo puro (sin React): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import datos from './rezados-textos.json'

import type { Pagina } from './seoPaginas'

export const RUTA_REZADOS = '/rezados-canarios'

/** `lengua` es la de los textos (atributo lang); la nota se muestra bajo el selector */
export const REGIONES = [
  { id: 'asturias', nombre: 'Asturias', lengua: 'es', nota: 'En castellano y asturiano, publicados en 1922.' },
  { id: 'galicia', nombre: 'Galicia', lengua: 'es', nota: 'En castellano y gallego, publicados en 1910.' },
  { id: 'portugal', nombre: 'Portugal', lengua: 'pt', nota: 'En portugués antiguo, publicados entre 1882 y 1910.' },
  { id: 'chile', nombre: 'Chile', lengua: 'es', nota: 'Publicados en 1910. Se copian con la ortografía del libro, que escribe «i» en lugar de «y».' },
  { id: 'escocia', nombre: 'Escocia', lengua: 'en', nota: 'De las Tierras Altas, publicados en 1900. Es la versión inglesa que hizo su recopilador a partir del gaélico.' },
  { id: 'canarias', nombre: 'Canarias', lengua: 'es', nota: 'Todavía no publicamos textos canarios: no hemos encontrado ninguno libre de derechos de autor.' },
] as const
export type RegionId = (typeof REGIONES)[number]['id']

/** Imagen de cada región (4:5). Las fotografías son de Wikimedia Commons: se recortaron y retocaron, y su crédito se ve en pantalla */
export const IMAGENES: Record<RegionId, { foto: string; credito?: { autor: string; licencia: string; licurl: string; pagina: string } }> = {
  canarias: { foto: '/fotos/rezados-pintaderas.webp' },
  asturias: {
    foto: '/rezados/asturias.webp',
    credito: {
      autor: 'Cielo carmesí', licencia: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0',
      pagina: 'https://commons.wikimedia.org/wiki/File:El_h%C3%B3rreo_es_el_almac%C3%A9n_de_cosechas_m%C3%A1s_antiguo_en_Asturias._Techo_a_4_aguas,_estructura_de_madera_sobre_4_pilares_tambi%C3%A9n_de_madera.jpg',
    },
  },
  galicia: {
    foto: '/rezados/galicia.webp',
    credito: {
      autor: 'Luis Miguel Bugallo Sánchez (Lmbuga)', licencia: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0',
      pagina: 'https://commons.wikimedia.org/wiki/File:2017._Cruceiro_en_Palmeira._Ribeira._Galiza_Galicia.jpg',
    },
  },
  portugal: {
    foto: '/rezados/portugal.webp',
    credito: {
      autor: 'Joseolgon', licencia: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0',
      pagina: 'https://commons.wikimedia.org/wiki/File:Ponte_das_Alminhas_(5).jpg',
    },
  },
  chile: {
    foto: '/rezados/chile.webp',
    credito: {
      autor: 'Marcelo González Riquelme', licencia: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0',
      pagina: 'https://commons.wikimedia.org/wiki/File:Capilla_de_Apiao.jpg',
    },
  },
  escocia: {
    foto: '/rezados/escocia.webp',
    credito: {
      autor: 'Tom Parnell', licencia: 'CC BY-SA 2.0', licurl: 'https://creativecommons.org/licenses/by-sa/2.0',
      pagina: 'https://commons.wikimedia.org/wiki/File:Blackhouse_42,_Arnol_(32837275767).jpg',
    },
  },
}

export type Region = (typeof REGIONES)[number]
export const regionDe = (r: Rezado): RegionId => r.region ?? 'canarias'
export const regionPorSlug = (slug: string): Region | null => REGIONES.find(r => r.id === slug) ?? null
export const rutaDeRegion = (id: RegionId) => `/rezados/${id}`

/** Título y descripción de la página de cada región (también para buscadores) */
const SEO_REGION: Record<RegionId, Pagina> = {
  canarias: { titulo: 'Rezados y santiguados de Canarias', descripcion: 'Qué es santiguar, quién lo hacía y de dónde viene esta tradición en Canarias. Historia, todavía sin textos.' },
  asturias: { titulo: 'Rezados y ensalmos de Asturias', descripcion: 'Rezados en castellano y asturiano publicados en 1922, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  galicia: { titulo: 'Rezados y ensalmos de Galicia', descripcion: 'Rezados en castellano y gallego publicados en 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  portugal: { titulo: 'Rezados y ensalmos de Portugal', descripcion: 'Rezados en portugués antiguo publicados entre 1882 y 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  chile: { titulo: 'Rezados y ensalmos de Chile', descripcion: 'Oraciones y ensalmos del pueblo chileno publicados en 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  escocia: { titulo: 'Rezados y ensalmos de Escocia', descripcion: 'Rezados de las Tierras Altas publicados en 1900, en la versión inglesa de su recopilador, con para qué se rezaba cada uno y su historia.' },
}
export const seoDeRegion = (r: Region): Pagina => SEO_REGION[r.id]
export const rutasRezados = (): { ruta: string; pagina: Pagina }[] => REGIONES.map(r => ({ ruta: rutaDeRegion(r.id), pagina: SEO_REGION[r.id] }))

/** Qué son estas fórmulas. Solo hechos comprobados: nada de orígenes supuestos */
export const ENSALMO = [
  'Un ensalmo es una fórmula de palabras, a menudo con santos y la señal de la cruz, que se decía para pedir que un mal se fuera. La palabra viene de «salmo». En Canarias, decirla haciendo cruces sobre la persona se llama santiguar.',
  'Se aprendían de oído, de una persona a otra. No siempre se aceptaron: en Canarias las santiguadoras aparecen en procesos de la Inquisición, y en 1895 el obispo de Lugo prohibió el libro del que salen los textos gallegos.',
]

export const HISTORIA: Record<RegionId, string[]> = {
  canarias: [
    'Tras la conquista, a finales del siglo XV, las islas se poblaron sobre todo con gente del sur de la península, y también con portugueses y bereberes. En la magia popular canaria los estudios señalan esos aportes, y no hay fuentes que demuestren que venga de los antiguos canarios.',
    'En el campo, donde no llegaban los médicos, la gente acudía a la santiguadora, que a veces hacía también de partera. La práctica sigue viva en algunos lugares.',
  ],
  asturias: [
    'Los recogió Aurelio de Llano Roza de Ampudia, nacido en Caravia, que recorrió pueblos y montañas preguntando a la gente mayor y a las pastoras. En 1918 decidió terminar la recogida por su cuenta, sin subvención.',
    'Los publicó en Madrid en 1922, en «Del folklore asturiano», con prólogo de Ramón Menéndez Pidal, junto a mitos y costumbres. Son palabras de la vida del campo: para las nubes de tormenta, el ganado o los niños.',
  ],
  galicia: [
    'Los reunió Jesús Rodríguez López, médico de Lugo, que anotaba lo que oía y veía en los pueblos a los que le llevaba su trabajo. No quería difundir estas creencias, sino combatirlas: advertía que acudir a curanderos hacía llegar tarde al médico.',
    'La primera edición de «Supersticiones de Galicia», de 1895, fue prohibida por el obispo de Lugo a los pocos meses. El autor publicó una segunda en 1910.',
  ],
  portugal: [
    'Casi todos salen del «Annuario para o estudo das tradições populares portuguezas», que dirigió en Oporto José Leite de Vasconcellos (1858-1941), etnógrafo y después fundador del museo de arqueología de Portugal.',
    'El anuario quería reunir materiales del folclore y contagiar el gusto por estudiarlo, con la ayuda de colaboradores. La oración contra la «espinhela caída» la anotó el médico gallego Rodríguez López.',
  ],
  chile: [
    'Los publicó Ramón A. Laval (1862-1929), uno de los fundadores de la Sociedad de Folklore Chileno en 1909, en «Oraciones, ensalmos i conjuros del pueblo chileno», comparándolos con los que se decían en España.',
    'Él mismo explica que esta tradición, como casi toda la del pueblo, llegó desde España. Admite que alguna fórmula pudo nacer en Chile, aunque lo dudaba.',
  ],
  escocia: [
    'Alexander Carmichael (1832-1912), nacido en la isla de Lismore y empleado de Hacienda, pasó más de cuarenta años apuntando lo que le recitaban hombres y mujeres de las Tierras Altas y las islas, sobre todo las Hébridas Exteriores. En 1900 publicó los dos primeros tomos de «Carmina Gadelica».',
    'Él achacaba la pérdida de esta tradición a la Reforma protestante, las rebeliones, los desalojos de campesinos y la escuela. Los estudiosos han discutido cuánto retocó los textos, así que no conviene leerlos como copias exactas.',
  ],
}

export const GRUPOS = [
  { id: 'malhecho', nombre: 'Contra cualquier malhecho' },
  { id: 'mal-de-ojo', nombre: 'Para el mal de ojo' },
  { id: 'pomo', nombre: 'Para el pomo, el empacho y el estómago' },
  { id: 'dolores', nombre: 'Para dolores, fiebre, pasmo y susto' },
  { id: 'piel', nombre: 'Para el lamparón y los males de la piel' },
  { id: 'carne', nombre: 'Para la carne abierta y las quebradas' },
  { id: 'bendicion', nombre: 'De protección y bendición' },
  { id: 'tiempo', nombre: 'Para las tormentas, la lluvia y la niebla' },
  { id: 'ojos', nombre: 'Para el orzuelo y los males de los ojos' },
  { id: 'animales', nombre: 'Ante los animales' },
  { id: 'casa', nombre: 'Para la casa y la noche' },
  { id: 'cotidiano', nombre: 'Para cosas de cada día' },
] as const
export type GrupoId = (typeof GRUPOS)[number]['id']

/** Para qué se rezaba cada uno, según el rótulo o la explicación de su fuente: no se inventa ninguno */
export const USOS: Record<string, string> = {
  nube: 'Se rezaba para detener las nubes de tormenta.',
  tormenta: 'Se rezaba contra las tormentas.',
  rayos: 'Se rezaba para que no cayeran rayos.',
  lluvia: 'Se rezaba para que dejara de llover.',
  niebla: 'Se rezaba para que se disipara la niebla.',
  remolino: 'Se rezaba para alejar un remolino de viento.',
  'ojo-infancia': 'Se rezaba contra el mal de ojo en los niños.',
  'ojo-ganado': 'Se rezaba contra el mal de ojo en las vacas.',
  paletilla: 'Se rezaba contra la «paletilla caída».',
  orzuelo: 'Se rezaba para quitar un orzuelo.',
  mota: 'Se rezaba para sacar una mota del ojo.',
  velidas: 'Se rezaba contra las úlceras de los ojos.',
  dislocacion: 'Se rezaba contra las torceduras y dislocaciones.',
  'mal-bravo': 'Se rezaba contra el «mal bravo».',
  bicho: 'Se rezaba contra las erupciones de la piel.',
  'ulcera-ninos': 'Se rezaba contra las úlceras y las lombrices de los niños.',
  terciana: 'Se rezaba contra las tercianas.',
  madre: 'Se rezaba contra el cólico y el «mal de madre».',
  lobanillo: 'Se rezaba para quitar un lobanillo.',
  golpe: 'Se rezaba a los niños después de un golpe.',
  diente: 'Se rezaba cuando un niño mudaba un diente.',
  muelas: 'Se rezaba contra el dolor de muelas.',
  perdido: 'Se rezaba para encontrar cosas perdidas.',
  proteccion: 'Se rezaba para pedir amparo.',
  guia: 'Se rezaba para pedir sabiduría y guía.',
  noche: 'Se rezaba al acostarse.',
  casa: 'Se rezaba para bendecir o guardar la casa.',
  brujos: 'Se rezaba contra los brujos y sus males.',
  'animal-bravo': 'Se rezaba ante un animal bravo.',
  'animal-enfermo': 'Se rezaba al atender a un animal enfermo.',
}

/** Una explicación algo más larga de cada uso: qué era el mal y cómo se usaba. Los detalles de uso salen de las fuentes; nunca remedios */
export const DETALLES: Record<string, string> = {
  nube: 'En Asturias se decía que las campanas, al tocar, lanzaban estas palabras a la nube.',
  tormenta: 'Oraciones a Santa Bárbara y a otros santos para que la tormenta se alejara.',
  rayos: 'La oración cuenta el don que recibió San Bartolomé para proteger los lugares donde se le nombrara.',
  lluvia: 'Una petición corta a Santa Clara para que escampara.',
  niebla: 'Los pastores le hablaban a la niebla para que se retirara del monte.',
  remolino: 'En el remolino se veía algo del demonio y se le mandaba marchar con un santo.',
  'ojo-infancia': 'El mal de ojo es la creencia de que una mirada puede hacer daño. Con los niños, estas palabras pedían que el mal saliera y entrara el bien.',
  'ojo-ganado': 'Se creía que una mirada podía enfermar al ganado. «Enollar» es echar el mal de ojo.',
  paletilla: 'La «paletilla» o «espinilla» era un hueso que se creía tener en la boca del estómago y que podía salirse de su sitio. Se le achacaban el cansancio y la falta de apetito.',
  orzuelo: 'El orzuelo es un bulto pequeño y doloroso del párpado. Estas fórmulas lo mandaban marchar, y alguna se lo pasaba a otra persona.',
  mota: 'Para cuando entraba en el ojo una brizna o un polvo.',
  velidas: 'En gallego las llamaban «velidas».',
  dislocacion: 'Las palabras piden que el pie o la mano, y sus huesos, vuelvan a su lugar.',
  'mal-bravo': '«Mal bravo» era el nombre que se daba a varias enfermedades graves, como el garrotillo.',
  bicho: 'Se creía que las causaba el rastro de animales como la araña, el sapo o la culebra.',
  'ulcera-ninos': 'Las palabras mandan marchar el mal y le piden que no crezca.',
  terciana: 'Las tercianas eran fiebres que volvían cada tres días. Las palabras se dirigen a una planta, el marrubio.',
  madre: '«Padrejón» y «mal de madre» eran nombres para dolores de vientre muy distintos entre sí.',
  lobanillo: 'El lobanillo es un bulto que sale bajo la piel.',
  golpe: 'La formulilla que se decía para consolar al niño.',
  diente: 'Se entregaba el diente viejo y se pedía otro nuevo.',
  muelas: 'La oración cuenta cómo la Virgen consuela a Santa Polonia o Apolonia, a quien se invocaba para los dientes.',
  perdido: 'Oración a San Antonio, a quien se atribuye hacer aparecer lo que se pierde.',
  proteccion: 'Piden amparo frente a enemigos, peligros o males sin nombre.',
  guia: 'Pide sabiduría, ayuda y fuerza para seguir adelante.',
  noche: 'Oraciones para acostarse acompañado y en paz.',
  casa: 'Piden amparo para la casa, la familia y los animales que viven en ella.',
  brujos: 'Se decían cuando se temía a un brujo o se oía un ave de mal agüero.',
  'animal-bravo': 'Se creía que detenían a perros, toros y otros animales que atacaban.',
  'animal-enfermo': 'Una frase corta que pone al animal en manos de Dios.',
}

/** Usos cuyo mal hoy es cosa de médico: además del aviso general, se repite en la ficha */
export const CON_MEDICO = new Set(['paletilla', 'mota', 'velidas', 'dislocacion', 'mal-bravo', 'bicho', 'ulcera-ninos', 'terciana', 'madre', 'lobanillo', 'muelas'])
export const TEXTO_MEDICO = 'Si hoy te pasa algo así, ve al médico.'

/** Lo que se reza o se repite al terminar (solo oraciones, nunca curas) */
export const DESPUES: Record<string, string> = {
  'tres-veces': 'Se repite tres veces.',
  'tres-veces-tres-dias': 'Se reza tres veces, durante tres días.',
  'pa-ave': 'Al terminar se reza un Padrenuestro y un Ave María.',
  'tres-pa-ave': 'Se repite tres veces y se reza un Padrenuestro y un Ave María.',
  'nueve-pa-ave': 'Se repite nueve veces, con un Padrenuestro y un Ave María.',
  'nueve-dias': 'Se repite durante nueve días.',
}

/** Aclaración sobre un rezado concreto */
export const NOTAS: Record<string, string> = {
  nombre: 'Donde dice «N. N.» va el nombre de la persona.',
}

export interface Rezado {
  id: string
  grupo: GrupoId
  /** Sin región = Canarias */
  region?: RegionId
  /** Solo en los de Canarias */
  isla?: 'Lanzarote' | 'Tenerife'
  fuente: string
  /** Clave de USOS */
  para: string
  /** Las palabras del rezado, en su lengua: no se traducen */
  texto: string
  despues?: string
  nota?: string
}

export const REZADOS = datos as readonly Rezado[]

export const TEXTO_AVISO =
  'Rezados y ensalmos de la tradición oral, tal como se recogieron. Son patrimonio y fe popular, no medicina: ante una enfermedad o un dolor, acude a un profesional sanitario.'

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Primeras palabras del rezado, para reconocerlo en la lista */
export function comienzo(r: Rezado, largo = 60): string {
  const texto = r.texto.replace(/\s+/g, ' ')
  if (texto.length <= largo) return texto
  const corte = texto.slice(0, largo)
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[,;:.]+$/, '')}…`
}

/** Busca en las palabras, la región, el nombre del grupo y para qué se rezaba; `textos` busca los tres últimos en el idioma elegido */
export function buscar(consulta: string, textos?: (clave: string) => string): Rezado[] {
  const q = quitarTildes(consulta.trim())
  if (!q) return [...REZADOS]
  const tr = textos ?? ((x: string) => x)
  return REZADOS.filter(r => {
    const g = GRUPOS.find(x => x.id === r.grupo)!.nombre
    const region = REGIONES.find(x => x.id === regionDe(r))!.nombre
    const uso = USOS[r.para]
    return [r.texto.replace(/\s+/g, ' '), region, tr(region), g, tr(g), uso, tr(uso)].some(c => quitarTildes(c).includes(q))
  })
}

/** Los rezados agrupados en el orden de GRUPOS, sin grupos vacíos */
export function agrupados(lista: readonly Rezado[]) {
  return GRUPOS.map(g => ({ ...g, rezados: lista.filter(r => r.grupo === g.id) })).filter(g => g.rezados.length > 0)
}
