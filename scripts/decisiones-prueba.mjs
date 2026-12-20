#!/usr/bin/env node
// scripts/decisiones-prueba.mjs
// ============================================================
// Verifica el «Laboratorio de decisiones» (/laboratorio-de-decisiones) sin navegador:
//   · Cálculo: suma ponderada sobre 100 comprobada a mano, ranking, claridad (clara, ajustada o empate) y criterios que inclinan la balanza.
//   · Propiedades (con datos al azar y semilla fija): los totales están entre 0 y 100, subir una nota nunca baja a esa opción, el ranking
//     es una permutación y cambiar el orden de las opciones no cambia sus totales.
//   · Validación: de 2 a 4 opciones distintas (sin tildes ni mayúsculas), de 2 a 6 criterios con peso de 1 a 5, notas de 1 a 5.
//   · Lo guardado en el navegador se lee con tolerancia (JSON roto, tipos raros, textos largos).
//   · Todo lo que se muestra está en los cinco idiomas; ningún texto predice ni decide por la persona.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/decisiones-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'decisiones-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/decisiones'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const dec = (opciones, criterios, notas, pregunta = 'x') => ({ pregunta, opciones, criterios: criterios.map(([nombre, peso]) => ({ nombre, peso })), notas })

console.log('── Cálculo ──')
{
  const d = dec(['A', 'B'], [['Dinero', 5], ['Tiempo', 1]], [[5, 1], [2, 5]])
  ok(JSON.stringify(C.totales(d)) === '[87,50]', 'Suma ponderada comprobada a mano: (5·5+1·1)/30=87 y (5·2+1·5)/30=50', JSON.stringify(C.totales(d)))
  ok(JSON.stringify(C.ranking(d)) === '[0,1]', 'El ranking pone primero la de más puntos')
  const cl = C.claridad(d)
  ok(cl.tipo === 'clara' && cl.diferencia === 37, 'Diferencia de 37 puntos: resultado claro', JSON.stringify(cl))
  ok(JSON.stringify(C.criteriosDecisivos(d)) === '[0]', 'Quitar «Dinero» cambia quién va primera; quitar «Tiempo» no', JSON.stringify(C.criteriosDecisivos(d)))
  ok(JSON.stringify(C.ventajasDe(d, 0, 1)) === '[0]', 'Ventaja clara solo donde la nota es al menos 2 puntos mayor')
  const aportes = C.aportes(d, 0)
  ok(aportes.length === 2 && aportes[0].puntos === 83 && aportes[1].puntos === 3, 'Los aportes por criterio suman la nota total (83+3 ≈ 87)', JSON.stringify(aportes))

  const e = dec(['A', 'B'], [['Dinero', 3], ['Tiempo', 3]], [[4, 2], [4, 2]])
  ok(C.claridad(e).tipo === 'empate' && C.primeras(e).length === 2, 'Mismas notas: empate y las dos van primeras')
  ok(JSON.stringify(C.ranking(e)) === '[0,1]', 'En un empate se respeta el orden escrito')

  const aj = dec(['A', 'B'], [['x', 3], ['y', 3], ['z', 3]], [[4, 3, 3], [3, 3, 3]])
  ok(C.claridad(aj).tipo === 'ajustada' && C.claridad(aj).diferencia === 7, 'Diferencia de 7 puntos (menos de 10): resultado ajustado', JSON.stringify(C.claridad(aj)))
  ok(C.claridad(dec(['A', 'B'], [['x', 3], ['y', 3]], [[4, 3], [3, 3]])).tipo === 'clara', 'Con 10 puntos justos ya es un resultado claro')

  const t3 = dec(['A', 'B', 'C'], [['x', 1], ['y', 1]], [[5, 5], [1, 1], [3, 3]])
  ok(JSON.stringify(C.totales(t3)) === '[100,20,60]' && JSON.stringify(C.ranking(t3)) === '[0,2,1]', 'Con tres opciones: 100, 20 y 60 → orden A, C, B')
  ok(C.totales(dec(['A', 'B'], [], [[], []])).every(x => x === 0), 'Sin criterios no hay puntos (ni divisiones por cero)')
}

