// src/lib/ciudades.ts
// ============================================================
// Semitua — Buscador de lugares (ciudades, pueblos y aldeas)
//
// Los datos viven en public/ciudades/<primeras letras>.json (los genera scripts/ciudades-generar.mjs a partir de
// GeoNames, CC BY 4.0): unas 220 000 localidades de todo el mundo, desde 500 habitantes y las cabeceras de municipio.
// Cada fichero se descarga solo la primera vez que alguien escribe un nombre que empieza por esas letras y se guarda
// en memoria. Nada se envía a terceros: ni la búsqueda ni el lugar de nacimiento.
// ============================================================

export interface Ciudad {
  nombre: string
  /** Código de país ISO 3166-1 alfa-2 (vacío si el lugar son coordenadas escritas a mano) */
  pais: string
  latitud: number
  /** Positiva al este de Greenwich */
  longitud: number
  /** Zona IANA, p. ej. 'Europe/Madrid' */
  zona: string
  /** Habitantes (aproximado, en miles; con un decimal por debajo de 10 000) */
  miles: number
  /** Ciudad grande más próxima: solo si hay otro lugar con el mismo nombre en el país (para distinguirlos) */
  cerca?: string
}

type Fila = [string, string, number, number, number, number, string?]

interface Fichero {
  z: string[]
  c: Fila[]
  /** Si existe, este fichero solo trae las localidades grandes: con `d` letras o más hay que buscar en el fichero de esas letras */
  d?: number
  /** Nombres ya normalizados, en el mismo orden que `c` (se calcula al cargar) */
  n?: string[]
}

/** Misma normalización que scripts/ciudades-generar.mjs: sin mayúsculas, tildes ni signos. */
export function normalizarBusqueda(s: string): string {
  return s.toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ð/g, 'd').replace(/þ/g, 'th')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim()
}

/** Fichero que guarda un nombre normalizado: sus dos (o más) primeras letras (a-z; lo demás, incluido el espacio, es «_»). */
export function ficheroDeBusqueda(normalizado: string, letras = 2): string {
  return Array.from({ length: letras }, (_, i) => (normalizado[i] && /[a-z]/.test(normalizado[i]) ? normalizado[i] : '_')).join('')
}

const cargados = new Map<string, Promise<Fichero | null>>()

/** `null` solo si falla la red o el servidor; un par de letras sin ningún nombre da una lista vacía. */
function cargarFichero(clave: string): Promise<Fichero | null> {
  let p = cargados.get(clave)
  if (!p) {
    let guardar = true
    p = fetch(`/ciudades/${clave}.json`)
      .then(async r => {
        if (r.status === 404) return { z: [], c: [], n: [] }
        if (!r.ok) return null
        // Si el servidor responde con la página de la aplicación en vez de un JSON, tampoco hay fichero
        // (puede ser también el aviso de una red con portal de acceso: no se guarda, por si luego vuelve a funcionar)
        if (!(r.headers.get('content-type') ?? '').includes('json')) { guardar = false; return { z: [], c: [], n: [] } }
        const f = (await r.json()) as Fichero
        f.n = f.c.map(x => normalizarBusqueda(x[0]))
        return f
      })
      .catch(() => null)
    // Un fallo de red no debe quedarse guardado: se reintenta en la siguiente búsqueda
    p.then(f => { if (!f || !guardar) cargados.delete(clave) })
    cargados.set(clave, p)
  }
  return p
}

/** Separa «Santa Cruz, Bolivia» en el nombre y el filtro de país (normalizado). */
function partirConsulta(texto: string): { nombre: string; pais: string } {
  const i = texto.indexOf(',')
  if (i < 0) return { nombre: normalizarBusqueda(texto), pais: '' }
  return { nombre: normalizarBusqueda(texto.slice(0, i)), pais: normalizarBusqueda(texto.slice(i + 1)) }
}

/**
 * Hasta `max` lugares cuyo nombre empieza por lo escrito: primero el nombre exacto y luego los más poblados.
 * Admite «pueblo, país» (o «pueblo, ES») para distinguir los que se llaman igual. `null` si no se pudo cargar la lista.
 */
export async function buscarCiudades(texto: string, max = 8, idioma = 'es'): Promise<Ciudad[] | null> {
  const { nombre: q, pais } = partirConsulta(texto)
  if (q.length < 2) return []
  let fich = await cargarFichero(ficheroDeBusqueda(q))
  // Los ficheros muy grandes («sa») solo guardan lo grande y mandan a otro con más letras («san», «sant»)
  while (fich && fich.d && q.length >= fich.d) fich = await cargarFichero(ficheroDeBusqueda(q, fich.d))
  if (!fich || !fich.n) return null
  const nombresPais = new Map<string, string>()
  const coincidePais = (codigo: string) => {
    if (!pais) return true
    if (codigo.toLowerCase() === pais) return true
    let n = nombresPais.get(codigo)
    if (n === undefined) { n = normalizarBusqueda(nombrePais(codigo, idioma)); nombresPais.set(codigo, n) }
    return n.startsWith(pais)
  }
  const exactas: Ciudad[] = []
  const otras: Ciudad[] = []
  const vistos = new Set<string>() // un mismo lugar con varios nombres (Roma, Rome, Rom) se muestra una sola vez
  for (let i = 0; i < fich.c.length && exactas.length < max; i++) {
    const nombreNorm = fich.n![i]
    if (!nombreNorm.startsWith(q)) continue
    const [nom, cod, latitud, longitud, z, miles, cerca] = fich.c[i]
    if (!coincidePais(cod)) continue
    const lugarId = `${cod}|${latitud}|${longitud}`
    if (vistos.has(lugarId)) continue
    vistos.add(lugarId)
    const c: Ciudad = { nombre: nom, pais: cod, latitud, longitud, zona: fich.z[z], miles, ...(cerca ? { cerca } : {}) }
    if (nombreNorm === q) exactas.push(c)
    else if (otras.length < max) otras.push(c)
  }
  return [...exactas, ...otras].slice(0, max)
}

/** Nombre del país en el idioma indicado (lo resuelve el propio navegador, sin tablas ni servicios). */
export function nombrePais(codigo: string, idioma: string): string {
  try {
    return new Intl.DisplayNames([idioma], { type: 'region' }).of(codigo) ?? codigo
  } catch {
    return codigo
  }
}

/** «Cercedilla, España»; si el lugar son coordenadas (sin país), solo el nombre. */
export function etiquetaCiudad(c: Pick<Ciudad, 'nombre' | 'pais'>, idioma: string): string {
  return c.pais ? `${c.nombre}, ${nombrePais(c.pais, idioma)}` : c.nombre
}

/** Un lugar escrito como coordenadas: sin nombre ni país (la pantalla muestra «40,42°, −3,70°»). */
export function ciudadDeCoordenadas(latitud: number, longitud: number, zona: string): Ciudad {
  const g = (n: number) => `${n.toFixed(2)}°`
  return { nombre: `${g(latitud)}, ${g(longitud)}`, pais: '', latitud, longitud, zona, miles: 0 }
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
