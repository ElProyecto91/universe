// src/pages/RevolucionSolar.tsx
// ============================================================
// Semitua — Revolución solar
// La carta del instante exacto en que el Sol vuelve a su posición natal, levantada para el lugar donde estarás ese día. Se calcula en el
// dispositivo (src/lib/revolucionSolar.ts); la lectura con IA es opcional y recibe solo posiciones, nunca el nombre, la fecha ni el lugar.
// Reflexión sobre el año que empieza, nunca predicción.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import RuedaNatal, { GLIFO } from '../components/RuedaNatal'
import SelectorCiudad from '../components/SelectorCiudad'
import TextoIA, { limpiarMarkdown } from '../components/TextoIA'
import Compartir from '../components/Compartir'
import Valoracion from '../components/Valoracion'
import DisclaimerIA from '../components/DisclaimerIA'
import AvisoFalloIA from '../components/AvisoFalloIA'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { guardarLectura } from '../hooks/useHistorial'
import { llamarGemini, sePuedeReintentar } from '../lib/gemini'
import { localeActual, t, traducir } from '../i18n/motor'
import { ASPECTOS, calcularCarta, type CartaCalculada, type IdPunto } from '../lib/cartaNatalReal'
import { guardarCiudad, leerCiudadGuardada, type Ciudad } from '../lib/ciudades'
import {
  areaDeCasa, aniosDisponibles, anioProximo, calcularRevolucion, type Revolucion,
} from '../lib/revolucionSolar'

const HERRAMIENTA = 'revolucion-solar'
const CLAVE_DATOS = 'revolucionSolarDatos'
const CLAVE_NACIMIENTO = 'revolucionSolarNacimiento'
const CLAVE_LUGAR = 'revolucionSolarLugar'
const TEXTO = '︎'

const card = 'bg-[#0d0015] border border-white/15 rounded-2xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

const NOMBRE_ASPECTO: Record<string, string> = Object.fromEntries(ASPECTOS.map(a => [a.id, a.nombre]))
const SIMBOLO_ASPECTO: Record<string, string> = Object.fromEntries(ASPECTOS.map(a => [a.id, a.simbolo]))

const grados = (g: number) => `${Math.floor(g)}°${String(Math.floor((g - Math.floor(g)) * 60)).padStart(2, '0')}′`
const glifo = (id: IdPunto) => GLIFO[id] + (id === 'Ascendente' || id === 'Medio Cielo' ? '' : TEXTO)

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface Datos { fecha: string; hora: string; sinHora: boolean; donde: 'nacimiento' | 'otro' }

function leerDatos(): Partial<Datos> {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE_DATOS) ?? 'null') as Partial<Datos> | null
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.fecha ?? '')) return d
    // La carta natal ya guarda los datos de nacimiento: se aprovechan (nada sale del dispositivo)
    const n = JSON.parse(localStorage.getItem('cartaNatalDatos') ?? 'null') as { fecha?: string; hora?: string; sinHora?: boolean } | null
    if (n && /^\d{4}-\d{2}-\d{2}$/.test(n.fecha ?? '')) return { fecha: n.fecha, hora: n.hora ?? '', sinHora: !!n.sinHora }
  } catch { /* sin almacenamiento: se piden otra vez */ }
  return {}
}

function ciudadInicial(): Ciudad | null {
  const propia = leerCiudadGuardada(CLAVE_NACIMIENTO)
  if (propia) return propia
  try {
    const n = JSON.parse(localStorage.getItem('cartaNatalDatos') ?? 'null') as { ciudad?: Ciudad | null } | null
    if (n?.ciudad && typeof n.ciudad.latitud === 'number') return n.ciudad
  } catch { /* igual */ }
  return null
}

function Fila({ izquierda, derecha }: { izquierda: React.ReactNode; derecha?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="min-w-0">{izquierda}</div>
      {derecha !== undefined && <div className="text-right shrink-0">{derecha}</div>}
    </div>
  )
}

