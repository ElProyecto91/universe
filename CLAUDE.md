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
- `npm install` · `npm run dev` · `npm run build` (es `vite build && node scripts/prerender-seo.mjs`: además de compilar,
  escribe una cabecera SEO por URL pública y el sitemap en `dist/`).
- `tsc` no forma parte del build y hay errores de tipos anteriores. No añadas errores nuevos:
  `npx tsc -p tsconfig.app.json --noEmit | grep -c '^src/'` y compara el recuento antes y después.
- Pruebas de las herramientas públicas (sin dependencias de test; usan `esbuild`, que ya trae Vite): `node scripts/<nombre>-prueba.mjs`
  con `efemerides`, `calendario-astral`, `carta-natal`, `ciudades`, `horas-planetarias`, `calendario-chino`, `compatibilidad-signos`,
  `rezados`, `enciclopedia`, `numeros-angelicales`, `si-o-no`, `push`, `marsella`, `fotos`, `sesion`, `hoy`, `transitos`, `estaciones`, `eclipses`,
  `tres-grandes`, `lilith`, `camino-de-vida`, `arcano-nacimiento`, `retorno-saturno`, `retornos-planetarios`, `revolucion-solar`, `simbolos`, `mitologias`, `valores`, `geometria-sagrada`, `mi-identidad`, `fortalezas`, `habitos`, `pregunta-del-dia`, `decisiones`, `emociones`, `herbario`, `academia`, `retos`, `evolucion`, `calendario-lunar`, `piedra-nacimiento`, `respiracion`,
  `test-elemento`, `regiones`, `voz`, `costes`, `origen`, `medicion`, `etiquetas` y `beta`. Cada una imprime PASS/FAIL y termina con «TODO CORRECTO». Antes de abrir un PR de una herramienta,
  corre todas: `for f in scripts/*-prueba.mjs; do node $f | tail -1; done`. Las que comparan con valores de referencia (`*-referencia.json`) no se regeneran para que pasen:
  si fallan, el fallo es del código.

## Estructura
```
api/cron/horoscopo-batch.ts      Cron diario de Vercel (horóscopos). Idempotente.
api/cron/push-diario.ts          Cron diario de Vercel: recordatorio push. Dormido sin claves VAPID.
supabase/functions/gemini/       Edge Function: único punto de entrada a Gemini.
supabase/migrations/             Esquema de la base de datos, en SQL idempotente.
src/pages/                       Una página por herramienta, más Auth, Perfil, Admin, Legal, Expertos…
src/pages/admin/                 Piezas de /admin: una por pestaña, más consultas.ts (todo Supabase), nucleo.ts y ui.tsx.
src/lib/                         gemini.ts (llamarGemini), planUtils.ts (planes y cupos), supabase.ts, seo.ts,
                                 consentimiento.ts, cargaPerezosa.ts, motores de cálculo, utilidades. Los módulos
                                 de las herramientas públicas sin IA están en «Herramientas públicas sin IA».
src/hooks/                       useUserPlan, useAnalytics, useHistorial.
src/i18n/                        Motor de idiomas (motor.ts), instrucción de idioma para la IA (ia.ts) y
                                 diccionarios (diccionarios/<idioma>/{ui,contenido}.json).
scripts/                         i18n.mjs (herramienta de traducción) e i18n-auditar.mjs (auditoría en navegador),
                                 prerender-seo.mjs (cabeceras SEO y sitemap), *-prueba.mjs (pruebas), generadores de datos.
src/components/                  PageLayout, TextoIA, Paywall, DisclaimerIA, Valoracion, AvisoFalloIA, etc.
public/tarot/m/                  Cartas del tarot (78) en WebP de 400 px; public/fondo-estrellas.webp es el fondo.
public/marsella/                 Tarot de Marsella: 78 cartas (360 px), `p/` miniaturas (180 px) y dorso. Créditos en la página.
public/ciudades/                 Lugares del buscador (ciudades, pueblos y aldeas), un JSON por las primeras letras del nombre (GeoNames).
public/push-sw.js                Aviso push del service worker (se carga con `workbox.importScripts` en vite.config.ts).
public/portada/                  Fotos de la portada (Unsplash), recortadas y con un mismo tono. Los créditos van en Landing.tsx.
public/fotos/                    Fotos por herramienta (Unsplash), 4:5, 520×650 WebP y con el mismo tono. Créditos en Landing.tsx.
assets-src/                      Originales en alta resolución (tarot, fondo e imagenes/). No se despliegan: la app usa public/.
.github/workflows/               deploy-edge-functions, monitor-gemini, security-review.
```

## Fase beta
- Beta cerrada: `PAGOS_ACTIVOS` y `EXPERTOS_ACTIVOS` (`src/lib/planUtils.ts`) están en `false`, no hay ningún flujo de pago en el código y la base de
  datos impide que una persona se cambie el plan (trigger `proteger_columnas_profiles`). Premium solo se concede a mano desde `/admin` → Personas.
  Mientras no se pueda pagar, ningún texto enseña precios ni habla de pagar (`Paywall.tsx`, `Universo.tsx`): lo vigila `beta-prueba.mjs`.
- Canal de opiniones: `OpinionBeta.tsx` (en Universo y Perfil) guarda en `beta_opiniones` (migración `20261222000000`); solo lo lee una administradora, en
  `/admin` → Registro. Guarda solo lo que se escribe a propósito, el tipo, la ruta y el idioma; `Legal.tsx` lo explica. Al acabar la beta, decide si se
  conserva y actualiza `Legal.tsx`.
- Licencia: todos los derechos reservados (`LICENSE`). Las fotos y datos de terceros conservan la suya.

