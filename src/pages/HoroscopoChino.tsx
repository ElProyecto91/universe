// src/pages/HoroscopoChino.tsx
// ============================================================
// Semitua — Horóscopo chino
// Dos vistas con la misma página: /horoscopo-chino (tu animal con el año nuevo lunar real, el año en curso
// y el que viene) y /horoscopo-chino/:animal (la ficha de cada animal). Públicas, sin IA y sin coste: el
// cálculo (src/lib/calendarioChino.ts) se hace en el navegador y los textos son de reflexión, no de predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import NoEncontrada from './NoEncontrada'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { localeActual, t, traducir } from '../i18n/motor'
import FotoTradicion from '../components/FotoTradicion'
import {
  ANIMALES, CARACTERES_ANIMAL, anioChino, anioChinoDe, aniosDelAnimal, animalDeSlug, animalesEnRelacion, inicioAnioChino,
  relacionElemental, relaciones,
  type Animal, type AnioChino, type ElementoChino,
} from '../lib/calendarioChino'
import {
  ANIO_MAX, ANIO_MIN, ETIQUETA_AFINIDAD, ETIQUETA_TENSION, ORDEN_RELACIONES, RUTA_CHINO, SEO_INDICE_CHINO, TEMA_ELEMENTO, TEXTO_ELEMENTAL,
  TEXTO_RELACION, fichaDe, rutaDeAnimal, seoDeAnimal,
} from '../lib/horoscopoChino'

const HERRAMIENTA = 'horoscopo-chino'

const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base focus:outline-none focus:border-purple-500/60'
const tarjeta = 'bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3'

const pad = (n: number) => String(n).padStart(2, '0')
const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

/** Una fecha civil AAAA-MM-DD escrita en el idioma de la persona. */
function fechaTexto(iso: string, locale: string, largo = true): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { timeZone: 'UTC', day: 'numeric', month: largo ? 'long' : 'short', year: 'numeric' })
}

const polaridadTexto = (a: AnioChino) => (a.polaridad === 'yang' ? 'Yang' : 'Yin')

function leerFecha(texto: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null
  const d = new Date(`${texto}T12:00:00Z`)
  return Number.isNaN(+d) || d.toISOString().slice(0, 10) !== texto ? null : texto
}

interface Persona { indice: number; elemento?: ElementoChino }

// ── Un año chino y su relación con la persona ────────────────

