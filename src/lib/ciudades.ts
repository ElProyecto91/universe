// src/lib/ciudades.ts
// ============================================================
// Semitua — Buscador de ciudades de nacimiento
//
// Los datos viven en public/ciudades/<inicial>.json (los genera scripts/ciudades-generar.mjs a partir de
// GeoNames, CC BY 4.0). Cada fichero se descarga solo la primera vez que alguien escribe una ciudad con esa
// inicial y se guarda en memoria. Nada se envía a terceros: ni la búsqueda ni el lugar de nacimiento.
// ============================================================

export interface Ciudad {
  nombre: string
  /** Código de país ISO 3166-1 alfa-2 */
  pais: string
  latitud: number
  /** Positiva al este de Greenwich */
  longitud: number
  /** Zona IANA, p. ej. 'Europe/Madrid' */
  zona: string
  /** Habitantes (aproximado, en miles) */
  miles: number
}

interface Fichero {
  z: string[]
  c: [string, string, number, number, number, number][]
  /** Nombres ya normalizados, en el mismo orden que `c` (se calcula al cargar) */
  n?: string[]
}

/** Misma normalización que scripts/ciudades-generar.mjs: sin mayúsculas, tildes ni signos. */
export function normalizarBusqueda(s: string): string {
  return s.toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim()
}

export function inicialDeFichero(normalizado: string): string {
  const c = normalizado[0] ?? '_'
  return /[a-z]/.test(c) ? c : '_'
}

const cargados = new Map<string, Promise<Fichero | null>>()

function cargarFichero(letra: string): Promise<Fichero | null> {
  let p = cargados.get(letra)
  if (!p) {
    p = fetch(`/ciudades/${letra}.json`)
      .then(r => (r.ok ? (r.json() as Promise<Fichero>) : null))
      .then(f => { if (f) f.n = f.c.map(x => normalizarBusqueda(x[0])); return f })
      .catch(() => null)
    // Un fallo de red no debe quedarse guardado: se reintenta en la siguiente búsqueda
    p.then(f => { if (!f) cargados.delete(letra) })
    cargados.set(letra, p)
  }
  return p
}

/** Hasta `max` ciudades cuyo nombre empieza por lo escrito (las más pobladas primero). `null` si no se pudo cargar. */
export async function buscarCiudades(texto: string, max = 8): Promise<Ciudad[] | null> {
  const q = normalizarBusqueda(texto)
  if (q.length < 2) return []
  const f = await cargarFichero(inicialDeFichero(q))
  if (!f || !f.n) return null
  const salida: Ciudad[] = []
  for (let i = 0; i < f.c.length && salida.length < max; i++) {
    if (!f.n[i].startsWith(q)) continue
    const [nombre, pais, latitud, longitud, z, miles] = f.c[i]
    salida.push({ nombre, pais, latitud, longitud, zona: f.z[z], miles })
  }
  return salida
}

/** Nombre del país en el idioma indicado (lo resuelve el propio navegador, sin tablas ni servicios). */
export function nombrePais(codigo: string, idioma: string): string {
  try {
    return new Intl.DisplayNames([idioma], { type: 'region' }).of(codigo) ?? codigo
  } catch {
    return codigo
  }
}

/** ¿Es una zona IANA que este navegador conoce? */
export function zonaValida(zona: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zona })
    return true
  } catch {
    return false
  }
}

/** Interpreta «40,4168» o «40.4168» (y variantes con ° y espacios). `null` si no es un número razonable. */
export function leerGrados(texto: string, maximo: number): number | null {
  const t = texto.trim().replace(',', '.').replace(/°/g, '')
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) && Math.abs(n) <= maximo ? n : null
}
