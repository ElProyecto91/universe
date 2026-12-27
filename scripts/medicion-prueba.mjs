#!/usr/bin/env node
// scripts/medicion-prueba.mjs
// ============================================================
// Verifica sin navegador la medición ampliada (páginas, tiempo a la vista, acciones y panel de Audiencia):
//   · `rutaMedible` guarda solo la ruta (nunca «?» ni «#»), pasa a minúsculas, sustituye identificadores por `:id`
//     y devuelve null para las pantallas internas (administración, panel de expertos, sesiones, callback).
//   · `detalleMedible` deja un texto corto y controlado; `permanenciaValida` descarta rebotes y pestañas olvidadas.
//   · El cronómetro solo cuenta el tiempo con la pantalla a la vista.
//   · Los nombres de acción coinciden en el tipo de `useAnalytics`, en la migración (vista v_acciones) y en las etiquetas
//     del panel; ningún `evento:` escrito en `src/` se sale del tipo ni pasa de 40 caracteres.
//   · La migración limita la longitud de ruta y detalle, pone `security_invoker` a TODAS las vistas nuevas, excluye la
//     cuenta administradora y su función de contadores no devuelve correos ni contenido.
//   · `useAnalytics` comprueba el consentimiento antes de nada y tolera que las columnas aún no existan; la navegación
//     no guarda la consulta de la URL.
//   · Las etiquetas del panel (acciones, fallos de IA, rutas, días, segundos) y el aviso de poca muestra.
// Uso: node scripts/medicion-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8')

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'medicion-'))
async function cargar(modulo, nombre) {
  const salida = path.join(carpeta, `${nombre}.mjs`)
  await build({
    stdin: { contents: `export * from './${modulo}'`, resolveDir: RAIZ, loader: 'ts' },
    outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  return import(pathToFileURL(salida).href)
}
const M = await cargar('src/lib/medicion', 'm')
const E = await cargar('src/pages/admin/etiquetas', 'e')

console.log('── Rutas que se miden ──')
ok(M.rutaMedible('/hoy') === '/hoy', 'una ruta normal se guarda tal cual')
ok(M.rutaMedible('/') === '/', 'la portada es «/»')
ok(M.rutaMedible('/Hoy/') === '/hoy', 'minúsculas y sin barra final')
ok(M.rutaMedible('/hoy?utm_source=instagram&correo=a@b.com') === '/hoy', 'la consulta («?») nunca se guarda')
ok(M.rutaMedible('/hoy#secreto') === '/hoy', 'el fragmento («#») nunca se guarda')
ok(M.rutaMedible('https://semitua.com/hoy?x=1') === null, 'una dirección completa no es una ruta: se descarta')
ok(M.rutaMedible('/simbolos/serpiente') === '/simbolos/serpiente', 'una ficha pública conserva su nombre')
ok(M.rutaMedible('/experto/3f2c9a10-1b2c-4d5e-8f90-123456789abc') === '/experto/:id', 'un UUID se sustituye por :id')
ok(M.rutaMedible('/x/1234567890') === '/x/:id', 'un número largo se sustituye por :id')
ok(M.rutaMedible('/calendario-lunar/2027-03') === '/calendario-lunar/2027-03', 'una fecha corta no es un identificador')
ok(M.rutaMedible('//hoy//') === '/hoy', 'barras repetidas se unen')
ok(M.rutaMedible('/a b/ñ') === '/a-b/-', 'los caracteres raros se limpian', String(M.rutaMedible('/a b/ñ')))
ok((M.rutaMedible('/' + 'a'.repeat(200)) || '').length <= 60, 'una ruta larguísima se recorta a 60')
for (const r of ['/admin', '/admin/x', '/panel-experto', '/auth/callback', '/sesion/abc']) {
  ok(M.rutaMedible(r) === null, `no se mide ${r}`)
}
ok(M.rutaMedible('/administracion-del-tiempo') === '/administracion-del-tiempo', 'no confunde «/admin…» con una página pública')
ok(M.rutaMedible('') === null && M.rutaMedible(null) === null && M.rutaMedible(undefined) === null && M.rutaMedible(5) === null, 'vacío o de otro tipo → null')
ok(M.rutaMedible('sin-barra') === null, 'sin barra inicial → null')

console.log('── Detalle y permanencia ──')
ok(M.detalleMedible('Imagen') === 'imagen', 'detalle en minúsculas')
ok(M.detalleMedible('Texto libre con espacios') === 'texto-libre-con-espacios', 'los espacios no pasan tal cual')
ok(M.detalleMedible('a'.repeat(100)).length === 40, 'el detalle se recorta a 40')
ok(M.detalleMedible('') === null && M.detalleMedible(null) === null && M.detalleMedible('***') === null, 'detalle vacío → null')
ok(M.permanenciaValida(500) === null, 'menos de 1 s no cuenta')
ok(M.permanenciaValida(1000) === 1000 && M.permanenciaValida(45_321.6) === 45_322, 'de 1 s en adelante, redondeado')
ok(M.permanenciaValida(30 * 60 * 1000) !== null && M.permanenciaValida(30 * 60 * 1000 + 1) === null, 'más de 30 min es una pestaña olvidada')
ok(M.permanenciaValida(NaN) === null && M.permanenciaValida(Infinity) === null, 'NaN e infinito se descartan')

console.log('── Cronómetro: solo cuenta con la pantalla a la vista ──')
let c = M.crearCronometro(1000, true)
ok(c.leer(6000) === 5000, 'a la vista: 5 s')
c.pausar(6000)
ok(c.leer(60_000) === 5000, 'en segundo plano no suma')
c.seguir(60_000)
ok(c.leer(63_000) === 8000, 'al volver sigue sumando (5 s + 3 s)')
c.pausar(63_000); c.pausar(70_000)
ok(c.leer(99_000) === 8000, 'pausar dos veces no cambia nada')
c.reiniciar(100_000, true)
ok(c.leer(102_000) === 2000, 'reiniciar pone a cero')
c = M.crearCronometro(0, false)
ok(c.leer(10_000) === 0, 'si empieza en segundo plano, no cuenta')
c.seguir(10_000)
ok(c.leer(12_000) === 2000, 'seguir lo arranca')
ok(M.crearCronometro(5000, true).leer(1000) === 0, 'un reloj que va hacia atrás nunca da negativo')

console.log('── Acciones: tipo, migración y etiquetas coinciden ──')
const hook = leer('src/hooks/useAnalytics.ts')
const tipo = /type TipoEvento =([\s\S]*?)\n\ninterface/.exec(hook)?.[1] ?? ''
const enTipo = [...tipo.matchAll(/'([a-z_]+)'/g)].map(m => m[1])
const migracion = leer('supabase/migrations/20261221000000_analytics_medicion.sql')
// La vista de acciones se redefine en migraciones posteriores: vale la última (todas las acciones deben salir en ella)
const migracionAcciones = leer('supabase/migrations/20261226000000_analytics_agrupar_regiones.sql')
const bloqueAcciones = /create or replace view public\.v_acciones[\s\S]*?order by/.exec(migracionAcciones)?.[0] ?? ''
ok(/alter view public\.v_acciones set \(security_invoker = true\)/.test(migracionAcciones), 'v_acciones (migración nueva): security_invoker = true')
ok(/from public\.v_eventos_30d/.test(bloqueAcciones), 'v_acciones sigue leyendo de v_eventos_30d (que excluye a la administradora)')
for (const a of M.EVENTOS_ACCION) {
  ok(enTipo.includes(a), `${a} está en el tipo TipoEvento de useAnalytics`)
  ok(bloqueAcciones.includes(`'${a}'`), `${a} sale en la vista v_acciones`)
  ok(a.length <= 40, `${a} cabe en los 40 caracteres que admite la política`)
}
ok(enTipo.includes('pagina_vista') && enTipo.includes('permanencia'), 'pagina_vista y permanencia están en el tipo')
// Todo `evento: '…'` escrito en src/ debe existir en el tipo
const usados = new Set()
const recorrer = d => {
  for (const f of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) {
    const rel = `${d}/${f.name}`
    if (f.isDirectory()) recorrer(rel)
    else if (/\.(ts|tsx)$/.test(f.name)) {
      for (const m of leer(rel).matchAll(/evento:\s*'([a-z_]+)'/g)) usados.add(`${m[1]}  (${rel})`)
    }
  }
}
recorrer('src')
const desconocidos = [...usados].filter(u => !enTipo.includes(u.split(' ')[0]))
ok(desconocidos.length === 0, 'ningún evento escrito en src/ se sale del tipo', desconocidos.join('; '))
ok([...usados].every(u => u.split(' ')[0].length <= 40), 'ningún nombre de evento pasa de 40 caracteres')
const hayEtiqueta = (ev, det) => E.etiquetaAccion(ev, det) !== (det ? `${ev} · ${det}` : ev)
for (const [ev, det] of [['instalacion_pwa', 'aviso_mostrado'], ['instalacion_pwa', 'aceptada'], ['instalacion_pwa', 'rechazada'],
  ['instalacion_pwa', 'cerrada'], ['instalacion_pwa', 'instalada'], ['compartir', 'imagen'], ['compartir', 'texto'],
  ['compartir', 'descarga'], ['compartir', 'enlace'], ['escucha_voz', ''], ['registro_enviado', 'email'],
  ['registro_enviado', 'google'], ['sesion_iniciada', 'email'], ['sesion_iniciada', 'google'], ['lista_espera', 'monthly'],
  ['lista_espera', 'yearly'], ['lista_espera', 'expertos'], ['push_activado', ''], ['lilith_calculada', 'con_hora'], ['lilith_calculada', 'sin_hora'], ['agrupar_regiones', '']]) {
  ok(hayEtiqueta(ev, det), `etiqueta en español para ${ev}${det ? ' · ' + det : ''}`)
}
// Los detalles que escribe el código existen como etiqueta
const codigo = ['src/components/PWAInstallPrompt.tsx', 'src/components/Compartir.tsx', 'src/pages/Auth.tsx', 'src/pages/AuthCallback.tsx',
  'src/pages/Premium.tsx', 'src/pages/ExpertoPerfil.tsx', 'src/components/BotonVoz.tsx', 'src/components/RecordatorioDiario.tsx', 'src/pages/Lilith.tsx', 'src/pages/Tradiciones.tsx'].map(leer).join('\n')
// Solo se comprueban los detalles escritos como texto fijo; los dinámicos (aceptada/rechazada, plan) ya están en la lista de arriba
const pares = [...codigo.matchAll(/evento:\s*'([a-z_]+)'(?:,\s*detalle:\s*('([a-z_]+)'|[^}]+))?/g)]
  .filter(m => m[2] === undefined || m[3] !== undefined)
  .map(m => [m[1], m[3] ?? ''])
ok(pares.length >= 15, 'se encuentran los puntos donde el código anota acciones', String(pares.length))
const sinEtiqueta = pares.filter(([e, d]) => !hayEtiqueta(e, d)).map(([e, d]) => `${e}|${d}`)
ok(sinEtiqueta.length === 0, 'todo (evento, detalle) que escribe el código tiene etiqueta en el panel', sinEtiqueta.join('; '))
const lil = leer('src/pages/Lilith.tsx')
ok(/evento: 'lilith_calculada'[^\n]*'con_hora'[^\n]*'sin_hora'/.test(lil), 'Lilith anota «calculada» con detalle con_hora o sin_hora (nunca fecha, lugar ni resultado)')
ok(!/evento: 'lilith_calculada'[^\n]*(fecha|ciudad|pos\.|signo)/.test(lil), 'el evento de Lilith no lleva datos de la persona')
ok(E.EVENTOS_DE_LA_IA.has('fallo_ia'), 'los fallos de la IA tienen su propia tarjeta')
ok(E.etiquetaAccion('cosa_rara', 'x') === 'cosa_rara · x', 'una acción desconocida se enseña con su código (nada queda oculto)')

ok(/valor === 'regiones' && agrupacion !== 'regiones'\) void registrarEvento\(\{ evento: 'agrupar_regiones' \}\)/.test(leer('src/pages/Tradiciones.tsx')), '«Regiones» solo se anota al cambiar a regiones y sin más datos')

