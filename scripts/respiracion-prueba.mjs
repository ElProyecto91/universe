#!/usr/bin/env node
// scripts/respiracion-prueba.mjs
// ============================================================
// Verifica «Respiración guiada con burbuja» (/respiracion-guiada) sin navegador:
//   · Cada ritmo (caja 4·4·4·4, 4-7-8, coherente 5·5) construye las fases exactas, con la duración pedida (al menos un ciclo).
//   · Las retenciones: tres rondas de seis respiraciones lentas (4 s) antes de cada retención (nunca hiperventilación), topes
//     30→[30,30,30], 60→[30,45,60], 90→[30,60,90], la retención solo se puede cortar en su fase y las demás no.
//   · El reloj: faseEn en los límites de cada fase, terminado al final, numeroGrande (cuenta atrás; sube en la retención),
//     tiempoRestante y rondaDe.
//   · La burbuja es continua entre fases (el tamaño al acabar una es el de la siguiente) y siempre dentro de los límites.
//   · Seguridad: solo las retenciones llevan aviso obligatorio y el aviso cubre agua, conducir, embarazo, epilepsia, corazón y mareo.
//   · Todo está traducido, sin IA ni red, sin predicción ni promesas de salud, y enlazado: ruta, Tradiciones, foto, créditos y SEO.
// Uso: node scripts/respiracion-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'respiracion-'))
const salida = path.join(carpeta, 'c.mjs')
await build({
  stdin: { contents: "export * from './src/lib/respiracion'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const R = await import(pathToFileURL(salida).href)

const resumen = fases => fases.map(f => `${f.tipo[0]}${f.segundos}`).join(' ')
const total = fases => fases.reduce((a, f) => a + f.segundos, 0)

// ── Ritmos suaves ──────────────────────────────────────────
{
  const caja = R.construirSesion('caja', { minutos: 1 })
  ok(caja[0].tipo === 'libre' && caja[0].segundos === R.PREPARACION_S, 'La sesión empieza con unos segundos de preparación')
  ok(resumen(caja.slice(1, 5)) === 'i4 m4 e4 p4', 'Caja: inhala 4, mantén 4, exhala 4, pausa 4', resumen(caja.slice(1, 5)))
  ok(total(caja) - R.PREPARACION_S === 64, 'Caja de 1 minuto: cuatro ciclos de 16 s (64 s)', String(total(caja) - 3))
  const c478 = R.construirSesion('478', { minutos: 3 })
  ok(resumen(c478.slice(1, 4)) === 'i4 m7 e8', '4-7-8: inhala 4, mantén 7, exhala 8', resumen(c478.slice(1, 4)))
  ok(total(c478) - 3 === 171, '4-7-8 de 3 minutos: nueve ciclos de 19 s (9,5 se redondea a 9)', String(total(c478) - 3))
  const coh = R.construirSesion('coherente', { minutos: 5 })
  ok(resumen(coh.slice(1, 3)) === 'i5 e5', 'Coherente: inhala 5, exhala 5')
  ok(total(coh) - 3 === 300, 'Coherente de 5 minutos: 30 ciclos de 10 s = 5:00', String(total(coh) - 3))
  ok(coh.slice(1).filter(f => f.tipo === 'inhalar').length * 2 === 60, 'Coherente: seis respiraciones por minuto')
  for (const id of ['caja', '478', 'coherente']) {
    for (const min of R.DURACIONES_MIN) {
      const f = R.construirSesion(id, { minutos: min })
      const real = (total(f) - 3) / 60
      ok(Math.abs(real - min) <= 0.5 * (R.segundosDeCiclo(R.buscarModo(id).ciclo) / 60) + 1e-9, `${id} ${min} min: queda a media vuelta o menos de lo pedido`, real.toFixed(2))
    }
  }
  const largo = R.construirSesion('478', { minutos: 0 })
  ok(largo.length >= 4, 'Aun con 0 minutos hay al menos un ciclo completo')
  ok(R.construirSesion('no-existe').length === 0, 'Un ritmo desconocido da una sesión vacía')
  ok(R.construirSesion('caja').length === R.construirSesion('caja', { minutos: 3 }).length, 'Sin opciones se usan 3 minutos')
}

// ── Retenciones ────────────────────────────────────────────
{
  ok(JSON.stringify(R.topesDeRetencion(30)) === '[30,30,30]', 'Tope 30 → 30·30·30')
  ok(JSON.stringify(R.topesDeRetencion(60)) === '[30,45,60]', 'Tope 60 → 30·45·60')
  ok(JSON.stringify(R.topesDeRetencion(90)) === '[30,60,90]', 'Tope 90 → 30·60·90')
  for (const max of R.RETENCIONES_MAX) {
    const f = R.construirSesion('retenciones', { retencionMax: max })
    const ret = f.filter(x => x.retencion)
    ok(ret.length === 3, `Tope ${max}: tres retenciones`)
    ok(ret.every((x, i) => x.segundos === R.topesDeRetencion(max)[i] && x.ronda === i + 1 && x.tipo === 'mantener'), `Tope ${max}: cada retención es un «mantén» con su tope y su ronda`)
    ok(Math.max(...ret.map(x => x.segundos)) === max && ret[0].segundos === 30, `Tope ${max}: empieza en 30 s y llega al tope`)
    // Antes de cada retención: seis respiraciones lentas de 4 s y una inhalación de 4 s; después, una exhalación de 6 s
    let bien = true
    f.forEach((x, i) => {
      if (!x.retencion) return
      const antes = f.slice(i - 13, i)
      bien = bien && antes.length === 13 && antes.every(a => a.segundos === R.SEGUNDOS_RESPIRACION_LENTA && (a.tipo === 'inhalar' || a.tipo === 'exhalar'))
      bien = bien && antes[0].tipo === 'inhalar' && antes[12].tipo === 'inhalar' && f[i + 1].tipo === 'exhalar' && f[i + 1].segundos === R.SEGUNDOS_EXHALACION_FINAL
    })
    ok(bien, `Tope ${max}: cada retención va tras seis respiraciones lentas y una inhalación de 4 s (nunca hiperventilación) y se sale con exhalación de 6 s`)
    ok(f.filter(x => x.tipo === 'libre' && x.texto === 'Respira con normalidad').length === 2, `Tope ${max}: un descanso entre rondas, no al final`)
    ok(f.every(x => x.tipo !== 'inhalar' && x.tipo !== 'exhalar' || x.segundos >= 4), `Tope ${max}: ninguna inhalación ni exhalación dura menos de 4 s (sin respiración rápida)`)
  }
  const f = R.construirSesion('retenciones')
  ok(f.filter(x => x.retencion).every(x => x.segundos <= 90), 'Ninguna retención pasa de 90 s')
  ok(R.RETENCIONES_MAX.join() === '30,60,90', 'Los topes que se ofrecen son 30, 60 y 90 s')
}

// ── El reloj ───────────────────────────────────────────────
{
  const f = R.construirSesion('caja', { minutos: 1 })
  const m0 = R.faseEn(f, 0)
  ok(m0.indice === 0 && m0.restanteMs === 3000 && !m0.terminado, 'A 0 ms estamos en la preparación')
  ok(R.faseEn(f, 2999).indice === 0 && R.faseEn(f, 3000).indice === 1, 'La fase cambia justo a los 3000 ms')
  ok(R.faseEn(f, 3000).fase.tipo === 'inhalar' && R.faseEn(f, 7000).fase.tipo === 'mantener' && R.faseEn(f, 11000).fase.tipo === 'exhalar' && R.faseEn(f, 15000).fase.tipo === 'pausar', 'Inhalar, mantener, exhalar y pausar a su hora')
  const fin = R.duracionMs(f)
  ok(!R.faseEn(f, fin - 1).terminado && R.faseEn(f, fin).terminado && R.faseEn(f, fin + 99999).terminado, 'Termina exactamente al final')
  ok(R.numeroGrande(R.faseEn(f, 3000)) === 4 && R.numeroGrande(R.faseEn(f, 6999)) === 1 && R.numeroGrande(R.faseEn(f, 4000)) === 3 && R.numeroGrande(R.faseEn(f, 7000)) === 4, 'El número grande cuenta atrás de 4 a 1 y se reinicia en cada fase')
  ok(R.numeroGrande(R.faseEn(f, fin - 1)) >= 1, 'El número grande nunca baja de 1')
  ok(R.tiempoRestante(f, 0) === '1:07' && R.tiempoRestante(f, fin) === '0:00' && R.tiempoRestante(f, fin + 5000) === '0:00', 'Tiempo restante en m:ss y sin pasarse de 0:00', R.tiempoRestante(f, 0))
  ok(R.rondaDe(R.faseEn(f, 3000)) === null, 'Los ritmos suaves no tienen rondas')

  const r = R.construirSesion('retenciones', { retencionMax: 60 })
  let t = 0, idx = r.findIndex(x => x.retencion)
  for (let i = 0; i < idx; i++) t += r[i].segundos * 1000
  const mr = R.faseEn(r, t + 5000)
  ok(mr.fase.retencion && R.numeroGrande(mr) === 5 && R.numeroGrande(R.faseEn(r, t)) === 0, 'En la retención el número sube desde 0 (5 s → 5)')
  ok(JSON.stringify(R.rondaDe(mr)) === '{"ronda":1,"total":3}', 'rondaDe da la ronda 1 de 3')
  const inicio = 1_000_000
  const ahora = inicio + t + 5000
  const nuevo = R.acortarRetencion(inicio, r, ahora)
  const despues = R.faseEn(r, ahora - nuevo)
  ok(despues.fase.tipo === 'exhalar' && despues.transcurridoMs === 0, '«Respirar ya» salta a la exhalación final al instante')
  ok(R.acortarRetencion(inicio, r, inicio + 2000) === inicio, '«Respirar ya» no hace nada fuera de una retención')
  ok(R.acortarRetencion(inicio, r, inicio + R.duracionMs(r) + 1) === inicio, '«Respirar ya» no hace nada con la sesión acabada')
  ok(R.tiempoRestante(r, 0) !== '0:00', 'El tiempo restante de las retenciones se cuenta con su tope')
}

// ── La burbuja ─────────────────────────────────────────────
{
  let bien = true, dentro = true
  for (const id of ['caja', '478', 'coherente', 'retenciones']) {
    const f = R.construirSesion(id, { minutos: 3, retencionMax: 90 })
    for (let i = 0; i < f.length; i++) {
      dentro = dentro && f[i].desde >= R.ESCALA_MIN - 1e-9 && f[i].desde <= R.ESCALA_MAX && f[i].hasta >= R.ESCALA_MIN - 1e-9 && f[i].hasta <= R.ESCALA_MAX
      if (i > 0) bien = bien && Math.abs(f[i - 1].hasta - f[i].desde) < 1e-9
      if (f[i].tipo === 'inhalar') bien = bien && f[i].hasta > f[i].desde
      if (f[i].tipo === 'exhalar') bien = bien && f[i].hasta < f[i].desde
      if (f[i].tipo === 'mantener') bien = bien && f[i].hasta === f[i].desde
    }
  }
  ok(bien, 'La burbuja es continua entre fases: crece al inhalar, se encoge al exhalar y se queda quieta al mantener')
  ok(dentro, 'La burbuja siempre está entre el tamaño mínimo y el máximo')
}

// ── Seguridad ──────────────────────────────────────────────
{
  ok(R.MODOS.filter(m => m.requiereAviso).map(m => m.id).join() === 'retenciones', 'Solo las retenciones largas exigen leer el aviso')
  const aviso = R.AVISO_RETENCION.join(' ').toLowerCase()
  for (const [palabra, nombre] of [['agua', 'el agua'], ['conduciendo', 'conducir'], ['de pie', 'estar de pie'], ['embarazo', 'el embarazo'], ['epilepsia', 'la epilepsia'], ['corazón', 'el corazón'], ['tensión', 'la tensión'], ['sanitario', 'consultar a un profesional'], ['mareo', 'el mareo'], ['hormigueo', 'el hormigueo'], ['tope, no una meta', 'que el tiempo es un tope']]) {
    ok(aviso.includes(palabra), `El aviso menciona ${nombre}`)
  }
  ok(R.MODOS.length === 4 && new Set(R.MODOS.map(m => m.id)).size === 4, 'Hay cuatro ritmos sin repetir')
}

// ── Textos, traducciones y enlaces ─────────────────────────
{
  const lib = leer('src/lib/respiracion.ts'), pag = leer('src/pages/RespiracionGuiada.tsx'), son = leer('src/lib/sonidoRespiracion.ts')
  const textos = [...R.MODOS.flatMap(m => [m.nombre, m.resumen]), ...R.AVISO_RETENCION, ...new Set(R.construirSesion('retenciones').map(f => f.texto)), ...new Set(R.construirSesion('caja').map(f => f.texto))]
  const prediccion = /\b(vas a|te curar[áa]|curar[áa]|cura |sanar[áa]|adelgaz|tu futuro|te traer[áa] suerte|sin riesgo|seguro para todos)/i
  const mala = [...textos, pag].filter(x => prediccion.test(x))
  ok(mala.length === 0, 'Ningún texto promete curación, suerte ni predice', mala.length ? String(mala[0]).slice(0, 80) : '')
  ok(!/wim\s*hof/i.test(lib + pag + son), 'No se usa el nombre «Wim Hof»')
  const idiomas = ['en', 'pt', 'fr', 'it', 'de']
  for (const area of ['ui', 'contenido']) {
    const ds = idiomas.map(l => JSON.parse(leer(`src/i18n/diccionarios/${l}/${area}.json`)))
    const claves = new Set()
    for (const d of ds) for (const k of Object.keys(d)) claves.add(k)
    void claves
  }
  const dicc = l => ({ ...JSON.parse(leer(`src/i18n/diccionarios/${l}/ui.json`)), ...JSON.parse(leer(`src/i18n/diccionarios/${l}/contenido.json`)) })
  const aTraducir = [...R.MODOS.flatMap(m => [m.nombre, m.resumen]), ...R.AVISO_RETENCION, 'Inhala', 'Mantén', 'Exhala', 'Pausa', 'Prepárate', 'Respira con normalidad', 'Respirar ya', 'Ronda {0} de {1}', 'Has terminado', 'Sonido suave', 'Comenzar', 'Terminar', 'Antes de empezar', 'Hasta {0} s o hasta que lo necesites', 'Sigue el ritmo de la burbuja', 'Burbuja que respira contigo · Sonido suave']
  for (const l of idiomas) {
    const d = dicc(l)
    const IGUAL = new Set(['Pausa', 'Ronda {0} de {1}', 'Terminar'])  // se escriben igual en algunos idiomas
    const faltan = aTraducir.filter(t => !d[t] || (d[t] === t && !IGUAL.has(t)))
    ok(faltan.length === 0, `Traducidos al ${l}`, faltan.slice(0, 2).join(' | '))
  }
  const en = dicc('en')
  const espanol = /\b(el|la|los|las|de|que|con|para|una|por|hasta|cuando|si)\b/i
  ok(aTraducir.filter(t => espanol.test(en[t] ?? '')).length === 0, 'El inglés no deja palabras en español', aTraducir.filter(t => espanol.test(en[t] ?? '')).join(' | '))

  ok(/\.\/lib\/respiracion|lib\/respiracion/.test(pag) && !/llamarGemini|fetch\(|XMLHttpRequest|supabase/i.test(lib + pag + son), 'Sin IA ni red: no usa llamarGemini, fetch ni Supabase')
  ok(!/generativelanguage|http[s]?:\/\//i.test(lib + pag + son.replace(/https?:\/\/www\.w3\.org[^'"]*/g, '')), 'Sin enlaces externos')
  ok(/AVISO_RETENCION/.test(pag) && /type="checkbox"/.test(pag) && /disabled=\{!/.test(pag), 'La pantalla exige marcar la casilla del aviso antes de empezar')
  ok(/prefers-reduced-motion|matchMedia/.test(pag), 'Respeta «reducir movimiento»')
  ok(/wakeLock/.test(pag), 'Mantiene la pantalla encendida durante la sesión')
  ok(/visibilitychange/.test(pag) && /acortarRetencion/.test(pag), 'Si se sale de la app en una retención, se corta')
  ok(/role="dialog"/.test(pag), 'La sesión es un diálogo accesible')

  const app = leer('src/App.tsx'), trad = leer('src/pages/Tradiciones.tsx'), land = leer('src/pages/Landing.tsx'), seo = leer('src/lib/seoPaginas.ts')
  ok(/path="\/respiracion-guiada" element=\{<RespiracionGuiada \/>\}/.test(app) && /cargaPerezosa\(\(\) => import\('\.\/pages\/RespiracionGuiada'\)\)/.test(app), 'Ruta con carga perezosa en App.tsx')
  ok(!/RUTAS_PREMIUM[^\]]*respiracion/.test(leer('src/lib/planUtils.ts')), 'No es de pago')
  const tar = trad.match(/\{ id: 'respiracion-guiada'[^\n]*/)?.[0] ?? ''
  const foto = tar.match(/foto: '([^']+)'/)?.[1]
  ok(tar.includes("ruta: '/respiracion-guiada'") && tar.includes("etiqueta: 'GRATIS'") && foto && fs.existsSync(path.join(RAIZ, 'public', foto)), 'Tarjeta en Tradiciones con su foto y etiqueta GRATIS', foto)
  ok(land.includes("usuario: 'alexas_fotos'"), 'Crédito de la foto en Landing')
  ok(/'\/respiracion-guiada': \{ titulo: '([^']{10,64})', descripcion: '([^']{80,200})' \}/.test(seo), 'SEO: título de hasta 64 y descripción de 80 a 200 caracteres')
  const sitemap = leer('public/sitemap.xml')
  ok(sitemap.includes('/respiracion-guiada'), 'Está en el mapa del sitio')
}

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLO(S)`)
process.exit(fallos === 0 ? 0 : 1)
