#!/usr/bin/env node
// scripts/geometria-sagrada-prueba.mjs
// ============================================================
// Verifica la «Geometría sagrada» (/geometria-sagrada y /geometria-sagrada/:slug) sin navegador:
//   · Matemática: las figuras planas cumplen lo que dice su ficha (círculos que pasan por el centro del vecino, triángulo equilátero de la
//     vesica piscis, 78 rectas de Metatrón, cuadrados de Fibonacci sin solaparse y arcos que se continúan) y los cinco sólidos tienen los
//     vértices, aristas y caras de siempre, aristas iguales, vértices sobre una esfera y la fórmula de Euler.
//   · Textos: cada ficha separa lo comprobable, la historia y una invitación a pensar; nada promete efectos ni predice.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, rutas dinámicas, sitemap, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy y módulo puro (sin IA ni red).
// Uso: node scripts/geometria-sagrada-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
const cerca = (a, b, tol = 1e-5) => Math.abs(a - b) < tol

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'geometria-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/geometriaSagrada'; export { rutasDinamicas } from './src/lib/rutasDinamicas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const F = C.FIGURAS
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]))

console.log('── Datos ──')
{
  ok(F.length === 10, 'Hay 10 figuras', String(F.length))
  ok(new Set(F.map(f => f.slug)).size === F.length && F.every(f => /^[a-z]+(-[a-z]+)*$/.test(f.slug)), 'Los slug son únicos, en minúsculas y sin tildes')
  ok(C.CATEGORIAS.every(c => F.filter(f => f.categoria === c).length === 5), 'Cinco figuras planas y cinco sólidos platónicos')
  ok(F.every(f => f.icono && f.nombre && f.palabras.split(/,| y /).length >= 3), 'Cada ficha tiene icono, nombre y tres ideas')
  ok(F.every(f => f.matematica.length >= 60 && f.historia.length >= 100 && f.historia.length <= 520), 'Cada ficha tiene su parte comprobable y una historia de 100 a 520 caracteres')
  ok(F.every(f => /^Puede invitarte a /.test(f.reflexion) && f.reflexion.endsWith('.')), 'Cada reflexión empieza con «Puede invitarte a…»')
  ok(new Set(F.map(f => f.historia)).size === F.length && new Set(F.map(f => f.reflexion)).size === F.length, 'No hay textos repetidos entre fichas')
  const FUENTE = /(Euclides|Platón|Timeo|Kepler|Fibonacci|Leonardo|Liber Abaci|mosaicos|rosetones|Abidos|Metatrón|pitagóricos|tradición)/
  ok(F.every(f => FUENTE.test(f.historia)), 'Cada historia cita una fuente, un autor, un lugar o una tradición concretos')
  const PROMESA = /\b(curar|cura a|sanar|sana |sanación|protege a|te protege|atrae a|atraerá|poder (curativo|mágico)|vibración|energía curativa|vas a|ocurrirá|sucederá)/i
  ok(!PROMESA.test(F.map(f => [f.palabras, f.matematica, f.historia, f.reflexion].join(' ')).join(' ')), 'Ningún texto promete efectos, cura ni predice')
  ok(/no curan, no protegen ni atraen nada/.test(C.TEXTO_NOTA) && /matemática/.test(C.TEXTO_NOTA), 'La nota separa lo matemático de lo simbólico y descarta efectos')
  ok(/es una lectura moderna|son de finales del siglo XX|es moderna|es una interpretación posterior/.test(F.map(f => f.historia).join(' ')), 'Las lecturas modernas se distinguen de las fuentes antiguas')
}

