// src/pages/Lilith.tsx
// ============================================================
// Semitua — Lilith (Luna Negra): media y verdadera, qué es, de dónde viene la figura y qué puede invitarte a pensar
// Todo se calcula en el navegador (src/lib/lilith.ts): sin IA, sin cupo y sin red. La fecha, la hora y el lugar no salen del
// dispositivo. Tres capas separadas: lo que se puede comprobar (astronomía), la historia con sus fuentes (antigua, medieval y moderna)
// y la reflexión («Puede invitarte a…»). Nunca predice.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import SelectorCiudad from '../components/SelectorCiudad'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics, registrarEvento } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { zonaValida, type Ciudad } from '../lib/ciudades'
import { calcularCarta, casaDe, type CartaCalculada } from '../lib/cartaNatalReal'
import FotoTradicion from '../components/FotoTradicion'
import {
  DIAS_POR_SIGNO, HITOS, INTRO_REFLEXION, NOTA_CALCULO, NOTA_FUENTES, NOTA_LILITH_ES_UN_PUNTO, NOTA_REFLEXION, OTROS_PUNTOS,
  REFLEXION_SIGNO, SIGNOS, TEXTO_CUAL_USAR, TEXTO_MEDIA, TEXTO_VERDADERA, posicionLilith, proximoCambioMedia, signosDudosos,
  type MetodoLilith, type PosicionLilith, type PuntoLilith,
} from '../lib/lilith'
import {
  CERTEZA_HITO, ERRORES_FRECUENTES, ETIQUETA_CERTEZA, EXPLICA_CERTEZA, FECHA_REVISION, GLOSARIO, NOTA_REVISION, REFLEXION_CASAS,
} from '../lib/lilithContenido'
import {
  Comparador, DetallesTecnicos, GuardarEnDiario, LecturaIA, LilithEnPareja, PanelAspectos, ProximosContactos, guardarMetodo, leerMetodo,
} from '../components/LilithExtras'

const HERRAMIENTA = 'lilith'
const CLAVE_DATOS = 'cartaNatalDatos' // la misma que la carta natal: se escribe la fecha una sola vez
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const enlace = `bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`
const titulo2 = 'text-purple-300 text-xs tracking-widest uppercase'

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const grados = (g: number) => `${Math.floor(g)}°${String(Math.floor((g - Math.floor(g)) * 60)).padStart(2, '0')}′`
const decimal = (n: number) => n.toLocaleString(localeActual(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const fechaLarga = (d: Date) => new Intl.DateTimeFormat(localeActual(), { dateStyle: 'long' }).format(d)

interface DatosGuardados { fecha?: string; hora?: string; sinHora?: boolean; ciudad?: Ciudad | null }

function leerGuardado(): DatosGuardados {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE_DATOS) ?? 'null') as DatosGuardados | null
    const c = g?.ciudad
    const ciudadOk = c && typeof c.nombre === 'string' && typeof c.pais === 'string' && Math.abs(c.latitud) <= 90 && Math.abs(c.longitud) <= 180 && zonaValida(c.zona)
    const fecha = g?.fecha && /^\d{4}-\d{2}-\d{2}$/.test(g.fecha) ? g.fecha : undefined
    return { fecha, hora: typeof g?.hora === 'string' ? g.hora : '', sinHora: !!g?.sinHora, ciudad: ciudadOk ? c : null }
  } catch {
    return {}
  }
}

function guardar(d: { fecha: string; hora: string; sinHora: boolean; ciudad: Ciudad | null }) {
  try { localStorage.setItem(CLAVE_DATOS, JSON.stringify({ ...d, manual: null })) } catch { /* sin almacenamiento: no pasa nada */ }
}

function zonaDelDispositivo(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}

// ── Piezas ───────────────────────────────────────────────────

function Posicion({ etiqueta, p, retro }: { etiqueta: string; p: PuntoLilith; retro?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <p className={titulo2}>{etiqueta}</p>
      <p className="text-white font-bold text-xl leading-tight">{p.signo}</p>
      <p className="text-white/50 text-xs tabular-nums">
        {grados(p.grados)}
        {retro && <span className="text-purple-300 ml-1.5" title="Retrógrado" aria-label="Retrógrado">℞</span>}
      </p>
    </div>
  )
}

