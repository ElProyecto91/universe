// Pruebas de las decisiones de coste de la IA (comprobaciones sobre el código fuente).
// Uso: node scripts/costes-prueba.mjs
import { readFileSync } from 'node:fs'
let fallos = 0
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fallos++ }
const leer = (r) => readFileSync(new URL('../' + r, import.meta.url), 'utf8')

console.log('── Lecturas largas con el modelo barato (Lite) ──')
for (const p of ['Runas', 'Tarot', 'IChing', 'RuedaVida', 'Guia', 'PaganPaths', 'CartaNatal']) {
  const s = leer(`src/pages/${p}.tsx`)
  ok(/usarLite:\s*true/.test(s) && !/usarLite:\s*false/.test(s), `${p}: usa Lite`)
}

console.log('── Tarot 78: la carta se sortea en el navegador ──')
const t78 = leer('src/pages/Tarot78.tsx')
ok((t78.match(/llamarGemini\(\{/g) || []).length === 1, 'Tarot 78 hace una sola llamada a la IA por lectura')
ok(/enteroAlAzar\(CARTAS_VALIDAS\.length\)/.test(t78), 'la carta sale de enteroAlAzar')
ok(!/Elige la carta más relevante/.test(t78), 'ya no se le pide a la IA que elija la carta')
ok(/La carta elegida es: \$\{cartaValida\}/.test(t78), 'la IA recibe la carta sorteada para interpretarla')

console.log('── Ninguna herramienta usa Flash salvo decisión expresa ──')
import { readdirSync } from 'node:fs'
const usaFlash = []
for (const f of readdirSync(new URL('../src/pages/', import.meta.url))) {
  if (!f.endsWith('.tsx')) continue
  const s = leer('src/pages/' + f)
  if (/usarLite:\s*false/.test(s)) usaFlash.push(f)
}
ok(usaFlash.length === 0, `sin llamadas Flash en páginas${usaFlash.length ? ' (' + usaFlash.join(', ') + ')' : ''}`)

console.log('── Caché: nada con datos personales en el prompt ──')
// Un prompt con el nombre o la pregunta de la persona no se repite nunca (cero aciertos) y guardaría su
// lectura en una caché compartida: no se activa. Esta prueba falla si alguien lo hace.
const malCacheadas = []
for (const f of readdirSync(new URL('../src/pages/', import.meta.url))) {
  if (!f.endsWith('.tsx')) continue
  const s = leer('src/pages/' + f)
  if (/cacheable:\s*true/.test(s) && /\$\{(nombre|pregunta|sueno)\b/.test(s.slice(0, s.search(/cacheable:\s*true/)))) malCacheadas.push(f)
}
ok(malCacheadas.length === 0, `ninguna página cachea un prompt con nombre o pregunta${malCacheadas.length ? ' (' + malCacheadas.join(', ') + ')' : ''}`)

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`)
process.exit(fallos ? 1 : 0)
