// src/components/LilithExtras.tsx
// ============================================================
// Semitua — Piezas de /lilith: comparador con rueda, aspectos de Lilith, próximos contactos, detalles técnicos, Lilith en pareja,
// guardar en el diario y lectura opcional con IA.
// Todo lo calculado sale de `lib/lilith.ts` y se hace en el navegador. Lo que se escribe (fecha, hora y lugar) no sale del
// dispositivo; la lectura con IA es opcional, recibe solo posiciones ya calculadas y no usa caché.
// ============================================================

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import RuedaLilith from './RuedaLilith'
import SelectorCiudad from './SelectorCiudad'
import CargandoLectura from './CargandoLectura'
import AvisoFalloIA from './AvisoFalloIA'
import DisclaimerIA from './DisclaimerIA'
import Valoracion from './Valoracion'
import Compartir from './Compartir'
import TextoIA, { limpiarMarkdown } from './TextoIA'
import { localeActual, t, traducir } from '../i18n/motor'
import { zonaValida, type Ciudad } from '../lib/ciudades'
import { calcularCarta, type CartaCalculada } from '../lib/cartaNatalReal'
import { llamarGemini, sePuedeReintentar } from '../lib/gemini'
import { guardarLectura } from '../hooks/useHistorial'
import { guardarEntrada } from '../lib/motores/diario'
import {
  TIPOS_ASPECTO_LILITH, VERSION_EFEMERIDES, aGms, aspectosDeLilith, longitudDe, posicionLilith, proximosContactosMedia, velocidadLilith,
  type AspectoLilith, type MetodoLilith, type ObjetivoAspecto, type PosicionLilith,
} from '../lib/lilith'
import { LECTURA_ASPECTO, TEMA_OBJETIVO, TEXTO_PESOS } from '../lib/lilithContenido'

export const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
export const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
export const titulo2 = 'text-purple-300 text-xs tracking-widest uppercase'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = `w-full bg-[#0d0015] border border-white/15 text-white text-sm font-medium py-3.5 rounded-full transition hover:border-purple-500/50 ${FOCO}`

export const ETIQUETA_METODO: Record<MetodoLilith, string> = {
  media: 'Lilith media',
  verdadera: 'Lilith verdadera (osculante)',
}

const fechaLarga = (d: Date) => new Intl.DateTimeFormat(localeActual(), { dateStyle: 'long' }).format(d)
const decimal = (n: number, d = 1) => n.toLocaleString(localeActual(), { minimumFractionDigits: d, maximumFractionDigits: d })
const gradosMin = (g: number) => `${Math.floor(g)}°${String(Math.floor((g - Math.floor(g)) * 60)).padStart(2, '0')}′`

export const CLAVE_METODO = 'semitua_lilith_metodo'
export function leerMetodo(): MetodoLilith {
  try { return localStorage.getItem(CLAVE_METODO) === 'verdadera' ? 'verdadera' : 'media' } catch { return 'media' }
}
export function guardarMetodo(m: MetodoLilith) {
  try { localStorage.setItem(CLAVE_METODO, m) } catch { /* sin almacenamiento: no pasa nada */ }
}

/** Puntos de la carta con los que Lilith puede hacer aspecto: los diez astros, el Nodo Norte y, con hora, el Ascendente y el Medio Cielo. */
export function objetivosDe(carta: CartaCalculada): ObjetivoAspecto[] {
  const lista: ObjetivoAspecto[] = carta.puntos.map(p => ({ id: p.id as string, longitud: p.longitud }))
  if (carta.ascendente) lista.push({ id: 'Ascendente', longitud: carta.ascendente.longitud })
  if (carta.medioCielo) lista.push({ id: 'Medio Cielo', longitud: carta.medioCielo.longitud })
  return lista
}

const nombreAspecto = (id: string) => TIPOS_ASPECTO_LILITH.find(a => a.id === id)

// ── Selector de método ───────────────────────────────────────

