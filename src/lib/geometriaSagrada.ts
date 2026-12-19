// src/lib/geometriaSagrada.ts
// ============================================================
// Semitua — Geometría sagrada
// Diez figuras (cinco planas y los cinco sólidos platónicos) que se DIBUJAN en el navegador a partir de su construcción matemática:
// círculos y rectas para las planas, vértices y aristas calculados para los sólidos, que la persona puede girar.
// Cada ficha separa tres capas, para no mezclar lo que se puede comprobar con lo que se cuenta o se interpreta:
//   · «matematica»: lo que se puede comprobar con una regla y un compás (o con la prueba de esta herramienta);
//   · «historia»: lo que dicen fuentes concretas (Euclides, Platón, Fibonacci…) y lo que es una lectura moderna;
//   · «reflexion»: una invitación a pensar, nunca una predicción, un efecto sobre la salud ni un poder de la forma.
// Sin IA y sin red. Módulo puro (sin React ni red): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import type { Pagina } from './seoPaginas'

export const RUTA_GEOMETRIA = '/geometria-sagrada'

export const CATEGORIAS = ['Figuras planas', 'Sólidos platónicos'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export interface Figura {
  slug: string
  nombre: string
  categoria: Categoria
  icono: string
  /** Tres ideas asociadas, en una sola frase (una clave del diccionario) */
  palabras: string
  /** Lo que se puede comprobar */
  matematica: string
  /** Lo que dicen las fuentes, y qué es una lectura moderna */
  historia: string
  /** Una invitación a pensar */
  reflexion: string
}

export const TEXTO_NOTA = 'La geometría que ves es matemática y se puede comprobar. Los significados simbólicos vienen de tradiciones y de autores concretos, no de propiedades físicas: estas formas no curan, no protegen ni atraen nada. Aquí son una invitación a mirar y a pensar.'

export const FIGURAS: readonly Figura[] = [
  {
    slug: 'semilla-de-la-vida', nombre: 'Semilla de la vida', categoria: 'Figuras planas', icono: '🌱',
    palabras: 'origen, círculos y simetría',
    matematica: 'Son siete círculos iguales: uno central y seis alrededor, cada uno con su centro en el borde del central. Los centros de esos seis forman un hexágono regular cuyo lado mide lo mismo que el radio.',
    historia: 'Este dibujo de siete círculos aparece como ornamento en mosaicos romanos y en rosetones y piedras de iglesias medievales, donde se conoce como flor de seis pétalos. Que represente la «creación» es una lectura moderna: no hay una fuente antigua que la fije.',
    reflexion: 'Puede invitarte a pensar en cómo de una forma sencilla, repetida con paciencia, nace algo más grande, y en qué pequeño gesto repites tú.',
  },
  {
    slug: 'flor-de-la-vida', nombre: 'Flor de la vida', categoria: 'Figuras planas', icono: '🌼',
    palabras: 'conexión, repetición y red',
    matematica: 'Son 19 círculos iguales en una red hexagonal: cada uno pasa por el centro de sus vecinos. El dibujo se puede extender en todas direcciones y se encierra aquí en un círculo mayor.',
    historia: 'Patrones así se ven en ornamentos de distintas épocas y lugares; un ejemplo muy citado, de fecha discutida, son las marcas del templo de Osiris en Abidos (Egipto). Leonardo da Vinci dibujó en sus cuadernos círculos que se solapan de este modo. El nombre «flor de la vida» y su lectura espiritual son de finales del siglo XX.',
    reflexion: 'Puede invitarte a pensar en cómo los círculos de tu vida —familia, trabajo, amistades— se solapan con otros, y qué tienes en común con cada uno.',
  },
  {
    slug: 'vesica-piscis', nombre: 'Vesica piscis', categoria: 'Figuras planas', icono: '🐟',
    palabras: 'encuentro, intersección y umbral',
    matematica: 'Es la forma que queda donde se solapan dos círculos iguales cuando cada uno pasa por el centro del otro. Su altura es √3 veces su anchura, y con los dos centros y una de sus puntas se dibuja un triángulo equilátero.',
    historia: 'Su nombre latino significa «vejiga de pez». Euclides la usa en la primera proposición de sus «Elementos» (hacia 300 a. C.) para construir un triángulo equilátero. En el arte cristiano medieval, la mandorla, de forma parecida, rodea a Cristo o a la Virgen y su contorno aparece en arcos y ventanas góticas. Que sea una «puerta entre mundos» es una interpretación posterior.',
    reflexion: 'Puede invitarte a pensar en el espacio que compartes con alguien: qué hay en el solape de dos vidas y qué queda fuera de él en cada una.',
  },
  {
    slug: 'cubo-de-metatron', nombre: 'Cubo de Metatrón', categoria: 'Figuras planas', icono: '⬡',
    palabras: 'conexiones, estructura y orden',
    matematica: 'Se une con rectas cada centro de 13 círculos iguales (uno central, seis alrededor y otros seis más allá): todas las rectas posibles son 78. Se suele señalar que entre ellas se pueden trazar proyecciones de los cinco sólidos platónicos.',
    historia: 'El nombre viene de Metatrón, un ángel de la tradición mística judía. La figura tal como se dibuja hoy es moderna: se difundió en el siglo XX y no se conoce un diagrama antiguo igual. Se estudia como ejercicio de geometría y como imagen simbólica.',
    reflexion: 'Puede invitarte a pensar en cuántas conexiones hay entre las cosas que te importan y cuáles te gustaría hacer más visibles.',
  },
  {
    slug: 'espiral-aurea', nombre: 'Espiral áurea', categoria: 'Figuras planas', icono: '🐚',
    palabras: 'crecimiento, proporción y espiral',
    matematica: 'Se construye con cuadrados de lado 1, 1, 2, 3, 5, 8, 13… (la sucesión de Fibonacci) y un cuarto de circunferencia en cada uno. El cociente entre un número y el anterior se acerca a 1,618…, la razón áurea.',
    historia: 'Leonardo de Pisa, llamado Fibonacci, publicó la sucesión en su «Liber Abaci» (1202), aunque ya se conocía en la India. Euclides describió la «razón extrema y media» en los «Elementos». Se repite que el nautilo o las galaxias siguen esta espiral exacta, pero las medidas no lo confirman.',
    reflexion: 'Puede invitarte a pensar en el crecimiento que va de lo pequeño a lo grande sumando lo que ya tienes, paso a paso y sin saltarte etapas.',
  },
  {
    slug: 'tetraedro', nombre: 'Tetraedro', categoria: 'Sólidos platónicos', icono: '🔺',
    palabras: 'fuego, punta y energía',
    matematica: 'Sus caras son triángulos equiláteros iguales y en cada vértice se juntan tres. Es el sólido regular más sencillo y su dual es él mismo.',
    historia: 'Platón, en el «Timeo» (hacia 360 a. C.), lo asocia con el fuego por sus vértices agudos. Los cinco sólidos regulares se llaman platónicos, aunque se conocían antes; Euclides demuestra en el libro XIII de los «Elementos» que solo existen cinco.',
    reflexion: 'Puede invitarte a pensar en qué te da impulso y calor, y en cuándo ese fuego necesita una pausa.',
  },
  {
    slug: 'cubo', nombre: 'Cubo', categoria: 'Sólidos platónicos', icono: '🧊',
    palabras: 'tierra, base y estabilidad',
    matematica: 'Sus seis caras son cuadrados iguales y en cada vértice se juntan tres. Es el único sólido platónico que llena el espacio sin dejar huecos, apilado en cubos.',
    historia: 'Platón, en el «Timeo», lo asocia con la tierra, el más estable e inmóvil de los elementos. En la geometría antigua se llamaba hexaedro, «de seis caras».',
    reflexion: 'Puede invitarte a pensar en qué te da base y estabilidad, y en si hay algo de ella que te gustaría mover.',
  },
  {
    slug: 'octaedro', nombre: 'Octaedro', categoria: 'Sólidos platónicos', icono: '💎',
    palabras: 'aire, equilibrio y ligereza',
    matematica: 'Sus ocho caras son triángulos equiláteros iguales y en cada vértice se juntan cuatro. Es el dual del cubo: unir los centros de las caras de uno da el otro.',
    historia: 'Platón, en el «Timeo», lo asocia con el aire. Muchos cristales naturales, como la fluorita o el diamante en bruto, se presentan en forma de octaedro, algo que se puede comprobar con una lupa.',
    reflexion: 'Puede invitarte a pensar en qué espacio y ligereza necesitas, y qué ideas te gustaría dejar circular.',
  },
  {
    slug: 'dodecaedro', nombre: 'Dodecaedro', categoria: 'Sólidos platónicos', icono: '🌐',
    palabras: 'cosmos, totalidad y visión de conjunto',
    matematica: 'Sus doce caras son pentágonos regulares iguales y en cada vértice se juntan tres. Su dual es el icosaedro.',
    historia: 'En el «Timeo», Platón no lo asocia con ningún elemento: dice que el dios lo empleó para el conjunto del universo. El pentágono, que forma sus caras, fue un símbolo de los pitagóricos en su versión de estrella, el pentagrama.',
    reflexion: 'Puede invitarte a pensar en qué visión de conjunto une las cosas distintas de tu vida, y qué lugar ocupas en ella.',
  },
  {
    slug: 'icosaedro', nombre: 'Icosaedro', categoria: 'Sólidos platónicos', icono: '🎲',
    palabras: 'agua, fluidez y adaptación',
    matematica: 'Sus veinte caras son triángulos equiláteros iguales y en cada vértice se juntan cinco. Es el sólido platónico con más caras y el que más se parece a una esfera.',
    historia: 'Platón, en el «Timeo», lo asocia con el agua. En su «Mysterium Cosmographicum» (1596), Kepler encajó los cinco sólidos entre las órbitas de los seis planetas conocidos; el modelo no resistió las medidas posteriores.',
    reflexion: 'Puede invitarte a pensar en cómo fluyes ante el cambio y qué te ayuda a adaptarte sin perderte.',
  },
]

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const rutaDe = (f: Figura) => `${RUTA_GEOMETRIA}/${f.slug}`

export function figuraPorSlug(slug: string | undefined): Figura | null {
  return FIGURAS.find(f => f.slug === slug) ?? null
}

export const porCategoria = (c: Categoria | null) => (c ? FIGURAS.filter(f => f.categoria === c) : [...FIGURAS])

/** Busca por nombre, ideas y categoría, sin tildes ni mayúsculas. `textos` pasa los textos ya traducidos para buscar en el idioma elegido. */
export function buscar(consulta: string, categoria: Categoria | null = null, textos?: (clave: string) => string): Figura[] {
  const q = quitarTildes(consulta.trim())
  const base = porCategoria(categoria)
  if (!q) return base
  const tr = textos ?? ((x: string) => x)
  return base.filter(f => [f.nombre, f.palabras, f.categoria, tr(f.nombre), tr(f.palabras), tr(f.categoria)].some(c => quitarTildes(c).includes(q)))
}

/** Otras figuras de la misma categoría, empezando por la siguiente en la lista */
export function relacionadas(f: Figura, cuantas = 4): Figura[] {
  const mismas = FIGURAS.filter(x => x.categoria === f.categoria)
  const i = mismas.findIndex(x => x.slug === f.slug)
  return [...mismas.slice(i + 1), ...mismas.slice(0, i)].slice(0, cuantas)
}

// ── Figuras planas ───────────────────────────────────────────

export type Elemento =
  | { t: 'c'; cx: number; cy: number; r: number; fino?: boolean }
  | { t: 'l'; x1: number; y1: number; x2: number; y2: number; fino?: boolean }
  | { t: 'p'; d: string; fino?: boolean }

export interface Plana {
  /** [x, y, ancho, alto] del SVG, siempre cuadrado */
  vista: [number, number, number, number]
  /** Elementos en orden de construcción: el paso n dibuja los n primeros */
  elementos: Elemento[]
}

const SEN60 = Math.sqrt(3) / 2
const redondear = (n: number) => Math.round(n * 1e6) / 1e6
const cuadrada = (minX: number, minY: number, maxX: number, maxY: number, margen: number): [number, number, number, number] => {
  const lado = Math.max(maxX - minX, maxY - minY) + 2 * margen
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  return [redondear(cx - lado / 2), redondear(cy - lado / 2), redondear(lado), redondear(lado)]
}

/** Seis puntos a distancia `d` del origen, cada 60° empezando por la derecha (en coordenadas de pantalla, con la y hacia abajo) */
const hexagono = (d: number): [number, number][] =>
  Array.from({ length: 6 }, (_, k) => [redondear(d * Math.cos((k * Math.PI) / 3)), redondear(-d * Math.sin((k * Math.PI) / 3))])

function semilla(): Plana {
  const centros: [number, number][] = [[0, 0], ...hexagono(1)]
  return { vista: cuadrada(-2, -2, 2, 2, 0.15), elementos: centros.map(([cx, cy]) => ({ t: 'c', cx, cy, r: 1 })) }
}

function flor(): Plana {
  const centros: { x: number; y: number; anillo: number; ang: number }[] = []
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const anillo = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
      if (anillo > 2) continue
      const x = q + r / 2
      const y = r * SEN60
      centros.push({ x: redondear(x), y: redondear(y), anillo, ang: (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI) })
    }
  }
  centros.sort((a, b) => a.anillo - b.anillo || a.ang - b.ang)
  const elementos: Elemento[] = centros.map(c => ({ t: 'c', cx: c.x, cy: c.y, r: 1 }))
  elementos.push({ t: 'c', cx: 0, cy: 0, r: 3 })
  return { vista: cuadrada(-3, -3, 3, 3, 0.15), elementos }
}

