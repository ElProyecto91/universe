#!/usr/bin/env node
// scripts/evolucion-prueba.mjs
// ============================================================
// Verifica «Tu día» (la parte personal de /hoy) y «Mi evolución» (/mi-evolucion) sin navegador:
//   · Tu día: la pregunta de hoy, el reto en curso (el último empezado, aún dentro de sus siete días y sin completar), los hábitos marcados hoy y la emoción de hoy;
//     lo guardado roto o vacío no rompe nada.
//   · Mi evolución: racha, estado de cada reto, avance de las academias, días marcados en los dos últimos ciclos lunares, emociones de los últimos 30 días
//     y una línea temporal ordenada (lo más reciente primero, con tope); 300 almacenamientos al azar no lanzan errores.
//   · Todo lo que se muestra está en los cinco idiomas; SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap, módulos puros (sin IA ni red).
// Uso: node scripts/evolucion-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'evolucion-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: {
    contents: [
      "export * from './src/lib/evolucion'",
      "export { tuDia, retoEnCurso } from './src/lib/miDia'",
      "export { preguntaDelDia } from './src/lib/preguntaDelDia'",
      "export { RETOS, fechaDelDia, serializarRetos } from './src/lib/retos'",
      "export { MAZOS } from './src/lib/academia'",
      "export { cicloLunar, cicloAnterior } from './src/lib/habitos'",
      "export { FAMILIAS } from './src/lib/emociones'",
      "export { PAGINAS } from './src/lib/seoPaginas'",
    ].join('\n'),
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

const AHORA = new Date(2027, 2, 28, 12) // 28 de marzo de 2027, hora local
const HOY = '2027-03-28'
const vacio = { racha: null, retos: null, academia: null, habitos: null, emociones: null }
const retos = o => JSON.stringify(o)