export function SelectorMetodo({ metodo, onCambiar }: { metodo: MetodoLilith; onCambiar: (m: MetodoLilith) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Método de cálculo">
      {(['media', 'verdadera'] as const).map(m => (
        <button key={m} type="button" aria-pressed={metodo === m} onClick={() => onCambiar(m)}
          className={`rounded-full border px-3.5 py-2 text-xs transition ${metodo === m ? 'border-purple-500/50 text-white bg-purple-600/30' : 'border-white/15 text-white/50 hover:text-white'} ${FOCO}`}>
          {ETIQUETA_METODO[m]}
        </button>
      ))}
    </div>
  )
}

// ── Comparador con rueda ─────────────────────────────────────

export function Comparador({ pos, casas, casaMedia, casaVerdadera }: { pos: PosicionLilith; casas: number[] | null; casaMedia: number | null; casaVerdadera: number | null }) {
  const descripcion = t('Rueda del zodiaco: la Lilith media está en {0} a {1}° y la Lilith verdadera en {2} a {3}°.', [
    traducir(pos.media.signo), String(Math.floor(pos.media.grados)), traducir(pos.verdadera.signo), String(Math.floor(pos.verdadera.grados)),
  ])
  return (
    <article className={`${card} p-5 flex flex-col gap-4`}>
      <h3 className={titulo2}>Comparar las dos</h3>
      <RuedaLilith media={pos.media.longitud} verdadera={pos.verdadera.longitud} casas={casas} descripcion={descripcion} />
      <ul className="grid grid-cols-2 gap-3 text-xs">
        <li className="flex items-center gap-2 text-white/80"><span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: '#C8980A' }} aria-hidden="true" /> <span>Lilith media</span></li>
        <li className="flex items-center gap-2 text-white/80"><span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: '#a855f7' }} aria-hidden="true" /> <span>Lilith verdadera (osculante)</span></li>
      </ul>
      <dl className="grid grid-cols-[auto_1fr_1fr] gap-x-4 gap-y-2 text-sm items-baseline">
        <dt className="text-white/50 text-xs" />
        <dd className="text-purple-300 text-xs">Lilith media</dd>
        <dd className="text-purple-300 text-xs">Lilith verdadera (osculante)</dd>
        <dt className="text-white/50 text-xs">Signo</dt>
        <dd className="text-white">{pos.media.signo}</dd>
        <dd className="text-white">{pos.verdadera.signo}</dd>
        {casaMedia && casaVerdadera && (
          <>
            <dt className="text-white/50 text-xs">Casa</dt>
            <dd className="text-white">{casaMedia}</dd>
            <dd className="text-white">{casaVerdadera}</dd>
          </>
        )}
      </dl>
      <p className="text-white/50 text-xs leading-relaxed">
        {pos.mismoSigno
          ? 'Las dos caen en el mismo signo.'
          : t('Las separan {0}°: caen en signos distintos.', [decimal(Math.abs(pos.diferencia))])}
        {casaMedia && casaVerdadera && casaMedia !== casaVerdadera ? ` ${t('Y también en casas distintas.')}` : ''}
      </p>
    </article>
  )
}

// ── Aspectos de Lilith ───────────────────────────────────────

export function PanelAspectos({ carta, metodo, onMetodo }: { carta: CartaCalculada; metodo: MetodoLilith; onMetodo: (m: MetodoLilith) => void }) {
  const [avanzado, setAvanzado] = useState(false)
  const aspectos = useMemo(() => aspectosDeLilith(metodo, carta.instante, objetivosDe(carta), avanzado), [carta, metodo, avanzado])
  return (
    <article className={`${card} p-5 flex flex-col gap-4`}>
      <h3 className={titulo2}>Aspectos de tu Lilith</h3>
      <SelectorMetodo metodo={metodo} onCambiar={onMetodo} />
      <label className="flex items-center gap-2 text-white text-sm py-1">
        <input type="checkbox" checked={avanzado} onChange={e => setAvanzado(e.target.checked)} className="w-5 h-5 accent-purple-600" />
        Mostrar también los aspectos menores
      </label>
      {aspectos.length === 0 ? (
        <p className="text-white/80 text-sm leading-relaxed">Con este método, tu Lilith no hace ningún aspecto cerrado. No es un fallo: muchos puntos no tienen ninguno.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {aspectos.map(a => <FilaAspecto key={`${a.objetivo}-${a.tipo}`} a={a} />)}
        </ul>
      )}
      <p className="text-white/50 text-xs leading-relaxed">
        Los orbes de Lilith son más estrechos que los de la carta natal: 3° en los aspectos mayores, 2° en el sextil y un grado más con el Sol y la Luna. Los menores se limitan a 1,5° (2° el quincuncio). El Ascendente y el Medio Cielo solo salen si diste la hora.
      </p>
      <p className="text-white/50 text-xs leading-relaxed">{TEXTO_PESOS}</p>
    </article>
  )
}