/** Los dos centros, y la punta de arriba, de la vesica piscis (lado del triángulo equilátero = 1) */
export const VESICA = { A: [-0.5, 0] as [number, number], B: [0.5, 0] as [number, number], C: [0, -SEN60] as [number, number] }

function vesica(): Plana {
  const [ax, ay] = VESICA.A
  const [bx, by] = VESICA.B
  const [cx, cy] = VESICA.C
  const elementos: Elemento[] = [
    { t: 'c', cx: ax, cy: ay, r: 1 },
    { t: 'c', cx: bx, cy: by, r: 1 },
    { t: 'l', x1: ax, y1: ay, x2: bx, y2: by },
    { t: 'l', x1: ax, y1: ay, x2: cx, y2: cy },
    { t: 'l', x1: bx, y1: by, x2: cx, y2: cy },
    { t: 'l', x1: cx, y1: cy, x2: cx, y2: redondear(-cy) },
  ]
  return { vista: cuadrada(-1.5, -1, 1.5, 1, 0.2), elementos }
}

/** Los 13 centros del cubo de Metatrón: uno central, seis a distancia 1 y seis a distancia 2 (círculos de radio 0,5) */
export function centrosMetatron(): [number, number][] {
  return [[0, 0], ...hexagono(1), ...hexagono(2)]
}

