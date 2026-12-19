#!/usr/bin/env node
// scripts/pregunta-del-dia-prueba.mjs
// ============================================================
// Verifica la «Pregunta del día» (/pregunta-del-dia) sin navegador:
//   · Datos: 40 preguntas únicas, escritas como pregunta, sin predicción ni diagnóstico.
//   · Lógica: una pregunta por fecha, nunca la misma dos días seguidos, salen todas en un ciclo de 40 días y «Otra pregunta» da la vuelta.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap, enlace al Diario y módulo puro (sin IA, red ni almacenamiento).
// Uso: node scripts/pregunta-del-dia-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'pregunta-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/preguntaDelDia'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const P = C.PREGUNTAS

console.log('── Datos ──')
{
  ok(P.length === 40, 'Hay 40 preguntas', String(P.length))
  ok(new Set(P).size === P.length, 'No hay preguntas repetidas')
  ok(P.every(q => q.startsWith('¿') && q.endsWith('?') && q.length >= 20 && q.length <= 110), 'Todas son preguntas de 20 a 110 caracteres')
  const PREDICCION = /\b(vas a|ocurrirá|sucederá|te enfermar|morirás|tendrás un|encontrarás a|diagnóstic|trastorno|patolog|tu pareja te)/i
  ok(!PREDICCION.test(P.join(' ') + C.TEXTO_NOTA), 'Ninguna pregunta predice ni diagnostica')
  ok(/no una terapia ni un test/.test(C.TEXTO_NOTA), 'La nota aclara que no es una terapia ni un test')
}

console.log('\n── Lógica ──')
{
  ok(C.fechaValida('2026-12-19') && !C.fechaValida('2026-02-30') && !C.fechaValida('ayer'), 'Solo se aceptan fechas que existen')
  ok(C.fechaLocal(new Date(2026, 11, 9)) === '2026-12-09', 'La fecha local lleva ceros')
  ok(C.preguntaDelDia('2026-12-19') === C.preguntaDelDia('2026-12-19'), 'La misma fecha da siempre la misma pregunta')
  let mal = ''
  let previa = ''
  for (let d = new Date(2026, 0, 1); d < new Date(2030, 0, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const q = C.preguntaDelDia(C.fechaLocal(d))
    if (!P.includes(q)) mal ||= `${C.fechaLocal(d)}: pregunta que no existe`
    if (q === previa) mal ||= `${C.fechaLocal(d)}: repite la del día anterior`
    previa = q
  }
  ok(mal === '', 'De 2026 a 2029 cada día tiene una pregunta de la lista y nunca repite la del día anterior', mal)
  const dias = new Set(Array.from({ length: 40 }, (_, i) => C.indicePregunta(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))))
  ok(dias.size === 40, 'En 40 días seguidos salen las 40 preguntas', String(dias.size))
  ok(C.indicePregunta('1960-05-05') >= 0 && C.indicePregunta('1960-05-05') < 40, 'También funciona con fechas anteriores a 1970')
  ok(C.preguntaVecina(P[0]) === P[1] && C.preguntaVecina(P[39]) === P[0] && C.preguntaVecina(P[0], -1) === P[39], '«Otra pregunta» pasa a la siguiente y da la vuelta')
  ok(C.preguntaVecina('no existe') === P[1], 'Una pregunta desconocida empieza por la segunda de la lista')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const pagina = C.PAGINAS['/pregunta-del-dia']
  const claves = new Set([
    ...P, C.TEXTO_NOTA, pagina.titulo, pagina.descripcion,
    'Pregunta del día', 'Práctica · Una pregunta cada día', 'Una pregunta para hoy', 'Para pensar con calma', 'Otra pregunta', 'Escribir mi respuesta en el diario',
  ])
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Las ${claves.size} preguntas, textos de la pantalla y SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => P.some(q => dic[i][q] === q)), 'Ninguna pregunta se ha dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const p = C.PAGINAS['/pregunta-del-dia']
  ok(!!p && (p.titulo + ' · Semitua').length <= 70 && p.descripcion.length >= 80 && p.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', p ? String((p.titulo + ' · Semitua').length) : 'sin entrada')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/PreguntaDelDia')") && app.includes('path="/pregunta-del-dia"'), 'App.tsx carga la página de forma perezosa')
  ok(app.includes('path="/diario"'), 'El Diario espiritual sigue en su ruta')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'pregunta-del-dia', foto: '\/fotos\/pregunta-del-dia\.webp'.*ruta: '\/pregunta-del-dia', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  ok(/id: 'diario', foto: '\/fotos\/diario\.webp', nombre: 'Diario Espiritual'/.test(trad), 'La tarjeta del Diario espiritual no se ha tocado')
  const foto = path.join(RAIZ, 'public/fotos/pregunta-del-dia.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'prophsee'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/pregunta-del-dia"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/pregunta-del-dia</loc>'), 'public/sitemap.xml incluye /pregunta-del-dia')
  const modulo = leer('src/lib/preguntaDelDia.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\/|localStorage/.test(modulo), 'La lógica es un módulo puro: sin React, IA, red ni almacenamiento')
  const paginaTsx = leer('src/pages/PreguntaDelDia.tsx')
  ok(!/llamarGemini|fetch\(|localStorage|supabase/i.test(paginaTsx), 'La página no usa IA, red ni almacenamiento: no guarda nada')
  ok(/to="\/diario"/.test(paginaTsx), 'Enlaza al Diario espiritual para escribir la respuesta')
  ok(!/<style|bg-black\//.test(paginaTsx) && !/'es-ES'/.test(paginaTsx), 'Sin CSS dentro del JSX ni «es-ES» fijo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