console.log('\n── Figuras planas ──')
{
  const semilla = C.construirPlana('semilla-de-la-vida')
  const c = semilla.elementos
  ok(c.length === 7 && c.every(e => e.t === 'c' && e.r === 1), 'Semilla: 7 círculos iguales')
  ok(c.slice(1).every(e => cerca(Math.hypot(e.cx, e.cy), 1)), 'Semilla: los 6 círculos exteriores tienen su centro en el borde del central')
  ok(c.slice(1).every((e, i, a) => cerca(dist([e.cx, e.cy], [a[(i + 1) % 6].cx, a[(i + 1) % 6].cy]), 1)), 'Semilla: los 6 centros forman un hexágono regular de lado igual al radio')

  const flor = C.construirPlana('flor-de-la-vida').elementos
  const cir = flor.filter(e => e.t === 'c' && e.r === 1)
  ok(cir.length === 19 && flor.length === 20 && flor[19].r === 3, 'Flor: 19 círculos iguales y uno mayor que los encierra')
  const vecinos = cir.map(a => cir.filter(b => b !== a && cerca(dist([a.cx, a.cy], [b.cx, b.cy]), 1)).length)
  ok(vecinos[0] === 6 && Math.min(...vecinos) >= 3, 'Flor: cada círculo pasa por el centro de sus vecinos (el central tiene 6)', String(Math.min(...vecinos)))
  ok(cir.every(e => Math.hypot(e.cx, e.cy) <= 2 + 1e-5), 'Flor: ningún centro pasa de dos radios del origen')
  ok(new Set(cir.map(e => `${e.cx},${e.cy}`)).size === 19, 'Flor: no hay círculos repetidos')

  const ves = C.construirPlana('vesica-piscis').elementos
  const [A, B, K] = C.VESICA.A && [C.VESICA.A, C.VESICA.B, C.VESICA.C]
  ok(cerca(dist(A, B), 1) && cerca(dist(A, K), 1) && cerca(dist(B, K), 1), 'Vesica: los dos centros y la punta forman un triángulo equilátero')
  ok(ves[0].r === 1 && ves[1].r === 1 && cerca(dist([ves[0].cx, ves[0].cy], [ves[1].cx, ves[1].cy]), 1), 'Vesica: dos círculos iguales, cada uno pasa por el centro del otro')
  ok(cerca(2 * Math.abs(K[1]) / 1, Math.sqrt(3)), 'Vesica: la altura es √3 veces la anchura (que es 1)')

  const met = C.construirPlana('cubo-de-metatron').elementos
  const circ = met.filter(e => e.t === 'c')
  const rec = met.filter(e => e.t === 'l')
  ok(circ.length === 13 && circ.every(e => e.r === 0.5), 'Metatrón: 13 círculos iguales')
  ok(rec.length === 78 && 78 === (13 * 12) / 2, 'Metatrón: todas las rectas posibles entre 13 centros son 78')
  const cs = C.centrosMetatron()
  ok(cs.slice(1, 7).every(p => cerca(Math.hypot(...p), 1)) && cs.slice(7).every(p => cerca(Math.hypot(...p), 2)), 'Metatrón: seis centros a distancia 1 y seis a distancia 2')
  ok(met.slice(0, 13).every(e => e.t === 'c'), 'Metatrón: primero van los círculos y luego las rectas')

  const cuad = C.cuadradosEspiral()
  ok(cuad.map(q => q.lado).join() === '1,1,2,3,5,8,13,21,34', 'Espiral: los lados son la sucesión de Fibonacci')
  ok(cuad.every(q => cerca(q.x1 - q.x0, q.lado) && cerca(q.y1 - q.y0, q.lado)), 'Espiral: cada cuadrado mide su lado')
  let solapan = 0
  for (let i = 0; i < cuad.length; i++) for (let j = i + 1; j < cuad.length; j++) {
    const a = cuad[i], b = cuad[j]
    if (a.x0 < b.x1 - 1e-9 && b.x0 < a.x1 - 1e-9 && a.y0 < b.y1 - 1e-9 && b.y0 < a.y1 - 1e-9) solapan++
  }
  ok(solapan === 0, 'Espiral: los cuadrados no se solapan')
  const ancho = Math.max(...cuad.map(q => q.x1)) - Math.min(...cuad.map(q => q.x0))
  const alto = Math.max(...cuad.map(q => q.y1)) - Math.min(...cuad.map(q => q.y0))
  ok(cerca(Math.min(ancho, alto), 34) && cerca(Math.max(ancho, alto), 55), 'Espiral: el rectángulo total mide 34 × 55 (dos números de Fibonacci seguidos)', `${ancho}×${alto}`)
  ok(Math.abs(55 / 34 - (1 + Math.sqrt(5)) / 2) < 0.001, 'Espiral: el cociente 55/34 ya coincide con la razón áurea a tres decimales')
  ok(cuad.every(q => cerca(dist(q.centro, q.inicio), q.lado) && cerca(dist(q.centro, q.fin), q.lado)), 'Espiral: cada arco es un cuarto de circunferencia de radio igual al lado')
  ok(cuad.every(q => cerca(dist(q.inicio, q.fin), q.lado * Math.SQRT2)), 'Espiral: los extremos del arco están a un cuarto de vuelta (cuerda de lado × √2)')
  ok(cuad.slice(1).every((q, i) => cerca(q.inicio[0], cuad[i].fin[0]) && cerca(q.inicio[1], cuad[i].fin[1])), 'Espiral: cada arco empieza donde acaba el anterior (la curva es continua)')
  // Tangente continua: el radio de llegada de un arco y el de salida del siguiente son colineales
  const tangentes = cuad.slice(1).every((q, i) => {
    const p = cuad[i]
    const r1 = [p.fin[0] - p.centro[0], p.fin[1] - p.centro[1]]
    const r2 = [q.inicio[0] - q.centro[0], q.inicio[1] - q.centro[1]]
    return cerca(r1[0] * r2[1] - r1[1] * r2[0], 0, 1e-6)
  })
  ok(tangentes, 'Espiral: los arcos se enlazan sin picos (misma tangente en la unión)')
  const esp = C.construirPlana('espiral-aurea')
  ok(esp.elementos.length === 18 && esp.elementos.every(e => e.t === 'p'), 'Espiral: 9 cuadrados y 9 arcos, en orden de construcción')

  for (const f of F.filter(f => f.categoria === 'Figuras planas')) {
    const p = C.construirPlana(f.slug)
    ok(p && p.vista[2] === p.vista[3] && p.elementos.length >= 5, `${f.nombre}: vista cuadrada y elementos para construir paso a paso`, String(p?.elementos.length))
  }
}

