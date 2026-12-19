#!/usr/bin/env node
// scripts/habitos-prueba.mjs
// ============================================================
// Verifica los «Hábitos por ciclos lunares» (/habitos) sin navegador:
//   · Ciclo lunar: cada día entre 2026 y 2029 cae en un ciclo que empieza el día de una luna nueva, dura 29 o 30 días, contiene ese día
//     y enlaza sin huecos con el siguiente; las fases principales salen en orden.
//   · Hábitos: añadir (límites, repetidos), quitar, marcar (sin días futuros ni fechas inventadas), leer del almacenamiento y resumen.
//   · Todo lo que se muestra está en los cinco idiomas; ninguna promesa de resultados.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/habitos-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'habitos-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/habitos'; export { claveLocal } from './src/lib/calendarioLunar'; export { PAGINAS } from './src/lib/seoPaginas'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)

console.log('── Fechas ──')
{
  ok(C.sumarDias('2026-12-31', 1) === '2027-01-01' && C.sumarDias('2027-01-01', -1) === '2026-12-31', 'Sumar días cruza el fin de año')
  ok(C.sumarDias('2028-02-28', 1) === '2028-02-29' && C.sumarDias('2027-02-28', 1) === '2027-03-01', 'Sumar días respeta los años bisiestos')
  ok(C.fechaValida('2026-12-19') && !C.fechaValida('2026-02-30') && !C.fechaValida('2026-13-01') && !C.fechaValida('hoy') && !C.fechaValida(null), 'Solo se aceptan fechas que existen')
}

console.log('\n── Ciclo lunar ──')
{
  const largos = new Set()
  let mal = ''
  let n = 0
  // Un día de cada tres, de 2026 a 2029 (≈ 490 días), a mediodía local
  for (let d = new Date(2026, 0, 1, 12); d < new Date(2030, 0, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3, 12)) {
    n++
    const c = C.cicloLunar(d)
    const hoy = C.claveLocal(d)
    largos.add(c.dias.length)
    if (!(c.dias.includes(hoy))) mal ||= `${hoy}: el ciclo no contiene el día`
    if (c.dias[0] !== c.inicio || c.dias[c.dias.length - 1] !== c.fin) mal ||= `${hoy}: los extremos no coinciden`
    if (c.fases[0]?.id !== 'nueva' || c.fases[0].iso !== c.inicio) mal ||= `${hoy}: el ciclo no empieza en una luna nueva`
    if (c.dias.length < 29 || c.dias.length > 30) mal ||= `${hoy}: dura ${c.dias.length} días`
    const orden = c.fases.map(f => f.id).join()
    if (!/^nueva(,cuarto-creciente(,llena(,cuarto-menguante)?)?)?$/.test(orden)) mal ||= `${hoy}: fases en desorden (${orden})`
    const sig = C.cicloLunar(new Date(...C.sumarDias(c.fin, 1).split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))), 12))
    if (sig.inicio !== C.sumarDias(c.fin, 1)) mal ||= `${hoy}: el ciclo siguiente no empieza el día después`
    const ant = C.cicloAnterior(d)
    if (ant.fin !== C.sumarDias(c.inicio, -1)) mal ||= `${hoy}: el ciclo anterior no termina el día antes`
    for (const dia of c.dias) if (c.dias.filter(x => x === dia).length !== 1) mal ||= `${hoy}: día repetido`
  }
  ok(mal === '', `${n} fechas de 2026 a 2029: cada ciclo empieza en una luna nueva, dura 29 o 30 días, contiene la fecha y enlaza sin huecos`, mal)
  ok([...largos].every(x => x === 29 || x === 30), 'Los ciclos duran 29 o 30 días', [...largos].sort().join(','))
  const c = C.cicloLunar(new Date(2026, 11, 19, 12))
  ok(c.inicio === '2026-12-09' && c.fases.find(f => f.id === 'llena')?.iso === '2026-12-24', 'Diciembre de 2026: luna nueva el 9 y llena el 24', `${c.inicio} / ${c.fases.map(f => f.iso).join(' ')}`)
  ok(C.faseDeDia(c, '2026-12-09') === 'nueva' && C.faseDeDia(c, '2026-12-11') === 'creciente' && C.faseDeDia(c, '2026-12-19') === 'gibosa-creciente' && C.faseDeDia(c, '2026-12-24') === 'llena' && C.faseDeDia(c, '2026-12-27') === 'gibosa-menguante' && C.faseDeDia(c, '2027-01-03') === 'menguante', 'La fase de cada día sigue a la última fase principal')
}

