// src/lib/cartaNatalReal.ts
// ============================================================
// Semitua — Carta natal calculada de verdad
//
// Posiciones del Sol, la Luna y los planetas (src/lib/efemerides.ts, `astronomy-engine`), ascendente y
// medio cielo, casas Placidus (o signo completo cerca de los polos) y aspectos mayores. Todo se calcula en
// el navegador: la fecha, la hora y el lugar de nacimiento no salen del dispositivo para esto.
//
// Convenciones:
//   · Zodiaco trópico, longitudes geocéntricas aparentes (las de cualquier programa astrológico occidental).
//   · Nodo Norte MEDIO (fórmula de Meeus), no el verdadero.
//   · Lilith = Luna Negra MEDIA (el apogeo medio de la Luna, fórmula de Meeus), no la verdadera ni los asteroides.
//   · Parte de la Fortuna: Asc + Luna − Sol de día y Asc + Sol − Luna de noche (de día = el Sol sobre el horizonte).
//   · Placidus no se define por encima de ~66° de latitud: ahí se usan casas de signo completo.
//   · Sin hora de nacimiento no hay ascendente ni casas: se calcula a las 12:00 locales y se avisa de si
//     algún astro cambió de signo durante ese día (la Luna lo hace casi siempre cada 2,5 días).
//
// Prueba: `node scripts/carta-natal-prueba.mjs` (compara con Swiss Ephemeris si hay datos de referencia).
// ============================================================

import { MakeTime, SiderealTime, e_tilt } from 'astronomy-engine'
import { CUERPOS, SIGNOS, angulos, esRetrogrado, localAUtc, longitud, normalizar, signoDe, type Cuerpo } from './efemerides'

const rad = (g: number) => (g * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export type NombreSigno = (typeof SIGNOS)[number]
export type IdPunto = Cuerpo | 'Nodo Norte' | 'Ascendente' | 'Medio Cielo' | 'Parte de la Fortuna' | 'Lilith'

// ── Casas ────────────────────────────────────────────────────

/** Cúspides de las 12 casas Placidus (grados). `null` si no están definidas a esa latitud. */
export function casasPlacidus(ramcGrados: number, oblicuidadGrados: number, latitudGrados: number): number[] | null {
  const eps = rad(oblicuidadGrados)
  const phi = rad(latitudGrados)
  if (Math.abs(latitudGrados) > 90 - oblicuidadGrados - 0.5) return null

  // Cúspide cuyo punto de la eclíptica cumple RA = RAMC + base + factor·(semiarco), iterando hasta converger.
  const cuspide = (inicio: number, ra: (semiarcoDiurno: number) => number): number | null => {
    let R = inicio
    for (let i = 0; i < 100; i++) {
      const lambda = Math.atan2(Math.sin(rad(R)), Math.cos(rad(R)) * Math.cos(eps))
      const dec = Math.asin(Math.sin(eps) * Math.sin(lambda))
      const x = -Math.tan(phi) * Math.tan(dec)
      if (Math.abs(x) >= 1) return null
      const siguiente = ra(deg(Math.acos(x)))
      if (Math.abs(siguiente - R) < 1e-10) { R = siguiente; break }
      R = siguiente
    }
    const lambda = Math.atan2(Math.sin(rad(R)), Math.cos(rad(R)) * Math.cos(eps))
    return normalizar(deg(lambda))
  }

  const c11 = cuspide(ramcGrados + 30, dsa => ramcGrados + dsa / 3)
  const c12 = cuspide(ramcGrados + 60, dsa => ramcGrados + (2 * dsa) / 3)
  const c2 = cuspide(ramcGrados + 120, dsa => ramcGrados + 180 - (2 * (180 - dsa)) / 3)
  const c3 = cuspide(ramcGrados + 150, dsa => ramcGrados + 180 - (180 - dsa) / 3)
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null

  const mc = normalizar(deg(Math.atan2(Math.sin(rad(ramcGrados)), Math.cos(rad(ramcGrados)) * Math.cos(eps))))
  const asc = normalizar(deg(Math.atan2(
    Math.cos(rad(ramcGrados)),
    -(Math.sin(rad(ramcGrados)) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)),
  )))
  const op = (g: number) => normalizar(g + 180)
  return [asc, c2, c3, op(mc), op(c11), op(c12), op(asc), op(c2), op(c3), mc, c11, c12]
}

