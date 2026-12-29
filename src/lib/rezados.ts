// src/lib/rezados.ts
// ============================================================
// Semitua — Rezados y ensalmos de tradición oral
// Rezados, santiguados y ensalmos de Canarias, Asturias, Galicia, Portugal, Chile, Escocia e Irlanda, agrupados por región y por lo que se pedía con ellos.
// Solo están las palabras: las «curas» y remedios que las fuentes describen junto a ellas NO se publican (alguno es peligroso).
// Es patrimonio y fe popular, NO medicina.
// Los textos viven en rezados-textos.json a propósito: no se traducen (se rezan en su lengua) y así el extractor de traducciones no los toca.
// La pantalla no muestra la fuente de cada rezado. La procedencia queda anotada en el campo `fuente` de cada uno:
//   cancionero   → J. M.ª Godoy Pérez, «Curandería y cancionero lanzaroteños» (1986), vía historiadeharia.com/TRADICION/Rezados
//   haria        → historiadeharia.com/TRADICION/Rezados (Ó. Torres Perdomo y J. Perdomo Ramírez)
//   casariego    → C. P. Casariego Ramírez y C. Rodríguez Martín, «Visión sinóptica de la actual medicina popular canaria» (1998)
//   llano        → A. de Llano Roza de Ampudia, «Del folklore asturiano» (1922)
//   rodriguez    → J. Rodríguez López, «Supersticiones de Galicia y preocupaciones vulgares» (1910)
//   vasconcellos → J. Leite de Vasconcellos (dir.), «Annuario para o estudo das tradições populares portuguezas» (1882)
//   laval        → R. A. Laval, «Oraciones, ensalmos i conjuros del pueblo chileno» (1910)
//   carmichael   → A. Carmichael, «Carmina Gadelica», vol. I (1900), versión inglesa del propio recopilador
//   wilde        → Lady Wilde, «Ancient Legends, Mystic Charms, and Superstitions of Ireland», vol. II (1887), versión inglesa del irlandés
//                  (en el del dolor de costado el libro imprime «tears or Christ»: errata, aquí «of»)
// Las seis últimas obras son de dominio público (sus autores murieron antes de 1945) y se cotejaron con las páginas escaneadas
// en archive.org. No añadas textos de antologías modernas: pueden tener derechos.
// Sin IA y sin red. Módulo puro (sin React): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import datos from './rezados-textos.json'

import type { Pagina } from './seoPaginas'

export const RUTA_REZADOS = '/rezados-canarios'

/** `lengua` es la de los textos (atributo lang); la nota se muestra bajo el selector */
export const REGIONES = [
  { id: 'canarias', nombre: 'Canarias', lengua: 'es', nota: 'Recogidos en Lanzarote y Tenerife.' },
  { id: 'asturias', nombre: 'Asturias', lengua: 'es', nota: 'En castellano y asturiano, publicados en 1922.' },
  { id: 'galicia', nombre: 'Galicia', lengua: 'es', nota: 'En castellano y gallego, publicados en 1910.' },
  { id: 'portugal', nombre: 'Portugal', lengua: 'pt', nota: 'En portugués antiguo, publicados entre 1882 y 1910.' },
  { id: 'chile', nombre: 'Chile', lengua: 'es', nota: 'Publicados en 1910. Se copian con la ortografía del libro, que escribe «i» en lugar de «y».' },
  { id: 'escocia', nombre: 'Escocia', lengua: 'en', nota: 'De las Tierras Altas, publicados en 1900. Es la versión inglesa que hizo su recopilador a partir del gaélico.' },
  { id: 'irlanda', nombre: 'Irlanda', lengua: 'en', nota: 'Publicados en 1887. El libro los da en inglés, traducidos del irlandés.' },
] as const
export type RegionId = (typeof REGIONES)[number]['id']

/** Imagen de cada región (4:5). Fotografías de Wikimedia Commons (Irlanda: imagen de satélite de la NASA): recortadas y retocadas, con su crédito en pantalla */
export const IMAGENES: Record<RegionId, { foto: string; credito?: { autor: string; licencia: string; licurl?: string; pagina: string; archivo?: string } }> = {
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
  irlanda: {
    foto: '/rezados/irlanda.webp',
    // Irlanda vista por el satélite Suomi NPP (VIIRS) el 27 de junio de 2018. Las imágenes de la NASA no tienen derechos de autor
    credito: { autor: 'NASA Worldview', licencia: 'Dominio público', pagina: 'https://worldview.earthdata.nasa.gov/?v=-11.14,51.1,-4.96,55.7&t=2018-06-27', archivo: 'Suomi NPP, 27-06-2018' },
  },
}

