// src/lib/voz.ts
// ============================================================
// Semitua — Leer en voz alta (voz del dispositivo)
//
// Usa la síntesis de voz del navegador (`speechSynthesis`): cuesta 0 € y no pasa por ningún servidor nuestro.
// Solo se usan voces LOCALES (`localService`): las voces «de red» de algunos navegadores mandan el texto a un tercero y
// aquí no se admiten. Si el dispositivo no tiene ninguna voz local del idioma, no hay botón.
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

/**
 * La mejor voz LOCAL del idioma (`es`, `en`…), o `null` si no hay ninguna.
 * Prefiere las voces «mejoradas» o «naturales» y, a igualdad, la variante de la persona (es-MX si su navegador va en es-MX);
 * penaliza las «compactas» y las robóticas (eSpeak).
 */
export function elegirVoz<T extends VozDispositivo>(voces: readonly T[], idioma: string, preferida = ''): T | null {
  const base = idioma.toLowerCase()
  const pref = norm(preferida)
  let mejor: T | null = null
  let puntos = -Infinity
  for (const v of voces) {
    if (!v.localService) continue
    const lang = norm(v.lang)
    if (lang.split('-')[0] !== base) continue
    let p = 0
    if (pref && lang === pref) p += 20 // su variante (es-MX…) pesa menos que la calidad de la voz
    if (/premium|enhanced|mejorad|natural|neural|siri|\(.*\b(enhanced|premium)\b.*\)/i.test(v.name)) p += 30
    if (/compact/i.test(v.name)) p -= 20
    if (/espeak|robot/i.test(v.name)) p -= 40
    if (v.default) p += 5
    if (p > puntos) { puntos = p; mejor = v }
  }
  return mejor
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

/** ¿Hay una voz local en este idioma? (las voces pueden tardar en cargar: ver `alCambiarVoces`) */
export function hayVoz(idioma: string): boolean {
  const s = sintesis()
  if (!s) return false
  let preferida = ''
  try { preferida = navigator.language } catch { /* sin navegador */ }
  return elegirVoz(s.getVoices(), idioma, preferida) !== null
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
  let preferida = ''
  try { preferida = navigator.language } catch { /* sin navegador */ }
  const voz = elegirVoz(s.getVoices(), idioma, preferida)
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
