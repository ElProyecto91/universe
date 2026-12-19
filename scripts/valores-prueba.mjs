#!/usr/bin/env node
// scripts/valores-prueba.mjs
// ============================================================
// Verifica el «Explorador de valores» (/valores) sin navegador:
//   · Datos: 30 valores con slug único, nombre e idea; 12 tensiones entre valores que existen, sin pares repetidos.
//   · Lógica: elegir (5 a 10, sin repetidos), alternar (tope de 10), mover (sin salirse) y tensiones entre los cinco primeros.
//   · Ningún texto predice, diagnostica ni presenta la herramienta como test psicológico.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/valores-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'valores-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/valores'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const V = C.VALORES
const T = C.TENSIONES

console.log('── Datos ──')
{
  ok(V.length === 30, 'Hay 30 valores', String(V.length))
  ok(new Set(V.map(v => v.slug)).size === V.length, 'Los slug son únicos')
  ok(V.every(v => /^[a-z]+$/.test(v.slug)), 'Los slug son minúsculas, sin tildes ni espacios')
  ok(new Set(V.map(v => v.nombre)).size === V.length, 'Los nombres son únicos')
  ok(V.every(v => v.idea.length >= 25 && v.idea.length <= 120 && v.idea.endsWith('.')), 'Cada idea es una frase de 25 a 120 caracteres')
  ok(T.length === 12, 'Hay 12 tensiones', String(T.length))
  ok(T.every(t => C.valorPorSlug(t.a) && C.valorPorSlug(t.b) && t.a !== t.b), 'Cada tensión enlaza dos valores distintos que existen')
  ok(new Set(T.map(t => [t.a, t.b].sort().join('+'))).size === T.length, 'No hay pares de tensión repetidos')
  ok(T.every(t => /uede ayudarte/.test(t.texto)), 'Cada tensión termina con una invitación a pensar («puede ayudarte…»)')
  const PREDICCION = /\b(vas a|ocurrirá|sucederá|te enfermar|morirás|te traicionar|tendrás un|encontrarás a|diagnóstic|trastorno|patolog|debes elegir|siempre acabar)/i
  const todos = [...V.map(v => v.idea), ...T.map(t => t.texto)].join(' ')
  ok(!PREDICCION.test(todos), 'Ningún texto predice ni diagnostica')
}

console.log('\n── Lógica ──')
{
  const cinco = ['libertad', 'seguridad', 'familia', 'amistad', 'amor']
  ok(C.eleccionValida(cinco), 'Cinco valores distintos son una elección válida')
  ok(!C.eleccionValida(cinco.slice(0, 4)), 'Cuatro valores no bastan')
  ok(!C.eleccionValida([...cinco, 'amor']), 'Un valor repetido no es válido')
  ok(!C.eleccionValida([...cinco, 'inventado']), 'Un valor que no existe no es válido')
  ok(!C.eleccionValida(V.slice(0, 11).map(v => v.slug)), 'Once valores son demasiados')
  ok(C.eleccionValida(V.slice(0, 10).map(v => v.slug)), 'Diez valores son válidos')
  ok(C.alternar([], 'amor').join() === 'amor' && C.alternar(['amor'], 'amor').length === 0, 'Alternar añade y quita')
  const diez = V.slice(0, 10).map(v => v.slug)
  ok(C.alternar(diez, V[10].slug).length === 10, 'No deja pasar de diez')
  ok(C.alternar(['amor'], 'no-existe').join() === 'amor', 'Ignora un valor que no existe')
  const orig = ['a', 'b', 'c']
  ok(C.mover(orig, 1, -1).join() === 'b,a,c' && C.mover(orig, 1, 1).join() === 'a,c,b', 'Mover sube y baja una casilla')
  ok(C.mover(orig, 0, -1).join() === 'a,b,c' && C.mover(orig, 2, 1).join() === 'a,b,c', 'Mover no se sale de los límites')
  ok(orig.join() === 'a,b,c', 'Mover no modifica la lista original')
  ok(C.tensionesEntre(['libertad', 'seguridad', 'amor', 'amistad', 'calma']).length === 1, 'Libertad y seguridad entre los cinco primeros dan una tensión')
  ok(C.tensionesEntre(['amor', 'amistad', 'calma', 'humor', 'belleza', 'libertad', 'seguridad']).length === 0, 'Solo se miran los cinco primeros')
  ok(C.tensionesEntre(['amor', 'amistad', 'belleza', 'humor', 'naturaleza']).length === 0, 'Sin pares en tensión, la lista sale vacía')
  const t = C.tensionesEntre(['logro', 'familia', 'calma', 'libertad', 'seguridad'])
  ok(t.length === 3 && t[0].a === 'logro', 'Varias tensiones salen ordenadas por cercanía al primer valor', t.map(x => x.a + '-' + x.b).join(','))
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const pagina = C.PAGINAS['/valores']
  const claves = new Set([
    ...V.flatMap(v => [v.nombre, v.idea]), ...T.map(t => t.texto), pagina.titulo, pagina.descripcion,
    'Explorador de valores', 'Autoconocimiento · Qué te importa de verdad', 'Qué te importa de verdad', 'Valores', 'Ordenar mis valores',
    'Tus respuestas no salen de este dispositivo.', 'Ponlos en orden', 'Subir', 'Bajar', 'Ver mi resultado', 'Cambiar mi elección', 'Tus valores',
    'Lo primero para ti ahora: {0}', 'Tus valores principales', 'También te importan', 'Dónde pueden chocar tus valores',
    'Para pensar: ¿dónde está presente {0} en tu semana y dónde falta?', 'Mis valores', 'Cambiar el orden', 'Empezar de nuevo',
  ])
  const pag = leer('src/pages/Valores.tsx')
  for (const m of pag.matchAll(/Esto no es un test psicológico[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  for (const m of pag.matchAll(/Elige entre 5 y 10 valores[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  for (const m of pag.matchAll(/Entre tus cinco valores[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de los valores, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const p = C.PAGINAS['/valores']
  ok(!!p && (p.titulo + ' · Semitua').length <= 70 && p.descripcion.length >= 80 && p.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', p ? String((p.titulo + ' · Semitua').length) : 'sin entrada')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Valores')") && app.includes('path="/valores"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'valores', foto: '\/fotos\/valores\.webp'.*ruta: '\/valores', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/valores.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'underroot'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/valores"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/valores</loc>'), 'public/sitemap.xml incluye /valores')
  const modulo = leer('src/lib/valores.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const paginaTsx = leer('src/pages/Valores.tsx')
  ok(!/llamarGemini|fetch\(/.test(paginaTsx), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(paginaTsx) && !/'es-ES'/.test(paginaTsx), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/localStorage/.test(paginaTsx) && !/supabase/i.test(paginaTsx), 'Las respuestas solo se guardan en el dispositivo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