console.log('── Tu día ──')
{
  const d = C.tuDia(HOY, { retos: null, habitos: null, emociones: null })
  ok(d.pregunta === C.preguntaDelDia(HOY) && d.pregunta.length > 10, 'La pregunta de hoy es la de «Pregunta del día»')
  ok(d.reto === null && d.habitos === null && d.emocionHoy === false, 'Sin nada guardado: sin reto, sin hábitos y sin emoción')

  const en3 = C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-03-26', hechos: [1] } }), habitos: null, emociones: null }).reto
  ok(en3 && en3.id === 'calma' && en3.dia === 3 && en3.hechoHoy === false && en3.propuesta.titulo.length > 3 && en3.nombre === C.RETOS.find(r => r.id === 'calma').nombre, 'Un reto empezado hace dos días está en el día 3 y su propuesta es la del día 3')
  ok(en3.propuesta === C.RETOS.find(r => r.id === 'calma').dias[2], 'La propuesta que se enseña es la tercera del reto')
  ok(C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-03-26', hechos: [1, 3] } }), habitos: null, emociones: null }).reto.hechoHoy === true, 'Si el día de hoy está marcado, sale como hecho')
  const hoyMismo = C.tuDia(HOY, { retos: retos({ calma: { inicio: HOY, hechos: [] } }), habitos: null, emociones: null }).reto
  ok(hoyMismo && hoyMismo.dia === 1, 'Un reto empezado hoy está en el día 1')
  ok(C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-03-01', hechos: [1] } }), habitos: null, emociones: null }).reto === null, 'Un reto empezado hace más de siete días y sin completar ya no se ofrece como el de hoy')
  ok(C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-03-26', hechos: [1, 2, 3, 4, 5, 6, 7] } }), habitos: null, emociones: null }).reto === null, 'Un reto completo no se ofrece')
  ok(C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-04-02', hechos: [] } }), habitos: null, emociones: null }).reto === null, 'Un reto con inicio futuro no se ofrece')
  const dos = C.tuDia(HOY, { retos: retos({ calma: { inicio: '2027-03-25', hechos: [] }, gratitud: { inicio: '2027-03-27', hechos: [] } }), habitos: null, emociones: null }).reto
  ok(dos && dos.id === 'gratitud' && dos.dia === 2, 'Con dos retos en curso sale el empezado más tarde')

  const hab = JSON.stringify({ habitos: [{ id: 'h1', nombre: 'Leer' }, { id: 'h2', nombre: 'Caminar' }, { id: 'h3', nombre: 'Estirar' }], marcas: { h1: ['2027-03-27', HOY], h2: ['2027-03-27'], h3: [HOY] } })
  const h = C.tuDia(HOY, { retos: null, habitos: hab, emociones: null }).habitos
  ok(h && h.total === 3 && h.hechosHoy === 2, 'Cuenta los hábitos marcados hoy (2 de 3)')
  const fam = C.FAMILIAS[0], mat = fam.matices[0]
  const emo = r => JSON.stringify([{ fecha: r, familia: fam.slug, matiz: mat.slug, intensidad: 2 }])
  ok(C.tuDia(HOY, { retos: null, habitos: null, emociones: emo(HOY) }).emocionHoy === true && C.tuDia(HOY, { retos: null, habitos: null, emociones: emo('2027-03-27') }).emocionHoy === false, 'La emoción cuenta solo si es de hoy')
  const roto = ['{roto', '5', '[]', 'null', '"x"', '{"calma":{"inicio":"2027-02-30","hechos":[1]}}']
  let sinError = true
  for (const a of roto) for (const b of roto) { try { C.tuDia(HOY, { retos: a, habitos: b, emociones: a }) } catch { sinError = false } }
  ok(sinError, 'Un almacenamiento roto o con otra forma no lanza errores')
}

console.log('\n── Mi evolución ──')
{
  const e0 = C.evolucion(AHORA, vacio)
  ok(e0.vacia && e0.racha === null && e0.habitos === null && e0.linea.length === 0 && e0.emociones.total === 0, 'Sin nada guardado la pantalla está vacía')
  ok(e0.retos.length === 3 && e0.retos.every(r => r.estado === 'nuevo' && r.hechos === 0), 'Los tres retos salen sin empezar')
  ok(e0.academia.length === 2 && e0.academia.every(a => a.dominadas === 0 && a.vistas === 0 && a.total > 0) && e0.academia[0].total === 22 && e0.academia[1].total === 24, 'Las academias salen con 22 y 24 tarjetas y nada aprendido')
  ok(e0.academia[0].ruta === '/academia-de-tarot' && e0.academia[1].ruta === '/academia-de-runas', 'Cada academia enlaza a su ruta')

  const racha = C.evolucion(AHORA, { ...vacio, racha: JSON.stringify({ ultimo: HOY, racha: 4, mejor: 9 }) })
  ok(!racha.vacia && racha.racha && racha.racha.racha === 4 && racha.racha.mejor === 9, 'La racha de «Hoy» se lee tal cual')

  const guardadoRetos = retos({
    calma: { inicio: '2027-03-26', hechos: [1, 2] },
    gratitud: { inicio: '2027-02-01', hechos: [1, 2, 3, 4, 5, 6, 7] },
    intencion: { inicio: '2027-03-01', hechos: [1] },
  })
  const er = C.evolucion(AHORA, { ...vacio, retos: guardadoRetos })
  const por = id => er.retos.find(r => r.id === id)
  ok(por('calma').estado === 'encurso' && por('calma').hechos === 2 && por('gratitud').estado === 'completo' && por('gratitud').hechos === 7 && por('intencion').estado === 'incompleto', 'Estados: en curso, completo y sin terminar (pasados sus siete días)')

  // Academias: 3 tarjetas del tarot (2 aprendidas, 1 en repaso) y 1 de runas
  const t = C.MAZOS.tarot.tarjetas, r = C.MAZOS.runas.tarjetas
  const prog = JSON.stringify({ tarot: { [t[0].id]: { racha: 2, vistas: 3 }, [t[1].id]: { racha: 5, vistas: 5 }, [t[2].id]: { racha: 0, vistas: 1 } }, runas: { [r[0].id]: { racha: 1, vistas: 1 } } })
  const ea = C.evolucion(AHORA, { ...vacio, academia: prog })
  ok(ea.academia[0].dominadas === 2 && ea.academia[0].vistas === 3 && ea.academia[1].dominadas === 0 && ea.academia[1].vistas === 1, 'Las academias cuentan aprendidas (racha ≥ 2) y vistas')

  // Hábitos: marcas en el ciclo actual, en el anterior y fuera de los dos
  const act = C.cicloLunar(AHORA), prev = C.cicloAnterior(AHORA)
  const hab = JSON.stringify({
    habitos: [{ id: 'h1', nombre: 'Leer' }, { id: 'h2', nombre: 'Caminar' }],
    marcas: { h1: [prev.dias[0], prev.dias[1], act.dias[0], act.dias[1], act.dias[2]], h2: [act.dias[0]] },
  })
  const eh = C.evolucion(AHORA, { ...vacio, habitos: hab })
  ok(eh.habitos && eh.habitos.total === 2 && eh.habitos.cicloActual === 4 && eh.habitos.cicloAnterior === 2, 'Cuenta los días marcados en el ciclo actual (4) y en el anterior (2)')
  ok(act.inicio > prev.fin && prev.fin >= prev.inicio, 'Los dos ciclos son consecutivos y no se solapan')

  // Emociones: 30 días hacia atrás, familia que más aparece, empate
  const [f1, f2] = C.FAMILIAS
  const reg = (fecha, f) => ({ fecha, familia: f.slug, matiz: f.matices[0].slug, intensidad: 1 })
  const lista = [reg('2027-03-28', f1), reg('2027-03-20', f1), reg('2027-03-01', f2), reg('2027-02-26', f2), reg('2027-02-27', f1)]
  const ee = C.evolucion(AHORA, { ...vacio, emociones: JSON.stringify(lista) })
  ok(ee.emociones.total === 4 && ee.emociones.familiaMayor === f1.slug, 'Cuenta solo los últimos 30 días (4 de 5) y destaca la familia que más aparece')
  const emp = C.evolucion(AHORA, { ...vacio, emociones: JSON.stringify([reg('2027-03-28', f1), reg('2027-03-27', f2)]) })
  ok(emp.emociones.total === 2 && emp.emociones.familiaMayor === null, 'Con empate no se destaca ninguna familia')
  ok(C.evolucion(AHORA, { ...vacio, emociones: JSON.stringify([reg('2027-03-29', f1)]) }).emociones.total === 0, 'Una anotación con fecha futura no cuenta')

  // Línea temporal
  const todo = C.evolucion(AHORA, { ...vacio, retos: guardadoRetos, emociones: JSON.stringify(lista) })
  const fechas = todo.linea.map(x => x.fecha)
  ok(fechas.every((f, i) => i === 0 || f <= fechas[i - 1]), 'La línea temporal va de lo más reciente a lo más antiguo')
  const fin = todo.linea.find(x => x.tipo === 'reto-terminado')
  ok(fin && fin.fecha === '2027-02-07' && fin.nombre === C.RETOS.find(x => x.id === 'gratitud').nombre, 'Un reto terminado sale con la fecha de su último día hecho')
  ok(todo.linea.filter(x => x.tipo === 'reto-empezado').length === 3 && todo.linea.filter(x => x.tipo === 'reto-terminado').length === 1, 'Salen los tres inicios y un solo final')
  ok(todo.linea.every(x => x.icono) && todo.linea.filter(x => x.tipo === 'emocion').every(x => x.familia && x.matiz), 'Cada evento lleva icono; las emociones, su familia y su matiz')
  const muchos = Array.from({ length: 60 }, (_, i) => reg(C.fechaDelDia ? C.fechaDelDia({ inicio: '2027-01-01' }, i + 1) : '2027-01-01', f1))
  ok(C.evolucion(AHORA, { ...vacio, emociones: JSON.stringify(muchos) }).linea.length === C.MAX_LINEA, `La línea temporal no pasa de ${C.MAX_LINEA} eventos`)
  ok(!JSON.stringify(todo).includes('intensidad'), 'La intensidad de las emociones no se copia a la pantalla')

  // 300 almacenamientos al azar
  let semilla = 7
  const azar = n => { semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0; return Math.floor((semilla / 4294967296) * n) }
  const basura = ['{roto', '5', '[]', 'null', '"x"', '{}', '{"calma":{"inicio":"2027-03-26","hechos":[1,"a"]}}', '[{"fecha":"2027-03-28"}]', '{"tarot":5}', '{"habitos":[{"id":"h1","nombre":"x"}],"marcas":{"h1":"x"}}', '{"ultimo":"hoy","racha":-1,"mejor":2}']
  const buenos = [guardadoRetos, prog, hab, JSON.stringify(lista), JSON.stringify({ ultimo: HOY, racha: 4, mejor: 9 })]
  let sinError = true
  for (let k = 0; k < 300; k++) {
    const pick = () => (azar(2) ? basura[azar(basura.length)] : azar(4) === 0 ? null : buenos[azar(buenos.length)])
    try { C.evolucion(AHORA, { racha: pick(), retos: pick(), academia: pick(), habitos: pick(), emociones: pick() }); C.tuDia(HOY, { retos: pick(), habitos: pick(), emociones: pick() }) } catch { sinError = false }
  }
  ok(sinError, '300 almacenamientos al azar (rotos, con otra forma o válidos) no lanzan errores')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set(['Mi evolución', 'Tu día', 'Pregunta de hoy', 'Hecho hoy', 'Pendiente de hoy', 'Sin terminar', 'Completado', 'En curso', 'Sin empezar', 'Academia de tarot', 'Academia de runas',
    'Empezaste «{0}»', 'Terminaste «{0}»', 'Anotaste: {0} · {1}', 'Mejor racha: {0}', '{0} de {1} días hechos', '{0} de {1} tarjetas aprendidas', 'Llevas 1 día seguido', 'Llevas {0} días seguidos'])
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  const plantilla = s => limpio(s.replace(/\$\{[^}]*\}/g, (m, i, todo) => '{#}'))
  for (const f of ['src/pages/Evolucion.tsx', 'src/pages/Hoy.tsx']) {
    const pag = leer(f).replace(/\/\/.*$/gm, '')
    // Solo lo nuevo de «Hoy»: el bloque «Tu día»
    const cuerpo = f.endsWith('Hoy.tsx') ? pag.slice(pag.indexOf('{tuDia_ && ('), pag.indexOf('<Compartir')) : pag
    for (const m of cuerpo.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
    for (const m of cuerpo.matchAll(/\bt\('([^']+)'/g)) claves.add(m[1])
    for (const m of cuerpo.matchAll(/>\s*\{?\s*'([^']+)'/g)) claves.add(m[1])
    for (const m of cuerpo.matchAll(/\?\s*'([^']+)'\s*:\s*'([^']+)'/g)) { claves.add(m[1]); claves.add(m[2]) }
    for (const m of cuerpo.matchAll(/\{`([^`]+)`\}/g)) { if (!/^[A-ZÁÉÍÓÚÑ¿¡]/.test(m[1])) continue; const p = plantilla(m[1]).replace(/\{#\}/g, '§'); let n = 0; claves.add(p.replace(/§/g, () => `{${n++}}`)) }
  }
  const s = C.PAGINAS['/mi-evolucion']
  claves.add(s.titulo); claves.add(s.descripcion)
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!(k in dic[idioma])) faltan.push(`${idioma}: ${k.slice(0, 60)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de «Tu día», «Mi evolución» y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
  const nombres = ['Mi evolución', 'Tu día']
  ok(['en', 'pt', 'fr', 'it', 'de'].every(i => nombres.every(k => dic[i][k] && dic[i][k] !== k)), 'Los títulos están traducidos en los cinco idiomas')
}

console.log('\n── Lenguaje, enlaces, SEO y gratis ──')
{
  const textos = [leer('src/pages/Evolucion.tsx'), leer('src/lib/evolucion.ts'), leer('src/lib/miDia.ts')].join('\n').replace(/\/\/.*$/gm, '')
  ok(!/\b(vas a|te va a|tu futuro|diagnóstic|curar|curativ|tratamiento|garantiz|prometemos)/i.test(textos), 'Ningún texto predice, diagnostica ni promete')
  const nota = leer('src/pages/Evolucion.tsx')
  ok(/no es una medida de progreso personal ni de eficacia/.test(nota) && /un día en blanco no te resta nada/.test(nota), 'La nota aclara que no mide progreso y que un día en blanco no resta')
  const s = C.PAGINAS['/mi-evolucion']
  ok(!!s && (s.titulo + ' · Semitua').length <= 70 && s.descripcion.length >= 80 && s.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', s ? `${(s.titulo + ' · Semitua').length} / ${s.descripcion.length}` : '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Evolucion')") && app.includes('path="/mi-evolucion"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'mi-evolucion', foto: '\/fotos\/mi-evolucion\.webp'.*ruta: '\/mi-evolucion', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/mi-evolucion.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'kcshum'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/mi-evolucion"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/mi-evolucion</loc>'), 'public/sitemap.xml incluye la página')
  for (const m of ['evolucion', 'miDia']) {
    const modulo = leer(`src/lib/${m}.ts`).replace(/\/\/.*$/gm, '')
    ok(!/from 'react'|llamarGemini|fetch\(|localStorage|https?:\/\//.test(modulo), `${m}.ts es un módulo puro: sin React, IA, red ni almacenamiento`)
  }
  const pagina = leer('src/pages/Evolucion.tsx')
  ok(!/llamarGemini|fetch\(|cacheable/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina) && /localeActual\(\)/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo; las fechas usan localeActual()')
  ok(!/localStorage\.(setItem|removeItem)/.test(pagina), 'Mi evolución solo lee lo guardado: no escribe ni borra nada')
  const hoy = leer('src/pages/Hoy.tsx')
  ok(/<Link to="\/pregunta-del-dia"/.test(hoy) && /<Link to="\/retos"/.test(hoy) && /<Link to="\/habitos"/.test(hoy) && /<Link to="\/mapa-emocional"/.test(hoy) && /<Link to="\/mi-evolucion"/.test(hoy), '«Tu día» enlaza a las herramientas que ya existen (sin repetirlas)')
  ok(!/llamarGemini|fetch\(/.test(hoy), '«Hoy» sigue sin IA ni red')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
