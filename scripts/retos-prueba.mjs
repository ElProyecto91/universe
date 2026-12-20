#!/usr/bin/env node
// scripts/retos-prueba.mjs
// ============================================================
// Verifica los «Retos de siete días» (/retos) sin navegador:
//   · Datos: 3 retos de 7 días, cada día con título y una propuesta corta; los enlaces apuntan a rutas que existen; ningún texto predice, promete ni habla de curar.
//   · Seguimiento (solo en el navegador): días entre fechas sin que influya el cambio de hora, día actual, nunca se marca un día futuro, marcar y desmarcar,
//     reto completo, validación de lo guardado y reinicio; 400 historiales al azar mantienen los días ordenados, únicos y ya llegados.
//   · Todo lo que se muestra está en los cinco idiomas.
//   · SEO, Tradiciones (foto y GRATIS), crédito en Landing, ruta lazy, sitemap y módulo puro (sin IA ni red).
// Uso: node scripts/retos-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'retos-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/retos'; export { PAGINAS } from './src/lib/seoPaginas'; export { sumarDias } from './src/lib/emociones'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const C = await import(pathToFileURL(salida).href)
const R = C.RETOS

console.log('── Datos ──')
{
  ok(R.length === 3 && R.map(r => r.id).join() === 'gratitud,calma,intencion', 'Hay tres retos: gratitud, calma e intención')
  ok(R.every(r => r.dias.length === 7 && C.DIAS_RETO === 7), 'Cada reto tiene siete días')
  ok(R.every(r => r.nombre && r.icono && r.resumen.length >= 40), 'Cada reto tiene nombre, icono y resumen')
  const dias = R.flatMap(r => r.dias)
  ok(dias.every(d => d.titulo.length >= 3 && d.titulo.length <= 40 && d.accion.length >= 40 && d.accion.length <= 130 && /[.…]$/.test(d.accion)), 'Cada día tiene título de 3 a 40 caracteres y una propuesta de 40 a 130 que termina en punto')
  ok(R.every(r => new Set(r.dias.map(d => d.titulo)).size === 7 && new Set(r.dias.map(d => d.accion)).size === 7), 'Dentro de un reto no se repite ningún título ni propuesta')
  ok(new Set(dias.map(d => d.accion)).size === 21, 'Las 21 propuestas son distintas')
  const PREDICCION = /\b(vas a|ocurrirá|sucederá|te enfermar|tu pareja te|te curar|curar|sanar|sanará|curará|tratar|tratará|medicina|diagnóstic|terapia|mejorará|te hará|garantiza|funciona siempre|resultados? (?:garantizados|seguros)|ansiedad|depresión)/i
  ok(!PREDICCION.test(dias.map(d => d.titulo + ' ' + d.accion).join(' ') + R.map(r => r.resumen).join(' ')), 'Ningún día ni resumen predice, promete resultados ni habla de curar o tratar')
  ok(/no un método de eficacia comprobada ni un tratamiento/.test(C.TEXTO_NOTA) && /cambiar o saltar/.test(C.TEXTO_NOTA), 'La nota dice que no es un método de eficacia comprobada ni un tratamiento y que cada propuesta se puede cambiar o saltar')
  const app = leer('src/App.tsx')
  const enlaces = new Set(dias.filter(d => d.enlace).map(d => d.enlace.ruta))
  ok(enlaces.size > 0 && [...enlaces].every(r => app.includes(`path="${r}"`)), 'Los enlaces de los días apuntan a rutas que existen', [...enlaces].join())
  ok(dias.filter(d => d.enlace).every(d => d.enlace.texto.length >= 10), 'Cada enlace tiene su texto')
  ok(C.retoPorId('calma')?.nombre === 'Siete días de calma' && C.retoPorId('x') === null && C.retoPorId(undefined) === null, 'retoPorId devuelve el reto o null')
  ok(C.CLAVE_RETOS === 'semitua_retos', 'La clave de almacenamiento es semitua_retos')
}

