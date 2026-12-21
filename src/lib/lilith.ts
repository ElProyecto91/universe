// src/lib/lilith.ts
// ============================================================
// Semitua — Lilith (la «Luna Negra»): posición media y verdadera, historia con fuentes y reflexión
//
// En astrología, Lilith es un PUNTO, no un cuerpo: la dirección del apogeo de la Luna (su punto más lejano a la Tierra).
// Hay dos formas de calcularlo y las dos se usan:
//   · MEDIA: el apogeo promediado (Meeus, «Astronomical Algorithms», cap. 50: perigeo medio + 180°). Avanza casi a ritmo constante.
//   · VERDADERA (osculante): el apogeo de la elipse de Kepler que coincide con la órbita REAL de la Luna en ese instante.
//     Sale del vector de estado (posición y velocidad) de la Luna: e = (v × h)/μ − r/|r|, con h = r × v, y el apogeo apunta
//     en sentido contrario a e. Oscila hasta unos 30° respecto de la media y a veces retrocede.
// Todo se calcula en el navegador con `astronomy-engine`; ninguna fecha sale del dispositivo. Módulo puro (sin React).
//
// Los textos de reflexión terminan siempre en «Puede invitarte a…»: nunca predicen. La figura histórica se cuenta con sus fuentes
// y separando lo antiguo de lo moderno. Prueba: `node scripts/lilith-prueba.mjs`.
// ============================================================

import { GeoMoonState, MakeTime, RotateVector, Rotation_EQJ_ECT, SphereFromVector, Vector } from 'astronomy-engine'
import { lilithMedia } from './cartaNatalReal'
import { CUERPOS, SIGNOS, longitud, normalizar, signoDe, type Cuerpo } from './efemerides'

export { SIGNOS }
export const RUTA_LILITH = '/lilith'

// ── Cálculo ──────────────────────────────────────────────────

const AU_KM = 149_597_870.7
/** GM de la Tierra + la Luna (km³/s²) pasado a AU³/día². */
const MU = ((398_600.435436 + 4_902.800066) * 86_400 ** 2) / AU_KM ** 3
const DIA_MS = 86_400_000

export { lilithMedia }

export interface LilithVerdadera {
  /** Longitud eclíptica de la fecha (zodiaco trópico), 0–360°. */
  longitud: number
  /** Excentricidad de la órbita osculante de la Luna en ese instante (ronda 0,027–0,077). */
  excentricidad: number
}

/** Longitud de la Luna Negra VERDADERA: el apogeo de la órbita osculante de la Luna. */
export function lilithVerdadera(fecha: Date): LilithVerdadera {
  const t = MakeTime(fecha)
  const s = GeoMoonState(t)
  const r = [s.x, s.y, s.z]
  const v = [s.vx, s.vy, s.vz]
  const h = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]]
  const vh = [v[1] * h[2] - v[2] * h[1], v[2] * h[0] - v[0] * h[2], v[0] * h[1] - v[1] * h[0]]
  const rn = Math.hypot(r[0], r[1], r[2])
  const e = vh.map((x, i) => x / MU - r[i] / rn)
  const apogeo = new Vector(-e[0], -e[1], -e[2], t) // el apogeo está al otro lado del vector de excentricidad
  const lon = SphereFromVector(RotateVector(Rotation_EQJ_ECT(t), apogeo)).lon
  return { longitud: normalizar(lon), excentricidad: Math.hypot(e[0], e[1], e[2]) }
}

/** Diferencia con signo (−180…180] de a respecto de b, en grados. */
export const difAngular = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180

export interface PuntoLilith {
  longitud: number
  signo: (typeof SIGNOS)[number]
  /** Grados dentro del signo, 0–30. */
  grados: number
}
const punto = (lon: number): PuntoLilith => ({ longitud: normalizar(lon), ...signoDe(lon) })