export type Region = (typeof REGIONES)[number]
export const regionDe = (r: Rezado): RegionId => r.region ?? 'canarias'
export const regionPorSlug = (slug: string): Region | null => REGIONES.find(r => r.id === slug) ?? null
export const rutaDeRegion = (id: RegionId) => `/rezados/${id}`

/** Título y descripción de la página de cada región (también para buscadores) */
const SEO_REGION: Record<RegionId, Pagina> = {
  canarias: { titulo: 'Rezados y ensalmos de Canarias', descripcion: 'Santiguados y rezados de Lanzarote y Tenerife, agrupados por lo que se pedía, con para qué se rezaba cada uno y su historia.' },
  asturias: { titulo: 'Rezados y ensalmos de Asturias', descripcion: 'Rezados en castellano y asturiano publicados en 1922, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  galicia: { titulo: 'Rezados y ensalmos de Galicia', descripcion: 'Rezados en castellano y gallego publicados en 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  portugal: { titulo: 'Rezados y ensalmos de Portugal', descripcion: 'Rezados en portugués antiguo publicados entre 1882 y 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  chile: { titulo: 'Rezados y ensalmos de Chile', descripcion: 'Oraciones y ensalmos del pueblo chileno publicados en 1910, con para qué se rezaba cada uno y la historia de cómo se recogieron.' },
  escocia: { titulo: 'Rezados y ensalmos de Escocia', descripcion: 'Rezados de las Tierras Altas publicados en 1900, en la versión inglesa de su recopilador, con para qué se rezaba cada uno y su historia.' },
  irlanda: { titulo: 'Rezados y ensalmos de Irlanda', descripcion: 'Ensalmos y bendiciones de Irlanda publicados en 1887, en inglés, con para qué se decía cada uno y su historia.' },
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
    'En el campo, donde no llegaban los médicos, la gente acudía a la santiguadora, que a veces hacía también de partera. La práctica sigue viva en algunos lugares. Los textos de esta página son de Lanzarote y Tenerife y se han publicado desde 1986.',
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
  irlanda: [
    'Los publicó en 1887 Lady Wilde, madre del escritor Oscar Wilde, en un libro de leyendas, ensalmos y supersticiones de Irlanda. Cuenta que muchos relatos se los habían narrado campesinos, en irlandés o en el inglés de Irlanda, y que donde más se conservaban era en las islas y en la costa oeste.',
    'El libro da los ensalmos en inglés, no en las palabras irlandesas. En el mismo capítulo había remedios y fórmulas para enamorar o para dañar: aquí solo están palabras para pedir salud, amparo o bendición.',
  ],
}

export const GRUPOS = [
  { id: 'malhecho', nombre: 'Contra cualquier malhecho' },
  { id: 'mal-de-ojo', nombre: 'Para el mal de ojo' },
  { id: 'aire', nombre: 'Para el aire y la erisipela' },
  { id: 'sol', nombre: 'Para sacar el sol de la cabeza' },
  { id: 'pomo', nombre: 'Para el pomo, el empacho y el estómago' },
  { id: 'dolores', nombre: 'Para dolores, fiebre, pasmo y susto' },
  { id: 'piel', nombre: 'Para el lamparón y los males de la piel' },
  { id: 'garganta', nombre: 'Para la garganta, los ahogos y las heridas' },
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
  malhecho: 'Se rezaba contra cualquier mal o «malhecho», en personas y animales.',
  'ojo-personas-animales': 'Se rezaba contra el mal de ojo, en personas y animales.',
  ojo: 'Se rezaba contra el mal de ojo.',
  'ojo-y-males': 'Se rezaba contra el mal de ojo, los aires y cualquier otro mal.',
  'ojo-y-aire': 'Se rezaba contra el mal de ojo y el «mal de aire», en personas, animales y plantas; tres, cinco o nueve veces.',
  'aire-erisipela': 'Se rezaba contra el «aire» y la erisipela.',
  aire: 'Se rezaba contra el «aire» o «malaire».',
  erisipela: 'Se rezaba contra la erisipela, una infección de la piel.',
  sol: 'Se rezaba para «sacar el sol» de la cabeza, contra la insolación.',
  'pomo-hombre': 'Se rezaba a los hombres contra el mal del pomo.',
  'pomo-mujer': 'Se rezaba a las mujeres contra el mal del pomo.',
  pomo: 'Se rezaba contra el mal del «pomo» o «la madre» fuera de su sitio.',
  estomago: 'Se rezaba contra los males de estómago y de vientre.',
  dano: 'Se rezaba contra el «mal de daño», el que se notaba en la barriga.',
  empacho: 'Se rezaba contra el empacho.',
  dolores: 'Se rezaba contra los dolores, golpes y quebrantos.',
  fiebre: 'Se rezaba contra la fiebre o calentura.',
  pasmo: 'Se rezaba contra el pasmo y la pulmonía.',
  susto: 'Se rezaba contra el susto.',
  lamparon: 'Se rezaba contra el lamparón, un bulto o llaga del cuello.',
  sosano: 'Se rezaba contra el sosaño.',
  escrofulas: 'Se rezaba contra las escrófulas, el «fuego salvaje» y las fístulas, y para «purificar la sangre».',
  garganta: 'Se rezaba contra los males de garganta y de oídos.',
  agobios: 'Se rezaba contra los agobios, el asma y los ahogos.',
  heridas: 'Se rezaba contra las heridas emponzoñadas y las de los animales.',
  quebradas: 'Se rezaba contra las quebradas y la carne abierta.',
  carne: 'Se rezaba contra la carne abierta.',
  bendito: 'Santiguado «El Bendito» u oración de San José y María: se rezaba contra cualquier mal.',
  sagrado: 'Oración del Sagrado Corazón de Jesús: se rezaba contra cualquier enfermedad o herida.',
  desconjuracion: 'Desconjuración: se rezaba para quitar un mal, y también el sol de la cabeza.',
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
  fuego: 'Se rezaba por la mañana, al encender el fuego.',
  viaje: 'Se rezaba al emprender un viaje.',
  ahogarse: 'Se rezaba contra el peligro de ahogarse.',
  anciana: 'Se rezaba como bendición a una mujer anciana.',
  'dolor-ojos': 'Se rezaba contra el dolor de ojos.',
  espina: 'Se rezaba para sacar una espina.',
  'fiebre-noche': 'Se rezaba contra la fiebre, que el libro llama «fuego de la noche».',
  'dolor-costado': 'Se rezaba contra un dolor en el costado.',
  sarampion: 'Se rezaba contra el sarampión.',
  herida: 'Se rezaba sobre una herida.',
  'fuego-san-antonio': 'Se rezaba contra el «fuego de San Antonio».',
}

/** Una explicación algo más larga de cada uso: qué era el mal y cómo se usaba. Los detalles de uso salen de las fuentes; nunca remedios */
export const DETALLES: Record<string, string> = {
  malhecho: 'No iban contra una sola dolencia: se decían ante cualquier mal o contagio, tanto en personas como en animales.',
  'ojo-personas-animales': 'El mal de ojo es la creencia de que una mirada, sobre todo de envidia, puede hacer daño. Se rezaban como protección y, si se sabía quién lo había causado, teniendo delante unos pelos suyos.',
  ojo: 'El mal de ojo es la creencia de que una mirada, sobre todo de envidia, puede hacer daño. En Canarias también se rezaba sin la persona delante, sobre algo suyo: una prenda, un mechón de pelo, una foto o solo su nombre.',
  'ojo-y-males': 'Oración larga que pedía por la persona nombrando la dolencia que tuviera. Quien rezaba tomaba sus propios bostezos o lágrimas como señal de la clase de mal.',
  'ojo-y-aire': 'Pedía sacar el mal del cuerpo y echarlo a lo más hondo del mar, poniendo cada parte del cuerpo bajo un santo. El «tabardillo» que nombra es una fiebre grave.',
  'aire-erisipela': 'El «aire» era un mal que se achacaba a una corriente de aire o a un cambio brusco de temperatura. Este rezado recorre el cuerpo parte por parte y pone cada una bajo un santo.',
  aire: 'El «aire» o «malaire» era un mal que se achacaba a una corriente de aire o a un cambio brusco de temperatura.',
  erisipela: 'La erisipela, llamada también «sipela», es una infección de la piel que la pone roja, caliente e hinchada.',
  sol: '«Tener el sol en la cabeza» era como se llamaba al malestar y al dolor de cabeza después de haber estado mucho al sol.',
  'pomo-hombre': 'El «pomo» era algo que se creía tener en el vientre y que podía salirse de su sitio y causar malestar.',
  'pomo-mujer': 'En las mujeres se hablaba de «la madre»: se creía que podía salirse de su sitio en el vientre y causar malestar.',
  pomo: 'El «pomo» o «la madre» era algo que se creía tener en el vientre. Las palabras lo llaman de vuelta desde las piernas, los brazos, la espalda y el pecho.',
  estomago: 'Sus palabras nombran el bocado mal comido, la leche mamada (en los niños de pecho), el cólico y el quebranto de barriga.',
  dano: 'El «daño» de barriga podía venir de una comida que sentó mal, de comer demasiado o de beber agua estancada.',
  empacho: 'El empacho era la indigestión. Sus palabras nombran también la calentura y la «opilación», que es una obstrucción.',
  dolores: 'Se iban nombrando las partes del cuerpo, cada una con su santo, mientras se hacían cruces donde dolía.',
  fiebre: 'Pedía quitar el ardor, el calor, el resfriado y cualquier otra «calentura», recorriendo el cuerpo parte por parte.',
  pasmo: 'El pasmo era un mal que se achacaba a un enfriamiento, con el cuerpo dolorido.',
  susto: 'El «susto» era el malestar que quedaba en el cuerpo después de un sobresalto fuerte.',
  lamparon: '«Lamparón» era el nombre antiguo de los ganglios del cuello hinchados o abiertos, las escrófulas.',
  sosano: 'No hemos encontrado una definición fiable de «sosaño». Por las palabras, era un mal que «llegaba» al cuerpo y había que cortar.',
  escrofulas: 'Las escrófulas son ganglios del cuello hinchados. «Fuego salvaje» es un nombre popular de una enfermedad de la piel con ampollas.',
  garganta: 'Se repetía cada día mientras duraban las molestias de la garganta o de los oídos.',
  agobios: '«Agobios» eran la fatiga y la falta de aire. Los presentes se santiguaban cada vez que se nombraba a Jesús.',
  heridas: 'Eran rezados cortos para heridas que se infectaban. «Paño maligno» es como uno de ellos llama al mal.',
  quebradas: '«Carne quebrada» o «carne abierta» era un tirón, un desgarro o una torcedura. El rezado «cosía» con palabras lo que se había abierto.',
  carne: '«Carne abierta» era un tirón, un desgarro o una torcedura. La santiguadora preguntaba qué cosía, el enfermo respondía y así se «cosía» con palabras.',
  bendito: 'Oración muy larga que nombra muchas dolencias y pide quitarlas todas a la vez.',
  sagrado: 'La propia oración dice al final que es «contra todo género de enfermedad».',
  desconjuracion: '«Desconjurar» era deshacer un mal que se creía echado encima. Sus palabras nombran también el sol, por eso se usaba para la insolación.',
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
  fuego: 'Pide que, junto con el fuego, se encienda en el corazón el amor por los demás, amigos y enemigos.',
  viaje: 'Pide palabra, buen juicio y amparo por montes y valles hasta volver a casa.',
  ahogarse: 'Pone a Cristo, a María y a varios santos, cada uno con su atributo, entre la persona y el peligro.',
  anciana: 'Una bendición para desear a una persona mayor que no conozca la soledad.',
  'dolor-ojos': 'Se pide a María que quite el dolor y la niebla de la vista.',
  espina: 'Pide que la espina salga de la carne, recordando la corona de espinas de Cristo.',
  'fiebre-noche': 'Es un diálogo: la persona enferma pide ayuda al arcángel Miguel, que responde invocando a Cristo.',
  'dolor-costado': 'Un diálogo con tres hermanos que van al Monte de los Olivos a buscar oro para una copa.',
  sarampion: 'Un diálogo entre Juan Bautista y el Hijo de Dios sobre cuándo sanará el niño.',
  herida: 'Pide que no haya más sangre ni más dolor, invocando al Padre, al Hijo y a María.',
  'fuego-san-antonio': 'Con ese nombre se conocía, entre otros males, la erisipela, una infección de la piel. Aquí se opone a ese fuego el amor de María.',
}

/** Usos cuyo mal hoy es cosa de médico: además del aviso general, se repite en la ficha */
export const CON_MEDICO = new Set(['aire-erisipela', 'erisipela', 'sol', 'estomago', 'dano', 'fiebre', 'pasmo', 'lamparon', 'escrofulas', 'agobios', 'heridas',
  'paletilla', 'mota', 'velidas', 'dislocacion', 'mal-bravo', 'bicho', 'ulcera-ninos', 'terciana', 'madre', 'lobanillo', 'muelas', 'dolor-ojos', 'espina',
  'fiebre-noche', 'dolor-costado', 'sarampion', 'herida', 'fuego-san-antonio'])
export const TEXTO_MEDICO = 'Si hoy te pasa algo así, ve al médico.'

/**
 * Males que las propias palabras nombran. Cáncer y gangrena se quedan fuera a propósito: están en algún rezado,
 * pero destacarlos aparte haría parecer que el rezado sirve para ellos.
 */
export const MALES: readonly (readonly [string, RegExp])[] = [
  ['mal de ojo', /mal de ojos?|ojo envidioso/i], ['envidia', /envidia|envidioso/i], ['calentura', /calentura/i],
  ['lamparón', /lampar[oó]n/i], ['erisipela', /sipela|edsipela/i], ['sosaño', /sosañ[oa]/i], ['contagio', /contagio/i],
  ['tumores', /tumor/i], ['fístulas', /fístula/i], ['empeines', /empeines/i], ['parálisis', /paralís/i], ['llagas', /llagas/i],
  ['eccemas', /eczema/i], ['golpes', /\bgolpes?\b/i], ['picor', /comezón/i], ['heridas', /\bherida/i], ['ardores', /\bardor/i],
  ['angustia', /angustia/i], ['garrotillo', /\bgrup\b/i], ['mal de aire', /\baire\b/i], ['espanto', /espanto/i],
  ['dolor', /\bdolor\b/i], ['tabardillo', /tabardillo/i], ['dolor de costado', /\bcostado\b/i], ['pasmo', /\bpasmo\b/i],
  ['resfriado', /resfriado/i], ['cólico', /cólico/i],
]

/** Los males que nombra un rezado, en el orden en que aparecen; vacío si nombra menos de dos */
export function malesQueNombra(r: Rezado): string[] {
  const hallados = MALES.map(([nombre, re]) => [nombre, r.texto.search(re)] as const).filter(([, i]) => i >= 0)
  return hallados.length < 2 ? [] : hallados.sort((a, b) => a[1] - b[1]).map(([nombre]) => nombre)
}

/** Lo que se reza o se repite al terminar (solo oraciones, nunca curas) */
export const DESPUES: Record<string, string> = {
  'un-credo': 'Al terminar se reza un Credo.',
  'tres-credos': 'Al terminar se rezan tres Credos.',
  'uno-o-tres-credos': 'Al terminar se rezan uno o tres Credos.',
  avemaria: 'Al terminar se reza un Ave María.',
  'avemarias-credo': 'Al terminar se rezan tres Ave Marías y un Credo.',
  salve: 'Al terminar se reza una Salve.',
  'salve-credo': 'Se empieza con una Salve y se termina con un Credo.',
  'credo-padrenuestros': 'Se repite varias veces y se termina con un Credo y tres Padrenuestros.',
  'tres-veces': 'Se repite tres veces.',
  'tres-veces-credo': 'Se repite tres veces, con un Credo cada vez.',
  'tres-veces-salve': 'Al terminar se rezan tres veces una Salve, un Ave María y un Gloria.',
  'tres-veces-tres-dias': 'Se reza tres veces, durante tres días.',
  'credos-tres-dias': 'Al terminar se rezan tres Credos en tres días.',
  'credo-tres-veces': 'Al terminar se reza el Credo y se repite tres veces.',
  'padrenuestro-tres-dias': 'Al terminar se reza un Padrenuestro; se hace tres veces al día, durante tres días.',
  'pa-ave': 'Al terminar se reza un Padrenuestro y un Ave María.',
  'tres-pa-ave': 'Se repite tres veces y se reza un Padrenuestro y un Ave María.',
  'nueve-pa-ave': 'Se repite nueve veces, con un Padrenuestro y un Ave María.',
  'nueve-dias': 'Se repite durante nueve días.',
}

/** Aclaración sobre un rezado concreto */
export const NOTAS: Record<string, string> = {
  'san-luis-beltran': 'Conocido como rezado de San Luis Beltrán.',
  'carne-dialogo': 'La santiguadora pregunta y el enfermo responde.',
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