console.log('\n── Fechas ──')
{
  ok(C.diasEntre('2027-01-01', '2027-01-01') === 0 && C.diasEntre('2027-01-01', '2027-01-08') === 7 && C.diasEntre('2027-01-08', '2027-01-01') === -7, 'diasEntre cuenta días de calendario')
  ok(C.diasEntre('2027-03-27', '2027-03-29') === 2 && C.diasEntre('2027-10-30', '2027-11-01') === 2, 'diasEntre no se altera con el cambio de hora')
  ok(C.diasEntre('2028-02-28', '2028-03-01') === 2 && C.diasEntre('2027-02-28', '2027-03-01') === 1 && C.diasEntre('2026-12-31', '2027-01-01') === 1, 'diasEntre respeta bisiestos y cambios de año')
}

console.log('\n── Seguimiento ──')
{
  const hoy = '2027-03-26'
  let e = C.empezarReto({}, 'calma', hoy)
  ok(e.calma?.inicio === hoy && e.calma.hechos.length === 0, 'Empezar un reto guarda la fecha de inicio y ningún día hecho')
  ok(C.empezarReto(e, 'calma', '2027-04-01') === e, 'Empezar un reto que ya está en marcha no lo reinicia')
  ok(C.empezarReto({}, 'no-existe', hoy).no_existe === undefined && Object.keys(C.empezarReto({}, 'no-existe', hoy)).length === 0, 'Un reto desconocido no se empieza')
  ok(Object.keys(C.empezarReto({}, 'calma', 'basura')).length === 0, 'Una fecha inválida no empieza nada')
  const p = e.calma
  ok(C.diaActual(p, hoy) === 1 && C.diaActual(p, '2027-03-27') === 2 && C.diaActual(p, '2027-04-01') === 7 && C.diaActual(p, '2027-04-05') === 11, 'El día actual cuenta desde 1 (y puede pasar de 7 si pasan los días)')
  ok(C.diaActual(p, '2027-03-20') === 1, 'Si el reloj va hacia atrás, el día actual nunca baja de 1')
  ok(C.fechaDelDia(p, 1) === hoy && C.fechaDelDia(p, 3) === '2027-03-28' && C.fechaDelDia(p, 7) === '2027-04-01', 'fechaDelDia cruza el cambio de hora y de mes sin perder un día')
  ok(C.puedeMarcar(p, 1, hoy) && !C.puedeMarcar(p, 2, hoy) && C.puedeMarcar(p, 2, '2027-03-27') && !C.puedeMarcar(p, 0, hoy) && !C.puedeMarcar(p, 8, '2027-04-30') && !C.puedeMarcar(p, 1.5, hoy), 'Solo se pueden marcar los días ya llegados (de 1 a 7)')
  ok(C.alternarDia(e, 'calma', 3, hoy) === e, 'Un día futuro no se marca')
  e = C.alternarDia(e, 'calma', 1, hoy)
  ok(e.calma.hechos.join() === '1', 'Se marca el día de hoy')
  const x = C.alternarDia(e, 'calma', 1, hoy)
  ok(x.calma.hechos.length === 0 && e.calma.hechos.join() === '1', 'Marcar otra vez lo desmarca y no toca el estado anterior')
  ok(C.alternarDia(e, 'gratitud', 1, hoy) === e, 'Alternar un día de un reto sin empezar no cambia nada')
  ok(C.estadoDelDia(e.calma, 1, hoy) === 'hecho' && C.estadoDelDia(e.calma, 2, hoy) === 'futuro', 'estadoDelDia: hecho y futuro')
  ok(C.estadoDelDia(e.calma, 2, '2027-03-27') === 'hoy' && C.estadoDelDia(e.calma, 2, '2027-03-29') === 'pendiente' && C.estadoDelDia(e.calma, 4, '2027-03-29') === 'hoy', 'estadoDelDia: hoy y pendiente (un día pasado sin marcar)')
  ok(C.diaParaMostrar(e.calma, hoy) === 1 && C.diaParaMostrar(e.calma, '2027-03-29') === 4 && C.diaParaMostrar(e.calma, '2027-05-01') === 7, 'diaParaMostrar abre el día de hoy y nunca pasa del 7')
  // Reto completo: los siete días, marcados en días ya llegados
  let f = C.empezarReto({}, 'gratitud', '2027-01-01')
  const fin = '2027-01-20'
  for (const d of [7, 3, 1, 5, 2, 6]) f = C.alternarDia(f, 'gratitud', d, fin)
  ok(!C.completo(f.gratitud) && f.gratitud.hechos.join() === '1,2,3,5,6,7', 'Con seis días hechos el reto no está completo y los días quedan ordenados')
  f = C.alternarDia(f, 'gratitud', 4, fin)
  ok(C.completo(f.gratitud) && f.gratitud.hechos.join() === '1,2,3,4,5,6,7', 'Con los siete días hechos el reto está completo')
  const g = C.reiniciarReto(f, 'gratitud')
  ok(!('gratitud' in g) && ('gratitud' in f) && C.reiniciarReto(g, 'gratitud') === g, 'Reiniciar un reto lo quita sin tocar el estado anterior')
  const dos = C.empezarReto(C.empezarReto({}, 'calma', '2027-01-01'), 'intencion', '2027-01-03')
  ok(C.reiniciarReto(dos, 'calma').intencion.inicio === '2027-01-03', 'Reiniciar un reto no toca los demás')
}