export interface PosicionLilith {
  media: PuntoLilith
  verdadera: PuntoLilith
  /** Verdadera menos media, con signo, en grados. */
  diferencia: number
  /** ¿La media y la verdadera caen en el mismo signo? */
  mismoSigno: boolean
  /** La Lilith verdadera puede ir hacia atrás: comparación centrada de ±6 h. */
  verdaderaRetrograda: boolean
  excentricidad: number
}

export function posicionLilith(fecha: Date): PosicionLilith {
  const v = lilithVerdadera(fecha)
  const media = punto(lilithMedia(fecha))
  const verdadera = punto(v.longitud)
  const antes = lilithVerdadera(new Date(fecha.getTime() - 6 * 3_600_000)).longitud
  const despues = lilithVerdadera(new Date(fecha.getTime() + 6 * 3_600_000)).longitud
  return {
    media,
    verdadera,
    diferencia: difAngular(verdadera.longitud, media.longitud),
    mismoSigno: media.signo === verdadera.signo,
    verdaderaRetrograda: difAngular(despues, antes) < 0,
    excentricidad: v.excentricidad,
  }
}

/** Velocidad de la Lilith media en grados por día (derivada del polinomio de Meeus; constante a efectos prácticos). */
export const VELOCIDAD_MEDIA = 4069.0137287 / 36525
/** Días que tarda la Lilith media en dar una vuelta al zodiaco (≈ 3 231 días, unos 8,85 años). */
export const DIAS_POR_VUELTA = 360 / VELOCIDAD_MEDIA
/** Días que pasa la Lilith media en cada signo (≈ 269 días, casi 9 meses). */
export const DIAS_POR_SIGNO = 30 / VELOCIDAD_MEDIA

/** Próximo instante en que la Lilith MEDIA cambia de signo. */
export function proximoCambioMedia(fecha: Date): { fecha: Date; signo: (typeof SIGNOS)[number] } {
  const lon = lilithMedia(fecha)
  const siguiente = (Math.floor(lon / 30) + 1) * 30
  let instante = fecha.getTime() + ((siguiente - lon) / VELOCIDAD_MEDIA) * DIA_MS
  for (let i = 0; i < 3; i++) {
    const l = lilithMedia(new Date(instante))
    instante += (difAngular(siguiente % 360, l) / VELOCIDAD_MEDIA) * DIA_MS
  }
  const cambio = new Date(instante)
  return { fecha: cambio, signo: signoDe(lilithMedia(new Date(instante + DIA_MS))).signo }
}

// ── Textos ───────────────────────────────────────────────────

export const NOTA_LILITH_ES_UN_PUNTO =
  'En astrología, Lilith no es un cuerpo que se pueda ver, sino un punto: la dirección del apogeo de la Luna, el lugar de su órbita más lejano a la Tierra. Esa dirección se mueve por el zodiaco, y por eso tiene un signo y una casa en cada carta.'

export const TEXTO_MEDIA =
  'La Lilith media es el apogeo promediado: avanza casi a ritmo constante, da una vuelta completa al zodiaco en unos 8,85 años y pasa casi nueve meses en cada signo. Es la que traen por defecto casi todos los programas de astrología.'

export const TEXTO_VERDADERA =
  'La Lilith verdadera se calcula con la posición y la velocidad reales de la Luna en cada instante. Por eso oscila alrededor de la media, puede llegar a separarse de ella unos 30° y a veces retrocede. Puede caer en un signo distinto del de la media.'

export const TEXTO_CUAL_USAR =
  'Ninguna es «la correcta»: miden cosas distintas. La media sigue la tendencia general y la verdadera sigue el instante. Elige la que te resulte más clara, y si no coinciden en signo, mira las dos.'

