// src/lib/enciclopedia.ts
// ============================================================
// Semitua — Enciclopedia: fichas públicas a partir de los datos que la app ya tiene
//
// Cada ficha es una página con URL propia (/enciclopedia/<categoría>/<ficha>), abierta a todo el mundo y
// sin IA. No se escribe texto nuevo: se reutiliza el de las herramientas (cristales, chakras, runas y
// ogham), que ya está traducido. Sin dependencias de React ni del navegador: lo carga también
// scripts/prerender-seo.mjs desde Node para escribir las metaetiquetas y el sitemap.
// ============================================================

import { CRISTALES } from './motores/cristales'
import { CHAKRAS } from './motores/chakras'
import { RUNAS } from './motores/runas'
import { OGHAM } from './motores/ogham'
import { CRISTALES_IMAGENES } from './cristales_imagenes'
import type { Pagina } from './seoPaginas'

export type CategoriaId = 'cristales' | 'chakras' | 'runas' | 'ogham'

export interface Seccion {
  titulo: string
  texto?: string
  lista?: string[]
  /** Pares título/texto (tradiciones). */
  items?: { titulo: string; texto: string }[]
}

export interface Ficha {
  categoria: CategoriaId
  slug: string
  titulo: string
  subtitulo?: string
  /** Emoji o letra que se pinta grande si no hay imagen. */
  simbolo?: string
  imagen?: string
  /** «A · B · C» tal como está en los datos. */
  palabrasClave: string
  secciones: Seccion[]
}

export interface Categoria {
  id: CategoriaId
  nombre: string
  descripcion: string
  icono: string
  /** Herramienta de la app que hace lecturas con estas fichas. */
  herramienta: string
  llamada: string
}

export const CATEGORIAS: readonly Categoria[] = [
  { id: 'cristales', nombre: 'Cristales', descripcion: 'Propiedades, usos y tradiciones de diez cristales.', icono: '💎', herramienta: '/cristales', llamada: 'Explorar los cristales' },
  { id: 'chakras', nombre: 'Chakras', descripcion: 'Los siete centros de energía y cómo trabajar cada uno.', icono: '🌈', herramienta: '/chakras', llamada: 'Consultar el Oráculo de chakras' },
  { id: 'runas', nombre: 'Runas', descripcion: 'Las 24 runas del Futhark antiguo y su significado.', icono: 'ᚱ', herramienta: '/runas', llamada: 'Hacer una tirada de runas' },
  { id: 'ogham', nombre: 'Ogham', descripcion: 'El alfabeto árbol irlandés: cada letra, un árbol.', icono: '🌳', herramienta: '/ogham', llamada: 'Consultar el Oráculo Ogham' },
]

