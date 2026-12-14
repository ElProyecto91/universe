// src/lib/marsella.ts
// ============================================================
// Semitua — Tarot de Marsella (baraja de Jean Dodal)
// Datos puros (sin red, sin IA y sin estado): los usan la página pública y el prerenderizado de
// cabeceras SEO. Los nombres, las palabras clave y los mensajes son los mismos que ya tiene el
// resto de la app (taro78.ts y tarotDiario.tsx), así que ya están traducidos; aquí solo se
// ordenan según la baraja de Marsella y se les asigna su imagen.
//
// Las imágenes (public/marsella/) son los escaneos de la baraja de Jean Dodal (Lyon, hacia
// 1701–1715) que conserva la Biblioteca Nacional de Francia (Gallica), de dominio público,
// tomados de Wikimedia Commons. Se generan con scripts/marsella-imagenes.mjs.
//
// El significado es el de la tradición moderna y es simbólico: reflexión, nunca predicción.
// ============================================================

import type { Pagina } from './seoPaginas'
import { ARCANOS_MAYORES } from './motores/tarotDiario'
import { ARCANOS_MENORES, PALOS_INFO } from './motores/taro78'

export const RUTA_MARSELLA = '/tarot-marsella'
export const DORSO = '/marsella/dorso.webp'
/** Proporción de las láminas (ancho / alto) y tamaño con que se guardan, para reservar el hueco antes de que carguen. */
export const LAMINA = { ancho: 360, alto: 650 } as const

export type Palo = 'bastos' | 'copas' | 'espadas' | 'oros'
export const PALOS: readonly Palo[] = ['bastos', 'copas', 'espadas', 'oros']

export interface CartaMarsella {
  /** «m00»…«m21» y «bastos-01»…«oros-14». Es también el nombre del archivo de la imagen. */
  id: string
  /** Dirección de su ficha: «el-loco», «as-de-bastos». */
  slug: string
  /** Nombre en español (es también la clave del diccionario de idiomas). */
  nombre: string
  /** Nombre tradicional del Tarot de Marsella, en francés. */
  original: string
  arcano: 'mayor' | 'menor'
  /** Número romano del arcano mayor, o «As», «2»…«10», «Valet», «Cavalier», «Reine» y «Roi» en las menores. */
  numero: string
  palo?: Palo
  /** Palabras clave separadas por « · » */
  keywords: string
  /** Mensaje para reflexionar (solo los arcanos mayores lo tienen). */
  mensaje?: string
  imagen: string
}