function metatron(): Plana {
  const centros = centrosMetatron()
  const elementos: Elemento[] = centros.map(([cx, cy]) => ({ t: 'c', cx, cy, r: 0.5 }))
  for (let i = 0; i < centros.length; i++) {
    for (let j = i + 1; j < centros.length; j++) {
      elementos.push({ t: 'l', x1: centros[i][0], y1: centros[i][1], x2: centros[j][0], y2: centros[j][1], fino: true })
    }
  }
  return { vista: cuadrada(-2.5, -2.5, 2.5, 2.5, 0.15), elementos }
}

/** Lados de los cuadrados de la espiral: la sucesión de Fibonacci */
export const LADOS_ESPIRAL = [1, 1, 2, 3, 5, 8, 13, 21, 34] as const

export interface CuadradoEspiral {
  lado: number
  /** Esquinas en coordenadas matemáticas (y hacia arriba) */
  x0: number; y0: number; x1: number; y1: number
  centro: [number, number]
  inicio: [number, number]
  fin: [number, number]
}

/**
 * Cuadrados de la espiral áurea. Cada uno se pega al conjunto anterior (derecha, arriba, izquierda, abajo, y vuelta a empezar) y
 * lleva un cuarto de circunferencia que continúa el anterior. El primero hace de «abajo» para que el segundo vaya a la derecha.
 */