/** Casas de signo completo: la casa 1 empieza en el 0° del signo del ascendente. */
export function casasSignoCompleto(ascendente: number): number[] {
  const base = Math.floor(normalizar(ascendente) / 30) * 30
  return Array.from({ length: 12 }, (_, i) => normalizar(base + i * 30))
}

/** Número de casa (1–12) que contiene esa longitud, dadas las 12 cúspides en orden. */
export function casaDe(lon: number, cuspides: number[]): number {
  const l = normalizar(lon)
  for (let i = 0; i < 12; i++) {
    const a = cuspides[i]
    const b = cuspides[(i + 1) % 12]
    const ancho = normalizar(b - a)
    if (normalizar(l - a) < ancho) return i + 1
  }
  return 12
}

// ── Nodo lunar medio ─────────────────────────────────────────

/** Longitud del nodo norte lunar MEDIO (Meeus, cap. 47). */
export function nodoNorteMedio(fecha: Date): number {
  const jd = fecha.getTime() / 86_400_000 + 2440587.5
  const T = (jd - 2451545) / 36525
  const omega = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000
  return normalizar(omega)
}

// ── Lilith (Luna Negra media) y Parte de la Fortuna ──────────

/** Longitud de la Luna Negra MEDIA: el apogeo medio de la órbita lunar (perigeo medio de Meeus, cap. 50, + 180°). */
export function lilithMedia(fecha: Date): number {
  const jd = fecha.getTime() / 86_400_000 + 2440587.5
  const T = (jd - 2451545) / 36525
  const perigeo = 83.3532465 + 4069.0137287 * T - 0.01032 * T * T - (T * T * T) / 80053 + (T * T * T * T) / 18999000
  return normalizar(perigeo + 180)
}

/** Parte de la Fortuna. De día (el Sol sobre el horizonte, es decir, a más de 180° del ascendente en el sentido del zodiaco): Asc + Luna − Sol. De noche, al revés. */
export function parteDeLaFortuna(ascendente: number, sol: number, luna: number): number {
  const diurna = normalizar(sol - ascendente) >= 180
  return normalizar(diurna ? ascendente + luna - sol : ascendente + sol - luna)
}

// ── Aspectos ─────────────────────────────────────────────────

export const ASPECTOS = [
  { id: 'conjuncion', nombre: 'Conjunción', angulo: 0, simbolo: '☌' },
  { id: 'sextil', nombre: 'Sextil', angulo: 60, simbolo: '⚹' },
  { id: 'cuadratura', nombre: 'Cuadratura', angulo: 90, simbolo: '□' },
  { id: 'trigono', nombre: 'Trígono', angulo: 120, simbolo: '△' },
  { id: 'oposicion', nombre: 'Oposición', angulo: 180, simbolo: '☍' },
] as const
export type IdAspecto = (typeof ASPECTOS)[number]['id']

export interface Aspecto {
  a: IdPunto
  b: IdPunto
  tipo: IdAspecto
  /** Diferencia respecto al ángulo exacto, en grados (siempre ≥ 0). */
  orbe: number
}

/** Orbe máximo: 8° si interviene el Sol o la Luna, 6° entre el resto, 4° en los sextiles y 5° con los ángulos. */
function orbeMaximo(a: IdPunto, b: IdPunto, tipo: IdAspecto): number {
  const angular = a === 'Ascendente' || a === 'Medio Cielo' || b === 'Ascendente' || b === 'Medio Cielo'
  const luminar = a === 'Sol' || a === 'Luna' || b === 'Sol' || b === 'Luna'
  const base = angular ? 5 : luminar ? 8 : 6
  return tipo === 'sextil' ? Math.min(4, base) : base
}