console.log('\n── Propiedades con datos al azar ──')
{
  let semilla = 20261220
  const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296 }
  const ent = (a, b) => a + Math.floor(azar() * (b - a + 1))
  let rango = 0, monotonia = 0, permutacion = 0, orden = 0, total = 0
  for (let k = 0; k < 400; k++) {
    const no = ent(2, 4), nc = ent(2, 6)
    const d = dec(Array.from({ length: no }, (_, i) => 'O' + i), Array.from({ length: nc }, (_, j) => ['C' + j, ent(1, 5)]), Array.from({ length: no }, () => Array.from({ length: nc }, () => ent(1, 5))))
    total++
    const t = C.totales(d)
    if (t.every(x => x >= 0 && x <= 100)) rango++
    // subir una nota (si no es ya 5) nunca baja los puntos de esa opción
    const i = ent(0, no - 1), j = ent(0, nc - 1)
    if (d.notas[i][j] < 5) {
      const d2 = { ...d, notas: d.notas.map((f, a) => f.map((n, b) => (a === i && b === j ? n + 1 : n))) }
      if (C.totales(d2)[i] >= t[i]) monotonia++
    } else monotonia++
    const r = C.ranking(d)
    if ([...r].sort().join() === Array.from({ length: no }, (_, x) => x).join()) permutacion++
    // invertir el orden de las opciones: cada una conserva sus puntos
    const inv = { ...d, opciones: [...d.opciones].reverse(), notas: [...d.notas].reverse() }
    if (JSON.stringify(C.totales(inv)) === JSON.stringify([...t].reverse())) orden++
  }
  ok(rango === total, 'Los totales siempre están entre 0 y 100', `${rango}/${total}`)
  ok(monotonia === total, 'Subir una nota nunca baja los puntos de esa opción', `${monotonia}/${total}`)
  ok(permutacion === total, 'El ranking es una permutación de las opciones', `${permutacion}/${total}`)
  ok(orden === total, 'Cambiar el orden en que se escriben las opciones no cambia sus puntos', `${orden}/${total}`)
}

console.log('\n── Validación ──')
{
  ok(C.opcionesValidas(['Madrid', 'Lisboa']) && C.opcionesValidas(['a', 'b', 'c', 'd']), 'De 2 a 4 opciones son válidas')
  ok(!C.opcionesValidas(['Madrid']) && !C.opcionesValidas(['a', 'b', 'c', 'd', 'e']), 'Menos de 2 o más de 4 no valen')
  ok(!C.opcionesValidas(['Málaga', 'malaga']), 'Dos opciones iguales sin tildes ni mayúsculas no valen')
  ok(C.opcionesValidas(['a', 'b', '   ']) && !C.opcionesValidas(['a', '  ', '']), 'Las opciones en blanco no cuentan')
  ok(C.criteriosValidos([{ nombre: 'a', peso: 1 }, { nombre: 'b', peso: 5 }]), 'Dos criterios con peso de 1 a 5 son válidos')
  ok(!C.criteriosValidos([{ nombre: 'a', peso: 0 }, { nombre: 'b', peso: 3 }]) && !C.criteriosValidos([{ nombre: 'a', peso: 6 }, { nombre: 'b', peso: 3 }]) && !C.criteriosValidos([{ nombre: 'a', peso: 2.5 }, { nombre: 'b', peso: 3 }]), 'Pesos fuera de 1 a 5 o con decimales no valen')
  ok(!C.criteriosValidos([{ nombre: 'a', peso: 3 }]) && !C.criteriosValidos([{ nombre: 'A', peso: 3 }, { nombre: 'á', peso: 3 }, { nombre: 'a', peso: 3 }]), 'Un solo criterio o criterios repetidos no valen')
  let c = []
  for (const n of ['Dinero', 'dinero ', 'Salud', 'Familia', 'Tiempo', 'Ilusión', 'Calma', 'Extra']) c = C.agregarCriterio(c, n)
  ok(c.length === 6 && c.every(x => x.peso === 3) && c[0].nombre === 'Dinero', 'agregarCriterio: tope de 6, sin repetidos y con peso inicial 3', c.map(x => x.nombre).join())
  ok(C.agregarCriterio([], '   ').length === 0 && C.agregarCriterio([], 'x'.repeat(200))[0].nombre.length === C.MAX_TEXTO, 'Un criterio vacío no se añade y uno largo se recorta')
  ok(C.quitarCriterio(c, 0).length === 5 && C.quitarCriterio(c, 0)[0].nombre === 'Salud', 'quitarCriterio quita el que toca')
  const base = dec(['A', 'B'], [['x', 3], ['y', 3]], [[1], []])
  const aj = C.ajustarNotas(base)
  ok(aj.notas.length === 2 && aj.notas.every(f => f.length === 2) && aj.notas[0][0] === 1 && aj.notas[0][1] === 0, 'ajustarNotas deja la matriz de la forma justa y conserva lo puntuado')
  ok(!C.notasCompletas(aj) && C.notasCompletas(dec(['A', 'B'], [['x', 3], ['y', 3]], [[1, 2], [3, 4]])), 'notasCompletas exige todas las casillas de 1 a 5')
  ok(!C.notasCompletas(dec(['A', 'B'], [['x', 3]], [[1], [6]])), 'Una nota de 6 no vale')
  ok(C.decisionCompleta(dec(['A', 'B'], [['x', 3], ['y', 3]], [[1, 2], [3, 4]])) && !C.decisionCompleta(C.decisionVacia()), 'decisionCompleta')
}

