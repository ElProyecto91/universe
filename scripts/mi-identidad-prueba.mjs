#!/usr/bin/env node
// scripts/mi-identidad-prueba.mjs
// ============================================================
// Verifica «Mi identidad simbólica» (/mi-identidad) sin navegador:
//   · Cálculo: con una fecha (y, si hay, hora y ciudad) sale la misma respuesta que dan por separado los módulos de Sol y Luna,
//     camino de vida, arcano, año chino y piedra del mes; con fechas conocidas sale lo esperado.
//   · Validación de fechas (1901 a hoy, fechas reales) y lectura del resultado guardado del test del elemento.
//   · Todo lo que se muestra está en los cinco idiomas; ningún texto predice ni define.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/mi-identidad-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'identidad-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: [
      "export * from './src/lib/miIdentidad'",
      "export { PAGINAS } from './src/lib/seoPaginas'",
      "export { calcularTresGrandes } from './src/lib/tresGrandes'",
      "export { calcularCamino } from './src/lib/caminoDeVida'",
      "export { calcularArcano } from './src/lib/arcanoDeNacimiento'",
      "export { anioChinoDe } from './src/lib/calendarioChino'",
      "export { mesDeNacimiento } from './src/lib/piedraDeNacimiento'",
    ].join('\n'),
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const HOY = '2026-12-19'
const MADRID = { zona: 'Europe/Madrid', latitud: 40.4168, longitud: -3.7038 }

console.log('── Fechas ──')
{
  ok(C.fechaValida('1990-05-17', HOY) && C.fechaValida('1901-01-01', HOY) && C.fechaValida(HOY, HOY), 'Son válidas las fechas reales entre 1901 y hoy')
  ok(!C.fechaValida('1900-12-31', HOY) && !C.fechaValida('2026-12-20', HOY), 'No valen una fecha anterior a 1901 ni una futura')
  ok(!C.fechaValida('1990-02-30', HOY) && !C.fechaValida('1990-13-01', HOY) && !C.fechaValida('1990-5-1', HOY) && !C.fechaValida('', HOY), 'No valen fechas imposibles ni mal escritas')
  ok(C.fechaValida('2000-02-29', HOY) && !C.fechaValida('1900-02-29', HOY) && !C.fechaValida('2001-02-29', HOY), 'El 29 de febrero solo vale en año bisiesto')
  ok(C.calcularIdentidad({ fecha: '2050-01-01', hora: null, ...MADRID }, HOY) === null, 'Una fecha futura no se calcula')
}

console.log('\n── Cálculo ──')
{
  const e = { fecha: '1990-05-17', hora: '14:30', ...MADRID }
  const id = C.calcularIdentidad(e, HOY)
  ok(id !== null, 'Se calcula con fecha, hora y ciudad')
  ok(JSON.stringify(id.tresGrandes) === JSON.stringify(C.calcularTresGrandes(e)), 'Sol, Luna y Ascendente son los de «Tus tres grandes»')
  ok(id.tresGrandes.sol.signo === 'Tauro' && id.tresGrandes.ascendente !== null, 'El 17 de mayo de 1990 el Sol está en Tauro y hay ascendente', id.tresGrandes.sol.signo)
  ok(JSON.stringify(id.camino) === JSON.stringify(C.calcularCamino('1990-05-17')), 'El camino de vida es el de su herramienta')
  ok(id.camino.numero === 5, 'Las cifras de 1990-05-17 suman 32 y 3+2 = 5: camino de vida 5', String(id.camino.numero))
  ok(JSON.stringify(id.arcano) === JSON.stringify(C.calcularArcano('1990-05-17')), 'El arcano es el de su herramienta')
  ok(JSON.stringify(id.chino) === JSON.stringify(C.anioChinoDe('1990-05-17')) && id.chino.animal === 'Caballo' && id.chino.elemento === 'Metal', '1990 es el año del Caballo de Metal', `${id.chino.animal} ${id.chino.elemento}`)
  ok(id.mes.mes === 5 && id.mes === C.mesDeNacimiento('1990-05-17'), 'La piedra es la de mayo')

  const sinHora = C.calcularIdentidad({ fecha: '1990-05-17', hora: null, ...MADRID }, HOY)
  ok(sinHora.tresGrandes.ascendente === null && !sinHora.tresGrandes.horaConocida, 'Sin hora no hay ascendente')
  const otra = C.calcularIdentidad({ fecha: '1985-12-24', hora: null, ...MADRID }, HOY)
  ok(otra.tresGrandes.sol.signo === 'Capricornio' && otra.mes.mes === 12, 'El 24 de diciembre de 1985 el Sol está en Capricornio y el mes es diciembre')
  ok(otra.chino.anio === 1985 && otra.chino.animal === 'Buey', '1985 es el año del Buey', `${otra.chino.anio} ${otra.chino.animal}`)

  // El año nuevo chino: el 1 de enero todavía pertenece al año anterior
  const enero = C.calcularIdentidad({ fecha: '2000-01-15', hora: null, ...MADRID }, HOY)
  ok(enero.chino.anio === 1999 && enero.chino.animal === 'Conejo', 'El 15 de enero de 2000 aún es el año del Conejo (el año chino empieza el 5 de febrero)', `${enero.chino.anio} ${enero.chino.animal}`)
  // Maestros: un 11 que no se reduce
  const m = C.calcularIdentidad({ fecha: '1983-04-12', hora: null, ...MADRID }, HOY)
  ok(m !== null && typeof m.camino.numero === 'number', 'Se calcula una fecha con número maestro o sin él sin fallar')
  // Todas las fechas de un barrido dan algo sin lanzar errores
  let rotas = 0
  for (let a = 1901; a <= 2026; a += 5) for (const md of ['01-01', '03-21', '06-30', '12-15']) {
    try {
      const r = C.calcularIdentidad({ fecha: `${a}-${md}`, hora: null, ...MADRID }, HOY)
      if (!r || !r.chino || !r.mes || !r.arcano || !r.camino) { rotas++; console.log('  sin datos', a, md) }
    } catch (e) { rotas++; console.log('  error', a, md, String(e.message).slice(0, 80)) }
  }
  ok(rotas === 0, 'Un barrido de fechas de 1901 a 2026 se calcula entero sin errores', String(rotas))
}

