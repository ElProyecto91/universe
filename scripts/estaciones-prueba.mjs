#!/usr/bin/env node
// scripts/estaciones-prueba.mjs
// ============================================================
// Verifica «Solsticios y equinoccios» (/solsticios-equinoccios) sin navegador:
//   · La hora exacta coincide con las tablas publicadas (USNO / almanaques) con un margen de 3 minutos, 2025-2027.
//   · Los cuatro momentos salen en orden, cada año, de 1900 a 2200, y el cálculo es barato.
//   · Al sur las estaciones y las celebraciones van al revés; todos los nombres y celebraciones existen.
//   · El «próximo momento» y la cuenta atrás son correctos, también justo en el instante y en cambio de año.
//   · El hemisferio probable se deduce bien de la zona horaria.
//   · SEO: una ruta por año (2026-2035), títulos que caben y los días de cada momento en el resumen.
//   · Gratis por visita (sin IA ni red) y enlazada: ruta, mapa del sitio y foto. Ningún texto predice.
// Uso: node scripts/estaciones-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'estaciones-'))
const salida = path.join(carpeta, 'e.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/estaciones'; export { SABBATS } from './src/lib/motores/ruedaDelAno'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const E = await import(pathToFileURL(salida).href)

const utc = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h, mi)

console.log('── La hora exacta contra las tablas publicadas ──')
{
  // Instantes (UTC) de los almanaques: marzo, junio, septiembre y diciembre
  const REFERENCIA = {
    2025: [utc(2025, 3, 20, 9, 1), utc(2025, 6, 21, 2, 42), utc(2025, 9, 22, 18, 19), utc(2025, 12, 21, 15, 3)],
    2026: [utc(2026, 3, 20, 14, 46), utc(2026, 6, 21, 8, 24), utc(2026, 9, 23, 0, 5), utc(2026, 12, 21, 20, 50)],
    2027: [utc(2027, 3, 20, 20, 25), utc(2027, 6, 21, 14, 11), utc(2027, 9, 23, 6, 2), utc(2027, 12, 22, 2, 42)],
  }
  for (const [anio, ref] of Object.entries(REFERENCIA)) {
    const m = E.momentosDelAnio(Number(anio))
    const difs = m.map((x, i) => Math.abs(+x.fecha - ref[i]) / 60000)
    ok(difs.every(d => d <= 3), `${anio}: los cuatro momentos coinciden con la tabla (±3 min)`, difs.map(d => d.toFixed(1) + ' min').join(', '))
  }
}

console.log('\n── Orden, tipo y coste ──')
{
  const t0 = Date.now()
  let orden = true, tipos = true, mismoAnio = true
  for (let a = 1900; a <= 2200; a++) {
    const m = E.momentosDelAnio(a)
    if (m.length !== 4) orden = false
    for (let i = 1; i < m.length; i++) if (!(+m[i].fecha > +m[i - 1].fecha)) orden = false
    if (m.map(x => x.tipo).join() !== 'equinoccio,solsticio,equinoccio,solsticio') tipos = false
    if (!m.every(x => x.fecha.getUTCFullYear() === a)) mismoAnio = false
  }
  const ms = Date.now() - t0
  ok(orden, 'Cuatro momentos en orden cronológico cada año (1900-2200)')
  ok(tipos, 'Equinoccio, solsticio, equinoccio, solsticio')
  ok(mismoAnio, 'Todos caen dentro de su año (en UTC)')
  ok(ms < 1500, '301 años se calculan rápido', `${ms} ms`)
}

