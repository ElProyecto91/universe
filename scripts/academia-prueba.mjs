#!/usr/bin/env node
// scripts/academia-prueba.mjs
// ============================================================
// Verifica las academias de tarot y de runas (/academia-de-tarot y /academia-de-runas) sin navegador:
//   · Datos: 22 arcanos y 24 runas con identificador único, nombre, número o letra y palabras clave sin repetir; las láminas existen en public/.
//   · Preguntas: siempre 4 opciones distintas, la correcta en la posición que dice `correcta`, para cada tarjeta y cada tipo (miles de casos al azar).
//   · Series: tarjetas distintas, primero las que menos se dominan, todos los tipos de pregunta; el azar inyectado da resultados repetibles.
//   · Progreso: racha, tarjetas aprendidas, JSON roto o con otra forma, reinicio; solo vive en localStorage.
//   · Seguridad de contenido: material de estudio, nunca predicción; la nota lo dice.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, rutas lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/academia-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'academia-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/academia'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const mazos = [C.MAZOS.tarot, C.MAZOS.runas]

// Azar con semilla: una función que devuelve enteros en [0, n)
const conSemilla = (semilla) => {
  let s = semilla >>> 0
  return n => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor((s / 4294967296) * n) }
}

console.log('── Datos ──')
{
  const t = C.MAZOS.tarot, r = C.MAZOS.runas
  ok(t.tarjetas.length === 22 && r.tarjetas.length === 24, 'Hay 22 arcanos y 24 runas', `${t.tarjetas.length} y ${r.tarjetas.length}`)
  for (const m of mazos) {
    ok(new Set(m.tarjetas.map(x => x.id)).size === m.tarjetas.length && m.tarjetas.every(x => /^[a-z0-9-]+$/.test(x.id)), `${m.id}: identificadores únicos, en minúsculas y sin tildes`)
    ok(new Set(m.tarjetas.map(x => x.nombre)).size === m.tarjetas.length, `${m.id}: ningún nombre se repite`)
    ok(new Set(m.tarjetas.map(x => x.clave)).size === m.tarjetas.length, `${m.id}: ningún ${m.nombreClave.toLowerCase()} se repite (las opciones nunca se confunden)`)
    ok(m.tarjetas.every(x => x.palabras.includes(' · ') && x.texto.length >= 60 && x.ficha.startsWith('/')), `${m.id}: cada tarjeta tiene palabras clave, un significado y la ficha completa`)
    ok(new Set(m.tarjetas.map(x => x.palabras)).size === m.tarjetas.length, `${m.id}: las palabras clave no se repiten entre tarjetas`)
  }
  ok(t.tarjetas.every(x => x.imagen && fs.existsSync(path.join(RAIZ, 'public', x.imagen))), 'Las 22 láminas existen en public/tarot/m/')
  ok(t.tarjetas.find(x => x.nombre === 'La Fuerza')?.clave === 'VIII' && t.tarjetas.find(x => x.nombre === 'La Justicia')?.clave === 'XI', 'La numeración es la de Rider-Waite (Fuerza VIII, Justicia XI)')
  ok(t.tarjetas[0].clave === '0' && t.tarjetas[21].clave === 'XXI', 'El Loco es el 0 y El Mundo el XXI')
  ok(r.tarjetas.every(x => x.simbolo && /[ᚠ-ᛰ]/.test(x.simbolo)), 'Cada runa lleva su signo del Futhark')
  ok(r.tarjetas.every(x => x.ficha === `/enciclopedia/runas/${x.id}`), 'La ficha de cada runa es la de la enciclopedia')
  ok(C.esMazo('tarot') && C.esMazo('runas') && !C.esMazo('x') && !C.esMazo(undefined), 'esMazo reconoce solo los dos mazos')
  ok(C.tarjetaPorId(t, 'el-mago')?.nombre === 'El Mago' && C.tarjetaPorId(t, 'x') === null && C.tarjetaPorId(t, undefined) === null, 'tarjetaPorId devuelve la tarjeta o null')
  ok(C.tarjetaPorId(r, 'fehu')?.clave === 'F', 'La runa Fehu se encuentra por su identificador')
}