export function cuadradosEspiral(): CuadradoEspiral[] {
  const res: CuadradoEspiral[] = []
  let minX = 0, minY = 0, maxX = 0, maxY = 0
  LADOS_ESPIRAL.forEach((s, k) => {
    let x0 = 0, y0 = 0
    const dir = k === 0 ? 'abajo' : (['derecha', 'arriba', 'izquierda', 'abajo'] as const)[(k - 1) % 4]
    if (k > 0) {
      if (dir === 'derecha') { x0 = maxX; y0 = minY }
      else if (dir === 'arriba') { x0 = minX; y0 = maxY }
      else if (dir === 'izquierda') { x0 = minX - s; y0 = minY }
      else { x0 = minX; y0 = minY - s }
    }
    const x1 = x0 + s, y1 = y0 + s
    // Cada giro de 90° a la izquierda cambia el centro del arco y sus extremos de esquina
    const [centro, inicio, fin]: [number, number][] =
      dir === 'derecha' ? [[x0, y1], [x0, y0], [x1, y1]]
      : dir === 'arriba' ? [[x0, y0], [x1, y0], [x0, y1]]
      : dir === 'izquierda' ? [[x1, y0], [x1, y1], [x0, y0]]
      : [[x1, y1], [x0, y1], [x1, y0]]
    res.push({ lado: s, x0, y0, x1, y1, centro, inicio, fin })
    if (k === 0) { minX = x0; minY = y0; maxX = x1; maxY = y1 } else {
      minX = Math.min(minX, x0); minY = Math.min(minY, y0); maxX = Math.max(maxX, x1); maxY = Math.max(maxY, y1)
    }
  })
  return res
}

