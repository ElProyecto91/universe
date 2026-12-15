#!/usr/bin/env node
// scripts/voz-prueba.mjs
// ============================================================
// Verifica src/lib/voz.ts (leer en voz alta con la voz del dispositivo) con un `speechSynthesis` simulado:
//   · Troceado: frases cortas, sin perder texto, sin emojis ni enlaces.
//   · Elección de voz: por defecto SOLO voces locales (privacidad); las de red únicamente con el permiso expreso de la
//     persona; la voz elegida a mano manda; preferencia guardada solo en el dispositivo.
//   · Lectura: frase a frase, pausa y seguir desde la frase donde iba, parar, una sola lectura a la vez, y los avisos
//     tardíos de una lectura vieja no la resucitan.
//   · Integración: toda lectura de IA (TextoIA) lleva el botón, sin IA ni red, y el texto está traducido.
// Uso: node scripts/voz-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra !== '' ? '  → ' + extra : ''}`)
}
const espera = ms => new Promise(r => setTimeout(r, ms))

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-'))
const salida = path.join(carpeta, 'voz.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/voz.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const V = await import(pathToFileURL(salida).href)

// ═══ 1. Troceado ═══
console.log('\n── Troceado en frases ──')
const parrafo1 = 'Hoy el cielo te invita a mirar hacia dentro. La Luna en Cáncer suaviza lo que ayer pesaba, y eso no es poca cosa. Es un buen día para observar sin exigirte nada, con la curiosidad de quien mira un paisaje conocido desde otro ángulo.'
const parrafo2 = 'Quizá notes cansancio; no lo juzgues. ¿Qué necesitas de verdad? Respira, escucha y deja que la respuesta llegue sin prisa… 🌙✨ Más en https://semitua.com/hoy y listo. Cuando termines, vuelve a lo cotidiano con un gesto pequeño, como beber agua despacio o abrir una ventana.'
const lectura = [parrafo1, parrafo2, parrafo1, parrafo2].join('\n\n')
const frases = V.partirEnFrases(lectura)
ok(frases.length >= 6 && frases.every(f => f.length <= 200), 'Frases de como mucho 200 caracteres', frases.map(f => f.length).join(', '))
const soloLetras = s => s.replace(/[^\p{L}]/gu, '')
const esperado = soloLetras(lectura.replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}]/gu, ''))
ok(soloLetras(frases.join(' ')) === esperado, 'No se pierde ni se inventa ninguna letra (sin emojis ni enlaces)')
ok(!frases.some(f => /https?:|🌙|✨/u.test(f)), 'No quedan emojis ni enlaces')
ok(frases[0].startsWith('Hoy el cielo') && frases.some(f => f.startsWith('Quizá')), 'Los párrafos no se mezclan: «Quizá…» abre frase')
const larga = 'palabra '.repeat(80).trim() + '. Fin.'
const fl = V.partirEnFrases(larga)
ok(fl.every(f => f.length <= 200) && soloLetras(fl.join('')) === soloLetras(larga), 'Una frase sin signos de 640 caracteres se parte sin perder nada', fl.map(f => f.length).join(', '))
const sinEspacios = 'a'.repeat(450)
ok(V.partirEnFrases(sinEspacios).every(f => f.length <= 200) && V.partirEnFrases(sinEspacios).join('').length === 450, 'Incluso sin espacios ni signos se parte')
ok(V.partirEnFrases('').length === 0 && V.partirEnFrases('  \n\n ').length === 0 && V.partirEnFrases('🌙✨').length === 0, 'Texto vacío o solo emojis: nada que leer')
const coma = ('Una frase muy larga con muchas partes, ' .repeat(10)).trim()
ok(V.partirEnFrases(coma).every(f => f.length <= 200), 'Corta por comas antes que a mitad de palabra', V.partirEnFrases(coma).map(f => f.slice(-12)).join(' | ').slice(0, 80))

