#!/usr/bin/env node
// scripts/rezados-prueba.mjs
// ============================================================
// Verifica «Rezados canarios» (/rezados-canarios) sin navegador:
//   · Datos: rezados con id único, grupo, isla y fuente válidos; solo las palabras del rezado (sin indicaciones entre paréntesis ni curas).
//   · Seguridad: el aviso dice que no es medicina y remite a un profesional; ningún texto de la interfaz promete curar.
//   · Los rezados no se traducen (translate="no"); todo lo demás que se muestra está en los cinco idiomas.
//   · Búsqueda, agrupación, SEO, sitemap, Tradiciones (foto y GRATIS), crédito, ruta lazy y módulo puro (sin IA ni red).
// Uso: node scripts/rezados-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'rezados-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/rezados'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const R = C.REZADOS
const grupos = C.GRUPOS.map(g => g.id)

console.log('── Datos ──')
ok(R.length >= 50, 'Hay al menos 50 rezados', String(R.length))
ok(new Set(R.map(r => r.id)).size === R.length, 'Los id son únicos')
ok(new Set(R.map(r => r.texto)).size === R.length, 'No hay rezados repetidos')
ok(R.every(r => grupos.includes(r.grupo)), 'Grupo válido')
ok(grupos.every(g => R.some(r => r.grupo === g)), 'Ningún grupo está vacío')
ok(R.every(r => C.USOS[r.para]), 'Cada rezado dice para qué se rezaba', R.filter(r => !C.USOS[r.para]).map(r => r.id).join(', '))
ok(Object.keys(C.USOS).every(k => R.some(r => r.para === k)), 'No sobra ningún uso')
ok(Object.values(C.USOS).every(t => /rezaba/.test(t)), 'El uso se cuenta en pasado')
ok(C.REGIONES.every(x => R.some(r => C.regionDe(r) === x.id)), 'Ninguna región está vacía')
ok(C.REGIONES.every(x => C.HISTORIA[x.id]?.length >= 2) && C.ENSALMO.length >= 2, 'Cada región cuenta su historia')
ok(!/Godoy/.test(JSON.stringify([C.HISTORIA, C.ENSALMO])), 'La historia no nombra a quien se pidió quitar')
ok(R.every(r => C.REGIONES.some(x => x.id === C.regionDe(r))), 'Región válida')
ok(R.every(r => (C.regionDe(r) === 'canarias') === Boolean(r.isla)), 'Solo los de Canarias llevan isla')
ok(R.every(r => C.DETALLES[r.para]) && Object.keys(C.DETALLES).every(k => C.USOS[k]), 'Cada uso tiene su explicación larga')
ok([...C.CON_MEDICO].every(k => C.USOS[k]), 'Los usos que remiten al médico existen')
ok(C.MALES.every(([n]) => R.some(r => C.malesQueNombra(r).includes(n))), 'Ningún mal de la lista sobra')
ok(R.every(r => C.malesQueNombra(r).every(n => C.MALES.find(m => m[0] === n)[1].test(r.texto))), 'Solo se listan males que las palabras nombran')
ok(!C.MALES.some(([n]) => /cáncer|gangrena/.test(n)), 'No se destacan cáncer ni gangrena')
ok(Object.values(C.DETALLES).every(t => !/\b(orín|orina|emplasto|ungüento|cataplasma|infusión|unto|manteca|moralillo|ortiga|malva)\b/i.test(t)), 'La explicación no arrastra remedios')
ok(R.every(r => ['cancionero', 'haria', 'casariego', 'llano', 'rodriguez', 'vasconcellos', 'laval', 'carmichael', 'wilde'].includes(r.fuente)), 'Cada rezado tiene anotada su procedencia')
ok(R.every(r => !r.despues || C.DESPUES[r.despues]), 'Las indicaciones finales existen')
ok(R.every(r => !r.nota || C.NOTAS[r.nota]), 'Las notas existen')
ok(R.every(r => r.texto.length > 25 && r.texto === r.texto.trim()), 'Cada rezado tiene texto')