interface Natal {
  fecha: string
  carta: CartaCalculada
  pos: PosicionLilith
  casaMedia: number | null
  casaVerdadera: number | null
  horaConocida: boolean
  dudosos: ReturnType<typeof signosDudosos> | null
  avisoHorario: CartaCalculada['avisoHorario']
}

function TextoCasa({ n }: { n: number }) {
  return <p className="text-white/80 text-sm leading-relaxed">{REFLEXION_CASAS[n - 1]}</p>
}

function LecturaSigno({ titulo, signo, casa }: { titulo: string; signo: (typeof SIGNOS)[number]; casa: number | null }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-white font-semibold text-sm">{titulo}</h3>
      <p className="text-white/80 text-sm leading-relaxed">{REFLEXION_SIGNO[signo]}</p>
      {casa && <TextoCasa n={casa} />}
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function Lilith() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [guardado] = useState(leerGuardado)
  const [fecha, setFecha] = useState(guardado.fecha ?? '')
  const [hora, setHora] = useState(guardado.hora ?? '')
  const [sinHora, setSinHora] = useState(!!guardado.sinHora)
  const [ciudad, setCiudad] = useState<Ciudad | null>(guardado.ciudad ?? null)
  const [natal, setNatal] = useState<Natal | null>(null)
  const [error, setError] = useState('')
  const [signoElegido, setSignoElegido] = useState<(typeof SIGNOS)[number] | null>(null)
  const [metodo, setMetodo] = useState<MetodoLilith>(leerMetodo)
  const cambiarMetodo = (m: MetodoLilith) => { setMetodo(m); guardarMetodo(m) }

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [])

  // Lilith de hoy: se calcula una vez al abrir la página.
  const hoy = useMemo(() => {
    const ahora = new Date()
    return { ahora, pos: posicionLilith(ahora), cambio: proximoCambioMedia(ahora) }
  }, [])

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const conHora = !sinHora && /^\d{2}:\d{2}$/.test(hora)
    if (!sinHora && !conHora) return setError('Escribe la hora o marca que no la sabes.')
    if (conHora && !ciudad) return setError('Elige la ciudad de nacimiento para calcular la casa.')
    try {
      const carta = calcularCarta({
        fecha, hora: conHora ? hora : null,
        zona: ciudad?.zona ?? zonaDelDispositivo(), latitud: ciudad?.latitud ?? 0, longitud: ciudad?.longitud ?? 0,
      })
      const pos = posicionLilith(carta.instante)
      guardar({ fecha, hora, sinHora, ciudad })
      setNatal({
        fecha,
        carta,
        pos,
        casaMedia: carta.casas ? casaDe(pos.media.longitud, carta.casas) : null,
        casaVerdadera: carta.casas ? casaDe(pos.verdadera.longitud, carta.casas) : null,
        horaConocida: carta.horaConocida,
        dudosos: carta.horaConocida ? null : signosDudosos(carta.instante),
        avisoHorario: carta.avisoHorario,
      })
      setSignoElegido(pos.media.signo)
      // Solo se anota que se calculó y si hubo hora (nunca la fecha, el lugar ni el resultado)
      void registrarEvento({ evento: 'lilith_calculada', detalle: carta.horaConocida ? 'con_hora' : 'sin_hora', herramienta: HERRAMIENTA })
      setTimeout(() => document.getElementById('resultado-lilith')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    } catch (err) {
      console.error('[Lilith]', err)
      setError('No pudimos calcular esa fecha. Revisa la fecha, la hora y el lugar.')
    }
  }

  const textoCompartir = natal
    ? t('Lilith media en {0} y Lilith verdadera en {1}', [traducir(natal.pos.media.signo), traducir(natal.pos.verdadera.signo)])
    : ''

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Lilith" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/lilith.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Lilith, la Luna Negra</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Qué es de verdad ese punto de tu carta, en qué se diferencian la Lilith media y la verdadera, de dónde viene la figura y qué puede invitarte a pensar.
          </p>
        </div>

        {/* ── Lilith hoy ── */}
        <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-4`} aria-labelledby="lilith-hoy">
          <h2 id="lilith-hoy" className={titulo2}>Lilith hoy</h2>
          <div className="grid grid-cols-2 gap-4">
            <Posicion etiqueta="Lilith media" p={hoy.pos.media} />
            <Posicion etiqueta="Lilith verdadera (osculante)" p={hoy.pos.verdadera} retro={hoy.pos.verdaderaRetrograda} />
          </div>
          <p className="text-white/50 text-xs leading-relaxed">
            {hoy.pos.mismoSigno
              ? 'Hoy las dos están en el mismo signo.'
              : hoy.pos.diferencia > 0
                ? t('Hoy están en signos distintos: la verdadera va {0}° por delante de la media.', [decimal(Math.abs(hoy.pos.diferencia))])
                : t('Hoy están en signos distintos: la verdadera va {0}° por detrás de la media.', [decimal(Math.abs(hoy.pos.diferencia))])}
          </p>
          <p className="text-white/50 text-xs leading-relaxed">
            {t('La Lilith media entrará en {0} el {1}.', [traducir(hoy.cambio.signo), fechaLarga(hoy.cambio.fecha)])}
          </p>
          <DetallesTecnicos fecha={hoy.ahora} sistemaCasas={null} titulo="Detalles técnicos de hoy" />
          <Link to="/calendario-astral" className="text-purple-300 text-xs underline underline-offset-2">Ver los cambios de signo de Lilith en el calendario astral</Link>
        </section>

        {/* ── Tu Lilith ── */}
        <section className="flex flex-col gap-4" aria-labelledby="tu-lilith">
          <h2 id="tu-lilith" className={titulo2}>Tu Lilith natal</h2>
          <div className={`${card} p-4 flex flex-col gap-4`}>
            <label className="flex flex-col gap-1.5">
              <span className={titulo2}>Fecha de nacimiento</span>
              <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className={titulo2}>Hora de nacimiento</span>
              <input type="time" value={hora} disabled={sinHora} onChange={e => setHora(e.target.value)} className={`${campo} disabled:opacity-40`} style={{ colorScheme: 'dark' }} aria-label="Hora de nacimiento" />
              <label className="flex items-center gap-2 text-white text-sm py-1">
                <input type="checkbox" checked={sinHora} onChange={e => setSinHora(e.target.checked)} className="w-5 h-5 accent-purple-600" />
                No sé mi hora de nacimiento
              </label>
              {sinHora && <p className="text-white/50 text-xs leading-relaxed">Sin hora no hay casa, y la Lilith verdadera puede caer en dos signos ese día.</p>}
            </div>

            {!sinHora && (
              <div className="flex flex-col gap-1.5">
                <span className={titulo2}>Lugar de nacimiento</span>
                <SelectorCiudad lugar={ciudad} onElegir={setCiudad} />
              </div>
            )}
          </div>

          {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}
          <button onClick={calcular} className={botonPrincipal}>Calcular mi Lilith</button>
          <p className="text-white/50 text-xs text-center leading-relaxed">
            El cálculo se hace en tu dispositivo: tu fecha, hora y lugar no se envían a ningún sitio. Se guardan solo en este navegador para que no tengas que repetirlos.
          </p>
        </section>

        {natal && (
          <section id="resultado-lilith" className="flex flex-col gap-4 scroll-mt-4" aria-label="Tu Lilith">
            {natal.avisoHorario && (
              <div className={`${card} p-3 border-amber-400/40`}>
                <p className="text-amber-300 text-xs leading-relaxed">
                  {natal.avisoHorario === 'ambigua'
                    ? 'Esa hora local se repitió el día del cambio de horario. Hemos usado la primera: si fue la segunda, la casa puede cambiar.'
                    : 'Esa hora local no existió el día del cambio de horario. La hemos corregido como hizo el reloj.'}
                </p>
              </div>
            )}

            <article className={`${card} border-purple-500/50 p-5 flex flex-col gap-4`}>
              <div className="grid grid-cols-2 gap-4">
                <Posicion etiqueta="Lilith media" p={natal.pos.media} />
                <Posicion etiqueta="Lilith verdadera (osculante)" p={natal.pos.verdadera} retro={natal.pos.verdaderaRetrograda} />
              </div>
              {natal.horaConocida && (
                <div className="grid grid-cols-2 gap-4">
                  <p className="text-white/80 text-sm">{natal.casaMedia ? t('Casa {0} de tu carta natal', [String(natal.casaMedia)]) : ''}</p>
                  <p className="text-white/80 text-sm">{natal.casaVerdadera ? t('Casa {0} de tu carta natal', [String(natal.casaVerdadera)]) : ''}</p>
                </div>
              )}
              <p className="text-white/50 text-xs leading-relaxed">
                {natal.pos.mismoSigno
                  ? 'En tu carta las dos caen en el mismo signo.'
                  : natal.pos.diferencia > 0
                    ? t('En tu carta caen en signos distintos: la verdadera va {0}° por delante de la media.', [decimal(Math.abs(natal.pos.diferencia))])
                    : t('En tu carta caen en signos distintos: la verdadera va {0}° por detrás de la media.', [decimal(Math.abs(natal.pos.diferencia))])}
              </p>
              {natal.dudosos && (natal.dudosos.media || natal.dudosos.verdadera) && (
                <p className="text-amber-300 text-xs leading-relaxed">
                  {natal.dudosos.verdadera && !natal.dudosos.media
                    ? t('Sin la hora exacta, tu Lilith verdadera pudo estar en {0} o en {1} ese día. La media no cambia de signo.', [traducir(natal.dudosos.verdadera[0]), traducir(natal.dudosos.verdadera[1])])
                    : 'Sin la hora exacta, el signo de tu Lilith puede ser otro ese día. Si la sabes, añádela y vuelve a calcular.'}
                </p>
              )}
            </article>

            <article className={`${card} p-5 flex flex-col gap-5`}>
              <LecturaSigno titulo={t('Lilith media en {0}', [traducir(natal.pos.media.signo)])} signo={natal.pos.media.signo} casa={natal.casaMedia} />
              {!natal.pos.mismoSigno && (
                <div className="border-t border-white/15 pt-5">
                  <LecturaSigno titulo={t('Lilith verdadera en {0}', [traducir(natal.pos.verdadera.signo)])} signo={natal.pos.verdadera.signo} casa={natal.casaVerdadera} />
                </div>
              )}
              <p className="text-white/50 text-xs leading-relaxed">{NOTA_REFLEXION}</p>
            </article>

            <Comparador pos={natal.pos} casas={natal.carta.casas} casaMedia={natal.casaMedia} casaVerdadera={natal.casaVerdadera} />
            <PanelAspectos carta={natal.carta} metodo={metodo} onMetodo={cambiarMetodo} />
            <ProximosContactos carta={natal.carta} />
            <DetallesTecnicos fecha={natal.carta.instante} sistemaCasas={natal.carta.sistemaCasas} />

            <LecturaIA
              carta={natal.carta} pos={natal.pos} metodo={metodo} casa={metodo === 'media' ? natal.casaMedia : natal.casaVerdadera}
              userId={userPlan.userId} analytics={analytics}
            />

            <GuardarEnDiario texto={metodo === 'media'
              ? `${t('Lilith media en {0}', [traducir(natal.pos.media.signo)])}. ${traducir(REFLEXION_SIGNO[natal.pos.media.signo])}`
              : `${t('Lilith verdadera en {0}', [traducir(natal.pos.verdadera.signo)])}. ${traducir(REFLEXION_SIGNO[natal.pos.verdadera.signo])}`} />

            {textoCompartir && <Compartir titulo="Mi Lilith" texto={textoCompartir} hashtags={['Semitua', 'Astrologia']} />}
            <LilithEnPareja carta={natal.carta} metodo={metodo} />
            <Link to="/carta-natal" className={`${enlace} py-4 text-sm`}>Ver mi carta natal completa</Link>
          </section>
        )}

        {/* ── Qué es y qué no es ── */}
        <section className="flex flex-col gap-3" aria-labelledby="que-es">
          <h2 id="que-es" className={titulo2}>Lo que se puede comprobar</h2>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            <h3 className="text-white font-semibold text-base">Un punto, no un cuerpo</h3>
            <p className="text-white/80 text-sm leading-relaxed">{NOTA_LILITH_ES_UN_PUNTO}</p>
          </div>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            <h3 className="text-white font-semibold text-base">Lilith media</h3>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_MEDIA}</p>
            <p className="text-white/50 text-xs tabular-nums">
              {t('Unos {0} días por signo.', [String(Math.round(DIAS_POR_SIGNO))])}
            </p>
          </div>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            <h3 className="text-white font-semibold text-base">Lilith verdadera (osculante)</h3>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_VERDADERA}</p>
          </div>
          <div className={`${card} p-5 flex flex-col gap-3`}>
            <h3 className="text-white font-semibold text-base">¿Cuál usar?</h3>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTO_CUAL_USAR}</p>
          </div>

          <h3 className={`${titulo2} mt-2`}>Otros puntos con el mismo nombre</h3>
          {OTROS_PUNTOS.map(o => (
            <div key={o.nombre} className={`${card} p-5 flex flex-col gap-2`}>
              <h4 className="text-white font-semibold text-sm">{o.nombre}</h4>
              <p className="text-white/80 text-sm leading-relaxed">{o.texto}</p>
            </div>
          ))}
          <p className="text-white/50 text-xs leading-relaxed">{NOTA_CALCULO}</p>
        </section>

        {/* ── Historia con fuentes ── */}
        <section className="flex flex-col gap-3" aria-labelledby="historia">
          <h2 id="historia" className={titulo2}>La figura, con sus fuentes</h2>
          {HITOS.map(h => (
            <article key={h.id} className={`${card} p-5 flex flex-col gap-3`}>
              <span className="self-start rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-purple-300">{h.epoca}</span>
              <h3 className="text-white font-semibold text-base leading-snug">{h.titulo}</h3>
              <p className="text-white/80 text-sm leading-relaxed">{h.texto}</p>
              <p className="text-white/50 text-xs leading-relaxed"><span className="text-purple-300">Fuente</span> · <span>{h.fuente}</span></p>
              <p className="text-white/50 text-xs leading-relaxed"><span className="text-white">{ETIQUETA_CERTEZA[CERTEZA_HITO[h.id]]}</span> · <span>{EXPLICA_CERTEZA[CERTEZA_HITO[h.id]]}</span></p>
            </article>
          ))}
          <p className="text-white/50 text-xs leading-relaxed">{NOTA_FUENTES}</p>
          <p className="text-white/50 text-xs leading-relaxed">{t(NOTA_REVISION, [fechaLarga(new Date(`${FECHA_REVISION}T12:00:00`))])}</p>
        </section>

        {/* ── Mitos y errores frecuentes ── */}
        <section className="flex flex-col gap-3" aria-labelledby="errores">
          <h2 id="errores" className={titulo2}>Mitos y errores frecuentes</h2>
          {ERRORES_FRECUENTES.map(e => (
            <article key={e.creencia} className={`${card} p-5 flex flex-col gap-2`}>
              <h3 className="text-white font-semibold text-sm leading-snug">{e.creencia}</h3>
              <p className="text-white/80 text-sm leading-relaxed">{e.realidad}</p>
            </article>
          ))}
        </section>

        {/* ── Glosario ── */}
        <section className="flex flex-col gap-3" aria-labelledby="glosario">
          <h2 id="glosario" className={titulo2}>Glosario</h2>
          <dl className={`${card} p-5 flex flex-col gap-4`}>
            {GLOSARIO.map(g => (
              <div key={g.termino} className="flex flex-col gap-1">
                <dt className="text-white font-semibold text-sm">{g.termino}</dt>
                <dd className="text-white/80 text-sm leading-relaxed">{g.definicion}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── Reflexión ── */}
        <section className="flex flex-col gap-3" aria-labelledby="reflexion">
          <h2 id="reflexion" className={titulo2}>Como símbolo para reflexionar</h2>
          <div className={`${card} p-5 flex flex-col gap-4`}>
            <p className="text-white/80 text-sm leading-relaxed">{INTRO_REFLEXION}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Elige un signo">
              {SIGNOS.map(s => (
                <button key={s} type="button" aria-pressed={signoElegido === s} onClick={() => setSignoElegido(signoElegido === s ? null : s)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${signoElegido === s ? 'border-purple-500/50 text-white bg-purple-600/30' : 'border-white/15 text-white/50 hover:text-white'} ${FOCO}`}>{s}</button>
              ))}
            </div>
            {signoElegido && <p className="text-white/80 text-sm leading-relaxed" aria-live="polite">{REFLEXION_SIGNO[signoElegido]}</p>}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={titulo2}>Sigue explorando</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/carta-natal" className={enlace}>Carta natal</Link>
            <Link to="/calendario-lunar" className={enlace}>Calendario lunar</Link>
            <Link to="/mitologias" className={enlace}>Atlas de mitologías</Link>
            <Link to="/tus-tres-grandes" className={enlace}>Tus Tres Grandes</Link>
          </div>
        </section>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