export function aspectosEntre(puntos: { id: IdPunto; longitud: number }[]): Aspecto[] {
  const salida: Aspecto[] = []
  for (let i = 0; i < puntos.length; i++) {
    for (let j = i + 1; j < puntos.length; j++) {
      const A = puntos[i], B = puntos[j]
      const d = Math.abs(normalizar(A.longitud - B.longitud + 180) - 180) // 0–180
      for (const asp of ASPECTOS) {
        const orbe = Math.abs(d - asp.angulo)
        if (orbe <= orbeMaximo(A.id, B.id, asp.id)) { salida.push({ a: A.id, b: B.id, tipo: asp.id, orbe }); break }
      }
    }
  }
  return salida.sort((x, y) => x.orbe - y.orbe)
}

// ── Carta ────────────────────────────────────────────────────

export const ELEMENTOS = ['Fuego', 'Tierra', 'Aire', 'Agua'] as const
export const MODALIDADES = ['Cardinal', 'Fija', 'Mutable'] as const
export type Elemento = (typeof ELEMENTOS)[number]
export type Modalidad = (typeof MODALIDADES)[number]

export const POLARIDADES = ['Masculina', 'Femenina'] as const
export type Polaridad = (typeof POLARIDADES)[number]
/** Fuego y aire son los signos masculinos (yang); tierra y agua, los femeninos (yin). */
export const polaridadDe = (signo: NombreSigno): Polaridad => (SIGNOS.indexOf(signo) % 2 === 0 ? 'Masculina' : 'Femenina')

export const elementoDe = (signo: NombreSigno): Elemento => ELEMENTOS[SIGNOS.indexOf(signo) % 4]
export const modalidadDe = (signo: NombreSigno): Modalidad => MODALIDADES[SIGNOS.indexOf(signo) % 3]

/** Regente moderno de cada signo. */
export const REGENTE: Record<NombreSigno, Cuerpo> = {
  Aries: 'Marte', Tauro: 'Venus', Géminis: 'Mercurio', Cáncer: 'Luna', Leo: 'Sol', Virgo: 'Mercurio',
  Libra: 'Venus', Escorpio: 'Plutón', Sagitario: 'Júpiter', Capricornio: 'Saturno', Acuario: 'Urano', Piscis: 'Neptuno',
}

export interface PuntoNatal {
  id: IdPunto
  longitud: number
  signo: NombreSigno
  /** Grados dentro del signo, 0–30. */
  grados: number
  retrogrado: boolean
  /** Casa 1–12, o null si no hay hora de nacimiento. */
  casa: number | null
}

export interface DatosNacimiento {
  /** AAAA-MM-DD */
  fecha: string
  /** HH:mm, o null si no se conoce. */
  hora: string | null
  /** Zona IANA del lugar de nacimiento, p. ej. 'Europe/Madrid'. */
  zona: string
  latitud: number
  /** Positiva al este de Greenwich. */
  longitud: number
}

export interface CartaCalculada {
  datos: DatosNacimiento
  /** Instante de nacimiento en UTC (a las 12:00 locales si no hay hora). */
  instante: Date
  horaConocida: boolean
  /** La hora local ambigua (cambio de hora de otoño) o inexistente (primavera). */
  avisoHorario: 'ambigua' | 'inexistente' | null
  puntos: PuntoNatal[]
  ascendente: PuntoNatal | null
  medioCielo: PuntoNatal | null
  /** 12 cúspides, o null sin hora. */
  casas: number[] | null
  sistemaCasas: 'Placidus' | 'Signo completo' | null
  aspectos: Aspecto[]
  elementos: Record<Elemento, number>
  modalidades: Record<Modalidad, number>
  regenteAscendente: PuntoNatal | null
  /** Signos masculinos (fuego y aire) y femeninos (tierra y agua), contados igual que los elementos. */
  polaridades: Record<Polaridad, number>
  /** Planetas (Sol a Plutón) en cada cuadrante: casas 1–3, 4–6, 7–9 y 10–12. null sin hora de nacimiento. */
  cuadrantes: [number, number, number, number] | null
  /** Parte de la Fortuna: necesita el ascendente (null sin hora). */
  fortuna: PuntoNatal | null
  /** Lilith (Luna Negra media). Se calcula siempre; la casa solo si hay hora. */
  lilith: PuntoNatal
  /** Sin hora: astros que cambiaron de signo durante el día local, con los signos entre los que oscilan. */
  signosDudosos: { id: IdPunto; signos: NombreSigno[] }[]
}