console.log('── Solo los rezados, sin curas ──')
{
  const restos = R.filter(r => /\(\s*(Se |Los |Las |En |Al |Mientras)|\d\s*\.|REZADOS|CURA\b|MÁS rezados/.test(r.texto))
  ok(restos.length === 0, 'No quedan indicaciones, numeración ni cabeceras de la fuente', restos.map(r => r.id).join(', '))
  const remedios = R.filter(r => /\b(orín|orina|beleño|alcanfor|emplasto|ungüento|cataplasma|jarabe|infusión|gotas de|se da a tomar|se le dará)\b/i.test(r.texto))
  ok(remedios.length === 0, 'Ningún rezado arrastra un remedio', remedios.map(r => r.id).join(', '))
}

console.log('── Seguridad ──')
ok(/no medicina/.test(C.TEXTO_AVISO) && /profesional sanitario/.test(C.TEXTO_AVISO), 'El aviso dice que no es medicina y remite a un profesional')
{
  const interfaz = [C.TEXTO_AVISO, ...Object.values(C.DESPUES), ...Object.values(C.NOTAS), ...Object.values(C.USOS), ...Object.values(C.DETALLES), C.TEXTO_MEDICO, ...C.GRUPOS.map(g => g.nombre)]
  ok(!interfaz.some(t => /\b(cura|curan|curará|sana|sanará|trata|previene|alivia|garantiza|protege de)\b/i.test(t)), 'La interfaz no promete curar ni proteger')
}

console.log('── Búsqueda ──')
ok(C.buscar('').length === R.length, 'Sin consulta salen todos')
ok(C.buscar('jesus belen').length >= 0 && C.buscar('belén').length === C.buscar('BELEN').length && C.buscar('belen').length > 5, 'Busca sin tildes ni mayúsculas')
ok(C.buscar('susto').some(r => r.para === 'susto') && C.buscar('fiebre').some(r => r.para === 'fiebre'), 'Encuentra por el uso')
ok(C.buscar('mal de ojo').some(r => r.grupo === 'mal-de-ojo'), 'Encuentra por el nombre del grupo')
ok(C.buscar('chile').length === R.filter(r => r.region === 'chile').length, 'Encuentra por la región')
ok(C.buscar('zzzz').length === 0, 'Lo que no existe no devuelve nada')
ok(C.agrupados(R).map(g => g.id).join() === grupos.join(), 'Agrupa en el orden fijado')
ok(R.every(r => C.comienzo(r).length <= 62), 'El comienzo de cada rezado cabe en la lista')

console.log('── Idiomas ──')
{
  const pagina = C.PAGINAS[C.RUTA_REZADOS]
  const visibles = [C.TEXTO_AVISO, ...Object.values(C.DESPUES), ...Object.values(C.NOTAS), ...Object.values(C.USOS), ...C.GRUPOS.map(g => g.nombre),
    ...Object.values(C.DETALLES), C.TEXTO_MEDICO, ...C.MALES.map(m => m[0]), ...C.REGIONES.flatMap(x => [x.nombre, x.nota]), ...C.ENSALMO, ...Object.values(C.HISTORIA).flat(), 'Qué es un ensalmo', 'Historia y origen', 'Región', 'Para qué se rezaba', 'Sus palabras nombran:',
    pagina.titulo, pagina.descripcion, 'Rezados y ensalmos', 'Copiar el rezado', 'Rezado copiado', 'Busca por palabra o por mal']
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
    const dic = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
    const faltan = visibles.filter(t => !(t in dic))
    ok(faltan.length === 0, `Traducido a «${idioma}»`, faltan.slice(0, 3).join(' | '))
  }
  const pantalla = leer('src/pages/Rezados.tsx')
  ok((pantalla.match(/translate="no" lang=\{region\.lengua\}/g) ?? []).length >= 2, 'El texto del rezado no se traduce')
}

console.log('── Integración ──')
ok(C.PAGINAS['/rezados-canarios'] !== undefined, 'Tiene título y descripción para buscadores')
ok(leer('public/sitemap.xml').includes('/rezados-canarios'), 'Está en el sitemap')
ok(/\{ id: 'rezados-canarios', foto: '\/fotos\/rezados-pintaderas\.webp'.*ruta: '\/rezados-canarios', etiqueta: 'GRATIS' \}/.test(leer('src/pages/Tradiciones.tsx')), 'Tiene tarjeta GRATIS con foto en Tradiciones')
ok(fs.existsSync(path.join(RAIZ, 'public/fotos/rezados-pintaderas.webp')), 'La foto existe')
ok(!/r\.isla\}|fuente\.|FUENTES/.test(leer('src/pages/Rezados.tsx')), 'Los rezados no muestran isla ni fuente')
ok(!/ISLAS|Todas las islas/.test(leer('src/pages/Rezados.tsx')), 'No hay filtro por isla')
ok(/const Rezados = cargaPerezosa\(\(\) => import\('\.\/pages\/Rezados'\)\)/.test(leer('src/App.tsx')), 'La página se carga de forma perezosa')
ok(!/fetch\(|supabase|llamarGemini|from 'react'/.test(leer('src/lib/rezados.ts')), 'El módulo es puro: sin IA, sin red y sin React')

console.log('── Una página y una imagen por región ──')
{
  const fotos = C.REGIONES.map(x => C.IMAGENES[x.id]?.foto)
  ok(fotos.every(f => f && fs.existsSync(path.join(RAIZ, 'public', f))), 'Cada región tiene su imagen', fotos.join(', '))
  const huellas = fotos.map(f => fs.readFileSync(path.join(RAIZ, 'public', f)).toString('base64'))
  ok(new Set(huellas).size === C.REGIONES.length, 'No hay dos regiones con la misma imagen')
  const ajenas = C.REGIONES.filter(x => C.IMAGENES[x.id].foto.startsWith('/rezados/'))
  ok(ajenas.every(x => { const c = C.IMAGENES[x.id].credito; const commons = c?.pagina.startsWith('https://commons.wikimedia.org/wiki/File:') && /^(CC|Dominio)/.test(c.licencia) && c.licurl
    const nasa = c?.pagina.startsWith('https://worldview.earthdata.nasa.gov/') && c.licencia === 'Dominio público'
    return c && c.autor && (commons || nasa) }), 'Cada fotografía ajena lleva autor, licencia y enlace')
  const sitemap = leer('public/sitemap.xml')
  ok(C.REGIONES.every(x => sitemap.includes(`${C.rutaDeRegion(x.id)}</loc>`)), 'Cada región está en el sitemap')
  ok(C.rutasRezados().length === C.REGIONES.length && leer('src/lib/rutasDinamicas.ts').includes('rutasRezados()'), 'Cada región tiene título para buscadores')
  ok(C.regionPorSlug('chile')?.id === 'chile' && C.regionPorSlug('marte') === null, 'Una región que no existe no tiene página')
  ok(leer('src/App.tsx').includes('path="/rezados/:region"'), 'La ruta de región existe')
  ok(leer('src/pages/admin/etiquetas.ts').includes('rezados-canarios/'), 'Las páginas de región suman en «Rezados» en el panel')
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
    const dic = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
    const faltan = [...C.rutasRezados().flatMap(r => [r.pagina.titulo, r.pagina.descripcion]), 'Elige una región', '{0} rezados', 'Fotografía adaptada de', 'Créditos de las fotografías'].filter(t => !(t in dic))
    ok(faltan.length === 0, `Las páginas de región, traducidas a «${idioma}»`, faltan.slice(0, 3).join(' | '))
  }
}