## Aspecto de las herramientas
- La pantalla de entrada de cada herramienta lleva `<FotoTradicion foto="…" />` (`src/components/FotoTradicion.tsx`): la misma foto de su
  tarjeta en `/tradiciones`, en arco; se quita cuando sale la lectura si esta aparece en la misma pantalla. Lo exige `fotos-prueba.mjs`;
  las que ya enseñan imágenes propias van en su lista `CON_IMAGEN_PROPIA`. El medallón `<Emblema simbolo="…" />` queda para las pantallas
  de resultado y de espera. Nunca un emoji grande: cambia con cada móvil. El emoji pequeño dentro de listas y botones sí vale.
- Toda espera de una lectura de IA usa `<CargandoLectura />` (`src/components/CargandoLectura.tsx`), no puntos que rebotan. Ambos giran muy
  despacio y se quedan quietos con «reducir movimiento» (CSS en `src/index.css`).

## Cómo se usa la IA
- Toda llamada a Gemini desde la app pasa por `llamarGemini()` (`src/lib/gemini.ts`), que llama a la
  Edge Function `gemini`. La función valida el usuario, limita tamaño, aplica el kill switch
  (`ai_config.activo`), el presupuesto y el rate limit, y registra el uso en `ai_usage`.
- Coste: todas las páginas usan Lite (`usarLite: true`), que además es el valor por defecto en `llamarGemini` y en la función; Flash solo con `usarLite: false` y decisión expresa (lo vigila `costes-prueba.mjs`, que también comprueba que los cupos de pantalla y de la función coinciden y que el techo de gasto diario por persona no sube). Un sorteo
  (carta, runa, figura…) se hace en el navegador con `enteroAlAzar` (`src/lib/azar.ts`), no pidiéndoselo a la IA. **No actives
  `cacheable` en un prompt con el nombre o la pregunta de la persona**: no se repite nunca (cero aciertos) y dejaría su lectura en
  una caché compartida. La caché solo sirve cuando el prompt depende de una elección finita (horóscopo, carta del día…).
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
  Wikimedia o proxies de terceros: dejaron de cargar y dejaron la carta sin ilustración. (Las láminas del Marsella
  se bajan de Commons una sola vez con `scripts/marsella-imagenes.mjs` y se sirven desde `public/marsella/`.)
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
- Trampas del extractor (`scripts/i18n.mjs`), que es una heurística: solo mira los atributos `placeholder`, `title`,
  `aria-label`, `alt`, `label`, `titulo` y `herramienta`, los primeros argumentos de `t()` y las plantillas con `${}`; un
  texto en otra propiedad (`texto=`, `etiqueta=`…) no se extrae. Un texto que lleva `·` solo se reconoce como español si
  tiene tilde o una palabra española común («Arcano mayor · {0}» no se extraía; se escribió «Arcano mayor número {0}»).
  Cualquier cadena de `src/` se examina, también en `lib/`: un literal que no es español (nombres franceses, «Notification»)
  se añade a `scripts/i18n-ignorar.txt` (una por línea) o se evita. `lote` acepta `--archivos` con la ruta como la
  muestra `estado` (`pages/X.tsx`), no `src/pages/X.tsx`. Genera el lote justo antes de cada `fusionar`: los id cambian
  si cambia el texto.
- Más trampas, todas vividas: (1) una palabra suelta en mayúscula y sin tilde («Constancia», «Iniciativa»), un texto en ASCII sin
  palabras comunes o una frase como «Piedra: {0}. Flor: {1}.» **no se detectan**: no aparecen en `estado` aunque no estén
  traducidas, así que comprueba a mano que existen en el diccionario (los tests de cada herramienta lo hacen con todo lo que se
  muestra); redacta con una palabra común («y», «mi») para que se detecten. (2) El diccionario se comparte por clave: «Rosa» y
  «Violeta» ya eran colores, por eso las flores se llaman «Rosa de jardín» y «Violeta de olor»; busca la clave antes de usar un
  nombre corto. (3) `t(es, vars)` no traduce las variables: pásalas con `traducir(x)`. Un `vars` de `seoPaginas` sí se traduce, así
  que debe ser una clave del diccionario. (4) No metas CSS dentro de JSX (se escanearía como texto): va en `src/index.css`.
  (5) `Compartir` traduce el título y el texto (párrafo a párrafo). (6) `comprobar` avisa de las traducciones que parecen la de otra
  frase (longitud o cifras que no cuadran): pasó con 38 textos al fusionar un lote por posición, así que fusiona siempre por
  identificador y revisa el aviso.
- Auditoría antes de dar por buena una pantalla nueva: `npm run build` (con `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_ANON_KEY` de prueba), `npx vite preview --port 4173`, y
  `node scripts/i18n.mjs claves && node scripts/i18n-auditar.mjs --url http://localhost:4173`
  (necesita Playwright; no es dependencia del proyecto). Solo ve la pantalla inicial: los resultados de IA y
  los estados de error hay que mirarlos a mano.

## Herramientas públicas sin IA (calculadas en el navegador)
Abiertas a todo el mundo, sin IA y sin gasto: no usan `llamarGemini` ni cupo. Los cálculos viven en módulos puros de
`src/lib/` (sin React) para poder probarlos desde Node, y los lee también `scripts/prerender-seo.mjs`.
- `efemerides.ts`: posiciones reales del Sol, la Luna y los planetas con `astronomy-engine` (MIT). Base de todo lo astronómico.
- `calendarioAstral.ts`: fases lunares, retrogradaciones, eclipses e ingresos del Sol de un año (`/calendario-astral`,
  `/mercurio-retrogrado`).
