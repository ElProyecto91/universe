#!/usr/bin/env node
// scripts/fotos-prueba.mjs
// ============================================================
// Regla del dueño: no puede haber imágenes repetidas. Una foto, una herramienta.
//   · Ninguna foto la comparten dos herramientas distintas, ni entre pantallas (Landing, Universo, Tradiciones).
//   · Una herramienta tiene la misma foto en todas las pantallas donde sale.
//   · Una herramienta no sale dos veces en /tradiciones (se vería su foto repetida en la misma pantalla).
//   · Todas las fotos citadas existen, y no hay dos archivos con el mismo contenido en public/fotos ni public/portada.
// No detecta la misma fotografía recortada de otra forma o con otro tono: eso se revisa a ojo (hoja de contactos).
// Uso: node scripts/fotos-prueba.mjs   (no necesita dependencias)
// ============================================================

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const leer = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

let fallos = 0
function ok(condicion, mensaje, detalle = '') {
  if (condicion) console.log(`PASS  ${mensaje}`)
  else {
    fallos++
    console.log(`FAIL  ${mensaje}${detalle ? `\n        ${detalle}` : ''}`)
  }
}

// Cada pantalla escribe su lista en una sola línea por tarjeta, con foto y ruta.
const PANTALLAS = [
  { nombre: 'Tradiciones', archivo: 'src/pages/Tradiciones.tsx', patron: /id: '(?<id>[^']+)', foto: '(?<foto>[^']+)'.*?ruta: '(?<ruta>[^']+)'/g },
  { nombre: 'Landing', archivo: 'src/pages/Landing.tsx', patron: /ruta: '(?<ruta>[^']+)'.*?foto: '(?<foto>[^']+)'/g },
  { nombre: 'Universo', archivo: 'src/pages/Universo.tsx', patron: /foto: '(?<foto>[^']+)'.*?ruta: '(?<ruta>[^']+)'/g },
]

const usos = [] // { pantalla, ruta, foto, id }
for (const p of PANTALLAS) {
  const encontrados = [...leer(p.archivo).matchAll(p.patron)].map((m) => ({ pantalla: p.nombre, ...m.groups }))
  ok(encontrados.length > 0, `${p.nombre}: se leen las tarjetas con foto (${encontrados.length})`)
  usos.push(...encontrados)
}

const porFoto = new Map()
const porRuta = new Map()
for (const u of usos) {
  if (!porFoto.has(u.foto)) porFoto.set(u.foto, new Set())
  porFoto.get(u.foto).add(u.ruta)
  if (!porRuta.has(u.ruta)) porRuta.set(u.ruta, new Set())
  porRuta.get(u.ruta).add(u.foto)
}

const compartidas = [...porFoto].filter(([, rutas]) => rutas.size > 1).map(([foto, rutas]) => `${foto} → ${[...rutas].join(', ')}`)
ok(compartidas.length === 0, 'Ninguna foto la comparten dos herramientas distintas', compartidas.join(' | '))

const variasFotos = [...porRuta].filter(([, fotos]) => fotos.size > 1).map(([ruta, fotos]) => `${ruta} → ${[...fotos].join(', ')}`)
ok(variasFotos.length === 0, 'Cada herramienta tiene la misma foto en todas las pantallas', variasFotos.join(' | '))

const ids = usos.filter((u) => u.pantalla === 'Tradiciones').map((u) => u.id)
const idsRepetidos = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]
ok(idsRepetidos.length === 0, `/tradiciones no repite ninguna herramienta (${ids.length} tarjetas)`, idsRepetidos.join(', '))

const faltan = [...porFoto.keys()].filter((f) => !fs.existsSync(path.join(RAIZ, 'public', f)))
ok(faltan.length === 0, `Todas las fotos citadas existen (${porFoto.size})`, faltan.join(', '))

const porContenido = new Map()
for (const carpeta of ['public/fotos', 'public/portada']) {
  for (const f of fs.readdirSync(path.join(RAIZ, carpeta)).filter((n) => /\.(webp|jpe?g|png)$/i.test(n))) {
    const huella = crypto.createHash('md5').update(fs.readFileSync(path.join(RAIZ, carpeta, f))).digest('hex')
    if (!porContenido.has(huella)) porContenido.set(huella, [])
    porContenido.get(huella).push(`${carpeta}/${f}`)
  }
}
const identicos = [...porContenido.values()].filter((l) => l.length > 1).map((l) => l.join(' = '))
ok(identicos.length === 0, 'No hay dos archivos con el mismo contenido en public/fotos ni public/portada', identicos.join(' | '))

const sinUso = []
for (const f of fs.readdirSync(path.join(RAIZ, 'public/fotos')).filter((n) => n.endsWith('.webp'))) {
  if (!porFoto.has(`/fotos/${f}`)) sinUso.push(f)
}
ok(sinUso.length === 0, 'Ninguna foto de public/fotos queda sin usar', sinUso.join(', '))

console.log(`\n${fallos === 0 ? 'TODO CORRECTO' : `HAY ${fallos} FALLO(S)`}`)
process.exit(fallos === 0 ? 0 : 1)
