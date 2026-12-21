// src/lib/lilithContenido.ts
// ============================================================
// Semitua — Lilith: contenido de apoyo (casas, certeza de las fuentes, glosario, errores frecuentes y lectura de aspectos)
// Módulo puro, sin React. Todo es reflexión: siempre «Puede invitarte a…», nunca predicción ni diagnóstico.
// La historia con sus fuentes vive en `lilith.ts` (HITOS); aquí se le añade el grado de certeza de cada una.
// ============================================================

/** Fecha en que se revisó por última vez el contenido histórico y de fuentes (AAAA-MM-DD). */
export const FECHA_REVISION = '2026-12-21'

// ── Certeza de las fuentes ───────────────────────────────────

export type Certeza = 'documentado' | 'debatido' | 'moderna'

export const ETIQUETA_CERTEZA: Record<Certeza, string> = {
  documentado: 'Fuente documentada',
  debatido: 'Punto debatido',
  moderna: 'Lectura moderna',
}

export const EXPLICA_CERTEZA: Record<Certeza, string> = {
  documentado: 'Existe un texto o un objeto concreto que se puede consultar.',
  debatido: 'Hay fuentes, pero las estudiosas no se ponen de acuerdo en cómo leerlas.',
  moderna: 'Es una interpretación reciente, no una afirmación de las fuentes antiguas.',
}

/** Certeza de cada hito de `HITOS`, por id. */
export const CERTEZA_HITO: Record<string, Certeza> = {
  mesopotamia: 'debatido',
  isaias: 'documentado',
  talmud: 'documentado',
  'ben-sira': 'documentado',
  astrologia: 'documentado',
  feminismo: 'moderna',
}

export const NOTA_REVISION = 'Contenido histórico revisado el {0}. Si ves un dato dudoso, las fuentes de cada tarjeta te permiten contrastarlo.'

// ── Las doce casas ───────────────────────────────────────────

/** Una lectura por casa (índice 0 = casa 1). Son preguntas para pensar, no rasgos ni pronósticos. */
export const REFLEXION_CASAS: readonly string[] = [
  'Lilith en la casa 1 puede invitarte a mirar cómo te muestras ante los demás y qué partes de ti recortas para encajar.',
  'Lilith en la casa 2 puede invitarte a mirar tu relación con el dinero, los recursos y lo que valoras de ti sin pedir permiso.',
  'Lilith en la casa 3 puede invitarte a mirar lo que piensas y lo que dices, y qué palabras te guardas con tu entorno cercano.',
  'Lilith en la casa 4 puede invitarte a mirar el hogar y la familia: lo que nunca se habló y lo que necesitas para sentirte en tu sitio.',
  'Lilith en la casa 5 puede invitarte a mirar cuánto te permites jugar, crear y disfrutar sin tener que justificarlo.',
  'Lilith en la casa 6 puede invitarte a mirar el trabajo diario, el cuidado de tu cuerpo y los límites que te cuesta poner a lo que se te pide.',
  'Lilith en la casa 7 puede invitarte a mirar lo que callas para sostener un vínculo y el lugar que te gustaría ocupar en él.',
  'Lilith en la casa 8 puede invitarte a mirar la intimidad, lo compartido y lo intenso: qué muestras y qué guardas bajo llave.',
  'Lilith en la casa 9 puede invitarte a mirar tus creencias y tus viajes: qué verdades son tuyas y cuáles son heredadas.',
  'Lilith en la casa 10 puede invitarte a mirar tu vocación y tu imagen pública, y la ambición que sientes aparte de lo que se espera de ti.',
  'Lilith en la casa 11 puede invitarte a mirar tus amistades y tus grupos: dónde perteneces de verdad y dónde finges encajar.',
  'Lilith en la casa 12 puede invitarte a mirar lo que no se ve: qué necesitas en soledad y qué cargas en silencio.',
]

// ── Glosario ─────────────────────────────────────────────────

export interface TerminoGlosario { termino: string; definicion: string }

export const GLOSARIO: readonly TerminoGlosario[] = [
  { termino: 'Apogeo', definicion: 'El punto de la órbita de la Luna más lejano a la Tierra. La dirección de ese punto es lo que la astrología llama Lilith.' },
  { termino: 'Perigeo', definicion: 'El punto de la órbita de la Luna más cercano a la Tierra. Es el opuesto del apogeo.' },
  { termino: 'Ápsides', definicion: 'El apogeo y el perigeo juntos: la línea que une el punto más lejano y el más cercano de una órbita.' },
  { termino: 'Osculante', definicion: 'Una órbita «osculante» es la elipse que, en un instante dado, coincide con la posición y la velocidad reales de la Luna. Cambia a cada momento.' },
  { termino: 'Interpolación', definicion: 'Una forma de suavizar una curva que oscila, ajustando una línea que pasa entre los puntos. Algunos programas la usan para una Lilith «interpolada»; Semitua no la calcula.' },
  { termino: 'Longitud eclíptica', definicion: 'La posición de un punto a lo largo del zodiaco, medida de 0° a 360° desde el inicio de Aries. Cada signo ocupa 30°.' },
  { termino: 'Orbe', definicion: 'La distancia máxima, en grados, a la que se considera que dos puntos «hacen» un aspecto. Cuanto menor es el orbe, más cerrado y más exacto es el aspecto.' },
]

