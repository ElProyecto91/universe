#!/usr/bin/env node
// scripts/beta-prueba.mjs
// ============================================================
// Verifica que la beta está preparada como se quiere:
//   · Premium NO se puede obtener sin pagar ni sin el panel: PAGOS_ACTIVOS y EXPERTOS_ACTIVOS apagados, el aviso de cupo
//     no enseña precios ni «Stripe» mientras no se pueda pagar, y la base de datos impide al cliente subirse el plan.
//   · El canal de opiniones (src/lib/opiniones.ts + migración): limpia el texto, acota longitudes, exige texto, espera entre
//     envíos; la tabla tiene RLS, cualquiera escribe, solo una administradora lee y nadie edita ni borra.
//   · La licencia es «todos los derechos reservados» y el README no promete lo contrario.
//   · Legal explica qué se guarda de una opinión y el texto está traducido a los cinco idiomas.
// Uso: node scripts/beta-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'beta-'))
const salida = path.join(carpeta, 'o.mjs')
await build({
  stdin: { contents: "export * from './src/lib/opiniones'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const O = await import(pathToFileURL(salida).href)

console.log('── Premium solo a mano ──')
const plan = leer('src/lib/planUtils.ts')
ok(/export const PAGOS_ACTIVOS = false/.test(plan), 'PAGOS_ACTIVOS está apagado')
ok(/export const EXPERTOS_ACTIVOS = false/.test(plan), 'EXPERTOS_ACTIVOS está apagado')
const pay = leer('src/components/Paywall.tsx')
ok(/PAGOS_ACTIVOS \?/.test(pay), 'el aviso de cupo decide por PAGOS_ACTIVOS')
const fueraDelCondicional = pay.split('PAGOS_ACTIVOS ? (')[0] + pay.split(/\)\s*:\s*\(/).slice(-1)[0]
ok(!/€\d|Stripe/.test(fueraDelCondicional), 'precios y «Stripe» solo salen cuando se puede pagar')
const uni = leer('src/pages/Universo.tsx')
ok(!/desde €/.test(uni), 'Universo no anuncia un precio mientras no se puede pagar')
ok(/próximamente/i.test(uni), 'Universo dice que Premium llega «próximamente»')
const baseline = leer('supabase/migrations/20261106000000_baseline_schema.sql')
ok(/proteger_columnas_profiles/.test(baseline) && /No autorizado para modificar el plan/.test(baseline),
  'la base de datos bloquea que una persona cambie su propio plan (trigger proteger_columnas_profiles)')
const archivosSrc = []
const recorrer = d => { for (const e of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) {
  const r = path.join(d, e.name)
  if (e.isDirectory()) recorrer(r); else if (/\.(ts|tsx)$/.test(e.name)) archivosSrc.push(r)
} }
recorrer('src'); recorrer('api'); recorrer('supabase/functions')
const conPago = archivosSrc.filter(f => /loadStripe|createCheckout|checkout\.stripe|js\.stripe\.com|stripe\.com\/v1/i.test(leer(f)))
ok(conPago.length === 0, 'no hay ningún flujo de pago en el código', conPago.join(', '))

console.log('── Opiniones: texto ──')
ok(O.limpiarOpinion('  hola   \r\n\r\n\r\n\r\nmundo  ') === 'hola\n\nmundo', 'limpia espacios, CRLF y líneas en blanco de más')
ok(O.limpiarOpinion('x'.repeat(5000)).length === O.MAX_OPINION, 'corta al máximo')
ok(O.limpiarOpinion(null) === '' && O.limpiarOpinion(undefined) === '', 'null o undefined dan vacío')
ok(!O.opinionValida('') && !O.opinionValida('  a ') && !O.opinionValida('ab'), 'vacío o menos de 3 letras no es válido')
ok(O.opinionValida('abc') && O.opinionValida('x'.repeat(O.MAX_OPINION)), '3 letras y el máximo sí')
ok(O.opinionValida('x'.repeat(O.MAX_OPINION + 50)), 'un texto demasiado largo se acepta cortado, no se pierde')
ok(O.tipoValido('fallo') && O.tipoValido('idea') && O.tipoValido('otro') && !O.tipoValido('spam') && !O.tipoValido(undefined), 'solo hay tres tipos')
ok(O.TIPOS_OPINION.length === 3 && O.TIPOS_OPINION.every(t => O.tipoValido(t.id)), 'las etiquetas cubren los tres tipos')

console.log('── Opiniones: espera entre envíos ──')
const t0 = 1_700_000_000_000
ok(O.puedeEnviar(0, t0), 'si nunca se envió, se puede')
ok(!O.puedeEnviar(t0, t0 + 1000), 'a 1 s no se puede')
ok(!O.puedeEnviar(t0, t0 + O.ESPERA_ENTRE_ENVIOS_S * 1000 - 1), 'un instante antes del límite no se puede')
ok(O.puedeEnviar(t0, t0 + O.ESPERA_ENTRE_ENVIOS_S * 1000), 'pasado el límite se puede')
ok(O.puedeEnviar(t0 + 999_999, t0), 'con el reloj atrasado no se bloquea para siempre')
ok(O.puedeEnviar(NaN, t0), 'un valor guardado roto no bloquea')

console.log('── Opiniones: base de datos ──')
const mig = leer('supabase/migrations/20261222000000_beta_opiniones.sql')
ok(/create table if not exists public\.beta_opiniones/.test(mig), 'crea la tabla de forma idempotente')
ok(/enable row level security/.test(mig), 'tiene RLS')
ok(/revoke all on table public\.beta_opiniones from anon, authenticated/.test(mig), 'parte de cero permisos')
ok(/grant insert on table public\.beta_opiniones to anon, authenticated/.test(mig), 'cualquiera puede escribir')
ok(/grant select on table public\.beta_opiniones to authenticated/.test(mig) && /admin_users/.test(mig), 'solo una administradora puede leer')
ok(!/grant[^;]*(update|delete)[^;]*beta_opiniones/i.test(mig) && !/for (update|delete)/i.test(mig), 'nadie puede editar ni borrar desde la aplicación')
ok(/user_id is null or user_id = \(select auth\.uid\(\)\)/.test(mig), 'nadie escribe una opinión a nombre de otra persona')
ok(/char_length\(mensaje\) between 3 and 1000/.test(mig), 'el mensaje está acotado en la base de datos')
ok(/on delete cascade/.test(mig), 'la opinión se borra con la cuenta')
ok(!/\bip\b|user_agent|email/i.test(mig.replace(/--.*$/gm, '')), 'no guarda IP, navegador ni correo')

console.log('── Opiniones: formulario y panel ──')
const comp = leer('src/components/OpinionBeta.tsx')
ok(/from\('beta_opiniones'\)\.insert/.test(comp), 'el formulario escribe en beta_opiniones')
ok(!/\.select\(/.test(comp), 'no intenta leer lo que acaba de escribir (no tendría permiso)')
ok(/rutaMedible\(window\.location\.pathname\)/.test(comp), 'guarda solo la ruta (sin «?» ni «#»)')
ok(/rgba\(0,0,0,0\.92\)/.test(comp), 'overlay con el estilo inline de la marca')
ok(/zIndex: 70/.test(comp) && /createPortal\(/.test(comp) && /document\.body/.test(comp), 'el formulario se pinta en document.body y queda por encima del aviso de cookies (PageLayout crea su propio nivel de apilado)')
ok(/aria-modal="true"/.test(comp) && /Escape/.test(comp), 'el diálogo es accesible (aria-modal y Escape)')
ok(!/registrarEvento/.test(comp), 'no depende de las analíticas: la opinión es un envío voluntario')
const panel = leer('src/pages/admin/TabRegistro.tsx')
ok(/cargarOpiniones/.test(panel) && /20261222000000_beta_opiniones/.test(panel), 'el panel enseña las opiniones y avisa si falta la migración')
ok(/OpinionBeta/.test(uni) && /OpinionBeta/.test(leer('src/pages/Perfil.tsx')), 'el botón está en Universo y en Perfil')

console.log('── Idiomas ──')
const motor = leer('src/i18n/motor.ts')
ok(/permitido\(el, true\)/.test(motor) && /paraAtributo && el\.tagName === 'TEXTAREA'/.test(motor),
  'el motor traduce el placeholder de un <textarea> (antes los cuadros de pregunta se quedaban en español)')

console.log('── Licencia y textos ──')
const lic = leer('LICENSE')
ok(/Todos los derechos reservados/.test(lic) && /All rights reserved/.test(lic), 'LICENSE: todos los derechos reservados (es y en)')
ok(/Unsplash/.test(lic) && /GeoNames/.test(lic), 'LICENSE respeta las licencias de fotos y datos de terceros')
ok(!/MIT|Apache|GPL|BSD/.test(lic.replace(/Wikimedia/g, '')), 'LICENSE no concede una licencia abierta')
ok(/LICENSE/.test(leer('README.md')) && /beta/i.test(leer('README.md')), 'el README enlaza la licencia y dice que es beta')
const legal = leer('src/pages/Legal.tsx')
ok(/Opiniones de la beta:/.test(legal), 'Legal explica qué se guarda de una opinión')
const CLAVE = 'si usas el botón «Semitua está en pruebas»'
for (const id of ['en', 'pt', 'fr', 'it', 'de']) {
  const d = JSON.parse(leer(`src/i18n/diccionarios/${id}/contenido.json`))
  ok(Object.keys(d).some(k => k.startsWith(CLAVE)), `Legal: la opinión está traducida (${id})`)
}
for (const es of ['Semitua está en pruebas', 'Tu opinión sobre la beta', 'Apuntarme a la lista de espera', 'Semitua Premium, próximamente']) {
  for (const id of ['en', 'pt', 'fr', 'it', 'de']) {
    const d = JSON.parse(leer(`src/i18n/diccionarios/${id}/ui.json`))
    if (!d[es]) ok(false, `traducción de «${es}» (${id})`)
  }
}
ok(true, 'los textos de la beta están en los cinco idiomas')

console.log('')
console.log(fallos === 0 ? 'TODO CORRECTO' : `HAY ${fallos} FALLO(S)`)
process.exit(fallos === 0 ? 0 : 1)