- `cartaNatalReal.ts` + `ciudades.ts`: ascendente, medio cielo, casas Placidus y aspectos. Límites conocidos: por encima de
  ~66° de latitud usa signo completo; nodo lunar medio; sin Quirón. Además calcula la Parte de la Fortuna (fórmula diurna/nocturna) y Lilith (Luna Negra media, Meeus), que
  NO entran en `puntos`, ni en aspectos, ni en la rueda; y reparte los planetas por polaridad (signos pares = masculina) y por cuadrantes de casas (null sin hora). Textos de reflexión, nunca predicción.
- Lugares (`ciudades.ts`, `SelectorCiudad.tsx`, `ListaLugares.tsx`, `useBuscarCiudades.ts`): ~196 000 nombres de todo el mundo, desde
  500 habitantes (GeoNames «cities500», CC BY 4.0), con el huso horario propio de GeoNames. `scripts/ciudades-generar.mjs` los
  reparte en `public/ciudades/<letras>.json` (dos letras; si un fichero pasa de 200 KB se parte en tres o cuatro y el de menos
  letras solo guarda lo grande, con `d`). Los nombres repetidos dentro de un país llevan «cerca de» (la ciudad grande más próxima).
  Se busca por prefijo, sin tildes, y admite «pueblo, país». Los nombres en otros idiomas salen de la lista `ALIAS` del generador
  (a mano: los nombres alternativos de GeoNames traen transliteraciones y códigos de aeropuerto). Lo que no está (aldeas de
  menos de 500 habitantes) se resuelve con el pueblo más cercano o con las coordenadas a mano. **Todas las pantallas usan
  `SelectorCiudad`** (Carta Natal usa la misma lista con su formulario): no vuelvas a escribir un buscador propio. **La atribución a
  GeoNames debe seguir visible** (`SelectorCiudad.tsx` y `CartaNatal.tsx`; la comprueba `ciudades-prueba.mjs`). Regenerar:
  `npm install --no-save cities-500-structured@1.0.1 && node scripts/ciudades-generar.mjs`.
- `horasPlanetarias.ts`: amanecer y atardecer reales del lugar elegido. Se elige una ciudad, no la ubicación del dispositivo:
  la cabecera `Permissions-Policy` de `vercel.json` bloquea `geolocation`.
- `calendarioChino.ts` + `horoscopoChino.ts`: el año nuevo lunar se calcula (no es el 1 de enero) y se verifica contra
  `calendario-chino-referencia.json` (1900–2099). `compatibilidadSignos.ts`: los 78 pares de signos solares (solo el signo del
  Sol, no la carta completa).
- `enciclopedia.ts`, `numerosAngelicales.ts`, `siONo.ts`, `marsella.ts`: fichas y herramientas con datos propios. Reutilizan los
  textos que ya están en el diccionario (nombres, palabras clave, mensajes) en vez de escribir otros. Las rutas por ficha
  (`/enciclopedia/…`, `/numeros-angelicales/…`, `/horoscopo-chino/…`, `/compatibilidad-signos/…`, `/tarot-marsella/…`) salen de
  `rutasDinamicas.ts`.
- Tarot de Marsella: baraja de Jean Dodal (Lyon, hacia 1701–1715), Biblioteca Nacional de Francia (Gallica), dominio público vía
  Wikimedia Commons. El crédito va en la página y no debe quitarse. El orden es el de Marsella (Justicia VIII, Fuerza XI):
  los mayores se enlazan por nombre, no por posición. `scripts/marsella-imagenes.mjs` regenera las imágenes (Commons limita
  el ritmo de descarga y el script respeta `retry-after`). **Lenormand no está hecho**: falta una baraja completa de 36 cartas
  con licencia verificable.
- `hoy.ts` + `Hoy.tsx` (`/hoy`, «Tu cielo de hoy»): la Luna, Mercurio, la próxima fase, una carta (los 22 arcanos mayores: salen
  todas en cada ciclo de 22 días y nunca la misma dos días seguidos), la afirmación y el número del día, según el signo. Es el gancho
  diario y cuesta lo mismo con una visita que con un millón: **no le añadas IA ni red**. La racha de días vive solo en `localStorage`
  (`semitua_hoy`) y nunca sale del dispositivo. Los accesos directos del icono de la app (`shortcuts` en `vite.config.ts`) apuntan a ella.
- Más herramientas, todas con módulo puro en `src/lib/`, página con `PageLayout` y prueba propia en `scripts/`:
  `estaciones.ts` (`/solsticios-equinoccios`: hora exacta de solsticios y equinoccios con cuenta atrás, por hemisferio; una página
  por año), `eclipses.ts` (`/eclipses`: solares y lunares de 2026 a 2031 vistos desde una ciudad), `tresGrandes.ts`
  (`/tus-tres-grandes`: Sol, Luna y, si se da la hora y la ciudad, Ascendente; 36 páginas), `caminoDeVida.ts` (`/camino-de-vida`:
  numerología pitagórica con 11, 22 y 33 como maestros; mismo método que la lectura con IA de `/numerologia`),
  `arcanoDeNacimiento.ts` (`/arcano-de-nacimiento`: arcano de la personalidad y del alma con la baraja Rider-Waite; ojo, el Mago y
  la Sacerdotisa solo salen como arcano del alma), `retornoSaturno.ts` (`/retorno-de-saturno`: busca cada cruce de Saturno por su
  posición natal; sin hora de nacimiento se toma el mediodía UTC), `retornosPlanetarios.ts` (`/retornos-planetarios` y una ficha por planeta: retornos de Venus, Marte y Júpiter con orbes de 3°, 5° y 7°; los pases se agrupan en un solo retorno si distan menos de 100, 200 y 400 días; sin hora de nacimiento se toma el mediodía UTC), `revolucionSolar.ts` (`/revolucion-solar`: carta del instante en que el Sol vuelve a su longitud natal, buscada desde el cumpleaños del calendario LOCAL, no del UTC; se levanta en el lugar de nacimiento o donde la persona estará; sin hora de nacimiento es aproximada y sin ascendente ni casas; compara con la carta natal en casas y aspectos de 3°; la lectura con IA es opcional, usa Lite, recibe solo posiciones y **no usa caché**; reutiliza `calcularCartaEnInstante` de `cartaNatalReal.ts`), `calendarioLunar.ts` (`/calendario-lunar`: fase, iluminación y
  signo de la Luna de cada día del mes en la zona horaria del dispositivo; no calcula la «Luna sin curso») y
  `piedraDeNacimiento.ts` (`/piedra-de-nacimiento`: piedra, flor y color del mes de nacimiento según la lista moderna).