function FilaAspecto({ a }: { a: AspectoLilith }) {
  const tipo = nombreAspecto(a.tipo)
  if (!tipo) return null
  return (
    <li className="flex flex-col gap-1.5 border-t border-white/15 pt-3 first:border-t-0 first:pt-0">
      <p className="text-white text-sm font-semibold flex flex-wrap items-center gap-x-2">
        <span aria-hidden="true">{tipo.simbolo}︎</span>
        <span>{tipo.nombre}</span>
        <span className="text-white/50 font-normal">·</span>
        <span>{a.objetivo}</span>
      </p>
      <p className="text-white/50 text-xs tabular-nums">
        {t('Orbe de {0}', [gradosMin(a.orbe)])}
        {a.aplicante === true && <span className="ml-2 text-purple-300">Se acerca a lo exacto</span>}
        {a.aplicante === false && <span className="ml-2 text-purple-300">Se aleja de lo exacto</span>}
      </p>
      <p className="text-white/80 text-sm leading-relaxed">{LECTURA_ASPECTO[a.tipo]}</p>
      {TEMA_OBJETIVO[a.objetivo] && <p className="text-white/50 text-xs leading-relaxed">{TEMA_OBJETIVO[a.objetivo]}</p>}
    </li>
  )
}

// ── Próximos contactos de la Lilith media ────────────────────

