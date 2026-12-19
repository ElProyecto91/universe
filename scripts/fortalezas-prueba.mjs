#!/usr/bin/env node
// scripts/fortalezas-prueba.mjs
// ============================================================
// Verifica el «Mapa de fortalezas» (/fortalezas) sin navegador:
//   · Datos: 24 fortalezas en cinco áreas, con nombre, idea y una reflexión «Puede invitarte a…»; ningún texto predice ni diagnostica.
//   · Lógica: respuestas válidas, destacadas sin sesgo por el orden de la lista, promedios por área y área con más espacio.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/fortalezas-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'fortalezas-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/fortalezas'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const F = C.FORTALEZAS
const todas = valor => Object.fromEntries(F.map(f => [f.slug, valor]))

console.log('── Datos ──')
{
  ok(F.length === 24, 'Hay 24 fortalezas', String(F.length))
  ok(C.AREAS.length === 5, 'Hay cinco áreas')
  ok(new Set(F.map(f => f.slug)).size === F.length && F.every(f => /^[a-z-]+$/.test(f.slug)), 'Los slug son únicos y sin tildes')
  ok(new Set(F.map(f => f.nombre)).size === F.length, 'Los nombres son únicos')
  ok(F.every(f => C.areaPorId(f.area)), 'Cada fortaleza pertenece a un área que existe')
  ok(C.AREAS.every(a => C.fortalezasDeArea(a.id).length >= 4), 'Cada área tiene al menos cuatro fortalezas', C.AREAS.map(a => C.fortalezasDeArea(a.id).length).join(','))
  ok(F.every(f => f.idea.length >= 25 && f.idea.length <= 120 && f.idea.endsWith('.')), 'Cada idea es una frase de 25 a 120 caracteres')
  ok(F.every(f => f.reflexion.startsWith('Puede invitarte a') && f.reflexion.endsWith('.')), 'Cada reflexión empieza por «Puede invitarte a»')
  ok(C.NIVELES.length === 4 && C.NIVELES.every((n, i) => n.valor === i + 1), 'Hay cuatro niveles, de 1 a 4')
  const PREDICCION = /\b(vas a|ocurrirá|sucederá|te enfermar|morirás|tendrás un|encontrarás a|diagnóstic|trastorno|patolog|debes |siempre acabar|tu personalidad es)/i
  const textos = [...F.flatMap(f => [f.idea, f.reflexion]), ...C.AREAS.map(a => a.idea), C.TEXTO_NOTA].join(' ')
  ok(!PREDICCION.test(textos), 'Ningún texto predice ni diagnostica')
  ok(/no es un test psicológico/.test(C.TEXTO_NOTA), 'La nota aclara que no es un test psicológico')
}

