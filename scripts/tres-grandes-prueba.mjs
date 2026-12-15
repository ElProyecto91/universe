#!/usr/bin/env node
// scripts/tres-grandes-prueba.mjs
// ============================================================
// Verifica «Tus tres grandes» (/tus-tres-grandes) sin navegador:
//   · Contra Swiss Ephemeris: con los 12 nacimientos de scripts/carta-natal-referencia.json, el signo del Sol,
//     de la Luna y del Ascendente que devuelve la herramienta es el de la referencia.
//   · Sin hora no hay ascendente y, si el Sol o la Luna cambian de signo ese día, se avisa de los dos signos.
//   · Los 36 textos (3 funciones × 12 signos) existen, hablan de su signo y no se repiten; los lemas y palabras clave.
//   · Los enlaces por signo (sol-en-aries…) se leen y se escriben igual, y los inválidos se rechazan.
//   · SEO: 37 rutas (la calculadora y 36 fichas), únicas, con título que cabe y descripción completa.
//   · Gratis por visita (sin IA ni red) y enlazada: ruta, mapa del sitio y foto. Ningún texto predice.
// Uso: node scripts/tres-grandes-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'tres-grandes-'))
const salida = path.join(carpeta, 't.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/tresGrandes'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const T = await import(pathToFileURL(salida).href)
const signoDe = lon => T.SIGNOS[Math.floor((((lon % 360) + 360) % 360) / 30)]

console.log('── Contra Swiss Ephemeris (12 nacimientos de todo el mundo) ──')
{
  const ref = JSON.parse(leer('scripts/carta-natal-referencia.json'))
  for (const r of ref.casos) {
    const t = T.calcularTresGrandes({ fecha: r.fecha, hora: r.hora, zona: r.zona, latitud: r.latitud, longitud: r.longitud })
    const esperado = [signoDe(r.puntos.Sol), signoDe(r.puntos.Luna), signoDe(r.ascendente)]
    const obtenido = [t.sol.signo, t.luna.signo, t.ascendente?.signo]
    ok(esperado.join() === obtenido.join() && t.horaConocida, `${r.nombre}: Sol, Luna y Ascendente`, `${obtenido.join(' / ')}`)
    const gradosOk = Math.abs(t.sol.grados - (r.puntos.Sol % 30)) < 0.05 && Math.abs(t.luna.grados - (r.puntos.Luna % 30)) < 0.05
    ok(gradosOk, `${r.nombre}: los grados dentro del signo coinciden`, `Sol ${t.sol.grados.toFixed(2)}°, Luna ${t.luna.grados.toFixed(2)}°`)
  }
}

console.log('\n── Sin hora y días de cambio de signo ──')
{
  const sin = T.calcularTresGrandes({ fecha: '1991-08-15', hora: null, zona: 'Europe/Madrid', latitud: 40.4168, longitud: -3.7038 })
  ok(!sin.horaConocida && sin.ascendente === null, 'Sin hora no hay ascendente')
  ok(sin.sol.signo === 'Leo' && sin.solDudoso === null, 'El Sol del 15/08/1991 es Leo y no hay duda', sin.sol.signo)
  ok(sin.lunaDudosa && sin.lunaDudosa.join() === 'Libra,Escorpio', 'La Luna de ese día cambia de Libra a Escorpio y se avisa', String(sin.lunaDudosa))
  const equinoccio = T.calcularTresGrandes({ fecha: '2000-03-20', hora: null, zona: 'UTC', latitud: 0, longitud: 0 })
  ok(equinoccio.solDudoso && equinoccio.solDudoso.join() === 'Piscis,Aries', 'El día del equinoccio (20/03/2000) el Sol oscila entre Piscis y Aries', String(equinoccio.solDudoso))
  const con = T.calcularTresGrandes({ fecha: '2000-03-20', hora: '12:00', zona: 'UTC', latitud: 0, longitud: 0 })
  ok(con.solDudoso === null && con.lunaDudosa === null && con.sol.signo === 'Aries', 'Con hora no hay duda: a las 12:00 UTC el Sol ya está en Aries', con.sol.signo)
  const antes = T.calcularTresGrandes({ fecha: '2000-03-20', hora: '06:00', zona: 'UTC', latitud: 0, longitud: 0 })
  ok(antes.sol.signo === 'Piscis', 'A las 06:00 UTC (antes del equinoccio de las 07:35) todavía es Piscis', antes.sol.signo)
  const ambigua = T.calcularTresGrandes({ fecha: '2024-10-27', hora: '02:30', zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
  const inexistente = T.calcularTresGrandes({ fecha: '2024-03-31', hora: '02:30', zona: 'Europe/Madrid', latitud: 40.4, longitud: -3.7 })
  ok(ambigua.avisoHorario === 'ambigua' && inexistente.avisoHorario === 'inexistente', 'Se avisa de la hora repetida y de la que no existió')
}

console.log('\n── Los 36 textos, lemas y enlaces ──')
{
  ok(T.ROLES.join() === 'sol,luna,ascendente' && T.SIGNOS.length === 12, 'Tres funciones y doce signos')
  const nombres = { sol: 'Sol', luna: 'Luna', ascendente: 'Ascendente' }
  let todos = true
  const vistos = new Set()
  for (const rol of T.ROLES) for (const signo of T.SIGNOS) {
    const t = T.TEXTOS[rol]?.[signo]
    if (!t || !t.startsWith(`Tu ${nombres[rol]} en ${signo}`) || t.length < 120 || t.length > 330 || vistos.has(t)) todos = false
    vistos.add(t)
  }
  ok(todos && vistos.size === 36, '36 textos: cada uno empieza por «Tu <función> en <signo>», entre 120 y 330 caracteres y distinto de los demás')
  ok(T.SIGNOS.every(s => /^[^,]+, [^,]+ (y|e) [^,]+$/.test(T.PALABRAS[s] ?? '')), 'Cada signo tiene sus tres palabras clave («a, b y c», con «e» ante i)')
  ok(new Set(T.SIGNOS.map(s => T.PALABRAS[s])).size === 12, 'Las doce listas de palabras clave son distintas')
  ok(T.ROLES.every(r => T.LEMA_ROL[r] && T.EXPLICACION_ROL[r] && T.NOMBRE_ROL[r] && T.ICONO_ROL[r]) && new Set(T.ROLES.map(r => T.ICONO_ROL[r])).size === 3, 'Cada función tiene lema, explicación, nombre e icono propios')
  ok(T.SIGNOS.every(s => T.GLIFOS[s] && T.REGENTE[s] && T.elementoDe(s) && T.modalidadDe(s)), 'Cada signo tiene glifo, regente, elemento y modalidad')
  ok(T.SIGNOS.every(s => T.elementoDe(s) === ['Fuego', 'Tierra', 'Aire', 'Agua'][T.SIGNOS.indexOf(s) % 4]), 'Los elementos siguen el ciclo Fuego, Tierra, Aire, Agua')

  let ida = true
  for (const rol of T.ROLES) for (const signo of T.SIGNOS) {
    const p = T.parsearSlug(T.slugDe(rol, signo))
    if (!p || p.rol !== rol || p.signo !== signo) ida = false
    if (T.rutaDe(rol, signo) !== `/tus-tres-grandes/${T.slugDe(rol, signo)}`) ida = false
  }
  ok(ida, 'Los 36 enlaces se escriben y se leen igual (ida y vuelta)')
  ok(T.slugDe('sol', 'Géminis') === 'sol-en-geminis' && T.slugDe('luna', 'Cáncer') === 'luna-en-cancer', 'Los enlaces no llevan tildes', `${T.slugDe('sol', 'Géminis')}, ${T.slugDe('luna', 'Cáncer')}`)
  const malos = [undefined, '', 'sol', 'sol-en', 'sol-en-marte', 'mercurio-en-aries', 'SOL-EN-ARIES', 'sol-en-aries-', '../sol-en-aries', 'sol-en-aries/x']
  ok(malos.every(m => T.parsearSlug(m) === null), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
}

console.log('\n── SEO y rutas ──')
{
  const rutas = T.rutasTresGrandes()
  ok(rutas.length === 37 && rutas[0].ruta === '/tus-tres-grandes', 'Una calculadora y 36 fichas', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === 37, 'Rutas únicas')
  const lleno = p => (p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua')
  ok(rutas.every(r => lleno(r.pagina).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  ok(new Set(rutas.map(r => lleno(r.pagina))).size === 37, 'Los 37 títulos son distintos')
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '').replace('{1}', r.pagina.vars?.[1] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 250 && !/\{\d\}/.test(desc(r))), 'Descripciones completas (sin huecos sin rellenar) y de 80 a 250 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(rutas.slice(1).every(r => r.pagina.vars[0] && r.pagina.vars[1]), 'Cada ficha lleva su signo y sus palabras clave')
  const todas = T.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, sin predicción y enlazada ──')
{
  const fuentes = ['src/lib/tresGrandes.ts', 'src/pages/TresGrandes.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  const textos = fuentes.flatMap(f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3]))
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás)\b/i
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto de la herramienta predice', malo ?? '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/TresGrandes')") && app.includes('path="/tus-tres-grandes"') && app.includes('path="/tus-tres-grandes/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/TresGrandes.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  ok(pagina.includes('<SelectorCiudad') && leer('src/components/SelectorCiudad.tsx').includes('Ciudades: GeoNames (CC BY 4.0)'), 'La atribución a GeoNames sigue visible (la pone el selector de lugar)')
  ok(pagina.includes('cartaNatalDatos'), 'Comparte los datos de nacimiento con la carta natal (sin que los escribas dos veces)')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/tus-tres-grandes'") && trad.includes("foto: '/fotos/tus-tres-grandes.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/tus-tres-grandes.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/tus-tres-grandes</loc>') && sitemap.includes('/tus-tres-grandes/ascendente-en-piscis</loc>') && sitemap.includes('/tus-tres-grandes/sol-en-aries</loc>'), 'public/sitemap.xml incluye la herramienta y sus fichas')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