// ═══ 2. Elección de voz ═══
console.log('\n── Elección de voz (solo locales) ──')
const v = (name, lang, localService, extra = {}) => ({ name, lang, localService, ...extra })
const voces = [
  v('Google español', 'es-ES', false),
  v('Google español de Estados Unidos', 'es-US', false),
  v('Monica', 'es-ES', true, { default: true }),
  v('Paulina (Enhanced)', 'es-MX', true),
  v('Jorge (compacta)', 'es-ES', true),
  v('eSpeak Spanish', 'es', true),
  v('Samantha', 'en_US', true),
  v('Microsoft Helena - Spanish (Spain)', 'es-ES', false),
]
ok(V.elegirVoz(voces, 'es', 'es-ES').name === 'Paulina (Enhanced)', 'Entre las locales, prefiere la «mejorada» a la normal', V.elegirVoz(voces, 'es', 'es-ES').name)
ok(V.elegirVoz(voces, 'es', 'es-MX').name === 'Paulina (Enhanced)', 'Y la de la variante de la persona (es-MX)')
ok(V.elegirVoz(voces.filter(x => x.name !== 'Paulina (Enhanced)'), 'es', 'es-ES').name === 'Monica', 'Sin «mejorada», la normal y por defecto antes que la compacta y la eSpeak')
ok(![...voces].filter(x => !x.localService).some(x => V.elegirVoz(voces, 'es', 'es-ES') === x), 'Nunca elige una voz de red', '')
ok(V.elegirVoz(voces.filter(x => !x.localService), 'es', 'es-ES') === null, 'Si solo hay voces de red (que mandan el texto a un tercero): ninguna, no hay botón')
ok(V.elegirVoz(voces, 'fr', 'fr-FR') === null, 'Sin voz local en francés: ninguna')
ok(V.elegirVoz(voces, 'en', 'en-GB').name === 'Samantha', 'Reconoce idiomas con guion bajo (en_US de Android)')
ok(V.elegirVoz([], 'es') === null, 'Sin voces: ninguna')
ok(V.elegirVoz(voces.filter(x => /espeak/i.test(x.name)), 'es', '')?.name === 'eSpeak Spanish', 'Si solo hay una eSpeak, la usa antes que nada (mejor eso que dejar sin botón a quien solo tiene esa)')

console.log('\n── Voces de red solo con permiso ──')
ok(V.vocesDelIdioma(voces, 'es', 'es-ES').every(x => x.localService), 'Por defecto la lista de voces solo trae locales')
const conRed = V.vocesDelIdioma(voces, 'es', 'es-ES', { red: true })
ok(conRed.some(x => !x.localService) && conRed.length === 7, 'Con permiso aparecen también las de red', conRed.map(x => x.name).join(', '))
ok(V.elegirVoz(voces, 'es', 'es-ES', { red: true }).localService === false, 'Con permiso, una voz de red buena gana a las locales corrientes', V.elegirVoz(voces, 'es', 'es-ES', { red: true }).name)
ok(V.elegirVoz(voces, 'es', 'es-ES', { red: false }).localService === true, 'Sin permiso (red: false) nunca sale una de red')
ok(V.elegirVoz(voces, 'es', 'es-ES', { nombre: 'Jorge (compacta)' }).name === 'Jorge (compacta)', 'La voz elegida a mano manda sobre la «mejor»')
ok(V.elegirVoz(voces, 'es', 'es-ES', { nombre: 'Google español' }).localService === true, 'Una voz de red elegida a mano NO se usa si no hay permiso (vuelve a la mejor local)')
ok(V.elegirVoz(voces, 'es', 'es-ES', { nombre: 'Voz que no existe' }).name === 'Paulina (Enhanced)', 'Si la voz elegida ya no existe, vuelve a la mejor')
ok(V.elegirVoz(voces.filter(x => !x.localService), 'es', 'es-ES') === null && V.elegirVoz(voces.filter(x => !x.localService), 'es', 'es-ES', { red: true }) !== null, 'Solo voces de red: nada sin permiso, algo con permiso')

