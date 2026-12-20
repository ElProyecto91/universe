#!/usr/bin/env node
// scripts/emociones-prueba.mjs
// ============================================================
// Verifica el «Mapa emocional» (/mapa-emocional) sin navegador:
//   · Datos: 5 familias con 4 matices cada una (20), slug único y sin tildes, una frase que describe, una señal y una reflexión «Puede invitarte a…»;
//     ningún texto predice, diagnostica ni juzga una emoción como buena o mala.
//   · Registro (solo en el navegador): fechas locales, validación, tope de 200, ventana de 14 días y resumen (familia y matiz más repetidos, sin empates falsos).
//   · Seguridad: la intensidad alta muestra el aviso de cuidado con la referencia al servicio de emergencias.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/emociones-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'emociones-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/emociones'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const F = C.FAMILIAS
const todosMatices = F.flatMap(f => f.matices)

console.log('── Datos ──')
{
  ok(F.length === 5 && F.every(f => f.matices.length === 4) && todosMatices.length === 20, 'Hay 5 familias con 4 matices cada una (20)', String(todosMatices.length))
  ok(new Set(F.map(f => f.slug)).size === 5 && new Set(todosMatices.map(m => m.slug)).size === 20, 'Los slug son únicos')
  ok([...F.map(f => f.slug), ...todosMatices.map(m => m.slug)].every(s => /^[a-z]+$/.test(s)), 'Los slug son minúsculas, sin tildes ni espacios')
  ok(new Set(todosMatices.map(m => m.nombre)).size === 20 && F.every(f => !todosMatices.some(m => m.nombre === f.nombre)), 'Ningún nombre de matiz se repite ni coincide con el de una familia')
  ok(F.every(f => f.icono && f.nombre && f.senal.length >= 40), 'Cada familia tiene icono, nombre y una señal')
  ok(todosMatices.every(m => m.idea.length >= 20 && m.idea.length <= 120 && m.idea.endsWith('.')), 'Cada idea tiene entre 20 y 120 caracteres')
  ok(todosMatices.every(m => /^Puede invitarte a /.test(m.reflexion) && m.reflexion.endsWith('.')), 'Cada reflexión empieza con «Puede invitarte a…»')
  ok(new Set(todosMatices.map(m => m.idea)).size === 20 && new Set(todosMatices.map(m => m.reflexion)).size === 20, 'No hay textos repetidos entre matices')
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|padeces|sufres de|trastorno|depresión clínica|diagnóstic|estás mal|es malo|es bueno|debes sentir|deberías sentir)/i
  const textos = F.map(f => f.senal).join(' ') + todosMatices.map(m => m.idea + ' ' + m.reflexion).join(' ')
  ok(!PREDICCION.test(textos), 'Ningún texto predice, diagnostica ni juzga una emoción como buena o mala')
  ok(/Ninguna emoción es buena ni mala/.test(C.TEXTO_NOTA) && /no es un test ni un diagnóstico ni sustituye a una terapia/.test(C.TEXTO_NOTA), 'La nota dice que ninguna emoción es buena ni mala y que no es un test ni una terapia')
  ok(/profesional de la salud mental/.test(C.AVISO_INTENSA) && /servicio de emergencias de tu país/.test(C.AVISO_INTENSA), 'El aviso de intensidad alta remite a un profesional y al servicio de emergencias')
  ok(C.INTENSIDADES.length === 3, 'Hay tres intensidades')
  ok(C.familiaPorSlug('miedo')?.nombre === 'Miedo' && C.familiaPorSlug('x') === null && C.familiaPorSlug(undefined) === null, 'familiaPorSlug devuelve la ficha o null')
  ok(C.matizPorSlug('tristeza', 'soledad')?.nombre === 'Soledad' && C.matizPorSlug('tristeza', 'ilusion') === null && C.matizPorSlug('x', 'soledad') === null, 'matizPorSlug solo encuentra el matiz dentro de su familia')
}

console.log('\n── Fechas ──')
{
  ok(C.fechaLocal(new Date(2027, 0, 5, 23, 59)) === '2027-01-05' && C.fechaLocal(new Date(2026, 11, 31, 0, 0)) === '2026-12-31', 'fechaLocal usa la fecha local, con ceros')
  ok(C.fechaValida('2028-02-29') && !C.fechaValida('2027-02-29') && !C.fechaValida('2027-13-01') && !C.fechaValida('2027-1-1') && !C.fechaValida(5) && !C.fechaValida(null), 'fechaValida: bisiestos, meses y formato')
  ok(C.sumarDias('2026-12-31', 1) === '2027-01-01' && C.sumarDias('2028-03-01', -1) === '2028-02-29' && C.sumarDias('2027-03-28', 1) === '2027-03-29' && C.sumarDias('2027-10-30', 2) === '2027-11-01', 'sumarDias cruza meses, años, bisiestos y cambios de hora')
}