console.log('\n── Hábitos ──')
{
  const HOY = '2026-12-19'
  let e = C.estadoVacio()
  e = C.agregarHabito(e, '  Caminar   al aire libre ')
  ok(e.habitos.length === 1 && e.habitos[0].nombre === 'Caminar al aire libre' && e.habitos[0].id === 'h1', 'Añadir limpia los espacios y da un identificador')
  ok(C.agregarHabito(e, 'caminar al aire libre') === e, 'No admite un nombre repetido (sin mirar mayúsculas)')
  ok(C.agregarHabito(e, '   ') === e, 'No admite un nombre vacío')
  ok(C.agregarHabito(e, 'x'.repeat(80)).habitos[1].nombre.length === C.MAX_NOMBRE, 'Recorta los nombres largos')
  let lleno = e
  for (const nombre of ['Leer', 'Estirar', 'Agua', 'Escribir']) lleno = C.agregarHabito(lleno, nombre)
  ok(lleno.habitos.length === C.MAX_HABITOS && C.agregarHabito(lleno, 'Uno más') === lleno, 'No pasa de cinco hábitos')
  const sin = C.quitarHabito(lleno, 'h2')
  ok(sin.habitos.length === 4 && !('h2' in sin.marcas) && C.agregarHabito(sin, 'Otro').habitos.some(h => h.id === 'h2'), 'Quitar borra el hábito y sus marcas, y su identificador se puede reutilizar')

  const m = C.alternarDia(e, 'h1', '2026-12-18', HOY)
  ok(m.marcas.h1.join() === '2026-12-18' && C.alternarDia(m, 'h1', '2026-12-18', HOY).marcas.h1.length === 0, 'Marcar y desmarcar un día')
  ok(C.alternarDia(e, 'h1', '2026-12-20', HOY) === e, 'No deja marcar un día futuro')
  ok(C.alternarDia(e, 'h1', '2026-02-30', HOY) === e && C.alternarDia(e, 'h9', '2026-12-18', HOY) === e, 'No deja marcar una fecha inventada ni un hábito que no existe')
  ok(e.marcas.h1.length === 0, 'Marcar no modifica el estado original')
  const viejo = C.alternarDia(C.alternarDia(e, 'h1', '2025-01-01', HOY), 'h1', '2026-12-19', HOY)
  ok(viejo.marcas.h1.join() === '2026-12-19', 'Las marcas de hace más de 400 días se descartan')

  const ciclo = C.cicloLunar(new Date(2026, 11, 19, 12))
  let r = C.agregarHabito(C.estadoVacio(), 'Leer')
  for (const d of ['2026-12-09', '2026-12-10', '2026-12-19']) r = C.alternarDia(r, 'h1', d, HOY)
  r = C.alternarDia(r, 'h1', '2026-12-05', HOY)
  const res = C.resumenCiclo(r, ciclo, HOY)[0]
  ok(res.hechos === 3 && res.total === 29 && res.transcurridos === 11, 'El resumen cuenta solo los días de este ciclo y los transcurridos hasta hoy', `${res.hechos}/${res.transcurridos}/${res.total}`)
  ok(C.resumenCiclo(r, C.cicloAnterior(new Date(2026, 11, 19, 12)), HOY)[0].hechos === 1, 'El ciclo anterior cuenta sus propios días')

  const ida = C.leerEstado(C.serializarEstado(r))
  ok(JSON.stringify(ida) === JSON.stringify(r), 'Guardar y leer devuelve lo mismo')
  ok(C.leerEstado(null).habitos.length === 0 && C.leerEstado('{no es json').habitos.length === 0 && C.leerEstado('[]').habitos.length === 0 && C.leerEstado('42').habitos.length === 0, 'Un almacenamiento vacío o roto da un estado vacío')
  const roto = C.leerEstado(JSON.stringify({ habitos: [{ id: 'h1', nombre: 'Leer' }, { id: '../x', nombre: 'Malo' }, { id: 'h2', nombre: '' }, { id: 'h1', nombre: 'Repetido' }, 7], marcas: { h1: ['2026-12-01', '2026-02-30', 'hoy', '2026-12-01', 5] } }))
  ok(roto.habitos.length === 1 && roto.marcas.h1.join() === '2026-12-01', 'Al leer se descartan hábitos y días inválidos o repetidos')
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const pagina = C.PAGINAS['/habitos']
  const claves = new Set([
    C.TEXTO_NOTA, pagina.titulo, pagina.descripcion,
    'Hábitos por ciclos lunares', 'Práctica · De luna nueva a luna nueva', 'Un ciclo, unos pocos hábitos', 'Tu ciclo actual', 'Del {0} al {1}', 'Hoy es el día {0} de {1}',
    'Tus hábitos', '{0} de {1} días en este ciclo', 'Ciclo anterior: {0} de {1} días', 'Sí, quitar este hábito', 'Quitar este hábito', 'Cancelar', 'Un hábito nuevo',
    'Por ejemplo: caminar al aire libre', 'Añadir hábito', 'Ya tienes {0} hábitos. Quita uno para añadir otro: pocos y pequeños se sostienen mejor.',
    'Tu navegador no ha dejado guardar los cambios. Se perderán al salir.', 'Las fases de este ciclo',
    'Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante', 'Luna creciente', 'Gibosa creciente', 'Gibosa menguante', 'Luna menguante',
  ])
  const pag = leer('src/pages/Habitos.tsx')
  for (const m of pag.matchAll(/Cada ciclo lunar dura[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  for (const m of pag.matchAll(/Aún no has añadido[^<'`]*/g)) claves.add(m[0].replace(/\s+/g, ' ').trim())
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!dic[idioma][k]) faltan.push(`${idioma}: ${k.slice(0, 40)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de los hábitos, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 4).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
  const PROMESA = /\b(garantiz|curará|te hará|transformar[áa]s|resultados asegurados|comprobad[oa] científicamente)/i
  ok(!PROMESA.test(C.TEXTO_NOTA + pag), 'Ningún texto promete resultados')
  ok(/no un método de eficacia comprobada/.test(C.TEXTO_NOTA), 'La nota aclara que no es un método de eficacia comprobada')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const p = C.PAGINAS['/habitos']
  ok(!!p && (p.titulo + ' · Semitua').length <= 70 && p.descripcion.length >= 80 && p.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', p ? String((p.titulo + ' · Semitua').length) : 'sin entrada')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Habitos')") && app.includes('path="/habitos"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'habitos', foto: '\/fotos\/habitos\.webp'.*ruta: '\/habitos', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/habitos.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'niko_halama'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/habitos"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/habitos</loc>'), 'public/sitemap.xml incluye /habitos')
  const modulo = leer('src/lib/habitos.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const paginaTsx = leer('src/pages/Habitos.tsx')
  ok(!/llamarGemini|fetch\(/.test(paginaTsx), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(paginaTsx) && !/'es-ES'/.test(paginaTsx), 'Sin CSS dentro del JSX ni «es-ES» fijo')
  ok(/localStorage/.test(leer('src/pages/Habitos.tsx')) && !/supabase/i.test(paginaTsx), 'Los hábitos solo se guardan en el dispositivo')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