/** «Amatista» → «amatista»; «Lapislázuli» → «lapislazuli»; «Cuarzo Rosa» → «cuarzo-rosa». */
export function slugDe(texto: string): string {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Imágenes de runas: mismas láminas que usa la herramienta de runas (public/runas/).
const RUNA_SVG: Record<string, string> = {
  Fehu: 'fehu', Uruz: 'uruz', Thurisaz: 'thurisaz', Ansuz: 'ansuz', Raidho: 'raido', Kenaz: 'kaunaz', Gebo: 'gebo',
  Wunjo: 'wunjo', Hagalaz: 'haglaz', Nauthiz: 'naudiz', Isa: 'isa', Jera: 'jeran', Eihwaz: 'iwaz', Perthro: 'pertho',
  Algiz: 'algiz', Sowilo: 'sowilo', Tiwaz: 'tiwaz', Berkano: 'berkanan', Ehwaz: 'ehwaz', Mannaz: 'mannaz',
  Laguz: 'laukaz', Ingwaz: 'ingwaz', Dagaz: 'dagaz', Othala: 'othalan',
}

// Láminas de Ogham que hay en public/ogham/ (las otras diez letras se pintan con su símbolo).
// La herramienta de Ogham llama «Dair» a la que los datos llaman «Duir» (el roble): es el mismo fichero.
const OGHAM_IMG: Record<string, string> = {
  Beith: 'beith', Luis: 'luis', Fearn: 'fearn', Sail: 'sail', Nion: 'nion', Huath: 'huath',
  Duir: 'dair', Tinne: 'tinne', Coll: 'coll', Quert: 'quert',
}

function fichasCristales(): Ficha[] {
  return Object.entries(CRISTALES).map(([nombre, c]) => ({
    categoria: 'cristales' as const,
    slug: slugDe(nombre),
    titulo: nombre,
    subtitulo: c.color,
    imagen: CRISTALES_IMAGENES[nombre],
    palabrasClave: c.keywords,
    secciones: [
      { titulo: 'Propiedades', lista: c.propiedades },
      { titulo: 'Cómo usarlo', lista: c.usos },
      { titulo: 'Chakra', texto: c.chakra },
      { titulo: 'Elemento', texto: c.elemento },
      { titulo: 'Planeta', texto: c.planeta },
      { titulo: 'Afirmación', texto: c.afirmacion },
      { titulo: 'Tradiciones', items: c.tradiciones.map(t => ({ titulo: t.nombre, texto: t.texto })) },
    ],
  }))
}

function fichasChakras(): Ficha[] {
  return CHAKRAS.map(c => ({
    categoria: 'chakras' as const,
    slug: slugDe(c.nombre),
    titulo: c.nombre,
    subtitulo: c.nombreEspanol,
    simbolo: c.simbolo,
    palabrasClave: c.keywords,
    secciones: [
      { titulo: 'Qué es', texto: c.descripcion },
      { titulo: 'Ubicación', texto: c.ubicacion },
      { titulo: 'Elemento', texto: c.elemento },
      { titulo: 'Cuando está equilibrado', texto: c.equilibrado },
      { titulo: 'Cuando está desequilibrado', texto: c.desequilibrado },
      { titulo: 'Práctica', texto: c.practica },
    ],
  }))
}

function fichasRunas(): Ficha[] {
  return RUNAS.map(r => ({
    categoria: 'runas' as const,
    slug: slugDe(r.nombre),
    titulo: r.nombre,
    simbolo: r.simbolo,
    imagen: RUNA_SVG[r.nombre] ? `/runas/${RUNA_SVG[r.nombre]}.svg` : undefined,
    palabrasClave: r.keywords,
    secciones: [
      { titulo: 'Significado', texto: r.significado },
      { titulo: 'Invertida', texto: r.invertida },
    ],
  }))
}

function fichasOgham(): Ficha[] {
  return OGHAM.map(o => ({
    categoria: 'ogham' as const,
    slug: slugDe(o.nombre),
    titulo: o.nombre,
    subtitulo: o.arbol,
    simbolo: o.simbolo,
    imagen: OGHAM_IMG[o.nombre] ? `/ogham/${OGHAM_IMG[o.nombre]}.webp` : undefined,
    palabrasClave: o.keywords,
    secciones: [
      { titulo: 'Árbol', texto: o.arbol },
      { titulo: 'Significado', texto: o.significado },
    ],
  }))
}

let cache: Record<CategoriaId, Ficha[]> | null = null
function todas(): Record<CategoriaId, Ficha[]> {
  return (cache ??= { cristales: fichasCristales(), chakras: fichasChakras(), runas: fichasRunas(), ogham: fichasOgham() })
}

export const esCategoria = (x: string | undefined): x is CategoriaId => CATEGORIAS.some(c => c.id === x)
export const fichasDe = (cat: CategoriaId): Ficha[] => todas()[cat]
export const buscarFicha = (cat: CategoriaId, slug: string | undefined): Ficha | undefined => fichasDe(cat).find(f => f.slug === slug)
export const rutaDeFicha = (f: Pick<Ficha, 'categoria' | 'slug'>) => `/enciclopedia/${f.categoria}/${f.slug}`
export const categoriaDe = (id: CategoriaId): Categoria => CATEGORIAS.find(c => c.id === id)!

/** Anterior y siguiente de la misma categoría (la lista se da la vuelta). */
export function vecinas(f: Ficha): { anterior: Ficha; siguiente: Ficha } {
  const lista = fichasDe(f.categoria)
  const i = lista.findIndex(x => x.slug === f.slug)
  return { anterior: lista[(i - 1 + lista.length) % lista.length], siguiente: lista[(i + 1) % lista.length] }
}

// ── SEO ──────────────────────────────────────────────────────
// Títulos y descripciones con marcadores {0} (el nombre propio): se traducen con el diccionario.

export const SEO_INDICE: Pagina = {
  titulo: 'Enciclopedia espiritual',
  descripcion: 'Cristales, chakras, runas y ogham: su significado, simbolismo y tradiciones, explicados con calma y sin promesas.',
}

const SEO_CATEGORIA: Record<CategoriaId, Pagina> = {
  cristales: { titulo: 'Enciclopedia de cristales', descripcion: 'Propiedades, usos y tradiciones de los cristales más conocidos: amatista, cuarzo rosa, obsidiana y más.' },
  chakras: { titulo: 'Los siete chakras', descripcion: 'Qué es cada chakra, cómo se vive equilibrado o desequilibrado y una práctica sencilla para trabajarlo.' },
  runas: { titulo: 'Las 24 runas del Futhark', descripcion: 'El significado de cada runa del Futhark antiguo, con su posición invertida y su simbolismo.' },
  ogham: { titulo: 'El alfabeto Ogham', descripcion: 'Las letras del Ogham irlandés, el árbol que corresponde a cada una y su significado simbólico.' },
}

const SEO_FICHA: Record<CategoriaId, Pagina> = {
  cristales: { titulo: '{0}: propiedades y usos', descripcion: '{0}: propiedades, cómo usarlo, chakra asociado y tradiciones de este cristal.' },
  chakras: { titulo: '{0}: significado y cómo equilibrarlo', descripcion: '{0}: qué es, cómo se vive equilibrado o desequilibrado y una práctica para trabajarlo.' },
  runas: { titulo: 'Runa {0}: qué significa', descripcion: 'Runa {0}: su significado, su posición invertida y su simbolismo en el Futhark antiguo.' },
  ogham: { titulo: 'Ogham {0}: qué significa', descripcion: 'Letra Ogham {0}: el árbol que representa, su significado y su simbolismo.' },
}

export const seoDeCategoria = (cat: CategoriaId): Pagina => SEO_CATEGORIA[cat]
export const seoDeFicha = (f: Ficha): Pagina => ({ ...SEO_FICHA[f.categoria], vars: [f.titulo] })

/** Todas las rutas de la enciclopedia con su SEO (las usa el prerenderizado y el sitemap). */
export function rutasEnciclopedia(): { ruta: string; pagina: Pagina }[] {
  const salida = [{ ruta: '/enciclopedia', pagina: SEO_INDICE }]
  for (const c of CATEGORIAS) {
    salida.push({ ruta: `/enciclopedia/${c.id}`, pagina: seoDeCategoria(c.id) })
    for (const f of fichasDe(c.id)) salida.push({ ruta: rutaDeFicha(f), pagina: seoDeFicha(f) })
  }
  return salida
}