console.log('\n── Hemisferios y celebraciones ──')
{
  const ids = E.IDS
  const N = Object.fromEntries(ids.map(i => [i, E.nombreMomento(i, 'norte')]))
  const S = Object.fromEntries(ids.map(i => [i, E.nombreMomento(i, 'sur')]))
  ok(N.marzo === 'Equinoccio de primavera' && N.junio === 'Solsticio de verano' && N.septiembre === 'Equinoccio de otoño' && N.diciembre === 'Solsticio de invierno', 'Norte: primavera en marzo, verano en junio, otoño en septiembre, invierno en diciembre')
  ok(S.marzo === 'Equinoccio de otoño' && S.junio === 'Solsticio de invierno' && S.septiembre === 'Equinoccio de primavera' && S.diciembre === 'Solsticio de verano', 'Sur: las estaciones van al revés')
  ok(ids.every(i => N[i] !== S[i]), 'Ningún momento se llama igual en los dos hemisferios')
  ok(ids.every(i => E.estacionQueEmpieza(i, 'norte') !== E.estacionQueEmpieza(i, 'sur')), 'La estación que empieza siempre es la contraria')
  for (const h of ['norte', 'sur']) {
    const celebraciones = ids.map(i => E.celebracionDe(i, h))
    ok(new Set(celebraciones).size === 4, `${h}: cuatro celebraciones distintas`, celebraciones.join(', '))
    ok(celebraciones.every(c => E.SABBATS.some(s => s.nombre === c && s.descripcion && s.practica)), `${h}: todas existen en la Rueda del Año con descripción y práctica`)
  }
  // El texto de la celebración habla de la estación correcta en cada hemisferio
  const habla = { Ostara: 'equinoccio de primavera', Litha: 'solsticio de verano', Mabon: 'equinoccio de otoño', Yule: 'solsticio de invierno' }
  const coherente = ['norte', 'sur'].every(h => E.IDS.every(i => {
    const c = E.celebracionDe(i, h)
    const sabbat = E.SABBATS.find(s => s.nombre === c)
    return sabbat.descripcion.toLowerCase().includes(habla[c]) && habla[c] === E.nombreMomento(i, h).toLowerCase()
  }))
  ok(coherente, 'Cada celebración describe justo el momento que se le asigna, al norte y al sur')
  ok(Object.values(E.ICONO).length === 4 && new Set(Object.values(E.ICONO)).size === 4, 'Cada estación tiene su icono')
}

console.log('\n── Próximo momento y cuenta atrás ──')
{
  const a = E.alrededorDe(new Date(Date.UTC(2026, 11, 15, 12, 0)))
  ok(a.anterior.id === 'septiembre' && a.siguiente.id === 'diciembre' && a.siguiente.fecha.getUTCFullYear() === 2026, 'El 15/12/2026 el próximo es el solsticio de diciembre')
  const b = E.alrededorDe(new Date(Date.UTC(2026, 11, 21, 21, 0)))
  ok(b.anterior.id === 'diciembre' && b.siguiente.id === 'marzo' && b.siguiente.fecha.getUTCFullYear() === 2027, 'Pasado el solsticio, el siguiente es el equinoccio de marzo del año siguiente')
  const c = E.alrededorDe(new Date(Date.UTC(2027, 0, 1, 0, 0)))
  ok(c.anterior.id === 'diciembre' && c.anterior.fecha.getUTCFullYear() === 2026, 'El 1 de enero el anterior es el solsticio de diciembre del año pasado')
  const exacto = E.momentosDelAnio(2026)[3].fecha
  ok(E.alrededorDe(exacto).siguiente.id === 'marzo', 'En el instante exacto el momento ya cuenta como pasado')
  ok(E.alrededorDe(new Date(+exacto - 1)).siguiente.id === 'diciembre', 'Un milisegundo antes todavía es el próximo')

  const ahora = new Date(Date.UTC(2026, 11, 15, 12, 0))
  const q = E.cuentaAtras(ahora, new Date(+ahora + (5 * 1440 + 3 * 60 + 12) * 60000 + 59000))
  ok(q.dias === 5 && q.horas === 3 && q.minutos === 12 && !q.pasado, 'Cuenta atrás de 5 d 3 h 12 min (los segundos no redondean hacia arriba)', JSON.stringify(q))
  const cero = E.cuentaAtras(ahora, ahora)
  ok(cero.dias === 0 && cero.horas === 0 && cero.minutos === 0 && cero.pasado, 'En el instante exacto queda en 0 y se marca como pasado')
  const r = E.cuentaAtras(new Date(+ahora + 60000), ahora)
  ok(r.pasado && r.minutos === 1, 'Un destino pasado se marca como pasado')
  const d = E.cuentaAtras(ahora, E.alrededorDe(ahora).siguiente.fecha)
  ok(d.dias === 6 && d.horas === 8, 'Del 15/12/2026 12:00 UTC al solsticio (21/12 20:50 UTC): 6 d 8 h', JSON.stringify(d))
}

