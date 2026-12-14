#!/usr/bin/env node
// scripts/push-prueba.mjs
// ============================================================
// Verifica el recordatorio diario (notificaciones push), todo lo que se puede comprobar sin
// un navegador real ni un servicio push de verdad:
//   · api/cron/push-diario.ts: hora local por zona (horario de verano incluido), ventana de envío,
//     una sola vez por día local, paginación, reintentos y limpieza (404/410 borra, otros fallos
//     cuentan y a los 5 se desactiva), tiempo máximo, identificación del cron y claves ausentes.
//   · Los 7 avisos × 6 idiomas: completos, cortos, sin lenguaje de predicción, y que sus rutas existen
//     y son gratuitas.
//   · El cifrado y la firma VAPID de web-push: se genera un envío y se descifra como lo haría el
//     navegador (RFC 8291) y se verifica la firma del JWT con la clave pública.
//   · public/push-sw.js: qué enseña con cada carga, y que nunca abre una dirección de otra web.
//   · src/lib/push.ts con un navegador y una base de datos simulados: estados, activar, desactivar.
//   · La migración y la configuración (vercel.json, vite.config.ts, Perfil).
// Uso: node scripts/push-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
// ============================================================

import { build } from 'esbuild'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as webpush from 'web-push'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const leer = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra !== '' ? '  → ' + extra : ''}`)
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Se compila dentro de node_modules/.cache para que web-push y supabase se resuelvan desde node_modules.
fs.mkdirSync(path.join(RAIZ, 'node_modules', '.cache'), { recursive: true })
const carpeta = fs.mkdtempSync(path.join(RAIZ, 'node_modules', '.cache', 'push-prueba-'))
process.on('exit', () => { try { fs.rmSync(carpeta, { recursive: true, force: true }) } catch { /* nada */ } })

const compilar = async (entrada, nombre, opciones = {}) => {
  const salida = path.join(carpeta, nombre)
  await build({ entryPoints: [path.join(RAIZ, entrada)], outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', ...opciones })
  return import(pathToFileURL(salida).href + '?v=' + Math.random())
}

// ═══ 1. Hora local ═══
const P = await compilar('api/cron/push-diario.ts', 'push-diario.mjs', { packages: 'external' })

console.log('\n── Hora local por zona ──')
const lunes13 = new Date('2026-12-14T13:00:00Z') // lunes
const caso = (zona) => P.horaLocal(lunes13, zona)
ok(igual(caso('Europe/Madrid'), { fecha: '2026-12-14', hora: 14, diaSemana: 1 }), 'Madrid (invierno): 14:00 del lunes', JSON.stringify(caso('Europe/Madrid')))
ok(caso('America/Mexico_City').hora === 7 && caso('America/Mexico_City').fecha === '2026-12-14', 'Ciudad de México: 07:00', JSON.stringify(caso('America/Mexico_City')))
ok(caso('America/Bogota').hora === 8, 'Bogotá: 08:00')
ok(caso('America/Argentina/Buenos_Aires').hora === 10, 'Buenos Aires: 10:00')
ok(caso('Asia/Tokyo').hora === 22 && caso('Asia/Tokyo').fecha === '2026-12-14', 'Tokio: 22:00')
ok(caso('Asia/Kolkata').hora === 18, 'India (+5:30): 18:xx')
const sidney = caso('Australia/Sydney')
ok(sidney.hora === 0 && sidney.fecha === '2026-12-15' && sidney.diaSemana === 2, 'Sídney: medianoche, ya es martes 15 (la hora 24 no existe: es 0)', JSON.stringify(sidney))
ok(caso('Pacific/Kiritimati').fecha === '2026-12-15' && caso('Pacific/Kiritimati').hora === 3, 'Kiritimati (+14): 03:00 del día siguiente')
ok(caso('America/Los_Angeles').hora === 5, 'Los Ángeles: 05:00')
const verano = P.horaLocal(new Date('2026-07-14T13:00:00Z'), 'Europe/Madrid')
ok(verano.hora === 15, 'Madrid (verano): 15:00 (horario de verano aplicado)', JSON.stringify(verano))
ok(P.horaLocal(lunes13, 'Zona/Inventada').hora === 13 && P.horaLocal(lunes13, '').hora === 13, 'Una zona desconocida cuenta como UTC y no lanza')
ok(P.horaLocal(new Date('2026-12-14T00:30:00Z'), 'UTC').hora === 0, 'Medianoche UTC es la hora 0')

console.log('\n── Ventana de envío y una vez al día ──')
const en = (iso, zona, ultimo = null) => P.tocaEnviar({ zona, ultimo_envio: ultimo }, new Date(iso))
ok(P.HORA_MIN === 8 && P.HORA_MAX === 22, 'Ventana de 8:00 a 21:59')
ok(!en('2026-12-14T06:59:00Z', 'Europe/Madrid'), 'Madrid 07:59: aún no')
ok(en('2026-12-14T07:00:00Z', 'Europe/Madrid'), 'Madrid 08:00: sí')
ok(en('2026-12-14T20:59:00Z', 'Europe/Madrid'), 'Madrid 21:59: sí')
ok(!en('2026-12-14T21:00:00Z', 'Europe/Madrid'), 'Madrid 22:00: ya no')
ok(!en('2026-12-14T13:00:00Z', 'Europe/Madrid', '2026-12-14'), 'Ya enviado hoy (día local): no se repite')
ok(en('2026-12-14T13:00:00Z', 'Europe/Madrid', '2026-12-13'), 'Enviado ayer: sí')
ok(en('2026-12-14T13:00:00Z', 'Europe/Madrid', null), 'Nunca enviado: sí')
ok(!en('2026-12-14T13:00:00Z', 'America/Mexico_City'), 'Ciudad de México a las 07:00: no (fuera de ventana)')
ok(!en('2026-12-14T13:00:00Z', 'Australia/Sydney'), 'Sídney a medianoche: no')
// El «día local» cambia con la zona: lo enviado el 14 en Madrid no bloquea el 14 de Los Ángeles.
ok(en('2026-12-14T18:00:00Z', 'America/Los_Angeles', '2026-12-13'), 'Los Ángeles a las 10:00 con aviso de ayer: sí')

// ═══ 2. Los avisos ═══
console.log('\n── Los 7 avisos × 6 idiomas ──')
const IDIOMAS = ['es', 'en', 'pt', 'fr', 'it', 'de']
ok(P.AVISOS.length === 7, 'Un aviso por día de la semana', String(P.AVISOS.length))
ok(igual([...P.IDIOMAS], IDIOMAS), 'Los seis idiomas de la app')
ok(P.AVISOS.every(a => IDIOMAS.every(l => typeof a.titulo[l] === 'string' && a.titulo[l].trim() && typeof a.cuerpo[l] === 'string' && a.cuerpo[l].trim())), 'Cada aviso tiene título y cuerpo en los seis idiomas')
ok(P.AVISOS.every(a => IDIOMAS.every(l => a.titulo[l].length <= 40 && a.cuerpo[l].length <= 120)), 'Títulos de hasta 40 caracteres y cuerpos de hasta 120 (se leen enteros en el aviso)',
  String(Math.max(...P.AVISOS.flatMap(a => IDIOMAS.flatMap(l => [a.titulo[l].length - 40, a.cuerpo[l].length - 120])))))
ok(new Set(P.AVISOS.map(a => a.ruta)).size === 7, 'Siete rutas distintas')
ok(P.AVISOS.every(a => P.rutaInterna(a.ruta)), 'Todas las rutas son internas')
for (const l of IDIOMAS) {
  ok(new Set(P.AVISOS.map(a => a.cuerpo[l])).size === 7, `Siete cuerpos distintos en ${l}`)
}
for (const l of IDIOMAS.filter(x => x !== 'es')) {
  ok(P.AVISOS.every(a => a.cuerpo[l] !== a.cuerpo.es && a.titulo[l] !== a.titulo.es), `${l}: ningún texto se quedó en español`)
}
const PREDICCION = {
  es: /\b(vas a|va a|tendrás|serás|llegará|ocurrirá|sucederá|te traerá|encontrarás|habrá)\b/i,
  en: /\b(you will|you'll|will happen|will bring|going to|will be)\b/i,
  pt: /\b(vais|vai (ter|acontecer)|terás|serás|acontecerá|trar[aá])\b/i,
  fr: /\b(tu vas|tu auras|arrivera|te portera|tu seras)\b/i,
  it: /\b(avrai|sarai|accadrà|ti porterà|succederà)\b/i,
  de: /\b(wirst|wird passieren|wird dir|wird kommen)\b/i,
}
ok(P.AVISOS.every(a => IDIOMAS.every(l => !PREDICCION[l].test(a.cuerpo[l]) && !PREDICCION[l].test(a.titulo[l]))), 'Ningún texto predice nada: invitan a mirar y reflexionar')
ok(P.AVISOS.every(a => IDIOMAS.every(l => !/[%\d€$]/.test(a.cuerpo[l] + a.titulo[l]))), 'Sin cifras, porcentajes ni precios')

const app = leer('src/App.tsx')
const premium = leer('src/lib/planUtils.ts').match(/RUTAS_PREMIUM[^=]*=\s*new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? ''
const rutasPremium = new Set([...premium.matchAll(/'([^']+)'/g)].map(m => m[1]))
ok(rutasPremium.size > 20, 'Se lee la lista de rutas Premium', String(rutasPremium.size))
for (const a of P.AVISOS) {
  ok(app.includes(`path="${a.ruta}"`), `La ruta ${a.ruta} existe en App.tsx`)
  ok(!rutasPremium.has(a.ruta), `La ruta ${a.ruta} es gratuita (el aviso nunca lleva a un muro de pago)`)
}

console.log('\n── Contenido del aviso del día ──')
for (let d = 0; d < 7; d++) {
  const c = P.construirAviso('en', d)
  ok(c.ruta === P.AVISOS[d].ruta && c.titulo === P.AVISOS[d].titulo.en && c.cuerpo === P.AVISOS[d].cuerpo.en && c.tag === 'semitua-diario', `Día ${d}: ${c.ruta}`)
}
ok(P.construirAviso('xx', 3).titulo === P.AVISOS[3].titulo.es && P.construirAviso(undefined, 3).titulo === P.AVISOS[3].titulo.es && P.construirAviso('__proto__', 3).titulo === P.AVISOS[3].titulo.es, 'Un idioma desconocido cae en español')
ok(P.construirAviso('es', -1).ruta === P.AVISOS[6].ruta && P.construirAviso('es', 8).ruta === P.AVISOS[1].ruta, 'El día de la semana se normaliza')
const lunMar = P.horaLocal(new Date('2026-12-14T23:00:00Z'), 'Australia/Sydney') // martes en Sídney
ok(P.construirAviso('es', lunMar.diaSemana).ruta === P.AVISOS[2].ruta, 'El aviso es el del día LOCAL de la persona (martes en Sídney)')

// ═══ 3. Envío completo con almacén simulado ═══
console.log('\n── Envío: paginación, idempotencia y limpieza ──')
const crearAlmacen = (subs) => {
  const reg = { marcados: [], borrados: [], fallos: [], consultas: 0 }
  const filas = new Map(subs.map(s => [s.id, { ...s, activo: true }]))
  return {
    reg,
    filas,
    async pagina(despuesDe, limite) {
      reg.consultas++
      return [...filas.values()].filter(s => s.activo && (!despuesDe || s.id > despuesDe)).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, limite).map(s => ({ ...s }))
    },
    async marcarEnviado(id, fecha) { reg.marcados.push([id, fecha]); const f = filas.get(id); f.ultimo_envio = fecha; f.fallos = 0 },
    async borrar(id) { reg.borrados.push(id); filas.delete(id) },
    async anotarFallo(id, n) { reg.fallos.push([id, n]); const f = filas.get(id); f.fallos = n; f.activo = n < P.MAX_FALLOS },
  }
}
const sub = (id, zona, extra = {}) => ({ id, endpoint: `https://push.example/${id}`, p256dh: 'p', auth: 'a', idioma: 'es', zona, ultimo_envio: null, fallos: 0, ...extra })
const pad = (n) => String(n).padStart(5, '0')