console.log('\n── Azar ──')
{
  const base = Array.from({ length: 30 }, (_, i) => i)
  const a = C.mezclar(base, conSemilla(5)), b = C.mezclar(base, conSemilla(5)), c = C.mezclar(base, conSemilla(6))
  ok(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c), 'Con la misma semilla se mezcla igual y con otra, distinto')
  ok([...a].sort((x, y) => x - y).join() === base.join() && base.join() === Array.from({ length: 30 }, (_, i) => i).join(), 'Mezclar es una permutación y no toca la lista original')
  // Cada elemento acaba en cada posición con frecuencia parecida
  const veces = Array.from({ length: 5 }, () => Array(5).fill(0))
  const az = conSemilla(99)
  for (let k = 0; k < 20000; k++) C.mezclar([0, 1, 2, 3, 4], az).forEach((x, pos) => { veces[x][pos]++ })
  const minimo = Math.min(...veces.flat()), maximo = Math.max(...veces.flat())
  ok(minimo > 3700 && maximo < 4300, 'La mezcla es uniforme (20 000 mezclas de 5 elementos)', `${minimo}–${maximo}`)
}

console.log('\n── Preguntas ──')
{
  let malas = 0, total = 0
  for (const m of mazos) {
    const az = conSemilla(m.id === 'tarot' ? 1 : 2)
    for (const t of m.tarjetas) for (const tipo of m.tipos) for (let k = 0; k < 40; k++) {
      const p = C.crearPregunta(m, t.id, tipo, az)
      total++
      const correcto = C.textoDeOpcion(tipo, t)
      const bien = p.opciones.length === 4 && new Set(p.opciones).size === 4 && p.opciones[p.correcta] === correcto && p.id === t.id && p.tipo === tipo
        && p.opciones.every(o => m.tarjetas.some(x => C.textoDeOpcion(tipo, x) === o))
      if (!bien) malas++
    }
  }
  ok(malas === 0, `Todas las preguntas tienen 4 opciones distintas y la correcta donde dice (${total} casos)`, String(malas))
  // La respuesta correcta cae en las cuatro posiciones por igual
  const m = C.MAZOS.tarot, az = conSemilla(7), pos = [0, 0, 0, 0]
  for (let k = 0; k < 8000; k++) pos[C.crearPregunta(m, 'el-carro', 'palabras', az).correcta]++
  ok(Math.min(...pos) > 1800 && Math.max(...pos) < 2200, 'La opción correcta sale en cada posición con la misma frecuencia', pos.join(' / '))
  // Una tarjeta desconocida es un error claro
  let lanza = false
  try { C.crearPregunta(m, 'no-existe', 'visual') } catch { lanza = true }
  ok(lanza, 'Preguntar por una tarjeta desconocida da error')
  // Con la misma semilla, la misma pregunta
  const p1 = C.crearPregunta(m, 'el-sol', 'clave', conSemilla(11)), p2 = C.crearPregunta(m, 'el-sol', 'clave', conSemilla(11))
  ok(JSON.stringify(p1) === JSON.stringify(p2), 'Con la misma semilla sale la misma pregunta')
  ok(C.textoDeOpcion('clave', m.tarjetas[1]) === 'I' && C.textoDeOpcion('visual', m.tarjetas[1]) === 'El Mago' && C.textoDeOpcion('palabras', m.tarjetas[1]) === 'El Mago', 'Las opciones de «clave» son números y las demás, nombres')
}