function espiral(): Plana {
  const cs = cuadradosEspiral()
  const elementos: Elemento[] = []
  for (const c of cs) {
    // La y se invierte para dibujar en pantalla; en pantalla el giro sigue siendo a la izquierda (sweep 0)
    elementos.push({ t: 'p', d: `M${c.x0} ${-c.y0}H${c.x1}V${-c.y1}H${c.x0}Z`, fino: true })
    elementos.push({ t: 'p', d: `M${c.inicio[0]} ${-c.inicio[1]}A${c.lado} ${c.lado} 0 0 0 ${c.fin[0]} ${-c.fin[1]}` })
  }
  const minX = Math.min(...cs.map(c => c.x0)), maxX = Math.max(...cs.map(c => c.x1))
  const minY = Math.min(...cs.map(c => c.y0)), maxY = Math.max(...cs.map(c => c.y1))
  return { vista: cuadrada(minX, -maxY, maxX, -minY, 0.5), elementos }
}

const PLANAS: Record<string, () => Plana> = {
  'semilla-de-la-vida': semilla, 'flor-de-la-vida': flor, 'vesica-piscis': vesica, 'cubo-de-metatron': metatron, 'espiral-aurea': espiral,
}

export function construirPlana(slug: string): Plana | null {
  const f = PLANAS[slug]
  return f ? f() : null
}

// ── Sólidos platónicos ───────────────────────────────────────

export type Punto3 = [number, number, number]

export interface Solido {
  vertices: Punto3[]
  aristas: [number, number][]
}

const FI = (1 + Math.sqrt(5)) / 2

const OCHO: Punto3[] = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]]