const base = []
for (let i = 0; i < 1203; i++) base.push(sub('m' + pad(i), 'Europe/Madrid', { idioma: IDIOMAS[i % 6] }))
const especiales = [
  sub('x-mexico', 'America/Mexico_City'),
  sub('x-tokio', 'Asia/Tokyo'),
  sub('x-hoy', 'Europe/Madrid', { ultimo_envio: '2026-12-14' }),
  sub('x-bogota', 'America/Bogota', { idioma: 'en' }),
  sub('x-410', 'Europe/Madrid'),
  sub('x-404', 'Europe/Madrid'),
  sub('x-500', 'Europe/Madrid'),
  sub('x-500-cuatro', 'Europe/Madrid', { fallos: 4 }),
  sub('x-raro', 'Zona/Inventada', { idioma: 'ja' }),
]
const almacen = crearAlmacen([...base, ...especiales])
const enviados = []
const enviar = async (s, carga) => {
  enviados.push([s.id, carga])
  if (s.id === 'x-410') throw Object.assign(new Error('Gone'), { statusCode: 410 })
  if (s.id === 'x-404') throw Object.assign(new Error('Not found'), { statusCode: 404 })
  if (s.id === 'x-500' || s.id === 'x-500-cuatro') throw Object.assign(new Error('Boom'), { statusCode: 500 })
}
const r1 = await P.procesarEnvios(almacen, enviar, lunes13)
const esperadosOk = 1203 + 1 /* bogotá */ + 1 /* raro (UTC 13h) */
ok(r1.enviados === esperadosOk, `Se envía a todos los que están en ventana (${esperadosOk})`, JSON.stringify(r1))
ok(r1.revisadas === 1203 + 9, 'Se revisan todas las suscripciones, a través de varias páginas', `${r1.revisadas} en ${almacen.reg.consultas} consultas`)
ok(almacen.reg.consultas >= 3, 'La lectura se pagina (más de 500 filas)')
ok(r1.fueraDeHorario === 2 && r1.yaEnviado === 1, 'México (07:00) y Tokio (22:00) quedan fuera; la ya enviada hoy se salta', `fuera ${r1.fueraDeHorario}, ya ${r1.yaEnviado}`)
ok(r1.caducados === 2 && igual(almacen.reg.borrados.sort(), ['x-404', 'x-410']), '404 y 410 borran el dispositivo')
ok(r1.fallidos === 2 && igual(almacen.reg.fallos.sort(), [['x-500', 1], ['x-500-cuatro', 5]]), 'Otro fallo suma uno; con 5 seguidos se desactiva', JSON.stringify(almacen.reg.fallos))
ok(almacen.filas.get('x-500-cuatro').activo === false && almacen.filas.get('x-500').activo === true, 'Solo se desactiva el que llega a 5')
ok(!r1.sinTiempo, 'No se agota el tiempo')
const unaVez = new Map()
for (const [id] of enviados) unaVez.set(id, (unaVez.get(id) ?? 0) + 1)
ok([...unaVez.values()].every(n => n === 1), 'Ningún dispositivo recibe dos envíos en la misma ejecución')
ok(almacen.reg.marcados.length === esperadosOk && almacen.reg.marcados.every(([, f]) => f === '2026-12-14'), 'Se anota el día local de cada envío')
const cargas = Object.fromEntries(enviados.map(([id, c]) => [id, JSON.parse(c)]))
ok(Object.values(cargas).every(c => Object.keys(c).sort().join() === 'cuerpo,ruta,tag,titulo' && P.rutaInterna(c.ruta)), 'La carga solo lleva título, cuerpo, ruta y tag')
ok(cargas['m00000'].titulo === P.AVISOS[1].titulo.es && cargas['m00001'].titulo === P.AVISOS[1].titulo.en && cargas['m00005'].titulo === P.AVISOS[1].titulo.de, 'Cada dispositivo recibe su idioma (lunes en Madrid)')
ok(cargas['x-bogota'].titulo === P.AVISOS[1].titulo.en, 'Bogotá, en inglés')
ok(cargas['x-raro'].titulo === P.AVISOS[1].titulo.es, 'Idioma desconocido → español; zona desconocida → UTC, no rompe')
ok(!('x-mexico' in cargas) && !('x-tokio' in cargas) && !('x-hoy' in cargas), 'Quien está fuera de ventana o ya lo recibió no recibe nada')

