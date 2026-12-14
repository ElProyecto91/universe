# Semitua (repo `universe`)

PWA espiritual (tarot, astrología, numerología, oráculos y práctica espiritual) con un sistema de
expertos humanos. La marca es **Semitua**; el repo, el paquete y parte del código aún dicen "universe".
Dominio: `semitua.com`. Rama de producción: `main` (despliega sola en Vercel).

> Este archivo es público (el repo lo es). No añadas aquí claves, secretos, correos, precios,
> estrategia de negocio ni listas de debilidades: eso va en notas privadas.

## Stack
React 18 · TypeScript · Vite 5 · Tailwind 3 · react-router-dom 6 · Supabase (Auth, Postgres, Edge
Functions) · Vercel · GitHub Actions · vite-plugin-pwa · Gemini (siempre a través de una Edge Function).

## Comandos
- `npm install` · `npm run dev` · `npm run build` (es `vite build`).
- `tsc` no forma parte del build y hay errores de tipos anteriores. No añadas errores nuevos:
  `npx tsc -p tsconfig.app.json --noEmit` y compara el recuento antes y después.

## Estructura
```
api/cron/horoscopo-batch.ts      Cron diario de Vercel (horóscopos). Idempotente.
supabase/functions/gemini/       Edge Function: único punto de entrada a Gemini.
supabase/migrations/             Esquema de la base de datos, en SQL idempotente.
src/pages/                       Una página por herramienta, más Auth, Perfil, Admin, Legal, Expertos…
src/pages/admin/                 Piezas de /admin: una por pestaña, más consultas.ts (todo Supabase), nucleo.ts y ui.tsx.
src/lib/                         gemini.ts (llamarGemini), planUtils.ts (planes y cupos), supabase.ts, seo.ts,
                                 consentimiento.ts, cargaPerezosa.ts, motores de cálculo, utilidades.
src/hooks/                       useUserPlan, useAnalytics, useHistorial.
src/i18n/                        Motor de idiomas (motor.ts), instrucción de idioma para la IA (ia.ts) y
                                 diccionarios (diccionarios/<idioma>/{ui,contenido}.json).
scripts/                         i18n.mjs (herramienta de traducción) e i18n-auditar.mjs (auditoría en navegador).
src/components/                  PageLayout, TextoIA, Paywall, DisclaimerIA, Valoracion, AvisoFalloIA, etc.
public/tarot/m/                  Cartas del tarot (78) en WebP de 400 px; public/fondo-estrellas.webp es el fondo.
public/portada/                  Fotos de la portada (Unsplash), recortadas y con un mismo tono. Los créditos van en Landing.tsx.
public/fotos/                    Fotos por herramienta (Unsplash), 4:5, 520×650 WebP y con el mismo tono. Créditos en Landing.tsx.
assets-src/                      Originales en alta resolución (tarot, fondo e imagenes/). No se despliegan: la app usa public/.
.github/workflows/               deploy-edge-functions, monitor-gemini, security-review.
```

## Cómo se usa la IA
- Toda llamada a Gemini desde la app pasa por `llamarGemini()` (`src/lib/gemini.ts`), que llama a la
  Edge Function `gemini`. La función valida el usuario, limita tamaño, aplica el kill switch
  (`ai_config.activo`), el presupuesto y el rate limit, y registra el uso en `ai_usage`.
- La función es el ÚNICO sitio donde se aplican los límites. Los cupos de `src/lib/planUtils.ts` solo
  sirven para enseñarlos en pantalla y deben coincidir con los techos de la función (la función manda).
  Reserva el cupo de forma atómica (`reservar_consulta`), cachea en servidor (`ai_cache`), prueba Lite
  si Flash falla y, si todo falla, sirve la respuesta caducada. Un fallo no gasta cupo.
- Quien llama a `llamarGemini` recibe `error` ya redactado para la persona (nunca técnico) y `codigo`.
  El contador diario de `profiles` lo escribe el servidor: no hay `incrementarConsulta` en el cliente.
- **Nunca** llames a `generativelanguage.googleapis.com` desde el navegador ni metas la clave de Gemini
  en el frontend. Solo `api/cron/` (servidor) llama a Gemini directamente.