export interface OtroPunto { nombre: string; texto: string }
export const OTROS_PUNTOS: readonly OtroPunto[] = [
  {
    nombre: 'Asteroide Lilith (1181)',
    texto: 'Es un cuerpo real del cinturón de asteroides, descubierto en 1927. No tiene nada que ver con el apogeo de la Luna, y algunas fuentes señalan que no cuenta con una tradición astrológica propia.',
  },
  {
    nombre: 'Luna oscura de Waldemath',
    texto: 'A finales del siglo XIX se afirmó haber visto una segunda luna de la Tierra, y no se pudo confirmar. Algunos astrólogos de comienzos del siglo XX tomaron la idea y la llamaron Lilith. Hoy se la considera un punto hipotético.',
  },
  {
    nombre: 'Priapus',
    texto: 'Es el punto opuesto a Lilith: el perigeo de la Luna, el lugar de su órbita más cercano a la Tierra. Tiene también variante media y verdadera.',
  },
]

export const NOTA_CALCULO =
  'Semitua calcula las dos con efemérides astronómicas, en zodiaco trópico. La media usa la fórmula de Meeus; la verdadera, los elementos osculantes de la órbita real de la Luna. Otros programas pueden diferir unas décimas de grado según el método.'

// ── Historia con fuentes ─────────────────────────────────────

export type EpocaLilith = 'Antigua' | 'Medieval' | 'Moderna'

export interface HitoLilith {
  id: string
  titulo: string
  epoca: EpocaLilith
  texto: string
  fuente: string
}

export const HITOS: readonly HitoLilith[] = [
  {
    id: 'mesopotamia',
    titulo: 'Espíritus de la noche en Mesopotamia',
    epoca: 'Antigua',
    texto:
      'Los textos mesopotámicos hablan de espíritus llamados lilû y lilītu, ligados al viento y a la noche. Muchos estudiosos ven en ellos una raíz de la Lilith posterior, aunque el vínculo exacto se debate. El «relieve Burney», una placa con una figura alada de patas de ave, se asoció a Lilith en los años treinta; hoy esa identificación se discute y algunas autoras proponen que representa a Inanna.',
    fuente: 'Biblical Archaeology Society; Northern Arizona University, «Mesopotamian Origins»',
  },
  {
    id: 'isaias',
    titulo: 'Una sola vez en la Biblia: Isaías 34:14',
    epoca: 'Antigua',
    texto:
      'La palabra hebrea lilit aparece una única vez en la Biblia, en una lista de criaturas del desierto. Se ha traducido como pájaro nocturno, espectro o demonio, y los estudiosos no se ponen de acuerdo. En el gran rollo de Isaías de Qumrán la palabra figura en plural.',
    fuente: 'Isaías 34:14; Biblical Archaeology Society',
  },
  {
    id: 'talmud',
    titulo: 'El Talmud y los tazones de encantamiento',
    epoca: 'Antigua',
    texto:
      'El Talmud menciona a Lilith en varios pasajes, y en los primeros siglos de nuestra era se escribieron en arameo babilónico encantamientos contra ella, en tazones de barro. Ya aparece como una figura peligrosa para los recién nacidos, siglos antes de que nadie la llamara «primera esposa de Adán».',
    fuente: 'Jewish Women’s Archive, «Lilith»',
  },
  {
    id: 'ben-sira',
    titulo: 'La «primera esposa de Adán»: un texto medieval',
    epoca: 'Medieval',
    texto:
      'La historia de una primera mujer, Lilith, creada igual que Adán y que se marcha del Edén por negarse a someterse, no es un mito antiguo: sale del Alfabeto de Ben Sira, un libro medieval cuya fecha se sitúa entre los siglos VIII y XI. Muchas estudiosas lo leen además como una obra satírica, por lo que conviene no tomarlo como doctrina.',
    fuente: 'Alfabeto de Ben Sira; Jewish Women’s Archive, «Lilith»',
  },
  {
    id: 'astrologia',
    titulo: 'De la «segunda luna» a la Luna Negra',
    epoca: 'Moderna',
    texto:
      'A finales del siglo XIX Georg Waltemath anunció una segunda luna de la Tierra. A comienzos del siglo XX el astrólogo Sepharial recogió la idea con el nombre de Lilith. La astrología moderna acabó llamando Lilith, o Luna Negra, al apogeo de la Luna: un punto calculado que comparte nombre con el mito, pero no su origen.',
    fuente: 'Biografía de Sepharial; Astro.com, preguntas frecuentes sobre puntos celestes',
  },
  {
    id: 'feminismo',
    titulo: 'Una figura reinterpretada en los años setenta',
    epoca: 'Moderna',
    texto:
      'En 1972 Judith Plaskow publicó «La llegada de Lilith», una relectura del relato de Ben Sira como historia de emancipación, y en 1976 nació la revista Lilith. Desde entonces muchas personas la sienten como símbolo de autonomía. Es una lectura reciente y discutida entre estudiosas, no la de las fuentes antiguas.',
    fuente: 'Judith Plaskow, «The Coming of Lilith» (1972); Jewish Women’s Archive',
  },
]