const antes = enviados.length
const r2 = await P.procesarEnvios(almacen, enviar, lunes13)
ok(r2.enviados === 0 && enviados.slice(antes).every(([id]) => id === 'x-500') && enviados.length - antes === 1, 'Segunda ejecución el mismo día: no repite ningún aviso a quien ya lo recibió (solo se reintenta al que falló)', JSON.stringify(r2))
const r3 = await P.procesarEnvios(almacen, enviar, new Date('2026-12-15T13:00:00Z'))
ok(r3.enviados > 1000 && enviados.at(-1)[0] !== undefined, 'Al día siguiente se vuelve a enviar', JSON.stringify(r3))
const cargaMartes = JSON.parse(enviados.find(([id], i) => i >= antes && id === 'm00000')[1])
ok(cargaMartes.ruta === P.AVISOS[2].ruta, 'El martes toca la herramienta del martes')

const tiempo = crearAlmacen(Array.from({ length: 40 }, (_, i) => sub('t' + pad(i), 'Europe/Madrid')))
const r4 = await P.procesarEnvios(tiempo, async () => { await new Promise(res => setTimeout(res, 5)) }, lunes13, -1)
ok(r4.sinTiempo === true && r4.enviados === 0, 'Sin tiempo: se detiene sin enviar y lo señala (el resto se hace en la siguiente ejecución)', JSON.stringify(r4))
const vacio = await P.procesarEnvios(crearAlmacen([]), enviar, lunes13)
ok(vacio.revisadas === 0 && vacio.enviados === 0, 'Sin suscripciones no hace nada')

