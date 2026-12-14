// src/lib/numerosAngelicales.ts
// ============================================================
// Semitua — Números angelicales
// Datos y cálculo puros (sin React, sin IA, sin red): los usan la página pública y el prerenderizado
// de cabeceras SEO. El significado es simbólico y de la tradición popular: reflexión, nunca predicción.
// ============================================================

import type { Pagina } from './seoPaginas'

export interface NumeroAngelical {
  numero: string
  titulo: string
  /** Palabras clave separadas por « · » */
  clave: string
  significado: string
  /** Pregunta abierta para la reflexión personal */
  pregunta: string
}

/** Los números que más se ven. Cada uno tiene su propia página pública. */
export const NUMEROS: NumeroAngelical[] = [
  {
    numero: '000', titulo: 'Vuelta al origen', clave: 'Origen · Pausa · Todo es posible',
    significado: 'El triple cero se asocia con los finales que también son principios: un ciclo se cierra y queda un espacio en blanco. La tradición lo lee como una invitación a soltar lo que ya cumplió su función y a dejar margen para empezar de nuevo.',
    pregunta: '¿Qué ciclo de tu vida está pidiendo cerrarse con calma?',
  },
  {
    numero: '111', titulo: 'Atención a tus pensamientos', clave: 'Intención · Inicio · Foco',
    significado: 'El 111 repite el uno, que representa la iniciativa y la voluntad. En la tradición popular se interpreta como una señal para fijarte en lo que estás pensando ahora mismo, porque la atención es el primer paso de cualquier cambio.',
    pregunta: '¿Qué te gustaría empezar y todavía no te has permitido?',
  },
  {
    numero: '222', titulo: 'Equilibrio y paciencia', clave: 'Equilibrio · Confianza · Cooperación',
    significado: 'El dos habla de dualidad, de pareja y de cooperación. El 222 se lee como un recordatorio de que las cosas buenas suelen necesitar tiempo y de que no todo depende de empujar más fuerte. Invita a buscar equilibrio entre lo que das y lo que recibes.',
    pregunta: '¿Dónde estás forzando algo que quizá necesita más paciencia?',
  },
  {
    numero: '333', titulo: 'Expresión y creatividad', clave: 'Creatividad · Expresión · Alegría',
    significado: 'El tres se asocia con la comunicación, el juego y la creatividad. Ver el 333 se interpreta como una invitación a expresarte con más libertad, a decir lo que sientes o a retomar algo creativo que dejaste a un lado.',
    pregunta: '¿Qué parte de ti llevas tiempo sin expresar?',
  },
  {
    numero: '444', titulo: 'Cimientos y seguridad', clave: 'Estructura · Constancia · Protección',
    significado: 'El cuatro es el número de la estructura: los cuatro puntos cardinales, las cuatro estaciones. El 444 suele leerse como un mensaje de estabilidad: lo que se construye con constancia se sostiene. Invita a revisar tus bases.',
    pregunta: '¿Qué base de tu vida necesita más cuidado ahora?',
  },
  {
    numero: '555', titulo: 'Cambio y movimiento', clave: 'Cambio · Libertad · Adaptación',
    significado: 'El cinco representa el movimiento y la libertad, y también la incomodidad de lo que cambia. El 555 se interpreta como una señal de que algo se está transformando o de que puedes permitírtelo. No dice qué ocurrirá: invita a mirar el cambio con curiosidad y no con miedo.',
    pregunta: '¿Qué cambio estás evitando o deseando?',
  },
  {
    numero: '666', titulo: 'Cuidado y equilibrio', clave: 'Hogar · Cuidado · Responsabilidad',
    significado: 'En numerología el seis es el número del hogar, el cuidado y la responsabilidad hacia los demás y hacia uno mismo. El 666 se lee entonces como una invitación a revisar si das más de lo que puedes sostener y si te cuidas tú también. Su fama ominosa viene de una tradición religiosa concreta y no tiene por qué ser el significado que le des.',
    pregunta: '¿Estás cuidando de los demás a costa de ti?',
  },
  {
    numero: '777', titulo: 'Introspección y sabiduría', clave: 'Intuición · Búsqueda · Silencio',
    significado: 'El siete es el número de la búsqueda interior, del estudio y del silencio. El 777 se interpreta como una invitación a parar, escuchar tu intuición y dedicar tiempo a lo que te da sentido, más allá de la prisa.',
    pregunta: '¿Cuándo fue la última vez que estuviste en silencio contigo?',
  },
  {
    numero: '888', titulo: 'Abundancia y merecimiento', clave: 'Abundancia · Equilibrio · Logro',
    significado: 'El ocho se asocia con el poder personal, el trabajo y la abundancia, y su forma, un infinito en vertical, con los ciclos de dar y recibir. El 888 se lee como una invitación a revisar tu relación con el dinero y el esfuerzo: qué te mereces y qué estás dispuesto a recibir.',
    pregunta: '¿Te permites recibir con la misma facilidad con la que das?',
  },
  {
    numero: '999', titulo: 'Cierre de ciclos', clave: 'Final · Gratitud · Soltar',
    significado: 'El nueve cierra la serie de los dígitos y representa la culminación y la generosidad. El 999 se lee como una señal de que algo está terminando, y de que agradecerlo y soltarlo deja espacio para lo siguiente.',
    pregunta: '¿Qué estás sosteniendo que ya cumplió su ciclo?',
  },
  {
    numero: '1010', titulo: 'Confianza en tu camino', clave: 'Confianza · Autenticidad · Dirección',
    significado: 'Une el uno, que es iniciativa, y el cero, que es potencial. El 1010 se interpreta como una invitación a confiar en tus decisiones y a avanzar con autenticidad, usando lo que ya sabes para dar el siguiente paso.',
    pregunta: '¿Qué paso concreto darías si confiaras en tu criterio?',
  },
  {
    numero: '1111', titulo: 'Atención plena', clave: 'Intención · Atención · Alineación',
    significado: 'Es el número más buscado: el uno repetido cuatro veces. Se interpreta como un momento para detenerte, fijarte en lo que piensas y formular con claridad lo que deseas. Más que una señal venida de fuera, funciona como un recordatorio para estar presente.',
    pregunta: '¿Qué deseas de verdad, dicho con claridad y sin adornos?',
  },
  {
    numero: '1212', titulo: 'Tu siguiente paso, con calma', clave: 'Paciencia · Progreso · Confianza',
    significado: 'Mezcla la iniciativa del uno y la paciencia del dos. El 1212 se lee como una invitación a dar el siguiente paso sin prisa y a mantener una actitud positiva mientras las cosas se van alineando.',
    pregunta: '¿Qué paso pequeño puedes dar hoy sin esperar a tenerlo todo claro?',
  },
  {
    numero: '1221', titulo: 'Simetría y reciprocidad', clave: 'Reciprocidad · Armonía · Espejo',
    significado: 'Al leerse igual de izquierda a derecha que al revés, el 1221 se asocia con la simetría: lo que das vuelve de algún modo. Invita a revisar si tus relaciones tienen reciprocidad y si hay equilibrio entre tus necesidades y las de los demás.',
    pregunta: '¿Hay alguna relación en la que das mucho más de lo que recibes?',
  },
  {
    numero: '1234', titulo: 'Un paso tras otro', clave: 'Progreso · Sencillez · Avance',
    significado: 'La secuencia ascendente se interpreta como el avance paso a paso: no hace falta saltar etapas. El 1234 invita a simplificar, a ordenar lo que tienes por delante y a dar el siguiente paso, por pequeño que sea.',
    pregunta: '¿Cuál es el primer paso, el más pequeño, de lo que tienes pendiente?',
  },
  {
    numero: '2222', titulo: 'Construir con otros', clave: 'Colaboración · Paz · Constructor',
    significado: 'El 22 se considera en numerología un número maestro, el del constructor: la capacidad de convertir una idea en algo tangible. El 2222 se interpreta como una invitación a trabajar con otras personas y a levantar poco a poco algo duradero.',
    pregunta: '¿Qué proyecto necesitaría ayuda de otras personas para salir adelante?',
  },
  {
    numero: '3333', titulo: 'Creatividad en movimiento', clave: 'Creatividad · Voz · Compañía',
    significado: 'Intensifica el mensaje del tres. En la tradición popular se lee como un llamado a crear, a compartir tu voz y a rodearte de personas que te animen. Es un buen momento simbólico para empezar eso creativo que vas posponiendo.',
    pregunta: '¿Qué crearías si nadie fuera a juzgarlo?',
  },
  {
    numero: '4444', titulo: 'Sostén y orden', clave: 'Orden · Límites · Hábitos',
    significado: 'Cuadruplica el mensaje del cuatro: constancia y estructura. Se interpreta como una invitación a ordenar tu vida práctica, a poner límites sanos y a sostener los hábitos que te hacen bien.',
    pregunta: '¿Qué hábito pequeño te sostendría si lo mantuvieras?',
  },
]

