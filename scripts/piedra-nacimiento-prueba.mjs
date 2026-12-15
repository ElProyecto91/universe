#!/usr/bin/env node
// scripts/piedra-nacimiento-prueba.mjs
// ============================================================
// Verifica «Piedra, flor y color de tu mes de nacimiento» (/piedra-de-nacimiento) sin navegador:
//   · El mes que sale de una fecha coincide, para todos los días de 1800 a 2100, con otra implementación (el trozo «MM» del texto
//     y la fecha UTC), no depende de la zona horaria del equipo y las fechas imposibles (30 de febrero, 29 de febrero de 1900,
//     mes 13…) se rechazan.
//   · La tabla de los doce meses coincide con una lista escrita aparte (piedras modernas y flores habituales), sin repetir
//     piedra, flor, color ni enlace; cada color es del tono que dice su nombre; cada alternativa se explica en el texto de su mes.
//   · Todo está traducido a los cinco idiomas (nombres, resumen y significados) y el inglés no deja palabras en español.
//   · El nombre del mes sale en el idioma pedido (enero, January, janvier, Januar…).
//   · Los enlaces (enero…diciembre) se leen y se escriben igual y los inválidos se rechazan.
//   · SEO: 13 rutas únicas, con título que cabe y descripción completa de ≤200 caracteres.
//   · Gratis por visita (sin IA ni red), sin predicción ni promesas de salud o suerte, y enlazada: ruta, Tradiciones, foto, créditos
//     y mapa del sitio.
// Uso: node scripts/piedra-nacimiento-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'piedra-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/piedraDeNacimiento'; export { rutasDinamicas } from './src/lib/rutasDinamicas'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', jsx: 'automatic',
})
const C = await import(pathToFileURL(salida).href)

// La lista de referencia, escrita aparte: piedra y flor de cada mes (lista moderna de piedras y flores habituales de nacimiento)
const REFERENCIA = [
  ['enero', 'Granate', 'Clavel'], ['febrero', 'Amatista', 'Violeta de olor'], ['marzo', 'Aguamarina', 'Narciso'],
  ['abril', 'Diamante', 'Margarita'], ['mayo', 'Esmeralda', 'Lirio de los valles'], ['junio', 'Perla', 'Rosa de jardín'],
  ['julio', 'Rubí', 'Espuela de caballero'], ['agosto', 'Peridoto', 'Gladiolo'], ['septiembre', 'Zafiro', 'Aster'],
  ['octubre', 'Ópalo', 'Caléndula'], ['noviembre', 'Topacio', 'Crisantemo'], ['diciembre', 'Turquesa', 'Acebo'],
]

