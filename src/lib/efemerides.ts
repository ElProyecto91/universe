// src/lib/efemerides.ts
// ============================================================
// Semitua — Efemérides calculadas en el navegador (PROTOTIPO)
//
// Posiciones reales del Sol, la Luna y los planetas con `astronomy-engine` (MIT), sin llamar a ningún
// servicio externo y sin enviar nada de la persona a terceros. Ninguna pantalla lo usa todavía: es la
// base que necesitarían Carta Natal, Tránsitos, Retorno Solar, calendario de retrógrados, etc.
//
// Convenciones (las de la astrología occidental):
//   · Longitudes eclípticas geocéntricas APARENTES, en grados [0, 360), medidas desde el equinoccio
//     VERDADERO DE LA FECHA (zodiaco trópico). Aries 0° = 0°.
//   · Los cálculos son geocéntricos. El nodo lunar, Quirón y las casas (Placidus…) NO están aquí.
//   · El ascendente y el medio cielo no se definen bien por encima de ~66° de latitud.
//
// Prueba: `node scripts/efemerides-prueba.mjs`.
// ============================================================

import {
  Body, GeoVector, MakeTime, RotateVector, Rotation_EQJ_ECT, SearchSunLongitude, SiderealTime,
  SphereFromVector, e_tilt,
} from 'astronomy-engine'

export const CUERPOS = ['Sol', 'Luna', 'Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón'] as const
export type Cuerpo = (typeof CUERPOS)[number]

const CUERPO_A_BODY: Record<Cuerpo, Body> = {
  Sol: Body.Sun, Luna: Body.Moon, Mercurio: Body.Mercury, Venus: Body.Venus, Marte: Body.Mars,
  Júpiter: Body.Jupiter, Saturno: Body.Saturn, Urano: Body.Uranus, Neptuno: Body.Neptune, Plutón: Body.Pluto,
}

export const SIGNOS = [
  'Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis',
] as const

const DIA_MS = 86_400_000
const rad = (g: number) => (g * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI
export const normalizar = (g: number) => ((g % 360) + 360) % 360

/** Longitud eclíptica aparente del cuerpo en esa fecha (grados, equinoccio verdadero de la fecha). */
export function longitud(cuerpo: Cuerpo, fecha: Date): number {
  const t = MakeTime(fecha)
  const geocentrico = GeoVector(CUERPO_A_BODY[cuerpo], t, true) // ecuador J2000
  const eclipticaDeLaFecha = RotateVector(Rotation_EQJ_ECT(t), geocentrico)
  return normalizar(SphereFromVector(eclipticaDeLaFecha).lon)
}

export function signoDe(lon: number): { signo: (typeof SIGNOS)[number]; grados: number } {
  const l = normalizar(lon)
  const i = Math.floor(l / 30)
  return { signo: SIGNOS[i], grados: l - i * 30 }
}

export type Posiciones = Record<Cuerpo, number>

export function posiciones(fecha: Date): Posiciones {
  return Object.fromEntries(CUERPOS.map(c => [c, longitud(c, fecha)])) as Posiciones
}

/** Velocidad en grados por día; negativa = movimiento retrógrado. Diferencia centrada de ±6 h. */
export function velocidad(cuerpo: Cuerpo, fecha: Date): number {
  const medio = 0.25 * DIA_MS
  let d = longitud(cuerpo, new Date(+fecha + medio)) - longitud(cuerpo, new Date(+fecha - medio))
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d / 0.5
}

/** El Sol y la Luna nunca retroceden. */
export const esRetrogrado = (cuerpo: Cuerpo, fecha: Date) => cuerpo !== 'Sol' && cuerpo !== 'Luna' && velocidad(cuerpo, fecha) < 0

export interface Estacion {
  fecha: Date
  /** 'retrograda': empieza a retroceder. 'directa': vuelve a avanzar. */
  tipo: 'retrograda' | 'directa'
}

/** Estaciones del cuerpo entre dos fechas: se explora día a día y se afina por bisección hasta ~1 minuto. */
export function estaciones(cuerpo: Cuerpo, desde: Date, hasta: Date): Estacion[] {
  const salida: Estacion[] = []
  let antes = velocidad(cuerpo, desde)
  for (let t = +desde + DIA_MS; t <= +hasta + DIA_MS; t += DIA_MS) {
    const ahora = velocidad(cuerpo, new Date(t))
    if (antes < 0 !== ahora < 0) {
      let a = t - DIA_MS
      let b = t
      while (b - a > 60_000) {
        const m = (a + b) / 2
        if (velocidad(cuerpo, new Date(m)) < 0 === antes < 0) a = m
        else b = m
      }
      const fecha = new Date((a + b) / 2)
      if (fecha <= hasta) salida.push({ fecha, tipo: antes >= 0 ? 'retrograda' : 'directa' })
    }
    antes = ahora
  }
  return salida
}

/** Ascendente y medio cielo (grados, mismo zodiaco). `longitudEste` en grados, positiva al este de Greenwich. */
export function angulos(fecha: Date, latitud: number, longitudEste: number): { ascendente: number; medioCielo: number } {
  const t = MakeTime(fecha)
  const oblicuidad = rad(e_tilt(t).tobl)
  const ramc = rad(normalizar(SiderealTime(t) * 15 + longitudEste)) // ascensión recta del medio cielo
  const medioCielo = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(oblicuidad))
  const ascendente = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(ramc) * Math.cos(oblicuidad) + Math.tan(rad(latitud)) * Math.sin(oblicuidad)),
  )
  return { ascendente: normalizar(deg(ascendente)), medioCielo: normalizar(deg(medioCielo)) }
}