// ── Mitos y errores frecuentes ───────────────────────────────

export interface ErrorFrecuente { creencia: string; realidad: string }

export const ERRORES_FRECUENTES: readonly ErrorFrecuente[] = [
  {
    creencia: 'Lilith es un planeta o un asteroide.',
    realidad: 'En astrología es un punto calculado: la dirección del apogeo de la Luna. El asteroide Lilith (1181) existe, pero es otra cosa.',
  },
  {
    creencia: 'La «primera esposa de Adán» es un mito antiguo.',
    realidad: 'Ese relato sale del Alfabeto de Ben Sira, un libro medieval. Las menciones antiguas son de otra clase.',
  },
  {
    creencia: 'La Lilith media y la verdadera tienen que coincidir.',
    realidad: 'Miden cosas distintas: la media sigue la tendencia y la verdadera, el instante. Pueden separarse hasta unos 30°.',
  },
  {
    creencia: 'Todos los programas dan la misma posición.',
    realidad: 'Depende del método (media, verdadera u otras variantes) y de las efemérides. Si tu programa dice otro signo, mira qué método usa.',
  },
  {
    creencia: 'Lilith en un signo o en una casa anuncia lo que te va a pasar.',
    realidad: 'Es un símbolo para reflexionar. No predice sucesos ni dice cómo eres.',
  },
]

// ── Aspectos: qué puede invitarte a mirar cada uno ───────────

export const LECTURA_ASPECTO: Record<string, string> = {
  conjuncion: 'Lilith y este punto están casi juntos: puede invitarte a mirar cómo conviven en ti y cuál de los dos suele llevar la voz.',
  sextil: 'Un sextil es una puerta abierta: puede invitarte a mirar qué se facilita cuando dejas que estos dos puntos se hablen.',
  cuadratura: 'Una cuadratura marca una tensión: puede invitarte a mirar dónde estos dos puntos tiran en direcciones distintas y qué te piden.',
  trigono: 'Un trígono suele sentirse natural, tanto que a veces pasa desapercibido: puede invitarte a mirar qué haces ya con esta facilidad.',
  oposicion: 'Una oposición pone a cada punto en un extremo: puede invitarte a mirar cómo moverte entre los dos sin elegir solo uno.',
  semisextil: 'Un contacto leve de 30°: puede invitarte a mirar un matiz pequeño que se repite.',
  semicuadratura: 'Un roce de 45°: puede invitarte a mirar una fricción menor pero constante.',
  sesquicuadratura: 'Un roce de 135°: puede invitarte a mirar una incomodidad que vuelve a aparecer.',
  quincuncio: 'Un quincuncio (150°) junta dos puntos que no comparten lenguaje: puede invitarte a mirar qué ajuste pide la relación entre ellos.',
}

/** Tema que toca Lilith con cada punto, en una frase corta. */
export const TEMA_OBJETIVO: Record<string, string> = {
  Sol: 'Con el Sol, el tema es la identidad y las ganas de ser.',
  Luna: 'Con la Luna, el tema son las emociones y la necesidad de sentirte a salvo.',
  Mercurio: 'Con Mercurio, el tema es cómo piensas y lo que dices.',
  Venus: 'Con Venus, el tema es lo que valoras y cómo te vinculas.',
  Marte: 'Con Marte, el tema es la acción, el deseo y el enfado.',
  Júpiter: 'Con Júpiter, el tema es lo que crees y lo que te expande.',
  Saturno: 'Con Saturno, el tema son los límites, las normas y la responsabilidad.',
  Urano: 'Con Urano, el tema es la libertad y lo que rompe lo establecido.',
  Neptuno: 'Con Neptuno, el tema son los sueños y los límites difusos.',
  Plutón: 'Con Plutón, el tema es lo profundo, la transformación y el poder.',
  'Nodo Norte': 'Con el Nodo Norte, el tema es hacia dónde sientes que quieres crecer.',
  Ascendente: 'Con el Ascendente, el tema es cómo te presentas al mundo.',
  'Medio Cielo': 'Con el Medio Cielo, el tema es tu vocación y tu lugar en el mundo.',
}

export const TEXTO_PESOS =
  'Cómo leer las tres capas juntas: el signo habla del cómo, la casa del dónde y los aspectos del con qué. Los aspectos más cerrados, de menos de 1°, son los que más pesan. Es una guía de lectura, no una medida.'