function NombrePunto({ id }: { id: IdPunto }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-purple-300 w-6 text-center">{glifo(id)}</span>
      <span className="text-white">{id}</span>
    </span>
  )
}

export default function RevolucionSolar() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const guardado = useMemo(leerDatos, [])

  const [fecha, setFecha] = useState(guardado.fecha ?? '')
  const [hora, setHora] = useState(guardado.hora ?? '')
  const [sinHora, setSinHora] = useState(!!guardado.sinHora)
  const [nacimiento, setNacimiento] = useState<Ciudad | null>(ciudadInicial)
  const [donde, setDonde] = useState<'nacimiento' | 'otro'>(guardado.donde ?? 'nacimiento')
  const [otro, setOtro] = useState<Ciudad | null>(() => leerCiudadGuardada(CLAVE_LUGAR))
  const [anio, setAnio] = useState(0)
  const [errorForm, setErrorForm] = useState('')

  const [natal, setNatal] = useState<CartaCalculada | null>(null)
  const [rev, setRev] = useState<Revolucion | null>(null)

  const [interpretacion, setInterpretacion] = useState('')
  const [cargandoIA, setCargandoIA] = useState(false)
  const [generado, setGenerado] = useState(false)
  const [fallo, setFallo] = useState<{ mensaje: string; reintentar: boolean } | null>(null)
  const [yaValorado, setYaValorado] = useState(false)
  const guardadaRef = useRef(false)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const calcular = (natalYa?: CartaCalculada, anioElegido?: number) => {
    setErrorForm('')
    let carta = natalYa ?? null
    if (!carta) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setErrorForm('Escribe tu fecha de nacimiento.')
      if (fecha > hoyISO() || fecha < '1800-01-01') return setErrorForm('Esa fecha no es válida: usa una entre 1800 y hoy.')
      if (!sinHora && !/^\d{2}:\d{2}$/.test(hora)) return setErrorForm('Escribe la hora de nacimiento, o marca que no la sabes.')
      if (!nacimiento) return setErrorForm('Elige tu ciudad de nacimiento.')
      if (donde === 'otro' && !otro) return setErrorForm('Elige la ciudad donde estarás en tu cumpleaños.')
      try {
        carta = calcularCarta({ fecha, hora: sinHora ? null : hora, zona: nacimiento.zona, latitud: nacimiento.latitud, longitud: nacimiento.longitud })
      } catch (err) {
        console.error('[RevolucionSolar]', err)
        return setErrorForm('No pudimos calcular esa carta. Revisa la fecha, la hora y el lugar.')
      }
      try {
        localStorage.setItem(CLAVE_DATOS, JSON.stringify({ fecha, hora, sinHora, donde }))
        guardarCiudad(CLAVE_NACIMIENTO, nacimiento)
        guardarCiudad(CLAVE_LUGAR, otro)
      } catch { /* sin almacenamiento: no pasa nada */ }
    }
    const lugarElegido = donde === 'otro' && otro ? otro : nacimiento
    if (!lugarElegido) return setErrorForm('Elige tu ciudad de nacimiento.')
    const a = anioElegido ?? (anio || anioProximo(carta, new Date()))
    const r = calcularRevolucion(carta, a, lugarElegido)
    if (!r) return setErrorForm('No pudimos calcular esa revolución solar. Prueba con otro año.')
    setNatal(carta); setRev(r); setAnio(a)
    setInterpretacion(''); setGenerado(false); setFallo(null); setYaValorado(false); guardadaRef.current = false
    window.scrollTo?.({ top: 0 })
  }

  const cambiarAnio = (a: number) => { setAnio(a); if (natal) calcular(natal, a) }
  const volver = () => { setRev(null); setNatal(null); setErrorForm('') }

  const anios = useMemo(() => (natal ? aniosDisponibles(natal, new Date()) : []), [natal])

  const formatoInstante = (r: Revolucion) => new Intl.DateTimeFormat(localeActual(), {
    dateStyle: 'long', ...(r.aproximada ? {} : { timeStyle: 'short' }), timeZone: r.lugar.zona,
  }).format(r.instante)

  // ── Lectura de IA ──
  const generarLectura = async () => {
    if (!rev || !natal) return
    const t0 = Date.now()
    setCargandoIA(true); setGenerado(true); setFallo(null)
    const lineaP = (p: Revolucion['planetas'][number]) => `${p.id} en ${p.signo} ${Math.floor(p.grados)}°${p.retrogrado && p.id !== 'Nodo Norte' ? ' (retrógrado)' : ''}${p.casaRevolucion ? ` · casa ${p.casaRevolucion} de la revolución` : ''}${p.casaNatal ? ` · casa ${p.casaNatal} natal` : ''}`
    const ang = rev.aspectos.map(a => `${a.revolucion} de la revolución ${NOMBRE_ASPECTO[a.tipo].toLowerCase()} ${a.natal} natal (orbe ${a.orbe.toFixed(1)}°)`)
    const prompt = [
      'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.',
      'Eres una astróloga experta en revolución solar, cálida y rigurosa. Interpreta esta revolución solar como reflexión sobre el año que empieza: no hagas predicciones ni anuncies hechos futuros, enfermedades, rupturas, viajes o sucesos concretos. Habla de temas para observar y de preguntas, no de lo que va a pasar.',
      'Los datos ya están calculados con efemérides reales: úsalos tal cual, sin recalcularlos ni corregirlos.',
      '',
      `Revolución solar de los ${rev.edad} años.`,
      ...(rev.aproximada
        ? ['No se conoce la hora de nacimiento: no hay ascendente ni casas, así que habla solo de signos y aspectos y dilo con una frase breve.']
        : [
          `Ascendente de la revolución en ${rev.ascendente?.signo} ${Math.floor(rev.ascendente?.grados ?? 0)}°, que cae en la casa ${rev.casaNatalDelAscendente ?? '?'} de la carta natal.`,
          `Medio Cielo de la revolución en ${rev.medioCielo?.signo} ${Math.floor(rev.medioCielo?.grados ?? 0)}°.`,
        ]),
      '',
      'Planetas de la revolución:',
      ...rev.planetas.map(lineaP),
      '',
      `Aspectos de la revolución a la carta natal: ${ang.join('; ') || 'ninguno destacado'}`,
      '',
      'Escribe cinco párrafos: 1) el tono general del año a través del ascendente de la revolución (o del Sol si falta la hora) y la casa natal donde cae; 2) la Luna de la revolución, como clima emocional; 3) los planetas personales y en qué casas se sitúan; 4) los aspectos más exactos con la carta natal; 5) una invitación final a observar y a preguntarse, sin consejos tajantes.',
      'Específica, poética y con los pies en la tierra. Termina en punto.',
    ].join('\n')

    try {
      // Sin caché: el prompt depende de la hora y el lugar de una persona, no se repite y no debe quedar en una caché compartida
      const r = await llamarGemini({ herramienta: HERRAMIENTA, prompt, userId: userPlan.userId, usarLite: true, maxTokens: 1800 })
      if (!r.error && r.texto) {
        const texto = limpiarMarkdown(r.texto)
        setInterpretacion(texto)
        analytics.registrarLectura({ desdCache: r.fromCache, tiempoMs: Date.now() - t0, modeloIa: r.modelo })
        if (!guardadaRef.current) {
          guardadaRef.current = true
          await guardarLectura({
            herramienta: HERRAMIENTA,
            titulo: `Revolución solar ${rev.anio}${rev.ascendente ? ` · AC ${rev.ascendente.signo}` : ''}`,
            contenido: texto,
            metadatos: { anio: rev.anio, ascendente: rev.ascendente?.signo ?? null },
          })
        }
      } else {
        setInterpretacion('')
        setFallo({ mensaje: r.error || 'Las estrellas necesitan un momento. Inténtalo de nuevo en unos segundos.', reintentar: sePuedeReintentar(r.codigo) })
      }
    } catch (err) {
      console.error('[RevolucionSolar]', err)
      setFallo({ mensaje: 'Las estrellas necesitan un momento. Inténtalo de nuevo en unos segundos.', reintentar: true })
    } finally {
      setCargandoIA(false)
    }
  }

  const valorar = (v: 1 | -1) => {
    if (yaValorado) return
    setYaValorado(true)
    analytics.registrarValoracion(v)
  }

  // ═════════════ FORMULARIO ═════════════
  if (!rev || !natal) {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          <CabeceraPagina titulo="Revolución solar" rutaAtras="/universo" />

          <div className="text-center">
            <p className="text-5xl mb-2">🎂</p>
            <h1 className="text-white font-semibold text-lg">Tu carta del cumpleaños astrológico</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Cada año, el Sol vuelve al grado exacto donde estaba cuando naciste. La carta de ese instante se llama revolución solar y la astrología la usa como una invitación a pensar en el año que empieza. Es una tradición para reflexionar, no una predicción.
            </p>
          </div>

          <div className={`${card} p-4 flex flex-col gap-4`}>
            <label className="flex flex-col gap-1.5">
              <span className={etiqueta}>Fecha de nacimiento</span>
              <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className={etiqueta}>Hora de nacimiento</span>
              <input type="time" value={hora} disabled={sinHora} onChange={e => setHora(e.target.value)} className={`${campo} disabled:opacity-40`} style={{ colorScheme: 'dark' }} aria-label="Hora de nacimiento" />
              <label className="flex items-center gap-2 text-white text-sm py-1">
                <input type="checkbox" checked={sinHora} onChange={e => setSinHora(e.target.checked)} className="w-5 h-5 accent-purple-600" />
                No sé mi hora de nacimiento
              </label>
              {sinHora && <p className="text-white/50 text-xs leading-relaxed">Sin la hora el momento de tu revolución solar es aproximado (puede variar hasta medio día) y no se calculan ascendente ni casas.</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className={etiqueta}>Lugar de nacimiento</span>
              <SelectorCiudad lugar={nacimiento} onElegir={setNacimiento} />
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className={`${etiqueta} mb-1`}>¿Dónde levantamos tu carta?</legend>
              <label className="flex items-center gap-2 text-white text-sm py-1">
                <input type="radio" name="donde" checked={donde === 'nacimiento'} onChange={() => setDonde('nacimiento')} className="w-5 h-5 accent-purple-600" />
                En mi lugar de nacimiento
              </label>
              <label className="flex items-center gap-2 text-white text-sm py-1">
                <input type="radio" name="donde" checked={donde === 'otro'} onChange={() => setDonde('otro')} className="w-5 h-5 accent-purple-600" />
                Donde estaré en mi cumpleaños
              </label>
              {donde === 'otro' && <SelectorCiudad lugar={otro} onElegir={setOtro} />}
              <p className="text-white/50 text-xs leading-relaxed">La tradición moderna usa el lugar donde estás el día de tu cumpleaños; la clásica, el de nacimiento. El ascendente cambia según el lugar elegido.</p>
            </fieldset>
          </div>

          {errorForm && <p className="text-rose-300 text-sm text-center" role="alert">{errorForm}</p>}

          <button onClick={() => calcular()} className={botonPrincipal}>Calcular mi revolución solar</button>

          <p className="text-white/50 text-xs text-center leading-relaxed">
            El cálculo se hace en tu dispositivo: tu fecha, hora y lugar no se envían a ningún sitio. Se guardan solo en este navegador para que no tengas que repetirlos.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ═════════════ RESULTADO ═════════════
  const c = rev.carta
  const sol = rev.planetas.find(p => p.id === 'Sol')
  const luna = rev.planetas.find(p => p.id === 'Luna')
  const asc = rev.ascendente
  const descripcionRueda = `${t('Revolución solar')} ${rev.anio}: ${rev.planetas.filter(p => p.id !== 'Nodo Norte').map(p => `${p.id} ${p.signo} ${Math.floor(p.grados)}°`).join(', ')}${asc ? `, ${t('Ascendente')} ${asc.signo}` : ''}`

  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Revolución solar" rutaAtras="/universo" />
        <div className="text-center -mt-2">
          <button onClick={volver} className="text-white/50 text-xs underline py-1">Cambiar mis datos</button>
        </div>

        <div className={`${card} p-4 border-purple-500/50 flex flex-col gap-3`}>
          <div>
            <p className={etiqueta}>{`Tu revolución solar de ${rev.anio}`}</p>
            <p className="text-white font-semibold text-lg mt-1">{formatoInstante(rev)}</p>
            <p className="text-white/50 text-xs mt-0.5">{rev.lugar.zona}</p>
          </div>
          <p className="text-white/80 text-sm leading-relaxed">{`El Sol vuelve a su posición natal en ese instante: empieza tu año astrológico número ${rev.edad}.`}</p>
          {anios.length > 0 && (
            <label className="flex flex-col gap-1.5">
              <span className={etiqueta}>Año</span>
              <select value={rev.anio} onChange={e => cambiarAnio(Number(e.target.value))} className={campo} style={{ colorScheme: 'dark' }} aria-label="Año de la revolución solar">
                {anios.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
          )}
        </div>

        {rev.aproximada && (
          <div className={`${card} p-3 border-amber-400/40`}>
            <p className="text-amber-300 text-xs leading-relaxed">Sin la hora de nacimiento el instante es aproximado y no hay ascendente ni casas. Si la averiguas, pulsa «Cambiar mis datos» y añádela.</p>
          </div>
        )}

        <div className={`${card} p-3`}>
          <RuedaNatal puntos={c.puntos} casas={c.casas} ascendente={c.ascendente?.longitud ?? null} medioCielo={c.medioCielo?.longitud ?? null} aspectos={c.aspectos} descripcion={descripcionRueda} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'Sol' as IdPunto, p: sol },
            { id: 'Luna' as IdPunto, p: luna },
            { id: 'Ascendente' as IdPunto, p: asc },
          ].map(({ id, p }) => (
            <div key={id} className={`${card} p-3 text-center`}>
              <p className="text-purple-300 text-xl">{glifo(id)}</p>
              <p className="text-white/50 text-xs">{id}</p>
              <p className="text-white text-sm font-semibold mt-1">{p ? p.signo : '—'}</p>
              {p && <p className="text-white/50 text-xs">{grados(p.grados)}</p>}
            </div>
          ))}
        </div>

        {rev.casaNatalDelAscendente && (
          <section className={`${card} p-4 flex flex-col gap-2`}>
            <h2 className={etiqueta}>El foco de tu año</h2>
            <p className="text-white text-sm leading-relaxed">
              {t('El ascendente de tu revolución cae en tu casa {0} natal: {1}.', [String(rev.casaNatalDelAscendente), traducir(areaDeCasa(rev.casaNatalDelAscendente))])}
            </p>
            <p className="text-white/50 text-xs leading-relaxed">Según la tradición, la casa natal donde cae el ascendente de la revolución señala el área de la vida que pide más atención durante el año. Es un tema para observar, no una predicción.</p>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Planetas de tu revolución</h2>
          {rev.planetas.map(p => (
            <div key={p.id} className={`${card} p-3`}>
              <Fila
                izquierda={<NombrePunto id={p.id} />}
                derecha={
                  <span className="text-white font-semibold text-sm">
                    {p.signo} {grados(p.grados)}
                    {p.retrogrado && p.id !== 'Nodo Norte' && <span className="text-purple-300 ml-1" title="Retrógrado" aria-label="Retrógrado">℞</span>}
                  </span>
                } />
              {(p.casaRevolucion || p.casaNatal) && (
                <p className="text-white/50 text-xs mt-1">
                  {p.casaRevolucion ? t('Casa {0} de la revolución', [String(p.casaRevolucion)]) : ''}
                  {p.casaRevolucion && p.casaNatal ? ' · ' : ''}
                  {p.casaNatal ? t('Casa {0} de tu carta natal', [String(p.casaNatal)]) : ''}
                </p>
              )}
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Tu revolución frente a tu carta natal</h2>
          {rev.aspectos.length === 0
            ? <p className="text-white/50 text-sm">Ningún planeta lento ni la Luna hacen un aspecto cercano a tu carta natal este año.</p>
            : <p className="text-white/50 text-xs leading-relaxed">Aspectos exactos entre los planetas de la revolución y los puntos de tu carta natal (orbe de 3°). Son temas para observar y pensar.</p>}
          {rev.aspectos.map((a, i) => (
            <div key={i} className={`${card} p-3`}>
              <div className="flex items-center justify-between gap-2">
                <NombrePunto id={a.revolucion} />
                <span className="text-purple-300 text-lg" aria-hidden="true">{SIMBOLO_ASPECTO[a.tipo] + TEXTO}</span>
                <NombrePunto id={a.natal} />
              </div>
              <p className="text-white/50 text-xs text-center mt-1">{NOMBRE_ASPECTO[a.tipo]} · orbe {grados(a.orbe)}</p>
            </div>
          ))}
        </section>

        {/* ── Lectura IA ── */}
        <section className="flex flex-col gap-4">
          <h2 className={etiqueta}>Lectura de tu año</h2>
          {!generado ? (
            <div className="flex flex-col gap-3 items-center text-center">
              <p className="text-white text-sm leading-relaxed">
                {rev.ascendente && rev.casaNatalDelAscendente
                  ? t('Tu revolución solar de los {0} años tiene el ascendente en {1}, sobre tu casa natal {2}. Si quieres, puedes pedir una lectura de cinco párrafos que una ese punto de partida con tu Luna, tus planetas y tus aspectos con la carta natal, y que termina con una pregunta para que te la lleves.', [String(rev.edad), traducir(rev.ascendente.signo), String(rev.casaNatalDelAscendente)])
                  : t('Tu revolución solar de los {0} años ya está calculada. Si quieres, puedes pedir una lectura de cinco párrafos sobre sus signos y sus aspectos con tu carta natal, y que termina con una pregunta para que te la lleves.', [String(rev.edad)])}
              </p>
              <p className="text-white/50 text-sm leading-relaxed">Para escribirla solo se usan las posiciones de la revolución y sus aspectos con tu carta natal, junto con la edad que cumples: tu nombre, tu fecha de nacimiento y tu lugar no se envían.</p>
              <button onClick={generarLectura} className={botonPrincipal}>Generar la lectura de mi año</button>
            </div>
          ) : (
            <div className={`${card} p-5`}>
              {cargandoIA ? (
                <div className="flex gap-2 py-4" aria-live="polite">
                  {[0, 150, 300].map(d => <div key={d} className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              ) : fallo ? (
                <AvisoFalloIA mensaje={fallo.mensaje} onReintentar={fallo.reintentar ? generarLectura : undefined} />
              ) : (
                <TextoIA texto={interpretacion} className="text-white text-sm leading-relaxed" />
              )}
            </div>
          )}
          {!cargandoIA && interpretacion && !fallo && (
            <>
              <DisclaimerIA />
              {!yaValorado && <Valoracion onValorar={valorar} />}
              <Compartir titulo={t('Mi Revolución Solar {0}', [String(rev.anio)])} texto={interpretacion} hashtags={['RevolucionSolar', 'Semitua', 'Astrologia']} />
            </>
          )}
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          {c.sistemaCasas === 'Placidus'
            ? 'Calculada con efemérides astronómicas: zodiaco trópico, casas Placidus y nodo lunar medio.'
            : c.sistemaCasas === 'Signo completo'
              ? 'Calculada con efemérides astronómicas: zodiaco trópico, casas de signo completo (cerca de los polos Placidus no se puede calcular) y nodo lunar medio.'
              : 'Calculada con efemérides astronómicas: zodiaco trópico y nodo lunar medio.'}
        </p>
        <p className="text-white/50 text-xs text-center">Ciudades: GeoNames (CC BY 4.0)</p>
      </div>
    </PageLayout>
  )
}