console.log('── Cómo se pronuncia ──')
{
  const salida = path.join(carpeta, 'pronunciacion.mjs')
  await build({ entryPoints: [path.join(RAIZ, 'src/lib/pronunciacion.ts')], bundle: true, format: 'esm', outfile: salida, logLevel: 'error' })
  const P = await import(pathToFileURL(salida).href)
  const LEX = JSON.parse(leer('src/lib/pronunciacion-lexico.json'))
  const faltan = []
  for (const r of C.REZADOS) {
    const lengua = { escocia: 'en', irlanda: 'en', portugal: 'pt' }[C.regionDe(r)]
    if (lengua) for (const w of r.texto.match(/\p{L}+(?:[’'-]\p{L}+)*/gu)) if (!LEX[lengua][w.toLocaleLowerCase('es')]) faltan.push(w)
  }
  ok(faltan.length === 0, 'Toda palabra en inglés y en portugués tiene su pronunciación (añádela a pronunciacion-lexico.json)', [...new Set(faltan)].slice(0, 6).join(' '))
  let malas = 0, sin = 0
  for (const r of C.REZADOS) for (const l of ['es', 'en', 'pt', 'fr', 'it', 'de']) {
    const region = C.regionDe(r), g = P.pronunciar(r.texto, region, l)
    if (g === null) { if (P.necesitaGuia(r.texto, region, l)) sin++; continue }
    if (/[ɐ-ʯθðŋæ]|undefined/u.test(g) || g.split('\n').length !== r.texto.split('\n').length) malas++
  }
  ok(sin === 0 && malas === 0, 'Las guías salen con letras corrientes y las mismas líneas que el rezado', `${sin} vacías, ${malas} mal`)
  ok(P.pronunciar('Jesús, Jesús', 'canarias', 'en') === 'kheh-SOOS, kheh-SOOS', 'La jota se escribe «kh» para quien lee en inglés')
  ok(P.pronunciar('Corazón', 'chile', 'en') === 'koh-rah-SOHN' && P.pronunciar('Corazón', 'asturias', 'en') === 'koh-rah-THOHN', 'Seseo en Chile; en Asturias, no')
  ok(P.pronunciar('déxame', 'asturias', 'es') === 'DE-sha-me' && P.pronunciar('Dios', 'canarias', 'es') === null, 'En español solo sale donde hay sonidos ajenos')
  ok(P.pronunciar('God bless', 'escocia', 'en') === null && P.pronunciar('God bless', 'escocia', 'es') === 'god bles', 'Quien ya lee en ese idioma no ve guía')
  ok(leer('src/pages/Rezados.tsx').includes('pronunciar(r.texto'), 'La tarjeta de cada rezado la enseña')
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
    const dic = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
    const textos = ['Cómo se pronuncia', 'Guía aproximada: léela como si fuera tu idioma. La parte en MAYÚSCULAS se dice con más fuerza.', '«rr» es una erre fuerte; «sh» suena como al pedir silencio y «zh», igual pero con voz.']
    ok(textos.every(t => t in dic), `La guía, explicada en «${idioma}»`)
  }
}

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(fallos ? `\n${fallos} FALLOS` : '\nTODO CORRECTO')
process.exit(fallos ? 1 : 0)
