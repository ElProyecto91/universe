// src/lib/piedraDeNacimiento.ts
// ============================================================
// Semitua — Piedra, flor y color de tu mes de nacimiento
// Cada mes tiene en la tradición una piedra, una flor y (aquí) un color: el de su piedra. Las listas de piedras y flores de
// nacimiento cambian según el país y la época; se usa la más extendida (la lista moderna de piedras, con las tradicionales como
// alternativas, y la de flores habitual en Europa y Estados Unidos). El mes sale de la fecha de nacimiento y no depende del
// hemisferio ni de la zona horaria. Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// Todo es simbolismo y tradición: ningún texto promete efectos sobre la salud, la suerte ni el carácter, ni predice nada.
// ============================================================

import type { Pagina } from './seoPaginas'

export const RUTA_PIEDRA = '/piedra-de-nacimiento'

/** Los doce meses como trozo de dirección, de enero (índice 0) a diciembre (11) */
export const SLUGS_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const

export interface Elemento {
  nombre: string
  /** Otros nombres de la misma tradición (la piedra o la flor alternativa de ese mes) */
  otras: string[]
  texto: string
}

export interface MesNacimiento {
  /** De 1 (enero) a 12 (diciembre) */
  mes: number
  slug: string
  /** Una frase sobre el mes en la tradición */
  resumen: string
  piedra: Elemento
  flor: Elemento
  color: { nombre: string; /** Color de la muestra, #RRGGBB */ hex: string; texto: string }
}

type Datos = Omit<MesNacimiento, 'mes' | 'slug'>

