import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import { t } from '../i18n/motor'
import SelectorIdioma from '../components/SelectorIdioma'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8980A]'

interface Tradicion {
  id: string
  nombre: string
  subtitulo: string
  descripcion: string
  ruta: string
  destacado?: boolean
  etiqueta?: string
}
interface Categoria { nombre: string; tradiciones: Tradicion[] }

const CATEGORIAS: Categoria[] = [
  {
    nombre: 'Destacado',
    tradiciones: [
      { id: 'oracle-mix', nombre: 'Oracle Mix', subtitulo: 'Varias tradiciones a la vez', descripcion: 'Combina hasta 4 sistemas de sabiduría para explorar tu pregunta desde múltiples perspectivas a la vez.', ruta: '/oracle-mix', destacado: true },
      { id: 'astro-daily', nombre: 'Astro Daily', subtitulo: 'Tu signo solar · Cada día', descripcion: 'Mensaje astrológico diario personalizado basado en tu signo solar.', ruta: '/astro-daily', etiqueta: 'DIARIO' },
      { id: 'mirror', nombre: 'Mirror Oracle', subtitulo: 'Autoconocimiento · Reflexión profunda', descripcion: 'Preguntas que actúan como espejos para revelar tu sabiduría interior.', ruta: '/mirror', etiqueta: 'DIARIO' },
      { id: 'horoscopo', nombre: 'Horóscopo', subtitulo: 'Todos los signos · Cada día', descripcion: 'Horóscopo diario con amor, trabajo, salud y afirmación. Los 12 signos.', ruta: '/horoscopo', etiqueta: 'DIARIO' },
    ]
  },
  {
    nombre: 'Oráculos',
    tradiciones: [
      { id: 'tarot-diario', nombre: 'Carta del Día', subtitulo: 'Tarot · Cada día', descripcion: 'Una carta del Tarot cambia cada amanecer.', ruta: '/tarot-diario', etiqueta: 'DIARIO' },
      { id: 'tarot', nombre: 'Tarot', subtitulo: 'Arcanos Mayores · Lectura completa', descripcion: 'Tiradas de 1, 3 o 5 cartas con imágenes Rider-Waite reales.', ruta: '/tarot' },
      { id: 'tarot78', nombre: 'Tarot 78 Arcanos', subtitulo: 'Mazo completo · Cruz Celta · Anual', descripcion: 'Tiradas completas con los 78 arcanos — mayores y menores.', ruta: '/tarot78' },
      { id: 'runas', nombre: 'Runas', subtitulo: 'Tradición germánica', descripcion: 'Sistema de escritura histórico germánico. Reconstrucción moderna en adivinación.', ruta: '/runas' },
      { id: 'ogham', nombre: 'Ogham', subtitulo: 'Alfabeto irlandés · Interpretación moderna', descripcion: 'Cada letra del Ogham corresponde a un árbol y sus cualidades simbólicas.', ruta: '/ogham' },
      { id: 'iching', nombre: 'I Ching', subtitulo: 'El Libro de los Cambios · China', descripcion: '64 hexagramas revelan la energía del momento.', ruta: '/iching' },
      { id: 'tibetan-mo', nombre: 'Mo Tibetano', subtitulo: 'Adivinación budista · Tibet', descripcion: 'Sistema de adivinación del budismo tibetano mediante dados. 36 posibles resultados.', ruta: '/tibetan-mo' },
      { id: 'geomancia', nombre: 'Geomancia', subtitulo: 'ʿIlm al-raml · Tradición árabe-medieval', descripcion: '16 figuras geománticas revelan la energía de tu pregunta.', ruta: '/geomancia' },
      { id: 'ifa', nombre: 'Oráculo de Ifá', subtitulo: 'Tradición yoruba · África occidental · UNESCO', descripcion: 'El sistema adivinatorio más antiguo de África. Los 16 Odù revelan la sabiduría ancestral yoruba.', ruta: '/ifa' },
      { id: 'dados', nombre: 'Oracle de Dados', subtitulo: 'Cleromancia · Tradición antigua', descripcion: 'Lanza tres dados y explora el mensaje de los números.', ruta: '/dados' },
      { id: 'monedas', nombre: 'Oracle de Monedas', subtitulo: 'Cleromancia · Decisión', descripcion: 'Tres monedas, seis patrones posibles. El azar como espejo de la energía presente.', ruta: '/monedas' },
      { id: 'bibliomancia', nombre: 'Bibliomancia', subtitulo: 'Textos en dominio público', descripcion: 'Abre un texto sagrado o filosófico al azar y encuentra orientación.', ruta: '/bibliomancia' },
      { id: 'litomancia', nombre: 'Litomancia', subtitulo: 'Oracle de piedras', descripcion: 'Tres cristales son seleccionados para ti y la IA interpreta su mensaje.', ruta: '/litomancia' },
      { id: 'omikuji', nombre: 'Omikuji', subtitulo: 'Fortuna del día · Japón', descripcion: 'Como en los santuarios japoneses, extrae tu fortuna diaria.', ruta: '/omikuji', etiqueta: 'DIARIO' },
    ]
  },
  {
    nombre: 'Astrología y Numerología',
    tradiciones: [
      { id: 'carta-natal', nombre: 'Carta Natal', subtitulo: 'Astrología occidental · Tu mapa estelar', descripcion: 'Sol, Luna, Mercurio, Venus, Marte y más. Tu carta natal interpretada con IA.', ruta: '/carta-natal' },
      { id: 'transitos', nombre: 'Tránsitos Planetarios', subtitulo: 'Luna · Retrógrados · Energía del día', descripcion: 'Qué planetas te afectan hoy y cómo trabajar con esa energía.', ruta: '/transitos', etiqueta: 'DIARIO' },
      { id: 'numerologia', nombre: 'Numerología', subtitulo: 'Tradición pitagórica · Número de vida', descripcion: 'Tu número de vida, propósito, fortalezas, desafíos y carrera.', ruta: '/numerologia' },
      { id: 'numerologia-nombre', nombre: 'Numerología del Nombre', subtitulo: 'Expresión · Alma · Personalidad', descripcion: 'Tres números ocultos en tu nombre revelan cómo te expresas y qué anhelas.', ruta: '/numerologia-nombre' },
      { id: 'numerologia-universal', nombre: 'Numerología del Día', subtitulo: 'Año · Mes · Día Universal', descripcion: 'La energía numerológica universal de hoy y cómo interactúa con tu año personal.', ruta: '/numerologia-universal', etiqueta: 'DIARIO' },
      { id: 'ano-personal', nombre: 'Año Personal', subtitulo: 'Numerología · Tu ciclo actual', descripcion: '¿En qué año personal estás? Cada año del ciclo de 9 tiene una energía única.', ruta: '/ano-personal' },
      { id: 'compatibilidad', nombre: 'Compatibilidad', subtitulo: 'Numerología · Dos personas', descripcion: 'Explora la energía numerológica entre dos personas.', ruta: '/compatibilidad' },
      { id: 'bazi', nombre: 'BaZi', subtitulo: 'Cuatro Pilares · China', descripcion: 'Tu energía esencial y ciclos de vida según la astrología china.', ruta: '/bazi' },
      { id: 'zi-wei', nombre: 'Zi Wei Dou Shu', subtitulo: 'Estrella Púrpura · China', descripcion: '12 palacios de vida. Explora el área que más te preocupa ahora.', ruta: '/zi-wei' },
      { id: 'tzolkin', nombre: 'Tzolkʼin', subtitulo: 'Calendario maya · Tradición viva', descripcion: 'Tu signo en el calendario sagrado maya de 260 días.', ruta: '/tzolkin' },
      { id: 'horoscopo-celtico', nombre: 'Horóscopo Celta', subtitulo: 'Los 13 árboles · Inspiración celta', descripcion: 'Cada fecha de nacimiento corresponde a un árbol sagrado celta.', ruta: '/horoscopo-celtico' },
      { id: 'biorritmos', nombre: 'Biorritmos', subtitulo: 'Ciclos físico · emocional · mental · intuitivo', descripcion: 'Tus cuatro ciclos vitales de hoy y cómo trabajar con ellos.', ruta: '/biorritmos', etiqueta: 'DIARIO' },
    ]
  },
  {
    nombre: 'Místico',
    tradiciones: [
      { id: 'luna', nombre: 'Oracle Lunar', subtitulo: 'Fase lunar real · Hoy', descripcion: 'La fase lunar de hoy y su energía para tu vida.', ruta: '/luna', etiqueta: 'DIARIO' },
      { id: 'rueda', nombre: 'Rueda del Año', subtitulo: 'Ciclo estacional · Tradición pagana', descripcion: 'Los 8 Sabbats y la sabiduría de cada estación del año.', ruta: '/rueda' },
      { id: 'elementos', nombre: 'Oracle Elemental', subtitulo: 'Los cinco elementos', descripcion: 'Fuego, Agua, Tierra, Aire y Éter — explora desde la energía elemental.', ruta: '/elementos' },
      { id: 'chakras', nombre: 'Chakra Oracle', subtitulo: 'Sistema de chakras · Tradición hindú', descripcion: 'Explora los 7 chakras y cuál necesita atención en tu vida ahora mismo.', ruta: '/chakras' },
      { id: 'feng-shui', nombre: 'Feng Shui · Bagua', subtitulo: 'Mapa energético · Las 9 áreas de vida', descripcion: 'Activa las 9 áreas del mapa Bagua en tu espacio para armonizar prosperidad, amor, carrera y más.', ruta: '/feng-shui', etiqueta: 'GRATIS' },
      { id: 'cristales', nombre: 'Cristaloterapia', subtitulo: '10 cristales · Tradiciones del mundo', descripcion: 'Propiedades, usos y lectura personalizada de cristales y piedras.', ruta: '/cristales' },
      { id: 'plantas', nombre: 'Plant Oracle', subtitulo: 'Simbolismo vegetal · Tradiciones del mundo', descripcion: 'Cada planta lleva un mensaje. Explora el simbolismo de la naturaleza.', ruta: '/plantas' },
      { id: 'color', nombre: 'Color Oracle', subtitulo: 'Cromoterapia simbólica · Tradiciones', descripcion: '¿Qué color te atrae hoy? Explora su significado en diferentes culturas.', ruta: '/color' },
      { id: 'suenos', nombre: 'Oracle de Sueños', subtitulo: 'Psicología · Simbolismo', descripcion: 'Interpreta tus sueños con psicología jungiana y simbolismo universal.', ruta: '/suenos' },
      { id: 'animales', nombre: 'Simbolismo Animal', subtitulo: 'Arquetipos · Tradiciones del mundo', descripcion: 'Explora el simbolismo de tu animal guía en diferentes culturas.', ruta: '/animales' },
      { id: 'presagios', nombre: 'Presagios y Señales', subtitulo: 'Sincronicidad · Simbolismo', descripcion: '¿Hay una señal que se repite en tu vida? Exploramos su significado.', ruta: '/presagios' },
      { id: 'sincronicidad', nombre: 'Sincronicidad', subtitulo: 'Números ángel · Patrones', descripcion: '¿Ves 11:11, 333, 444? Explora el significado de los números que se repiten.', ruta: '/sincronicidad' },
      { id: 'scrying', nombre: 'Scrying', subtitulo: 'Contemplación · Visión interior', descripcion: 'Contempla la esfera de cristal y deja emerger las visiones simbólicas.', ruta: '/scrying' },
    ]
  },
  {
    nombre: 'Práctica Espiritual',
    tradiciones: [
      { id: 'meditacion', nombre: 'Meditación', subtitulo: '5 meditaciones guiadas · Timer integrado', descripcion: 'Respiración, body scan, luna llena, chakras y gratitud con timer paso a paso.', ruta: '/meditacion' },
      { id: 'rituales', nombre: 'Rituales', subtitulo: 'Paso a paso · Luna · Protección · Manifestación', descripcion: 'Guías completas para rituales de luna nueva, luna llena, protección y más.', ruta: '/rituales' },
      { id: 'afirmaciones', nombre: 'Afirmaciones', subtitulo: 'Por signo · Por tema · Modo práctica', descripcion: 'Afirmaciones diarias personalizadas con contador de repeticiones.', ruta: '/afirmaciones' },
      { id: 'manifestacion', nombre: 'Diario de Manifestación', subtitulo: 'Gratitud · Intención · Reflexión', descripcion: 'Journaling guiado con IA conectado a la fase lunar y tu año personal.', ruta: '/manifestacion' },
      { id: 'vision-board', nombre: 'Vision Board', subtitulo: '6 áreas de vida · IA activadora', descripcion: 'Define tus intenciones en 6 áreas y actívalas con IA y energía lunar.', ruta: '/vision-board' },
      { id: 'diario', nombre: 'Diario Espiritual', subtitulo: 'Sueños · Gratitud · Sincronicidades', descripcion: 'Tu diario personal con contexto lunar y carta del día integrados.', ruta: '/diario' },
      { id: 'mirror', nombre: 'Mirror Oracle', subtitulo: 'Autoconocimiento · Reflexión profunda', descripcion: 'Preguntas espejo que revelan tu sabiduría interior.', ruta: '/mirror' },
      { id: 'rueda-vida', nombre: 'Rueda de la Vida', subtitulo: '8 áreas · Evaluación · Coaching IA', descripcion: 'Evalúa 8 áreas de tu vida y recibe análisis y acciones concretas.', ruta: '/rueda-vida' },
      { id: 'palmisteria', nombre: 'Palmistería', subtitulo: 'Lectura de mano · Tradiciones del mundo', descripcion: 'Explora las líneas y montes de tu mano con interpretación IA.', ruta: '/palmisteria' },
    ]
  },
  {
    nombre: 'Caminos Paganos',
    tradiciones: [
      { id: 'pagan', nombre: 'Caminos Paganos', subtitulo: 'Norse · Helénico · Egipcio · Celta · Eslavo · Wicca', descripcion: 'Explora preguntas desde seis grandes tradiciones espirituales del mundo.', ruta: '/pagan' },
    ]
  },
  {
    nombre: 'Autoconocimiento',
    tradiciones: [
      { id: 'arquetipo', nombre: 'Test de Arquetipo', subtitulo: 'Psicología jungiana · 9 arquetipos', descripcion: '5 preguntas revelan tu arquetipo dominante y tu sombra personal.', ruta: '/arquetipo' },
      { id: 'biorritmos', nombre: 'Biorritmos', subtitulo: 'Ciclos vitales · Físico · Emocional · Mental', descripcion: 'Tus cuatro ciclos vitales de hoy y cómo trabajar con ellos.', ruta: '/biorritmos' },
      { id: 'rueda-vida', nombre: 'Rueda de la Vida', subtitulo: '8 áreas de vida · Evaluación', descripcion: 'Evaluación completa de tu vida con análisis IA y plan de acción.', ruta: '/rueda-vida' },
    ]
  },
]