function TarjetaAnio({ label, anio, persona, titulo = 'Tu animal y este año' }: { label: string; anio: AnioChino; persona?: Persona; titulo?: string }) {
  const locale = localeActual()
  const ficha = fichaDe(anio.animal)
  const lista = persona ? ORDEN_RELACIONES.filter(r => relaciones(persona.indice, anio.indiceAnimal).includes(r)) : []
  const textos = persona ? (lista.length ? lista.map(r => TEXTO_RELACION[r]) : [TEXTO_RELACION.ninguna]) : []
  const elemental = persona?.elemento ? TEXTO_ELEMENTAL[relacionElemental(persona.elemento, anio.elemento)] : null

  return (
    <section className={tarjeta}>
      <p className="text-purple-300 text-xs tracking-widest uppercase">{label}</p>
      <div className="flex items-center gap-4">
        <span className="text-5xl text-purple-300" aria-hidden="true" translate="no">{ficha.caracter}</span>
        <div>
          <h3 className="text-white text-2xl font-bold">{anio.animal}</h3>
          <p className="text-sm"><span className="text-purple-300">{anio.elemento}</span> <span className="text-white/50">·</span> <span className="text-white/50">{polaridadTexto(anio)}</span></p>
        </div>
      </div>
      <p className="text-white/50 text-xs">{`Del ${fechaTexto(anio.inicio, locale)} al ${fechaTexto(anio.fin, locale)}`}</p>
      <p className="text-white/80 text-sm leading-relaxed">{ficha.anio}</p>
      <p className="text-white/80 text-sm leading-relaxed">{TEMA_ELEMENTO[anio.elemento]}</p>

      {persona && (
        <div className="border-t border-white/15 pt-4 flex flex-col gap-3">
          <h4 className="text-white font-semibold">{titulo}</h4>
          {textos.map(x => (
            <div key={x.titulo}>
              <p className="text-purple-300 text-sm font-semibold">{x.titulo}</p>
              <p className="text-white/80 text-sm leading-relaxed mt-1">{x.texto}</p>
            </div>
          ))}
          {elemental && (
            <div>
              <p className="text-purple-300 text-sm font-semibold">{elemental.titulo}</p>
              <p className="text-white/80 text-sm leading-relaxed mt-1">{elemental.texto}</p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Explicacion() {
  return (
    <section className={tarjeta}>
      <h2 className="text-white font-semibold">Cómo se calcula tu animal</h2>
      <p className="text-white/80 text-sm leading-relaxed">
        El zodiaco chino sigue el calendario lunar, no el 1 de enero. El año empieza con la segunda luna nueva después del solsticio de invierno (la tercera, si hay un mes intercalar), entre el 21 de enero y el 20 de febrero. Si naciste antes de esa fecha, tu animal es el del año anterior. Lo calculamos con las lunas nuevas reales, en hora de China, y coincide con las tablas del Observatorio de Hong Kong de 1900 a 2099.
      </p>
      <h2 className="text-white font-semibold mt-2">Animal y elemento</h2>
      <p className="text-white/80 text-sm leading-relaxed">
        Cada año combina un animal (el ciclo de 12) con un elemento: Madera, Fuego, Tierra, Metal o Agua, cada uno en versión yang o yin. El ciclo completo dura 60 años, por eso el Caballo de Fuego de 2026 no vuelve hasta 2086.
      </p>
      <h2 className="text-white font-semibold mt-2">La relación con el año</h2>
      <p className="text-white/80 text-sm leading-relaxed">
        En la tradición china, el animal del año se llama Tai Sui. Se compara con el animal de cada persona: hay parejas de armonía, triángulos de afinidad y también oposiciones, «daños», «castigos» y «rupturas». Los dos elementos se comparan con los ciclos de generación y de control. Son lecturas simbólicas para reflexionar y conversar, no un hecho comprobado ni una predicción.
      </p>
    </section>
  )
}

function CuadriculaAnimales({ actual }: { actual?: Animal }) {
  const navigate = useNavigate()
  return (
    <div className="grid grid-cols-3 gap-3">
      {ANIMALES.map((a, i) => (
        <button key={a} type="button" onClick={() => navigate(rutaDeAnimal(a))}
          className={`bg-[#0d0015] border rounded-2xl py-3 flex flex-col items-center gap-1 active:bg-white/10 ${a === actual ? 'border-purple-500/50' : 'border-white/15'}`}>
          <span className="text-3xl text-purple-300" aria-hidden="true" translate="no">{CARACTERES_ANIMAL[i]}</span>
          <span className="text-white text-sm">{a}</span>
        </button>
      ))}
    </div>
  )
}

// ── /horoscopo-chino ─────────────────────────────────────────

function Indice() {
  const navigate = useNavigate()
  const locale = localeActual()
  const hoy = useMemo(hoyIso, [])
  const [fecha, setFecha] = useState(() => {
    try { const g = leerFecha(localStorage.getItem('fechaNacimiento') ?? ''); return g && +g.slice(0, 4) >= ANIO_MIN && +g.slice(0, 4) <= ANIO_MAX ? g : '' } catch { return '' }
  })

  const valida = leerFecha(fecha)
  const fueraDeRango = !!valida && (+valida.slice(0, 4) < ANIO_MIN || +valida.slice(0, 4) > ANIO_MAX)
  const natal = useMemo(() => (valida && !fueraDeRango ? anioChinoDe(valida) : null), [valida, fueraDeRango])
  const persona: Persona | undefined = natal ? { indice: natal.indiceAnimal, elemento: natal.elemento } : undefined
  const antesDelAnio = !!natal && !!valida && +valida.slice(0, 4) !== natal.anio

  const actual = useMemo(() => anioChinoDe(hoy), [hoy])
  const siguiente = useMemo(() => anioChino(actual.anio + 1), [actual])
  // Fuera del JSX: el extractor de idiomas no mira dentro de atributos como `texto=`
  const textoCompartir = natal ? t('Mi animal en el horóscopo chino: {0} ({1}).', [traducir(natal.animal), traducir(natal.elemento)]) : ''

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Horóscopo chino" rutaAtras="/tradiciones" />

      <FotoTradicion foto="/fotos/horoscopo-chino.webp" />
      <div className="text-center">
        <h1 className="text-white font-bold text-2xl leading-snug">Horóscopo chino</h1>
        <p className="text-white/80 text-sm leading-relaxed mt-2">Tu animal según el año nuevo lunar real, y cómo se relaciona con el año chino en curso y con el que viene.</p>
      </div>

      <div className={tarjeta}>
        <label htmlFor="fecha-chino" className="text-purple-300 text-xs tracking-widest uppercase">Tu fecha de nacimiento</label>
        <input id="fecha-chino" type="date" value={fecha} min={`${ANIO_MIN}-01-01`} max={`${ANIO_MAX}-12-31`}
          onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
        {fueraDeRango && <p className="text-rose-300 text-sm" role="alert">El cálculo cubre de 1900 a 2099.</p>}
      </div>

      {natal && (
        <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 text-center">
          <p className="text-purple-300 text-xs tracking-widest uppercase">Tu animal</p>
          <p className="text-7xl text-purple-300 my-2" aria-hidden="true" translate="no">{CARACTERES_ANIMAL[natal.indiceAnimal]}</p>
          <p className="text-white text-3xl font-bold">{natal.animal}</p>
          <p className="mt-1"><span className="text-purple-300">{natal.elemento}</span> <span className="text-white/50">·</span> <span className="text-white/50">{polaridadTexto(natal)}</span></p>
          <p className="text-white/50 text-xs mt-3">{`Tu año chino va del ${fechaTexto(natal.inicio, locale)} al ${fechaTexto(natal.fin, locale)}`}</p>
          {antesDelAnio && (
            <p className="text-white/80 text-sm leading-relaxed mt-3">{`Naciste antes del año nuevo lunar de ${valida!.slice(0, 4)} (${fechaTexto(inicioAnioChino(+valida!.slice(0, 4)).fecha, locale)}), así que cuenta el año anterior.`}</p>
          )}
          <p className="text-white/80 text-sm leading-relaxed mt-3">{fichaDe(natal.animal).rasgos}</p>
          <button type="button" onClick={() => navigate(rutaDeAnimal(natal.animal))} className="text-purple-300 text-sm underline mt-3 py-1">Ver su ficha completa</button>
        </section>
      )}

      <TarjetaAnio label="Este año chino" anio={actual} persona={persona} />
      <TarjetaAnio label="El año que viene" anio={siguiente} persona={persona} />
      {!natal && <p className="text-white/50 text-xs text-center -mt-3">Escribe tu fecha de nacimiento para ver cómo se relaciona tu animal con estos años.</p>}

      {natal && (
        <Compartir
          titulo="Horóscopo chino"
          texto={textoCompartir}
          hashtags={['HoróscopoChino', 'Semitua', 'Astrología']}
        />
      )}

      <section>
        <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Los doce animales</h2>
        <CuadriculaAnimales />
      </section>

      <Explicacion />
    </div>
  )
}

// ── /horoscopo-chino/:animal ─────────────────────────────────

function Chips({ animales }: { animales: Animal[] }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap gap-2">
      {animales.map(a => (
        <button key={a} type="button" onClick={() => navigate(rutaDeAnimal(a))}
          className="px-4 py-2 rounded-full border border-white/15 text-white text-sm active:bg-white/10">
          <span className="text-purple-300 mr-1" aria-hidden="true" translate="no">{CARACTERES_ANIMAL[ANIMALES.indexOf(a)]}</span>{a}
        </button>
      ))}
    </div>
  )
}


function Ficha({ animal }: { animal: Animal }) {
  const navigate = useNavigate()
  const locale = localeActual()
  const hoy = useMemo(hoyIso, [])
  const actual = useMemo(() => anioChinoDe(hoy), [hoy])
  const siguiente = useMemo(() => anioChino(actual.anio + 1), [actual])
  const i = ANIMALES.indexOf(animal)
  const ficha = fichaDe(animal)
  const anios = useMemo(() => aniosDelAnimal(animal, 1960, 2043).map(anioChino), [animal])
  const lista = (tipo: Parameters<typeof animalesEnRelacion>[1]) => animalesEnRelacion(i, tipo).map(k => ANIMALES[k])

  return (
    <div className="flex flex-col gap-6">
      <CabeceraPagina titulo="Horóscopo chino" rutaAtras={RUTA_CHINO} />

      <div className="text-center">
        <p className="text-7xl text-purple-300" aria-hidden="true" translate="no">{ficha.caracter}</p>
        <h1 className="text-white font-bold text-3xl mt-2">{animal}</h1>
        <p className="text-white/50 text-sm mt-1">Zodiaco chino</p>
      </div>

      <section className={tarjeta}>
        <p className="text-white/80 text-sm leading-relaxed">{ficha.rasgos}</p>
      </section>

      <section className={tarjeta}>
        <h2 className="text-white font-semibold">Años de nacimiento</h2>
        <ul className="flex flex-col gap-2">
          {anios.map(a => (
            <li key={a.anio} className="border border-white/15 rounded-2xl px-4 py-3">
              <p className="text-sm"><span className="text-white font-semibold">{a.anio}</span> <span className="text-white/50">·</span> <span className="text-purple-300">{a.elemento}</span> <span className="text-white/50">·</span> <span className="text-white/50">{polaridadTexto(a)}</span></p>
              <p className="text-white/50 text-xs mt-1">{`${fechaTexto(a.inicio, locale, false)} – ${fechaTexto(a.fin, locale, false)}`}</p>
            </li>
          ))}
        </ul>
        <p className="text-white/50 text-xs leading-relaxed">Si naciste en enero o en febrero, mira las fechas: el año chino empieza con el año nuevo lunar.</p>
      </section>

      <section className={tarjeta}>
        <h2 className="text-white font-semibold">Afinidades</h2>
        {(['armonia-seis', 'armonia-tres'] as const).map(tipo => (
          <div key={tipo} className="flex flex-col gap-2">
            <p className="text-purple-300 text-sm">{ETIQUETA_AFINIDAD[tipo]}</p>
            <Chips animales={lista(tipo)} />
          </div>
        ))}
        <h2 className="text-white font-semibold mt-2">Tensiones</h2>
        {(['choque', 'dano', 'castigo', 'ruptura'] as const).map(tipo => {
          const animales = lista(tipo)
          return animales.length === 0 ? null : (
            <div key={tipo} className="flex flex-col gap-2">
              <p className="text-purple-300 text-sm">{ETIQUETA_TENSION[tipo]}</p>
              <Chips animales={animales} />
            </div>
          )
        })}
        <p className="text-white/50 text-xs leading-relaxed">Son relaciones simbólicas de la tradición: no dicen que dos personas vayan a llevarse bien o mal.</p>
      </section>

      <TarjetaAnio label="Este año chino" anio={actual} persona={{ indice: i }} titulo="Si este es tu animal" />
      <TarjetaAnio label="El año que viene" anio={siguiente} persona={{ indice: i }} titulo="Si este es tu animal" />

      <div className="flex gap-3">
        <button type="button" onClick={() => navigate(rutaDeAnimal(ANIMALES[(i + 11) % 12]))} aria-label="Animal anterior"
          className="flex-1 bg-[#0d0015] border border-white/15 rounded-2xl py-3 text-white text-sm active:bg-white/10">‹ {ANIMALES[(i + 11) % 12]}</button>
        <button type="button" onClick={() => navigate(rutaDeAnimal(ANIMALES[(i + 1) % 12]))} aria-label="Animal siguiente"
          className="flex-1 bg-[#0d0015] border border-white/15 rounded-2xl py-3 text-white text-sm active:bg-white/10">{ANIMALES[(i + 1) % 12]} ›</button>
      </div>

      <section>
        <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Los doce animales</h2>
        <CuadriculaAnimales actual={animal} />
      </section>

      <button type="button" onClick={() => navigate(RUTA_CHINO)}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full hover:opacity-90 transition">
        Calcular mi animal
      </button>

      <Explicacion />
    </div>
  )
}

// ── Ruta ─────────────────────────────────────────────────────

export default function HoroscopoChino() {
  const { animal: slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const animal = slug ? animalDeSlug(slug) : null

  useEffect(() => {
    if (slug && !animal) return
    registrarSeo(pathname, animal ? seoDeAnimal(animal) : SEO_INDICE_CHINO)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, animal])

  useEffect(() => {
    if (!userPlan.cargando && (!slug || animal)) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando, pathname])

  if (slug && !animal) return <NoEncontrada />
  return <PageLayout>{animal ? <Ficha animal={animal} /> : <Indice />}</PageLayout>
}