console.log('\n── Series ──')
{
  for (const m of mazos) {
    const vacio = C.progresoVacio()
    let mal = 0
    for (let k = 0; k < 200; k++) {
      const s = C.crearSerie(m, vacio, 10, conSemilla(k))
      if (s.length !== 10 || new Set(s.map(p => p.id)).size !== 10) mal++
    }
    ok(mal === 0, `${m.id}: cada serie tiene 10 preguntas de 10 tarjetas distintas (200 series)`, String(mal))
    const tipos = new Set(C.crearSerie(m, vacio, 10, conSemilla(3)).map(p => p.tipo))
    ok(tipos.size === m.tipos.length, `${m.id}: en una serie salen todos los tipos de pregunta`, [...tipos].join())
    ok(C.crearSerie(m, vacio, 99, conSemilla(1)).length === m.tarjetas.length, `${m.id}: una serie nunca pasa del tamaño del mazo`)
    ok(JSON.stringify(C.crearSerie(m, vacio, 10, conSemilla(8))) === JSON.stringify(C.crearSerie(m, vacio, 10, conSemilla(8))), `${m.id}: con la misma semilla sale la misma serie`)
    // Las 10 primeras tarjetas están aprendidas: salen solo las demás mientras haya de sobra
    let p = vacio
    for (const t of m.tarjetas.slice(0, 10)) for (let i = 0; i < C.RACHA_DOMINADA; i++) p = C.registrarRespuesta(p, m, t.id, true)
    const aprendidas = new Set(m.tarjetas.slice(0, 10).map(t => t.id))
    let cuelan = 0
    for (let k = 0; k < 100; k++) if (C.crearSerie(m, p, 10, conSemilla(k)).some(q => aprendidas.has(q.id))) cuelan++
    ok(cuelan === 0, `${m.id}: con 10 tarjetas aprendidas, la serie usa primero las que aún no se dominan`, String(cuelan))
    // Si quedan pocas sin dominar, se completa con las aprendidas
    let casi = vacio
    for (const t of m.tarjetas.slice(0, m.tarjetas.length - 3)) for (let i = 0; i < C.RACHA_DOMINADA; i++) casi = C.registrarRespuesta(casi, m, t.id, true)
    const s3 = C.crearSerie(m, casi, 10, conSemilla(4))
    const sin = new Set(m.tarjetas.slice(-3).map(t => t.id))
    ok(s3.length === 10 && [...sin].every(id => s3.some(q => q.id === id)), `${m.id}: las 3 tarjetas sin dominar entran siempre en la serie`)
  }
}

