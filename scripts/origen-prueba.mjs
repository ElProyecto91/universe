#!/usr/bin/env node
// scripts/origen-prueba.mjs
// ============================================================
// Verifica sin navegador de dónde se dice que llega una visita (src/lib/origen.ts):
//   · `?utm_source=` y `?ref=` mandan sobre el referrer; `utm_campaign` es la campaña.
//   · El referrer se reduce al DOMINIO: nunca se guarda la ruta, el «?» ni nada que vaya detrás.
//   · Las redes y buscadores con varios dominios (l.instagram.com, t.co, google.es…) cuentan como una sola fuente.
//   · Llegar desde la propia web, o sin referrer, es «directo».
//   · Lo que escribe cualquiera en la URL se limpia (minúsculas, sin símbolos, 40 caracteres) antes de guardarse.
//   · Nada se escribe en el almacén hasta que se llama a `origenParaEvento` (que solo se llama con consentimiento),
//     y dentro de una sesión el origen no cambia.
//   · useAnalytics lo llama después de comprobar el consentimiento y tolera que las columnas aún no existan.
// Uso: node scripts/origen-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'origen-'))
const salida = path.join(carpeta, 'o.mjs')
await build({
  stdin: { contents: "export * from './src/lib/origen'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const O = await import(pathToFileURL(salida).href)
const HOST = 'www.semitua.com'
const d = (search, referrer = '') => O.detectarOrigen(search, referrer, HOST)

console.log('── Enlaces con etiqueta ──')
let r = d('?utm_source=instagram&utm_campaign=carta-del-dia')
ok(r.origen === 'instagram' && r.campana === 'carta-del-dia', 'utm_source y utm_campaign', JSON.stringify(r))
r = d('?ref=ig')
ok(r.origen === 'ig' && r.campana === null, 'ref= como fuente corta (enlace de la biografía)', JSON.stringify(r))
r = d('?utm_source=tiktok', 'https://www.google.com/')
ok(r.origen === 'tiktok', 'la etiqueta del enlace manda sobre el referrer')
r = d('?utm_campaign=solo-campana')
ok(r.origen === 'directo' && r.campana === 'solo-campana', 'una campaña sin fuente conserva la campaña', JSON.stringify(r))

console.log('── Referrer: solo el dominio ──')
r = d('', 'https://www.google.es/search?q=mi+carta+natal+lucia+garcia&hl=es')
ok(r.origen === 'google', 'google.es → google', JSON.stringify(r))
ok(!JSON.stringify(r).includes('lucia') && !JSON.stringify(r).includes('search'), 'no queda rastro de la búsqueda ni de la ruta')
ok(d('', 'https://l.instagram.com/?u=https%3A%2F%2Fsemitua.com%2Fhoy&e=AT0').origen === 'instagram', 'l.instagram.com → instagram')
ok(d('', 'https://lm.facebook.com/l.php?u=x').origen === 'facebook', 'lm.facebook.com → facebook')
ok(d('', 'https://t.co/AbCdEf').origen === 'x', 't.co → x')
ok(d('', 'https://www.youtube.com/watch?v=123').origen === 'youtube', 'youtube')
ok(d('', 'https://duckduckgo.com/').origen === 'duckduckgo', 'duckduckgo')
ok(d('', 'https://blog.ejemplo.org/articulo/privado?x=1').origen === 'blog.ejemplo.org', 'una web cualquiera: solo su dominio', d('', 'https://blog.ejemplo.org/articulo/privado?x=1').origen)

console.log('── Directo ──')
ok(d('').origen === 'directo', 'sin referrer ni etiqueta → directo')
ok(d('', 'https://www.semitua.com/universo').origen === 'directo', 'venir de la propia web (recarga) → directo')
ok(d('', 'https://semitua.com/').origen === 'directo', 'semitua.com sin www → directo')
ok(O.detectarOrigen('', 'https://preview-abc.vercel.app/x', 'preview-abc.vercel.app').origen === 'directo', 'el dominio propio de una vista previa → directo')
ok(d('', 'esto no es una url').origen === 'directo', 'un referrer roto no rompe nada')
ok(d('%%%?===&&&').origen === 'directo', 'una consulta rota no rompe nada')

console.log('── Limpieza de lo que escribe cualquiera ──')
ok(O.limpiar('  Instagram Reel!! ') === 'instagram-reel', 'minúsculas, espacios y símbolos fuera', O.limpiar('  Instagram Reel!! '))
ok(O.limpiar('<script>alert(1)</script>') === 'script-alert-1-script', 'sin etiquetas ni paréntesis', O.limpiar('<script>alert(1)</script>'))
ok(O.limpiar('a'.repeat(200)).length === 40, 'máximo 40 caracteres')
ok(O.limpiar('') === null && O.limpiar(null) === null && O.limpiar('---') === null, 'vacío o solo símbolos → null')
ok(O.limpiar('Campaña ñandú') === 'campa-a-and', 'los caracteres no ASCII no se guardan', O.limpiar('Campaña ñandú'))
r = d('?utm_source=' + encodeURIComponent('x'.repeat(300)))
ok(r.origen.length <= 40, 'una fuente enorme se recorta')

console.log('── Sesión y consentimiento ──')
const almacen = () => { const datos = {}; return { getItem: k => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = String(v) }, datos } }
let a = almacen()
O.iniciarCapturaDeOrigen('?utm_source=instagram&utm_campaign=reel-1', '', HOST)
ok(Object.keys(a.datos).length === 0, 'capturar al arrancar no escribe nada en el dispositivo')
let o1 = O.origenParaEvento(a, true)
ok(o1.origen === 'instagram' && o1.campana === 'reel-1', 'la sesión nueva usa el origen capturado', JSON.stringify(o1))
ok(Object.keys(a.datos).length === 1, 'solo entonces se guarda (una clave)')
let o2 = O.origenParaEvento(a, false)
ok(o2.origen === 'instagram' && o2.campana === 'reel-1', 'dentro de la sesión el origen no cambia')
O.iniciarCapturaDeOrigen('?utm_source=otro', '', HOST) // otra carga de la página en la misma sesión
ok(O.origenParaEvento(a, false).origen === 'instagram', 'recargar con otra etiqueta no cambia el origen de una sesión en curso')
let o3 = O.origenParaEvento(a, true)
ok(o3.origen === 'directo', 'tras recargar dentro de una sesión, la siguiente sesión (30 min parado) cuenta como directo y no hereda la etiqueta de la recarga', JSON.stringify(o3))
O.iniciarCapturaDeOrigen('?utm_source=youtube', '', HOST)
let o4 = O.origenParaEvento(a, true)
ok(o4.origen === 'youtube', 'una sesión nueva que abre una carga nueva usa el origen de esa carga', JSON.stringify(o4))
let o5 = O.origenParaEvento(a, true)
ok(o5.origen === 'directo' && o5.campana === null, 'otra sesión nueva sin carga nueva cuenta como directo')
let b = almacen(); b.setItem(O.CLAVE_ORIGEN, '{roto')
O.iniciarCapturaDeOrigen('', '', HOST)
ok(O.origenParaEvento(b, false).origen === 'directo', 'un valor guardado roto no rompe nada')
let c = almacen(); c.setItem = () => { throw new Error('sin almacenamiento') }
O.iniciarCapturaDeOrigen('?ref=x', '', HOST)
ok(O.origenParaEvento(c, true).origen === 'x', 'sin almacenamiento sigue devolviendo el origen')

console.log('── Integración ──')
const hook = fs.readFileSync(path.join(RAIZ, 'src/hooks/useAnalytics.ts'), 'utf8')
const iConsent = hook.indexOf('analiticasPermitidas()')
const iOrigen = hook.indexOf('origenParaEvento(')
ok(iConsent > 0 && iOrigen > iConsent, 'useAnalytics calcula el origen después de comprobar el consentimiento')
ok(/sinColumnasNuevas/.test(hook) && /origen\|campana/.test(hook), 'si las columnas aún no existen, el evento se guarda sin ellas')
const main = fs.readFileSync(path.join(RAIZ, 'src/main.tsx'), 'utf8')
ok(/iniciarCapturaDeOrigen\(window\.location\.search, document\.referrer/.test(main), 'main.tsx captura el origen al arrancar')
const origenTs = fs.readFileSync(path.join(RAIZ, 'src/lib/origen.ts'), 'utf8')
ok(!/(localStorage|sessionStorage|document\.cookie|fetch\()/.test(origenTs.replace(/\/\/.*$/gm, '')), 'origen.ts no toca el almacenamiento ni la red por su cuenta')
const migracion = fs.readdirSync(path.join(RAIZ, 'supabase/migrations')).filter(f => /analytics_origen/.test(f))
ok(migracion.length === 1, 'existe la migración de las columnas de origen')
const sql = migracion.length ? fs.readFileSync(path.join(RAIZ, 'supabase/migrations', migracion[0]), 'utf8') : ''
ok(/add column if not exists origen/.test(sql) && /add column if not exists campana/.test(sql), 'la migración es idempotente')
ok(/length\(coalesce\(origen, ''\)\) <= 40/.test(sql) && /length\(coalesce\(campana, ''\)\) <= 40/.test(sql), 'la política limita la longitud de origen y campaña')
ok(/security_invoker = true/.test(sql), 'la vista v_origenes respeta los permisos de quien consulta')
ok(!/\b(revoke|drop table|drop column|truncate)\b/i.test(sql), 'la migración no quita permisos ni borra nada')

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`)
process.exit(fallos ? 1 : 0)