- `lilith.ts` + `Lilith.tsx` (`/lilith`: ficha de Lilith): posición de **Lilith media** (apogeo medio de la Luna, fórmula de Meeus; reutiliza `lilithMedia` de `cartaNatalReal.ts`) y de **Lilith verdadera** (apogeo de la elipse osculante de la Luna, calculado con `GeoMoonState` de `astronomy-engine`: vector excentricidad = (v×h)/μ − r/|r|, apogeo en la dirección opuesta) hoy y en la carta de la persona (signo, grados, casa con `calcularCarta`; la media y la verdadera pueden caer en signos distintos y la pantalla lo dice; sin hora se avisa de que el signo de la verdadera puede ser otro ese día). La prueba verifica la verdadera contra el apogeo geométrico en 15 apogeos reales de la Luna, contra un ejemplo publicado y contra la envolvente de ±30° respecto de la media. La ficha separa «Lo que se puede comprobar» (qué es el punto, media frente a verdadera, otros puntos que comparten el nombre: asteroide 1181, luna oscura de Waldemath, Priapus), «La figura, con sus fuentes» (Mesopotamia, Isaías 34:14, Talmud, Alfabeto de Ben Sira, Sepharial, años setenta; cada hito lleva época y fuente, y dice cuándo las fuentes no coinciden; **no la presentes como mito antiguo de la «primera esposa de Adán»**) y «Como símbolo para reflexionar» (12 signos y la casa, siempre «Puede invitarte a…», nunca predicción). Comparte la clave `cartaNatalDatos` de `localStorage`. Las etiquetas «Lilith media» y «Lilith verdadera (osculante)» llevan la palabra Lilith a propósito: «Media» a secas ya es otra clave del diccionario («Moderate»).
  **Ampliación** (todo local, sin tablas nuevas en Supabase): `lilith.ts` suma longitud en grados-minutos-segundos (`aGms`), velocidad (`velocidadLilith`: media constante, verdadera por derivada centrada de ±6 h), `VERSION_EFEMERIDES` (la prueba la compara con la versión instalada), **aspectos de Lilith** (`aspectosDeLilith`, orbes propios: 3° los mayores, 2° el sextil, +1° con Sol y Luna; menores solo con «avanzado»; aplicante/separante solo con los diez astros) y `proximosContactosMedia` (contactos exactos de la **media** con la carta natal en 12 meses; la verdadera oscila y no se anuncia). **No toques los aspectos ni la rueda de la carta natal**: Lilith sigue fuera de ellos. `lilithContenido.ts` guarda las 12 lecturas de casa, la certeza de cada hito (documentado / debatido / lectura moderna), la fecha de revisión (`FECHA_REVISION`: actualízala cuando revises las fuentes), glosario, mitos y errores frecuentes y la lectura de cada aspecto. `lilithCalendario.ts` calcula ingresos y estaciones de Lilith de un año (la verdadera recorre el año de 6 en 6 h y afina por bisección; ~50 eventos al año) y `CalendarioAstral.tsx` solo los enseña con el filtro «Lilith» (`eventosDelAnio` no se toca). Las piezas de pantalla viven en `components/LilithExtras.tsx` y `RuedaLilith.tsx` (rueda SVG con texto equivalente).
  Medición: al calcular se anota `lilith_calculada` con detalle `con_hora` o `sin_hora` (nunca fecha, lugar ni resultado; vista `v_acciones` en la migración `20261223000000`). El texto que ofrece la lectura con IA habla de la persona (su signo y su casa, con `t()` y variables) y deja en segundo plano lo que no se envía. Lo que se guarda: solo el método elegido (`semitua_lilith_metodo`) y, si la persona lo pide, una reflexión en el Diario que ya existe (`guardarEntrada`, local, sin fecha, hora ni lugar de nacimiento). **Lilith en pareja** calcula la carta de la otra persona en el momento y no guarda nada de ella. La **lectura con IA es opcional** (`LecturaIA`): Lite, `maxTokens: 900`, sin `cacheable`, el prompt lleva solo signo, grados, casa y aspectos ya calculados (nunca fecha, hora, lugar ni nombre), se guarda en el historial con `guardarLectura`; la página funciona entera sin ella y `costes-prueba.mjs` vigila también los componentes que llaman a la IA.