console.log('\n── Registro ──')
{
  const r = (fecha, familia = 'alegria', matiz = 'ilusion', intensidad = 2) => ({ fecha, familia, matiz, intensidad })
  ok(C.registroValido(r('2027-01-05')) && !C.registroValido(r('2027-02-30')) && !C.registroValido(r('2027-01-05', 'alegria', 'soledad')) && !C.registroValido(r('2027-01-05', 'alegria', 'ilusion', 4)) && !C.registroValido(null) && !C.registroValido({}), 'registroValido exige fecha real, matiz de su familia e intensidad de 1 a 3')
  let lista = []
  lista = C.agregarRegistro(lista, r('2027-01-05'))
  lista = C.agregarRegistro(lista, r('2027-01-06', 'miedo', 'ansiedad', 3))
  ok(lista.length === 2, 'agregarRegistro suma registros')
  ok(C.agregarRegistro(lista, r('basura')).length === 2, 'Un registro inválido no se añade')
  let muchos = []
  for (let i = 0; i < 260; i++) muchos = C.agregarRegistro(muchos, r(C.sumarDias('2026-01-01', i)))
  ok(muchos.length === C.MAX_REGISTROS && muchos[0].fecha === C.sumarDias('2026-01-01', 60) && muchos.at(-1).fecha === C.sumarDias('2026-01-01', 259), 'Se conservan los 200 últimos registros', String(muchos.length))
  ok(C.quitarRegistro(lista, 0).length === 1 && C.quitarRegistro(lista, 0)[0].familia === 'miedo', 'quitarRegistro quita el que toca')
  const vuelta = C.leerRegistros(C.serializarRegistros(lista))
  ok(JSON.stringify(vuelta) === JSON.stringify(lista), 'Guardar y leer devuelve lo mismo')
  ok(C.leerRegistros(null).length === 0 && C.leerRegistros('{roto').length === 0 && C.leerRegistros('{"a":1}').length === 0, 'JSON roto o con otra forma da una lista vacía')
  ok(C.leerRegistros(JSON.stringify([r('2027-01-05'), { fecha: 'x' }, 5, null, r('2027-01-06', 'miedo', 'ansiedad', 3)])).length === 2, 'Al leer se descartan los registros inválidos')
  ok(C.CLAVE_EMOCIONES === 'semitua_emociones', 'La clave de almacenamiento es semitua_emociones')

  const hoy = '2027-03-15'
  const rec = C.recientes([r('2027-03-01'), r('2027-03-02'), r('2027-03-15'), r('2027-03-16'), r('2027-02-28')], hoy, 14)
  ok(rec.length === 2 && rec[0].fecha === '2027-03-02' && rec[1].fecha === '2027-03-15', 'recientes cubre 14 días con hoy incluido y deja fuera el futuro', rec.map(x => x.fecha).join())

  const vacio = C.resumen([])
  ok(vacio.total === 0 && vacio.mayor === null && vacio.matizFrecuente === null && vacio.porFamilia.length === 5 && vacio.porFamilia.every(x => x.veces === 0), 'Sin registros no hay familia ni matiz destacados')
  const a = C.resumen([r('2027-03-10'), r('2027-03-11'), r('2027-03-12', 'tristeza', 'soledad'), r('2027-03-13', 'alegria', 'gratitud')])
  ok(a.mayor === 'alegria' && a.total === 4 && a.porFamilia.find(x => x.familia === 'alegria').veces === 3 && a.matizFrecuente?.matiz === 'ilusion', 'Familia y matiz más repetidos', JSON.stringify(a.matizFrecuente))
  const empate = C.resumen([r('2027-03-10'), r('2027-03-11', 'tristeza', 'soledad')])
  ok(empate.mayor === null && empate.matizFrecuente === null, 'Con empate no se destaca ninguna (sin inventar una favorita)')
  // La suma por familias siempre coincide con el total
  let semilla = 7
  const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296 }
  let bien = 0
  for (let k = 0; k < 200; k++) {
    const l = Array.from({ length: Math.floor(azar() * 30) }, (_, i) => { const f = F[Math.floor(azar() * 5)]; return r(C.sumarDias('2027-01-01', i), f.slug, f.matices[Math.floor(azar() * 4)].slug, 1 + Math.floor(azar() * 3)) })
    const x = C.resumen(l)
    if (x.porFamilia.reduce((s, y) => s + y.veces, 0) === x.total && x.total === l.length) bien++
  }
  ok(bien === 200, 'Con datos al azar, la suma por familias siempre coincide con el total', `${bien}/200`)
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([C.TEXTO_NOTA, C.AVISO_INTENSA, ...C.INTENSIDADES, ...F.flatMap(f => [f.nombre, f.senal]), ...todosMatices.flatMap(m => [m.nombre, m.idea, m.reflexion]), 'Mapa emocional'])
  const pag = leer('src/pages/MapaEmocional.tsx').replace(/\/\/.*$/gm, '')
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  // Texto de JSX: empieza en mayúscula (o ¿ ¡) y no parece código
  for (const m of pag.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
  for (const m of pag.matchAll(/(?:placeholder|titulo|aria-label)="([^"]+)"/g)) claves.add(limpio(m[1]))
  for (const m of pag.matchAll(/\bt\('([^']+)'/g)) claves.add(m[1])
  const s = C.PAGINAS['/mapa-emocional']
  claves.add(s.titulo); claves.add(s.descripcion)
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 50)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fichas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const s = C.PAGINAS['/mapa-emocional']
  ok(!!s && (s.titulo + ' · Semitua').length <= 70 && s.descripcion.length >= 80 && s.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', s ? String((s.titulo + ' · Semitua').length) : '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/MapaEmocional')") && app.includes('path="/mapa-emocional"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'mapa-emocional', foto: '\/fotos\/mapa-emocional\.webp'.*ruta: '\/mapa-emocional', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/mapa-emocional.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'laurlenz'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/mapa-emocional"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/mapa-emocional</loc>'), 'public/sitemap.xml incluye la página')
  const modulo = leer('src/lib/emociones.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/MapaEmocional.tsx')
  ok(!/llamarGemini|fetch\(|cacheable/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina) && /localeActual\(\)/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo; las fechas usan localeActual()')
  ok(/intensidad === 3 && \(/.test(pagina) && /AVISO_INTENSA/.test(pagina), 'La página muestra el aviso de cuidado solo con intensidad alta')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