console.log('\n── Progreso ──')
{
  const m = C.MAZOS.tarot
  let p = C.progresoVacio()
  p = C.registrarRespuesta(p, m, 'el-loco', true)
  p = C.registrarRespuesta(p, m, 'el-loco', true)
  ok(p.tarot['el-loco'].racha === 2 && p.tarot['el-loco'].vistas === 2, 'Acertar suma racha y veces vistas')
  const fallada = C.registrarRespuesta(p, m, 'el-loco', false)
  ok(fallada.tarot['el-loco'].racha === 0 && fallada.tarot['el-loco'].vistas === 3, 'Un fallo pone la racha a cero y cuenta la vez')
  ok(p.tarot['el-loco'].racha === 2, 'registrarRespuesta no modifica el progreso anterior')
  ok(C.registrarRespuesta(p, m, 'no-existe', true) === p, 'Una tarjeta desconocida no cambia nada')
  ok(Object.keys(p.runas).length === 0, 'El progreso del tarot no toca el de las runas')
  const r = C.resumenProgreso(m, p)
  ok(r.total === 22 && r.dominadas === 1 && r.enRepaso === 0 && r.nuevas === 21, 'resumenProgreso: 1 aprendida, 0 en repaso y 21 sin ver', JSON.stringify(r))
  const r2 = C.resumenProgreso(m, C.registrarRespuesta(p, m, 'el-mago', false))
  ok(r2.dominadas === 1 && r2.enRepaso === 1 && r2.nuevas === 20, 'Una tarjeta fallada pasa a «en repaso»', JSON.stringify(r2))
  ok(C.resumenProgreso(m, fallada).dominadas === 0 && C.resumenProgreso(m, fallada).enRepaso === 1, 'Fallar una tarjeta aprendida la devuelve a «en repaso»')
  ok(C.resumenProgreso(m, C.reiniciarMazo(p, m)).nuevas === 22 && C.reiniciarMazo(p, m).runas === p.runas, 'reiniciarMazo borra solo ese mazo')
  const vuelta = C.leerProgreso(C.serializarProgreso(p))
  ok(JSON.stringify(vuelta) === JSON.stringify(p), 'Guardar y leer devuelve lo mismo')
  ok(JSON.stringify(C.leerProgreso(null)) === JSON.stringify(C.progresoVacio()) && JSON.stringify(C.leerProgreso('{roto')) === JSON.stringify(C.progresoVacio()) && JSON.stringify(C.leerProgreso('5')) === JSON.stringify(C.progresoVacio()) && JSON.stringify(C.leerProgreso('[]')) === JSON.stringify(C.progresoVacio()), 'Nada, JSON roto o con otra forma da un progreso vacío')
  const sucio = C.leerProgreso(JSON.stringify({
    tarot: { 'el-loco': { racha: 1, vistas: 2 }, 'no-existe': { racha: 1, vistas: 1 }, 'el-mago': { racha: 5, vistas: 2 }, 'la-luna': { racha: -1, vistas: 1 }, 'el-sol': { racha: 1.5, vistas: 3 }, 'el-carro': 'x' },
    runas: { fehu: { racha: 0, vistas: 1 } }, otra: { a: { racha: 1, vistas: 1 } },
  }))
  ok(Object.keys(sucio.tarot).join() === 'el-loco' && Object.keys(sucio.runas).join() === 'fehu' && !('otra' in sucio), 'Al leer se descartan tarjetas desconocidas, rachas mayores que las veces vistas, negativas, decimales y formas raras', Object.keys(sucio.tarot).join())
  ok(C.CLAVE_ACADEMIA === 'semitua_academia', 'La clave de almacenamiento es semitua_academia')
  // Tope de contadores
  let tope = C.progresoVacio()
  for (let i = 0; i < 1100; i++) tope = C.registrarRespuesta(tope, m, 'el-loco', true)
  ok(tope.tarot['el-loco'].racha <= 999 && tope.tarot['el-loco'].vistas <= 999 && C.leerProgreso(C.serializarProgreso(tope)).tarot['el-loco'], 'Los contadores tienen tope y el progreso con tope sigue siendo válido')
  // Resultado de una serie
  const res = C.resultadoSerie([{ id: 'a', acierto: true }, { id: 'b', acierto: false }, { id: 'b', acierto: false }, { id: 'c', acierto: false }])
  ok(res.aciertos === 1 && res.total === 4 && res.repasar.join() === 'b,c', 'resultadoSerie cuenta aciertos y lista cada tarjeta a repasar una sola vez, en orden')
  ok(C.resultadoSerie([]).total === 0 && C.resultadoSerie([]).repasar.length === 0, 'Una serie vacía no rompe nada')
  // Con datos al azar: aprendidas + en repaso + sin ver siempre suman el total
  const az = conSemilla(21)
  let bien = 0
  for (let k = 0; k < 300; k++) {
    let q = C.progresoVacio()
    const mz = mazos[az(2)]
    for (let i = 0; i < az(80); i++) q = C.registrarRespuesta(q, mz, mz.tarjetas[az(mz.tarjetas.length)].id, az(3) > 0)
    const x = C.resumenProgreso(mz, q)
    if (x.dominadas + x.enRepaso + x.nuevas === x.total && C.leerProgreso(C.serializarProgreso(q)).tarot && JSON.stringify(C.leerProgreso(C.serializarProgreso(q))) === JSON.stringify(q)) bien++
  }
  ok(bien === 300, 'Con 300 historiales al azar las categorías suman el total y guardar/leer es exacto', `${bien}/300`)
}