- `simbolos.ts` + `Simbolos.tsx` (`/simbolos` y `/simbolos/<símbolo>`: diccionario de 31 símbolos de animales, naturaleza, objetos y formas, con buscador sin tildes que también busca en el idioma elegido): cada ficha separa «En la historia y las culturas» (ejemplos concretos y comprobables) de «Como símbolo para reflexionar» (siempre «Puede invitarte a…», nunca predicción ni diagnóstico). Sin IA, sin cupo y sin red. Los significados cambian con la cultura y la época: cita casos, no fijes «el» significado. Al añadir un símbolo, escribe sus tres ideas, su tradición y su reflexión y tradúcelos a los cinco idiomas (la prueba lo exige); el nombre de una sola palabra no lo detecta el extractor, así que comprueba que existe en el diccionario.
- `mitologias.ts` + `Mitologias.tsx` (`/mitologias` y `/mitologias/<figura>`: atlas de 24 figuras, 6 por tradición —griega, nórdica, egipcia e hindú—, con el mismo buscador que `/simbolos`): cada ficha separa «Lo que cuentan las fuentes» (cita la fuente o el lugar: Hesíodo, la Edda, el Ramayana…) de «Como figura para reflexionar» (siempre «Puede invitarte a…»). Sin IA, sin cupo y sin red. Algunas tradiciones siguen vivas como religión (el hinduismo): se cuentan con respeto, sin jerarquizarlas ni mezclarlas, y la ficha de Ganesha lo dice. Ningún texto impone una creencia ni predice. Al añadir una figura tradúcela a los cinco idiomas; los nombres muy cortos («Ra») no los detecta el extractor, así que añádelos a mano a los `ui.json`.
- `valores.ts` + `Valores.tsx` (`/valores`: explorador de valores): se eligen entre 5 y 10 valores de una lista de 30, se ordenan con ↑↓ y el resultado
  enseña los principales y las tensiones habituales entre los cinco primeros (12 pares). No es un test psicológico, no mide nada y no hay valores mejores
  que otros (la pantalla lo dice). Sin IA, sin red; el orden vive solo en `localStorage` (`valoresOrden`). Los nombres de una sola palabra («Libertad»,
  «Amor»…) no los detecta el extractor: añádelos a mano a los `ui.json`. Cada tensión termina con «puede ayudarte…», nunca con una norma.
- `geometriaSagrada.ts` + `GeometriaSagrada.tsx` (`/geometria-sagrada` y `/geometria-sagrada/<figura>`: 5 figuras planas y los 5 sólidos platónicos): todo se
  DIBUJA a partir de su construcción (círculos y rectas; vértices y aristas calculados, las caras salen de la fórmula de Euler), con un deslizador de pasos
  en las planas y giro por arrastre, botones y giro automático en los sólidos (respeta «reducir movimiento»). Cada ficha separa «Lo que se puede comprobar»,
  «En la historia y las culturas» (autor y obra: Euclides, Platón, Fibonacci…; las lecturas modernas se marcan como modernas: el cubo de Metatrón y la flor
  de la vida no son figuras antiguas con ese sentido) y «Como símbolo para reflexionar». Nunca se promete curación, protección ni efecto de las formas. La
  prueba verifica la matemática (círculos que pasan por el centro del vecino, triángulo equilátero de la vesica, 78 rectas de Metatrón, cuadrados de
  Fibonacci sin solaparse y arcos continuos, V−A+C=2 y aristas iguales). Si añades una figura, que su ficha tenga las tres capas y su prueba.
- `miIdentidad.ts` + `MiIdentidad.tsx` (`/mi-identidad`: tarjeta de identidad simbólica): reúne lo que ya calculan las demás herramientas (Sol, Luna y, con hora
  y ciudad, Ascendente; camino de vida; arcano de nacimiento; año chino; piedra del mes; y el último resultado del test del elemento) reutilizando sus
  módulos y sus textos, y cada pieza enlaza con su ficha. Acepta fechas de 1901 a hoy (el calendario chino está verificado de 1900 a 2099). Comparte con
  «Tus tres grandes» y la carta natal la clave `cartaNatalDatos` de `localStorage` y lee `testElementoResultado`; nada sale del dispositivo. Es un retrato
  simbólico para reflexionar: las tradiciones pueden no coincidir y la pantalla lo dice. Sin IA, sin cupo y sin red.
- `fortalezas.ts` + `Fortalezas.tsx` (`/fortalezas`: mapa de fortalezas): 24 fortalezas en cinco áreas (mente, corazón, acción, convivencia y calma; lista propia, no la de ningún
  instrumento con marca), valoradas de 1 a 4. El resultado enseña las que más describen (todas las del nivel más alto, y si son menos de tres se baja un nivel: sin
  desempates por el orden de la lista, que sesgarían hacia las primeras áreas), el promedio por áreas y, solo si la diferencia es clara (≥0,4 y sin empate), un área «con
  más espacio para crecer». No es un test psicológico, no mide ni diagnostica y no hay fortalezas mejores que otras (la pantalla lo dice); cada reflexión es «Puede invitarte
  a…». Sin IA, sin red; las respuestas viven solo en `localStorage` (`fortalezasRespuestas`). Los nombres de una sola palabra los detecta mal el extractor: comprueba que existen.
- `habitos.ts` + `Habitos.tsx` (`/habitos`: hábitos por ciclos lunares): hasta cinco hábitos que se marcan día a día dentro del ciclo lunar actual (de una luna nueva a la
  siguiente: 29 o 30 días locales; las fases salen de `fasesEntre` de `calendarioLunar.ts`) con el resumen del ciclo anterior. No se pueden marcar días futuros y se
  conservan 400 días. Es una forma de dar ritmo a los días, **no un método de eficacia comprobada** (la nota lo dice): no prometas resultados. Sin IA, sin red; todo en
  `localStorage` (`semitua_habitos`). Los hábitos los escribe la persona, así que no se traducen. La prueba recorre cuatro años de ciclos.
- `preguntaDelDia.ts` + `PreguntaDelDia.tsx` (`/pregunta-del-dia`): una de 40 preguntas de reflexión por fecha local (nunca la misma dos días seguidos; salen todas cada 40
  días) y «Otra pregunta». No guarda nada: para escribir la respuesta enlaza al **Diario espiritual que ya existe** (`/diario`, `Diario.tsx` con `lib/motores/diario`); no hagas
  otro diario. Ninguna pregunta predice ni diagnostica y la nota dice que no es una terapia ni un test.