console.log('\n── Lo guardado en el navegador ──')
{
  const d = dec(['Madrid', 'Lisboa'], [['Dinero', 4], ['Ilusión', 5]], [[3, 4], [5, 2]], 'Dónde vivir')
  const ida = C.leerDecision(C.serializarDecision(d))
  ok(JSON.stringify(ida) === JSON.stringify(d), 'Guardar y leer devuelve lo mismo')
  ok(C.leerDecision(null) === null && C.leerDecision('{no es json') === null && C.leerDecision('{"a":1}') === null && C.leerDecision('[]') === null, 'JSON roto o con otra forma da null')
  const raro = C.leerDecision(JSON.stringify({ pregunta: 5, opciones: ['a', 'b', 'c', 'd', 'e', 'f'], criterios: [{ nombre: 'x', peso: 99 }, { nombre: '', peso: 2 }, 7], notas: [[9, 'z', -1], 'no', null] }))
  ok(raro !== null && raro.opciones.length === 4 && raro.pregunta === '' && raro.criterios.length === 1 && raro.criterios[0].peso === 3, 'Datos raros se limpian: 4 opciones como mucho, peso fuera de rango pasa a 3, criterios en blanco se descartan')
  ok(raro.notas.length === 4 && raro.notas.every(f => f.length === 1 && f[0] === 0), 'Las notas inválidas pasan a 0 (sin puntuar) y la matriz tiene la forma justa')
  const largo = C.leerDecision(JSON.stringify({ pregunta: 'p'.repeat(500), opciones: ['o'.repeat(500), 'b'], criterios: [], notas: [] }))
  ok(largo.pregunta.length === C.MAX_PREGUNTA && largo.opciones[0].length === C.MAX_TEXTO, 'Los textos largos se recortan')
  ok(C.leerDecision(JSON.stringify({ pregunta: '', opciones: ['solo una'], criterios: [], notas: [] })) === null, 'Con menos de 2 opciones guardadas no se recupera nada')
  ok(C.CLAVE_DECISION === 'semitua_decision', 'La clave de almacenamiento es semitua_decision')
}

console.log('\n── Textos y reglas ──')
{
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|te traicionar|tendrás|acertar[áa]s|te irá bien|garantiza|seguro que)/i
  const todos = [C.TEXTO_NOTA, ...C.CRITERIOS_SUGERIDOS, ...C.NIVELES_PESO, ...C.NIVELES_NOTA].join(' ') + leer('src/pages/Decisiones.tsx').replace(/\/\/.*$/gm, '')
  ok(!PREDICCION.test(todos), 'Ningún texto predice ni promete resultados')
  ok(/no decide por ti ni dice qué saldrá bien/.test(C.TEXTO_NOTA) && /profesional/.test(C.TEXTO_NOTA), 'La nota avisa de que no decide por la persona y remite a un profesional en decisiones de salud, dinero o ley')
  ok(C.CRITERIOS_SUGERIDOS.length === 10 && new Set(C.CRITERIOS_SUGERIDOS).size === 10, 'Hay 10 criterios sugeridos distintos')
  ok(C.NIVELES_PESO.length === 5 && C.NIVELES_NOTA.length === 5, 'Cinco niveles de peso y cinco de nota')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([C.TEXTO_NOTA, ...C.CRITERIOS_SUGERIDOS, ...C.NIVELES_PESO, ...C.NIVELES_NOTA, 'Laboratorio de decisiones'])
  const pag = leer('src/pages/Decisiones.tsx').replace(/\/\/.*$/gm, '')
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  // Texto de JSX: empieza en mayúscula (o ¿ ¡) y no parece código
  for (const m of pag.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
  for (const m of pag.matchAll(/(?:placeholder|titulo|aria-label)="([^"]+)"/g)) claves.add(limpio(m[1]))
  for (const m of pag.matchAll(/\bt\('([^']+)'/g)) claves.add(m[1])
  for (const m of pag.matchAll(/\{\s*'([^']+)'\s*\}/g)) claves.add(m[1])
  for (const m of pag.matchAll(/>\s*\{\s*t\('([^']+)'/g)) claves.add(m[1])
  for (const f of ['seoPaginas']) {
    const s = C.PAGINAS['/laboratorio-de-decisiones']
    claves.add(s.titulo); claves.add(s.descripcion)
  }
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 50)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de la pantalla, los niveles, los criterios y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const s = C.PAGINAS['/laboratorio-de-decisiones']
  ok(!!s && (s.titulo + ' · Semitua').length <= 70 && s.descripcion.length >= 80 && s.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', s ? String((s.titulo + ' · Semitua').length) : '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Decisiones')") && app.includes('path="/laboratorio-de-decisiones"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'laboratorio-de-decisiones', foto: '\/fotos\/laboratorio-de-decisiones\.webp'.*ruta: '\/laboratorio-de-decisiones', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/laboratorio-de-decisiones.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'jessiemaxwellphotography'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/laboratorio-de-decisiones"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/laboratorio-de-decisiones</loc>'), 'public/sitemap.xml incluye la página')
  const modulo = leer('src/lib/decisiones.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/Decisiones.tsx')
  ok(!/llamarGemini|fetch\(|cacheable/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
