#!/usr/bin/env node
// scripts/marsella-prueba.mjs
// ============================================================
// Verifica el Tarot de Marsella (src/lib/marsella.ts y public/marsella/):
//   · Las 78 cartas, sus ids, direcciones y el orden de la baraja de Marsella (Justicia VIII, Fuerza XI).
//   · Que cada carta tiene sus textos (los mayores, mensaje) y que ninguno contiene lenguaje de predicción.
//   · La tirada: cartas distintas, sin sesgo, sin repetir, y que rechaza cantidades no válidas.
//   · El SEO: 79 rutas únicas con títulos y descripciones de longitud razonable.
//   · Las imágenes: existen las 78 + 78 miniaturas + el dorso, son WebP válidos, del tamaño previsto,
//     distintos entre sí, y ninguna URL externa en la página.
//   · El cableado: rutas en App.tsx, sitemap y entrada en Tradiciones.
// Uso: node scripts/marsella-prueba.mjs   (necesita `npm install` y ImageMagick; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8')

let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra !== '' ? '  → ' + extra : ''}`)
}

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'marsella-prueba-'))
const compilar = async (entrada, nombre) => {
  const salida = path.join(carpeta, nombre)
  await build({ entryPoints: [path.join(RAIZ, entrada)], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
  return import(pathToFileURL(salida).href)
}
const M = await compilar('src/lib/marsella.ts', 'marsella.mjs')
const T = await compilar('src/lib/motores/taro78.ts', 'taro78.mjs')
const { CARTAS } = M

// ═══ 1. Las 78 cartas ═══
console.log('\n── Las 78 cartas ──')
ok(CARTAS.length === 78, '78 cartas', String(CARTAS.length))
ok(new Set(CARTAS.map(c => c.id)).size === 78, '78 ids distintos')
ok(new Set(CARTAS.map(c => c.slug)).size === 78, '78 direcciones distintas')
ok(CARTAS.every(c => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)), 'Direcciones en minúsculas, sin tildes ni espacios')
ok(new Set(CARTAS.map(c => c.nombre)).size === 78, '78 nombres distintos')
ok(new Set(CARTAS.map(c => c.original)).size === 78, '78 nombres franceses distintos')
ok(CARTAS.filter(c => c.arcano === 'mayor').length === 22 && CARTAS.filter(c => c.arcano === 'menor').length === 56, '22 mayores y 56 menores')
for (const p of M.PALOS) ok(CARTAS.filter(c => c.palo === p).length === 14, `14 cartas de ${p}`)
ok(CARTAS.slice(0, 22).every((c, i) => c.id === `m${String(i).padStart(2, '0')}`), 'Los 22 primeros son los mayores, de m00 a m21, en orden')
ok(CARTAS.every(c => c.imagen === `/marsella/${c.id}.webp`), 'La imagen de cada carta es /marsella/<id>.webp')

console.log('\n── Orden de la baraja de Marsella ──')
const porId = Object.fromEntries(CARTAS.map(c => [c.id, c]))
ok(porId.m00.nombre === 'El Loco' && porId.m00.numero === '0' && porId.m00.original === 'Le Fol', 'm00 = El Loco (Le Fol, como lo rotula la baraja de Dodal), número 0')
ok(porId.m08.nombre === 'La Justicia' && porId.m08.numero === 'VIII' && porId.m08.original === 'La Justice', 'm08 = La Justicia, VIII (en Rider-Waite es la XI)')
ok(porId.m11.nombre === 'La Fuerza' && porId.m11.numero === 'XI' && porId.m11.original === 'La Force', 'm11 = La Fuerza, XI (en Rider-Waite es la VIII)')
ok(porId.m13.nombre === 'La Muerte' && porId.m13.original === 'L’Arcane sans nom', 'm13 = La Muerte, «el arcano sin nombre»')
ok(porId.m21.nombre === 'El Mundo' && porId.m21.numero === 'XXI', 'm21 = El Mundo, XXI')
const romano = n => ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'][n]
ok(CARTAS.slice(0, 22).every((c, i) => c.numero === romano(i)), 'Los números romanos siguen el orden')
ok(porId['bastos-01'].numero === 'As' && porId['bastos-01'].original === 'As de Bâtons', 'bastos-01 = As de Bâtons')
ok(porId['copas-11'].original === 'Valet de Coupes' && porId['copas-12'].original === 'Cavalier de Coupes' && porId['copas-13'].original === 'Reine de Coupes' && porId['copas-14'].original === 'Roi de Coupes', 'Las figuras se llaman Valet, Cavalier, Reine y Roi')
ok(porId['espadas-05'].original === 'Cinq de Épées', 'espadas-05 = Cinq de Épées', porId['espadas-05'].original)
ok(porId['oros-10'].numero === '10' && porId['oros-10'].original === 'Dix de Deniers', 'oros-10 = Dix de Deniers')

console.log('\n── Textos ──')
ok(CARTAS.every(c => typeof c.keywords === 'string' && c.keywords.split(' · ').length >= 2), 'Todas tienen al menos dos palabras clave')
ok(CARTAS.filter(c => c.arcano === 'mayor').every(c => c.mensaje && c.mensaje.length > 30), 'Cada arcano mayor tiene su mensaje')
ok(CARTAS.filter(c => c.arcano === 'menor').every(c => c.mensaje === undefined && c.palo), 'Las menores no llevan mensaje propio y tienen palo')
// Cada nombre y palabra clave sale de los datos del resto de la app, que ya están traducidos.
const menores = T.ARCANOS_MENORES
ok(M.PALOS.every(p => menores[p].every((c, i) => porId[`${p}-${String(i + 1).padStart(2, '0')}`].nombre === c.nombre && porId[`${p}-${String(i + 1).padStart(2, '0')}`].keywords === c.keywords)), 'Las 56 menores coinciden con taro78.ts')
// Lenguaje de predicción: la IA y el contenido solo reflexionan.
const PREDICCION = /\b(vas a (morir|enfermar|perder)|te (enga[ñn]a|enga[ñn]ar[áa]|dejar[áa]|traicionar[áa])|morir[áa]s|enfermar[áa]s|ocurrir[áa]|suceder[áa]|pasar[áa] (que|esto)|tu pareja te)\b/i
const textos = CARTAS.flatMap(c => [c.keywords, c.mensaje ?? ''])
ok(textos.every(t => !PREDICCION.test(t)), 'Ningún texto contiene lenguaje de predicción')
ok(CARTAS.every(c => !/[A-Z]{4,}/.test(c.nombre)), 'Ningún nombre está en mayúsculas')

console.log('\n── Búsqueda, navegación y grupos ──')
ok(M.buscarCarta('el-loco')?.id === 'm00' && M.buscarCarta('as-de-bastos')?.id === 'bastos-01' && M.buscarCarta('rey-de-oros')?.id === 'oros-14', 'buscarCarta por dirección')
ok(M.buscarCarta('no-existe') === undefined && M.buscarCarta('') === undefined && M.buscarCarta(undefined) === undefined, 'buscarCarta rechaza lo que no existe')
ok(CARTAS.every(c => M.buscarCarta(c.slug) === c), 'Ida y vuelta dirección ↔ carta en las 78')
ok(M.rutaDeCarta(porId.m00) === '/tarot-marsella/el-loco', 'rutaDeCarta')
ok(M.vecinas(CARTAS[0]).anterior.id === 'oros-14' && M.vecinas(CARTAS[77]).siguiente.id === 'm00', 'Anterior y siguiente dan la vuelta en los extremos')
ok(CARTAS.every((c, i) => M.vecinas(c).siguiente === CARTAS[(i + 1) % 78] && M.vecinas(M.vecinas(c).siguiente).anterior === c), 'Anterior y siguiente son inversos en las 78')
const gs = M.grupos()
ok(gs.length === 5 && gs.map(g => g.cartas.length).join() === '22,14,14,14,14', 'Cinco grupos: 22 + 4 × 14', gs.map(g => g.cartas.length).join())
ok(gs.flatMap(g => g.cartas).length === 78 && new Set(gs.flatMap(g => g.cartas.map(c => c.id))).size === 78, 'Los grupos cubren las 78 cartas una sola vez')

// ═══ 2. Tirada ═══
console.log('\n── Tirada ──')
for (const n of [1, 3, 5, 78]) {
  const t = M.sacar(n)
  ok(t.length === n && new Set(t.map(c => c.id)).size === n, `sacar(${n}): ${n} cartas distintas`)
}
for (const malo of [0, -1, 79, 1.5, NaN, Infinity, '3', null, undefined]) {
  let lanza = false
  try { M.sacar(malo) } catch { lanza = true }
  ok(lanza, `sacar(${String(malo)}) se rechaza`)
}
ok(new Set(M.sacar(78).map(c => c.id)).size === 78, 'sacar(78) es una permutación de la baraja')
// Con un «azar» fijo el resultado es siempre el mismo y no repite.
const fijo = n => n - 1
ok(M.sacar(3, fijo).map(c => c.id).join() === M.sacar(3, fijo).map(c => c.id).join(), 'Con el mismo azar, la misma tirada')
// Distribución: 78 000 tiradas de una carta, cada carta ~1000 veces; chi-cuadrado con 77 grados de libertad (p=0.001 → 124.3).
{
  const veces = Object.fromEntries(CARTAS.map(c => [c.id, 0]))
  const N = 78000
  for (let i = 0; i < N; i++) veces[M.sacar(1)[0].id]++
  const esperado = N / 78
  const chi = Object.values(veces).reduce((s, o) => s + (o - esperado) ** 2 / esperado, 0)
  ok(chi < 124.3, 'Cada carta sale con la misma probabilidad (chi² < 124.3, 77 g.l., p = 0.001)', chi.toFixed(1))
  ok(Object.values(veces).every(v => v > 0), 'Las 78 salen alguna vez')
}
// Posiciones: en una tirada de tres, la carta de cada posición también se reparte por igual (la del medio, por ejemplo).
{
  const posiciones = [0, 1, 2].map(() => Object.fromEntries(CARTAS.map(c => [c.id, 0])))
  const N = 39000
  for (let i = 0; i < N; i++) M.sacar(3).forEach((c, k) => posiciones[k][c.id]++)
  const esperado = N / 78
  const chis = posiciones.map(p => Object.values(p).reduce((s, o) => s + (o - esperado) ** 2 / esperado, 0))
  ok(chis.every(x => x < 124.3), 'Las tres posiciones de la tirada de tres son uniformes', chis.map(x => x.toFixed(1)).join(' / '))
}
{
  // enteroAlAzar: en [0, n) y sin sesgo de módulo para un n que no divide 2^32.
  const n = 1000003
  let fuera = 0
  for (let i = 0; i < 20000; i++) { const x = M.enteroAlAzar(n); if (!Number.isInteger(x) || x < 0 || x >= n) fuera++ }
  ok(fuera === 0, 'enteroAlAzar siempre da un entero en [0, n)')
}

// ═══ 3. SEO ═══
console.log('\n── SEO ──')
const rutas = M.rutasMarsella()
ok(rutas.length === 79 && new Set(rutas.map(r => r.ruta)).size === 79, '79 rutas únicas (índice + 78 cartas)')
ok(rutas[0].ruta === '/tarot-marsella' && rutas.slice(1).every(r => r.ruta.startsWith('/tarot-marsella/')), 'El índice primero y después las fichas')
const sustituir = (txt, vars = []) => txt.replace(/\{(\d+)\}/g, (_, i) => vars[Number(i)] ?? '')
const rendidos = rutas.map(r => ({ t: sustituir(r.pagina.titulo, r.pagina.vars), d: sustituir(r.pagina.descripcion, r.pagina.vars) }))
ok(rendidos.every(r => r.t.length >= 20 && r.t.length <= 70), 'Títulos de 20 a 70 caracteres', `máx ${Math.max(...rendidos.map(r => r.t.length))}`)
ok(rendidos.every(r => r.d.length >= 80 && r.d.length <= 165), 'Descripciones de 80 a 165 caracteres', `máx ${Math.max(...rendidos.map(r => r.d.length))}`)
ok(new Set(rendidos.map(r => r.t)).size === 79, '79 títulos distintos')
ok(new Set(rendidos.map(r => r.d)).size === 79, '79 descripciones distintas')
ok(rendidos.every(r => !/\{\d+\}|undefined/.test(r.t + r.d)), 'Sin marcadores sin sustituir')

// ═══ 4. Imágenes ═══
console.log('\n── Imágenes ──')
const identify = (ruta) => {
  const r = spawnSync('identify', ['-format', '%m %w %h', ruta], { encoding: 'utf8' })
  if (r.status !== 0) return null
  const [fmt, w, h] = r.stdout.trim().split(' ')
  return { fmt, w: Number(w), h: Number(h) }
}
const dirImg = path.join(RAIZ, 'public', 'marsella')
const hashes = new Map()
let faltan = [], malas = [], medidas = [], pesadas = [], total = 0
for (const c of CARTAS) {
  for (const [sub, ancho, tope] of [['', 360, 100_000], ['p', 180, 30_000]]) {
    const ruta = path.join(dirImg, sub, `${c.id}.webp`)
    if (!fs.existsSync(ruta)) { faltan.push(`${sub}/${c.id}`); continue }
    const b = fs.readFileSync(ruta)
    total += b.length
    const info = identify(ruta)
    if (!(b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' && info?.fmt === 'WEBP')) { malas.push(`${sub}/${c.id}`); continue }
    if (info.w !== ancho || info.h / info.w < 1.5 || info.h / info.w > 1.9) medidas.push(`${sub}/${c.id} ${info.w}×${info.h}`)
    if (b.length > tope) pesadas.push(`${sub}/${c.id} ${b.length}`)
    const h = crypto.createHash('sha256').update(b).digest('hex')
    hashes.set(h, [...(hashes.get(h) ?? []), `${sub}/${c.id}`])
  }
}
ok(faltan.length === 0, 'Existen las 78 imágenes y las 78 miniaturas', faltan.slice(0, 6).join(', '))
ok(malas.length === 0, 'Todas son WebP válidos', malas.slice(0, 6).join(', '))
ok(medidas.length === 0, 'Tamaño previsto (360 px / 180 px de ancho, proporción de carta)', medidas.slice(0, 6).join(', '))
ok(pesadas.length === 0, 'Ninguna pesa de más (100 kB la ficha, 30 kB la miniatura)', pesadas.slice(0, 4).join(', '))
ok([...hashes.values()].every(v => v.length === 1), 'No hay dos cartas con la misma imagen', [...hashes.values()].filter(v => v.length > 1).map(v => v.join('=')).slice(0, 4).join(' | '))
{
  const d = path.join(dirImg, 'dorso.webp')
  const info = fs.existsSync(d) ? identify(d) : null
  ok(info?.fmt === 'WEBP' && info.w === 240, 'Existe el dorso (WebP de 240 px)', info ? `${info.w}×${info.h}` : 'no existe')
  ok(M.DORSO === '/marsella/dorso.webp', 'DORSO apunta a /marsella/dorso.webp')
}
console.log(`INFO  Peso total de las imágenes: ${(total / 1024).toFixed(0)} kB (cada visitante solo baja las que ve)`)

// ═══ 5. Cableado ═══
console.log('\n── Cableado ──')
const app = leer('src/App.tsx')
ok(/path="\/tarot-marsella"/.test(app) && /path="\/tarot-marsella\/:carta"/.test(app), 'App.tsx tiene las rutas /tarot-marsella y /tarot-marsella/:carta')
ok(/cargaPerezosa\(\(\) => import\('\.\/pages\/TarotMarsella'\)/.test(app.replace(/\s+/g, ' ')) || /TarotMarsella = cargaPerezosa/.test(app), 'La página se carga con cargaPerezosa')
ok(!/RUTAS_PREMIUM[^\n]*marsella/i.test(leer('src/lib/planUtils.ts')), 'La ruta es gratuita (no está en RUTAS_PREMIUM)')
ok(/marsella/i.test(leer('src/lib/rutasDinamicas.ts')), 'rutasDinamicas incluye las rutas del Marsella')
ok(/tarot-marsella/.test(leer('src/pages/Tradiciones.tsx')), 'Aparece en Tradiciones')
const sitemap = leer('public/sitemap.xml')
const enSitemap = rutas.filter(r => sitemap.includes(`<loc>https://semitua.com${r.ruta}</loc>`)).length
ok(enSitemap === 79, 'public/sitemap.xml tiene las 79 URLs', `${enSitemap} de 79`)
const pagina = leer('src/pages/TarotMarsella.tsx')
ok(!/https?:\/\//.test(pagina.replace(/\/\/.*$/gm, '')), 'La página no carga nada de servidores externos')
ok(!/generativelanguage|llamarGemini/.test(pagina + leer('src/lib/marsella.ts')), 'No usa IA (no gasta cupo ni dinero)')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos === 0 ? 0 : 1)