console.log('\n── Sólidos platónicos ──')
{
  const ESPERADO = { tetraedro: [4, 6, 4, 3], cubo: [8, 12, 6, 3], octaedro: [6, 12, 8, 4], dodecaedro: [20, 30, 12, 3], icosaedro: [12, 30, 20, 5] }
  for (const [slug, [v, a, c, g]] of Object.entries(ESPERADO)) {
    const s = C.construirSolido(slug)
    const d = C.datosSolido(s)
    ok(d.vertices === v && d.aristas === a && d.caras === c && d.porVertice === g, `${slug}: ${v} vértices, ${a} aristas, ${c} caras y ${g} aristas por vértice`, JSON.stringify(d))
    const largos = s.aristas.map(([i, j]) => dist(s.vertices[i], s.vertices[j]))
    ok(Math.max(...largos) - Math.min(...largos) < 1e-4, `${slug}: todas las aristas miden lo mismo`)
    ok(s.vertices.every(p => cerca(Math.hypot(...p), 1, 1e-4)), `${slug}: todos los vértices están sobre una esfera de radio 1`)
    const grados = s.vertices.map((_, i) => s.aristas.filter(x => x[0] === i || x[1] === i).length)
    ok(grados.every(x => x === g), `${slug}: en cada vértice se juntan ${g} aristas`)
    ok(d.vertices - d.aristas + d.caras === 2, `${slug}: cumple la fórmula de Euler (V − A + C = 2)`)
  }
  const dat = Object.fromEntries(Object.keys(ESPERADO).map(k => [k, C.datosSolido(C.construirSolido(k))]))
  ok(dat.cubo.vertices === dat.octaedro.caras && dat.cubo.caras === dat.octaedro.vertices, 'Cubo y octaedro son duales (vértices y caras se intercambian)')
  ok(dat.dodecaedro.vertices === dat.icosaedro.caras && dat.dodecaedro.caras === dat.icosaedro.vertices, 'Dodecaedro e icosaedro son duales')
  ok(dat.tetraedro.vertices === dat.tetraedro.caras, 'El tetraedro es dual de sí mismo')
  ok(C.construirSolido('flor-de-la-vida') === null && C.construirPlana('cubo') === null, 'Una figura plana no es sólido ni al revés')
  const s = C.construirSolido('cubo')
  const q = C.rotar([1, 0, 0], 0, 0)
  ok(q.every((x, i) => cerca(x, [1, 0, 0][i])), 'Girar 0° deja el punto donde estaba')
  ok(C.girarSolido(s, 0.7, 1.9).every(p => cerca(Math.hypot(...p), Math.hypot(...s.vertices[0]), 1e-4)), 'Girar no cambia la distancia al centro')
  const r = C.rotar([1, 0, 0], 0, Math.PI / 2)
  ok(cerca(r[0], 0) && cerca(r[2], -1), 'Girar 90° alrededor del eje vertical lleva el eje x al eje z')
  ok(C.FIGURAS.filter(f => f.categoria === 'Sólidos platónicos').every(f => C.construirSolido(f.slug)), 'Cada ficha de sólido tiene su modelo')
}