export const NOTA_FUENTES =
  'Estas son fuentes de divulgación y de referencia, no un tratado académico: las fechas y las identificaciones cambian según la autora. Cuando dos fuentes no coinciden, lo hemos dicho.'

// ── Reflexión ────────────────────────────────────────────────

export const INTRO_REFLEXION =
  'Muchas personas leen Lilith como aquello que dejamos a un lado: lo que no encaja, lo que nos cuesta pedir y los límites que ponemos o no ponemos. Es una lectura simbólica y moderna, distinta del mito y de la astronomía, y no dice cómo eres ni lo que te va a pasar. Estas frases son para pensar, no para decidir nada.'

export const REFLEXION_SIGNO: Record<(typeof SIGNOS)[number], string> = {
  Aries: 'Lilith en Aries: el impulso de empezar por tu cuenta y de decir «no» sin explicarte. Puede invitarte a mirar qué haces con tu enfado y con tu iniciativa cuando nadie te las pide.',
  Tauro: 'Lilith en Tauro: la relación con el cuerpo, el placer y lo que de verdad consideras tuyo. Puede invitarte a mirar qué te permites disfrutar sin pedir permiso.',
  Géminis: 'Lilith en Géminis: las cosas que piensas y no dices, y las que dices a medias. Puede invitarte a mirar qué palabras guardas y qué te pasaría si las pronunciaras con calma.',
  Cáncer: 'Lilith en Cáncer: lo que sientes en casa y en la familia sin que encaje con lo esperado. Puede invitarte a mirar qué necesidades de cuidado has dejado a un lado, las tuyas y las de otros.',
  Leo: 'Lilith en Leo: las ganas de ser vista o visto y el miedo a ocupar demasiado sitio. Puede invitarte a mirar dónde te achicas y dónde te gustaría brillar un poco más.',
  Virgo: 'Lilith en Virgo: la exigencia contigo y lo que no sale perfecto. Puede invitarte a mirar qué parte de ti queda fuera cuando intentas hacerlo todo bien.',
  Libra: 'Lilith en Libra: lo que callas para mantener la armonía en tus relaciones. Puede invitarte a mirar dónde cedes por costumbre y qué lugar te gustaría tener en el vínculo.',
  Escorpio: 'Lilith en Escorpio: lo intenso, lo oculto y lo que cuesta mostrar de ti. Puede invitarte a mirar qué emociones guardas bajo llave y cuáles querrías compartir con alguien de confianza.',
  Sagitario: 'Lilith en Sagitario: las ganas de libertad y de buscar tu propia verdad, aunque no coincida con lo que te enseñaron. Puede invitarte a mirar qué creencias son tuyas y cuáles heredadas.',
  Capricornio: 'Lilith en Capricornio: la relación con la autoridad, las normas y la ambición. Puede invitarte a mirar qué reglas sigues por convicción y cuáles solo por costumbre.',
  Acuario: 'Lilith en Acuario: la sensación de no encajar del todo y las ganas de hacer las cosas a tu manera. Puede invitarte a mirar qué valoras de ser distinta o distinto y dónde sí deseas pertenecer.',
  Piscis: 'Lilith en Piscis: la sensibilidad, los sueños y los límites difusos con los demás. Puede invitarte a mirar qué necesitas para cuidarte cuando absorbes lo que sienten otros.',
}

