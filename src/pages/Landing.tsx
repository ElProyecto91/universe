import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import { LIMITES } from '../lib/planUtils'
import SelectorIdioma from '../components/SelectorIdioma'

// Fotografías de Unsplash, recortadas y con un mismo tono para que formen una serie.
// Se sirven desde /public/portada y /public/fotos (nunca desde servicios externos).
const HERRAMIENTAS = [
  { ruta: '/tarot', nombre: 'Tarot', detalle: 'Cartas y símbolos', foto: '/portada/tarot.webp' },
  { ruta: '/iching', nombre: 'I Ching', detalle: 'El libro de los cambios', foto: '/portada/iching.webp' },
  { ruta: '/luna', nombre: 'Luna', detalle: 'Fases y ritmos', foto: '/portada/luna.webp' },
  { ruta: '/runas', nombre: 'Runas', detalle: 'Un alfabeto antiguo', foto: '/portada/runas.webp' },
  { ruta: '/numerologia', nombre: 'Numerología', detalle: 'Números y ciclos', foto: '/portada/numerologia.webp' },
  { ruta: '/tradiciones', nombre: 'Oráculos', detalle: 'Más de 30 tradiciones', foto: '/portada/oraculos.webp' },
]

// Desplazamiento vertical de cada foto, para que la cuadrícula no sea una tabla.
// Móvil: 2 columnas (se bajan las de la derecha). Escritorio: 3 columnas (se baja la del centro).
const DESPLAZAMIENTO = [
  ['translate-y-0', 'md:translate-y-0'],
  ['translate-y-8', 'md:translate-y-10'],
  ['translate-y-0', 'md:translate-y-0'],
  ['translate-y-8', 'md:translate-y-0'],
  ['translate-y-0', 'md:translate-y-10'],
  ['translate-y-8', 'md:translate-y-0'],
]