console.log('\n── Contenido ──')
{
  const PREDICCION = /\b(vas a|va a ocurrir|ocurrirá|sucederá|te enfermar|tu pareja te|morirás|tendrás suerte|recibirás|encontrarás el amor)/i
  const textos = [C.NOTAS.tarot, C.NOTAS.runas, ...mazos.flatMap(m => m.tarjetas.map(t => t.texto))].join(' ')
  ok(!PREDICCION.test(textos), 'Ningún texto de las tarjetas ni de las notas predice')
  ok(/material de estudio, no una predicción/.test(C.NOTAS.tarot) && /material de estudio, no una predicción/.test(C.NOTAS.runas), 'Las dos notas dicen que es material de estudio y no una predicción')
  ok(/Rider-Waite/.test(C.NOTAS.tarot) && /Marsella/.test(C.NOTAS.tarot) && /Futhark antiguo/.test(C.NOTAS.runas) && /interpretación moderna/.test(C.NOTAS.runas), 'Las notas explican la numeración y que el significado de las runas es una interpretación moderna')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([C.NOTAS.tarot, C.NOTAS.runas, 'Número', 'Letra', 'Academia de tarot', 'Academia de runas', 'Correcto.', '← Anterior', 'Siguiente →'])
  // Los nombres de las runas (Fehu, Uruz…) son nombres propios que no se traducen (están en scripts/i18n-ignorar.txt)
  for (const m of mazos) for (const t of m.tarjetas) { if (m.id === 'tarot') claves.add(t.nombre); claves.add(t.palabras); claves.add(t.texto) }
  const pag = leer('src/pages/Academia.tsx').replace(/\/\/.*$/gm, '')
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  for (const m of pag.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
  for (const m of pag.matchAll(/(?:placeholder|titulo|aria-label|alt)="([^"]+)"/g)) claves.add(limpio(m[1]))
  for (const m of pag.matchAll(/\bt\('([^']+)'/g)) claves.add(m[1])
  for (const m of pag.matchAll(/'([A-ZÁÉÍÓÚÑ¿¡][^']{3,})'/g)) if (/[ .?¿¡]/.test(m[1]) && !/[=;{}]/.test(m[1])) claves.add(m[1])
  for (const m of pag.matchAll(/>\s*\{?\s*'([^']+)'/g)) claves.add(m[1])
  for (const ruta of ['/academia-de-tarot', '/academia-de-runas']) { const s = C.PAGINAS[ruta]; if (s) { claves.add(s.titulo); claves.add(s.descripcion) } }
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!(k in dic[idioma])) faltan.push(`${idioma}: ${k.slice(0, 50)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de las tarjetas, las pantallas y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  for (const [ruta, id, usuario] of [['/academia-de-tarot', 'academia-de-tarot', 'zenarice'], ['/academia-de-runas', 'academia-de-runas', 'ilyachunin']]) {
    const s = C.PAGINAS[ruta]
    ok(!!s && (s.titulo + ' · Semitua').length <= 70 && s.descripcion.length >= 80 && s.descripcion.length <= 200, `${ruta}: SEO con título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200`, s ? `${(s.titulo + ' · Semitua').length} / ${s.descripcion.length}` : '')
    const app = leer('src/App.tsx')
    ok(app.includes(`path="${ruta}"`), `${ruta}: tiene ruta en App.tsx`)
    const trad = leer('src/pages/Tradiciones.tsx')
    ok(new RegExp(`id: '${id}', foto: '/fotos/${id}\\.webp'.*ruta: '${ruta}', etiqueta: 'GRATIS'`).test(trad), `${ruta}: está en Tradiciones con su foto y la etiqueta GRATIS`)
    const foto = path.join(RAIZ, `public/fotos/${id}.webp`)
    ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, `${ruta}: la foto existe en public/ y pesa menos de 60 KB`)
    ok(new RegExp(`usuario: '${usuario}'`).test(leer('src/pages/Landing.tsx')), `${ruta}: el crédito de la foto (Unsplash) está en Landing.tsx`)
    ok(!leer('src/lib/planUtils.ts').includes(`'${ruta}`), `${ruta}: no está en RUTAS_PREMIUM`)
    const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
    ok(sitemap.includes(`${ruta}</loc>`), `${ruta}: public/sitemap.xml incluye la página`)
  }
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Academia')") && app.includes('<Academia mazo="tarot" />') && app.includes('<Academia mazo="runas" />'), 'App.tsx carga la página de forma perezosa para los dos mazos')
  const modulo = leer('src/lib/academia.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  ok(/enteroAlAzar/.test(modulo) && !/Math\.random/.test(modulo), 'El azar es enteroAlAzar (con generador del navegador), no Math.random')
  const pagina = leer('src/pages/Academia.tsx')
  ok(!/llamarGemini|fetch\(|cacheable/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/alt="Una carta del tarot"/.test(pagina) && /marginTop: '-15\.1%'/.test(pagina), 'En las preguntas con imagen la lámina se recorta para no mostrar el nombre ni el número')
  ok(/localStorage\.getItem\(CLAVE_ACADEMIA\)/.test(pagina) && /localStorage\.setItem\(CLAVE_ACADEMIA/.test(pagina), 'El avance se guarda solo en localStorage')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