- `decisiones.ts` + `Decisiones.tsx` (`/laboratorio-de-decisiones`): matriz de decisión con 2 a 4 opciones, 2 a 6 criterios con peso de 1 a 5 y notas de 1 a 5; el
  resultado es una suma ponderada sobre 100, avisa si la diferencia es menor de 10 puntos (ajustada) o nula (empate) y comprueba qué criterio, al quitarlo, cambia quién va primera.
  Ordena el pensamiento: **no decide por la persona ni promete que algo saldrá bien** (la nota remite a un profesional en salud, dinero o ley). Lo escrito (opciones y
  criterios) lo pone la persona y no se traduce. Sin IA, sin red; todo en `localStorage` (`semitua_decision`). La prueba verifica a mano la suma y 400 casos al azar.
- `emociones.ts` + `MapaEmocional.tsx` (`/mapa-emocional`): cinco familias (alegría, tristeza, miedo, enfado, calma) con cuatro matices, tres intensidades y un registro local de
  los últimos 14 días (`semitua_emociones`, tope de 200). Ninguna emoción es buena ni mala; no es un test, un diagnóstico ni una terapia. **Con intensidad alta sale el aviso de
  cuidado** (hablar con alguien de confianza o un profesional; en peligro, emergencias de tu país): no lo quites. Sin IA ni red.
- `herbario.ts` + `Herbario.tsx` (`/herbario` y `/herbario/<planta>`: 12 plantas, mismo buscador que `/simbolos`): folclore e historia, **nunca medicina**. La prueba rechaza
  cualquier verbo de curar, tratar, prevenir o aliviar; las plantas con riesgo (ruda, hierba de San Juan, muérdago, artemisa, salvia) llevan su campo `cuidado`. La ficha de la
  salvia habla con respeto del uso ceremonial de los pueblos indígenas. «Artemisa común» no se llama «Artemisa» porque esa clave del diccionario es la diosa. Sin IA ni red.
- `academia.ts` + `Academia.tsx` (`/academia-de-tarot` y `/academia-de-runas`: una misma página con la prop `mazo`): tarjetas de estudio y series de 10 preguntas sobre los 22 arcanos
  mayores y las 24 runas del Futhark. **No escribe contenido nuevo**: reutiliza nombres, números, palabras clave y significados de `arcanoDeNacimiento.ts` y `motores/runas.ts` (ya
  traducidos); los números del tarot son los de Rider-Waite (Fuerza VIII, Justicia XI). Tres tipos de pregunta (imagen o signo, palabras clave, número o letra), siempre 4 opciones distintas;
  en la de imagen la lámina se recorta para que no se vean el nombre ni el número impresos. Una serie usa primero las tarjetas que menos se dominan (aprendida = acertarla 2 veces seguidas).
  El azar es `enteroAlAzar` inyectable (las pruebas pasan una semilla). El progreso vive solo en `localStorage` (`semitua_academia`). Material de estudio, nunca predicción; los nombres de las
  runas son propios y no se traducen (están en `scripts/i18n-ignorar.txt`). Sin IA ni red.
- `retos.ts` + `Retos.tsx` (`/retos`): tres retos de siete días (gratitud, calma e intención), una propuesta corta cada día, que se empieza cuando la persona quiere. Los días ya llegados
  se marcan y nunca los futuros; los días de calendario se cuentan en UTC para que el cambio de hora no cuente de más ni de menos. Todo en `localStorage` (`semitua_retos`). **No es un
  método de eficacia comprobada ni un tratamiento** (la nota lo dice; la prueba rechaza verbos de curar, tratar o prometer): no prometas resultados. Cada propuesta se puede saltar y los
  enlaces apuntan a herramientas que ya existen (`/diario`, `/respiracion-guiada`): no hagas otro diario. Sin IA ni red.
- `miDia.ts` («Tu día», sección de `/hoy`) y `evolucion.ts` + `Evolucion.tsx` (`/mi-evolucion`): **no calculan ni escriben contenido nuevo, solo leen lo que las demás herramientas ya guardan en `localStorage`**
  (`semitua_retos`, `semitua_habitos`, `semitua_emociones`, `semitua_academia`, `semitua_hoy`) con sus propios lectores (`leerRetos`, `leerEstado`, `leerRegistros`, `leerProgreso`, `leerEstadoRacha`), que ya
  descartan lo roto. «Tu día» enseña la pregunta del día, el reto en curso (el último empezado, dentro de sus siete días y sin completar), los hábitos marcados hoy y si hay una emoción de hoy, cada uno con enlace a su herramienta:
  no hagas otra pregunta, otro reto ni otro diario. «Mi evolución» enseña racha, retos, academias, días marcados en los dos últimos ciclos lunares, emociones de 30 días y una línea temporal (20 eventos, lo más reciente primero;
  de las emociones solo familia y matiz, nunca la intensidad). **Cuenta lo hecho, no puntúa**: sin notas, sin comparar con nadie y sin tratar un día en blanco como un fallo (la nota lo dice). Es solo lectura: la página no
  escribe ni borra nada. Si una herramienta nueva guarda datos, añade aquí su lector en vez de leer su JSON a mano. Los id internos de estado (`encurso`, `incompleto`, `nuevo`) van sin tilde ni espacios a propósito: así el
  extractor de traducciones no los toma por texto visible. Sin IA ni red.
- `respiracion.ts` + `sonidoRespiracion.ts` + `RespiracionGuiada.tsx` (`/respiracion-guiada`): burbuja que se agranda y se encoge con
  contador y sonido suave (Web Audio sintetizado, solo se crea tras un gesto de la persona). Tres ritmos suaves (caja 4·4·4·4,
  4-7-8, coherente 5·5) y un modo de retenciones largas (30 a 90 s). **Reglas de seguridad que no se negocian**: las retenciones
  exigen leer el aviso y marcar la casilla, van siempre tras respiraciones lentas de 4 s (nunca hiperventilación), se cortan con
  «Respirar ya» y solas si la app pasa a segundo plano, y el tiempo es un tope, no una meta. No uses el nombre «Wim Hof» ni prometas
  efectos sobre la salud. La animación respeta «reducir movimiento» y la pantalla se mantiene encendida durante la sesión.