/** «Bastos» → «bastos»; «Las Estrellas» → «las-estrellas». */
export function slugDeCarta(texto: string): string {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']

// Orden y nombres de la baraja de Marsella. Difiere de la de Rider-Waite en dos cartas: la Justicia es
// la VIII y la Fuerza la XI (en Rider-Waite van al revés). Por eso se enlaza por NOMBRE y no por posición.
const MAYORES: ReadonlyArray<{ nombre: string; original: string }> = [
  { nombre: 'El Loco', original: 'Le Fol' },
  { nombre: 'El Mago', original: 'Le Bateleur' },
  { nombre: 'La Sacerdotisa', original: 'La Papesse' },
  { nombre: 'La Emperatriz', original: 'L’Impératrice' },
  { nombre: 'El Emperador', original: 'L’Empereur' },
  { nombre: 'El Sumo Sacerdote', original: 'Le Pape' },
  { nombre: 'Los Amantes', original: 'L’Amoureux' },
  { nombre: 'El Carro', original: 'Le Chariot' },
  { nombre: 'La Justicia', original: 'La Justice' },
  { nombre: 'El Ermitaño', original: 'L’Hermite' },
  { nombre: 'La Rueda de la Fortuna', original: 'La Roue de Fortune' },
  { nombre: 'La Fuerza', original: 'La Force' },
  { nombre: 'El Colgado', original: 'Le Pendu' },
  { nombre: 'La Muerte', original: 'L’Arcane sans nom' },
  { nombre: 'La Templanza', original: 'Tempérance' },
  { nombre: 'El Diablo', original: 'Le Diable' },
  { nombre: 'La Torre', original: 'La Maison Dieu' },
  { nombre: 'La Estrella', original: 'L’Étoile' },
  { nombre: 'La Luna', original: 'La Lune' },
  { nombre: 'El Sol', original: 'Le Soleil' },
  { nombre: 'El Juicio', original: 'Le Jugement' },
  { nombre: 'El Mundo', original: 'Le Monde' },
]

const RANGOS_FR = ['As', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix', 'Valet', 'Cavalier', 'Reine', 'Roi']
const NUMERO_MENOR = ['As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Cavalier', 'Reine', 'Roi']
const PALO_FR: Record<Palo, string> = { bastos: 'Bâtons', copas: 'Coupes', espadas: 'Épées', oros: 'Deniers' }

function construir(): CartaMarsella[] {
  const lista: CartaMarsella[] = []

  MAYORES.forEach((m, i) => {
    const base = ARCANOS_MAYORES.find(a => a.nombre === m.nombre)
    if (!base) throw new Error(`Falta el arcano «${m.nombre}» en tarotDiario.tsx`)
    const id = `m${String(i).padStart(2, '0')}`
    lista.push({
      id, slug: slugDeCarta(m.nombre), nombre: m.nombre, original: m.original, arcano: 'mayor', numero: ROMANOS[i],
      keywords: base.keywords, mensaje: base.mensaje, imagen: `/marsella/${id}.webp`,
    })
  })

  for (const palo of PALOS) {
    ARCANOS_MENORES[palo].forEach((c, i) => {
      const id = `${palo}-${String(i + 1).padStart(2, '0')}`
      lista.push({
        id, slug: slugDeCarta(c.nombre), nombre: c.nombre, original: [RANGOS_FR[i], 'de', PALO_FR[palo]].join(' '), arcano: 'menor',
        numero: NUMERO_MENOR[i], palo, keywords: c.keywords, imagen: `/marsella/${id}.webp`,
      })
    })
  }
  return lista
}

/** Las 78 cartas, en el orden de la baraja: 22 arcanos mayores y, de cada palo, del As al Rey. */
export const CARTAS: readonly CartaMarsella[] = construir()

export const buscarCarta = (slug: string | undefined): CartaMarsella | undefined => CARTAS.find(c => c.slug === slug)
export const rutaDeCarta = (c: Pick<CartaMarsella, 'slug'>) => `${RUTA_MARSELLA}/${c.slug}`

export interface Grupo { id: 'mayores' | Palo; titulo: string; cartas: readonly CartaMarsella[] }

/** Los cinco grupos en que se enseña la baraja. Los títulos de palo son los del resto de la app. */
export function grupos(): Grupo[] {
  return [
    { id: 'mayores', titulo: 'Arcanos mayores', cartas: CARTAS.filter(c => c.arcano === 'mayor') },
    ...PALOS.map(p => ({ id: p, titulo: PALOS_INFO[p].nombre, cartas: CARTAS.filter(c => c.palo === p) })),
  ]
}

export function vecinas(c: CartaMarsella): { anterior: CartaMarsella; siguiente: CartaMarsella } {
  const i = CARTAS.findIndex(x => x.id === c.id)
  return { anterior: CARTAS[(i + CARTAS.length - 1) % CARTAS.length], siguiente: CARTAS[(i + 1) % CARTAS.length] }
}

// ── Tirada ───────────────────────────────────────────────────

/** Entero al azar en [0, n) sin sesgo, con el generador del navegador (o de Node) si existe. */
export function enteroAlAzar(n: number): number {
  const c = (globalThis as { crypto?: Crypto }).crypto
  if (!c?.getRandomValues) return Math.floor(Math.random() * n)
  const tope = Math.floor(0x100000000 / n) * n
  const buf = new Uint32Array(1)
  do { c.getRandomValues(buf) } while (buf[0] >= tope)
  return buf[0] % n
}

/** `cuantas` cartas distintas, sin invertidas (el Tarot de Marsella no las usa de forma tradicional). */
export function sacar(cuantas: number, azar: (n: number) => number = enteroAlAzar): CartaMarsella[] {
  if (!Number.isInteger(cuantas) || cuantas < 1 || cuantas > CARTAS.length) throw new Error('Número de cartas no válido')
  const baraja = [...CARTAS]
  for (let i = baraja.length - 1; i > 0; i--) {
    const j = azar(i + 1)
    ;[baraja[i], baraja[j]] = [baraja[j], baraja[i]]
  }
  return baraja.slice(0, cuantas)
}

// ── SEO ──────────────────────────────────────────────────────

export const SEO_INDICE_MARSELLA: Pagina = {
  titulo: 'Tarot de Marsella: tirada gratis y las 78 cartas',
  descripcion: 'Saca una carta o una tirada de tres con el Tarot de Marsella de Jean Dodal (Lyon, hacia 1701) y consulta las 78 cartas, con su significado para reflexionar.',
}

export const seoDeCarta = (c: CartaMarsella): Pagina => ({
  titulo: '{0} en el Tarot de Marsella: significado',
  descripcion: 'Significado de {0} ({1}) en el Tarot de Marsella de Jean Dodal: palabras clave y una invitación a reflexionar.',
  vars: [c.nombre, c.original],
})

export function rutasMarsella(): { ruta: string; pagina: Pagina }[] {
  return [
    { ruta: RUTA_MARSELLA, pagina: SEO_INDICE_MARSELLA },
    ...CARTAS.map(c => ({ ruta: rutaDeCarta(c), pagina: seoDeCarta(c) })),
  ]
}
