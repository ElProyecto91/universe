// Pruebas de las decisiones de coste de la IA (comprobaciones sobre el código fuente).
// Uso: node scripts/costes-prueba.mjs
import { readFileSync, readdirSync } from 'node:fs'
let fallos = 0
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fallos++ }
const leer = (r) => readFileSync(new URL('../' + r, import.meta.url), 'utf8')

console.log('── Lecturas largas con el modelo barato (Lite) ──')
for (const p of ['Runas', 'Tarot', 'IChing', 'RuedaVida', 'Guia', 'PaganPaths', 'CartaNatal']) {
  const s = leer(`src/pages/${p}.tsx`)
  ok(/usarLite:\s*true/.test(s) && !/usarLite:\s*false/.test(s), `${p}: usa Lite`)
}

// Los componentes que llaman a la IA (p. ej. la lectura opcional de /lilith) siguen las mismas reglas que las páginas
for (const f of readdirSync(new URL('../src/components/', import.meta.url))) {
  if (!f.endsWith('.tsx')) continue
  const c = leer('src/components/' + f)
  if (!/llamarGemini\(/.test(c)) continue
  ok(/usarLite:\s*true/.test(c) && !/usarLite:\s*false/.test(c) && !/cacheable:\s*true/.test(c), `componente ${f}: usa Lite y no cachea`)
}

console.log('── Tarot 78: la carta se sortea en el navegador ──')
const t78 = leer('src/pages/Tarot78.tsx')
ok((t78.match(/llamarGemini\(\{/g) || []).length === 1, 'Tarot 78 hace una sola llamada a la IA por lectura')
ok(/enteroAlAzar\(CARTAS_VALIDAS\.length\)/.test(t78), 'la carta sale de enteroAlAzar')
ok(!/Elige la carta más relevante/.test(t78), 'ya no se le pide a la IA que elija la carta')
ok(/La carta elegida es: \$\{cartaValida\}/.test(t78), 'la IA recibe la carta sorteada para interpretarla')

console.log('── Ninguna herramienta usa Flash salvo decisión expresa ──')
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

console.log('── Techos de gasto por plan (cliente y servidor coinciden) ──')
const fn = leer('supabase/functions/gemini/index.ts')
const plan = leer('src/lib/planUtils.ts')
const cli = leer('src/lib/gemini.ts')
const num = (txt, re) => { const m = txt.match(re); return m ? Number(m[1]) : NaN }
const srvFree = { hora: num(fn, /free:\s*\{\s*hora:\s*(\d+)/), dia: num(fn, /free:\s*\{[^}]*dia:\s*(\d+)/), gasto: num(fn, /free:\s*\{[^}]*gastoDiaUsd:\s*([\d.]+)/) }
const srvPrem = { hora: num(fn, /premium:\s*\{\s*hora:\s*(\d+)/), dia: num(fn, /premium:\s*\{[^}]*dia:\s*(\d+)/), gasto: num(fn, /premium:\s*\{[^}]*gastoDiaUsd:\s*([\d.]+)/) }
const cliFree = { hora: num(plan, /free:\s*\{\s*porDia:\s*\d+,\s*porHora:\s*(\d+)/), dia: num(plan, /free:\s*\{\s*porDia:\s*(\d+)/) }
const cliPrem = { hora: num(plan, /premium:\s*\{\s*porDia:\s*\d+,\s*porHora:\s*(\d+)/), dia: num(plan, /premium:\s*\{\s*porDia:\s*(\d+)/) }
ok(srvFree.dia === cliFree.dia && srvFree.hora === cliFree.hora, `cupo gratuito igual en pantalla y en la función (${cliFree.dia}/día, ${cliFree.hora}/hora)`)
ok(srvPrem.dia === cliPrem.dia && srvPrem.hora === cliPrem.hora, `cupo premium igual en pantalla y en la función (${cliPrem.dia}/día, ${cliPrem.hora}/hora)`)
// Peor caso por persona y mes = techo diario × 30: debe quedar en una fracción de lo que paga el plan
ok(srvFree.gasto > 0 && srvFree.gasto <= 0.05, `techo de gasto gratuito ≤ 0,05 USD/día (${srvFree.gasto}) → peor caso ${(srvFree.gasto * 30).toFixed(2)} USD/mes`)
ok(srvPrem.gasto > 0 && srvPrem.gasto <= 0.3, `techo de gasto premium ≤ 0,30 USD/día (${srvPrem.gasto}) → peor caso ${(srvPrem.gasto * 30).toFixed(2)} USD/mes`)
ok(num(fn, /INVITADOS_TOTAL_DIA\s*=\s*(\d+)/) <= 150, 'tope global de invitados ≤ 150 consultas al día')
ok(/usarLite\s*=\s*true/.test(cli), 'el cliente usa Lite por defecto')
ok(/body\?\.usarLite\s*!==\s*false/.test(fn) && !/body\?\.usarLite\s*===\s*true/.test(fn), 'la función usa Lite salvo que se pida Flash de forma expresa')
ok(num(fn, /presupuesto_diario_usd\s*\?\?\s*(\d+)/) <= 1 && num(fn, /presupuesto_mensual_usd\s*\?\?\s*(\d+)/) <= 15, 'presupuestos por defecto de la función ≤ 1 USD/día y ≤ 15 USD/mes')

console.log('── Cron de horóscopos ──')
const cron = leer('api/cron/horoscopo-batch.ts')
ok(/MODELO_POR_DEFECTO\s*=\s*'gemini-3\.1-flash-lite'/.test(cron), 'el cron de horóscopos usa Lite por defecto (con Flash fallaba casi a diario)')
ok(num(cron, /TIMEOUT_PETICION_MS\s*=\s*(\d+)/) >= 30000, 'el cron espera al menos 30 s por petición')

console.log(fallos === 0 ? '\nTODO CORRECTO' : `\n${fallos} FALLOS`)
process.exit(fallos ? 1 : 0)
