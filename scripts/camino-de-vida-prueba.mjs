#!/usr/bin/env node
// scripts/camino-de-vida-prueba.mjs
// ============================================================
// Verifica «Tu camino de vida» (/camino-de-vida) sin navegador:
//   · El cálculo coincide, para todas las fechas de 1800 a 2100, con otras dos implementaciones independientes (la de la
//     lectura con IA de /numerologia, copiada aquí, y la de motores/numerologiaVida.ts), así que los tres dan siempre el mismo número.
//   · Casos escritos a mano: números normales, maestros (11, 22, 33), maestro que sale de una reducción y suma de una sola cifra.
//   · Los pasos que se enseñan en pantalla (suma y reducciones) llevan al número y el número base de cada maestro es el correcto.
//   · Las 12 fichas están completas, no hay datos de famosos (eran incoherentes) y ningún texto predice.
//   · Los enlaces (numero-7…) se leen y se escriben igual y los inválidos se rechazan.
//   · SEO: 13 rutas únicas, con título que cabe y descripción completa de ≤200 caracteres.
//   · Gratis por visita (sin IA ni red) y enlazada: ruta, mapa del sitio y foto.
// Uso: node scripts/camino-de-vida-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const leer = ruta => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'camino-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/caminoDeVida'; export { calcularNumeroVida } from './src/lib/motores/numerologiaVida'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

// La implementación de src/pages/Numerologia.tsx (lectura con IA), copiada tal cual
const reducirNumerologia = n => { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = String(n).split('').reduce((a, d) => a + parseInt(d), 0); return n }
const numeroDeLaLecturaConIA = f => reducirNumerologia(f.replace(/-/g, '').split('').reduce((a, d) => a + parseInt(d), 0))

console.log('── El cálculo, contra otras dos implementaciones (1800-2100) ──')
{
  let fechas = 0, distintas = 0, primera = ''
  const cuenta = {}
  for (let t = Date.UTC(1800, 0, 1); t <= Date.UTC(2100, 11, 31); t += 86400000) {
    const f = new Date(t).toISOString().slice(0, 10)
    const c = C.calcularCamino(f)
    fechas++
    cuenta[c.numero] = (cuenta[c.numero] ?? 0) + 1
    if (c.numero !== numeroDeLaLecturaConIA(f) || c.numero !== C.calcularNumeroVida(f)) { distintas++; primera ||= f }
  }
  const esperadas = (Date.UTC(2100, 11, 31) - Date.UTC(1800, 0, 1)) / 86400000 + 1
  ok(fechas === esperadas && distintas === 0, `${fechas} fechas: el mismo número que la lectura con IA y que numerologiaVida.ts`, distintas ? `${distintas} distintas, la primera ${primera}` : '')
  ok(C.NUMEROS.every(n => cuenta[n] > 0) && Object.keys(cuenta).length === 12, 'Salen los doce números y ninguno más', JSON.stringify(cuenta))
  ok(cuenta[11] > 1000 && cuenta[22] > 500 && cuenta[33] > 500, 'Los maestros salen con una frecuencia razonable', `11: ${cuenta[11]}, 22: ${cuenta[22]}, 33: ${cuenta[33]}`)
}

console.log('\n── Casos escritos a mano ──')
{
  const caso = (f, numero, suma, reducciones, base = null) => {
    const c = C.calcularCamino(f)
    ok(c && c.numero === numero && c.suma === suma && c.reducciones.join() === reducciones.join() && c.base === base && c.cifras.length === 8,
      `${f}: suma ${suma}${reducciones.length ? ' → ' + reducciones.join(' → ') : ''} = ${numero}${base ? ` (maestro, base ${base})` : ''}`, c ? `${c.numero}, suma ${c.suma}, [${c.reducciones}]` : 'null')
  }
  caso('1991-08-15', 7, 34, [7])             // 1+9+9+1+0+8+1+5
  caso('2000-01-01', 4, 4, [])               // una sola cifra: no hay reducción
  caso('2000-01-08', 11, 11, [], 2)          // maestro directo
  caso('1981-08-02', 11, 29, [11], 2)        // el maestro sale de una reducción (2+9)
  caso('1980-03-01', 22, 22, [], 4)
  caso('1982-11-29', 33, 33, [], 6)
  caso('1879-03-14', 33, 33, [], 6)          // 1+8+7+9+0+3+1+4
  caso('1940-10-09', 6, 24, [6])             // 1+9+4+0+1+0+0+9
  caso('1955-02-24', 1, 28, [10, 1])         // 28 → 10 → 1 (el 10 no es maestro y se sigue reduciendo)
  caso('2999-12-31', 9, 36, [9])             // la suma más alta posible
  const c = C.calcularCamino('1991-08-15')
  ok(c.cifras.join('') === '19910815', 'Las cifras salen en el orden de la fecha', c.cifras.join(''))
  ok(['', '1991-8-15', '15/08/1991', 'abc', '1991-08', '0000-00-00', '1991-08-15T10:00'].every(x => C.calcularCamino(x) === null), 'Una fecha mal escrita o vacía devuelve null')
  ok(C.esMaestro(11) && C.esMaestro(22) && C.esMaestro(33) && ![1, 2, 9, 10, 12, 44].some(C.esMaestro), 'Solo 11, 22 y 33 son maestros')
  ok(C.BASE_MAESTRO[11] === 2 && C.BASE_MAESTRO[22] === 4 && C.BASE_MAESTRO[33] === 6, 'El número base: 11 → 2, 22 → 4, 33 → 6')
}

