#!/usr/bin/env node
// scripts/marsella-imagenes.mjs
// ============================================================
// Genera las imágenes del Tarot de Marsella (public/marsella/) a partir de los escaneos de la baraja de
// Jean Dodal (Lyon, hacia 1701–1715) que conserva la Biblioteca Nacional de Francia (Gallica) y que
// Wikimedia Commons publica en dominio público. Los archivos se llaman «Jean_Dodal_M00.jpg» (arcanos
// mayores 00–21) y «Jean_Dodal_B01.jpg»…«Jean_Dodal_E14.jpg» (palos: B bastos, C copas, D oros, E espadas;
// 01 = As … 10, 11 = Valet, 12 = Cavalier, 13 = Reine, 14 = Roi), más «Jean_Dodal_Tarot_reverse.jpg» (dorso).
//
// Salida (WebP, al tamaño con que se pintan, con margen para pantallas de 3x):
//   public/marsella/<id>.webp     360 px de ancho   ficha de la carta
//   public/marsella/p/<id>.webp   180 px de ancho   miniatura de la galería
//   public/marsella/dorso.webp    240 px de ancho
// donde <id> es «m00»…«m21» y «bastos-01»…«oros-14» (src/lib/marsella.ts).
//
// Uso (desde la raíz del repo; necesita ImageMagick):
//   node scripts/marsella-imagenes.mjs                         descarga las miniaturas de 500 px de Commons
//   node scripts/marsella-imagenes.mjs --originales <carpeta>  usa los JPG de esa carpeta (M00.jpg o Jean_Dodal_M00.jpg)
//   node scripts/marsella-imagenes.mjs --solo m00,oros-01      solo esas cartas
//
// Nota: ImageMagick 6 ignora -quality al escribir WebP y usa su calidad por defecto (~75); las versiones nuevas sí lo respetan.
//
// Commons limita el ritmo de descarga (HTTP 429 con cabecera retry-after): el script la respeta y puede
// tardar. Es idempotente: reconvierte lo que se le pide y no toca el resto. No guarda los originales.
// ============================================================

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SALIDA = path.join(RAIZ, 'public', 'marsella')
const UA = 'marsella-imagenes/1.0'

const LETRA_PALO = { bastos: 'B', copas: 'C', oros: 'D', espadas: 'E' }
const PALOS = ['bastos', 'copas', 'espadas', 'oros']
const dos = n => String(n).padStart(2, '0')

/** id de la app → código del archivo de Dodal */
const CARTAS = [
  ...Array.from({ length: 22 }, (_, i) => ({ id: `m${dos(i)}`, codigo: `M${dos(i)}` })),
  ...PALOS.flatMap(p => Array.from({ length: 14 }, (_, i) => ({ id: `${p}-${dos(i + 1)}`, codigo: `${LETRA_PALO[p]}${dos(i + 1)}` }))),
]
const DORSO = { id: 'dorso', codigo: 'Tarot_reverse' }

const arg = nombre => { const i = process.argv.indexOf(nombre); return i >= 0 ? process.argv[i + 1] : undefined }
const carpetaOriginales = arg('--originales')
const solo = arg('--solo')?.split(',').map(s => s.trim()).filter(Boolean)

if (spawnSync('convert', ['-version']).status !== 0) { console.error('Falta ImageMagick (convert).'); process.exit(1) }
if (solo) {
  const validos = new Set([...CARTAS.map(c => c.id), 'dorso'])
  const mal = solo.filter(s => !validos.has(s))
  if (mal.length) { console.error('Cartas desconocidas:', mal.join(', ')); process.exit(1) }
}

const esJpeg = ruta => {
  try { const f = fs.openSync(ruta, 'r'); const b = Buffer.alloc(3); fs.readSync(f, b, 0, 3, 0); fs.closeSync(f); return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff } catch { return false }
}
const dormir = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

/** Descarga la miniatura de 500 px de Commons respetando retry-after. Devuelve true si el archivo es un JPEG válido. */
function descargar(codigo, destino) {
  const nombre = `Jean_Dodal_${codigo}.jpg`
  // thumb.php de commons.wikimedia.org sirve la miniatura directamente; la dirección de upload.wikimedia.org
  // se limita mucho más (HTTP 429) cuando varios usuarios comparten la misma IP de salida.
  const url = `https://commons.wikimedia.org/w/thumb.php?f=${nombre}&w=500`
  for (let intento = 1; intento <= 30; intento++) {
    const r = spawnSync('curl', ['-s', '-m', '60', '-A', UA, '-D', '-', '-o', destino, url], { encoding: 'utf8' })
    const codigos = [...(r.stdout ?? '').matchAll(/HTTP\/\S+ (\d+)/g)].map(m => m[1])
    const estado = codigos[codigos.length - 1] ?? '0'
    if (estado === '200' && esJpeg(destino)) return true
    if (!['429', '503', '0', '200'].includes(estado)) { console.error(`  ${codigo}: HTTP ${estado}`); return false }
    const ra = [...(r.stdout ?? '').matchAll(/retry-after:\s*(\d+)/gi)].map(m => Number(m[1]))
    dormir((Math.max(ra.length ? ra[ra.length - 1] : 10, 10) + 1) * 1000)
  }
  return false
}

function origen(c, carpetaTemp) {
  if (carpetaOriginales) {
    for (const n of [`${c.codigo}.jpg`, `Jean_Dodal_${c.codigo}.jpg`]) {
      const ruta = path.join(carpetaOriginales, n)
      if (esJpeg(ruta)) return ruta
    }
    return null
  }
  const ruta = path.join(carpetaTemp, `${c.codigo}.jpg`)
  return esJpeg(ruta) || descargar(c.codigo, ruta) ? ruta : null
}

function convertir(entrada, salida, ancho, calidad) {
  fs.mkdirSync(path.dirname(salida), { recursive: true })
  const r = spawnSync('convert', [entrada, '-auto-orient', '-strip', '-resize', `${ancho}x`, '-quality', String(calidad), '-define', 'webp:method=6', salida], { encoding: 'utf8' })
  if (r.status !== 0) { console.error(`  convert falló con ${entrada}: ${r.stderr}`); return false }
  return true
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'marsella-'))
const pedidas = [...CARTAS, DORSO].filter(c => !solo || solo.includes(c.id))
let bien = 0
const faltan = []

for (const c of pedidas) {
  const entrada = origen(c, temp)
  if (!entrada) { faltan.push(c.id); console.log(`FALTA  ${c.id}`); continue }
  const ok = c.id === 'dorso'
    ? convertir(entrada, path.join(SALIDA, 'dorso.webp'), 240, 78)
    : convertir(entrada, path.join(SALIDA, `${c.id}.webp`), 360, 80) && convertir(entrada, path.join(SALIDA, 'p', `${c.id}.webp`), 180, 78)
  if (ok) { bien++; console.log(`ok     ${c.id}`) } else faltan.push(c.id)
}
fs.rmSync(temp, { recursive: true, force: true })

console.log(`\n${bien} de ${pedidas.length} imágenes generadas en public/marsella/` + (faltan.length ? `; sin generar: ${faltan.join(', ')}` : ''))
process.exit(faltan.length ? 1 : 0)