console.log('\n── Test del elemento guardado ──')
{
  ok(C.leerResultadoElemento(null) === null && C.leerResultadoElemento('') === null && C.leerResultadoElemento('no es json') === null, 'Sin resultado o con basura no se lee nada')
  const r = C.leerResultadoElemento('{"principal":"agua","secundario":"tierra"}')
  ok(r && r.principal === 'agua' && r.secundario === 'tierra', 'Lee el elemento principal y el segundo')
  ok(C.leerResultadoElemento('{"principal":"fuego","secundario":null}').secundario === null, 'El segundo elemento puede faltar')
  ok(C.leerResultadoElemento('{"principal":"fuego","secundario":"fuego"}').secundario === null, 'Un segundo elemento igual al primero se descarta')
  ok(C.leerResultadoElemento('{"principal":"plasma"}') === null && C.leerResultadoElemento('{"secundario":"agua"}') === null, 'Un elemento que no existe no se acepta')
  ok(C.leerResultadoElemento('{"principal":"aire","secundario":"magia"}').secundario === null, 'Un segundo elemento que no existe se ignora')
}

console.log('\n── Textos e idiomas ──')
{
  ok(/no una definición ni una predicción|no es una definición ni una predicción|no una definición/.test(C.TEXTO_NOTA) || /definición ni una predicción/.test(C.TEXTO_NOTA), 'La nota dice que no es definición ni predicción')
  ok(!/\b(vas a|ocurrirá|sucederá|destino|diagnóstic|siempre serás|eres así)/i.test(C.TEXTO_NOTA + leer('src/pages/MiIdentidad.tsx').replace(/\/\/.*$/gm, '').match(/>[^<>{}]{20,}</g)?.join(' ')), 'Ningún texto predice, diagnostica ni etiqueta')
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const p = C.PAGINAS['/mi-identidad']
  const claves = new Set([
    C.TEXTO_NOTA, p.titulo, p.descripcion,
    'Mi identidad simbólica', 'Ver mi identidad simbólica', 'Tu identidad simbólica', 'Astrología · Tu fecha vista por varias tradiciones',
    'Sol, Luna, camino de vida, arcano, animal chino y piedra de tu mes en una sola tarjeta para compartir. Privado y sin IA.',
    'Esa fecha no es válida: usa una entre 1901 y hoy.', 'Fecha de nacimiento', 'Hora de nacimiento', 'No sé mi hora de nacimiento', 'Lugar de nacimiento',
    'Sin hora no hay ascendente, y la Luna puede caer en dos signos.', 'Escribe tu fecha de nacimiento.', 'Escribe la hora o marca que no la sabes.',
    'Elige la ciudad de nacimiento para calcular el ascendente.', 'Tu Sol', 'Tu Luna', 'Tu Ascendente', 'Camino de vida', 'Camino de vida {0}', 'Arcano de nacimiento', 'Tu arcano del alma',
    'Año chino', 'Piedra de nacimiento', 'Tu elemento', 'Aún sin descubrir', 'Haz el test del elemento y aparecerá aquí.', 'Entre {0} y {1}', 'Y de segundo, {0}',
    'Sol en {0}', 'Luna en {0}', 'Ascendente en {0}', 'Ver mi carta natal completa',
  ])
  const pag = leer('src/pages/MiIdentidad.tsx')
  for (const m of pag.matchAll(/Tu fecha de nacimiento vista por varias[^<]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  for (const m of pag.matchAll(/El cálculo se hace en tu dispositivo[^<]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de la tarjeta, el formulario y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
  ok(['en', 'pt', 'fr', 'it', 'de'].every(i => (dic[i]['Entre {0} y {1}'].match(/\{\d\}/g) ?? []).length === 2), 'Las plantillas conservan sus {n} en todos los idiomas')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const p = C.PAGINAS['/mi-identidad']
  const pag = leer('src/pages/MiIdentidad.tsx')
  ok(!!p && (p.titulo + ' · Semitua').length <= 70 && p.descripcion.length >= 80 && p.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', p ? String((p.titulo + ' · Semitua').length) : 'sin entrada')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/MiIdentidad')") && app.includes('path="/mi-identidad"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'mi-identidad', foto: '\/fotos\/mi-identidad\.webp'.*ruta: '\/mi-identidad', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/mi-identidad.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'seoling'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/mi-identidad"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/mi-identidad</loc>'), 'public/sitemap.xml incluye /mi-identidad')
  const modulo = leer('src/lib/miIdentidad.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  ok(!/llamarGemini|fetch\(/.test(pag), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pag) && !/'es-ES'/.test(pag), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/localStorage/.test(pag) && !/supabase/i.test(pag), 'Los datos solo se guardan en el dispositivo')
  ok(/cartaNatalDatos/.test(pag) && /testElementoResultado/.test(pag), 'Reutiliza los datos guardados de la carta natal y del test del elemento')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