console.log('\n── Lógica ──')
{
  ok(C.contestadas({}) === 0 && !C.respuestasCompletas({}), 'Sin respuestas no hay nada contestado')
  ok(C.respuestasCompletas(todas(2)) && C.contestadas(todas(2)) === 24, 'Con 24 respuestas la valoración está completa')
  const casi = todas(2); delete casi[F[0].slug]
  ok(!C.respuestasCompletas(casi) && C.contestadas(casi) === 23, 'Con una sin responder no está completa')
  const sucio = { ...todas(3), [F[0].slug]: 7, [F[1].slug]: 0, [F[2].slug]: 2.5, [F[3].slug]: '3', inventada: 4 }
  const limpio = C.limpiarRespuestas(sucio)
  ok(limpio[F[0].slug] === undefined && limpio[F[1].slug] === undefined && limpio[F[2].slug] === undefined && limpio[F[3].slug] === undefined && limpio.inventada === undefined, 'Limpiar descarta niveles fuera de 1 a 4, decimales, textos y fortalezas que no existen')
  ok(Object.keys(C.limpiarRespuestas(null)).length === 0 && Object.keys(C.limpiarRespuestas([1, 2])).length === 0 && Object.keys(C.limpiarRespuestas('x')).length === 0, 'Limpiar tolera null, listas y textos')

  ok(C.destacadas(todas(3)).length === 0, 'Si todas valen igual no se destaca ninguna')
  ok(C.destacadas({}).length === 0 && C.destacadas(casi).length === 0, 'Sin valoración completa no se destaca nada')
  const r = todas(1)
  for (const s of ['bondad', 'valentia', 'serenidad', 'humildad']) r[s] = 4
  ok(C.destacadas(r).map(f => f.slug).sort().join() === 'bondad,humildad,serenidad,valentia', 'Salen todas las del nivel más alto, aunque no sean de las primeras de la lista')
  const dos = todas(1); dos.curiosidad = 4; dos.bondad = 4; dos.valentia = 3; dos.serenidad = 3; dos.humildad = 3
  ok(C.destacadas(dos).length === 5 && C.destacadas(dos)[0].slug === 'curiosidad', 'Si hay menos de tres del nivel más alto se baja un nivel', C.destacadas(dos).map(f => f.slug).join())
  const orden = todas(1); for (const s of ['serenidad', 'prudencia', 'bondad']) orden[s] = 4
  const slugs1 = C.destacadas(orden).map(f => f.slug).sort().join()
  const orden2 = todas(1); for (const s of ['bondad', 'prudencia', 'serenidad']) orden2[s] = 4
  ok(slugs1 === C.destacadas(orden2).map(f => f.slug).sort().join(), 'El resultado no depende del orden en que se respondió')

  const prom = C.promediosPorArea(todas(4))
  ok(prom.length === 5 && prom.every(p => p.promedio === 4), 'Los promedios de todo a 4 son 4')
  const mente = todas(3); for (const f of C.fortalezasDeArea('mente')) mente[f.slug] = 1
  ok(C.areaConMasEspacio(mente)?.id === 'mente', 'El área con el promedio más bajo es la que tiene más espacio', String(C.areaConMasEspacio(mente)?.id))
  ok(C.areaConMasEspacio(todas(3)) === null, 'Si todas las áreas valen igual no se señala ninguna')
  const empate = todas(3)
  for (const id of ['mente', 'corazon']) for (const f of C.fortalezasDeArea(id)) empate[f.slug] = 1
  ok(C.areaConMasEspacio(empate) === null, 'Si dos áreas empatan en lo más bajo no se señala ninguna')
  const cerca = todas(3); cerca[F[0].slug] = 2
  ok(C.areaConMasEspacio(cerca) === null, 'Una diferencia pequeña entre áreas no se presenta como un hallazgo')
  ok(C.areaConMasEspacio(casi) === null, 'Sin valoración completa no se señala ningún área')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const pagina = C.PAGINAS['/fortalezas']
  const claves = new Set([
    ...F.flatMap(f => [f.nombre, f.idea, f.reflexion]), ...C.AREAS.flatMap(a => [a.nombre, a.idea]), ...C.NIVELES.map(n => n.texto), C.TEXTO_NOTA,
    pagina.titulo, pagina.descripcion,
    'Mapa de fortalezas', 'Autoconocimiento · Lo que ya haces bien', 'Lo que ya haces bien', 'Ver mi mapa', 'Mis fortalezas más claras: {0}.', 'Mi mapa de fortalezas en Semitua.',
    'Tu mapa de fortalezas', 'Las que más te describen', 'Cómo se reparten por áreas', 'El área donde ahora mismo hay más espacio para crecer es {0}: {1}',
    'Para pensar', 'Mi mapa de fortalezas', 'Cambiar mis respuestas', 'Empezar de nuevo', 'Tus respuestas no salen de este dispositivo.',
  ])
  const pag = leer('src/pages/Fortalezas.tsx')
  for (const m of pag.matchAll(/Valora de 1 a 4[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  for (const m of pag.matchAll(/Has marcado todas[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fortalezas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const p = C.PAGINAS['/fortalezas']
  ok(!!p && (p.titulo + ' · Semitua').length <= 70 && p.descripcion.length >= 80 && p.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', p ? String((p.titulo + ' · Semitua').length) : 'sin entrada')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Fortalezas')") && app.includes('path="/fortalezas"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'fortalezas', foto: '\/fotos\/fortalezas\.webp'.*ruta: '\/fortalezas', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/fortalezas.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'rahar97'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/fortalezas"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/fortalezas</loc>'), 'public/sitemap.xml incluye /fortalezas')
  const modulo = leer('src/lib/fortalezas.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const paginaTsx = leer('src/pages/Fortalezas.tsx')
  ok(!/llamarGemini|fetch\(/.test(paginaTsx), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(paginaTsx) && !/'es-ES'/.test(paginaTsx), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/localStorage/.test(paginaTsx) && !/supabase/i.test(paginaTsx), 'Las respuestas solo se guardan en el dispositivo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