export const NOTA_REFLEXION =
  'Una invitación a reflexionar, no una predicción ni una terapia. Ningún punto de la carta te define del todo.'

// ── Lilith natal: signo dudoso sin hora ──────────────────────

/**
 * Sin hora de nacimiento, ¿pudo el punto estar en otro signo ese día? Compara el inicio y el final del día
 * (±12 h alrededor del mediodía local). La verdadera se mueve hasta ~10° al día y cambia de signo más a menudo.
 */
export function signosDudosos(mediodia: Date): { media: [string, string] | null; verdadera: [string, string] | null } {
  const antes = new Date(mediodia.getTime() - 12 * 3_600_000)
  const despues = new Date(mediodia.getTime() + 12 * 3_600_000)
  const par = (f: (d: Date) => number): [string, string] | null => {
    const a = signoDe(f(antes)).signo
    const b = signoDe(f(despues)).signo
    return a === b ? null : [a, b]
  }
  return { media: par(lilithMedia), verdadera: par(d => lilithVerdadera(d).longitud) }
}

// ── Núcleo ampliado: detalle numérico, velocidad, aspectos y contactos ───────────────────────

/** Versión de las efemérides que se muestra en «Detalles técnicos» (la comprueba la prueba contra package.json). */
export const VERSION_EFEMERIDES = 'astronomy-engine 2.1.19'

export type MetodoLilith = 'media' | 'verdadera'

export const longitudDe = (metodo: MetodoLilith, fecha: Date): number =>
  metodo === 'media' ? lilithMedia(fecha) : lilithVerdadera(fecha).longitud

/** Velocidad en grados por día. La media es constante; la verdadera sale de la derivada centrada de ±6 h. */
export function velocidadLilith(metodo: MetodoLilith, fecha: Date): number {
  if (metodo === 'media') return VELOCIDAD_MEDIA
  const h = 6 * 3_600_000
  return difAngular(lilithVerdadera(new Date(fecha.getTime() + h)).longitud, lilithVerdadera(new Date(fecha.getTime() - h)).longitud) / 0.5
}

/** Longitud eclíptica absoluta (0–360°) separada en grados, minutos y segundos de arco. */
export function aGms(lon: number): { g: number; m: number; s: number } {
  const total = Math.round(normalizar(lon) * 3600) % (360 * 3600)
  return { g: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 }
}

export interface TipoAspectoLilith {
  id: string
  nombre: string
  angulo: number
  simbolo: string
  mayor: boolean
  /** Orbe máximo en grados (un grado más si interviene el Sol o la Luna). */
  orbe: number
}

/** Orbes propios de Lilith, más estrechos que los de la carta natal porque Lilith es un punto y no un cuerpo. */
export const TIPOS_ASPECTO_LILITH: readonly TipoAspectoLilith[] = [
  { id: 'conjuncion', nombre: 'Conjunción', angulo: 0, simbolo: '☌', mayor: true, orbe: 3 },
  { id: 'sextil', nombre: 'Sextil', angulo: 60, simbolo: '⚹', mayor: true, orbe: 2 },
  { id: 'cuadratura', nombre: 'Cuadratura', angulo: 90, simbolo: '□', mayor: true, orbe: 3 },
  { id: 'trigono', nombre: 'Trígono', angulo: 120, simbolo: '△', mayor: true, orbe: 3 },
  { id: 'oposicion', nombre: 'Oposición', angulo: 180, simbolo: '☍', mayor: true, orbe: 3 },
  { id: 'semisextil', nombre: 'Semisextil', angulo: 30, simbolo: '⚺', mayor: false, orbe: 1.5 },
  { id: 'semicuadratura', nombre: 'Semicuadratura', angulo: 45, simbolo: '∠', mayor: false, orbe: 1.5 },
  { id: 'sesquicuadratura', nombre: 'Sesquicuadratura', angulo: 135, simbolo: '⚼', mayor: false, orbe: 1.5 },
  { id: 'quincuncio', nombre: 'Quincuncio', angulo: 150, simbolo: '⚻', mayor: false, orbe: 2 },
]