- **Nunca** uses el prefijo `VITE_` para claves de IA o de pago: todo lo que lleva `VITE_` acaba en el
  JavaScript público.
- Las claves viven solo en secretos de Supabase (Edge Functions) o variables de Vercel.
- Las imágenes se sirven siempre desde `public/` (optimizadas), nunca desde servicios externos como
  Wikimedia o proxies de terceros: dejaron de cargar y dejaron la carta sin ilustración.
- Las imágenes de `public/` son WebP del tamaño con que se pintan (con margen para pantallas de 3x). Un JPG de
  1 MB para una miniatura de 100 px lo paga cada visitante. Para añadir una: déjala como JPG en su carpeta y
  ejecuta `bash scripts/optimizar-imagenes.sh` (necesita ImageMagick; mueve el original a `assets-src/imagenes/`).
  `og-image.jpg` se queda en JPG: las redes sociales no leen bien WebP.

## Idiomas (es, en, pt, fr, it, de)
- El español escrito en el código **es la clave del diccionario**. `src/i18n/motor.ts` traduce el DOM (nodos de
  texto y `placeholder`/`title`/`aria-label`/`alt`) con un `MutationObserver`; lo que no tiene traducción se ve en
  español. Idioma: `?lang=xx` → elección guardada (`localStorage`, clave `idioma`) → navegador → español. Los
  robots ven siempre español.
- **Todo texto nuevo en español se añade al diccionario** en los cinco idiomas, con `scripts/i18n.mjs`:
  `estado` (qué falta), `lote <ui|contenido> <n>` (genera el lote), `fusionar <idioma> <área> <archivo.tsv>`
  (lo incorpora) y `comprobar` (valida; debe decir «Diccionarios correctos»). Si cambias la redacción de un texto,
  su traducción antigua queda huérfana: hay que traducir la nueva. Texto largo (más de 120 caracteres) o de
  `src/lib/motores/` va a `contenido`; el resto, a `ui`.
- Partes variables: en pantalla, plantilla con `${}` (el extractor la convierte en `{n}`); en un texto que no
  es nodo del DOM (`alert`, título al compartir, `document.title`), `t('Tienes {0} lecturas', [n])`. No
  construyas una frase pegando trozos con `+`: cada trozo se traduciría por separado.
- Fechas y números: `localeActual()` de `src/i18n/motor.ts`, nunca `'es-ES'` fijo.
- La IA responde en el idioma elegido: `llamarGemini` aplica `adaptarPrompt` (`src/i18n/ia.ts`). Los prompts se
  siguen escribiendo en español y empezando por la misma frase; en español no cambian, así la caché del servidor
  sigue valiendo.
- Terminología: «lectura», «consulta», «experto»… se traducen igual en todo el producto; mira el diccionario antes
  de elegir otra palabra.
- Legal: las traducciones son informativas y prevalece el español (aviso en `Legal.tsx`). Si cambias un texto
  legal, revisa también sus traducciones.
- Fuera de alcance: las páginas internas (`Admin` y `src/pages/admin/`, `PanelExperto`) están solo en español.
- Auditoría antes de dar por buena una pantalla nueva: `npm run build` (con `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_ANON_KEY` de prueba), `npx vite preview --port 4173`, y
  `node scripts/i18n.mjs claves && node scripts/i18n-auditar.mjs --url http://localhost:4173`
  (necesita Playwright; no es dependencia del proyecto). Solo ve la pantalla inicial: los resultados de IA y
  los estados de error hay que mirarlos a mano.

## Base de datos
- Todo cambio de esquema es un archivo nuevo en `supabase/migrations/` (`AAAAMMDDHHMMSS_nombre.sql`),
  idempotente (`if not exists`, `create or replace`, `drop policy if exists`).
- La migración `20261106000000_baseline_schema.sql` describe el esquema real. **Consúltala antes de
  escribir una consulta con columnas nuevas**: hubo código que usaba columnas que no existían
  (`total_eur`, `kill_switch`…) y fallaba sin avisar.
- Todas las tablas tienen RLS. Un `update` que el RLS bloquea no da error: devuelve 0 filas. Añade
  `.select('id')` y comprueba que vuelve al menos una fila antes de dar el cambio por hecho.