console.log('── De la fecha al mes (1800-2100) ──')
{
  let fechas = 0, distintas = 0, primera = ''
  const cuenta = Array(13).fill(0)
  for (let t = Date.UTC(1800, 0, 1); t <= Date.UTC(2100, 11, 31); t += 86400000) {
    const f = new Date(t).toISOString().slice(0, 10)
    const esperado = Number(f.slice(5, 7))
    const m = C.mesDeFecha(f)
    fechas++
    cuenta[esperado]++
    if (m !== esperado || C.mesDeNacimiento(f)?.mes !== esperado || C.mesDeNacimiento(f)?.slug !== C.SLUGS_MES[esperado - 1]) { distintas++; primera ||= f }
  }
  const esperadas = (Date.UTC(2100, 11, 31) - Date.UTC(1800, 0, 1)) / 86400000 + 1
  ok(fechas === esperadas && distintas === 0, `${fechas} fechas: el mes coincide con el de la otra implementación`, distintas ? `${distintas} distintas, la primera ${primera}` : '')
  // Los días de cada mes en 301 años, contados con la regla del calendario gregoriano (bisiesto: múltiplo de 4, salvo siglos no múltiplos de 400)
  const bisiesto = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  const dias = (m, y) => [31, bisiesto(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
  const esperadosPorMes = [...Array(12).keys()].map(i => { let n = 0; for (let y = 1800; y <= 2100; y++) n += dias(i + 1, y); return n })
  ok(cuenta.slice(1).join() === esperadosPorMes.join(), 'Cada mes cuenta exactamente sus días en los 301 años (febrero con los bisiestos del calendario gregoriano: sin 1800, 1900 ni 2100)', cuenta.slice(1).join(','))
}
{
  const validas = ['1800-01-01', '1900-02-28', '2000-02-29', '2024-02-29', '2100-12-31', '1999-12-31', '2000-01-01', '0099-05-05']
  ok(validas.every(f => C.mesDeFecha(f) === Number(f.slice(5, 7))), 'Fechas límite válidas (bisiestos incluidos): 29-2-2000 y 29-2-2024, 31-12-2100', validas.join(' '))
  const malas = ['1900-02-29', '2100-02-29', '2023-02-29', '2023-02-30', '2023-04-31', '2023-06-31', '2023-13-01', '2023-00-10', '2023-01-00', '2023-01-32',
    '2023-1-5', '23-01-05', '2023-01-05 ', ' 2023-01-05', '2023/01/05', '', 'abc', '05-01-2023', '2023-01-05T10:00', '20230105']
  ok(malas.every(f => C.mesDeFecha(f) === null && C.mesDeNacimiento(f) === null), 'Las fechas imposibles o mal escritas se rechazan', malas.map(m => JSON.stringify(m)).join(' '))
  // La zona horaria del equipo no cambia el mes: se comprueba en una zona muy al este, otra muy al oeste y otra con cambio de hora
  const limite = ['2024-01-31', '2024-02-01', '2024-03-31', '2024-04-01', '2024-12-31', '2025-01-01', '2024-06-30', '2024-07-01']
  const original = process.env.TZ
  const porZona = ['Pacific/Auckland', 'Pacific/Kiritimati', 'America/Los_Angeles', 'Pacific/Honolulu', 'Europe/Madrid', 'UTC'].map(z => {
    process.env.TZ = z
    return limite.map(f => C.mesDeFecha(f)).join(',') + '|' + C.nombreDeMes(1, 'en-US') + C.nombreDeMes(12, 'es-ES')
  })
  process.env.TZ = original ?? ''
  if (original === undefined) delete process.env.TZ
  ok(new Set(porZona).size === 1 && porZona[0].startsWith('1,2,3,4,12,1,6,7|'), 'Con otra zona horaria (Auckland, Kiritimati, Los Ángeles, Honolulu, Madrid, UTC) sale el mismo mes y el mismo nombre', porZona[0])
}

console.log('\n── Los doce meses, contra la lista escrita aparte ──')
{
  const M = C.MESES_NACIMIENTO
  ok(M.length === 12, 'Hay doce meses', String(M.length))
  ok(M.every((m, i) => m.mes === i + 1 && m.slug === REFERENCIA[i][0]), 'Cada mes lleva su número (1-12) y su enlace, de enero a diciembre')
  ok(M.every((m, i) => m.piedra.nombre === REFERENCIA[i][1]), 'La piedra de cada mes coincide con la lista de referencia', M.map(m => m.piedra.nombre).join(', '))
  ok(M.every((m, i) => m.flor.nombre === REFERENCIA[i][2]), 'La flor de cada mes coincide con la lista de referencia', M.map(m => m.flor.nombre).join(', '))
  const nombres = (f) => M.map(f)
  ok(new Set(nombres(m => m.piedra.nombre)).size === 12 && new Set(nombres(m => m.flor.nombre)).size === 12 && new Set(nombres(m => m.color.nombre)).size === 12 && new Set(nombres(m => m.color.hex)).size === 12, 'Doce piedras, doce flores, doce colores y doce muestras distintas')
  const todasPiedras = M.flatMap(m => [m.piedra.nombre, ...m.piedra.otras]), todasFlores = M.flatMap(m => [m.flor.nombre, ...m.flor.otras])
  ok(new Set(todasPiedras).size === todasPiedras.length && new Set(todasFlores).size === todasFlores.length, 'Ninguna piedra ni flor (ni alternativa) aparece en dos meses', '')
  ok(M.every(m => /^#[0-9A-F]{6}$/.test(m.color.hex)), 'Cada muestra es un color #RRGGBB')
  // El color tiene que ser del tono que dice su nombre (se mira el canal dominante de cada nombre)
  const canales = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const REGLAS = {
    Rojo: ([r, g, b]) => r > g * 2 && r > b * 2, Verde: ([r, g, b]) => g > r && g > b, Azul: ([r, g, b]) => b > r && b > g,
    Amarillo: ([r, g, b]) => r > b * 2 && g > b * 2, Violeta: ([r, g, b]) => b > g && r > g, Turquesa: ([r, g, b]) => g > r && b > r,
    Blanco: c => c.every(x => x >= 0xC0), Crema: c => c.every(x => x >= 0xC0),
  }
  const malColor = M.filter(m => { const regla = REGLAS[m.color.nombre.split(' ')[0]]; return !regla || !regla(canales(m.color.hex)) })
  ok(malColor.length === 0, 'Cada color es del tono que dice su nombre (rojo, verde, azul, amarillo, violeta, turquesa, blanco, crema)', malColor.map(m => `${m.color.nombre} ${m.color.hex}`).join(', '))
  // El color de cada mes es el de su piedra: su nombre lo dice
  ok(M.every(m => m.color.texto.toLowerCase().includes(m.color.nombre.toLowerCase())), 'Cada texto de color habla de su propio color')
  ok(M.every(m => m.piedra.texto.toLowerCase().includes(m.piedra.nombre.toLowerCase())), 'Cada texto de piedra habla de su propia piedra')
  ok(M.every(m => m.flor.texto.toLowerCase().includes(m.flor.nombre.toLowerCase().split(' ')[0])), 'Cada texto de flor habla de su propia flor')
  const sinExplicar = M.flatMap(m => [...m.piedra.otras.filter(o => !m.piedra.texto.toLowerCase().includes(o.toLowerCase())), ...m.flor.otras.filter(o => !m.flor.texto.toLowerCase().includes(o.toLowerCase()))])
  ok(sinExplicar.length === 0, 'Cada piedra o flor alternativa se explica en el texto de su mes', sinExplicar.join(', '))
  ok(M.every(m => m.resumen.length >= 60 && m.resumen.length <= 220), 'Los resúmenes tienen entre 60 y 220 caracteres', `${Math.min(...M.map(m => m.resumen.length))}–${Math.max(...M.map(m => m.resumen.length))}`)
  ok(M.every(m => [m.piedra.texto, m.flor.texto, m.color.texto].every(t => t.length >= 100 && t.length <= 330)), 'Los significados tienen entre 100 y 330 caracteres', `${Math.min(...M.flatMap(m => [m.piedra.texto, m.flor.texto, m.color.texto]).map(t => t.length))}–${Math.max(...M.flatMap(m => [m.piedra.texto, m.flor.texto, m.color.texto]).map(t => t.length))}`)
  ok(M.every(m => m.resumen.toLowerCase().includes(C.nombreDeMes(m.mes, 'es-ES'))), 'Cada resumen habla de su propio mes')
  const textos = M.flatMap(m => [m.resumen, m.piedra.texto, m.flor.texto, m.color.texto])
  ok(new Set(textos).size === textos.length, 'Ningún texto se repite')
}

console.log('\n── Traducciones ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
    dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  }
  const nombres = C.MESES_NACIMIENTO.flatMap(m => [m.piedra.nombre, ...m.piedra.otras, m.flor.nombre, ...m.flor.otras, m.color.nombre])
  const largos = C.MESES_NACIMIENTO.flatMap(m => [m.resumen, m.piedra.texto, m.flor.texto, m.color.texto])
  const sinTraducir = []
  for (const idioma of Object.keys(dic)) for (const clave of [...nombres, ...largos]) if (!dic[idioma][clave]) sinTraducir.push(`${idioma}: ${clave.slice(0, 30)}`)
  ok(sinTraducir.length === 0, `Nombres (${new Set(nombres).size}), resúmenes y significados (${largos.length}) traducidos a los cinco idiomas`, sinTraducir.slice(0, 3).join(' | '))
  const iguales = []
  for (const idioma of Object.keys(dic)) for (const clave of largos) if (dic[idioma][clave] === clave) iguales.push(`${idioma}: ${clave.slice(0, 30)}`)
  ok(iguales.length === 0, 'Los textos largos no se quedan en español en ningún idioma', iguales.slice(0, 3).join(' | '))
  const espanolEnIngles = largos.filter(c => /\b(el|la|los|las|una|del|que|con|para|por|su|sus)\b/i.test(dic.en[c] ?? ''))
  ok(espanolEnIngles.length === 0, 'El inglés no deja palabras en español', espanolEnIngles.slice(0, 2).map(c => dic.en[c].slice(0, 40)).join(' | '))
  // Los nombres de las piedras y flores se dicen igual en toda la interfaz: los que ya existían no se han cambiado
  ok(dic.en['Amatista'] === 'Amethyst' && dic.en['Turquesa'] === 'Turquoise' && dic.en['Acebo'] === 'Holly' && dic.en['Rosa de jardín'] === 'Garden rose', 'Los nombres de uso común están bien (Amatista → Amethyst, Rosa de jardín → Garden rose…)')
  // El «Rosa» de otras herramientas es el color: aquí la flor lleva otro nombre para no heredar «Pink»
  ok(!C.MESES_NACIMIENTO.some(m => m.flor.nombre === 'Rosa' || m.flor.nombre === 'Violeta'), 'La flor de junio y la de febrero no usan «Rosa» ni «Violeta», que en el diccionario son colores (Pink, Violett)')
  const comillas = largos.filter(c => /[«»]/.test(c) && (['en', 'pt', 'fr', 'it', 'de'].some(i => i === 'en' && /[«»]/.test(dic[i][c]))))
  ok(comillas.length === 0, 'El inglés escribe las citas con comillas inglesas, no con «»')
  const vars = ['Piedra y flor de nacimiento de {0}: significado', 'Piedra de nacimiento de {0}: {1}. Su flor es {2} y su color, {3}. Qué simboliza cada una según la tradición. Gratis.', 'Mi mes de nacimiento: {0}', 'También se asocia: {0}', 'Mi piedra: {0}, mi flor: {1} y mi color: {2}.']
  const malVars = []
  for (const idioma of Object.keys(dic)) for (const v of vars) {
    const esp = (v.match(/\{\d\}/g) ?? []).sort().join(), tr = ((dic[idioma][v] ?? '').match(/\{\d\}/g) ?? []).sort().join()
    if (esp !== tr) malVars.push(`${idioma}: ${v.slice(0, 25)}`)
  }
  ok(malVars.length === 0, 'Cada traducción con huecos ({0}, {1}…) conserva todos sus huecos', malVars.join(' | '))
}

console.log('\n── El nombre del mes en cada idioma ──')
{
  const n = (mes, l, may = false) => C.nombreDeMes(mes, l, may)
  ok(n(1, 'es-ES') === 'enero' && n(1, 'es-ES', true) === 'Enero' && n(9, 'es-ES') === 'septiembre', 'Español: enero, Enero (con mayúscula), septiembre')
  ok(n(12, 'en-US') === 'December' && n(3, 'en-US') === 'March' && n(6, 'en') === 'June', 'Inglés: December, March, June')
  ok(n(8, 'fr') === 'août' && n(8, 'fr', true) === 'Août' && n(2, 'fr') === 'février', 'Francés: août, Août, février')
  ok(n(3, 'de') === 'März' && n(1, 'de') === 'Januar' && n(5, 'it') === 'maggio' && n(5, 'it', true) === 'Maggio' && n(7, 'pt') === 'julho', 'Alemán, italiano y portugués: März, Januar, maggio, julho')
  const doce = [...Array(12).keys()].map(i => n(i + 1, 'es-ES'))
  ok(doce.join(',') === C.SLUGS_MES.join(','), 'Los doce nombres en español son los doce enlaces', doce.join(','))
}

console.log('\n── Enlaces ──')
{
  ok(C.MESES_NACIMIENTO.every(m => C.buscarMes(m.slug) === m && C.rutaDeMes(m) === `/piedra-de-nacimiento/${m.slug}`), 'Los 12 enlaces se escriben y se leen igual (ida y vuelta)')
  ok(C.MESES_NACIMIENTO.every(m => /^[a-z]+$/.test(m.slug)), 'Los enlaces son solo letras minúsculas', C.SLUGS_MES.join(' '))
  const malos = [undefined, '', 'Enero', 'ENERO', 'enero ', ' enero', 'sept', 'setiembre', 'january', '1', '01', '13', '../enero', 'enero/x', 'enero-2027', 'enero.']
  ok(malos.every(m => C.buscarMes(m) === undefined), 'Un enlace inválido se rechaza', malos.map(String).join(' | '))
}

console.log('\n── SEO y rutas ──')
{
  const rutas = C.rutasPiedra()
  ok(rutas.length === 13 && rutas[0].ruta === '/piedra-de-nacimiento', 'Una calculadora y 12 meses', String(rutas.length))
  ok(new Set(rutas.map(r => r.ruta)).size === 13, 'Rutas únicas')
  const llenar = (texto, vars = []) => texto.replace(/\{(\d)\}/g, (_, i) => vars[Number(i)] ?? '{' + i + '}')
  const titulo = r => llenar(r.pagina.titulo, r.pagina.vars) + ' · Semitua'
  const desc = r => llenar(r.pagina.descripcion, r.pagina.vars)
  ok(rutas.every(r => titulo(r).length <= 70), 'Todos los títulos caben en 70 caracteres con «· Semitua»', String(Math.max(...rutas.map(r => titulo(r).length))))
  ok(new Set(rutas.map(titulo)).size === 13, 'Los 13 títulos son distintos')
  ok(rutas.every(r => desc(r).length >= 80 && desc(r).length <= 200 && !/\{\d\}/.test(desc(r))), 'Descripciones completas (sin huecos sin rellenar) y de 80 a 200 caracteres', `${Math.min(...rutas.map(r => desc(r).length))}–${Math.max(...rutas.map(r => desc(r).length))}`)
  ok(new Set(rutas.map(desc)).size === 13, 'Las 13 descripciones son distintas')
  ok(rutas.slice(1).every((r, i) => {
    const m = C.MESES_NACIMIENTO[i]
    return r.pagina.vars.join('|') === [C.SLUGS_MES[i], m.piedra.nombre, m.flor.nombre, m.color.nombre].join('|')
  }), 'Cada mes lleva en el SEO su nombre, su piedra, su flor y su color')
  const m0 = C.seoDeMes(C.MESES_NACIMIENTO[8], 'en-US')
  ok(m0.vars[0] === 'September' && m0.titulo === C.seoDeMes(C.MESES_NACIMIENTO[8]).titulo, 'Con otro idioma solo cambia el nombre del mes (el título y la descripción en español son los del buscador)')
  const todas = C.rutasDinamicas().map(r => r.ruta)
  ok(rutas.every(r => todas.includes(r.ruta)), 'Todas están en rutasDinamicas (prerenderizado y mapa del sitio)')
}

console.log('\n── Gratis por visita, sin predicción y enlazada ──')
{
  const fuentes = ['src/lib/piedraDeNacimiento.ts', 'src/pages/PiedraDeNacimiento.tsx']
  const prohibido = /llamarGemini|generativelanguage|gemini|supabase|fetch\(|XMLHttpRequest|https?:\/\//i
  const sucio = fuentes.filter(f => prohibido.test(leer(f).replace(/\/\/.*$/gm, '')))
  ok(sucio.length === 0, 'Ni la lógica ni la página usan IA, base de datos ni red', sucio.join(', '))
  const texto = f => [...leer(f).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map(m => m[1] ?? m[2] ?? m[3])
  const textos = [...fuentes.flatMap(texto), ...C.MESES_NACIMIENTO.flatMap(m => [m.resumen, m.piedra.texto, m.flor.texto, m.color.texto])]
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás|serás|vivirás|tendrá)\b/i
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto de la herramienta ni de los meses predice', malo ?? '')
  // Ni salud, ni suerte, ni dinero: solo simbolismo (el aviso que dice que NO hay efecto demostrado es la única excepción)
  const PROMESA = /\b(cura|curar|curan|curará|sana|sanar|sanan|sanación|salud|enfermedad|dolencia|protege|protegen|protegerá|atrae|atraen|atraerá|suerte|dinero|fortuna|riqueza|garantiza|asegura|mejora tu|te ayuda a|te dará|te traerá)\b/i
  const promesa = textos.filter(t => !t.includes('sin efecto demostrado') && PROMESA.test(t))
  ok(promesa.length === 0, 'Ningún texto promete efectos sobre la salud, la suerte ni el dinero', promesa[0] ?? '')
  const aviso = leer('src/pages/PiedraDeNacimiento.tsx')
  ok(aviso.includes('sin efecto demostrado sobre la salud, la suerte ni el carácter') && aviso.includes('una tradición, no una ciencia'), 'La página dice que es una tradición, que las listas cambian y que no hay efecto demostrado')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/PiedraDeNacimiento')") && app.includes('path="/piedra-de-nacimiento"') && app.includes('path="/piedra-de-nacimiento/:slug"'), 'App.tsx la carga de forma perezosa en las dos rutas')
  ok(aviso.includes('registrarSeo(') && aviso.includes('aplicarSeo(') && aviso.includes('<Navigate to={RUTA_PIEDRA}'), 'La página registra su propio título al abrirse (ruta variable) y manda al inicio un mes inválido')
  ok(aviso.includes('localStorage.setItem(CLAVE_FECHA, fecha)'), 'La fecha solo se guarda en este navegador (localStorage), sin salir del dispositivo')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(trad.includes("ruta: '/piedra-de-nacimiento'") && trad.includes("foto: '/fotos/piedra-de-nacimiento.webp'"), 'Está en Tradiciones con su foto')
  ok(fs.existsSync(path.join(RAIZ, 'public/fotos/piedra-de-nacimiento.webp')) && fs.statSync(path.join(RAIZ, 'public/fotos/piedra-de-nacimiento.webp')).size < 60000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(leer('src/pages/Landing.tsx').includes("usuario: 'francogio'") && leer('scripts/i18n-ignorar.txt').includes('Franco Antonio Giovanella'), 'El crédito del fotógrafo está en la portada')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/piedra-de-nacimiento</loc>') && C.SLUGS_MES.every(s => sitemap.includes(`/piedra-de-nacimiento/${s}</loc>`)), 'public/sitemap.xml incluye la herramienta y sus doce meses')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