/** Sin mayúsculas ni acentos, para que «meditacion» encuentre «Meditación». */
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function irASeccion(id: string): void {
  const el = document.getElementById(id)
  if (!el) return
  const reducir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' })
}

function TarjetaTradicion({ item }: { item: Tradicion }) {
  return (
    <Link
      to={item.ruta}
      className={`flex items-center justify-between gap-3 rounded-2xl border bg-[#0d0015] p-4 text-left transition ${
        item.destacado ? 'border-purple-500/50 hover:border-purple-400' : 'border-white/15 hover:border-purple-500/50'
      } ${FOCO}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="break-words font-display text-2xl font-medium leading-tight text-white">{item.nombre}</h3>
          {item.etiqueta && (
            <span className="rounded-full border border-[#C8980A]/60 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-widest text-[#C8980A]">
              {item.etiqueta}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-purple-300">{item.subtitulo}</p>
        <p className="mt-2 text-xs leading-relaxed text-white/50">{item.descripcion}</p>
      </div>
      <span aria-hidden="true" className="flex-shrink-0 text-xl text-purple-300">›</span>
    </Link>
  )
}

export default function Tradiciones() {
  const [busqueda, setBusqueda] = useState('')
  const consulta = normalizar(busqueda.trim())

  // Con búsqueda se muestra una lista plana y sin repetidos (algunas herramientas están en dos categorías).
  // Se busca en el texto original y en el traducido, para que funcione en cualquier idioma.
  const resultados = useMemo(() => {
    if (!consulta) return []
    const vistos = new Set<string>()
    const salida: Tradicion[] = []
    for (const cat of CATEGORIAS) {
      for (const item of cat.tradiciones) {
        if (vistos.has(item.id)) continue
        const pajar = normalizar([
          item.nombre, item.subtitulo, item.descripcion,
          t(item.nombre), t(item.subtitulo), t(item.descripcion),
        ].join(' '))
        if (pajar.includes(consulta)) { vistos.add(item.id); salida.push(item) }
      }
    }
    return salida
  }, [consulta])

  return (
    <main className="min-h-screen overflow-x-clip bg-[#0d0015] text-white">

      {/* Cabecera: la foto del cielo ocupa solo este bloque y se funde con el fondo por abajo */}
      <div className="relative isolate">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img
            src="/portada/cielo-720.webp"
            srcSet="/portada/cielo-720.webp 720w, /portada/cielo-1280.webp 1280w"
            sizes="100vw"
            width={1280}
            height={1707}
            alt=""
            className="h-full w-full object-cover object-[70%_25%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0015]/55 via-[#0d0015]/25 to-[#0d0015]" />
        </div>

        <div className="mx-auto w-full max-w-md px-4 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))] md:max-w-3xl">
          <header className="flex items-center justify-between gap-3">
            <Link to="/universo" className={`text-sm text-white ${FOCO}`}>← Volver</Link>
            <SelectorIdioma compacto />
          </header>

          <div className="mt-12">
            <h1 className="text-balance font-display text-[clamp(2.25rem,10vw,3rem)] font-medium italic leading-[1.08] text-white [text-shadow:0_2px_28px_rgba(13,0,21,0.95)]">
              Explorar Tradiciones
            </h1>
            <p className="mt-2 text-sm text-white [text-shadow:0_1px_12px_rgba(13,0,21,0.95)]">57+ herramientas espirituales</p>
          </div>

          {/* Buscador */}
          <div className="mt-6">
            <label className="relative block">
              <span className="sr-only">Buscar una tradición</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/50">
                <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
              </svg>
              <input
                type="search"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar una tradición"
                autoComplete="off"
                enterKeyHint="search"
                className="w-full rounded-2xl border border-white/15 bg-[#0d0015] py-3.5 pl-12 pr-4 text-base text-white outline-none transition placeholder:text-white/50 focus:border-[#C8980A]"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md px-4 pb-[max(4rem,env(safe-area-inset-bottom))] md:max-w-3xl">

        {consulta ? (
          <section className="mt-6 flex flex-col gap-3" aria-live="polite">
            {resultados.length > 0
              ? resultados.map(item => <TarjetaTradicion key={item.id} item={item} />)
              : <p className="rounded-2xl border border-white/15 bg-[#0d0015] p-5 text-sm text-white/50">No hay tradiciones con esa búsqueda.</p>}
          </section>
        ) : (
          <>
            {/* Saltos a cada categoría */}
            <nav className="sticky top-0 z-20 -mx-4 overflow-x-auto bg-[#0d0015] px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ul className="flex gap-2">
                {CATEGORIAS.map((cat, i) => (
                  <li key={cat.nombre} className="flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => irASeccion(`categoria-${i}`)}
                      className={`whitespace-nowrap rounded-full border border-white/15 px-4 py-2 text-sm text-white transition hover:border-purple-500/50 ${FOCO}`}
                    >
                      {cat.nombre}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-6 flex flex-col gap-10">
              {CATEGORIAS.map((cat, i) => (
                <section key={cat.nombre} id={`categoria-${i}`} className="scroll-mt-[5rem] flex flex-col gap-3">
                  <h2 className="mb-1 text-balance border-b border-[#C8980A]/40 pb-3 font-display text-[2rem] font-medium italic leading-[1.15] text-white">
                    {cat.nombre}
                  </h2>
                  {cat.tradiciones.map(item => <TarjetaTradicion key={item.id} item={item} />)}
                </section>
              ))}
            </div>
          </>
        )}

        <div className="mt-12 rounded-2xl border border-white/15 bg-[#0d0015] p-4 text-center">
          <p className="text-xs leading-relaxed text-white/50">Exploramos, no apropiamos. Cada tradición se presenta con su contexto cultural original.</p>
        </div>

        <div className="mt-6 text-center">
          <Link to="/disclaimer" className={`text-sm text-white/50 underline underline-offset-4 transition hover:text-white ${FOCO}`}>Aviso Legal</Link>
        </div>

      </div>
    </main>
  )
}