const DATOS: readonly Datos[] = [
  { // enero
    resumen: 'Enero abre el año y la tradición lo asocia con los comienzos: la constancia tranquila de quien planta una intención cuando todo parece quieto.',
    piedra: { nombre: 'Granate', otras: [], texto: 'El granate es una piedra de rojo profundo cuyo nombre recuerda a la granada, por sus pequeñas semillas. Simboliza la constancia, la vitalidad serena y los lazos que se mantienen con el tiempo.' },
    flor: { nombre: 'Clavel', otras: ['Campanilla de invierno'], texto: 'El clavel resiste el frío y aguanta días en el jarrón. Simboliza el cariño que perdura y la admiración; la campanilla de invierno, que asoma entre la nieve, la esperanza que aparece en lo más crudo.' },
    color: { nombre: 'Rojo granate', hex: '#8C1C2E', texto: 'El rojo granate es un rojo recogido y hondo, el color de la brasa que conserva el calor. Se asocia con la perseverancia, la lealtad y la energía que no hace ruido.' },
  },
  { // febrero
    resumen: 'Febrero invita a mirar hacia dentro: la tradición lo vincula con la serenidad y con la claridad de las ideas.',
    piedra: { nombre: 'Amatista', otras: [], texto: 'La amatista es un cuarzo violeta. Los antiguos griegos la relacionaban con la mente despejada, y de ahí viene su nombre. Hoy simboliza la serenidad, la intuición y la calma.' },
    flor: { nombre: 'Violeta de olor', otras: ['Prímula'], texto: 'La violeta es una flor pequeña y discreta que crece a ras de suelo y perfuma sin hacer ruido. Simboliza la modestia, la fidelidad y la ternura callada; la prímula, que abre al final del invierno, los primeros pasos.' },
    color: { nombre: 'Violeta amatista', hex: '#8A5CC9', texto: 'El violeta amatista mezcla la calma del azul con la energía del rojo. Se asocia con la intuición, la imaginación y la espiritualidad serena.' },
  },
  { // marzo
    resumen: 'Marzo trae el equinoccio, cuando el día y la noche se igualan: la tradición lo asocia con el equilibrio y con empezar de nuevo.',
    piedra: { nombre: 'Aguamarina', otras: ['Heliotropo'], texto: 'La aguamarina recuerda al agua clara del mar, de donde viene su nombre, y según la tradición los marineros la llevaban en sus viajes. Simboliza la serenidad, la comunicación honesta y la claridad. El heliotropo, verde oscuro con motas rojas, evoca el coraje.' },
    flor: { nombre: 'Narciso', otras: ['Junquillo'], texto: 'El narciso es de las primeras flores en abrir cuando acaba el invierno. Simboliza los nuevos comienzos, la alegría y la renovación; el junquillo, su pariente perfumado, la ilusión por lo que empieza. Su mito recuerda también lo fácil que es quedarse mirándose a uno mismo.' },
    color: { nombre: 'Azul agua', hex: '#6FC8D6', texto: 'El azul agua es un azul verdoso y luminoso, el color de una orilla en calma. Se asocia con la frescura, la comunicación clara y la tranquilidad.' },
  },
  { // abril
    resumen: 'Abril es, para la tradición, el mes de la claridad y de la sinceridad: mostrarse tal como uno es.',
    piedra: { nombre: 'Diamante', otras: [], texto: 'El diamante es carbono puro cristalizado bajo una presión enorme, y su nombre viene de una palabra griega que significa «indomable». Simboliza la claridad, la firmeza y los compromisos que resisten el paso del tiempo.' },
    flor: { nombre: 'Margarita', otras: ['Guisante de olor'], texto: 'La margarita es sencilla, abierta y luminosa: sus pétalos siguen al sol. Simboliza la inocencia, la sinceridad y la ilusión; el guisante de olor, la gratitud y el placer de lo sencillo.' },
    color: { nombre: 'Blanco cristal', hex: '#EDEFF7', texto: 'El blanco cristal reúne todos los colores de la luz. Se asocia con la pureza, los comienzos limpios y la claridad que llega al ordenar las ideas.' },
  },
  { // mayo
    resumen: 'Mayo es, en muchas tradiciones, el mes del cuidado y de la ternura: lo que se riega con paciencia, crece.',
    piedra: { nombre: 'Esmeralda', otras: [], texto: 'La esmeralda es la variedad verde del berilo y se aprecia desde la antigüedad, en el Antiguo Egipto y en el mundo andino. Simboliza el crecimiento, la lealtad y la renovación del corazón.' },
    flor: { nombre: 'Lirio de los valles', otras: ['Espino blanco'], texto: 'El lirio de los valles tiene diminutas campanillas blancas y mucho perfume. Simboliza la delicadeza, el regreso de la alegría y la humildad; el espino blanco, que florece en mayo en Europa, la esperanza.' },
    color: { nombre: 'Verde esmeralda', hex: '#1F9D68', texto: 'El verde esmeralda es un verde hondo y brillante, el de la vegetación en su mejor momento. Se asocia con el equilibrio, el crecimiento y la calma de la naturaleza.' },
  },
  { // junio
    resumen: 'Junio trae el solsticio, el momento del año en que la luz llega a un extremo: la tradición lo asocia con la sensibilidad y la belleza que se forma poco a poco.',
    piedra: { nombre: 'Perla', otras: ['Alejandrita', 'Piedra de luna'], texto: 'La perla nace dentro de una ostra, capa a capa, alrededor de un grano de arena. Simboliza la paciencia y la belleza que se forma con el tiempo. La piedra de luna evoca la intuición y la alejandrita, que cambia de color según la luz, la capacidad de adaptarse.' },
    flor: { nombre: 'Rosa de jardín', otras: ['Madreselva'], texto: 'La rosa es la flor del afecto por excelencia: belleza con espinas. Simboliza el amor, la pasión y el cuidado que pide lo valioso; la madreselva, que trepa y perfuma al anochecer, los lazos que unen.' },
    color: { nombre: 'Crema nacarado', hex: '#F0E4D0', texto: 'El crema nacarado tiene el brillo suave del interior de una perla. Se asocia con la delicadeza, la armonía y la discreción.' },
  },
  { // julio
    resumen: 'Julio es, para la tradición, el mes del fuego: de la pasión, el coraje y la generosidad.',
    piedra: { nombre: 'Rubí', otras: [], texto: 'El rubí es de las gemas de rojo más intenso, y en la antigua India lo llamaban «el rey de las piedras preciosas». Simboliza la pasión, el coraje y la generosidad del corazón.' },
    flor: { nombre: 'Espuela de caballero', otras: ['Nenúfar'], texto: 'La espuela de caballero es una flor alta, de espigas azules, rosas o blancas, que mira al cielo. Simboliza la ligereza, el corazón abierto y el afecto; el nenúfar, que flota sobre el agua quieta, la serenidad.' },
    color: { nombre: 'Rojo rubí', hex: '#C21E3F', texto: 'El rojo rubí es vivo y profundo, el color del fuego y de la sangre. Se asocia con la vitalidad, el valor y la intensidad de lo que se siente.' },
  },
  { // agosto
    resumen: 'Agosto es, en la tradición, el mes de la plenitud: la fuerza de carácter y el disfrute de lo que ya has sembrado.',
    piedra: { nombre: 'Peridoto', otras: ['Espinela', 'Sardónice'], texto: 'El peridoto es una gema verde con un matiz dorado, que los antiguos egipcios extraían en una isla del mar Rojo. Simboliza la alegría, la franqueza y la luz que se renueva. La espinela y la sardónice también se asocian a agosto.' },
    flor: { nombre: 'Gladiolo', otras: ['Amapola'], texto: 'El gladiolo toma su nombre de «gladius», la espada romana: es una espiga alta y erguida. Simboliza la integridad, la fortaleza y el reconocimiento al esfuerzo; la amapola, el recuerdo y el descanso.' },
    color: { nombre: 'Verde lima', hex: '#A5C93B', texto: 'El verde lima es un verde amarillento, fresco y brillante, como la luz sobre una hoja. Se asocia con la alegría, la espontaneidad y la energía joven.' },
  },
  { // septiembre
    resumen: 'Septiembre es el mes de volver a ordenar la casa y la cabeza: la tradición lo asocia con la sabiduría, la lealtad y la sinceridad.',
    piedra: { nombre: 'Zafiro', otras: [], texto: 'El zafiro es el azul profundo del cielo despejado y desde la Edad Media se vincula con la sabiduría y la fidelidad. Simboliza la lealtad, la verdad y la serenidad mental.' },
    flor: { nombre: 'Aster', otras: ['Dondiego de día'], texto: 'El aster, cuyo nombre significa «estrella» en griego, florece cuando otras flores ya se han ido. Simboliza la paciencia, la elegancia y la confianza; el dondiego de día, que se abre con cada mañana, los comienzos de cada día.' },
    color: { nombre: 'Azul zafiro', hex: '#24479C', texto: 'El azul zafiro es un azul intenso y sereno, el del cielo en lo alto. Se asocia con la confianza, la lealtad y la concentración.' },
  },
  { // octubre
    resumen: 'Octubre es el mes de los cambios de luz y de color: la tradición lo asocia con la creatividad, la imaginación y la capacidad de transformarse.',
    piedra: { nombre: 'Ópalo', otras: ['Turmalina'], texto: 'El ópalo muestra reflejos de muchos colores que cambian según cómo le da la luz. Simboliza la creatividad, la imaginación y la capacidad de cambiar sin dejar de ser uno mismo; la turmalina, que existe en casi todos los colores, la diversidad.' },
    flor: { nombre: 'Caléndula', otras: ['Cosmos'], texto: 'La caléndula es una flor naranja que se abre con la luz del sol y se cierra al caer la tarde. Simboliza la calidez, la constancia y el cariño por lo que se ama; el cosmos, que aguanta el viento, la armonía.' },
    color: { nombre: 'Blanco irisado', hex: '#E4E0F4', texto: 'El blanco irisado deja ver todos los colores según el ángulo desde el que se mira. Se asocia con la imaginación, la sensibilidad y los matices.' },
  },
  { // noviembre
    resumen: 'Noviembre es, en la tradición, el mes de la gratitud: agradecer lo recogido y compartirlo.',
    piedra: { nombre: 'Topacio', otras: ['Citrino'], texto: 'El topacio y el citrino tienen el color de la miel y del oro, y según la tradición traían la luz del sol. Simbolizan la generosidad, la abundancia y la alegría compartida.' },
    flor: { nombre: 'Crisantemo', otras: [], texto: 'El crisantemo es una flor de muchos pétalos que resiste hasta bien entrado el otoño. En Asia es símbolo de longevidad y en varios países de Europa se lleva a los cementerios en noviembre, en recuerdo de quienes ya no están. Simboliza la lealtad, la alegría y la memoria.' },
    color: { nombre: 'Amarillo dorado', hex: '#E2A62B', texto: 'El amarillo dorado es el color de la luz baja de la tarde. Se asocia con la gratitud, la calidez y el optimismo tranquilo.' },
  },
  { // diciembre
    resumen: 'Diciembre cierra el año: la tradición lo asocia con el hogar, la esperanza y los vínculos que sostienen.',
    piedra: { nombre: 'Turquesa', otras: ['Tanzanita', 'Circón'], texto: 'La turquesa es un azul verdoso que culturas de todo el mundo han valorado durante miles de años, de Persia a las Américas pasando por Egipto. Simboliza la amistad, la sinceridad y la sensación de estar a salvo. La tanzanita y el circón, más modernos, también se asocian a diciembre.' },
    flor: { nombre: 'Acebo', otras: ['Narciso blanco'], texto: 'El acebo conserva las hojas verdes y las bayas rojas en pleno invierno. Simboliza la esperanza, el hogar y la vida que continúa; el narciso blanco, que se cultiva en casa y florece en pleno invierno, la renovación.' },
    color: { nombre: 'Turquesa verdoso', hex: '#29B5AD', texto: 'El turquesa verdoso mezcla el azul del agua y el verde de la naturaleza. Se asocia con la calma, la sinceridad y la comunicación abierta.' },
  },
]

