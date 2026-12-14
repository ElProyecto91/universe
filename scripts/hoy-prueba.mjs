#!/usr/bin/env node
// scripts/hoy-prueba.mjs
// ============================================================
// Verifica «Tu cielo de hoy» (/hoy) sin navegador:
//   · El número del día es siempre de 1 a 9 y tiene texto.
//   · La carta es estable en el día, distinta cada día (nunca la misma dos días seguidos), recorre las 22 cartas
//     en cada ciclo, cambia de un signo a otro y su lámina existe en public/.
//   · La afirmación existe para los 12 signos y para quien no tiene signo.
//   · La racha de días: suma si vuelves al día siguiente, no se rompe en un cambio de mes, año o bisiesto, se reinicia
//     si faltas un día, no se rompe con el reloj atrasado y no se fía de lo guardado.
//   · El cielo (luna, Mercurio, próxima fase) es coherente y barato de calcular.
//   · Nada de IA ni de red: la página es gratis por visita. Ningún texto predice.
//   · Está enlazada: ruta, SEO, sitemap y atajo de la app.
// Uso: node scripts/hoy-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'hoy-'))
const salida = path.join(carpeta, 'h.mjs')
await build({
  stdin: {
    contents: "export * from './src/lib/hoy'; export * from './src/lib/seoPaginas'; export { SIGNOS } from './src/lib/efemerides'; export { estadoRetrogrado, proximaLuna } from './src/lib/calendarioAstral'; export { AFIRMACIONES } from './src/lib/motores/afirmaciones'; export { DIGITOS } from './src/lib/numerosAngelicales'; export { ARCANOS_MAYORES } from './src/lib/motores/tarotDiario'",
    resolveDir: RAIZ, loader: 'ts',
  },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', jsx: 'automatic',
})
const H = await import(pathToFileURL(salida).href)

/** Mediodía local del día n-ésimo desde el 1 de enero de 2026 */
const dia = n => new Date(2026, 0, 1 + n, 12, 0, 0)
const CLAVES = [null, ...H.SIGNOS]

console.log('── Fechas y número del día ──')
ok(H.fechaLocal(new Date(2026, 11, 14, 23, 59)) === '2026-12-14', 'La fecha local no salta de día a las 23:59')
ok(H.diasHasta(new Date(2026, 11, 14, 23, 59), new Date(2026, 11, 15, 0, 1)) === 1, 'Dos minutos después de medianoche ya es «mañana»')
ok(H.diasHasta(new Date(2026, 11, 14, 0, 1), new Date(2026, 11, 14, 23, 59)) === 0, 'Dentro del mismo día son 0 días')
ok(H.numeroDelDia(new Date(2026, 11, 14)) === 9, '14/12/2026 → 1+4+1+2+2+0+2+6 = 18 → 9')
ok(H.numeroDelDia(new Date(2027, 0, 1)) === 4, '1/1/2027 → 2+0+2+7+0+1+0+1 = 13 → 4')
{
  let rango = true, texto = true
  for (let i = 0; i < 1200; i++) {
    const n = H.numeroDelDia(dia(i))
    if (!(Number.isInteger(n) && n >= 1 && n <= 9)) rango = false
    if (!H.DIGITOS[String(n)]) texto = false
  }
  ok(rango, 'El número del día siempre está entre 1 y 9 (1.200 días)')
  ok(texto, 'Cada número del día tiene su texto')
}