/** Qué dice cada dígito por separado. */
export const DIGITOS: Record<string, string> = {
  '0': 'Potencial, origen y ciclo completo: el espacio en blanco antes de empezar.',
  '1': 'Iniciativa, voluntad e independencia: el punto de partida.',
  '2': 'Equilibrio, pareja y cooperación: lo que se construye entre dos.',
  '3': 'Creatividad, comunicación y alegría: la energía que se expresa.',
  '4': 'Estructura, constancia y seguridad: los cimientos.',
  '5': 'Cambio, libertad y curiosidad: el movimiento.',
  '6': 'Hogar, cuidado y responsabilidad: el equilibrio con los demás.',
  '7': 'Introspección, búsqueda y silencio: la mirada hacia dentro.',
  '8': 'Poder personal, trabajo y abundancia: dar y recibir.',
  '9': 'Culminación, generosidad y cierre: soltar para completar.',
}

export const MAX_DIGITOS = 6

/** Deja solo los dígitos («11:11» → «1111») y comprueba que haya entre 1 y MAX_DIGITOS. */
export function normalizarNumero(texto: string): string | null {
  const limpio = texto.replace(/\D/g, '')
  if (limpio.length === 0 || limpio.length > MAX_DIGITOS) return null
  return limpio
}

export const buscarNumero = (numero: string): NumeroAngelical | undefined => NUMEROS.find(n => n.numero === numero)