export const MESES_NACIMIENTO: readonly MesNacimiento[] = DATOS.map((d, i) => ({ mes: i + 1, slug: SLUGS_MES[i], ...d }))

export const buscarMes = (slug: string | undefined): MesNacimiento | undefined => MESES_NACIMIENTO.find(m => m.slug === slug)
export const rutaDeMes = (m: Pick<MesNacimiento, 'slug'>) => `${RUTA_PIEDRA}/${m.slug}`

// ── De la fecha al mes ───────────────────────────────────────

/** `fecha` es AAAA-MM-DD y tiene que existir en el calendario (el 30 de febrero no vale). Devuelve el mes (1-12) o null. */
export function mesDeFecha(fecha: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  if (!m) return null
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(anio, mes - 1, dia))
  if (anio < 100) d.setUTCFullYear(anio) // Date.UTC trata de 0 a 99 como 1900-1999
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia ? mes : null
}

export const mesDeNacimiento = (fecha: string): MesNacimiento | null => {
  const mes = mesDeFecha(fecha)
  return mes === null ? null : MESES_NACIMIENTO[mes - 1]
}

/** El nombre del mes en el idioma que se le pida («enero», «January»…). Con `mayuscula` empieza por mayúscula. */
export function nombreDeMes(mes: number, locale = 'es-ES', mayuscula = false): string {
  const nombre = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2001, mes - 1, 15)))
  return mayuscula ? nombre.charAt(0).toLocaleUpperCase(locale) + nombre.slice(1) : nombre
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_PIEDRA: Pagina = {
  titulo: 'Piedra, flor y color de tu mes de nacimiento',
  descripcion: 'Descubre la piedra, la flor y el color de tu mes de nacimiento según la tradición, y lo que simbolizan. Escribe tu fecha o elige tu mes. Gratis y en tu navegador.',
}

/** `locale` solo cambia cómo se escribe el mes; el título y la descripción en español son los que ve el buscador */
export const seoDeMes = (m: MesNacimiento, locale = 'es-ES'): Pagina => ({
  titulo: 'Piedra y flor de nacimiento de {0}: significado',
  descripcion: 'Piedra de nacimiento de {0}: {1}. Su flor es {2} y su color, {3}. Qué simboliza cada una según la tradición. Gratis.',
  vars: [nombreDeMes(m.mes, locale), m.piedra.nombre, m.flor.nombre, m.color.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): la calculadora y los doce meses */
export function rutasPiedra(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_PIEDRA, pagina: SEO_PIEDRA }, ...MESES_NACIMIENTO.map(m => ({ ruta: rutaDeMes(m), pagina: seoDeMes(m) }))]
}