const almacen = new Map()
globalThis.localStorage = { getItem: k => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, x) => { almacen.set(k, String(x)) }, removeItem: k => { almacen.delete(k) } }
ok(JSON.stringify(V.leerPreferenciaVoz()) === JSON.stringify({ red: false, voces: {} }), 'Sin nada guardado: voces de red apagadas')
V.guardarPreferenciaVoz({ red: true, voces: { es: 'Monica' } })
ok(V.leerPreferenciaVoz().red === true && V.leerPreferenciaVoz().voces.es === 'Monica', 'La preferencia se guarda y se lee')
almacen.set('semitua_voz', '{"red":"si","voces":{"es":5,"en":"Samantha"}}')
ok(V.leerPreferenciaVoz().red === false && JSON.stringify(V.leerPreferenciaVoz().voces) === '{"en":"Samantha"}', 'Una preferencia corrupta no activa la red (solo `true` exacto) y descarta lo que no es texto')
almacen.set('semitua_voz', 'esto no es json')
ok(V.leerPreferenciaVoz().red === false, 'JSON roto: vuelve a la opción privada')
const rotoLS = globalThis.localStorage; globalThis.localStorage = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }
ok(V.leerPreferenciaVoz().red === false && (V.guardarPreferenciaVoz({ red: true, voces: {} }), true), 'Sin almacenamiento (modo privado): ni falla ni activa la red')
globalThis.localStorage = rotoLS; almacen.clear()
const disp = (() => { globalThis.speechSynthesis = { getVoices: () => voces, addEventListener() {}, removeEventListener() {}, speak() {}, cancel() {} }; globalThis.SpeechSynthesisUtterance = function () {}; return V.vocesDisponibles('es') })()
ok(disp.locales.length === 4 && disp.deRed.length === 3, 'vocesDisponibles separa locales (4) y de red (3)', `${disp.locales.length}/${disp.deRed.length}`)
ok(V.vocesDisponibles('fr').locales.length === 0 && V.vocesDisponibles('fr').deRed.length === 0, 'Idioma sin voces: nada')
const soloRed = [v('Google français', 'fr-FR', false)]
globalThis.speechSynthesis.getVoices = () => soloRed
ok(V.hayVoz('fr') === false, 'hayVoz: con solo voces de red y sin permiso, no hay voz usable')
V.guardarPreferenciaVoz({ red: true, voces: {} })
ok(V.hayVoz('fr') === true, 'Con permiso, sí')
almacen.clear()

// ═══ 3. Lectura con un speechSynthesis simulado ═══
console.log('\n── Lectura ──')
const habladas = []
let utteranceEnCurso = null
let cancelaciones = 0
class Utterance { constructor(t) { this.text = t } }
const sintesis = {
  getVoices: () => voces,
  speak(u) { utteranceEnCurso = u; habladas.push(u.text) },
  cancel() { cancelaciones++; utteranceEnCurso = null },
  addEventListener() {}, removeEventListener() {},
}
globalThis.SpeechSynthesisUtterance = Utterance
globalThis.speechSynthesis = sintesis
const fin = () => { const u = utteranceEnCurso; utteranceEnCurso = null; u?.onend?.() }

let avisos = 0
const baja = V.suscribirVoz(() => avisos++)
ok(V.hayVoz('es') === true && V.hayVoz('fr') === false, 'hayVoz: sí en español (hay una local) y no en francés')

habladas.length = 0
ok(V.leerEnVoz('a', lectura, 'es') === true, 'Empieza a leer')
ok(V.estadoVoz('a') === 'leyendo' && V.estadoVoz('b') === 'parado', 'El estado es de SU lectura: otra lectura se ve parada')
await espera(100)
ok(habladas.length === 1 && habladas[0] === frases[0], 'Suena la primera frase (tras un instante, que Chrome lo necesita)', habladas[0]?.slice(0, 30))
ok(utteranceEnCurso.voice.name === 'Paulina (Enhanced)' && utteranceEnCurso.lang === 'es-MX', 'Con la voz elegida y su idioma')
fin(); ok(habladas.length === 2 && habladas[1] === frases[1], 'Al acabar una frase empieza la siguiente')
fin()
// pausa: se sigue desde la frase donde iba
V.pausarVoz('a')
ok(V.estadoVoz('a') === 'pausado', 'Pausar deja la lectura en pausa')
const antes = habladas.length
await espera(100)
ok(habladas.length === antes, 'En pausa no suena nada nuevo')
V.seguirVoz('a'); await espera(100)
ok(V.estadoVoz('a') === 'leyendo' && habladas[habladas.length - 1] === frases[2], 'Seguir retoma desde la frase donde iba (no desde el principio)', habladas[habladas.length - 1]?.slice(0, 30))
// un aviso tardío de la frase cancelada no debe adelantar la lectura
const u1 = utteranceEnCurso
V.pausarVoz('a'); u1.onend(); u1.onerror?.({})
ok(V.estadoVoz('a') === 'pausado' && habladas.length === antes + 1, 'Los avisos tardíos de una lectura parada no la resucitan ni la adelantan')
V.seguirVoz('a'); await espera(100)
ok(habladas[habladas.length - 1] === frases[2], 'Tras ese aviso tardío, seguir repite la frase pendiente, sin saltarse ninguna')
// una sola lectura a la vez
const antesB = cancelaciones
V.leerEnVoz('b', 'Otra lectura distinta. Con dos frases.', 'es')
ok(V.estadoVoz('a') === 'parado' && V.estadoVoz('b') === 'leyendo' && cancelaciones > antesB, 'Empezar otra lectura corta la anterior (una sola a la vez)')
await espera(100)
fin(); fin(); await espera(20)
ok(V.estadoVoz('b') === 'parado', 'Al terminar la última frase, la lectura acaba sola')
// parar
V.leerEnVoz('c', lectura, 'es'); await espera(100)
V.pararVoz('otra'); ok(V.estadoVoz('c') === 'leyendo', 'Parar «otra» no toca la lectura c')
V.pararVoz('c'); ok(V.estadoVoz('c') === 'parado', 'Parar detiene la lectura')
const n = habladas.length; await espera(100)
ok(habladas.length === n, 'Después de parar no suena nada más')
// parar durante el instante de espera previo
V.leerEnVoz('d', lectura, 'es'); V.pararVoz('d'); await espera(100)
ok(habladas.length === n, 'Parar justo al pulsar (antes de que suene) también la detiene')
// error de la voz
V.leerEnVoz('e', lectura, 'es'); await espera(100); utteranceEnCurso.onerror({})
ok(V.estadoVoz('e') === 'parado', 'Si la voz falla, la lectura se da por acabada (sin quedarse «leyendo»)')
// sin voz o sin texto
ok(V.leerEnVoz('f', lectura, 'fr') === false && V.estadoVoz('f') === 'parado', 'En un idioma sin voz local no suena nada y no se queda atascada')
ok(V.leerEnVoz('g', '🌙✨', 'es') === false, 'Sin nada que leer, tampoco')
V.pararVoz()
ok(avisos > 10, 'Los botones reciben aviso de cada cambio', String(avisos))
baja()
// sin speechSynthesis (navegadores viejos)
delete globalThis.speechSynthesis
ok(V.hayVoz('es') === false && V.leerEnVoz('h', lectura, 'es') === false, 'Sin speechSynthesis: no hay voz ni errores')
V.pararVoz('h'); ok(true, 'Y parar no revienta')

