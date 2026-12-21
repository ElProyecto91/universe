#!/usr/bin/env node
// scripts/etiquetas-prueba.mjs
// ============================================================
// Comprueba, leyendo el código fuente, tres coherencias pequeñas que ya fallaron una vez:
//   · Ninguna tarjeta de /tradiciones lleva la etiqueta «GRATIS» si su ruta está en RUTAS_PREMIUM (Feng Shui decía GRATIS y es de plan).
//   · Cada ruta de las tarjetas de /tradiciones existe en App.tsx.
//   · El aviso de instalación explica el menú Compartir en iPhone/iPad (allí no existe `beforeinstallprompt`) y respeta lo rechazado.
//   · Compartir traduce el texto (no solo el título) párrafo a párrafo.
// Uso: node scripts/etiquetas-prueba.mjs   (no necesita dependencias)
// ============================================================

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let fallos = 0
const ok = (cond, texto, extra = '') => {
  if (!cond) fallos++
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${texto}${extra ? '  → ' + extra : ''}`)
}
const leer = ruta => fs.readFileSync(path.join(RAIZ, ruta), 'utf8')

const trad = leer('src/pages/Tradiciones.tsx'), plan = leer('src/lib/planUtils.ts'), app = leer('src/App.tsx')
const bloque = plan.slice(plan.indexOf('RUTAS_PREMIUM'), plan.indexOf('])', plan.indexOf('RUTAS_PREMIUM')))
const premium = new Set([...bloque.matchAll(/'(\/[^']+)'/g)].map(m => m[1]))
const tarjetas = [...trad.matchAll(/\{ id: '([^']+)'[^\n]*?ruta: '([^']+)'([^\n]*?)\}/g)].map(m => ({ id: m[1], ruta: m[2], gratis: /etiqueta: 'GRATIS'/.test(m[3]) }))

ok(tarjetas.length >= 60, 'Se leen las tarjetas de Tradiciones', String(tarjetas.length))
ok(premium.size >= 30, 'Se lee RUTAS_PREMIUM', String(premium.size))
const mal = tarjetas.filter(t => t.gratis && premium.has(t.ruta)).map(t => t.ruta)
ok(mal.length === 0, 'Ninguna tarjeta «GRATIS» tiene una ruta de plan Premium', mal.join(', '))
const sinRuta = tarjetas.filter(t => !app.includes(`path="${t.ruta}"`) && !app.includes(`path='${t.ruta}'`)).map(t => t.ruta)
ok(sinRuta.length === 0, 'Cada tarjeta enlaza a una ruta que existe en App.tsx', sinRuta.join(', '))
ok(tarjetas.filter(t => t.gratis).length >= 5, 'Las tarjetas gratuitas conservan su etiqueta', String(tarjetas.filter(t => t.gratis).length))

// Filtro «Solo las gratuitas»: usa la misma etiqueta que las tarjetas, es un botón con estado y deja la lista por categorías.
ok(/const esGratis = \(item: Tradicion\)[^\n]*item\.etiqueta === 'GRATIS'/.test(trad), 'El filtro de gratuitas se basa en la etiqueta GRATIS de la tarjeta')
ok(/aria-pressed=\{soloGratis\}/.test(trad) && />\s*Solo las gratuitas\s*</.test(trad), 'El botón «Solo las gratuitas» informa de su estado con aria-pressed')
ok(/filter\(c => c\.tradiciones\.length > 0\)/.test(trad), 'Con el filtro desaparecen las categorías que se quedan vacías')
for (const idioma of ['en', 'pt', 'fr', 'it', 'de']) {
  const d = JSON.parse(leer(`src/i18n/diccionarios/${idioma}/ui.json`))
  const claves = Object.keys(d).length ? d : {}
  const tiene = txt => Object.values(claves).some(v => (typeof v === 'string' ? v : v?.[idioma] ?? v?.t) !== undefined) && JSON.stringify(claves).includes(JSON.stringify(txt).slice(1, -1))
  ok(tiene('Solo las gratuitas') && tiene('{0} herramientas gratuitas, abiertas a todo el mundo.'), `El filtro de gratuitas está traducido (${idioma})`)
}

const pwa = leer('src/components/PWAInstallPrompt.tsx')
ok(/iphone\|ipad\|ipod/i.test(pwa) && /maxTouchPoints/.test(pwa), 'El aviso detecta iPhone, iPad (también el que se presenta como Mac) e iPod')
ok(/Añadir a pantalla de inicio/.test(pwa) && /Compartir/.test(pwa), 'En iOS explica Compartir → «Añadir a pantalla de inicio»')
ok(/standalone/.test(pwa) && /pwa_prompt_rechazado/.test(pwa), 'No sale si ya está instalada ni si se rechazó')
ok(/removeEventListener\('appinstalled'/.test(pwa) && /clearTimeout/.test(pwa), 'Limpia sus escuchas y su temporizador al desmontarse')
ok(/modo === 'navegador' && \(/.test(pwa), 'El botón «Instalar app» solo sale donde existe el aviso del navegador')

const comp = leer('src/components/Compartir.tsx')
ok(/textoEs\.split\('\\n'\)\.map\(traducir\)/.test(comp), 'Compartir traduce el texto párrafo a párrafo, no solo el título')

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLO(S)`)
process.exit(fallos === 0 ? 0 : 1)