export function ProximosContactos({ carta }: { carta: CartaCalculada }) {
  const contactos = useMemo(() => proximosContactosMedia(new Date(), objetivosDe(carta), 12).slice(0, 8), [carta])
  return (
    <article className={`${card} p-5 flex flex-col gap-3`}>
      <h3 className={titulo2}>Próximos contactos de tu Lilith media</h3>
      <p className="text-white/50 text-xs leading-relaxed">
        La Lilith media avanza casi a ritmo constante, así que sus contactos exactos con los puntos de tu carta natal se pueden calcular con antelación. La verdadera oscila y no se incluye aquí.
      </p>
      {contactos.length === 0 ? (
        <p className="text-white/80 text-sm leading-relaxed">En los próximos doce meses no hay ningún contacto exacto con los puntos de tu carta.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {contactos.map(c => {
            const tipo = nombreAspecto(c.tipo)
            return (
              <li key={`${c.objetivo}-${c.tipo}-${+c.fecha}`} className="flex items-baseline gap-3 border-t border-white/15 pt-3 first:border-t-0 first:pt-0">
                <span className="text-white/50 text-xs tabular-nums shrink-0 w-28">{fechaLarga(c.fecha)}</span>
                <span className="text-white text-sm flex flex-wrap items-center gap-x-2">
                  <span aria-hidden="true">{tipo?.simbolo}︎</span>
                  <span>{tipo?.nombre}</span>
                  <span className="text-white/50">·</span>
                  <span>{c.objetivo}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-white/50 text-xs leading-relaxed">Son fechas de referencia para observar, no anuncios de que vaya a pasar algo.</p>
    </article>
  )
}

// ── Detalles técnicos ────────────────────────────────────────

export function DetallesTecnicos({ fecha, sistemaCasas, titulo = 'Detalles técnicos' }: { fecha: Date; sistemaCasas: CartaCalculada['sistemaCasas']; titulo?: string }) {
  const filas = useMemo(() => {
    const p = posicionLilith(fecha)
    return (['media', 'verdadera'] as const).map(m => {
      const lon = longitudDe(m, fecha)
      const v = velocidadLilith(m, fecha)
      const g = aGms(lon)
      return { m, lon, g, v, retro: v < 0, p: p[m] }
    })
  }, [fecha])
  const utc = new Intl.DateTimeFormat(localeActual(), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(fecha)
  return (
    <details className={`${card} p-5`}>
      <summary className={`cursor-pointer text-white text-sm font-semibold ${FOCO}`}>{titulo}</summary>
      <div className="flex flex-col gap-4 mt-4">
        {filas.map(f => (
          <dl key={f.m} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
            <dt className="col-span-2 text-purple-300 text-xs tracking-widest uppercase mb-1">{ETIQUETA_METODO[f.m]}</dt>
            <dt className="text-white/50 text-xs">Longitud eclíptica</dt>
            <dd className="text-white tabular-nums text-right">{`${f.g.g}° ${String(f.g.m).padStart(2, '0')}′ ${String(f.g.s).padStart(2, '0')}″`} <span className="text-white/50">({decimal(f.lon, 4)}°)</span></dd>
            <dt className="text-white/50 text-xs">Dentro del signo</dt>
            <dd className="text-white tabular-nums text-right">{traducir(f.p.signo)} {gradosMin(f.p.grados)}</dd>
            <dt className="text-white/50 text-xs">Velocidad</dt>
            <dd className="text-white tabular-nums text-right">{t('{0}° por día', [decimal(f.v, 3)])}</dd>
            <dt className="text-white/50 text-xs">Dirección</dt>
            <dd className="text-white text-right">{f.retro ? 'Hacia atrás' : 'Hacia delante'}</dd>
          </dl>
        ))}
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm border-t border-white/15 pt-4">
          <dt className="text-white/50 text-xs">Instante calculado (UTC)</dt>
          <dd className="text-white tabular-nums text-right">{utc}</dd>
          <dt className="text-white/50 text-xs">Zodiaco</dt>
          <dd className="text-white text-right">Trópico</dd>
          <dt className="text-white/50 text-xs">Casas</dt>
          <dd className="text-white text-right">{sistemaCasas ? traducir(sistemaCasas) : 'Sin hora, sin casas'}</dd>
          <dt className="text-white/50 text-xs">Efemérides</dt>
          <dd className="text-white text-right">{VERSION_EFEMERIDES}</dd>
        </dl>
        <p className="text-white/50 text-xs leading-relaxed">
          La media usa la fórmula de Meeus (perigeo medio más 180°). La verdadera (osculante) sale del vector de estado de la Luna: la dirección opuesta a su vector de excentricidad. La velocidad de la verdadera es la derivada centrada de ±6 horas.
        </p>
      </div>
    </details>
  )
}

// ── Guardar en el diario ─────────────────────────────────────

export function GuardarEnDiario({ texto }: { texto: string }) {
  const [guardado, setGuardado] = useState(false)
  const guardar = () => {
    try {
      guardarEntrada({ id: String(Date.now()), fecha: new Date().toISOString(), tipo: 'libre', contenido: `Lilith · ${texto}` })
      setGuardado(true)
    } catch { /* sin almacenamiento: no se guarda */ }
  }
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={guardar} disabled={guardado} className={`${botonSecundario} disabled:opacity-50`}>
        {guardado ? 'Guardado en tu diario' : 'Guardar esta reflexión en mi diario'}
      </button>
      <p className="text-white/50 text-xs text-center leading-relaxed" aria-live="polite">
        Se guarda solo en este dispositivo, en tu diario espiritual, sin tu fecha, hora ni lugar de nacimiento.
      </p>
      {guardado && <Link to="/diario" className="text-purple-300 text-xs underline underline-offset-2 text-center">Abrir mi diario espiritual</Link>}
    </div>
  )
}

// ── Lilith en pareja ─────────────────────────────────────────

interface ResultadoPareja {
  otra: CartaCalculada
  pos: PosicionLilith
  deTuLilith: AspectoLilith[]
  deSuLilith: AspectoLilith[]
  horaConocida: boolean
}

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function LilithEnPareja({ carta, metodo }: { carta: CartaCalculada; metodo: MetodoLilith }) {
  const [fecha, setFecha] = useState('')
  const [hora, setHora] = useState('')
  const [sinHora, setSinHora] = useState(true)
  const [ciudad, setCiudad] = useState<Ciudad | null>(null)
  const [error, setError] = useState('')
  const [res, setRes] = useState<ResultadoPareja | null>(null)

  // Nada se guarda: ni el formulario ni el resultado salen de esta pantalla
  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe la fecha de nacimiento de la otra persona.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const conHora = !sinHora && /^\d{2}:\d{2}$/.test(hora)
    if (!sinHora && !conHora) return setError('Escribe la hora o marca que no la sabes.')
    if (conHora && !ciudad) return setError('Elige la ciudad de nacimiento para calcular la casa.')
    try {
      const zona = ciudad && zonaValida(ciudad.zona) ? ciudad.zona : 'UTC'
      const otra = calcularCarta({ fecha, hora: conHora ? hora : null, zona, latitud: ciudad?.latitud ?? 0, longitud: ciudad?.longitud ?? 0 })
      const pos = posicionLilith(otra.instante)
      // Los aspectos se miden con los DOS cielos en el mismo método: cada Lilith contra los puntos de la otra carta
      // «Aplicante» no tiene sentido entre dos cartas de fechas distintas: se descarta
      const sinAngulos = (c: CartaCalculada) => objetivosDe(c).filter(o => o.id !== 'Ascendente' && o.id !== 'Medio Cielo')
      const sinAplicante = (l: AspectoLilith[]) => l.map(a => ({ ...a, aplicante: null }))
      const deTuLilith = sinAplicante(aspectosDeLilith(metodo, carta.instante, sinAngulos(otra), false))
      const deSuLilith = sinAplicante(aspectosDeLilith(metodo, otra.instante, sinAngulos(carta), false))
      setRes({ otra, pos, deTuLilith, deSuLilith, horaConocida: otra.horaConocida })
    } catch (err) {
      console.error('[Lilith pareja]', err)
      setError('No pudimos calcular esa fecha. Revisa la fecha, la hora y el lugar.')
    }
  }

  return (
    <details className={`${card} p-5`}>
      <summary className={`cursor-pointer text-white text-sm font-semibold ${FOCO}`}>Lilith en pareja</summary>
      <div className="flex flex-col gap-4 mt-4">
        <p className="text-white/80 text-sm leading-relaxed">
          Compara tu Lilith con los puntos de otra persona, y la suya con los tuyos. Es un ejercicio para conversar, no una medida de compatibilidad ni una predicción sobre la relación.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className={titulo2}>Fecha de nacimiento de la otra persona</span>
          <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className={titulo2}>Hora de nacimiento de la otra persona</span>
          <input type="time" value={hora} disabled={sinHora} onChange={e => setHora(e.target.value)} className={`${campo} disabled:opacity-40`} style={{ colorScheme: 'dark' }} aria-label="Hora de nacimiento de la otra persona" />
          <label className="flex items-center gap-2 text-white text-sm py-1">
            <input type="checkbox" checked={sinHora} onChange={e => setSinHora(e.target.checked)} className="w-5 h-5 accent-purple-600" />
            No sé su hora de nacimiento
          </label>
        </div>
        {!sinHora && (
          <div className="flex flex-col gap-1.5">
            <span className={titulo2}>Lugar de nacimiento de la otra persona</span>
            <SelectorCiudad lugar={ciudad} onElegir={setCiudad} />
          </div>
        )}
        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}
        <button type="button" onClick={calcular} className={botonPrincipal}>Comparar nuestras Lilith</button>
        <p className="text-white/50 text-xs text-center leading-relaxed">No se guarda nada de la otra persona: los datos se quedan en esta pantalla mientras no la cierres.</p>

        {res && (
          <div className="flex flex-col gap-4 border-t border-white/15 pt-4" aria-live="polite">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <p className={titulo2}>Lilith media</p>
                <p className="text-white font-bold text-lg">{res.pos.media.signo}</p>
                <p className="text-white/50 text-xs tabular-nums">{gradosMin(res.pos.media.grados)}</p>
              </div>
              <div className="flex flex-col gap-1">
                <p className={titulo2}>Lilith verdadera (osculante)</p>
                <p className="text-white font-bold text-lg">{res.pos.verdadera.signo}</p>
                <p className="text-white/50 text-xs tabular-nums">{gradosMin(res.pos.verdadera.grados)}</p>
              </div>
            </div>
            <p className="text-white/50 text-xs leading-relaxed">{t('Método de los aspectos: {0}.', [traducir(ETIQUETA_METODO[metodo])])}</p>
            <ListaCruzada titulo="Tu Lilith con sus puntos" aspectos={res.deTuLilith} />
            <ListaCruzada titulo="Su Lilith con tus puntos" aspectos={res.deSuLilith} />
            {!res.horaConocida && <p className="text-amber-300 text-xs leading-relaxed">Sin la hora de la otra persona, los aspectos con su Luna son aproximados.</p>}
            <p className="text-white/50 text-xs leading-relaxed">Sin ascendentes ni casas: solo se comparan Lilith y los diez astros con el Nodo Norte. Un aspecto cerrado puede dar tema de conversación; no dice cómo irá la relación.</p>
          </div>
        )}
      </div>
    </details>
  )
}

function ListaCruzada({ titulo, aspectos }: { titulo: string; aspectos: AspectoLilith[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-white font-semibold text-sm">{titulo}</h4>
      {aspectos.length === 0 ? (
        <p className="text-white/50 text-xs leading-relaxed">Sin aspectos cerrados.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {aspectos.map(a => {
            const tipo = nombreAspecto(a.tipo)
            return (
              <li key={`${a.objetivo}-${a.tipo}`} className="flex flex-col gap-0.5">
                <p className="text-white text-sm flex flex-wrap items-center gap-x-2">
                  <span aria-hidden="true">{tipo?.simbolo}︎</span><span>{tipo?.nombre}</span><span className="text-white/50">·</span><span>{a.objetivo}</span>
                </p>
                <p className="text-white/50 text-xs tabular-nums">{t('Orbe de {0}', [gradosMin(a.orbe)])}</p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ── Lectura opcional con IA ──────────────────────────────────

interface AnalyticsIA {
  registrarLectura: (p: { desdCache?: boolean; tiempoMs?: number; modeloIa?: string }) => void
  registrarValoracion: (v: 1 | -1) => void
}

interface PropsIA {
  carta: CartaCalculada
  pos: PosicionLilith
  metodo: MetodoLilith
  casa: number | null
  userId: string | null | undefined
  analytics: AnalyticsIA
}

export function LecturaIA({ carta, pos, metodo, casa, userId, analytics }: PropsIA) {
  const [cargando, setCargando] = useState(false)
  const [generado, setGenerado] = useState(false)
  const [texto, setTexto] = useState('')
  const [fallo, setFallo] = useState<{ mensaje: string; reintentar: boolean } | null>(null)
  const [valorado, setValorado] = useState(false)
  const posElegida = metodo === 'media' ? pos.media : pos.verdadera

  const generar = async () => {
    const t0 = Date.now()
    setCargando(true); setGenerado(true); setFallo(null)
    const p = posElegida
    const aspectos = aspectosDeLilith(metodo, carta.instante, objetivosDe(carta), false)
    const lineasAspectos = aspectos.map(a => `${nombreAspecto(a.tipo)?.nombre.toLowerCase()} con ${a.objetivo} (orbe ${a.orbe.toFixed(1)}°)`)
    // Solo posiciones ya calculadas: ni el nombre, ni la fecha, ni el lugar de nacimiento
    const prompt = [
      'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.',
      'Eres una astróloga rigurosa y cálida. Interpreta la posición de Lilith (el apogeo de la Luna, la Luna Negra) como reflexión simbólica: no hagas predicciones ni anuncies hechos, enfermedades, rupturas o sucesos concretos, y no diagnostiques. Habla de temas para observar y de preguntas, no de lo que va a pasar.',
      'Los datos ya están calculados con efemérides reales: úsalos tal cual, sin recalcularlos ni corregirlos.',
      '',
      `Método: Lilith ${metodo === 'media' ? 'media' : 'verdadera (osculante)'}.`,
      `Lilith en ${p.signo}, a ${Math.floor(p.grados)}°.`,
      casa ? `Cae en la casa ${casa} de la carta natal.` : 'No se conoce la hora de nacimiento: no hay casa. Dilo en una frase breve y no inventes una.',
      `Aspectos cerrados de Lilith: ${lineasAspectos.join('; ') || 'ninguno'}.`,
      '',
      'Escribe tres párrafos cortos: 1) qué puede invitarte a mirar Lilith en ese signo; 2) lo que añade su casa (o la falta de hora); 3) lo que añaden sus aspectos más cerrados, si los hay. Cierra con una pregunta para que la persona se la haga a sí misma.',
      'Específica, poética y con los pies en la tierra. Termina en punto.',
    ].join('\n')
    try {
      // Sin caché: el prompt sale de la carta de una persona, no se repite y no debe quedar en una caché compartida
      const r = await llamarGemini({ herramienta: 'lilith', prompt, userId: userId ?? undefined, usarLite: true, maxTokens: 900 })
      if (!r.error && r.texto) {
        const limpio = limpiarMarkdown(r.texto)
        setTexto(limpio)
        analytics.registrarLectura({ desdCache: r.fromCache, tiempoMs: Date.now() - t0, modeloIa: r.modelo })
        await guardarLectura({ herramienta: 'lilith', titulo: `Lilith en ${p.signo}`, contenido: limpio, metadatos: { metodo, signo: p.signo, casa } })
      } else {
        setTexto('')
        setFallo({ mensaje: r.error || 'Las estrellas necesitan un momento. Inténtalo de nuevo en unos segundos.', reintentar: sePuedeReintentar(r.codigo) })
      }
    } catch (err) {
      console.error('[Lilith IA]', err)
      setFallo({ mensaje: 'Las estrellas necesitan un momento. Inténtalo de nuevo en unos segundos.', reintentar: true })
    } finally {
      setCargando(false)
    }
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="lilith-ia">
      <h3 id="lilith-ia" className={titulo2}>Una lectura con IA, si quieres</h3>
      {!generado ? (
        <div className="flex flex-col gap-3">
          <p className="text-white text-sm leading-relaxed">
            {casa
              ? t('Tu Lilith está en {0}, en la casa {1}. Si quieres, puedes pedir una lectura de tres párrafos pensada para esa combinación: qué puede invitarte a mirar tu signo, qué añade tu casa y qué cambian tus aspectos más cerrados. Termina con una pregunta para que te la lleves.', [traducir(posElegida.signo), String(casa)])
              : t('Tu Lilith está en {0}. Si quieres, puedes pedir una lectura breve pensada para tu signo y tus aspectos más cerrados: qué puede invitarte a mirar y qué cambian esos aspectos. Termina con una pregunta para que te la lleves.', [traducir(posElegida.signo)])}
          </p>
          <p className="text-white/50 text-sm leading-relaxed">
            Todo lo demás de esta página funciona sin IA. Para escribir la lectura solo se usan la posición de tu Lilith, su casa y sus aspectos: tu nombre, tu fecha y tu lugar de nacimiento no se envían.
          </p>
          <button type="button" onClick={generar} className={botonSecundario}>Pedir una lectura de mi Lilith</button>
        </div>
      ) : (
        <div className={`${card} p-5`}>
          {cargando ? <CargandoLectura /> : fallo
            ? <AvisoFalloIA mensaje={fallo.mensaje} onReintentar={fallo.reintentar ? generar : undefined} />
            : <TextoIA texto={texto} className="text-white text-sm leading-relaxed" />}
        </div>
      )}
      {!cargando && texto && !fallo && (
        <>
          <DisclaimerIA />
          {!valorado && <Valoracion onValorar={v => { setValorado(true); analytics.registrarValoracion(v) }} />}
          <Compartir titulo="Mi Lilith" texto={texto} hashtags={['Semitua', 'Astrologia']} />
        </>
      )}
    </section>
  )
}