const CREDITOS = [
  { nombre: 'Anirudh', usuario: 'underroot' },
  { nombre: 'Rahel Arlitt', usuario: 'rahar97' },
  { nombre: 'Nikolaj Halama', usuario: 'niko_halama' },
  { nombre: 'Kian Jafari', usuario: 'kiankjb' },
  { nombre: 'Hưng Phạm', usuario: 'seoling' },
  { nombre: 'Sergio García', usuario: 'sergio76garcia' },
  { nombre: 'Jack Sparrow', usuario: 'jack5parrow' },
  { nombre: 'VFP Fineart', usuario: 'vfp' },
  { nombre: 'Content Pixie', usuario: 'contentpixie' },
  { nombre: 'Laura Cleffmann', usuario: 'cloudett' },
  { nombre: 'Håkan Sundblad', usuario: 'hakansundblad' },
  { nombre: 'The Cleveland Museum of Art', usuario: 'clevelandart' },
  { nombre: 'Louis Maniquet', usuario: 'louis_mna' },
  { nombre: 'Daniel Carmona', usuario: 'danicarber' },
  { nombre: 'Billy Pasco', usuario: 'billy_pasco' },
  { nombre: 'Prophsee Journals', usuario: 'prophsee' },
  { nombre: 'Jessie Maxwell', usuario: 'jessiemaxwellphotography' },
  { nombre: 'Laurenz Kleinheider', usuario: 'laurlenz' },
  { nombre: 'malwina nogaj', usuario: 'malwinanogaj' },
  { nombre: 'Zena Rice-Sarantis', usuario: 'zenarice' },
  { nombre: 'Ilya Chunin', usuario: 'ilyachunin' },
  { nombre: 'Jessica Mangano', usuario: 'jfdelp' },
  { nombre: 'KC Shum', usuario: 'kcshum' },
  { nombre: 'Marc Sendra Martorell', usuario: 'marcsm' },
  { nombre: 'Daniel Olah', usuario: 'danesduet' },
  { nombre: 'Meritt Thomas', usuario: 'merittthomas' },
  { nombre: 'Habila Mazawaje', usuario: 'habeelz' },
  { nombre: 'Viva Luna Studios', usuario: 'vivalunastudios' },
  { nombre: 'Tyler Mower', usuario: 'tyler_mower' },
  { nombre: 'Luo Lei', usuario: 'luolei' },
  { nombre: 'Jeremy Bishop', usuario: 'jeremybishop' },
  { nombre: 'Hans-Peter Traunig', usuario: 'hanspetertraunig' },
  { nombre: 'Immo Wegmann', usuario: 'tinkerman' },
  { nombre: 'Priyansh Patidar', usuario: 'priyanshh32' },
  { nombre: 'Jessica Fadel', usuario: 'jessicalfadel' },
  { nombre: 'Riccardo Ginevri', usuario: 'doctorgyprons' },
  { nombre: 'Heng Chiu', usuario: 'chiuchuuu' },
  { nombre: 'The New York Public Library', usuario: 'nypl' },
  { nombre: 'Алла Лялюшко', usuario: 'alla_home_vintage' },
  { nombre: 'Behnam Norouzi', usuario: 'behy_studio' },
  { nombre: 'Tony Litvyak', usuario: 'justatony' },
  { nombre: 'Farrinni', usuario: 'farrinni' },
  { nombre: 'Raychan', usuario: 'wx1993' },
  { nombre: 'Jakub Tomasik', usuario: 'jakubeq' },
  { nombre: 'Cody Hiscox', usuario: 'codyhiscox' },
  { nombre: 'Tiago Wolf', usuario: 'tiagowolf' },
  { nombre: 'Nathan Dumlao', usuario: 'nate_dumlao' },
  { nombre: 'Kit Ko', usuario: 'kokit1202' },
  { nombre: "Megan O'Hanlon", usuario: 'megohanlon' },
  { nombre: 'AARN GIRI', usuario: 'aarngiri' },
  { nombre: 'Ngoc Nguyen Phuong', usuario: 'natalienpngoc' },
  { nombre: 'Zuzana Kacerová', usuario: 'attic_in_my_mind' },
  { nombre: 'thom masat', usuario: 'tomterifx' },
  { nombre: 'Sander Dewerte', usuario: 'sanderdw' },
  { nombre: 'Anton Kotlovskii', usuario: 'asbey' },
  { nombre: 'Geronimo Giqueaux', usuario: 'ggiqueaux' },
  { nombre: 'Robert Anasch', usuario: 'diesektion' },
  { nombre: 'Tijana Drndarski', usuario: 'izgubljenausvemiru' },
  { nombre: 'Ahmet Yüksek', usuario: 'ahmetyuksek' },
  { nombre: 'Mary Skrynnikova', usuario: 'mary_skr' },
  { nombre: 'Sandra Seitamaa', usuario: 'seitamaaphotography' },
  { nombre: 'Fiona Murray-deGraaff', usuario: 'fionamurrayphoto' },
  { nombre: 'Jen Theodore', usuario: 'jentheodore' },
  { nombre: 'Andrey Soldatov', usuario: 'andrilliardbond' },
  { nombre: 'Ayla Meinberg', usuario: 'aylameinberg' },
  { nombre: 'Jarek Šedý', usuario: 'jareksedy' },
  { nombre: 'Zoltan Tasi', usuario: 'zoltantasi' },
  { nombre: 'Adam Dutton', usuario: 'dutts' },
  { nombre: 'Jameson Berrios', usuario: 'simpoge' },
  { nombre: 'Ricardo Audiovisuais', usuario: 'audiovisuaiseu' },
  { nombre: 'Daizy Isumi', usuario: 'daizyisumi' },
  { nombre: 'Luca Volpe', usuario: 'lucavolpe' },
  { nombre: 'Andraes Arteaga', usuario: 'andraes_arteaga' },
  { nombre: 'Tove Liv', usuario: 'toveliv' },
  { nombre: 'Dilan NaGi', usuario: 'dilannagi' },
  { nombre: 'Joanna Kosinska', usuario: 'joannakosinska' },
  { nombre: 'Brynja Magnusson', usuario: 'bmagnusson' },
  { nombre: 'Hulki Okan Tabak', usuario: 'hulkiokantabak' },
  { nombre: 'Nic Y-C', usuario: 'themcny' },
  { nombre: 'Pascal Debrunner', usuario: 'debrupas' },
  { nombre: 'Airis Noyer', usuario: 'airis_n' },
  { nombre: 'Kamran Abdullayev', usuario: 'thekamranzadeh' },
  { nombre: 'Luke Stackpoole', usuario: 'withluke' },
  { nombre: 'Franco Antonio Giovanella', usuario: 'francogio' },
  { nombre: 'Alexas_Fotos', usuario: 'alexas_fotos' },
  { nombre: 'Adam Kring', usuario: 'adamkring' },
  { nombre: 'Ashwini Chaudhary', usuario: 'suicide_chewbacca' },
  { nombre: 'Bernd Dittrich', usuario: 'hdbernd' },
  { nombre: 'Aron Visuals', usuario: 'aronvisuals' },
]

