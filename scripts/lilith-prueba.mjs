#!/usr/bin/env node
// scripts/lilith-prueba.mjs
// ============================================================
// Verifica «Lilith» (/lilith, src/lib/lilith.ts y src/pages/Lilith.tsx) sin navegador:
//   · Lilith MEDIA: valor de Meeus para J2000 y su velocidad.
//   · Lilith VERDADERA (apogeo osculante de la Luna):
//       - Comprobación geométrica independiente: en el instante en que la Luna está MÁS LEJOS de la Tierra (dr/dt = 0, r > a) el
//         apogeo osculante apunta a donde está la Luna, así que la longitud de la Lilith verdadera debe coincidir con la de la Luna.
//       - Ejemplo publicado (8-abr-2024 12:00 UT, 2,7° de Libra) y rango de excentricidad (0,027–0,077) y de separación con la media (≤ 30°).
//       - Sin deriva: la verdadera oscila alrededor de la media (promedio de la diferencia cercano a 0).
//   · Próximo cambio de signo de la media, signos dudosos sin hora.
//   · Textos: reflexión («Puede invitarte a…»), sin lenguaje de predicción; la historia separa lo antiguo de lo moderno y cita fuente.
//   · Cableado: ruta perezosa, SEO, sitemap, tarjeta en Tradiciones con foto, emblema, sin IA ni red; traducciones a los cinco idiomas.
// Uso: node scripts/lilith-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GeoMoon } from 'astronomy-engine'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
const leer = (r) => fs.readFileSync(path.join(RAIZ, r), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'lilith-'))
const salida = path.join(carpeta, 'lilith.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/lilith.ts')], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const L = await import(pathToFileURL(salida).href)
const salidaEf = path.join(carpeta, 'ef.mjs')
await build({ entryPoints: [path.join(RAIZ, 'src/lib/efemerides.ts')], outfile: salidaEf, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' })
const E = await import(pathToFileURL(salidaEf).href)

// ═══ 1. Lilith media ═══
console.log('\n── Lilith media ──')
const J2000 = new Date(Date.UTC(2000, 0, 1, 12))
ok(dif(L.lilithMedia(J2000), 263.3532) < 0.001, 'J2000: 263,3532° (perigeo medio de Meeus 83,3532° + 180°)', L.lilithMedia(J2000).toFixed(4))
const v = dif(L.lilithMedia(new Date(J2000.getTime() + 86_400_000)), L.lilithMedia(J2000))
ok(Math.abs(v - L.VELOCIDAD_MEDIA) < 0.0005 && Math.abs(L.VELOCIDAD_MEDIA - 0.1114) < 0.0005, 'Avanza 0,1114° por día', v.toFixed(5))
ok(L.DIAS_POR_VUELTA > 3225 && L.DIAS_POR_VUELTA < 3240 && Math.abs(L.DIAS_POR_VUELTA / 365.25 - 8.85) < 0.02, 'Una vuelta al zodiaco: ≈ 3 231 días, 8,85 años', `${L.DIAS_POR_VUELTA.toFixed(1)} d`)
ok(Math.abs(L.DIAS_POR_SIGNO - 269) < 1, 'Casi nueve meses en cada signo (≈ 269 días)', `${L.DIAS_POR_SIGNO.toFixed(1)} d`)

// ═══ 2. Lilith verdadera ═══
console.log('\n── Lilith verdadera (apogeo osculante) ──')
// 2a. Comprobación geométrica: en el máximo de distancia de la Luna, el apogeo osculante apunta a la Luna.
const dist = (ms) => GeoMoon(new Date(ms)).Length()
let maximos = 0, peor = 0
const inicio = Date.UTC(2023, 0, 1)
for (let h = 1; h < 24 * 400; h++) {
  const t = inicio + h * 3_600_000
  if (dist(t) > dist(t - 3_600_000) && dist(t) > dist(t + 3_600_000)) {
    let a = t - 3_600_000, b = t + 3_600_000 // búsqueda ternaria del máximo de distancia
    for (let i = 0; i < 60; i++) {
      const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3
      if (dist(m1) < dist(m2)) a = m1; else b = m2
    }
    const tm = new Date((a + b) / 2)
    const d = dif(L.lilithVerdadera(tm).longitud, E.longitud('Luna', tm))
    peor = Math.max(peor, d)
    maximos++
  }
}
ok(maximos >= 12 && maximos <= 16, `Hay un apogeo de la Luna cada mes (${maximos} en 400 días)`)
ok(peor < 0.2, 'En cada apogeo real de la Luna, la Lilith verdadera coincide con la longitud de la Luna', `peor diferencia ${peor.toFixed(3)}°`)

// 2b. Ejemplo publicado y rangos
const ej = L.lilithVerdadera(new Date(Date.UTC(2024, 3, 8, 12)))
ok(dif(ej.longitud, 182.7) < 0.5, '8-abr-2024 12:00 UT: 2,7° de Libra (ejemplo publicado)', `${(ej.longitud - 180).toFixed(2)}° de Libra`)
ok(dif(L.lilithMedia(new Date(Date.UTC(2024, 3, 8, 12))), 170.9) < 0.3, 'Misma fecha, media: 20,9° de Virgo (ejemplo publicado)')
let emin = 9, emax = 0, maxDif = 0, suma = 0, n = 0, retro = 0, prev = null, no360 = 0
for (let k = 0; k < 9 * 365; k++) {
  for (const hh of [0, 6, 12, 18]) {
    const d = new Date(Date.UTC(2015, 0, 1) + k * 86_400_000 + hh * 3_600_000)
    const x = L.lilithVerdadera(d)
    if (!(x.longitud >= 0 && x.longitud < 360)) no360++
    emin = Math.min(emin, x.excentricidad); emax = Math.max(emax, x.excentricidad)
    const df = ((x.longitud - L.lilithMedia(d) + 540) % 360) - 180
    maxDif = Math.max(maxDif, Math.abs(df)); suma += df; n++
    if (prev !== null && ((x.longitud - prev + 540) % 360) - 180 < 0) retro++
    prev = x.longitud
  }
}
ok(no360 === 0, 'La longitud siempre está en [0, 360)')
ok(emin > 0.024 && emax < 0.08, 'Excentricidad osculante entre 0,027 y 0,077', `${emin.toFixed(3)}–${emax.toFixed(3)}`)
ok(maxDif > 20 && maxDif <= 31, 'La verdadera se separa de la media hasta ≈ 30°', `${maxDif.toFixed(1)}°`)
ok(Math.abs(suma / n) < 2, 'Sin deriva: la diferencia media en 9 años es casi cero', `${(suma / n).toFixed(2)}°`)
ok(retro / n > 0.3 && retro / n < 0.7, 'La verdadera retrocede una parte importante del tiempo', `${(retro / n * 100).toFixed(0)} %`)

const pos = L.posicionLilith(new Date(Date.UTC(2024, 3, 8, 12)))
ok(pos.media.signo === 'Virgo' && pos.verdadera.signo === 'Libra' && !pos.mismoSigno, 'posicionLilith: media en Virgo y verdadera en Libra (signos distintos)')
ok(Math.abs(pos.diferencia - 11.9) < 0.5, 'posicionLilith: la verdadera va ≈ 11,9° por delante de la media', pos.diferencia.toFixed(2))
ok(pos.media.grados >= 0 && pos.media.grados < 30 && pos.verdadera.grados >= 0 && pos.verdadera.grados < 30, 'Los grados caen dentro del signo')
ok(typeof pos.verdaderaRetrograda === 'boolean', 'Indica si la verdadera es retrógrada')

// ═══ 3. Cambio de signo y signos dudosos ═══
console.log('\n── Cambio de signo y signos dudosos ──')
let malCambio = 0
for (let k = 0; k < 40; k++) {
  const d = new Date(Date.UTC(1990, 0, 1) + k * 700 * 86_400_000)
  const c = L.proximoCambioMedia(d)
  const lon = L.lilithMedia(c.fecha)
  const enFrontera = dif(lon % 30, 0) < 0.01 || dif(lon % 30, 30) < 0.01
  const despues = E.signoDe(L.lilithMedia(new Date(c.fecha.getTime() + 3_600_000))).signo
  if (!(c.fecha > d && enFrontera && despues === c.signo && c.fecha - d <= 275 * 86_400_000)) malCambio++
}
ok(malCambio === 0, 'proximoCambioMedia: 40 casos en la frontera exacta, en el futuro y con el signo siguiente', `${malCambio} fallos`)
const cambio = L.proximoCambioMedia(new Date(Date.UTC(2024, 3, 8, 12)))
const dud = L.signosDudosos(cambio.fecha)
ok(dud.media !== null && dud.media[1] === cambio.signo, 'El día en que la media cambia de signo, sin hora, el signo es dudoso')
const tranquilo = L.signosDudosos(new Date(cambio.fecha.getTime() + 100 * 86_400_000))
ok(tranquilo.media === null, 'Un día cualquiera la media no es dudosa')
let diasDudososV = 0
for (let k = 0; k < 365; k++) if (L.signosDudosos(new Date(Date.UTC(2024, 0, 1, 12) + k * 86_400_000)).verdadera) diasDudososV++
ok(diasDudososV > 5 && diasDudososV < 200, 'La verdadera cambia de signo a menudo: hay días dudosos en un año', `${diasDudososV} de 365`)

// ═══ 4. Textos ═══
console.log('\n── Textos ──')
const PREDICCION = /\b(vas a |va a ocurrir|te pasar[áa]|suceder[áa]|ocurrir[áa]|tendr[áa]s|ser[áa]s |sufrir[áa]s|tu destino|est[áa] escrito|fatal|maldici[óo]n)\b/i
ok(L.SIGNOS.every(s => L.REFLEXION_SIGNO[s]?.startsWith(`Lilith en ${s}:`)), 'Hay una reflexión por cada uno de los 12 signos, con su nombre')
ok(L.SIGNOS.every(s => L.REFLEXION_SIGNO[s].includes('Puede invitarte a')), 'Cada reflexión termina en una invitación («Puede invitarte a…»)')
ok(new Set(L.SIGNOS.map(s => L.REFLEXION_SIGNO[s])).size === 12, 'Las 12 reflexiones son distintas')
ok(L.REFLEXION_CASA.includes('{0}') && /puede invitarte a/i.test(L.REFLEXION_CASA), 'La plantilla de casa lleva el área y una invitación')
const todos = [
  L.NOTA_LILITH_ES_UN_PUNTO, L.TEXTO_MEDIA, L.TEXTO_VERDADERA, L.TEXTO_CUAL_USAR, L.NOTA_CALCULO, L.NOTA_FUENTES, L.INTRO_REFLEXION, L.NOTA_REFLEXION, L.REFLEXION_CASA,
  ...L.OTROS_PUNTOS.flatMap(o => [o.nombre, o.texto]), ...L.HITOS.flatMap(h => [h.titulo, h.texto]), ...L.SIGNOS.map(s => L.REFLEXION_SIGNO[s]),
]
const malos = todos.filter(t => PREDICCION.test(t))
ok(malos.length === 0, 'Ningún texto usa lenguaje de predicción', malos.map(t => t.slice(0, 50)).join(' | '))
ok(L.HITOS.length === 6 && new Set(L.HITOS.map(h => h.id)).size === 6, 'Seis hitos históricos con identificador único')
ok(L.HITOS.every(h => ['Antigua', 'Medieval', 'Moderna'].includes(h.epoca) && h.fuente.length > 8 && h.texto.length > 120), 'Cada hito tiene época, fuente y un texto real')
const hito = (id) => L.HITOS.find(h => h.id === id)
ok(hito('ben-sira').epoca === 'Medieval' && /no es un mito antiguo/.test(hito('ben-sira').texto), 'La «primera esposa de Adán» se presenta como texto medieval, no antiguo')
ok(hito('mesopotamia').texto.includes('se discute') && hito('isaias').texto.includes('una única vez'), 'Lo discutido se dice discutido (relieve Burney, Isaías 34:14)')
ok(hito('feminismo').epoca === 'Moderna' && /reciente/.test(hito('feminismo').texto), 'La lectura feminista se marca como moderna')
ok(hito('astrologia').epoca === 'Moderna' && /comparte nombre con el mito, pero no su origen/.test(hito('astrologia').texto), 'La Luna Negra se separa del mito')
ok(L.OTROS_PUNTOS.map(o => o.nombre).join('|') === 'Asteroide Lilith (1181)|Luna oscura de Waldemath|Priapus', 'Se distinguen asteroide, luna oscura y Priapus')
ok(/hipot[ée]tico/.test(L.OTROS_PUNTOS[1].texto) && /1927/.test(L.OTROS_PUNTOS[0].texto), 'La luna oscura se presenta como hipotética y el asteroide con su año')

// ═══ 5. Cableado ═══
console.log('\n── Cableado ──')
const app = leer('src/App.tsx')
ok(app.includes("import('./pages/Lilith')") && app.includes('path="/lilith"'), 'App.tsx la carga de forma perezosa')
const seo = leer('src/lib/seoPaginas.ts')
ok(/'\/lilith': \{ titulo: '[^']{20,}', descripcion: '[^']{80,}' \}/.test(seo), 'Tiene título y descripción de SEO')
const trad = leer('src/pages/Tradiciones.tsx')
const tarjeta = trad.split('\n').find(l => l.includes("ruta: '/lilith'")) ?? ''
ok(tarjeta.includes("foto: '/fotos/lilith.webp'") && tarjeta.includes("etiqueta: 'GRATIS'"), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
ok(fs.existsSync(path.join(RAIZ, 'public/fotos/lilith.webp')) && fs.statSync(path.join(RAIZ, 'public/fotos/lilith.webp')).size < 60000, 'La foto existe en public/ y pesa menos de 60 KB')
ok(leer('public/sitemap.xml').includes('<loc>https://semitua.com/lilith</loc>'), 'public/sitemap.xml la incluye')
ok(leer('src/components/Emblema.tsx').includes("'lunanegra'"), 'El emblema «lunanegra» existe')
const pag = leer('src/pages/Lilith.tsx')
ok(!/llamarGemini|fetch\(|XMLHttpRequest|from '\.\.\/lib\/gemini'/.test(pag) && !/llamarGemini|fetch\(/.test(leer('src/lib/lilith.ts')), 'Sin IA, sin cupo y sin red')
ok(pag.includes('SelectorCiudad') && pag.includes('Emblema simbolo="lunanegra"'), 'Usa SelectorCiudad y el emblema, no un buscador ni un emoji propios')
ok(!/es-ES/.test(pag) && pag.includes('localeActual()'), 'Fechas y números con localeActual()')
ok(!/<img |\.(jpg|png) /.test(pag), 'La página no carga imágenes externas')
ok(/Cálculo astronómico propio|invitación a reflexionar, no una predicción/.test(pag), 'La página avisa de que es reflexión, no predicción')

// ═══ 6. Traducciones ═══
console.log('\n── Traducciones ──')
const idiomas = ['en', 'pt', 'fr', 'it', 'de']
const dic = Object.fromEntries(idiomas.map(i => [i, { ...JSON.parse(leer(`src/i18n/diccionarios/${i}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${i}/contenido.json`)) }]))
// Las citas de fuentes (nombres de instituciones y títulos en inglés) pueden coincidir con la clave en algún idioma.
const citas = new Set(L.HITOS.map(h => h.fuente))
const faltan = []
for (const es of [...todos, ...L.HITOS.flatMap(h => [h.epoca, h.fuente]),
  'Casa {0} de tu carta natal', 'Fuente', 'Lilith hoy', 'Lilith', 'Priapus', 'Lilith, la Luna Negra', 'Tu Lilith natal', 'Calcular mi Lilith', 'Lo que se puede comprobar',
  'Un punto, no un cuerpo', 'Lilith media', 'Lilith verdadera', '¿Cuál usar?', 'Otros puntos con el mismo nombre', 'La figura, con sus fuentes', 'Como símbolo para reflexionar', 'Elige un signo',
  'Lilith media en {0}', 'Lilith verdadera en {0}', 'Lilith media en {0} y Lilith verdadera en {1}', 'Mi Lilith', 'Unos {0} días por signo.', 'La Lilith media entrará en {0} el {1}.',
]) for (const i of idiomas) if (!dic[i][es] || dic[i][es] === es && es.length > 25 && !citas.has(es)) faltan.push(`${i}: ${es.slice(0, 60)}`)
ok(faltan.length === 0, `Todos los textos de la ficha están traducidos a los cinco idiomas`, faltan.slice(0, 4).join(' | '))

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallidas`)
process.exit(fallos === 0 ? 0 : 1)