function vertices(slug: string): Punto3[] {
  switch (slug) {
    case 'tetraedro': return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]
    case 'cubo': return OCHO
    case 'octaedro': return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
    case 'dodecaedro': {
      const a = 1 / FI
      const res: Punto3[] = [...OCHO]
      for (const s of [1, -1]) for (const u of [1, -1]) {
        res.push([0, s * a, u * FI], [s * a, u * FI, 0], [u * FI, 0, s * a])
      }
      return res
    }
    case 'icosaedro': {
      const res: Punto3[] = []
      for (const s of [1, -1]) for (const u of [1, -1]) res.push([0, s, u * FI], [s, u * FI, 0], [u * FI, 0, s])
      return res
    }
    default: return []
  }
}

/** Sólido con los vértices escalados para caber en una esfera de radio 1 y las aristas halladas como los pares de vértices más cercanos */
export function construirSolido(slug: string): Solido | null {
  const bruto = vertices(slug)
  if (bruto.length === 0) return null
  const radio = Math.max(...bruto.map(v => Math.hypot(v[0], v[1], v[2])))
  const vs = bruto.map(v => [redondear(v[0] / radio), redondear(v[1] / radio), redondear(v[2] / radio)] as Punto3)
  const dist = (a: Punto3, b: Punto3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  let minima = Infinity
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) minima = Math.min(minima, dist(vs[i], vs[j]))
  const aristas: [number, number][] = []
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (dist(vs[i], vs[j]) < minima * 1.001) aristas.push([i, j])
  return { vertices: vs, aristas }
}

export interface DatosSolido {
  vertices: number
  aristas: number
  /** Las caras salen de la fórmula de Euler (V − A + C = 2), no se cuentan a mano */
  caras: number
  /** Aristas que llegan a cada vértice (el mismo en todos) */
  porVertice: number
}

export function datosSolido(s: Solido): DatosSolido {
  const grados = s.vertices.map((_, i) => s.aristas.filter(a => a[0] === i || a[1] === i).length)
  return { vertices: s.vertices.length, aristas: s.aristas.length, caras: 2 - s.vertices.length + s.aristas.length, porVertice: grados[0] }
}

/** Gira un punto `ay` radianes alrededor del eje vertical y luego `ax` alrededor del horizontal */
export function rotar(p: Punto3, ax: number, ay: number): Punto3 {
  const [x, y, z] = p
  const x1 = x * Math.cos(ay) + z * Math.sin(ay)
  const z1 = -x * Math.sin(ay) + z * Math.cos(ay)
  const y2 = y * Math.cos(ax) - z1 * Math.sin(ax)
  const z2 = y * Math.sin(ax) + z1 * Math.cos(ax)
  return [x1, y2, z2]
}

/** Vértices ya girados, listos para dibujar (la x hacia la derecha, la y hacia arriba y la z hacia el observador) */
export const girarSolido = (s: Solido, ax: number, ay: number): Punto3[] => s.vertices.map(v => rotar(v, ax, ay))

// ── SEO ──────────────────────────────────────────────────────

export const SEO_GEOMETRIA: Pagina = {
  titulo: 'Geometría sagrada: figuras y sólidos platónicos',
  descripcion: 'Dibuja la flor de la vida, el cubo de Metatrón y la espiral áurea paso a paso y gira los cinco sólidos platónicos. Matemática, historia real y reflexión. Gratis y sin registrarte.',
}

export const seoDeFigura = (f: Figura): Pagina => ({
  titulo: '{0}: geometría y significado',
  descripcion: 'Cómo se construye {0}, qué se sabe de su historia y qué puede invitarte a pensar. Gratis, interactivo y sin registrarte.',
  vars: [f.nombre],
})

/** Rutas públicas de la herramienta (las usan el prerenderizado y el sitemap): el índice y una ficha por figura */
export function rutasGeometria(): { ruta: string; pagina: Pagina }[] {
  return [{ ruta: RUTA_GEOMETRIA, pagina: SEO_GEOMETRIA }, ...FIGURAS.map(f => ({ ruta: rutaDe(f), pagina: seoDeFigura(f) }))]
}