/** Instante exacto (UTC) del cumpleaños astrológico del año dado: cuando el Sol vuelve a su longitud natal. */
export function retornoSolar(natal: Date, anio: number): Date | null {
  const objetivo = longitud('Sol', natal)
  const inicio = new Date(Date.UTC(anio, natal.getUTCMonth(), natal.getUTCDate() - 3))
  return SearchSunLongitude(objetivo, inicio, 8)?.date ?? null
}

// ── Hora local de nacimiento → UTC ───────────────────────────
// Los cálculos necesitan el instante en UTC. La zona (p. ej. 'Europe/Madrid') se resuelve con la base de
// datos horaria del propio navegador (Intl), que incluye los cambios históricos de hora de verano.

function desfaseMs(zona: string, instante: number): number {
  const formato = new Intl.DateTimeFormat('en-US', {
    timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const p = Object.fromEntries(formato.formatToParts(new Date(instante)).map(x => [x.type, x.value]))
  const relojComoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return relojComoUtc - Math.floor(instante / 1000) * 1000
}

export interface HoraLocal {
  utc: Date
  /** El reloj marcó esa hora dos veces (cambio de hora de otoño): se elige la primera. */
  ambigua: boolean
  /** Esa hora no existió (cambio de hora de primavera): se desplaza como hace el reloj. */
  inexistente: boolean
}

/** `iso` con el formato AAAA-MM-DDTHH:mm, tal como lo da un <input type="datetime-local">. */
export function localAUtc(iso: string, zona: string): HoraLocal {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(iso)
  if (!m) throw new Error('Formato esperado: AAAA-MM-DDTHH:mm')
  const nominal = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  const antes = desfaseMs(zona, nominal - DIA_MS)
  const despues = desfaseMs(zona, nominal + DIA_MS)
  const validos = [...new Set([nominal - antes, nominal - despues])].filter(u => desfaseMs(zona, u) === nominal - u)
  if (validos.length === 0) return { utc: new Date(nominal - antes), ambigua: false, inexistente: true }
  return { utc: new Date(Math.min(...validos)), ambigua: validos.length > 1, inexistente: false }
}