console.log('\n── Lo guardado ──')
{
  const bueno = { calma: { inicio: '2027-03-26', hechos: [1, 3] }, gratitud: { inicio: '2027-02-01', hechos: [] } }
  ok(JSON.stringify(C.leerRetos(C.serializarRetos(bueno))) === JSON.stringify(bueno), 'Guardar y leer devuelve lo mismo')
  ok(Object.keys(C.leerRetos(null)).length === 0 && Object.keys(C.leerRetos('{roto')).length === 0 && Object.keys(C.leerRetos('5')).length === 0 && Object.keys(C.leerRetos('[]')).length === 0, 'Nada, JSON roto o con otra forma da una lista vacía')
  const sucio = C.leerRetos(JSON.stringify({
    calma: { inicio: '2027-03-26', hechos: [3, 1, 3, 1] },
    gratitud: { inicio: '2027-02-30', hechos: [1] },
    intencion: { inicio: '2027-02-01', hechos: [1, 8] },
    otro: { inicio: '2027-02-01', hechos: [] },
  }))
  ok(Object.keys(sucio).join() === 'calma' && sucio.calma.hechos.join() === '1,3', 'Al leer se quitan repetidos, se ordena y se descartan fecha imposible, día fuera de 1–7 y retos desconocidos')
  ok(C.leerRetos(JSON.stringify({ calma: { inicio: '2027-03-26', hechos: 'x' } })).calma === undefined && C.leerRetos(JSON.stringify({ calma: { inicio: 5, hechos: [] } })).calma === undefined && C.leerRetos(JSON.stringify({ calma: null })).calma === undefined, 'Formas raras dentro de un reto se descartan')
  // 400 historiales al azar
  let semilla = 13
  const azar = n => { semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0; return Math.floor((semilla / 4294967296) * n) }
  let bien = 0
  for (let k = 0; k < 400; k++) {
    const id = R[azar(3)].id
    let e = C.empezarReto({}, id, C.sumarDias('2027-01-01', azar(40)))
    let hoy = e[id].inicio
    for (let i = 0; i < 40; i++) {
      if (azar(3) === 0) hoy = C.sumarDias(hoy, azar(3))
      e = C.alternarDia(e, id, azar(9), hoy)
    }
    const h = e[id].hechos
    const ordenados = h.every((d, i) => i === 0 || d > h[i - 1])
    const alcanzados = h.every(d => d >= 1 && d <= 7 && d <= C.diaActual(e[id], hoy))
    const redondo = JSON.stringify(C.leerRetos(C.serializarRetos(e))) === JSON.stringify(e)
    if (ordenados && alcanzados && redondo) bien++
  }
  ok(bien === 400, 'Con 400 historiales al azar los días quedan ordenados, únicos y ya llegados, y guardar/leer es exacto', `${bien}/400`)
}