export type Patron = 'iguales' | 'ascendente' | 'descendente' | 'espejo'

export interface Lectura {
  numero: string
  /** Dígitos distintos en orden de aparición */
  digitos: string[]
  /** Cadena de sumas hasta un solo dígito: 1234 → [10, 1]. Vacía si ya es de un dígito. */
  reduccion: number[]
  raiz: number
  /** Número maestro (11, 22 o 33) por el que pasa la cadena de sumas, si lo hay */
  maestro: 11 | 22 | 33 | null
  patron: Patron | null
}

export function leerNumero(numero: string): Lectura {
  const ds = numero.split('').map(Number)
  const digitos = [...new Set(numero.split(''))]

  const reduccion: number[] = []
  let suma = ds.reduce((a, b) => a + b, 0)
  if (numero.length > 1) {
    reduccion.push(suma)
    while (suma > 9) {
      suma = String(suma).split('').reduce((a, b) => a + Number(b), 0)
      reduccion.push(suma)
    }
  }
  const raiz = numero.length > 1 ? reduccion[reduccion.length - 1] : ds[0]
  const maestro = ([11, 22, 33] as const).find(m => reduccion.slice(0, -1).includes(m)) ?? null

  let patron: Patron | null = null
  if (numero.length > 1) {
    if (digitos.length === 1) patron = 'iguales'
    else if (ds.every((d, i) => i === 0 || d === ds[i - 1] + 1)) patron = 'ascendente'
    else if (ds.every((d, i) => i === 0 || d === ds[i - 1] - 1)) patron = 'descendente'
    else if (numero === numero.split('').reverse().join('')) patron = 'espejo'
  }
  return { numero, digitos, reduccion, raiz, maestro, patron }
}

// ── SEO y rutas ──────────────────────────────────────────────

export const RUTA_INDICE = '/numeros-angelicales'
export const rutaDeNumero = (numero: string) => `${RUTA_INDICE}/${numero}`

export const SEO_INDICE: Pagina = {
  titulo: 'Números angelicales: qué significan',
  descripcion: 'Qué significan el 111, el 444, el 1111 y otros números que se repiten, desde la tradición y la numerología, y cómo leer cualquier número.',
}

export const SEO_NUMERO: Pagina = {
  titulo: 'Número {0}: significado angelical',
  descripcion: 'Qué significa ver el {0} una y otra vez según la numerología y la tradición popular: «{1}». Y una pregunta para reflexionar.',
}

/** Número sin ficha propia: se puede leer, pero no se indexa. */
export const seoDeLectura = (numero: string): Pagina => ({
  titulo: 'Número {0}: lectura dígito a dígito',
  descripcion: 'Lectura simbólica del número {0}, dígito a dígito y por la suma de sus cifras, según la numerología.',
  vars: [numero],
})

export const seoDeNumero = (n: NumeroAngelical): Pagina => ({
  ...SEO_NUMERO,
  vars: [n.numero, n.titulo],
})

/** Todas las rutas públicas de los números (las usa el prerenderizado y el sitemap). */
export function rutasAngelicales(): { ruta: string; pagina: Pagina }[] {
  return [
    { ruta: RUTA_INDICE, pagina: SEO_INDICE },
    ...NUMEROS.map(n => ({ ruta: rutaDeNumero(n.numero), pagina: seoDeNumero(n) })),
  ]
}