console.log('\n── Búsqueda y fichas ──')
{
  ok(C.buscar('').length === 10 && C.buscar('', 'Figuras planas').length === 5, 'Sin consulta salen todas, o las de una categoría')
  ok(C.buscar('FUEGO').map(f => f.slug).join() === 'tetraedro', 'Se busca por una idea, sin mayúsculas')
  ok(C.buscar('espiral').some(f => f.slug === 'espiral-aurea') && C.buscar('metatron').some(f => f.slug === 'cubo-de-metatron'), 'Se busca sin tildes')
  ok(C.buscar('zzz').length === 0, 'Una consulta sin resultados da una lista vacía')
  ok(C.buscar('water', null, x => (x === 'agua, fluidez y adaptación' ? 'water, fluidity and adaptation' : x)).map(f => f.slug).join() === 'icosaedro', 'Con textos traducidos se busca en el idioma elegido')
  const tet = F.find(f => f.slug === 'tetraedro')
  const rel = C.relacionadas(tet)
  ok(rel.length === 4 && rel.every(x => x.categoria === tet.categoria && x.slug !== tet.slug) && new Set(rel.map(x => x.slug)).size === 4, 'Relacionadas: misma categoría, sin repetirse y sin la propia figura')
  ok(C.figuraPorSlug('cubo').nombre === 'Cubo' && C.figuraPorSlug('nada') === null && C.figuraPorSlug(undefined) === null, 'figuraPorSlug')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([
    ...F.flatMap(f => [f.nombre, f.palabras, f.matematica, f.historia, f.reflexion]), ...C.CATEGORIAS, C.TEXTO_NOTA,
    C.SEO_GEOMETRIA.titulo, C.SEO_GEOMETRIA.descripcion, '{0}: geometría y significado',
    'Cómo se construye {0}, qué se sabe de su historia y qué puede invitarte a pensar. Gratis, interactivo y sin registrarte.',
    'Geometría sagrada', 'Lo que se puede comprobar', 'En la historia y las culturas', 'Como símbolo para reflexionar', 'Otras figuras relacionadas', 'Ver todas las figuras',
    'Busca una figura o una idea', 'Buscar una figura', 'Todas las figuras', 'Categorías', 'Paso {0} de {1}', 'Construcción paso a paso', 'Empezar de nuevo', 'Ver la figura completa',
    'Ilustración geométrica de {0}', 'Arrastra el sólido para girarlo.', 'Girar a la izquierda', 'Girar hacia arriba', 'Girar hacia abajo', 'Girar a la derecha', 'Parar el giro', 'Girar solo',
    '{0} caras · {1} aristas · {2} vértices', 'Vértices − aristas + caras = 2 en todos los sólidos convexos.',
    'Geometría · Figuras y sólidos platónicos', 'Dibuja la flor de la vida y la espiral áurea paso a paso y gira los cinco sólidos platónicos. Interactivo y sin IA.',
  ])
  const pag = leer('src/pages/GeometriaSagrada.tsx')
  for (const m of pag.matchAll(/No encontramos esa figura\.[^'`<]*/g)) claves.add(m[0].trim())
  for (const m of pag.matchAll(/Dibuja paso a paso la flor[^<]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las fichas, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
  ok(['en', 'pt', 'fr', 'it', 'de'].every(i => (dic[i]['Paso {0} de {1}'].match(/\{\d\}/g) ?? []).length === 2 && (dic[i]['{0} caras · {1} aristas · {2} vértices'].match(/\{\d\}/g) ?? []).length === 3), 'Las plantillas con variables conservan sus {n} en todos los idiomas')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const rutas = C.rutasGeometria()
  ok(rutas.length === 11 && rutas[0].ruta === '/geometria-sagrada', 'rutasGeometria: el índice y una ficha por figura', String(rutas.length))
  const largos = rutas.filter(r => {
    const vars = r.pagina.vars ?? []
    const t = r.pagina.titulo.replace('{0}', vars[0] ?? '') + ' · Semitua'
    const d = r.pagina.descripcion.replace('{0}', vars[0] ?? '')
    return t.length > 70 || d.length < 80 || d.length > 200
  })
  ok(largos.length === 0, 'SEO: títulos de ≤70 caracteres con «· Semitua» y descripciones de 80 a 200', largos.map(r => r.ruta).join(', '))
  ok(rutas.every(r => (r.pagina.titulo.match(/\{0\}/g) ?? []).length === (r.pagina.vars ? 1 : 0)), 'Cada título lleva {0} solo si tiene variable')
  ok(C.rutasDinamicas().filter(r => r.ruta.startsWith('/geometria-sagrada')).length === 11, 'rutasDinamicas incluye las 11 rutas')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/GeometriaSagrada')") && app.includes('path="/geometria-sagrada"') && app.includes('path="/geometria-sagrada/:slug"'), 'App.tsx carga la página de forma perezosa en las dos rutas')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'geometria-sagrada', foto: '\/fotos\/geometria-sagrada\.webp'.*ruta: '\/geometria-sagrada', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/geometria-sagrada.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'kiankjb'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/geometria-sagrada"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/geometria-sagrada</loc>') && sitemap.includes('/geometria-sagrada/flor-de-la-vida</loc>') && sitemap.includes('/geometria-sagrada/icosaedro</loc>'), 'public/sitemap.xml incluye el índice y las fichas')
  const modulo = leer('src/lib/geometriaSagrada.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/GeometriaSagrada.tsx')
  ok(!/llamarGemini|fetch\(/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/prefers-reduced-motion/.test(pagina) && /cancelAnimationFrame/.test(pagina), 'Respeta «reducir movimiento» y cancela la animación al salir')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