console.log('\n── Hemisferio probable ──')
{
  const casos = { 'Europe/Madrid': 'norte', 'America/Mexico_City': 'norte', 'America/Bogota': 'norte', 'America/New_York': 'norte', 'Asia/Tokyo': 'norte', 'Atlantic/Canary': 'norte',
    'America/Argentina/Buenos_Aires': 'sur', 'America/Santiago': 'sur', 'America/Lima': 'sur', 'America/Sao_Paulo': 'sur', 'Australia/Sydney': 'sur', 'Pacific/Auckland': 'sur', 'Africa/Johannesburg': 'sur' }
  for (const [zona, esperado] of Object.entries(casos)) ok(E.hemisferioProbable(zona) === esperado, `${zona} → ${esperado}`)
  ok(E.hemisferioProbable(undefined) === 'norte' && E.hemisferioProbable('') === 'norte', 'Sin zona horaria se supone norte')
}

console.log('\n── SEO y rutas ──')
{
  const rutas = E.rutasEstaciones()
  ok(rutas.length === 11 && rutas[0].ruta === '/solsticios-equinoccios', 'Una ruta general y diez años (2026-2035)', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === rutas.length, 'Rutas únicas')
  ok(rutas.slice(1).every((r, i) => r.ruta === `/solsticios-equinoccios/${2026 + i}`), 'Los años van de 2026 a 2035')
  const lleno = (p) => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', rutas.map(r => lleno(r.pagina).length).join(','))
  const resumen = rutas.slice(1).map(r => r.pagina.descripcion.replace('{0}', r.pagina.vars[0]).replace('{1}', r.pagina.vars[1]))
  ok(resumen.every(d => d.length <= 200), 'Las descripciones no pasan de 200 caracteres', String(Math.max(...resumen.map(d => d.length))))
  ok(rutas[5].pagina.vars[0] === '2030' && /\b2\d de (marzo|junio|septiembre|diciembre)\b|\b2\d de/.test(rutas[5].pagina.vars[1]) === true, '2030 cita los días de cada momento', rutas[5].pagina.vars[1])
  const s26 = E.seoDeAnio(2026).vars[1]
  ok(s26 === '20 de marzo, 21 de junio, 23 de septiembre y 21 de diciembre', '2026: 20 de marzo, 21 de junio, 23 de septiembre y 21 de diciembre', s26)
  const todas = E.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, sin predicción y enlazada ──')
{
  const fuentes = ['src/lib/estaciones.ts', 'src/pages/SolsticiosEquinoccios.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  const textos = fuentes.flatMap(f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3]))
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás)\b/i
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto de la herramienta predice', malo ?? '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/SolsticiosEquinoccios')") && app.includes('path="/solsticios-equinoccios"') && app.includes('path="/solsticios-equinoccios/:anio"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const pagina = leer('src/pages/SolsticiosEquinoccios.tsx')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/solsticios-equinoccios'") && trad.includes("foto: '/fotos/solsticios-equinoccios.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/solsticios-equinoccios.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/solsticios-equinoccios</loc>') && sitemap.includes('/solsticios-equinoccios/2035</loc>'), 'public/sitemap.xml incluye la herramienta y sus años')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