function punto(id: IdPunto, lon: number, retro: boolean, cuspides: number[] | null): PuntoNatal {
  const { signo, grados } = signoDe(lon)
  return { id, longitud: normalizar(lon), signo, grados, retrogrado: retro, casa: cuspides ? casaDe(lon, cuspides) : null }
}

export function calcularCarta(datos: DatosNacimiento): CartaCalculada {
  const horaConocida = datos.hora !== null
  const iso = `${datos.fecha}T${datos.hora ?? '12:00'}`
  const local = localAUtc(iso, datos.zona)
  return construirCarta(datos, local.utc, horaConocida, local.ambigua ? 'ambigua' : local.inexistente ? 'inexistente' : null)
}

/** Carta para un instante exacto (UTC) visto desde un lugar: la base de la revolución solar. `conHora` false = sin ascendente ni casas. */
export function calcularCartaEnInstante(instante: Date, lugar: { latitud: number; longitud: number; zona: string }, conHora = true): CartaCalculada {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: lugar.zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(instante).map(x => [x.type, x.value]))
  const datos: DatosNacimiento = {
    fecha: `${p.year}-${p.month}-${p.day}`, hora: conHora ? `${p.hour}:${p.minute}` : null,
    zona: lugar.zona, latitud: lugar.latitud, longitud: lugar.longitud,
  }
  return construirCarta(datos, instante, conHora, null)
}

function construirCarta(datos: DatosNacimiento, instante: Date, horaConocida: boolean, avisoHorario: CartaCalculada['avisoHorario']): CartaCalculada {

  let casas: number[] | null = null
  let sistemaCasas: CartaCalculada['sistemaCasas'] = null
  let asc: number | null = null
  let mc: number | null = null

  if (horaConocida) {
    const a = angulos(instante, datos.latitud, datos.longitud)
    asc = a.ascendente
    mc = a.medioCielo
    const ramc = ramcDe(instante, datos.longitud)
    const oblicuidad = oblicuidadDe(instante)
    casas = casasPlacidus(ramc, oblicuidad, datos.latitud)
    sistemaCasas = casas ? 'Placidus' : 'Signo completo'
    if (!casas) casas = casasSignoCompleto(asc)
  }

  const puntos: PuntoNatal[] = CUERPOS.map(c => punto(c, longitud(c, instante), esRetrogrado(c, instante), casas))
  puntos.push(punto('Nodo Norte', nodoNorteMedio(instante), true, casas))

  const ascendente = asc !== null ? punto('Ascendente', asc, false, casas) : null
  const medioCielo = mc !== null ? punto('Medio Cielo', mc, false, casas) : null

  const paraAspectos: { id: IdPunto; longitud: number }[] = puntos.filter(p => p.id !== 'Nodo Norte').map(p => ({ id: p.id, longitud: p.longitud }))
  if (ascendente) paraAspectos.push({ id: 'Ascendente', longitud: ascendente.longitud })
  if (medioCielo) paraAspectos.push({ id: 'Medio Cielo', longitud: medioCielo.longitud })
  const aspectos = aspectosEntre(paraAspectos)

  const elementos = Object.fromEntries(ELEMENTOS.map(e => [e, 0])) as Record<Elemento, number>
  const modalidades = Object.fromEntries(MODALIDADES.map(m => [m, 0])) as Record<Modalidad, number>
  const contables = [...puntos.filter(p => p.id !== 'Nodo Norte'), ...(ascendente ? [ascendente] : [])]
  for (const p of contables) { elementos[elementoDe(p.signo)]++; modalidades[modalidadDe(p.signo)]++ }

  const polaridades = Object.fromEntries(POLARIDADES.map(x => [x, 0])) as Record<Polaridad, number>
  for (const p of contables) polaridades[polaridadDe(p.signo)]++

  let cuadrantes: [number, number, number, number] | null = null
  if (casas) {
    cuadrantes = [0, 0, 0, 0]
    for (const p of puntos) if (p.id !== 'Nodo Norte' && p.casa) cuadrantes[Math.floor((p.casa - 1) / 3)]++
  }

  const sol = puntos.find(p => p.id === 'Sol')
  const luna = puntos.find(p => p.id === 'Luna')
  const fortuna = asc !== null && sol && luna ? punto('Parte de la Fortuna', parteDeLaFortuna(asc, sol.longitud, luna.longitud), false, casas) : null
  const lilith = punto('Lilith', lilithMedia(instante), false, casas)

  const regenteAscendente = ascendente ? puntos.find(p => p.id === REGENTE[ascendente.signo]) ?? null : null

  const signosDudosos: CartaCalculada['signosDudosos'] = []
  if (!horaConocida) {
    const inicio = localAUtc(`${datos.fecha}T00:00`, datos.zona).utc
    const fin = localAUtc(`${datos.fecha}T23:59`, datos.zona).utc
    for (const c of CUERPOS) {
      const s0 = signoDe(longitud(c, inicio)).signo
      const s1 = signoDe(longitud(c, fin)).signo
      if (s0 !== s1) signosDudosos.push({ id: c, signos: [s0, s1] })
    }
  }

  return {
    datos, instante, horaConocida,
    avisoHorario,
    puntos, ascendente, medioCielo, casas, sistemaCasas, aspectos, elementos, modalidades, regenteAscendente,
    polaridades, cuadrantes, fortuna, lilith, signosDudosos,
  }
}