- `testElemento.ts` + `TestElemento.tsx` (`/test-del-elemento`): ocho preguntas, cada una con los cuatro elementos exactamente una
  vez y en orden cambiante, para que el test sea imparcial (la prueba recorre las 65 536 combinaciones: cada elemento sale
  principal 16 384 veces). Si añades o cambias preguntas, mantén esa propiedad. Las respuestas no salen del dispositivo y solo se
  guarda el último resultado (`testElementoResultado`).
- `voz.ts` + `BotonVoz.tsx` (botón «Escuchar» que sale en `TextoIA` en toda lectura de ≥200 caracteres; `sinVoz` lo quita): lee en voz alta
  con `speechSynthesis` (0 € y sin servidor). **Por defecto solo voces locales** (`localService`); las voces de red del navegador
  mandan el texto a un tercero y solo se usan si la persona marca «Usar voces mejoradas de red» en «Cambiar voz» (preferencia en
  `localStorage`, clave `semitua_voz`; `Legal.tsx` lo explica y debe seguir haciéndolo). El selector elige la voz por idioma; sin
  elección se puntúa (voces «enhanced/natural/neural» suben, «compact/espeak» bajan). Si no hay ninguna voz, el botón no existe. Frases
  de ≤200 caracteres (Chrome corta lo largo), pausa = parar y seguir desde la frase (el `pause()` del navegador falla en Android),
  una lectura a la vez, se para al salir de la pantalla y al ocultar la app. No le añadas voces de pago ni servidores propios sin
  decidirlo con el dueño (la alternativa estudiada es Google Cloud TTS dentro de su cupo gratis, con tope duro y caché; requiere
  facturación y actualizar `Legal.tsx`).
- `rezados.ts` + `Rezados.tsx` (`/rezados-canarios`): rezados, santiguados y ensalmos de tradición oral de Asturias, Galicia, Portugal, Chile y Escocia (Canarias tiene página e historia, sin textos); la entrada enseña una tarjeta por región y un buscador en todas; cada región (`REGIONES`) tiene su página `/rezados/<id>` con su imagen, historia, buscador y rezados agrupados por lo que se pedía. **Todo en los rezados (textos e imágenes) es libre de derechos de autor** (decisión del dueño): solo textos de dominio público e imágenes CC0, de dominio público o propias; nada CC BY ni BY-SA (la prueba lo exige). Las imágenes (`IMAGENES`) son ilustraciones propias: las cinco de `public/rezados/` salen de `scripts/rezados-dibujos.cjs` y la de Canarias son las pintaderas. En el panel, las páginas de región suman en «Rezados»,
  `pronunciacion.ts` enseña «Cómo se pronuncia» cada rezado con las letras del idioma de quien lee (castellano, asturiano y gallego por reglas; portugués e inglés palabra por palabra en `pronunciacion-lexico.json`: un texto nuevo en esas lenguas pide sus palabras o la prueba falla). Es aproximada y lo dice. Cada ficha lleva también
  el uso de cada uno («Se rezaba contra…», mapa `USOS`, campo `para`) y botón de copiar. El uso sale del rótulo o la explicación de la fuente: **no lo deduzcas ni lo inventes**, y va en pasado
  (lo que se rezaba, nunca lo que cura). Al abrir un rezado sale además su explicación (`DETALLES`). Los textos viven en `rezados-textos.json` y **no se traducen** (`translate="no"`): la interfaz, el aviso y las notas sí. **Solo las palabras del rezado**: las
  «curas» y remedios de las fuentes no se publican nunca (alguno es peligroso). El aviso de que no es medicina no se quita. Solo entran textos de obras en dominio público, cotejados con la página escaneada (el reconocimiento de texto se equivoca) y con la ortografía del original; nada de antologías modernas (decisión del dueño: sin derechos de autor). Cada región tiene su historia (`HISTORIA`, y `ENSALMO` en general): solo hechos comprobados en las propias obras o en estudios universitarios; no supongas orígenes (ni guanches ni paganos) y en Canarias no nombres a los recopiladores. Que la oración sea antigua no libera el libro, estudio o web moderna que la recoge: para Canarias hace falta una obra en dominio público o un permiso escrito. No hay textos sefardíes, de Brasil, Cuba, Puerto Rico ni Venezuela porque no se encontró una fuente libre. La pantalla no muestra isla ni fuente en cada rezado (decisión del dueño): la procedencia queda en el campo `fuente`
  y en la cabecera de `rezados.ts`; no añadas uno sin fuente comprobada. La imagen de la tarjeta es una ilustración propia inspirada en las pintaderas canarias. Sin IA, sin cupo y sin red.
- Todo texto de estas herramientas es reflexión, nunca predicción. Las pruebas comprueban que no hay lenguaje de predicción.

## Recordatorio diario (push)
- Opcional y dormido hasta configurarlo: sin `VITE_VAPID_PUBLIC_KEY` la tarjeta del Perfil no existe, y sin las claves del servidor
  (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, además de `CRON_SECRET` y la clave de servicio de Supabase) el cron responde
  `{activo:false}`. La clave pública VAPID es pública por diseño (puede llevar `VITE_`); **la privada nunca**.
- Piezas: `src/lib/push.ts` y `RecordatorioDiario.tsx` (cliente, en el Perfil), `public/push-sw.js` (muestra el aviso y solo abre
  rutas de la propia web), `api/cron/push-diario.ts` (envío) y la migración `20261215000000_push_subscriptions.sql`.