console.log('\n── Los pasos que se enseñan llevan al número ──')
{
  let bien = true, pasosOk = true, baseOk = true
  for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2030, 11, 31); t += 86400000 * 7) {
    const c = C.calcularCamino(new Date(t).toISOString().slice(0, 10))
    const cadena = [c.suma, ...c.reducciones]
    if (cadena[cadena.length - 1] !== c.numero) bien = false
    for (let i = 0; i < cadena.length - 1; i++) {
      const suma = String(cadena[i]).split('').reduce((a, d) => a + Number(d), 0)
      if (suma !== cadena[i + 1] || cadena[i] <= 9 || C.esMaestro(cadena[i])) pasosOk = false
    }
    if (c.suma !== c.cifras.reduce((a, b) => a + b, 0)) pasosOk = false
    if ((c.base === null) !== !C.esMaestro(c.numero)) baseOk = false
    if (c.base !== null && C.BASE_MAESTRO[c.numero] !== c.base) baseOk = false
  }
  ok(bien, 'La cadena suma → reducciones termina siempre en el número')
  ok(pasosOk, 'Cada paso es la suma de las cifras del anterior y nunca se reduce una cifra suelta ni un maestro')
  ok(baseOk, 'Solo los maestros llevan número base')
}

console.log('\n── Las 12 fichas ──')
{
  const campos = ['titulo', 'descripcion', 'proposito', 'relaciones', 'carrera', 'afirmacion']
  ok(C.NUMEROS.length === 12 && C.NUMEROS.every(n => C.FICHAS[n]), 'Hay una ficha por número')
  ok(C.NUMEROS.every(n => campos.every(k => typeof C.FICHAS[n][k] === 'string' && C.FICHAS[n][k].length >= (k === 'titulo' ? 6 : 15))), 'Cada ficha tiene título, descripción, propósito, relaciones, carrera y afirmación')
  ok(C.NUMEROS.every(n => C.FICHAS[n].fortalezas.length >= 3 && C.FICHAS[n].desafios.length >= 3), 'Cada ficha tiene al menos tres fortalezas y tres desafíos')
  ok(C.NUMEROS.every(n => !('famosos' in C.FICHAS[n])), 'No hay lista de famosos (el mismo famoso salía en dos números distintos)')
  ok(new Set(C.NUMEROS.map(n => C.FICHAS[n].titulo)).size === 12 && new Set(C.NUMEROS.map(n => C.FICHAS[n].descripcion)).size === 12, 'Títulos y descripciones distintos')
  ok([11, 22, 33].every(n => C.FICHAS[n].titulo.endsWith('Número Maestro')) && [1, 2, 3, 4, 5, 6, 7, 8, 9].every(n => !C.FICHAS[n].titulo.includes('Maestro')), 'Los maestros se señalan en el título y los demás no')

  let ida = true
  for (const n of C.NUMEROS) { const p = C.parsearSlug(C.slugDe(n)); if (p !== n || C.rutaDe(n) !== `/camino-de-vida/numero-${n}`) ida = false }
  ok(ida, 'Los 12 enlaces se escriben y se leen igual (ida y vuelta)')
  const malos = [undefined, '', 'numero', 'numero-', 'numero-0', 'numero-10', 'numero-12', 'numero-44', 'numero-07', 'numero-7-', 'Numero-7', 'numero-77', '7', '../numero-7', 'numero-7/x']
  ok(malos.every(m => C.parsearSlug(m) === null), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
}

console.log('\n── SEO y rutas ──')
{
  const rutas = C.rutasCamino()
  ok(rutas.length === 13 && rutas[0].ruta === '/camino-de-vida', 'Una calculadora y 12 fichas', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === 13, 'Rutas únicas')
  const lleno = p => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  ok(new Set(rutas.map(r => lleno(r.pagina))).size === 13, 'Los 13 títulos son distintos')
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '').replace('{1}', r.pagina.vars?.[1] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 200 && !/\{\d\}/.test(desc(r))), 'Descripciones completas (sin huecos sin rellenar) y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(rutas.slice(1).every((r, i) => r.pagina.vars[0] === String(C.NUMEROS[i]) && r.pagina.vars[1] === C.FICHAS[C.NUMEROS[i]].titulo), 'Cada ficha lleva su número y su título')
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, sin predicción y enlazada ──')
{
  const fuentes = ['src/lib/caminoDeVida.ts', 'src/pages/CaminoDeVida.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  const texto = f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3])
  const textos = [...fuentes.flatMap(texto), ...texto('src/lib/motores/numerologiaVida.ts')]
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás)\b/i
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto de la herramienta ni de las fichas predice', malo ?? '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/CaminoDeVida')") && app.includes('path="/camino-de-vida"') && app.includes('path="/camino-de-vida/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/CaminoDeVida.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  ok(/n !== 11 && n !== 22 && n !== 33/.test(leer('src/pages/Numerologia.tsx')), 'La lectura con IA sigue reduciendo igual que esta herramienta (11, 22 y 33 no se reducen)')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/camino-de-vida'") && trad.includes("foto: '/fotos/camino-de-vida.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/camino-de-vida.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/camino-de-vida</loc>') && sitemap.includes('/camino-de-vida/numero-33</loc>') && sitemap.includes('/camino-de-vida/numero-1</loc>'), 'public/sitemap.xml incluye la herramienta y sus fichas')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
