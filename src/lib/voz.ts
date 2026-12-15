// src/lib/voz.ts
// ============================================================
// Semitua — Leer en voz alta (voz del dispositivo)
//
// Usa la síntesis de voz del navegador (`speechSynthesis`): cuesta 0 € y no pasa por ningún servidor nuestro.
// Por defecto solo se usan voces LOCALES (`localService`): las voces «de red» (Google en Chrome, Microsoft en Edge) suenan
// mejor, pero el navegador manda el texto a su empresa para generarlas. Solo se usan si la persona las activa de forma
// expresa (`red` en la preferencia, guardada en su dispositivo) tras leer ese aviso.
//
// · El texto se trocea en frases cortas: Chrome corta una lectura larga a los ~15 s.
// · «Pausar» no usa `speechSynthesis.pause()` (en Android no funciona): se para y se sigue desde la frase donde iba.
// · Solo suena una lectura a la vez en toda la app; cada lectura tiene un `id` para que su botón sepa si es la suya.
// · Módulo sin React: se prueba desde Node con un `speechSynthesis` simulado (scripts/voz-prueba.mjs).
// ============================================================

export type EstadoVoz = 'parado' | 'leyendo' | 'pausado'

// ── Troceado ────────────────────────────────────────────────

/** Quita lo que una voz leería mal: emojis, enlaces y signos sueltos. */
export function limpiarParaVoz(texto: string): string {
  return texto
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[\p{Extended_Pictographic}‍️]/gu, '')
    .replace(/[*_#~`>|]+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .trim()
}

/** Frases de como mucho `max` caracteres: por párrafos, luego por frases, y las muy largas por comas o espacios. */
export function partirEnFrases(texto: string, max = 200): string[] {
  const salida: string[] = []
  for (const parrafo of limpiarParaVoz(texto).split(/\n+/)) {
    const frases = parrafo.match(/[^.!?…]+(?:[.!?…]+["»”')\]]*|$)\s*/g) ?? []
    let actual = ''
    const cerrar = () => { if (actual.trim()) salida.push(actual.trim()); actual = '' }
    for (const frase of frases) {
      for (const trozo of partirLarga(frase.trim(), max)) {
        if (actual && actual.length + 1 + trozo.length > max) cerrar()
        actual = actual ? `${actual} ${trozo}` : trozo
      }
    }
    cerrar()
  }
  return salida.filter(f => /[\p{L}\p{N}]/u.test(f))
}

function partirLarga(frase: string, max: number): string[] {
  if (frase.length <= max) return frase ? [frase] : []
  const trozos: string[] = []
  let resto = frase
  while (resto.length > max) {
    const ventana = resto.slice(0, max)
    // Mejor cortar en una coma o punto y coma; si no, en el último espacio; si no, a pelo
    let corte = Math.max(ventana.lastIndexOf(','), ventana.lastIndexOf(';'), ventana.lastIndexOf(':'))
    if (corte < max * 0.4) corte = ventana.lastIndexOf(' ')
    if (corte < max * 0.4) corte = max - 1
    trozos.push(resto.slice(0, corte + 1).trim())
    resto = resto.slice(corte + 1).trim()
  }
  if (resto) trozos.push(resto)
  return trozos
}

// ── Elección de voz ─────────────────────────────────────────

export interface VozDispositivo {
  name: string
  lang: string
  localService: boolean
  default?: boolean
}

const norm = (lang: string) => lang.replace(/_/g, '-').toLowerCase()

export interface OpcionesVoz {
  /** Admitir las voces de red (el navegador manda el texto a su empresa): solo con el permiso expreso de la persona */
  red?: boolean
  /** Nombre de la voz que la persona eligió a mano (si existe y está permitida, manda sobre todo lo demás) */
  nombre?: string
}

function puntuar(v: VozDispositivo, pref: string, red: boolean): number {
  const lang = norm(v.lang)
  let p = 0
  if (pref && lang === pref) p += 20 // su variante (es-MX…) pesa menos que la calidad de la voz
  if (/premium|enhanced|mejorad|natural|neural|siri|\(.*\b(enhanced|premium)\b.*\)/i.test(v.name)) p += 30
  if (/compact/i.test(v.name)) p -= 20
  if (/espeak|robot/i.test(v.name)) p -= 40
  if (v.default) p += 5
  if (red && !v.localService) p += 25 // las de red suenan mejor: con permiso, ganan a las locales corrientes
  return p
}

/** Voces permitidas del idioma (`es`, `en`…), de la mejor a la peor. Las de red solo entran con `opciones.red`. */
export function vocesDelIdioma<T extends VozDispositivo>(voces: readonly T[], idioma: string, preferida = '', opciones: OpcionesVoz = {}): T[] {
  const base = idioma.toLowerCase()
  const pref = norm(preferida)
  return voces
    .filter(v => norm(v.lang).split('-')[0] === base && (v.localService || opciones.red === true))
    .map(v => ({ v, p: puntuar(v, pref, opciones.red === true) }))
    .sort((x, y) => y.p - x.p)
    .map(x => x.v)
}

/**
 * La mejor voz del idioma, o `null` si no hay ninguna permitida. Sin `opciones.red` solo cuentan las LOCALES.
 * Prefiere las voces «mejoradas» o «naturales» y, a igualdad, la variante de la persona (es-MX si su navegador va en es-MX);
 * penaliza las «compactas» y las robóticas (eSpeak). Si la persona eligió una voz concreta y está permitida, esa.
 */
export function elegirVoz<T extends VozDispositivo>(voces: readonly T[], idioma: string, preferida = '', opciones: OpcionesVoz = {}): T | null {
  const candidatas = vocesDelIdioma(voces, idioma, preferida, opciones)
  if (opciones.nombre) {
    const elegida = candidatas.find(v => v.name === opciones.nombre)
    if (elegida) return elegida
  }
  return candidatas[0] ?? null
}

// ── Preferencia de la persona (solo en su dispositivo) ──

export interface PreferenciaVoz {
  /** ¿Admite las voces de red? Apagado hasta que la persona lo active */
  red: boolean
  /** Voz elegida a mano, por idioma */
  voces: Record<string, string>
}

const CLAVE_PREFERENCIA = 'semitua_voz'

export function leerPreferenciaVoz(): PreferenciaVoz {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE_PREFERENCIA) ?? 'null') as Partial<PreferenciaVoz> | null
    const voces: Record<string, string> = {}
    if (p && typeof p.voces === 'object' && p.voces) for (const [k, n] of Object.entries(p.voces)) if (typeof n === 'string') voces[k] = n
    return { red: p?.red === true, voces }
  } catch { return { red: false, voces: {} } }
}

export function guardarPreferenciaVoz(p: PreferenciaVoz): void {
  try { localStorage.setItem(CLAVE_PREFERENCIA, JSON.stringify(p)) } catch { /* sin almacenamiento: vale para esta visita */ }
}

// ── Lectura ─────────────────────────────────────────────────

interface Sintesis {
  speak(u: unknown): void
  cancel(): void
  getVoices(): VozDispositivo[]
  addEventListener?(tipo: string, fn: () => void): void
  removeEventListener?(tipo: string, fn: () => void): void
}

function sintesis(): Sintesis | null {
  const g = globalThis as unknown as { speechSynthesis?: Sintesis; SpeechSynthesisUtterance?: unknown }
  return g.speechSynthesis && g.SpeechSynthesisUtterance ? g.speechSynthesis : null
}

function idiomaPreferido(): string {
  try { return navigator.language } catch { return '' }
}

/** Las voces del dispositivo en este idioma, separadas en locales y de red (las voces pueden tardar en cargar: ver `alCambiarVoces`). */
export function vocesDisponibles(idioma: string): { locales: VozDispositivo[]; deRed: VozDispositivo[] } {
  const s = sintesis()
  if (!s) return { locales: [], deRed: [] }
  const todas = vocesDelIdioma(s.getVoices(), idioma, idiomaPreferido(), { red: true })
  return { locales: todas.filter(v => v.localService), deRed: todas.filter(v => !v.localService) }
}

/** ¿Hay una voz usable ahora mismo en este idioma, con la preferencia de la persona? */
export function hayVoz(idioma: string): boolean {
  const s = sintesis()
  if (!s) return false
  return elegirVoz(s.getVoices(), idioma, idiomaPreferido(), { red: leerPreferenciaVoz().red }) !== null
}

/** Avisa cuando el navegador termina de cargar o cambia sus voces. Devuelve la función para dejar de escuchar. */
export function alCambiarVoces(fn: () => void): () => void {
  const s = sintesis()
  if (!s?.addEventListener) return () => {}
  s.addEventListener('voiceschanged', fn)
  return () => s.removeEventListener?.('voiceschanged', fn)
}

let sesion = 0 // se incrementa al parar o cambiar de lectura: los avisos de una lectura vieja se ignoran
let estado: EstadoVoz = 'parado'
let idActivo: string | null = null
let frasesActuales: string[] = []
let indice = 0
let vozActual: VozDispositivo | null = null
let langActual = ''
const oyentes = new Set<() => void>()

const avisar = () => oyentes.forEach(f => f())

/** Para que un botón se redibuje cuando cambia la lectura. */
export function suscribirVoz(fn: () => void): () => void {
  oyentes.add(fn)
  return () => { oyentes.delete(fn) }
}

/** Estado de ESTA lectura (otra lectura sonando cuenta como «parado» para ella). */
export function estadoVoz(id: string): EstadoVoz {
  return idActivo === id ? estado : 'parado'
}

function terminar() {
  sesion++
  estado = 'parado'
  idActivo = null
  frasesActuales = []
  indice = 0
  avisar()
}

function hablarDesde(desde: number) {
  const s = sintesis()
  if (!s || !vozActual) return terminar()
  const mi = ++sesion
  indice = desde
  estado = 'leyendo'
  avisar()
  const siguiente = () => {
    if (mi !== sesion) return
    if (indice >= frasesActuales.length) return terminar()
    const Utterance = (globalThis as unknown as { SpeechSynthesisUtterance: new (t: string) => Record<string, unknown> }).SpeechSynthesisUtterance
    const u = new Utterance(frasesActuales[indice])
    u.voice = vozActual
    u.lang = langActual
    u.rate = 0.95
    u.onend = () => { if (mi === sesion) { indice++; siguiente() } }
    u.onerror = () => { if (mi === sesion) terminar() }
    s.speak(u)
  }
  // Chrome pierde un `speak` que llega justo después de un `cancel`: se espera un instante
  setTimeout(siguiente, 60)
}

/** Empieza a leer. Devuelve `false` si no hay voz local en el idioma (no suena nada). */
export function leerEnVoz(id: string, texto: string, idioma: string): boolean {
  const s = sintesis()
  if (!s) return false
  const pref = leerPreferenciaVoz()
  const voz = elegirVoz(s.getVoices(), idioma, idiomaPreferido(), { red: pref.red, nombre: pref.voces[idioma] })
  const frases = partirEnFrases(texto)
  if (!voz || frases.length === 0) return false
  sesion++
  s.cancel()
  idActivo = id
  frasesActuales = frases
  vozActual = voz
  langActual = voz.lang
  hablarDesde(0)
  return true
}

/** Pausa la lectura `id` (se sigue desde la frase donde iba). */
export function pausarVoz(id: string) {
  if (idActivo !== id || estado !== 'leyendo') return
  sesion++
  sintesis()?.cancel()
  estado = 'pausado'
  avisar()
}

export function seguirVoz(id: string) {
  if (idActivo !== id || estado !== 'pausado') return
  hablarDesde(indice)
}

/** Para la lectura `id`; sin argumento, la que esté sonando. */
export function pararVoz(id?: string) {
  if (id !== undefined && idActivo !== id) return
  const habiaLectura = idActivo !== null
  sesion++
  sintesis()?.cancel()
  if (habiaLectura) terminar()
}