// ═══ 4. Integración ═══
console.log('\n── Integración ──')
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8')
const texto = leer('src/components/TextoIA.tsx')
ok(texto.includes('BotonVoz') && /MIN_CARACTERES_VOZ\s*=\s*\d+/.test(texto) && texto.includes('sinVoz'), 'TextoIA pone el botón en las lecturas largas y se puede quitar con sinVoz')
const sucio = ['src/lib/voz.ts', 'src/components/BotonVoz.tsx'].filter(f => /llamarGemini|fetch\(|supabase|XMLHttpRequest|sendBeacon/i.test(leer(f).replace(/\/\/.*$/gm, '')))
ok(sucio.length === 0, 'Ni la lógica ni el botón usan IA, base de datos ni red', sucio.join(', '))
ok(/v\.localService \|\| opciones\.red === true/.test(leer('src/lib/voz.ts')), 'El código descarta las voces de red salvo permiso expreso')
ok(/red: leerPreferenciaVoz\(\)\.red|red: pref\.red/.test(leer('src/lib/voz.ts')) && !/red: true\s*\}\)\s*$/m.test(leer('src/components/BotonVoz.tsx')), 'El permiso sale de la preferencia guardada, nunca está activado por defecto en el código')
const legal = leer('src/pages/Legal.tsx')
ok(/Lectura en voz alta/.test(legal) && /Servicio de voz de tu navegador/.test(legal), 'Legal.tsx explica las voces de red (datos que recogemos y terceros)')
ok(!/speechSynthesis\.(pause|resume)|\.pause\(\)|\.resume\(\)/.test(leer('src/lib/voz.ts').replace(/\/\/.*$/gm, '')), 'No usa pause/resume del navegador (no funcionan en Android)')
const dic = idioma => JSON.parse(fs.readFileSync(path.join(RAIZ, `src/i18n/diccionarios/${idioma}/ui.json`), 'utf8'))
const claves = ['Escuchar', 'Pausar', 'Seguir escuchando', 'Parar', 'Escuchar esta lectura', 'Cambiar voz', 'Voz', 'Automática (la mejor)', '{0} · de red', 'Usar voces mejoradas de red']
const falta = []
for (const i of ['en', 'pt', 'fr', 'it', 'de']) { const d = dic(i); for (const c of claves) if (!d[c]) falta.push(`${i}:${c}`) }
ok(falta.length === 0, 'Los textos del botón están traducidos a los 5 idiomas', falta.join(', '))

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} PRUEBA(S) FALLIDA(S)`)
process.exit(fallos === 0 ? 0 : 1)
