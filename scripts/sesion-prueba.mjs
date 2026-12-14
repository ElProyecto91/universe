#!/usr/bin/env node
// scripts/sesion-prueba.mjs
// ============================================================
// Verifica el número de sesión de la analítica sin navegador (src/lib/sesion.ts):
//   · La primera vez es la sesión 1 y es nueva.
//   · Más eventos dentro de la misma sesión no suben el contador ni cambian el id.
//   · Pasados 30 minutos sin actividad (o en una pestaña nueva) empieza otra sesión y el contador sube.
//   · La actividad mantiene viva la sesión aunque pase más de media hora desde que empezó.
//   · Un contador dañado o ausente no rompe nada.
//   · useAnalytics ya no lee el contador sin escribirlo (el fallo que dejaba todo en «sesión 1»).
// Uso: node scripts/sesion-prueba.mjs   (necesita `npm install`; usa esbuild, que ya trae Vite)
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

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'sesion-'))
const salida = path.join(carpeta, 's.mjs')
await build({
  stdin: { contents: "export * from './src/lib/sesion'", resolveDir: RAIZ, loader: 'ts' },
  outfile: salida, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent',
})
const S = await import(pathToFileURL(salida).href)

const almacen = (inicial = {}) => {
  const datos = { ...inicial }
  return { getItem: k => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = String(v) }, datos }
}
let n = 0
const id = () => `id${++n}`
const MIN = 60 * 1000
const T0 = Date.UTC(2026, 11, 14, 10, 0, 0)

console.log('── Primera visita ──')
{
  const local = almacen(), pestana = almacen()
  const a = S.sesionActual(local, pestana, T0, id)
  ok(a.numero === 1 && a.nueva && !!a.id, 'La primera sesión es la 1 y es nueva', JSON.stringify(a))
  ok(local.datos[S.CLAVE_NUM_SESIONES] === '1', 'El contador se guarda (antes no se escribía nunca)')
  const b = S.sesionActual(local, pestana, T0 + 5 * MIN, id)
  ok(b.numero === 1 && !b.nueva && b.id === a.id, 'Otro evento a los 5 min sigue en la misma sesión')
}

console.log('\n── Volver ──')
{
  const local = almacen(), pestana = almacen()
  const a = S.sesionActual(local, pestana, T0, id)
  const b = S.sesionActual(local, pestana, T0 + 31 * MIN, id)
  ok(b.numero === 2 && b.nueva && b.id !== a.id, 'A los 31 min sin actividad empieza la sesión 2 con otro id', JSON.stringify(b))
  const c = S.sesionActual(local, almacen(), T0 + 24 * 60 * MIN, id)
  ok(c.numero === 3 && c.nueva, 'Al día siguiente, en una pestaña nueva, es la sesión 3', JSON.stringify(c))
  ok(local.datos[S.CLAVE_NUM_SESIONES] === '3', 'El contador guardado es 3')
}

console.log('\n── La actividad mantiene la sesión ──')
{
  const local = almacen(), pestana = almacen()
  const a = S.sesionActual(local, pestana, T0, id)
  let ultimo = a
  for (let m = 20; m <= 120; m += 20) ultimo = S.sesionActual(local, pestana, T0 + m * MIN, id)
  ok(ultimo.id === a.id && ultimo.numero === 1, 'Dos horas de uso con eventos cada 20 min son una sola sesión', JSON.stringify(ultimo))
}

console.log('\n── Datos raros ──')
{
  for (const malo of ['abc', '', '-4', 'NaN', '0']) {
    const local = almacen({ [S.CLAVE_NUM_SESIONES]: malo }), pestana = almacen()
    const a = S.sesionActual(local, pestana, T0, id)
    ok(a.numero === 1 && a.nueva, `Contador dañado («${malo}») se trata como primera visita`, JSON.stringify(a))
  }
  const local = almacen({ [S.CLAVE_NUM_SESIONES]: '7' }), pestana = almacen({ [S.CLAVE_ID]: 'x', [S.CLAVE_ULTIMA]: 'no-es-un-numero' })
  const a = S.sesionActual(local, pestana, T0, id)
  ok(a.nueva && a.numero === 8, 'Una última actividad ilegible abre sesión nueva sin perder el contador', JSON.stringify(a))
}

console.log('\n── El código ya no lee sin escribir ──')
{
  const hook = fs.readFileSync(path.join(RAIZ, 'src', 'hooks', 'useAnalytics.ts'), 'utf8')
  ok(hook.includes("sesionActual(localStorage, sessionStorage, Date.now())"), 'useAnalytics calcula la sesión con sesionActual')
  ok(!/getItem\(['"]universe_num_sesiones['"]\)/.test(hook), 'useAnalytics ya no lee universe_num_sesiones por su cuenta')
  const antes = hook.indexOf('analiticasPermitidas()'), despues = hook.indexOf('sesionActual(localStorage')
  ok(antes !== -1 && despues > antes, 'La sesión se calcula después de comprobar el consentimiento')
}

fs.rmSync(carpeta, { recursive: true, force: true })
console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : fallos + ' FALLO(S)'}`)
process.exit(fallos ? 1 : 0)