// ── Tránsitos sobre la carta ─────────────────────────────────

export interface TransitoSobreNatal {
  transito: Cuerpo
  natal: IdPunto
  tipo: IdAspecto
  orbe: number
}

/** Aspectos que hacen HOY los planetas del cielo a los puntos de la carta (orbe 3°, 1° más estrecho para Luna). */
export function transitosSobre(carta: CartaCalculada, cuando: Date): TransitoSobreNatal[] {
  const natales: { id: IdPunto; longitud: number }[] = carta.puntos.filter(p => p.id !== 'Nodo Norte').map(p => ({ id: p.id, longitud: p.longitud }))
  if (carta.ascendente) natales.push({ id: 'Ascendente', longitud: carta.ascendente.longitud })
  if (carta.medioCielo) natales.push({ id: 'Medio Cielo', longitud: carta.medioCielo.longitud })
  const salida: TransitoSobreNatal[] = []
  for (const t of CUERPOS) {
    if (t === 'Luna') continue // se mueve 13° al día: en una lista de tránsitos solo es ruido
    const lonT = longitud(t, cuando)
    for (const n of natales) {
      const d = Math.abs(normalizar(lonT - n.longitud + 180) - 180)
      for (const asp of ASPECTOS) {
        const orbe = Math.abs(d - asp.angulo)
        if (orbe <= (asp.id === 'sextil' ? 2 : 3)) { salida.push({ transito: t, natal: n.id, tipo: asp.id, orbe }); break }
      }
    }
  }
  // Los lentos primero: son los que marcan etapas
  const peso: Record<string, number> = { Plutón: 0, Neptuno: 1, Urano: 2, Saturno: 3, Júpiter: 4, Marte: 5, Venus: 6, Mercurio: 7, Sol: 8 }
  return salida.sort((x, y) => (peso[x.transito] ?? 9) - (peso[y.transito] ?? 9) || x.orbe - y.orbe)
}

// ── Utilidades astronómicas internas ─────────────────────────

function ramcDe(fecha: Date, longitudEste: number): number {
  return normalizar(SiderealTime(MakeTime(fecha)) * 15 + longitudEste)
}

function oblicuidadDe(fecha: Date): number {
  return e_tilt(MakeTime(fecha)).tobl
}