const UTM = 'utm_source=semitua&utm_medium=referral'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8980A]'

function Flecha() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}

function Botones({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-start gap-5 ${className}`}>
      <Link
        to="/auth"
        className={`inline-flex w-full items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4 text-base font-medium tracking-wide text-white transition hover:brightness-110 sm:w-auto sm:min-w-[19rem] ${FOCO}`}
      >
        <span>Explorar mi Universo</span>
        <Flecha />
      </Link>
      <Link
        to="/onboarding"
        className={`text-sm text-purple-300 underline decoration-[#C8980A]/60 underline-offset-[6px] transition hover:text-white ${FOCO}`}
      >
        Continuar sin cuenta →
      </Link>
      <Link
        to="/hoy"
        className={`text-sm text-purple-300 underline decoration-[#C8980A]/60 underline-offset-[6px] transition hover:text-white ${FOCO}`}
      >
        Ver tu cielo de hoy →
      </Link>
    </div>
  )
}

export default function Landing() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#0d0015] text-white">

      {/* ── Portada ─────────────────────────────────────────── */}
      <section className="portada-heroe relative isolate flex flex-col overflow-hidden">
        <img
          src="/portada/cielo-1280.webp"
          srcSet="/portada/cielo-720.webp 720w, /portada/cielo-1280.webp 1280w"
          sizes="100vw"
          width={1280}
          height={1707}
          alt=""
          decoding="async"
          {...{ fetchpriority: 'high' }}
          className="absolute inset-x-0 bottom-0 -z-10 h-[125%] w-full object-cover object-[50%_0%] md:inset-0 md:h-full md:object-[50%_50%]"
        />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-[#0d0015]/80 to-transparent" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0d0015] via-[#0d0015]/55 to-transparent" />

        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <span aria-hidden="true" className="font-display text-xs font-medium uppercase tracking-[0.4em] text-white">
            Semitua
          </span>
          <SelectorIdioma compacto />
        </header>

        <div className="mx-auto mt-auto w-full max-w-5xl px-6 pb-12 pt-32">
          <div className="max-w-xl">
            <h1
              className="portada-entrada font-display text-[clamp(2.25rem,12vw,5rem)] font-medium uppercase leading-none tracking-[0.16em] text-white"
              style={{ animationDelay: '0.05s' }}
            >
              Semitua
            </h1>

            <p
              className="portada-entrada mt-6 text-balance font-display text-[1.75rem] font-medium italic leading-[1.2] text-white md:text-4xl"
              style={{ animationDelay: '0.15s' }}
            >
              Mira hacia arriba, escucha hacia dentro.
            </p>

            <p
              className="portada-entrada mt-5 text-sm leading-relaxed text-purple-300"
              style={{ animationDelay: '0.25s' }}
            >
              <span className="block">Tu guía personal de astrología,</span>
              <span className="block">tarot y autodescubrimiento con IA.</span>
            </p>

            <Botones className="portada-entrada mt-9" />
          </div>
        </div>
      </section>

      {/* ── Cifras ──────────────────────────────────────────── */}
      <section className="border-y border-white/15">
        <div className="mx-auto grid max-w-5xl grid-cols-3 divide-x divide-white/15">
          {[
            { numero: '30+', label: 'Tradiciones' },
            { numero: String(LIMITES.free.porDia), label: 'Lecturas IA al día' },
            { numero: '24/7', label: 'Disponible' },
          ].map(item => (
            <div key={item.label} className="px-3 py-7 text-center md:py-9">
              <p className="font-display text-4xl font-medium text-[#C8980A] md:text-5xl">{item.numero}</p>
              <p className="mt-1 text-xs text-white/50">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Herramientas ────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-6 pb-16 pt-16 md:pt-24">
        <p className="text-xs uppercase tracking-[0.3em] text-[#C8980A]">Por dónde empezar</p>
        <h2 className="mt-3 max-w-md text-balance font-display text-[2rem] font-medium italic leading-[1.15] text-white md:text-5xl">
          Un camino para cada pregunta
        </h2>

        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-4 pb-10 md:grid-cols-3 md:gap-x-6 md:gap-y-6">
          {HERRAMIENTAS.map((h, i) => (
            <li key={h.ruta} className={DESPLAZAMIENTO[i].join(' ')}>
              <Link
                to={h.ruta}
                className={`group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/15 bg-[#0d0015] ${FOCO}`}
              >
                <img
                  src={h.foto}
                  width={520}
                  height={650}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0d0015] from-5% via-[#0d0015]/30 via-50% to-transparent" />
                <span aria-hidden="true" className="absolute left-3 top-3 font-display text-lg italic text-[#C8980A] [text-shadow:0_1px_8px_rgba(13,0,21,0.95)]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                  <h3 className="font-display text-[1.35rem] font-medium leading-tight text-white [hyphens:auto] [overflow-wrap:anywhere] md:text-3xl">{h.nombre}</h3>
                  <p className="mt-1 text-xs leading-snug text-purple-300">{h.detalle}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Cierre ──────────────────────────────────────────── */}
      <section className="border-t border-white/15">
        <div className="mx-auto max-w-5xl px-6 py-16 md:py-24">
          <h2 className="max-w-lg text-balance font-display text-[2rem] font-medium italic leading-[1.15] text-white md:text-5xl">
            Una pregunta basta para empezar
          </h2>
          <Botones className="mt-9" />
        </div>
      </section>

      {/* ── Pie ─────────────────────────────────────────────── */}
      <footer className="border-t border-white/15">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <p className="max-w-md text-xs leading-relaxed text-white/50">
            Solo para entretenimiento y reflexión personal. Las lecturas no constituyen asesoramiento profesional de ningún tipo.
          </p>
          <Link to="/legal" className={`mt-3 inline-block text-xs text-purple-300 underline underline-offset-4 transition hover:text-white ${FOCO}`}>
            Aviso Legal completo
          </Link>

          <details className="mt-8 text-[11px] leading-relaxed text-white/50">
            <summary className={`cursor-pointer select-none transition hover:text-white ${FOCO}`}>Créditos de las fotografías</summary>
            <p className="mt-2">
              {CREDITOS.map(c => (
                <span key={c.usuario}>
                  <a
                    href={`https://unsplash.com/@${c.usuario}?${UTM}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-white/25 underline-offset-2 hover:text-white"
                  >
                    {c.nombre}
                  </a>
                  {', '}
                </span>
              ))}
              <a
                href={`https://unsplash.com/?${UTM}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-white/25 underline-offset-2 hover:text-white"
              >
                Unsplash
              </a>
            </p>
            <p className="mt-2">Imagen de satélite de Lanzarote: NASA Worldview.</p>
          </details>
        </div>
      </footer>
    </main>
  )
}