console.log('\n── Idiomas ──')
{
  const dic = {}
  for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) dic[idioma] = { ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${idioma}/contenido.json`)) }
  const claves = new Set([C.TEXTO_NOTA, 'Retos de siete días', 'Escribir en mi diario', 'Abrir la respiración guiada'])
  for (const r of R) { claves.add(r.nombre); claves.add(r.resumen); for (const d of r.dias) { claves.add(d.titulo); claves.add(d.accion); if (d.enlace) claves.add(d.enlace.texto) } }
  const pag = leer('src/pages/Retos.tsx').replace(/\/\/.*$/gm, '')
  const limpio = s => s.replace(/\s+/g, ' ').trim()
  for (const m of pag.matchAll(/>\s*([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*?)\s*</g)) { const x = limpio(m[1]); if (/^[A-ZÁÉÍÓÚÑ¿¡]/.test(x) && !/[()=;\[\]&|]/.test(x)) claves.add(x) }
  for (const m of pag.matchAll(/(?:placeholder|titulo|aria-label|alt)="([^"]+)"/g)) claves.add(limpio(m[1]))
  for (const m of pag.matchAll(/\bt\('([^']+)'/g)) claves.add(m[1])
  for (const m of pag.matchAll(/'([A-ZÁÉÍÓÚÑ¿¡][^']{3,})'/g)) if (/[ .?¿¡]/.test(m[1]) && !/[=;{}]/.test(m[1])) claves.add(m[1])
  for (const m of pag.matchAll(/>\s*\{?\s*'([^']+)'/g)) claves.add(m[1])
  const s = C.PAGINAS['/retos']
  claves.add(s.titulo); claves.add(s.descripcion)
  const faltan = []
  for (const idioma of Object.keys(dic)) for (const k of claves) if (!(k in dic[idioma])) faltan.push(`${idioma}: ${k.slice(0, 50)}`)
  ok(faltan.length === 0, `Los ${claves.size} textos de los retos, la pantalla y el SEO están en los cinco idiomas`, faltan.slice(0, 5).join(' | '))
  ok(!['en', 'pt', 'fr', 'it', 'de'].some(i => [...claves].some(k => dic[i][k] === k && k.length > 60)), 'Los textos largos no se han dejado sin traducir')
}

console.log('\n── Enlaces, SEO y gratis ──')
{
  const s = C.PAGINAS['/retos']
  ok(!!s && (s.titulo + ' · Semitua').length <= 70 && s.descripcion.length >= 80 && s.descripcion.length <= 200, 'SEO: título de ≤70 caracteres con «· Semitua» y descripción de 80 a 200', s ? `${(s.titulo + ' · Semitua').length} / ${s.descripcion.length}` : '')
  const app = leer('src/App.tsx')
  ok(app.includes("import('./pages/Retos')") && app.includes('path="/retos"'), 'App.tsx carga la página de forma perezosa')
  const trad = leer('src/pages/Tradiciones.tsx')
  ok(/id: 'retos', foto: '\/fotos\/retos\.webp'.*ruta: '\/retos', etiqueta: 'GRATIS'/.test(trad), 'Está en Tradiciones con su foto y la etiqueta GRATIS')
  const foto = path.join(RAIZ, 'public/fotos/retos.webp')
  ok(fs.existsSync(foto) && fs.statSync(foto).size < 60_000, 'La foto existe en public/ y pesa menos de 60 KB')
  ok(/usuario: 'jfdelp'/.test(leer('src/pages/Landing.tsx')), 'El crédito de la foto (Unsplash) está en Landing.tsx')
  ok(!leer('src/lib/planUtils.ts').includes("'/retos"), 'No está en RUTAS_PREMIUM')
  const sitemap = fs.existsSync(path.join(RAIZ, 'public/sitemap.xml')) ? leer('public/sitemap.xml') : ''
  ok(sitemap.includes('/retos</loc>'), 'public/sitemap.xml incluye la página')
  const modulo = leer('src/lib/retos.ts').replace(/\/\/.*$/gm, '')
  ok(!/from 'react'|llamarGemini|fetch\(|https?:\/\//.test(modulo), 'La lógica es un módulo puro: sin React, IA ni red')
  const pagina = leer('src/pages/Retos.tsx')
  ok(!/llamarGemini|fetch\(|cacheable/.test(pagina), 'La página no usa IA ni red')
  ok(!/<style|bg-black\//.test(pagina) && !/'es-ES'/.test(pagina) && /localeActual\(\)/.test(pagina), 'Sin CSS dentro del JSX ni «es-ES» fijo; las fechas usan localeActual()')
  ok(/localStorage\.getItem\(CLAVE_RETOS\)/.test(pagina) && /localStorage\.setItem\(CLAVE_RETOS/.test(pagina), 'El avance se guarda solo en localStorage')
  ok(/disabled=\{!puedeMarcar\(progreso, dia, hoy\)\}/.test(pagina), 'El botón de marcar está desactivado en los días que aún no han llegado')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
