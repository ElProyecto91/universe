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

// ── Ciudad elegida (solo en este dispositivo) ───────────────

/** Ciudades de uso habitual para elegir con un toque (mismas coordenadas y zonas que el buscador) */
export const CIUDADES_RAPIDAS: Ciudad[] = [
  { nombre: 'Madrid', pais: 'ES', latitud: 40.417, longitud: -3.703, zona: 'Europe/Madrid', miles: 3256 },
  { nombre: 'Barcelona', pais: 'ES', latitud: 41.389, longitud: 2.159, zona: 'Europe/Madrid', miles: 1622 },
  { nombre: 'Ciudad de México', pais: 'MX', latitud: 19.428, longitud: -99.128, zona: 'America/Mexico_City', miles: 12294 },
  { nombre: 'Buenos Aires', pais: 'AR', latitud: -34.613, longitud: -58.377, zona: 'America/Argentina/Buenos_Aires', miles: 13076 },
  { nombre: 'Bogotá', pais: 'CO', latitud: 4.61, longitud: -74.082, zona: 'America/Bogota', miles: 7674 },
  { nombre: 'Lima', pais: 'PE', latitud: -12.043, longitud: -77.028, zona: 'America/Lima', miles: 7737 },
  { nombre: 'Santiago', pais: 'CL', latitud: -33.457, longitud: -70.648, zona: 'America/Santiago', miles: 4837 },
]

/** La ciudad que la persona eligió antes, si hay una válida guardada con esa clave (nada sale del dispositivo). */
export function leerCiudadGuardada(clave: string): Ciudad | null {
  try {
    const c = JSON.parse(localStorage.getItem(clave) ?? 'null') as Ciudad | null
    if (c && typeof c.nombre === 'string' && typeof c.pais === 'string' && Math.abs(c.latitud) <= 90 && Math.abs(c.longitud) <= 180 && zonaValida(c.zona)) return c
  } catch { /* sin almacenamiento: se pide el lugar cada vez */ }
  return null
}

export function guardarCiudad(clave: string, c: Ciudad | null): void {
  try {
    if (c) localStorage.setItem(clave, JSON.stringify(c))
    else localStorage.removeItem(clave)
  } catch { /* nada que hacer */ }
}