export interface ObjetivoAspecto {
  /** Nombre del punto («Sol», «Ascendente», «Nodo Norte»…). */
  id: string
  longitud: number
}

export interface AspectoLilith {
  objetivo: string
  tipo: string
  /** Distancia al ángulo exacto, en grados (≥ 0). */
  orbe: number
  /** true = se acerca a lo exacto, false = se aleja, null = no se puede saber (ángulos de la carta, nodos). */
  aplicante: boolean | null
}

const esLuminar = (id: string) => id === 'Sol' || id === 'Luna'
const esCuerpo = (id: string): id is Cuerpo => (CUERPOS as readonly string[]).includes(id)

/**
 * Aspectos de Lilith (en el método elegido, en el instante `fecha`) con los puntos dados. Los mayores salen siempre; los menores,
 * solo con `avanzado`. «Aplicante» compara el orbe de ahora con el de un día después: solo se sabe con los diez astros.
 */
export function aspectosDeLilith(metodo: MetodoLilith, fecha: Date, objetivos: readonly ObjetivoAspecto[], avanzado = false): AspectoLilith[] {
  const lon = longitudDe(metodo, fecha)
  const manana = new Date(fecha.getTime() + DIA_MS)
  const lonManana = longitudDe(metodo, manana)
  const salida: AspectoLilith[] = []
  for (const o of objetivos) {
    const d = Math.abs(difAngular(lon, o.longitud)) // 0–180
    for (const tipo of TIPOS_ASPECTO_LILITH) {
      if (!tipo.mayor && !avanzado) continue
      const orbe = Math.abs(d - tipo.angulo)
      if (orbe > tipo.orbe + (esLuminar(o.id) ? 1 : 0)) continue
      let aplicante: boolean | null = null
      if (esCuerpo(o.id)) {
        const otroManana = longitud(o.id, manana)
        const dManana = Math.abs(difAngular(lonManana, otroManana))
        aplicante = Math.abs(dManana - tipo.angulo) < orbe
      }
      salida.push({ objetivo: o.id, tipo: tipo.id, orbe, aplicante })
      break
    }
  }
  return salida.sort((a, b) => a.orbe - b.orbe)
}

export interface ContactoFuturo {
  fecha: Date
  objetivo: string
  tipo: string
}

/**
 * Próximos contactos EXACTOS de la Lilith MEDIA (la que avanza a ritmo casi constante) con puntos fijos de la carta natal, en los
 * próximos `meses`. No mezcla métodos: la verdadera oscila y su contacto exacto no se puede anunciar con tanta antelación.
 */
export function proximosContactosMedia(desde: Date, objetivos: readonly ObjetivoAspecto[], meses = 12): ContactoFuturo[] {
  const limite = desde.getTime() + meses * 30.4375 * DIA_MS
  const l0 = lilithMedia(desde)
  const salida: ContactoFuturo[] = []
  for (const o of objetivos) {
    for (const tipo of TIPOS_ASPECTO_LILITH) {
      if (!tipo.mayor) continue
      const angulos = tipo.angulo === 0 || tipo.angulo === 180 ? [tipo.angulo] : [tipo.angulo, 360 - tipo.angulo]
      for (const a of angulos) {
        const meta = normalizar(o.longitud + a)
        let instante = desde.getTime() + (normalizar(meta - l0) / VELOCIDAD_MEDIA) * DIA_MS
        for (let i = 0; i < 3; i++) instante += (difAngular(meta, lilithMedia(new Date(instante))) / VELOCIDAD_MEDIA) * DIA_MS
        if (instante > desde.getTime() && instante <= limite) salida.push({ fecha: new Date(instante), objetivo: o.id, tipo: tipo.id })
      }
    }
  }
  return salida.sort((a, b) => +a.fecha - +b.fecha)
}