console.log('\n── La carta del día ──')
{
  const igualMismoDia = CLAVES.every(s => H.cartaDelDia(new Date(2026, 5, 1, 0, 5), s).nombre === H.cartaDelDia(new Date(2026, 5, 1, 23, 55), s).nombre)
  ok(igualMismoDia, 'A las 00:05 y a las 23:55 sale la misma carta (estable todo el día)')

  const DIAS = 1000
  for (const s of CLAVES) {
    const cartas = Array.from({ length: DIAS }, (_, i) => H.cartaDelDia(dia(i), s).nombre)
    let repetida = -1
    for (let i = 1; i < DIAS; i++) if (cartas[i] === cartas[i - 1]) { repetida = i; break }
    ok(repetida === -1, `${s ?? 'Sin signo'}: nunca la misma carta dos días seguidos (${DIAS} días)`, repetida === -1 ? '' : `día ${repetida}`)
  }

  // Cada ciclo de 22 días alineado con el día civil contiene las 22 cartas
  const base = H.diaCivil('2026-01-01')
  const inicioCiclo = Math.ceil(base / 22) * 22 - base // primer día de 2026 que abre un ciclo
  let completos = true, ciclos = 0
  for (const s of CLAVES) {
    for (let c = 0; c < 20; c++) {
      const vistas = new Set()
      for (let k = 0; k < 22; k++) vistas.add(H.cartaDelDia(dia(inicioCiclo + c * 22 + k), s).nombre)
      if (vistas.size !== 22) completos = false
      ciclos++
    }
  }
  ok(completos, `En cada ciclo de 22 días salen las 22 cartas, sin repetir (${ciclos} ciclos)`)

  let iguales = 0, total = 0
  for (let i = 0; i < 400; i++) for (let a = 0; a < H.SIGNOS.length; a++) for (let b = a + 1; b < H.SIGNOS.length; b++) {
    total++
    if (H.cartaDelDia(dia(i), H.SIGNOS[a]).nombre === H.cartaDelDia(dia(i), H.SIGNOS[b]).nombre) iguales++
  }
  const prop = iguales / total
  ok(prop > 0.02 && prop < 0.08, 'Dos signos distintos coinciden en la carta cerca de 1 de cada 22 días (sale distinta para cada signo)', `${(prop * 100).toFixed(1)} %`)

  const cuenta = {}
  for (let i = 0; i < 22 * 40; i++) { const n = H.cartaDelDia(dia(i), 'Leo').nombre; cuenta[n] = (cuenta[n] || 0) + 1 }
  ok(Object.keys(cuenta).length === 22 && Object.values(cuenta).every(v => v === 40 || v === 41 || v === 39), 'Reparto parejo: cada carta sale unas 40 veces en 880 días', Object.values(cuenta).join(','))

  const c = H.cartaDelDia(dia(10), 'Virgo')
  ok(!!c.nombre && !!c.keywords && !!c.mensaje && !!c.numero, 'La carta trae nombre, número, palabras clave y mensaje')
  const laminas = new Set()
  for (let i = 0; i < 22; i++) laminas.add(H.cartaDelDia(dia(inicioCiclo + i), 'Aries').imagen)
  ok(laminas.size === 22 && [...laminas].every(r => fs.existsSync(path.join(RAIZ, 'public', r))), 'Las 22 láminas son distintas y existen en public/')
  ok(H.cartaDelDia(dia(5), 'Inventado').nombre === H.cartaDelDia(dia(5), null).nombre, 'Un signo inválido se trata como «sin signo»')
}

console.log('\n── La afirmación ──')
{
  ok(H.SIGNOS.every(s => (H.AFIRMACIONES[s] || []).length > 0) && (H.AFIRMACIONES.Universal || []).length > 0, 'Hay afirmaciones para los 12 signos y una universal')
  ok(CLAVES.every(s => { const a = H.afirmacionDelDia(dia(3), s); return typeof a === 'string' && a.length > 20 }), 'Todas dan una afirmación')
  const a1 = H.afirmacionDelDia(dia(3), 'Leo'), a2 = H.afirmacionDelDia(dia(3), 'Leo')
  ok(a1 === a2 && H.AFIRMACIONES.Leo.includes(a1), 'Es estable y sale del propio signo')
  ok(H.AFIRMACIONES.Universal.includes(H.afirmacionDelDia(dia(3), null)), 'Sin signo sale de las universales')
}

console.log('\n── La racha de días ──')
{
  const r1 = H.registrarVisita(null, '2026-12-14')
  ok(r1.racha === 1 && r1.mejor === 1 && r1.ultimo === '2026-12-14', 'La primera visita empieza en 1')
  ok(H.registrarVisita(r1, '2026-12-14') === r1, 'Volver el mismo día no suma')
  const r2 = H.registrarVisita(r1, '2026-12-15')
  ok(r2.racha === 2 && r2.mejor === 2, 'Volver al día siguiente suma')
  const r4 = H.registrarVisita(H.registrarVisita(r2, '2026-12-16'), '2026-12-17')
  ok(r4.racha === 4, 'Cuatro días seguidos = 4')
  const rota = H.registrarVisita(r4, '2026-12-19')
  ok(rota.racha === 1 && rota.mejor === 4, 'Faltar un día reinicia la racha pero guarda la mejor', JSON.stringify(rota))
  ok(H.registrarVisita(r4, '2026-12-12') === r4, 'Con el reloj atrasado no se rompe ni se suma')
  ok(H.registrarVisita({ ultimo: '2026-02-28', racha: 3, mejor: 3 }, '2026-03-01').racha === 4, 'Cambio de mes (28 feb → 1 mar) sigue la racha')
  ok(H.registrarVisita({ ultimo: '2028-02-28', racha: 3, mejor: 3 }, '2028-02-29').racha === 4, 'El 29 de febrero bisiesto cuenta')
  ok(H.registrarVisita({ ultimo: '2028-02-29', racha: 4, mejor: 4 }, '2028-03-01').racha === 5, '29 feb → 1 mar sigue la racha')
  ok(H.registrarVisita({ ultimo: '2026-12-31', racha: 9, mejor: 9 }, '2027-01-01').racha === 10, 'Cambio de año sigue la racha')
  ok(H.registrarVisita({ ultimo: '2026-03-28', racha: 2, mejor: 2 }, '2026-03-29').racha === 3 && H.registrarVisita({ ultimo: '2026-10-24', racha: 2, mejor: 2 }, '2026-10-25').racha === 3, 'Los cambios de hora (marzo y octubre) no rompen la racha')

  const guardado = JSON.stringify(rota)
  ok(JSON.stringify(H.leerEstadoRacha(guardado)) === guardado, 'Lo guardado se lee igual')
  const malos = [null, '', 'no es json', '{}', '[]', '{"ultimo":"hoy","racha":1,"mejor":1}', '{"ultimo":"2026-12-14","racha":0,"mejor":1}', '{"ultimo":"2026-12-14","racha":3,"mejor":2}', '{"ultimo":"2026-12-14","racha":1.5,"mejor":2}', '{"ultimo":"2026-12-14","racha":"3","mejor":3}', '{"ultimo":20261214,"racha":1,"mejor":1}']
  ok(malos.every(m => H.leerEstadoRacha(m) === null), `Lo guardado dañado se descarta (${malos.length} casos) en vez de romper la página`)
}