- El envío es idempotente (una vez por día local) y solo entre las 08:00 y las 21:59 de la zona del dispositivo. Se asume
  que el plan de Vercel solo admite crons diarios (una expresión horaria haría fallar el despliegue; no está confirmado en
  la documentación). Por eso hay un solo envío al día (~13:00 UTC, ±1 h) y las zonas muy al este quedan fuera de la ventana.
- `web-push` v4 es ESM y solo tiene exportaciones con nombre (`import { sendNotification, setVapidDetails } from 'web-push'`).
- Se borra el dispositivo al cerrar sesión y al eliminar la cuenta. Si cambias lo que se guarda, actualiza `Legal.tsx` y sus
  traducciones.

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
- La analítica solo se registra si hay consentimiento (`src/lib/consentimiento.ts`). El origen de la visita (`src/lib/origen.ts`: `utm_source`/`ref`, campaña o solo el dominio del referrer) se captura en memoria al arrancar y no se guarda hasta que hay consentimiento; solo el dominio, nunca la ruta ni lo que lleve detrás. Si cambias lo que se guarda, actualiza `Legal.tsx` y sus traducciones. Las columnas `origen` y `campana` las crea una migración; `useAnalytics` guarda el evento sin ellas si aún no existen. `num_sesion` lo cuenta `src/lib/sesion.ts` (sesión nueva tras 30 min sin actividad); antes nada escribía el contador. No consultes
- Medición de páginas y acciones (`src/lib/medicion.ts`, `MedirNavegacion.tsx`): cada evento lleva `ruta` (solo la ruta, nunca `?` ni `#`; los identificadores se sustituyen por `:id`; `/admin`, el panel de expertos, `/sesion` y el retorno de la autenticación no se miden) y, si hace falta, `detalle` (texto corto y controlado: qué botón, qué código de fallo, qué plan; **nunca** lo que escribe la persona). `pagina_vista` y `permanencia` (tiempo con la pantalla a la vista, aproximado) las anota `MedirNavegacion`; las acciones (`instalacion_pwa`, `compartir`, `escucha_voz`, `fallo_ia`, `registro_enviado`, `sesion_iniciada`, `lista_espera`, `push_activado`, `lilith_calculada`, `agrupar_regiones`) salen de `registrarEvento` en cada componente (`registrarEventoYEsperar` justo antes de cambiar de página). Un evento nuevo se añade a `TipoEvento`, a `EVENTOS_ACCION`, a la vista `v_acciones` y a `etiquetas.ts` del panel (la prueba `medicion` lo exige). Las columnas `ruta` y `detalle` y las vistas por sesión (`v_kpis_sesiones`, `v_paginas`, `v_entradas`…) las crea la migración `20261221000000_analytics_medicion`; esas vistas cuentan SESIONES (la mayoría de las visitas son anónimas y no tienen `user_id`) de 30 días y excluyen la cuenta administradora. `admin_contadores()` solo devuelve cifras agregadas. El panel tiene una pestaña **Audiencia** (`TabAudiencia.tsx`), que incluye «Tradiciones consultadas cada día» (`consultasPorDia`: visitas por herramienta y día, sin identificar a nadie); si cambias lo que se guarda, actualiza `Legal.tsx` y sus traducciones.
  servicios de terceros con la IP del visitante.
- Una herramienta nueva sigue siempre estos pasos: módulo puro en `src/lib/` → página → ruta lazy en `App.tsx` → SEO (`seoPaginas.ts` o
  `rutasDinamicas.ts`) → foto única + tarjeta en `Tradiciones.tsx` + crédito en `Landing.tsx` → traducciones → prueba en `scripts/` →
  `npm run build` y sitemap → revisión en el navegador con un móvil emulado (es y al menos otro idioma, sin hosts externos ni errores
  de consola). Una tarjeta con etiqueta `GRATIS` no puede tener su ruta en `RUTAS_PREMIUM` (lo comprueba `etiquetas-prueba.mjs`).
- Páginas nuevas: se cargan con `cargaPerezosa` en `App.tsx`; si son públicas, añade su título y descripción a
  `src/lib/seoPaginas.ts` (una ruta) o a `src/lib/rutasDinamicas.ts` (una por ficha) y refresca el sitemap con
  `node scripts/prerender-seo.mjs --escribir-public` (después de `npm run build`; `public/sitemap.xml` se versiona).
  Una ruta nueva que exija Premium va en `RUTAS_PREMIUM` (`planUtils.ts`).
- Una herramienta nueva en `Tradiciones.tsx` lleva su `foto` (de `public/fotos/` o `public/portada/`): la interfaz `Tradicion` la
  exige y la tarjeta la pinta. Nunca repitas una foto: una foto, una herramienta, la misma en Landing, Universo y Tradiciones, y
  cada herramienta sale una sola vez en `/tradiciones`. Lo comprueba `node scripts/fotos-prueba.mjs`.
- `/tradiciones` se puede agrupar por categorías o por regiones del planeta: cada tarjeta nueva se asigna a una región en `src/lib/regiones.ts`
  Criterio: donde nace, con pruebas, el sistema concreto que usa la herramienta (no donde se practica ni a quién se atribuye); si mezcla
  varias o no es de ningún lugar, a su grupo propio: no inventes un origen. El id va en `regiones-tarjetas.json` y su origen, certeza y
  fuente en `docs/regiones-origen.md`. El rótulo «Origen: …» de la tarjeta (y las apariciones secundarias por contenido) van en
  `regiones-origen.json`; son texto visible y se añaden a mano a los `ui.json`. Lo exige `regiones-prueba.mjs`.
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