// ═══ 4. El endpoint ═══
console.log('\n── Endpoint /api/cron/push-diario ──')
const entorno = { ...process.env }
const restaurar = () => { for (const k of ['CRON_SECRET', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'SUPABASE_URL', 'VITE_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) { if (entorno[k] === undefined) delete process.env[k]; else process.env[k] = entorno[k] } }
const llamar = async (cabecera) => P.GET(new Request('https://semitua.com/api/cron/push-diario', { headers: cabecera ? { authorization: cabecera } : {} }))
delete process.env.CRON_SECRET
ok((await llamar()).status === 401, 'Sin cabecera: 401')
ok((await llamar('Bearer undefined')).status === 401, 'Sin CRON_SECRET configurado, «Bearer undefined» no entra')
process.env.CRON_SECRET = 'secreto-de-prueba'
ok((await llamar('Bearer otro')).status === 401, 'Secreto incorrecto: 401')
ok((await llamar('secreto-de-prueba')).status === 401, 'Sin «Bearer»: 401')
delete process.env.VAPID_PUBLIC_KEY; delete process.env.VAPID_PRIVATE_KEY
const sinClaves = await llamar('Bearer secreto-de-prueba')
const cuerpoSinClaves = await sinClaves.json()
ok(sinClaves.status === 200 && cuerpoSinClaves.activo === false, 'Sin claves VAPID: responde {activo:false} y no hace nada (se puede desplegar antes de configurar)', JSON.stringify(cuerpoSinClaves))
const claves = webpush.generateVAPIDKeys()
process.env.VAPID_PUBLIC_KEY = claves.publicKey
process.env.VAPID_PRIVATE_KEY = claves.privateKey
delete process.env.SUPABASE_URL; delete process.env.VITE_SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY
const sinBd = await llamar('Bearer secreto-de-prueba')
ok(sinBd.status === 500 && (await sinBd.json()).activo === true, 'Con claves pero sin base de datos configurada: 500 controlado, sin caerse')
restaurar()
const fuente = leer('api/cron/push-diario.ts')
ok(fuente.includes("const SUJETO_VAPID = 'https://semitua.com'") && !/@[a-z0-9.-]+\.[a-z]{2,}/i.test(fuente.replace(/@supabase\/supabase-js/g, '')), 'El sujeto VAPID es la web, no un correo')
ok(!/VITE_VAPID_PRIVATE|VITE_.*PRIVATE/.test(fuente + leer('src/lib/push.ts')), 'La clave privada no usa el prefijo VITE_')
ok(!fuente.includes('console.log(`[push-diario]') || !/endpoint|p256dh|auth\b/.test(fuente.match(/console\.log\(`\[push-diario\][^\n]*/)?.[0] ?? ''), 'El registro del cron no escribe direcciones ni claves de nadie')

// ═══ 5. Cifrado y firma reales (web-push) ═══
console.log('\n── Cifrado RFC 8291 y firma VAPID ──')
const b64u = (b) => Buffer.from(b).toString('base64url')
const hkdf = (salt, ikm, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, n))
const receptor = crypto.createECDH('prime256v1'); receptor.generateKeys()
const clavePublicaReceptor = receptor.getPublicKey()
const secretoAuth = crypto.randomBytes(16)
const suscripcion = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', keys: { p256dh: b64u(clavePublicaReceptor), auth: b64u(secretoAuth) } }
const mensaje = JSON.stringify(P.construirAviso('de', 1))
const det = webpush.generateRequestDetails(suscripcion, mensaje, { vapidDetails: { subject: 'https://semitua.com', publicKey: claves.publicKey, privateKey: claves.privateKey }, TTL: 21600, urgency: 'low' })
ok(det.method === 'POST' && det.endpoint === suscripcion.endpoint, 'POST al endpoint de la suscripción')
ok(det.headers['Content-Encoding'] === 'aes128gcm' && det.headers.TTL === 21600 && det.headers.Urgency === 'low', 'Cabeceras: aes128gcm, TTL y urgencia baja', JSON.stringify({ ce: det.headers['Content-Encoding'], ttl: det.headers.TTL, urg: det.headers.Urgency }))
const cuerpo = Buffer.from(det.body)
const salt = cuerpo.subarray(0, 16)
const idLargo = cuerpo[20]
const claveEmisor = cuerpo.subarray(21, 21 + idLargo)
const cifrado = cuerpo.subarray(21 + idLargo)
const secreto = receptor.computeSecret(claveEmisor)
const prk = hkdf(secretoAuth, secreto, Buffer.concat([Buffer.from('WebPush: info\0'), clavePublicaReceptor, claveEmisor]), 32)
const cek = hkdf(salt, prk, Buffer.from('Content-Encoding: aes128gcm\0'), 16)
const nonce = hkdf(salt, prk, Buffer.from('Content-Encoding: nonce\0'), 12)
const decifrador = crypto.createDecipheriv('aes-128-gcm', cek, nonce)
decifrador.setAuthTag(cifrado.subarray(-16))
let plano = Buffer.concat([decifrador.update(cifrado.subarray(0, -16)), decifrador.final()])
let fin = plano.length
while (fin > 0 && plano[fin - 1] === 0) fin--
ok(plano[fin - 1] === 2, 'El último bloque termina con el delimitador 0x02')
plano = plano.subarray(0, fin - 1)
ok(plano.toString('utf8') === mensaje, 'El navegador descifra exactamente el aviso enviado (incluidas letras no ASCII)', plano.toString('utf8').slice(0, 60))
const [esquema, resto] = [det.headers.Authorization.slice(0, 5), det.headers.Authorization.slice(6)]
const jwt = resto.match(/t=([^,]+)/)?.[1] ?? ''
const claveFirma = resto.match(/k=(.+)$/)?.[1] ?? ''
ok(esquema === 'vapid' && claveFirma === claves.publicKey, 'Authorization: vapid t=…, k=<clave pública>')
const [h, p, f] = jwt.split('.')
const cab = JSON.parse(Buffer.from(h, 'base64url').toString()); const carga = JSON.parse(Buffer.from(p, 'base64url').toString())
const pub = Buffer.from(claves.publicKey, 'base64url')
const llave = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: 'jwk' })
ok(cab.alg === 'ES256' && carga.aud === 'https://fcm.googleapis.com' && carga.sub === 'https://semitua.com', 'JWT: ES256, audiencia = servicio push, sujeto = la web', JSON.stringify(carga))
ok(carga.exp > Date.now() / 1000 && carga.exp - Date.now() / 1000 <= 24 * 3600, 'El JWT caduca dentro de las 24 h que permite el estándar')
ok(crypto.verify('sha256', Buffer.from(`${h}.${p}`), { key: llave, dsaEncoding: 'ieee-p1363' }, Buffer.from(f, 'base64url')), 'La firma del JWT se verifica con la clave pública')
ok(cuerpo.length <= 4096, 'El envío cabe en el límite de 4 KB', String(cuerpo.length))

// ═══ 6. Service worker: public/push-sw.js ═══
console.log('\n── public/push-sw.js ──')
const cargarSW = (ventanas = []) => {
  const manejadores = {}
  const mostradas = []
  const abiertas = []
  const navegadas = []
  const enfocadas = []
  const sw = {
    location: { origin: 'https://semitua.com' },
    addEventListener: (tipo, f) => { manejadores[tipo] = f },
    registration: { showNotification: (t, o) => { mostradas.push([t, o]); return Promise.resolve() } },
    clients: { matchAll: async () => ventanas, openWindow: async (u) => { abiertas.push(u) } },
  }
  vm.runInNewContext(leer('public/push-sw.js'), { self: sw, URL, Promise })
  const empujar = async (datos) => {
    const esperas = []
    const evento = { data: datos === undefined ? null : { json: () => { if (datos instanceof Error) throw datos; return datos } }, waitUntil: (p) => esperas.push(p) }
    manejadores.push(evento)
    await Promise.all(esperas)
  }
  const tocar = async (ruta) => {
    const esperas = []
    let cerrada = false
    manejadores.notificationclick({ notification: { close: () => { cerrada = true }, data: ruta === undefined ? undefined : { ruta } }, waitUntil: (p) => esperas.push(p) })
    await Promise.all(esperas)
    return cerrada
  }
  return { manejadores, mostradas, abiertas, navegadas, enfocadas, empujar, tocar }
}
let sw = cargarSW()
ok(typeof sw.manejadores.push === 'function' && typeof sw.manejadores.notificationclick === 'function', 'Registra «push» y «notificationclick»')
await sw.empujar({ titulo: 'Tu carta del día', cuerpo: 'Saca una carta.', ruta: '/tarot-diario', tag: 'semitua-diario' })
ok(sw.mostradas.length === 1 && sw.mostradas[0][0] === 'Tu carta del día' && sw.mostradas[0][1].body === 'Saca una carta.' && sw.mostradas[0][1].data.ruta === '/tarot-diario' && sw.mostradas[0][1].tag === 'semitua-diario', 'Enseña el aviso con título, cuerpo, ruta y etiqueta')
ok(sw.mostradas[0][1].icon === '/icon-192.png', 'Usa el icono de la app')
await sw.empujar(new Error('no es json'))
ok(sw.mostradas.length === 2 && sw.mostradas[1][0] === 'Semitua', 'Una carga ilegible igualmente enseña una notificación (Chrome lo exige) con el nombre de la app')
await sw.empujar(undefined)
ok(sw.mostradas.length === 3 && sw.mostradas[2][1].data.ruta === '/universo', 'Sin carga: aviso genérico que abre /universo')
await sw.empujar({ titulo: 'x'.repeat(500), cuerpo: 'y'.repeat(900), ruta: '/luna' })
ok(sw.mostradas[3][0].length <= 80 && sw.mostradas[3][1].body.length <= 240, 'Recorta textos desmesurados')
await sw.empujar({ titulo: { a: 1 }, cuerpo: 5, ruta: 7, tag: [] })
ok(sw.mostradas[4][0] === 'Semitua' && sw.mostradas[4][1].body === '' && sw.mostradas[4][1].data.ruta === '/universo', 'Tipos inesperados no rompen nada')
for (const mala of ['//evil.com', 'https://evil.com/x', 'javascript:alert(1)', '/\\evil.com', 'evil', '', '/' + 'a'.repeat(300)]) {
  await sw.empujar({ titulo: 't', cuerpo: 'c', ruta: mala })
  ok(sw.mostradas.at(-1)[1].data.ruta === '/universo', `Ruta no permitida → /universo: ${JSON.stringify(mala.slice(0, 24))}`)
}
ok(await sw.tocar('/luna') === true && sw.abiertas.at(-1) === 'https://semitua.com/luna', 'Tocar el aviso con la app cerrada abre la herramienta')
await sw.tocar('//evil.com')
ok(sw.abiertas.at(-1) === 'https://semitua.com/universo', 'Aunque la ruta guardada fuera de otra web, solo se abre la propia')
await sw.tocar(undefined)
ok(sw.abiertas.at(-1) === 'https://semitua.com/universo', 'Sin datos abre /universo')
const ventana = { url: 'https://semitua.com/perfil', navigate: async (u) => { ventana.navegado = u; return ventana }, focus: async () => { ventana.enfocada = true; return ventana } }
sw = cargarSW([{ url: 'https://otro-sitio.com/', focus: async () => {} }, ventana])
await sw.tocar('/cristales')
ok(ventana.navegado === 'https://semitua.com/cristales' && ventana.enfocada === true && sw.abiertas.length === 0, 'Con la app abierta se reutiliza esa ventana (y se ignoran las de otras webs)')

// ═══ 7. Cliente: src/lib/push.ts con navegador y base de datos simulados ═══
console.log('\n── src/lib/push.ts (navegador y base de datos simulados) ──')
const CLAVE = claves.publicKey
const compilarCliente = async (clave, nombre) => compilar('src/lib/push.ts', nombre, {
  define: { 'import.meta.env.VITE_VAPID_PUBLIC_KEY': JSON.stringify(clave) },
  plugins: [{
    name: 'simulados',
    setup(b) {
      b.onResolve({ filter: /^\.\/supabase$/ }, () => ({ path: 'supabase', namespace: 'sim' }))
      b.onResolve({ filter: /^\.\.\/i18n\/motor$/ }, () => ({ path: 'motor', namespace: 'sim' }))
      b.onLoad({ filter: /.*/, namespace: 'sim' }, (a) => ({
        contents: a.path === 'supabase' ? 'export const supabase = new Proxy({}, { get: (_, k) => globalThis.__supabase[k] })' : 'export const idiomaActual = () => globalThis.__idioma',
        loader: 'js',
      }))
    },
  }],
})
const C = await compilarCliente(CLAVE, 'push-cliente.mjs')
const CSin = await compilarCliente('', 'push-cliente-sin.mjs')

const zonaReal = Intl.DateTimeFormat().resolvedOptions().timeZone
function simular({ soportado = true, ua = 'Mozilla/5.0 (X11; Linux x86_64)', standalone = false, permiso = 'default', pide = 'granted', registro = true, previa = null, filaExiste = false, filaIdioma = 'es', filaZona = zonaReal, sesion = true, errorInsert = false, errorBorrar = false, lanzar = false, idioma = 'fr' } = {}) {
  const e = { llamadas: [], desuscritas: [], suscribe: [], insertados: [], borrados: [], actualizados: [], permisosPedidos: 0 }
  let actual = previa ? { ...previa } : null
  const crearSub = (endpoint) => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: 'CLAVE-P', auth: 'CLAVE-A' } }), unsubscribe: async () => { e.desuscritas.push(endpoint); actual = null; return true } })
  if (actual) actual = crearSub(actual.endpoint)
  const reg = { active: {}, pushManager: { getSubscription: async () => actual, subscribe: async (op) => { e.suscribe.push(op); actual = crearSub('https://push.example/nueva'); return actual } } }
  const cadena = (op, args) => {
    const c = { op, args, filtros: [] }
    const resp = () => {
      if (lanzar) throw new Error('boom')
      if (op === 'select') return { data: filaExiste ? { id: '1', idioma: filaIdioma, zona: filaZona } : null, error: null }
      if (op === 'insert') { e.insertados.push(args); return errorInsert ? { data: null, error: { message: 'x' } } : { data: [{ id: '1' }], error: null } }
      if (op === 'update') { e.actualizados.push([args, c.filtros]); return { error: null } }
      if (op === 'delete') { e.borrados.push(c.filtros); return { error: errorBorrar ? { message: 'x' } : null } }
    }
    const o = {
      select: () => o,
      eq: (k, v) => { c.filtros.push([k, v]); return o },
      maybeSingle: () => Promise.resolve(resp()),
      then: (a, b) => Promise.resolve().then(resp).then(a, b),
    }
    return o
  }
  globalThis.__supabase = {
    auth: { getSession: async () => ({ data: { session: sesion ? { user: { id: 'usuario-1' } } : null } }) },
    from: (t) => { e.llamadas.push(t); return { select: (x) => cadena('select', x), insert: (x) => cadena('insert', x), update: (x) => cadena('update', x), delete: () => cadena('delete') } },
  }
  globalThis.__idioma = idioma
  const ventana = { matchMedia: () => ({ matches: standalone }) }
  if (soportado) ventana.PushManager = class {}
  globalThis.window = ventana
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: ua, platform: 'Linux', maxTouchPoints: 0, standalone: undefined, serviceWorker: { getRegistration: async () => (registro ? reg : undefined), ready: registro ? Promise.resolve(reg) : new Promise(() => {}) } },
  })
  globalThis.Notification = { permission: permiso, requestPermission: async () => { e.permisosPedidos++; return pide } }
  return e
}

ok(C.avisoConfigurado() === true && CSin.avisoConfigurado() === false, 'Configurado solo si existe la clave pública')
simular()
ok(await CSin.estadoAviso() === 'sin-clave', 'Sin clave: estado «sin-clave» (la tarjeta no se enseña)')
{ const e = simular(); const r = await CSin.activarAviso(); ok(r.ok === false && e.permisosPedidos === 0, 'Sin clave, activar no hace nada ni pide permiso') }
const bytes = C.claveABytes(CLAVE)
ok(bytes.length === 65 && bytes[0] === 4 && Buffer.from(bytes).toString('base64url') === CLAVE, 'La clave VAPID se convierte a los 65 bytes que pide el navegador (ida y vuelta)')
ok([1, 2, 3, 4, 5, 6].every(n => { const x = crypto.randomBytes(n).toString('base64url'); return Buffer.from(C.claveABytes(x)).toString('base64url') === x }), 'base64url con y sin relleno')

simular({ soportado: false })
ok(await C.estadoAviso() === 'no-soportado', 'Navegador sin push: «no-soportado»')
simular({ soportado: false, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' })
ok(await C.estadoAviso() === 'ios-instalar', 'iPhone en el navegador: pide instalar la app primero')
simular({ soportado: false, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', standalone: true })
ok(await C.estadoAviso() === 'no-soportado', 'iPhone con la app instalada pero sin push: «no-soportado»')
simular({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', standalone: true })
ok(await C.estadoAviso() === 'inactivo', 'iPhone con la app instalada y push: se puede activar')
simular({ permiso: 'denied' })
ok(await C.estadoAviso() === 'denegado', 'Permiso bloqueado: «denegado»')
simular()
ok(await C.estadoAviso() === 'inactivo', 'Sin suscripción: «inactivo»')
simular({ previa: { endpoint: 'https://push.example/vieja' }, filaExiste: false })
ok(await C.estadoAviso() === 'inactivo', 'Suscripción del navegador que no está guardada en esta cuenta: «inactivo»')
{
  const e = simular({ previa: { endpoint: 'https://push.example/vieja' }, filaExiste: true, filaIdioma: 'fr', filaZona: zonaReal })
  ok(await C.estadoAviso() === 'activo' && e.actualizados.length === 0, 'Suscripción guardada: «activo» y sin escrituras si nada cambió')
}
{
  const e = simular({ previa: { endpoint: 'https://push.example/vieja' }, filaExiste: true, filaIdioma: 'es', idioma: 'de' })
  ok(await C.estadoAviso() === 'activo' && e.actualizados.length === 1 && e.actualizados[0][0].idioma === 'de' && e.actualizados[0][0].zona === zonaReal && e.actualizados[0][1][0][1] === 'https://push.example/vieja', 'Si cambió el idioma, se actualiza en la fila del propio dispositivo')
}
console.log('   (esperando el tiempo máximo sin service worker…)')
simular({ registro: false })
ok(await C.estadoAviso() === 'no-soportado', 'Sin service worker (modo desarrollo): «no-soportado», sin quedarse colgado')

{
  const e = simular({ previa: { endpoint: 'https://push.example/vieja' }, idioma: 'it' })
  const r = await C.activarAviso()
  ok(r.ok === true && r.estado === 'activo', 'Activar: correcto')
  ok(e.permisosPedidos === 1, 'Pide permiso una vez')
  ok(e.desuscritas.includes('https://push.example/vieja'), 'Cancela la suscripción anterior antes de crear la nueva')
  ok(e.suscribe.length === 1 && e.suscribe[0].userVisibleOnly === true && Buffer.from(e.suscribe[0].applicationServerKey).toString('base64url') === CLAVE, 'Se suscribe con userVisibleOnly y la clave VAPID')
  const fila = e.insertados[0]
  ok(e.insertados.length === 1 && igual(Object.keys(fila).sort(), ['auth', 'endpoint', 'idioma', 'p256dh', 'user_id', 'zona']), 'Guarda solo las columnas permitidas por la migración', Object.keys(fila).join())
  ok(fila.user_id === 'usuario-1' && fila.endpoint === 'https://push.example/nueva' && fila.p256dh === 'CLAVE-P' && fila.auth === 'CLAVE-A' && fila.idioma === 'it' && fila.zona === zonaReal, 'La fila lleva la cuenta, la dirección, las claves, el idioma y la zona')
}
{
  const e = simular({ pide: 'denied' })
  const r = await C.activarAviso()
  ok(r.ok === false && r.motivo === 'permiso' && e.suscribe.length === 0 && e.insertados.length === 0, 'Permiso rechazado: no se suscribe ni se guarda nada')
}
{
  const e = simular({ pide: 'default' })
  const r = await C.activarAviso()
  ok(r.ok === false && r.motivo === 'permiso' && e.suscribe.length === 0, 'Diálogo cerrado sin responder: tampoco')
}
{
  const e = simular({ sesion: false })
  const r = await C.activarAviso()
  ok(r.ok === false && r.motivo === 'fallo' && e.suscribe.length === 0, 'Sin sesión no se suscribe')
}
{
  const e = simular({ errorInsert: true })
  const r = await C.activarAviso()
  ok(r.ok === false && r.motivo === 'fallo' && e.desuscritas.includes('https://push.example/nueva'), 'Si no se puede guardar, se cancela la suscripción del navegador (nada a medias)')
}
{
  const e = simular({ previa: { endpoint: 'https://push.example/actual' } })
  const r = await C.desactivarAviso()
  ok(r.ok === true && r.estado === 'inactivo' && e.borrados.length === 1 && e.borrados[0][0][1] === 'https://push.example/actual' && e.desuscritas.includes('https://push.example/actual'), 'Quitar: borra la fila de este dispositivo y cancela la suscripción')
}
{
  const e = simular({ previa: { endpoint: 'https://push.example/actual' }, errorBorrar: true })
  const r = await C.desactivarAviso()
  ok(r.ok === false && e.desuscritas.length === 0, 'Si no se puede borrar la fila, no se cancela la suscripción (coherente)')
}
{
  const e = simular()
  const r = await C.desactivarAviso()
  ok(r.ok === true && e.borrados.length === 0, 'Quitar sin suscripción: nada que hacer')
}
{
  const e = simular({ previa: { endpoint: 'https://push.example/actual' }, lanzar: true })
  let lanzo = false
  try { await C.olvidarAvisos() } catch { lanzo = true }
  ok(!lanzo, 'olvidarAvisos (cerrar sesión / eliminar cuenta) nunca lanza, aunque la base de datos falle', String(e.borrados.length))
}
{
  simular({ soportado: false })
  let lanzo = false
  try { await C.olvidarAvisos() } catch { lanzo = true }
  ok(!lanzo, 'olvidarAvisos sin soporte de push: no hace nada')
}

// ═══ 8. Migración y configuración ═══
console.log('\n── Migración y configuración ──')
const sql = leer('supabase/migrations/20261215000000_push_subscriptions.sql')
ok(/create table if not exists public\.push_subscriptions/.test(sql), 'Tabla con «if not exists»')
ok(/alter table public\.push_subscriptions enable row level security/.test(sql), 'RLS activada')
ok((sql.match(/drop policy if exists/g) ?? []).length === 4 && (sql.match(/create policy/g) ?? []).length === 4, 'Cuatro políticas, todas con «drop policy if exists»')
ok((sql.match(/\(select auth\.uid\(\)\)/g) ?? []).length >= 5, 'Las políticas usan (select auth.uid()) (se evalúa una vez por consulta)')
ok(/references auth\.users\(id\) on delete cascade/.test(sql), 'Los dispositivos se borran con la cuenta')
ok(/revoke all on public\.push_subscriptions from anon, authenticated/.test(sql) && !/grant[^;]*to anon/.test(sql), 'El invitado (anon) no tiene ningún permiso')
const concedidos = [...sql.matchAll(/grant (insert|update) \(([^)]*)\)/g)]
ok(concedidos.length === 2 && concedidos.every(m => !/\b(activo|ultimo_envio|fallos|id)\b/.test(m[2])), 'El cliente no puede escribir activo, ultimo_envio ni fallos', concedidos.map(m => m[2]).join(' | '))
ok(/create or replace function public\.push_subscriptions_tocar\(\)[\s\S]*set search_path = ''/.test(sql), 'La función del disparador fija search_path')
ok(/drop trigger if exists push_subscriptions_tocar/.test(sql), 'El disparador es idempotente')
ok(/idioma in \('es', 'en', 'pt', 'fr', 'it', 'de'\)/.test(sql), 'El idioma de la tabla coincide con los seis de la app')

const vercel = JSON.parse(leer('vercel.json'))
const crons = vercel.crons ?? []
ok(crons.some(c => c.path === '/api/cron/horoscopo-batch') && crons.some(c => c.path === '/api/cron/push-diario'), 'vercel.json conserva el cron de horóscopos y añade el del aviso diario')
ok(crons.every(c => { const f = c.schedule.split(' '); return f.length === 5 && /^\d+$/.test(f[0]) && /^\d+$/.test(f[1]) && f.slice(2).every(x => x === '*') }), 'Todos los crons se ejecutan una sola vez al día (el plan Hobby rechaza el despliegue si no)', crons.map(c => c.schedule).join(' | '))
ok(crons.every(c => fs.existsSync(path.join(RAIZ, c.path.replace(/^\//, '') + '.ts'))), 'Cada cron apunta a un archivo que existe')
ok(vercel.headers.some(h => h.headers.some(x => x.key === 'Permissions-Policy' && !/notifications/.test(x.value))), 'Ninguna cabecera bloquea las notificaciones')
ok(/importScripts:\s*\['push-sw\.js'\]/.test(leer('vite.config.ts')) && fs.existsSync(path.join(RAIZ, 'public/push-sw.js')), 'El service worker de la PWA carga push-sw.js')
const perfil = leer('src/pages/Perfil.tsx')
ok(perfil.includes('<RecordatorioDiario />') && (perfil.match(/olvidarAvisos\(\)/g) ?? []).length === 2, 'El Perfil enseña la tarjeta y deja de avisar al cerrar sesión y al eliminar la cuenta')
ok(/from\('push_subscriptions'\)\.delete\(\)\.eq\('user_id'/.test(perfil), 'Al eliminar la cuenta se borran todos los dispositivos de esa cuenta')
const pkg = JSON.parse(leer('package.json'))
ok(!!pkg.dependencies['web-push'] && !!pkg.devDependencies['@types/web-push'], 'web-push está en dependencias (y sus tipos en desarrollo)')
const dicEn = JSON.parse(leer('src/i18n/diccionarios/en/ui.json'))
ok(dicEn['Activar el aviso diario'] && dicEn['Quitar el aviso diario'], 'Los textos de la tarjeta están traducidos')

restaurar()
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : `HAY ${fallos} FALLO(S)`}`)
process.exit(fallos === 0 ? 0 : 1)