- La app no debe depender de que el cliente escriba en tablas de uso o de configuración de IA: esas
  escrituras son del servidor (service role).

## Despliegue
- Push a `main` → Vercel. Trabaja en una rama y abre PR; no empujes a `main` directamente.
- Cambios en `supabase/functions/**` → workflow **Deploy Edge Functions**. Una Edge Function rota
  deja la IA caída para todos: pruébala antes.
- Orden: una migración que QUITA permisos (`revoke`) solo se aplica después de desplegar el código que
  ya no los usa. El código nuevo debe seguir funcionando aunque su migración aún no esté aplicada.
- La PWA instalada se actualiza sola (`src/lib/actualizacion.ts`): busca versión nueva al volver a la app y cada
  30 min; si llega en los primeros segundos recarga en el acto, y si no, espera a que la persona cambie de pantalla.
  Nunca recarga a mitad de una lectura. Si cambias el service worker o `registerType`, revisa ese módulo.
- `gemini` se despliega con `--no-verify-jwt`: la plataforma rechaza las claves publicables
  (`sb_publishable_…`) en `Authorization` con «Invalid JWT». La propia función valida al usuario
  (JWT de sesión) o al invitado (clave de proyecto en la cabecera `apikey`). Desde el panel de
  Supabase, «Verify JWT» debe estar desactivado para esta función.

## Reglas de código del proyecto (las fija el dueño)
- Overlays oscuros con estilo inline: `style={{ backgroundColor: 'rgba(0,0,0,0.92)' }}`. Nunca
  `bg-black/92` (no existe en Tailwind y no pinta nada).
- Cards: `bg-[#0d0015] border border-white/15`, fondo sólido; destacadas `border-purple-500/50`.
- Texto `text-white`; secundario como mucho `text-white/50`; apoyo `text-purple-300`.
  Botón principal `bg-gradient-to-r from-purple-600 to-pink-600`. Radios `rounded-2xl` / `rounded-3xl`.
- Los prompts se construyen con `array.join('\n')`, nunca con template literals multilínea, y empiezan
  con: "Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown."
- Los cálculos se hacen en el frontend, nunca en el prompt.
- El texto de IA se muestra con `<TextoIA texto={…} />` / `limpiarMarkdown()`.
- Cada herramienta usa `useUserPlan`, `useAnalytics`, `PageLayout`, `TextoIA`, `DisclaimerIA` y
  `Valoracion`.
- Un fallo de IA NUNCA se presenta como lectura: se muestra `result.error` con `<AvisoFalloIA>` (y
  `sePuedeReintentar(result.codigo)` para el botón), sin `DisclaimerIA`, `Valoracion`, compartir ni
  historial. No sustituyas `result.error` por un texto fijo: oculta si el motivo es el cupo. Ante la
  persona nunca aparece la palabra «error» ni un detalle técnico.
- La analítica solo se registra si hay consentimiento (`src/lib/consentimiento.ts`). No consultes
  servicios de terceros con la IP del visitante.
- Páginas nuevas: se cargan con `cargaPerezosa` en `App.tsx`; si son públicas, añádelas a `src/lib/seo.ts`
  y a `public/sitemap.xml`. Una ruta nueva que exija Premium va en `RUTAS_PREMIUM` (`planUtils.ts`).
- El nombre del producto es **Semitua**; no vuelvas a escribir «UNIVERSE» en textos visibles.
- La IA genera reflexión, nunca predicciones ("vas a enfermar", "tu pareja te engaña" están prohibidas).
- Marca: fondo `#0d0015`, morado `#a855f7`, dorado `#C8980A`.
- Los títulos de la portada usan Cormorant Garamond (`font-display`), autoalojada con `@fontsource`. Nunca cargues
  fuentes desde Google Fonts: el navegador del visitante pediría datos a un tercero.

## Trabajo con el dueño
- Responde en español, sin rodeos. Si algo es incierto, dilo y marca el nivel de certeza.
- Entrega archivos completos, no fragmentos, y un cambio cada vez.
- Trabaja desde el móvil: cuando algo solo pueda hacerlo él (secretos, aprobaciones), dáselo en pasos
  cortos.