console.log('── Migración ──')
ok(/add column if not exists ruta text/.test(migracion) && /add column if not exists detalle text/.test(migracion), 'crea las columnas ruta y detalle (idempotente)')
ok(/length\(coalesce\(ruta, ''\)\) <= 60/.test(migracion) && /length\(coalesce\(detalle, ''\)\) <= 40/.test(migracion), 'la política limita ruta (60) y detalle (40)')
ok(/length\(coalesce\(origen, ''\)\) <= 40/.test(migracion) && /length\(coalesce\(campana, ''\)\) <= 40/.test(migracion), 'la política conserva los límites de origen y campaña')
ok(/user_id is null or user_id = \(select auth\.uid\(\)\)/.test(migracion), 'la política sigue impidiendo escribir como otra persona')
const vistas = [...migracion.matchAll(/create or replace view public\.(v_[a-z0-9_]+)/g)].map(m => m[1])
ok(vistas.length >= 12, 'define las vistas nuevas', vistas.join(', '))
for (const v of vistas) ok(new RegExp(`alter view public\\.${v} set \\(security_invoker = true\\)`).test(migracion), `${v}: security_invoker = true`)
ok(/not exists \(select 1 from public\.admin_users/.test(migracion), 'la base excluye la cuenta administradora')
ok(!/\bdrop (table|view|column)\b/i.test(migracion), 'es aditiva: no borra tablas, vistas ni columnas')
ok(!/revoke select/i.test(migracion), 'no quita permisos de lectura a nadie')
const rpc = /create or replace function public\.admin_contadores[\s\S]*?\$f\$;/.exec(migracion)?.[0] ?? ''
ok(/security definer/.test(rpc) && /set search_path to 'public'/.test(rpc), 'admin_contadores es security definer con search_path fijo')
ok(/not exists \(select 1 from public\.admin_users/.test(rpc) && /errcode = '42501'/.test(rpc), 'admin_contadores rechaza a quien no es administrador')
ok(!/email|contenido|jwt/i.test(rpc.replace(/lista_espera/g, '')), 'admin_contadores no toca correos ni contenido de nadie')
ok(/revoke execute on function public\.admin_contadores\(\) from public, anon/.test(migracion), 'admin_contadores no se puede llamar sin sesión')
ok(!/inet|user_agent|useragent|x-forwarded|remote_addr/i.test(migracion), 'la migración no lee direcciones de red ni el user agent')

console.log('── useAnalytics y navegación ──')
const iConsent = hook.indexOf('analiticasPermitidas()')
const iInsert = hook.indexOf(".from('analytics_eventos')")
ok(iConsent > 0 && iConsent < iInsert, 'el consentimiento se comprueba antes de preparar el evento')
ok(/sinColumnasNuevas/.test(hook) && /origen\|campana\|ruta\|detalle/.test(hook), 'tolera que las columnas nuevas aún no existan')
ok(/rutaMedible\(window\.location\.pathname\)/.test(hook), 'cada evento lleva la ruta de la pantalla (sin consulta)')
ok(/registrarEventoYEsperar/.test(hook), 'hay forma de esperar el envío antes de cambiar de página')
const nav = leer('src/components/MedirNavegacion.tsx')
ok(!/location\.search|location\.hash|\.href/.test(nav), 'la navegación nunca lee la consulta ni el fragmento de la URL')
ok(/useLocation/.test(nav) && /pathname/.test(nav), 'usa solo el pathname del router')
ok(/pagina_vista/.test(nav) && /permanencia/.test(nav) && /visibilitychange/.test(nav), 'anota página vista, permanencia y segundo plano')
ok(/EVENTO_CONSENTIMIENTO/.test(nav), 'cuenta la pantalla abierta cuando se acepta la analítica')
ok(/MedirNavegacion/.test(leer('src/App.tsx')), 'App monta MedirNavegacion')
ok(/EVENTO_CONSENTIMIENTO/.test(leer('src/lib/consentimiento.ts')), 'guardar la decisión avisa a la pantalla abierta')
const gem = leer('src/lib/gemini.ts')
ok(/fallo_ia/.test(gem) && /detalle:\s*resultado\.codigo/.test(gem), 'llamarGemini anota solo el código del fallo')
ok(!/fallo_ia[^\n]*(prompt|texto)/.test(gem), 'el fallo no lleva ni el prompt ni la respuesta')
ok(/\/admin|panel-experto/.test(leer('src/lib/medicion.ts')), 'las pantallas internas están excluidas')

console.log('── Panel ──')
const admin = leer('src/pages/Admin.tsx')
ok(/id: 'audiencia'/.test(admin) && /TabAudiencia/.test(admin), 'Admin tiene la pestaña Audiencia')
ok(/'audiencia'/.test(leer('src/pages/admin/nucleo.ts')), 'PestanaId incluye audiencia')
const consultas = leer('src/pages/admin/consultas.ts')
for (const v of vistas.filter(x => x !== 'v_eventos_30d')) ok(consultas.includes(`'${v}'`), `el panel lee ${v}`)
ok(consultas.includes("rpc('admin_contadores')"), 'el panel llama a admin_contadores')
ok(!/\.from\('analytics_eventos'\)\.select\([^)]*\bemail\b/.test(consultas), 'el panel no pide correos a la analítica')

console.log('── Etiquetas del panel ──')
ok(E.etiquetaFalloIA('limite_dia') === 'Cupo diario del plan agotado', 'etiqueta de un fallo de cupo')
ok(E.etiquetaFalloIA('inventado') === 'inventado', 'un código desconocido se enseña tal cual')
ok(['limite_invitado', 'limite_dia', 'limite_hora', 'presupuesto', 'pausado'].every(E.esFalloDeCupo), 'los fallos de cupo no se pintan como avería')
ok(!E.esFalloDeCupo('ia') && !E.esFalloDeCupo('red') && !E.esFalloDeCupo('interno'), 'los fallos reales sí')
ok(E.etiquetaRuta('/') === 'Portada ( / )' && E.etiquetaRuta('/hoy') === '/hoy', 'la portada se nombra')
ok(E.etiquetaDia(0) === 'Domingo' && E.etiquetaDia(6) === 'Sábado' && E.etiquetaDia(9) === '9', 'los días empiezan en domingo, como getDay()')
ok(E.formatearSegundos(0) === '—' && E.formatearSegundos(45) === '45 s' && E.formatearSegundos(185) === '3 min 05 s' && E.formatearSegundos(NaN) === '—', 'formato de segundos')
ok(E.pct(1, 3) === 33 && E.pct(2, 3) === 67 && E.pct(5, 0) === 0, 'porcentaje redondeado y sin dividir por cero')
ok(/Ninguna visita/.test(E.avisoDeMuestra(0)), 'aviso con 0 visitas')
ok(/Solo 1 visita /.test(E.avisoDeMuestra(1)) && /Solo 12 visitas/.test(E.avisoDeMuestra(12)), 'aviso con pocas visitas, en singular y plural')
ok(E.avisoDeMuestra(30) === null && E.avisoDeMuestra(500) === null, 'sin aviso cuando hay muestra')

console.log('── Tradiciones consultadas cada día ──')
const herr = [{ nombre: 'Tarot', ruta: '/tarot' }, { nombre: 'Tarot 78', ruta: '/tarot78' }, { nombre: 'Símbolos', ruta: '/simbolos' }]
const v = (ruta, sesion, dia, hora = 12) => ({ ruta, sesion, fecha: new Date(2026, 11, dia, hora).toISOString() })
const porDia = E.consultasPorDia([v('/tarot', 'a', 26), v('/tarot', 'a', 26, 13), v('/tarot', 'b', 26), v('/tarot78', 'a', 26),
  v('/simbolos/serpiente', 'a', 27), v('/simbolos', 'a', 27), v('/perfil', 'a', 27), v('/', 'b', 27), v('/tarot', 'a', 27, 0)], herr)
ok(porDia.map(d => d.dia).join() === '2026-12-27,2026-12-26', 'agrupa por fecha local, el día más reciente primero')
ok(JSON.stringify(porDia[1].tradiciones) === JSON.stringify([{ nombre: 'Tarot', sesiones: 2 }, { nombre: 'Tarot 78', sesiones: 1 }]), 'cada visita cuenta una vez y «/tarot78» no suma en «/tarot»')
ok(JSON.stringify(porDia[0].tradiciones) === JSON.stringify([{ nombre: 'Símbolos', sesiones: 1 }, { nombre: 'Tarot', sesiones: 1 }]), 'las fichas suman en su herramienta y el resto de pantallas queda fuera')
ok(E.consultasPorDia([{ ruta: '/tarot', sesion: 'a', fecha: 'x' }], herr).length === 0, 'una fecha rota no rompe nada')
ok(!/user_id|email/.test(/function cargarVistasPagina[\s\S]*?\n}/.exec(consultas)[0]), 'la consulta no pide cuentas ni correos')

console.log('── Texto legal ──')
const legal = leer('src/pages/Legal.tsx')
ok(/Páginas y acciones:/.test(legal) && /Nunca guardamos lo que escribes/.test(legal), 'Legal explica páginas y acciones')
ok(/180 días/.test(legal.split('Páginas y acciones:')[1]?.slice(0, 700) ?? ''), 'y que se eliminan a los 180 días')

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} comprobaciones fallan`)
process.exit(fallos === 0 ? 0 : 1)
