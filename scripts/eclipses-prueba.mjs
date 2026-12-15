#!/usr/bin/env node
// scripts/eclipses-prueba.mjs
// ============================================================
// Verifica «Eclipses desde tu ciudad» (/eclipses) sin navegador:
//   · Los 29 eclipses de 2026 a 2031 son los que publican las agencias (fecha y clase), en luna nueva o llena.
//   · Desde una ciudad: las fases salen en orden, la totalidad cae dentro del eclipse parcial, y los porcentajes y las
//     horas del eclipse total del 2 de agosto de 2027 coinciden con los publicados (Madrid, Barcelona, Cádiz, Málaga).
//   · Lo que no se ve (Sol o Luna bajo el horizonte) no se ofrece como próximo eclipse.
//   · SEO: una ruta por eclipse, títulos que caben y fecha en el idioma de la persona.
//   · Gratis por visita (sin IA ni red), con el aviso de seguridad ocular, enlazada y sin lenguaje de predicción.
// Uso: node scripts/eclipses-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'eclipses-'))
const salida = path.join(carpeta, 'e.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/eclipses'; export { longitud } from './src/lib/efemerides'; export { MoonPhase } from 'astronomy-engine'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const E = await import(pathToFileURL(salida).href)

const CIUDAD = {
  madrid: { nombre: 'Madrid', latitud: 40.417, longitud: -3.703, zona: 'Europe/Madrid' },
  barcelona: { nombre: 'Barcelona', latitud: 41.389, longitud: 2.159, zona: 'Europe/Madrid' },
  cadiz: { nombre: 'Cádiz', latitud: 36.527, longitud: -6.289, zona: 'Europe/Madrid' },
  malaga: { nombre: 'Málaga', latitud: 36.721, longitud: -4.421, zona: 'Europe/Madrid' },
  sevilla: { nombre: 'Sevilla', latitud: 37.389, longitud: -5.984, zona: 'Europe/Madrid' },
  mexico: { nombre: 'Ciudad de México', latitud: 19.428, longitud: -99.128, zona: 'America/Mexico_City' },
  buenosAires: { nombre: 'Buenos Aires', latitud: -34.613, longitud: -58.377, zona: 'America/Argentina/Buenos_Aires' },
  auckland: { nombre: 'Auckland', latitud: -36.85, longitud: 174.76, zona: 'Pacific/Auckland' },
}
const hhmm = f => f.toISOString().slice(11, 16)
const minutos = f => f.getUTCHours() * 60 + f.getUTCMinutes()

console.log('── Los eclipses de 2026 a 2031 ──')
const todos = E.eclipsesDelPeriodo()
{
  // Fechas (UTC) y clase publicadas por la NASA y los observatorios
  const PUBLICADOS = {
    '2026-02-17-solar': 'anular', '2026-03-03-lunar': 'total', '2026-08-12-solar': 'total', '2026-08-28-lunar': 'parcial',
    '2027-02-06-solar': 'anular', '2027-02-20-lunar': 'penumbral', '2027-08-02-solar': 'total',
    '2028-01-12-lunar': 'parcial', '2028-01-26-solar': 'anular', '2028-07-06-lunar': 'parcial', '2028-07-22-solar': 'total', '2028-12-31-lunar': 'total',
    '2029-01-14-solar': 'parcial', '2029-06-12-solar': 'parcial', '2029-06-26-lunar': 'total', '2029-07-11-solar': 'parcial', '2029-12-05-solar': 'parcial', '2029-12-20-lunar': 'total',
    '2030-06-01-solar': 'anular', '2030-06-15-lunar': 'parcial', '2030-11-25-solar': 'total', '2031-05-21-solar': 'anular',
  }
  const faltan = Object.entries(PUBLICADOS).filter(([id, clase]) => todos.find(e => e.id === id)?.clase !== clase)
  ok(faltan.length === 0, `${Object.keys(PUBLICADOS).length} eclipses publicados: misma fecha y misma clase`, faltan.map(([id]) => id).join(', '))
  ok(todos.length === 29 && todos.filter(e => e.tipo === 'solar').length === 14, '29 eclipses en seis años (14 solares y 15 lunares)', String(todos.length))
  ok(new Set(todos.map(e => e.id)).size === todos.length, 'Identificadores únicos')
  ok(todos.every((e, i) => i === 0 || +e.maximo > +todos[i - 1].maximo), 'Ordenados por fecha')
  ok(todos.every(e => e.maximo.getUTCFullYear() >= E.ANIO_MIN && e.maximo.getUTCFullYear() <= E.ANIO_MAX), 'Todos caen entre 2026 y 2031')
  const porAnio = {}
  for (const e of todos) porAnio[e.maximo.getUTCFullYear()] = (porAnio[e.maximo.getUTCFullYear()] ?? 0) + 1
  ok(Object.values(porAnio).every(n => n >= 4 && n <= 7), 'Entre 4 y 7 eclipses por año', JSON.stringify(porAnio))
  const faseOk = todos.every(e => {
    const f = E.MoonPhase(e.maximo)
    return e.tipo === 'solar' ? (f < 3 || f > 357) : Math.abs(f - 180) < 3
  })
  ok(faseOk, 'Los solares caen en luna nueva y los lunares en luna llena (±3°)')
  const signoOk = todos.every(e => {
    const lon = E.longitud(e.tipo === 'solar' ? 'Sol' : 'Luna', e.maximo)
    return Math.floor(lon / 30) === ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'].indexOf(e.signo) && Math.abs(lon % 30 - e.grados) < 1.01
  })
  ok(signoOk, 'El signo y el grado de cada eclipse son los del astro en el máximo')
  ok(E.eclipsePorId('2027-08-02-solar')?.clase === 'total' && E.eclipsePorId('no-existe') === null && E.eclipsePorId('') === null, 'Búsqueda por identificador (y null si no existe)')
  const ahora = new Date('2026-12-15T12:00:00Z')
  ok(E.proximoEclipse(ahora)?.id === '2027-02-06-solar' && E.proximoEclipse(ahora, 'lunar')?.id === '2027-02-20-lunar' && E.proximoEclipse(ahora, 'solar')?.id === '2027-02-06-solar', 'El próximo eclipse tras el 15/12/2026 es el anular del 6/2/2027')
  ok(E.proximoEclipse(new Date('2032-01-01')) === null, 'Pasado el periodo no hay «próximo» (null)')
}

console.log('\n── Eclipse total del 2 de agosto de 2027, desde varias ciudades ──')
{
  const e = E.eclipsePorId('2027-08-02-solar')
  const v = Object.fromEntries(Object.entries(CIUDAD).map(([k, c]) => [k, E.vistaDesde(e, c)]))
  const pct = x => x.cubierto * 100
  ok(v.madrid && v.madrid.clase === 'parcial' && pct(v.madrid) > 85 && pct(v.madrid) < 87.5, 'Madrid: parcial, cerca del 86 %', v.madrid && pct(v.madrid).toFixed(1))
  ok(v.barcelona && v.barcelona.clase === 'parcial' && pct(v.barcelona) > 80 && pct(v.barcelona) < 83, 'Barcelona: parcial, cerca del 82 %', v.barcelona && pct(v.barcelona).toFixed(1))
  ok(v.sevilla && v.sevilla.clase === 'parcial' && pct(v.sevilla) > 95 && pct(v.sevilla) < 100, 'Sevilla: parcial muy alto, sin llegar al total', v.sevilla && pct(v.sevilla).toFixed(1))
  ok(v.cadiz?.clase === 'total' && v.malaga?.clase === 'total', 'Cádiz y Málaga están en la franja de totalidad')
  ok(v.cadiz.cubierto === 1 && v.cadiz.duracionTotalSeg > 60 && v.cadiz.duracionTotalSeg < 420, 'Cádiz: cubierto 100 % y la totalidad dura entre 1 y 7 minutos', String(v.cadiz.duracionTotalSeg) + ' s')
  ok(v.madrid.duracionTotalSeg === null && v.madrid.visibilidad === 'completa', 'Madrid no tiene totalidad y lo ve entero (el Sol está alto)')
  // Horas publicadas para Madrid (UTC): inicio 7:45, máximo 8:51, fin 10:02 (±3 min)
  const f = Object.fromEntries(v.madrid.fases.map(x => [x.clave, x.fecha]))
  ok(Math.abs(minutos(f['Empieza el eclipse']) - (7 * 60 + 45)) <= 3 && Math.abs(minutos(f['Máximo']) - (8 * 60 + 51)) <= 3 && Math.abs(minutos(f['Termina el eclipse']) - (10 * 60 + 2)) <= 3,
    'Madrid: empieza 07:45, máximo 08:51, termina 10:02 UTC (±3 min)', `${hhmm(f['Empieza el eclipse'])} / ${hhmm(f['Máximo'])} / ${hhmm(f['Termina el eclipse'])}`)
  const orden = x => x.fases.every((p, i) => i === 0 || +p.fecha > +x.fases[i - 1].fecha)
  ok(orden(v.madrid) && orden(v.cadiz), 'Las fases salen en orden cronológico')
  const claves = v.cadiz.fases.map(x => x.clave).join('|')
  ok(claves === 'Empieza el eclipse|Empieza la totalidad|Máximo|Termina la totalidad|Termina el eclipse', 'Cádiz: cinco fases, con la totalidad entre medias', claves)
  ok(v.cadiz.fases.every(x => x.altura > 0), 'En Cádiz el Sol está sobre el horizonte en todas las fases (mañana)')
  ok(v.mexico === null || v.mexico.visibilidad === 'ninguna', 'Ciudad de México: no ve este eclipse (era de noche allí)', v.mexico ? v.mexico.visibilidad : 'null')
  ok(v.buenosAires === null || v.buenosAires.visibilidad === 'ninguna', 'Buenos Aires: no lo ve', v.buenosAires ? v.buenosAires.visibilidad : 'null')
  ok(v.auckland === null || v.auckland.visibilidad === 'ninguna', 'Auckland: no lo ve (es de noche)', v.auckland ? v.auckland.visibilidad : 'null')
  const t = E.tablaDeCiudades(e)
  ok(t.length >= 8 && t.every(x => x.vista.visibilidad !== 'ninguna'), 'La tabla de ciudades solo trae las que lo ven', String(t.length))
  ok(['Cádiz', 'Málaga'].every(n => t.slice(0, 2).some(x => x.lugar.nombre === n)), 'Las que ven la totalidad van primero', t.slice(0, 3).map(x => x.lugar.nombre).join(', '))
  ok(t.every((x, i) => i < 2 || x.vista.cubierto <= t[i - 1].vista.cubierto + 1e-9), 'El resto, de mayor a menor cobertura')
}

console.log('\n── Eclipse total del 12 de agosto de 2026 (el que cruzó España) ──')
{
  const e = E.eclipsePorId('2026-08-12-solar')
  const oviedo = { nombre: 'Oviedo', latitud: 43.361, longitud: -5.849, zona: 'Europe/Madrid' }
  const palma = { nombre: 'Palma', latitud: 39.57, longitud: 2.65, zona: 'Europe/Madrid' }
  const mad = E.vistaDesde(e, CIUDAD.madrid)
  ok(E.vistaDesde(e, oviedo)?.clase === 'total' && E.vistaDesde(e, palma)?.clase === 'total', 'Oviedo y Palma vieron la totalidad')
  ok(mad && mad.cubierto > 0.99 && mad.cubierto < 1, 'Madrid se quedó a las puertas: más del 99 % y menos del 100 %', mad && (mad.cubierto * 100).toFixed(2))
  ok(mad.visibilidad === 'parcial' && mad.alturaMaximo > 0 && mad.alturaMaximo < 15, 'Fue al atardecer: el Sol bajo y se ponía durante el eclipse', `${mad.visibilidad}, ${mad.alturaMaximo.toFixed(1)}°`)
  ok(E.vistaDesde(e, oviedo).fases.some(x => x.altura < 5), 'Las fases al final estaban casi en el horizonte')
}

console.log('\n── Eclipses lunares ──')
{
  const e = E.eclipsePorId('2029-12-20-lunar')
  const v = E.vistaDesde(e, CIUDAD.madrid)
  ok(v.visibilidad === 'completa' && v.clase === 'total' && v.alturaMaximo > 50, 'Total del 20/12/2029 desde Madrid: se ve entero y alto', `${v.visibilidad}, ${v.alturaMaximo.toFixed(0)}°`)
  ok(v.duracionTotalSeg >= 50 * 60 && v.duracionTotalSeg <= 60 * 60, 'La totalidad dura 50-60 minutos (publicado: unos 54)', String(Math.round(v.duracionTotalSeg / 60)) + ' min')
  const claves = v.fases.map(x => x.clave).join('|')
  ok(claves === 'Entra en la penumbra|Empieza el eclipse parcial|Empieza el eclipse total|Máximo|Termina el eclipse total|Termina el eclipse parcial|Sale de la penumbra', 'Siete fases en orden', claves)
  ok(v.fases.every((p, i) => i === 0 || +p.fecha > +v.fases[i - 1].fecha), 'En orden cronológico')
  const m = Math.abs(+v.fases.find(x => x.clave === 'Máximo').fecha - +e.maximo)
  ok(m < 60_000, 'El máximo local es el global (la Luna se ve igual desde todas partes)')
  const pen = E.vistaDesde(E.eclipsePorId('2027-02-20-lunar'), CIUDAD.madrid)
  ok(pen.clase === 'penumbral' && pen.duracionTotalSeg === null && pen.fases.length === 3, 'Penumbral: tres fases y sin totalidad', pen.fases.length + ' fases')
  const noche = E.vistaDesde(E.eclipsePorId('2028-12-31-lunar'), CIUDAD.mexico)
  ok(noche.visibilidad === 'ninguna', 'El total del 31/12/2028 no se ve desde México (la Luna está bajo el horizonte)', noche.visibilidad)
  const luna = todos.filter(x => x.tipo === 'lunar').every(x => ['madrid', 'mexico', 'auckland'].every(c => E.vistaDesde(x, CIUDAD[c]) !== null))
  ok(luna, 'Un lunar siempre se puede calcular desde cualquier lugar')
}

console.log('\n── Visibilidad por ciudad (eclipses lunares) ──')
{
  const e = E.eclipsePorId('2029-12-20-lunar')
  const tabla = E.visibilidadPorCiudad(e)
  ok(tabla.length === E.CIUDADES_REFERENCIA.length, 'Salen todas las ciudades de referencia', String(tabla.length))
  const rango = { completa: 0, parcial: 1, ninguna: 2 }
  const niv = x => rango[x.vista?.visibilidad ?? 'ninguna']
  ok(tabla.every((x, i) => i === 0 || niv(x) >= niv(tabla[i - 1])), 'Primero las que lo ven entero, luego en parte y al final las que no')
  ok(tabla.find(x => x.lugar.nombre === 'Madrid').vista.visibilidad === 'completa', 'Madrid lo ve entero (de noche, 20/12/2029)')
  const tabla28 = E.visibilidadPorCiudad(E.eclipsePorId('2028-12-31-lunar'))
  const visto = n => tabla28.find(x => x.lugar.nombre === n).vista?.visibilidad
  ok(visto('Ciudad de México') === 'ninguna', 'El total del 31/12/2028 no se ve desde México (es de día)', visto('Ciudad de México'))
  ok(visto('Madrid') === 'parcial' && visto('Barcelona') === 'parcial', 'En España la Luna sale durante el eclipse: solo se ve una parte', `${visto('Madrid')} / ${visto('Barcelona')}`)
  const t29 = E.visibilidadPorCiudad(E.eclipsePorId('2029-06-26-lunar'))
  const v29 = n => t29.find(x => x.lugar.nombre === n).vista?.visibilidad
  ok(v29('Buenos Aires') === 'completa' && v29('Lima') === 'completa' && v29('Madrid') === 'parcial', 'El total del 26/6/2029 se ve entero en América y en parte (se pone la Luna) en Madrid', `${v29('Buenos Aires')} / ${v29('Lima')} / ${v29('Madrid')}`)
}

console.log('\n── Próximos eclipses visibles desde una ciudad ──')
{
  const ahora = new Date('2026-12-15T12:00:00Z')
  const t0 = Date.now()
  const lista = E.proximosDesde(CIUDAD.madrid, ahora, 8)
  const ms = Date.now() - t0
  ok(lista.length === 8 && ms < 1500, 'Ocho eclipses para Madrid, rápido', `${lista.length} en ${ms} ms`)
  ok(lista.every((x, i) => i === 0 || +x.maximo >= +lista[i - 1].maximo), 'En orden cronológico')
  ok(lista.every(x => +x.eclipse.maximo > +ahora - 86_400_000) && !lista.some(x => x.eclipse.id === '2026-08-12-solar'), 'No incluye los que ya pasaron')
  ok(lista.every(x => x.visibilidad !== 'ninguna'), 'Solo los que se ven, entero o en parte')
  ok(lista.some(x => x.eclipse.id === '2027-08-02-solar') && lista.find(x => x.eclipse.tipo === 'solar')?.eclipse.id === '2027-08-02-solar', 'El primer eclipse solar de Madrid es el del 2 de agosto de 2027 (el del 6/2 no llega)')
  ok(!lista.some(x => x.eclipse.id === '2027-08-17-lunar'), 'El penumbral del 17/8/2027 no se ofrece: la Luna ya se ha puesto en el máximo')
  ok(E.proximosDesde(CIUDAD.madrid, ahora, 3).length === 3, 'Respeta el máximo pedido')
  const durante = E.proximosDesde(CIUDAD.madrid, new Date('2027-08-02T09:00:00Z'), 3)
  ok(durante[0]?.eclipse.id === '2027-08-02-solar', 'Con el eclipse en marcha, todavía aparece')
  const despues = E.proximosDesde(CIUDAD.madrid, new Date('2027-08-02T10:30:00Z'), 3)
  ok(despues[0]?.eclipse.id !== '2027-08-02-solar', 'Cuando termina, deja de aparecer')
  ok(E.proximosDesde(CIUDAD.madrid, new Date('2032-01-01'), 5).length === 0, 'Pasado el periodo, lista vacía')
  const todas = ['madrid', 'mexico', 'buenosAires', 'auckland'].map(c => E.proximosDesde(CIUDAD[c], ahora, 30))
  ok(todas.every(l => l.every(x => x.cubierto >= 0 && x.cubierto <= 1 && Number.isFinite(x.alturaMaximo) && ['completa', 'parcial'].includes(x.visibilidad))), 'Porcentajes entre 0 y 1 y alturas válidas en cuatro continentes')
  const polo = { nombre: 'Longyearbyen', latitud: 78.22, longitud: 15.65, zona: 'Arctic/Longyearbyen' }
  let polar = true
  try { E.proximosDesde(polo, ahora, 5) } catch { polar = false }
  ok(polar, 'Latitudes muy altas no fallan')
}

console.log('\n── SEO y rutas ──')
{
  const rutas = E.rutasEclipses()
  ok(rutas.length === 30 && rutas[0].ruta === '/eclipses', 'Una ruta general y una por eclipse', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === rutas.length, 'Rutas únicas')
  ok(rutas.slice(1).every((r, i) => r.ruta === `/eclipses/${todos[i].id}`), 'Cada ruta es /eclipses/<fecha>-<tipo>')
  const lleno = p => p.titulo.replace('{0}', p.vars?.[0] ?? '') + ' · Semitua'
  ok(rutas.every(r => lleno(r.pagina).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => lleno(r.pagina).length))))
  const desc = r => r.pagina.descripcion.replace('{0}', r.pagina.vars?.[0] ?? '')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 230), 'Las descripciones tienen entre 80 y 230 caracteres', String(Math.max(...rutas.map(r => desc(r).length))))
  ok(rutas.every(r => !/\{\d\}/.test(lleno(r.pagina)) && !/\{\d\}/.test(desc(r))), 'No queda ningún marcador sin rellenar')
  ok(new Set(rutas.map(r => lleno(r.pagina))).size === rutas.length, 'No hay dos títulos iguales')
  const e = E.eclipsePorId('2027-08-02-solar')
  ok(E.seoDeEclipse(e).vars[0] === '2 de agosto de 2027' && E.seoDeEclipse(e).titulo.startsWith('Eclipse solar total'), 'En español: «2 de agosto de 2027»', E.seoDeEclipse(e).vars[0])
  ok(E.seoDeEclipse(e, 'en').vars[0] === 'August 2, 2027' && E.seoDeEclipse(e, 'de').vars[0] === '2. August 2027', 'En inglés y alemán la fecha va en su idioma', `${E.seoDeEclipse(e, 'en').vars[0]} / ${E.seoDeEclipse(e, 'de').vars[0]}`)
  ok(todos.every(x => E.NOMBRE_EVENTO[E.claveEvento(x)] && E.DESCRIPCION_CLASE[E.claveEvento(x)] && E.seoDeEclipse(x).titulo), 'Cada clase de eclipse tiene nombre, descripción y SEO')
  const todasRutas = E.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todasRutas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, con aviso de seguridad, enlazada y sin predicción ──')
{
  const fuentes = ['src/lib/eclipses.ts', 'src/pages/Eclipses.tsx', 'src/components/SelectorCiudad.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA ni base de datos', sucio.join(', '))
  const textos = fuentes.flatMap(f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3]))
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás)\b/i
  const malo = textos.find(t => PREDICCION.test(t) && !/no una predicción/.test(t))
  ok(!malo, 'Ningún texto de la herramienta predice (salvo para decir que no lo hace)', malo ?? '')
  ok(E.TRADICION_TIPO.solar.includes('no una predicción') && E.TRADICION_TIPO.lunar.includes('no una predicción'), 'La lectura tradicional aclara que no es una predicción')
  const pagina = leer('src/pages/Eclipses.tsx')
  ok(pagina.includes('ISO 12312-2') && /gafas de eclipse/.test(pagina) && /sin filtro/.test(pagina), 'La página avisa del daño ocular y pide gafas ISO 12312-2')
  ok(/Solo durante la totalidad/.test(pagina) && /vuelve a ponértelas/.test(pagina), 'Explica cuándo se pueden quitar las gafas (solo en la totalidad) y cuándo volver a ponerlas')
  ok(pagina.includes('<AvisoSeguridad') && (pagina.match(/<AvisoSeguridad/g) ?? []).length >= 2, 'El aviso sale en la lista y en cada eclipse solar')
  ok(pagina.includes('registrarSeo(') && pagina.includes('aplicarSeo('), 'La página registra su propio título al abrirse (ruta variable)')
  ok(/guardarCiudad\(/.test(pagina) && /leerCiudadGuardada\(/.test(pagina), 'La ciudad elegida solo se guarda en el dispositivo')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Eclipses')") && app.includes('path="/eclipses"') && app.includes('path="/eclipses/:id"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/eclipses'") && trad.includes("foto: '/fotos/eclipses.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/eclipses.webp')), 'La foto existe en public/')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/eclipses</loc>') && sitemap.includes('/eclipses/2027-08-02-solar</loc>') && sitemap.includes('/eclipses/2031-11-14-solar</loc>'), 'public/sitemap.xml incluye la herramienta y sus eclipses')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