console.log('\n── El cielo ──')
{
  const h = H.hoy(dia(347), 'Libra') // 14 dic 2026
  ok(h.fechaIso === '2026-12-14' && h.signo === 'Libra', 'Fecha y signo', `${h.fechaIso} ${h.signo}`)
  ok(h.luna.iluminacion >= 0 && h.luna.iluminacion <= 100 && !!h.luna.nombre && H.SIGNOS.includes(h.luna.signo), 'Luna: fase, signo e iluminación en rango', JSON.stringify(h.luna))
  ok(h.mercurio.retrogrado === false && h.mercurio.proximoInicio instanceof Date && +h.mercurio.proximoInicio > +dia(347), 'El 14 dic 2026 Mercurio va directo y se anuncia el próximo periodo')
  const enMarzo = H.hoy(new Date(2026, 2, 5, 12), null)
  ok(enMarzo.mercurio.retrogrado === true && enMarzo.mercurio.hasta instanceof Date && +enMarzo.mercurio.hasta > +new Date(2026, 2, 5), 'El 5 mar 2026 Mercurio está retrógrado y se sabe hasta cuándo')
  ok(enMarzo.signo === null, 'Sin signo, signo = null')

  let bien = true, maxDias = 0
  for (let i = 0; i < 400; i++) {
    const a = dia(i), p = H.hoy(a, null).proximaLuna
    if (!(+p.fecha > +a) || p.dias < 0 || p.dias > 8 || !p.titulo || !p.icono) bien = false
    maxDias = Math.max(maxDias, p.dias)
  }
  ok(bien, 'La próxima fase de la Luna es siempre futura y está a 0–8 días (400 días)', `máx. ${maxDias}`)

  const t0 = performance.now()
  for (let i = 0; i < 20; i++) H.hoy(dia(100 + i), 'Leo')
  const ms = (performance.now() - t0) / 20
  ok(ms < 150, 'Calcular la página entera es barato (no calcula el año: eso eran 337 ms)', `${ms.toFixed(1)} ms de media`)
}

console.log('\n── Gratis por visita y sin predicción ──')
{
  const motor = leer('src/lib/hoy.ts')
  ok(!/llamarGemini|gemini|supabase|fetch\(|XMLHttpRequest|navigator\.sendBeacon/i.test(motor), 'src/lib/hoy.ts no usa IA, Supabase ni red')
  const existe = fs.existsSync(path.join(RAIZ, 'src/pages/Hoy.tsx'))
  ok(existe, 'Existe src/pages/Hoy.tsx')
  if (existe) {
    const pagina = leer('src/pages/Hoy.tsx')
    ok(!/llamarGemini|lib\/gemini|generativelanguage/i.test(pagina), 'La página no llama a la IA')
    ok(!/https?:\/\/(?!semitua\.com)/.test(pagina.replace(/https?:\/\/(www\.)?w3\.org[^'"]*/g, '')), 'La página no consulta direcciones externas')
  }
  const PREDICCION = /\b(vas a|va a (ocurrir|pasar|llegar|suceder)|ocurrirá|sucederá|te pasará|llegará|conocerás|encontrarás|tendrás|ganarás|perderás|morirás|enfermarás)\b/i
  const textos = []
  for (const c of H.ARCANOS_MAYORES) textos.push(c.mensaje, c.keywords)
  for (const s of CLAVES) textos.push(...(H.AFIRMACIONES[s ?? 'Universal'] || []))
  textos.push(...Object.values(H.DIGITOS))
  const malo = textos.find(t => PREDICCION.test(t))
  ok(!malo, 'Ningún texto que muestra la página predice', malo ?? '')
}

console.log('\n── Enlazada ──')
{
  const p = H.PAGINAS['/hoy']
  ok(!!p && p.titulo.length + 10 <= 70 && p.descripcion.length >= 40 && p.descripcion.length <= 200, 'SEO de /hoy', p ? `${p.titulo} (${p.descripcion.length} car.)` : 'falta en PAGINAS')
  ok(/path="\/hoy"/.test(leer('src/App.tsx')), 'La ruta /hoy está en App.tsx')
  ok(/<loc>[^<]*\/hoy<\/loc>/.test(leer('public/sitemap.xml')), 'public/sitemap.xml lista /hoy (si falla: node scripts/prerender-seo.mjs --escribir-public tras compilar)')
  ok(/shortcuts\s*:/.test(leer('vite.config.ts')) && /url:\s*'\/hoy'/.test(leer('vite.config.ts')), 'La app instalada tiene un atajo a /hoy')
}

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
