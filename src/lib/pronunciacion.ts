// src/lib/pronunciacion.ts
// ============================================================
// Semitua — Cómo se pronuncia cada rezado
// Escribe las palabras de un rezado con las letras del idioma de quien lee (es, en, pt, fr, it, de) para poder decirlo en voz alta.
// La sílaba en MAYÚSCULAS es la que lleva la fuerza. Es una guía aproximada, no el alfabeto fonético internacional.
//   · Castellano, asturiano y gallego: por reglas. Canarias y Chile con seseo y yeísmo; en Asturias y Galicia la «x» suena «sh».
//   · Portugués antiguo e inglés: palabra por palabra, con pronunciacion-lexico.json (si cambia un texto, la prueba pide sus palabras).
// Se calcula en el navegador: sin IA, sin red y sin coste. Módulo puro (sin React): lo prueba Node.
// ============================================================

import lexico from './pronunciacion-lexico.json'

export type Lector = 'es' | 'en' | 'pt' | 'fr' | 'it' | 'de'
type Region = 'canarias' | 'asturias' | 'galicia' | 'portugal' | 'chile' | 'escocia' | 'irlanda'

interface Silaba { sonidos: string[]; tonica: boolean }

const PALABRA = /\p{L}+(?:[’'-]\p{L}+)*/gu

// ── Del texto a los sonidos: castellano, asturiano y gallego ───────────────

interface Letra { son: string; vocal: boolean; tilde: boolean; debil: boolean }

const VOCALES: Record<string, [string, boolean]> = {
  a: ['a', false], e: ['e', false], i: ['i', false], o: ['o', false], u: ['u', false],
  á: ['a', true], é: ['e', true], í: ['i', true], ó: ['o', true], ú: ['u', true], ô: ['o', true], ê: ['e', true], ü: ['w', false],
}

function letras(p: string, norte: boolean): Letra[] {
  const r: Letra[] = []
  const c = (son: string) => r.push({ son, vocal: false, tilde: false, debil: false })
  const esVocal = (x: string | undefined) => x !== undefined && x in VOCALES
  const suave = (x: string | undefined) => x !== undefined && 'eiéí'.includes(x)
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[i + 1], antes = p[i - 1]
    if (a === 't' && b === 'c' && p[i + 2] === 'h') { c('tʃ'); i += 2 }
    else if (a === 'c' && b === 'h') { c('tʃ'); i++ }
    else if (a === 'l' && b === 'l') { c(norte ? 'ʎ' : 'ʝ'); i++ }
    else if (a === 'r' && b === 'r') { c('r'); i++ }
    else if (a === 'r') c(i === 0 || 'nls'.includes(antes) ? 'r' : 'ɾ')
    else if (a === 'q' && b === 'u') { c('k'); i++ }
    else if (a === 'g' && b === 'u' && suave(p[i + 2])) { c('g'); i++ }
    else if (a === 'g') c(suave(b) ? 'x' : 'g')
    else if (a === 'c') c(suave(b) ? (norte ? 'θ' : 's') : 'k')
    else if (a === 'z') c(norte ? 'θ' : 's')
    else if (a === 'j') c('x')
    else if (a === 'ñ' || a === 'ç') c(a === 'ñ' ? 'ɲ' : 's')
    else if (a === 'v') c('b')
    else if (a === 'x') { if (norte) c('ʃ'); else { c('k'); c('s') } }
    else if (a === 'h') continue
    else if (a === 'y') {
      if (esVocal(b)) c('ʝ')
      else r.push({ son: 'i', vocal: true, tilde: false, debil: true })
    } else if (a in VOCALES) {
      const [son, tilde] = VOCALES[a]
      r.push({ son, vocal: son !== 'w', tilde, debil: son === 'i' || son === 'u' })
    } else c(a)
  }
  return r
}

const ATAQUES = new Set(['pɾ', 'bɾ', 'kɾ', 'gɾ', 'fɾ', 'tɾ', 'dɾ', 'pl', 'bl', 'kl', 'gl', 'fl'])
const DIPTONGOS: Record<string, string> = { aj: 'aɪ', ej: 'eɪ', oj: 'ɔɪ', aw: 'aʊ', ow: 'oʊ' }

function silabasIbericas(palabra: string, norte: boolean): Silaba[] {
  const ls = letras(palabra, norte)
  // Núcleos: vocales seguidas forman una sílaba si una de ellas es i/u sin tilde
  const nucleos: number[][] = []
  ls.forEach((l, i) => {
    if (!l.vocal) return
    const ultimo = nucleos[nucleos.length - 1]
    const previa = ls[i - 1]
    if (ultimo && previa?.vocal && ((l.debil && !l.tilde) || (previa.debil && !previa.tilde))) ultimo.push(i)
    else nucleos.push([i])
  })
  if (nucleos.length === 0) return [{ sonidos: ls.map(l => l.son), tonica: false }]

  const cortes = [0]
  for (let n = 1; n < nucleos.length; n++) {
    const desde = nucleos[n - 1][nucleos[n - 1].length - 1] + 1
    const hasta = nucleos[n][0]
    const medio = ls.slice(desde, hasta).map(l => l.son)
    let ataque = Math.min(1, medio.length)
    if (medio.length >= 2 && ATAQUES.has(medio.slice(-2).join(''))) ataque = 2
    cortes.push(hasta - ataque)
  }

  const conTilde = nucleos.findIndex(n => n.some(i => ls[i].tilde))
  const acabaLlana = /[aeiouns]$/.test(palabra)
  const tonica = conTilde >= 0 ? conTilde : nucleos.length === 1 ? 0 : acabaLlana ? nucleos.length - 2 : nucleos.length - 1

  return nucleos.map((nucleo, n) => {
    // La vocal plena del núcleo; las i/u que la acompañan son semivocales
    const plena = nucleo.find(i => !ls[i].debil || ls[i].tilde) ?? nucleo[nucleo.length - 1]
    const sonidos: string[] = []
    for (let i = cortes[n]; i < (cortes[n + 1] ?? ls.length); i++) {
      const l = ls[i]
      let son = l.son
      if (nucleo.includes(i) && i !== plena) son = son === 'i' ? 'j' : son === 'u' ? 'w' : son
      const junto = DIPTONGOS[(sonidos[sonidos.length - 1] ?? '') + son]
      if (junto && nucleo.includes(i)) sonidos[sonidos.length - 1] = junto
      else sonidos.push(son)
    }
    return { sonidos, tonica: nucleos.length > 1 && n === tonica }
  })
}

// ── Del diccionario a los sonidos: portugués e inglés ──────────────────────

const SONIDO = /tʃ|dʒ|aɪ|eɪ|ɔɪ|aʊ|oʊ|ɑː|ɔː|ɜː|iː|uː|./gu

function silabasDeLexico(palabra: string, idioma: 'pt' | 'en'): Silaba[] | null {
  const ficha = (lexico[idioma] as Record<string, string>)[palabra]
  if (!ficha) return null
  return ficha.split('.').map(s => ({ tonica: s.startsWith('ˈ'), sonidos: s.replace('ˈ', '').match(SONIDO) ?? [] }))
}

// ── De los sonidos a las letras del lector ─────────────────────────────────

type Tabla = Record<string, string>
// Cada fila: es, en, pt, fr, it, de
const FILAS: Record<string, string[]> = {
  a: ['a', 'ah', 'a', 'a', 'a', 'a'], e: ['e', 'eh', 'e', 'é', 'e', 'e'], i: ['i', 'ee', 'i', 'i', 'i', 'i'],
  o: ['o', 'oh', 'o', 'o', 'o', 'o'], u: ['u', 'oo', 'u', 'ou', 'u', 'u'],
  ɛ: ['e', 'eh', 'é', 'è', 'è', 'ä'], ɔ: ['o', 'aw', 'ó', 'o', 'ò', 'o'], ɒ: ['o', 'o', 'ó', 'o', 'ò', 'o'],
  ɐ: ['a', 'uh', 'a', 'a', 'a', 'a'], ɨ: ['e', 'uh', 'e', 'e', 'e', 'e'], ə: ['e', 'uh', 'e', 'e', 'e', 'e'],
  ɪ: ['i', 'ih', 'i', 'i', 'i', 'i'], ʊ: ['u', 'uu', 'u', 'ou', 'u', 'u'], æ: ['a', 'a', 'é', 'a', 'a', 'ä'], ʌ: ['a', 'uh', 'a', 'a', 'a', 'a'],
  'ɑː': ['a', 'ah', 'á', 'â', 'a', 'ah'], 'ɔː': ['o', 'aw', 'ó', 'ô', 'o', 'oh'], 'ɜː': ['er', 'ur', 'âr', 'eur', 'er', 'ör'],
  'iː': ['i', 'ee', 'i', 'i', 'i', 'ie'], 'uː': ['u', 'oo', 'u', 'ou', 'u', 'uh'],
  'aɪ': ['ai', 'eye', 'ai', 'aï', 'ai', 'ai'], 'eɪ': ['ei', 'ay', 'ei', 'eï', 'ei', 'ej'], 'ɔɪ': ['oi', 'oy', 'ói', 'oï', 'oi', 'eu'],
  'aʊ': ['au', 'ow', 'au', 'aou', 'au', 'au'], 'oʊ': ['ou', 'oh', 'ou', 'ô', 'ou', 'ou'],
  ã: ['an', 'uhn', 'an', 'an', 'an', 'an'], ẽ: ['en', 'ehn', 'en', 'in', 'en', 'en'], ĩ: ['in', 'een', 'in', 'in', 'in', 'in'],
  õ: ['on', 'ohn', 'on', 'on', 'on', 'on'], ũ: ['un', 'oon', 'un', 'oun', 'un', 'un'],
  j: ['i', 'y', 'i', 'y', 'i', 'j'], w: ['u', 'w', 'u', 'ou', 'u', 'u'],
  b: ['b', 'b', 'b', 'b', 'b', 'b'], d: ['d', 'd', 'd', 'd', 'd', 'd'], f: ['f', 'f', 'f', 'f', 'f', 'f'], g: ['g', 'g', 'g', 'g', 'g', 'g'],
  k: ['k', 'k', 'k', 'k', 'k', 'k'], l: ['l', 'l', 'l', 'l', 'l', 'l'], m: ['m', 'm', 'm', 'm', 'm', 'm'], n: ['n', 'n', 'n', 'n', 'n', 'n'],
  p: ['p', 'p', 'p', 'p', 'p', 'p'], t: ['t', 't', 't', 't', 't', 't'], v: ['v', 'v', 'v', 'v', 'v', 'w'], h: ['j', 'h', 'h', 'h', 'h', 'h'],
  ŋ: ['ng', 'ng', 'ng', 'ng', 'ng', 'ng'], ɲ: ['ñ', 'ny', 'nh', 'gn', 'gn', 'nj'], ʎ: ['ll', 'ly', 'lh', 'ly', 'gl', 'lj'], ʝ: ['y', 'y', 'i', 'y', 'i', 'j'],
  s: ['s', 's', 's', 's', 's', 'ss'], z: ['s', 'z', 'z', 'z', 's', 's'], θ: ['z', 'th', 'th', 'th', 'th', 'th'], ð: ['d', 'dh', 'dh', 'dh', 'dh', 'dh'],
  ʃ: ['sh', 'sh', 'ch', 'ch', 'sc', 'sch'], ʒ: ['zh', 'zh', 'j', 'j', 'j', 'sch'], tʃ: ['ch', 'ch', 'tch', 'tch', 'c', 'tsch'],
  dʒ: ['y', 'j', 'dj', 'dj', 'g', 'dsch'], x: ['j', 'kh', 'kh', 'kh', 'kh', 'ch'], r: ['rr', 'rr', 'rr', 'rr', 'rr', 'rr'],
  ɾ: ['r', 'r', 'r', 'r', 'r', 'r'], ɹ: ['r', 'r', 'r', 'r', 'r', 'r'],
}
const LECTORES: Lector[] = ['es', 'en', 'pt', 'fr', 'it', 'de']
const TABLAS = Object.fromEntries(LECTORES.map((l, n) => [l, Object.fromEntries(Object.entries(FILAS).map(([k, v]) => [k, v[n]]))])) as Record<Lector, Tabla>

/** Ortografía de cada idioma según lo que viene delante y detrás */
function escribir(sonidos: string[], lector: Lector, inicio: boolean): string[] {
  const t = TABLAS[lector]
  return sonidos.map((s, i) => {
    const antes = sonidos[i - 1], despues = sonidos[i + 1]
    const letra = t[s] ?? s
    const sig = despues === undefined ? '' : (t[despues] ?? despues)
    const palatal = /^[eéèiï]/.test(sig)
    const vocal = (x: string | undefined) => x !== undefined && /^[aeéèiouáâóôòɛɔ]/.test(t[x] ?? x)
    if (lector === 'es') {
      if (s === 'k') return palatal ? 'qu' : despues && /^[aou]/.test(sig) ? 'c' : 'k'
      if (s === 'g' && palatal) return 'gu'
      if (s === 'r' && inicio && i === 0) return 'r'
      if (s === 'dʒ' && !vocal(despues)) return 'ch' // «charge»: una «y» final se leería «i»
    }
    if ((lector === 'pt') && s === 'k') return palatal ? 'qu' : despues && /^[aoóu]/.test(sig) ? 'c' : 'k'
    if ((lector === 'fr' || lector === 'pt') && s === 'g' && palatal) return 'gu'
    if ((lector === 'fr' || lector === 'pt' || lector === 'it') && s === 's' && vocal(despues) && (vocal(antes) || (inicio && i === 0 && lector === 'fr'))) return 'ss'
    // En francés «an», «on» se leen nasales: si la «n» es de verdad, se dobla
    if (lector === 'fr' && (s === 'n' || s === 'm') && vocal(antes) && !vocal(despues)) return letra + letra
    if (lector === 'it') {
      if (s === 'k') return palatal ? 'ch' : despues && /^[aoòu]/.test(sig) ? 'c' : 'k'
      if (s === 'g' && palatal) return 'gh'
      if ((s === 'tʃ' || s === 'dʒ' || s === 'ʃ') && !palatal) return letra + 'i'
      if (s === 'ʎ' && !/^i/.test(sig)) return 'gli'
    }
    return letra
  })
}

const juntar = (silabas: Silaba[], lector: Lector): string =>
  silabas.map((s, i) => {
    const texto = escribir([...s.sonidos, ...(silabas[i + 1]?.sonidos.slice(0, 1) ?? [])], lector, i === 0).slice(0, s.sonidos.length).join('')
    return s.tonica && silabas.length > 1 ? texto.toLocaleUpperCase(lector) : texto
  }).join('-')

// ── Un rezado entero ───────────────────────────────────────────────────────

/** ¿Necesita guía quien lee en `lector`? No si el rezado ya está en su idioma */
export function necesitaGuia(texto: string, region: Region, lector: Lector): boolean {
  if (region === 'escocia' || region === 'irlanda') return lector !== 'en'
  if (region === 'portugal') return lector !== 'pt'
  // En castellano solo hace falta donde hay sonidos que no son suyos (la «x» asturiana o gallega)
  if (lector === 'es') return (region === 'asturias' || region === 'galicia') && /x/i.test(texto)
  return true
}

/** El rezado escrito como suena para `lector`, con la puntuación y los saltos de línea del original; null si no hace falta */
export function pronunciar(texto: string, region: Region, lector: Lector): string | null {
  if (!necesitaGuia(texto, region, lector)) return null
  const lengua = region === 'escocia' || region === 'irlanda' ? 'en' : region === 'portugal' ? 'pt' : null
  const norte = region === 'asturias' || region === 'galicia'
  // En castellano y gallego las elisiones y «pol-o» se leen como una sola palabra
  const entrada = lengua ? texto : texto.replace(/(\p{L})[’']\s*(?=\p{L})/gu, '$1').replace(/(\p{L})-(?=\p{L})/gu, '$1')
  return entrada.replace(PALABRA, palabra => {
    const p = palabra.toLocaleLowerCase('es')
    const silabas = lengua ? silabasDeLexico(p, lengua) : silabasIbericas(p, norte)
    return silabas ? juntar(silabas, lector) : palabra
  })
}
