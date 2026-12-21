// src/pages/CartaNatal.tsx
// ============================================================
// Semitua — Carta natal real
// Fecha, hora y lugar de nacimiento → posiciones de Sol a Plutón, ascendente, medio cielo, casas Placidus,
// aspectos y tránsitos de hoy, todo calculado en el dispositivo (src/lib/cartaNatalReal.ts). La IA solo
// interpreta unos datos ya calculados y recibe posiciones, nunca el nombre, la fecha ni el lugar.
// Reflexión, nunca predicción.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import RuedaNatal, { GLIFO, GLIFO_SIGNO } from '../components/RuedaNatal'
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
import { SIGNOS, retornoSolar } from '../lib/efemerides'
import {
  ASPECTOS, ELEMENTOS, MODALIDADES, POLARIDADES, calcularCarta, transitosSobre, type Aspecto, type CartaCalculada, type IdPunto, type PuntoNatal,
} from '../lib/cartaNatalReal'
import { etiquetaCiudad, leerGrados, zonaValida, type Ciudad } from '../lib/ciudades'
import { useBuscarCiudades } from '../hooks/useBuscarCiudades'
import ListaLugares from '../components/ListaLugares'
import { CASAS_ASTROLOGICAS, PLANETAS_INFO } from '../lib/motores/cartaNatal'

const HERRAMIENTA = 'carta-natal'
const CLAVE_DATOS = 'cartaNatalDatos'
const TEXTO = '︎'

type Vista = 'rueda' | 'planetas' | 'casas' | 'aspectos' | 'transitos' | 'lectura'

const TABS: { id: Vista; etiqueta: string }[] = [
  { id: 'rueda', etiqueta: 'Rueda' },
  { id: 'planetas', etiqueta: 'Planetas' },
  { id: 'casas', etiqueta: 'Casas' },
  { id: 'aspectos', etiqueta: 'Aspectos' },
  { id: 'transitos', etiqueta: 'Tránsitos' },
  { id: 'lectura', etiqueta: 'Lectura IA' },
]

const NOMBRE_ASPECTO: Record<string, string> = Object.fromEntries(ASPECTOS.map(a => [a.id, a.nombre]))
const SIMBOLO_ASPECTO: Record<string, string> = Object.fromEntries(ASPECTOS.map(a => [a.id, a.simbolo]))

const card = 'bg-[#0d0015] border border-white/15 rounded-2xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'

// ── Formato ──────────────────────────────────────────────────

const grados = (g: number) => `${Math.floor(g)}°${String(Math.floor((g - Math.floor(g)) * 60)).padStart(2, '0')}′`

const glifo = (id: IdPunto) => GLIFO[id] + (id === 'Ascendente' || id === 'Medio Cielo' ? '' : TEXTO)

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface DatosGuardados {
  fecha: string
  hora: string
  sinHora: boolean
  ciudad: Ciudad | null
  manual: { latitud: string; longitud: string; zona: string } | null
}

function leerGuardado(): DatosGuardados | null {
  try {
    const crudo = localStorage.getItem(CLAVE_DATOS)
    return crudo ? (JSON.parse(crudo) as DatosGuardados) : null
  } catch {
    return null
  }
}

function guardarDatos(d: DatosGuardados) {
  try { localStorage.setItem(CLAVE_DATOS, JSON.stringify(d)) } catch { /* sin almacenamiento: no pasa nada */ }
}

function fechaInicial(): string {
  const g = leerGuardado()?.fecha
  if (g && /^\d{4}-\d{2}-\d{2}$/.test(g)) return g
  try {
    const p = localStorage.getItem('fechaNacimiento')
    if (p && /^\d{4}-\d{2}-\d{2}$/.test(p)) return p
  } catch { /* igual */ }
  return ''
}

// Lecturas de lo que predomina: reflexión para pensar, nunca predicción.
const LECTURA_POLARIDAD: Record<'Masculina' | 'Femenina' | 'equilibrio', string> = {
  Masculina: 'Predominan los signos masculinos (fuego y aire): una polaridad más abierta a la acción y al intercambio con el exterior. Puede invitarte a reservar también tiempo para parar y recibir.',
  Femenina: 'Predominan los signos femeninos (tierra y agua): una polaridad más receptiva y de mundo interior. Puede invitarte a dar también pasos hacia fuera y a expresar lo que sientes.',
  equilibrio: 'Lo masculino y lo femenino están equilibrados en tu carta: combinas acción y receptividad a partes parecidas. Puede invitarte a notar cuál de las dos usas más según el momento.',
}

const LECTURA_CUADRANTE = [
  'Tus planetas se concentran en el primer cuadrante (casas 1 a 3): lo personal, la identidad, los recursos propios y el entorno cercano. Puede invitarte a mirar también hacia los demás.',
  'Tus planetas se concentran en el segundo cuadrante (casas 4 a 6): lo íntimo y lo cotidiano, como el hogar, la creatividad y las rutinas. Puede invitarte a abrir esa vida interior al mundo.',
  'Tus planetas se concentran en el tercer cuadrante (casas 7 a 9): lo que ocurre con los demás, las relaciones y la búsqueda de sentido. Puede invitarte a cuidar también tu espacio propio.',
  'Tus planetas se concentran en el cuarto cuadrante (casas 10 a 12): lo colectivo, la vocación y los ideales. Puede invitarte a no olvidar tu vida íntima mientras construyes hacia fuera.',
]
// Qué es cada aspecto, para leerlos: descripción del ángulo, sin juicios de «bueno» o «malo».
const SENTIDO_ASPECTO: Record<string, string> = {
  conjuncion: 'Dos astros en el mismo punto del cielo: sus energías se mezclan y se refuerzan. Puede invitarte a notar cómo actúan juntos.',
  sextil: 'Dos astros a 60°: una oportunidad que se activa cuando haces algo con ella. Puede invitarte a probar esa vía.',
  cuadratura: 'Dos astros a 90°: una tensión que pide moverse y buscar un equilibrio. Puede invitarte a ver qué te impulsa a crecer.',
  trigono: 'Dos astros a 120°: una facilidad natural entre ambos, que a veces se da por hecha. Puede invitarte a usarla a propósito.',
  oposicion: 'Dos astros a 180°: dos polos que se miran de frente. Puede invitarte a buscar cómo conviven en vez de elegir uno.',
}
const NOTA_RETROGRADO = 'Un planeta retrógrado parece moverse hacia atrás visto desde la Tierra; es un efecto óptico de las órbitas. En astrología se lee como una energía más interior o revisada. Puede invitarte a mirar ese tema con calma y por dentro.'

const LECTURA_CUADRANTE_REPARTIDO = 'Tus planetas se reparten de forma parecida entre varios cuadrantes: no hay un área de vida que concentre claramente la carta. Puede invitarte a mirar cuál sientes más viva hoy.'

// ── Piezas pequeñas ──────────────────────────────────────────

function Fila({ izquierda, derecha }: { izquierda: React.ReactNode; derecha?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="min-w-0">{izquierda}</div>
      {derecha !== undefined && <div className="text-right shrink-0">{derecha}</div>}
    </div>
  )
}

function Barra({ etiqueta, valor, total }: { etiqueta: string; valor: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-white text-sm w-24 shrink-0">{etiqueta}</span>
      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${total ? (valor / total) * 100 : 0}%` }} />
      </div>
      <span className="text-white/50 text-sm w-5 text-right">{valor}</span>
    </div>
  )
}

/** «Casa 9» como dos nodos de texto (la palabra se traduce, el número no) */
function CasaN({ n }: { n: number }) {
  return <span>Casa {n}</span>
}

function NombrePunto({ id }: { id: IdPunto }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-purple-300 w-6 text-center">{glifo(id)}</span>
      <span className="text-white">{id}</span>
    </span>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function CartaNatal() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const guardado = useMemo(leerGuardado, [])

  // Formulario
  const [fecha, setFecha] = useState(fechaInicial)
  const [hora, setHora] = useState(guardado?.hora ?? '')
  const [sinHora, setSinHora] = useState(guardado?.sinHora ?? false)
  const [consulta, setConsulta] = useState(guardado?.ciudad ? guardado.ciudad.nombre : '')
  const [ciudad, setCiudad] = useState<Ciudad | null>(guardado?.ciudad ?? null)
  const [manual, setManual] = useState(!!guardado?.manual)
  const [latTxt, setLatTxt] = useState(guardado?.manual?.latitud ?? '')
  const [lonTxt, setLonTxt] = useState(guardado?.manual?.longitud ?? '')
  const [zonaTxt, setZonaTxt] = useState(guardado?.manual?.zona ?? Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [errorForm, setErrorForm] = useState('')

  // Resultado
  const [carta, setCarta] = useState<CartaCalculada | null>(null)
  const [vista, setVista] = useState<Vista>('rueda')

  // Lectura de IA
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

  const { sugerencias, listaNoCargo } = useBuscarCiudades(consulta, !(manual || (ciudad && consulta === ciudad.nombre)))

  const zonasConocidas = useMemo(() => {
    try { return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [] } catch { return [] }
  }, [])

  const calcular = () => {
    setErrorForm('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setErrorForm('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setErrorForm('Esa fecha no es válida: usa una entre 1800 y hoy.')
    if (!sinHora && !/^\d{2}:\d{2}$/.test(hora)) return setErrorForm('Escribe la hora de nacimiento, o marca que no la sabes.')

    let lugar: { latitud: number; longitud: number; zona: string }
    if (manual) {
      const la = leerGrados(latTxt, 90), lo = leerGrados(lonTxt, 180)
      if (la === null || lo === null) return setErrorForm('Escribe la latitud (−90 a 90) y la longitud (−180 a 180) en grados, por ejemplo 40,4168 y −3,7038.')
      if (!zonaValida(zonaTxt)) return setErrorForm('Esa zona horaria no se reconoce. Usa una como Europe/Madrid o America/Bogota.')
      lugar = { latitud: la, longitud: lo, zona: zonaTxt }
    } else {
      if (!ciudad) return setErrorForm('Elige tu ciudad de nacimiento de la lista, o escribe las coordenadas.')
      lugar = { latitud: ciudad.latitud, longitud: ciudad.longitud, zona: ciudad.zona }
    }
    try {
      const resultado = calcularCarta({ fecha, hora: sinHora ? null : hora, ...lugar })
      setCarta(resultado)
      setVista('rueda')
      setInterpretacion(''); setGenerado(false); setFallo(null); setYaValorado(false); guardadaRef.current = false
      guardarDatos({ fecha, hora, sinHora, ciudad: manual ? null : ciudad, manual: manual ? { latitud: latTxt, longitud: lonTxt, zona: zonaTxt } : null })
      window.scrollTo?.({ top: 0 })
    } catch (err) {
      console.error('[CartaNatal]', err)
      setErrorForm('No pudimos calcular esa carta. Revisa la fecha, la hora y el lugar.')
    }
  }

  const volverAlFormulario = () => { setCarta(null); setErrorForm('') }

  // ── Datos derivados ──
  const sol = carta?.puntos.find(p => p.id === 'Sol')
  const luna = carta?.puntos.find(p => p.id === 'Luna')
  const planetas = carta?.puntos.filter(p => p.id !== 'Nodo Norte') ?? []
  const transitos = useMemo(() => (carta ? transitosSobre(carta, new Date()) : []), [carta])
  // Cumpleaños astrológico: cuando el Sol vuelve a la longitud EXACTA que tenía en el instante de nacimiento
  const proximoRetorno = useMemo(() => {
    if (!carta) return null
    const ahora = new Date()
    const a = ahora.getUTCFullYear()
    const esteAnio = retornoSolar(carta.instante, a)
    if (esteAnio && esteAnio > ahora) return esteAnio
    return retornoSolar(carta.instante, a + 1)
  }, [carta])

  const fmtFecha = (iso: string) => new Intl.DateTimeFormat(localeActual(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
  const resumenCarta = carta
    ? `${fmtFecha(carta.datos.fecha)}${carta.horaConocida ? ` · ${carta.datos.hora}` : ''} · ${manual ? `${carta.datos.latitud.toFixed(2)}°, ${carta.datos.longitud.toFixed(2)}°` : (ciudad ? etiquetaCiudad(ciudad, localeActual()) : '')}`
    : ''

  // ── Lectura de IA ──
  const generarLectura = async () => {
    if (!carta || !sol || !luna) return
    const t0 = Date.now()
    setCargandoIA(true); setGenerado(true); setFallo(null); setVista('lectura')

    const linea = (p: PuntoNatal) => `${p.id} en ${p.signo} ${Math.floor(p.grados)}°${p.retrogrado && p.id !== 'Nodo Norte' ? ' (retrógrado)' : ''}${p.casa ? ` · casa ${p.casa}` : ''}`
    const orden = [...carta.puntos]
    const ang = (a: Aspecto) => `${a.a} ${NOMBRE_ASPECTO[a.tipo].toLowerCase()} ${a.b} (orbe ${a.orbe.toFixed(1)}°)`
    const prompt = [
      'Escribe en español, en prosa, sin listas, sin asteriscos, sin markdown.',
      'Eres una astróloga experta en astrología natal occidental, cálida y rigurosa. Interpreta esta carta natal como reflexión y autoconocimiento: no hagas predicciones ni anuncies hechos futuros, enfermedades, rupturas o sucesos concretos.',
      'Los datos ya están calculados con efemérides reales: úsalos tal cual, sin recalcularlos ni corregirlos.',
      '',
      'Posiciones:',
      ...orden.map(linea),
      ...(carta.ascendente ? [`Ascendente en ${carta.ascendente.signo} ${Math.floor(carta.ascendente.grados)}°`] : ['No se conoce la hora de nacimiento: no hay ascendente, medio cielo ni casas.']),
      ...(carta.medioCielo ? [`Medio Cielo en ${carta.medioCielo.signo} ${Math.floor(carta.medioCielo.grados)}°`] : []),
      ...(carta.regenteAscendente ? [`Regente del ascendente: ${carta.regenteAscendente.id} en ${carta.regenteAscendente.signo}${carta.regenteAscendente.casa ? `, casa ${carta.regenteAscendente.casa}` : ''}`] : []),
      ...(carta.signosDudosos.length ? [`Sin hora exacta, estos astros pudieron estar en uno de dos signos: ${carta.signosDudosos.map(d => `${d.id} (${d.signos.join(' o ')})`).join(', ')}. Dilo con una frase breve y no inventes el ascendente.`] : []),
      '',
      `Aspectos principales: ${carta.aspectos.slice(0, 10).map(ang).join('; ') || 'ninguno destacado'}`,
      `Elementos: ${ELEMENTOS.map(e => `${e} ${carta.elementos[e]}`).join(', ')}. Modalidades: ${MODALIDADES.map(m => `${m} ${carta.modalidades[m]}`).join(', ')}.`,
      '',
      'Escribe cinco párrafos: 1) la tríada Sol, Luna y ascendente (o Sol y Luna si falta la hora) como retrato de fondo; 2) Mercurio, Venus y Marte en la vida diaria; 3) los aspectos más exactos y la tensión o la fluidez que crean; 4) el equilibrio de elementos y modalidades; 5) una invitación final a observar y a preguntarse, sin consejos tajantes.',
      'Específica, poética y con los pies en la tierra. Termina en punto.',
    ].join('\n')

    try {
      const r = await llamarGemini({
        herramienta: HERRAMIENTA, prompt, userId: userPlan.userId, usarLite: true,
        cacheable: true, cacheExpiraHoras: 720, maxTokens: 1800,
      })
      if (!r.error && r.texto) {
        const texto = limpiarMarkdown(r.texto)
        setInterpretacion(texto)
        analytics.registrarLectura({ desdCache: r.fromCache, tiempoMs: Date.now() - t0, modeloIa: r.modelo })
        if (!guardadaRef.current) {
          guardadaRef.current = true
          await guardarLectura({
            herramienta: HERRAMIENTA,
            titulo: `Carta Natal · ${sol.signo}${carta.ascendente ? ` · AC ${carta.ascendente.signo}` : ''}`,
            contenido: texto,
            metadatos: { sol: sol.signo, luna: luna.signo, ascendente: carta.ascendente?.signo ?? null },
          })
        }
      } else {
        setInterpretacion('')
        setFallo({ mensaje: r.error || 'Las estrellas necesitan un momento. Inténtalo de nuevo en unos segundos.', reintentar: sePuedeReintentar(r.codigo) })
      }
    } catch (err) {
      console.error('[CartaNatal]', err)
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
  if (!carta) {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          <CabeceraPagina titulo="Carta Natal" rutaAtras="/universo" />

          <div className="text-center">
            <p className="text-5xl mb-2">🌌</p>
            <p className="text-white font-semibold text-lg">Tu cielo el día que naciste</p>
            <p className="text-white/50 text-sm mt-1">Con la hora y el lugar sacamos tu ascendente, tus casas y los aspectos entre planetas.</p>
          </div>

          <div className={`${card} p-4 flex flex-col gap-4`}>
            <label className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Fecha de nacimiento</span>
              <input type="date" value={fecha} min="1800-01-01" max={hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Hora de nacimiento</span>
              <input type="time" value={hora} disabled={sinHora} onChange={e => setHora(e.target.value)} className={`${campo} disabled:opacity-40`} style={{ colorScheme: 'dark' }} aria-label="Hora de nacimiento" />
              <label className="flex items-center gap-2 text-white text-sm py-1">
                <input type="checkbox" checked={sinHora} onChange={e => setSinHora(e.target.checked)} className="w-5 h-5 accent-purple-600" />
                No sé mi hora de nacimiento
              </label>
              {sinHora && <p className="text-white/50 text-xs leading-relaxed">Sin hora no hay ascendente ni casas, y la Luna puede caer en dos signos. El resto de la carta sale igual de exacto.</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Lugar de nacimiento</span>
              {!manual ? (
                <>
                  <input type="text" inputMode="search" autoComplete="off" value={consulta}
                    onChange={e => { setConsulta(e.target.value); setCiudad(null) }}
                    placeholder="Escribe tu ciudad o tu pueblo" className={campo} aria-label="Ciudad de nacimiento" />
                  <ListaLugares lugares={sugerencias} onElegir={c => { setCiudad(c); setConsulta(c.nombre) }} />
                  {ciudad && (
                    <p className="text-purple-300 text-xs">{etiquetaCiudad(ciudad, localeActual())} · {ciudad.zona}</p>
                  )}
                  {!ciudad && consulta.trim().length >= 2 && sugerencias.length === 0 && !listaNoCargo && (
                    <p className="text-white/50 text-xs">No encontramos ese lugar. Prueba con otra ortografía, añade el país («Santa Cruz, Bolivia»), elige el pueblo más cercano (a pocos kilómetros, el ascendente casi no cambia) o escribe las coordenadas.</p>
                  )}
                  {listaNoCargo && <p className="text-white/50 text-xs">No se pudo cargar la lista de ciudades. Revisa la conexión o escribe las coordenadas.</p>}
                  <button type="button" onClick={() => setManual(true)} className="text-purple-300 text-sm underline self-start py-1">Escribir las coordenadas a mano</button>
                </>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input type="text" inputMode="decimal" value={latTxt} onChange={e => setLatTxt(e.target.value)} placeholder="Latitud, p. ej. 40,4168" className={campo} aria-label="Latitud" />
                    <input type="text" inputMode="decimal" value={lonTxt} onChange={e => setLonTxt(e.target.value)} placeholder="Longitud, p. ej. −3,7038" className={campo} aria-label="Longitud" />
                  </div>
                  <input type="text" list="zonas-horarias" value={zonaTxt} onChange={e => setZonaTxt(e.target.value)} placeholder="Zona horaria, p. ej. Europe/Madrid" className={campo} aria-label="Zona horaria" autoCapitalize="off" />
                  <datalist id="zonas-horarias">{zonasConocidas.map(z => <option key={z} value={z} />)}</datalist>
                  <p className="text-white/50 text-xs leading-relaxed">Latitud positiva al norte y longitud positiva al este. La zona horaria sirve para pasar tu hora local a la universal, con los cambios de horario de verano de aquella época.</p>
                  <button type="button" onClick={() => setManual(false)} className="text-purple-300 text-sm underline self-start py-1">Buscar mi ciudad en la lista</button>
                </>
              )}
            </div>
          </div>

          {errorForm && <p className="text-rose-300 text-sm text-center" role="alert">{errorForm}</p>}

          <button onClick={calcular} className={botonPrincipal}>Calcular mi carta</button>

          <p className="text-white/50 text-xs text-center leading-relaxed">
            El cálculo se hace en tu dispositivo: tu fecha, hora y lugar no se envían a ningún sitio. Se guardan solo en este navegador para que no tengas que repetirlos.
          </p>
          <p className="text-white/50 text-xs text-center">Ciudades: GeoNames (CC BY 4.0)</p>
        </div>
      </PageLayout>
    )
  }

  // ═════════════ RESULTADO ═════════════
  const asc = carta.ascendente
  const mc = carta.medioCielo
  const totalEl = Object.values(carta.elementos).reduce((a, b) => a + b, 0)
  const dominante = ELEMENTOS.reduce((a, b) => (carta.elementos[b] > carta.elementos[a] ? b : a))
  const modDominante = MODALIDADES.reduce((a, b) => (carta.modalidades[b] > carta.modalidades[a] ? b : a))
  const polDif = carta.polaridades.Masculina - carta.polaridades.Femenina
  const lecturaPolaridad = LECTURA_POLARIDAD[polDif === 0 ? 'equilibrio' : polDif > 0 ? 'Masculina' : 'Femenina']
  const totalCuad = carta.cuadrantes ? carta.cuadrantes.reduce((a, b) => a + b, 0) : 0
  const maxCuad = carta.cuadrantes ? Math.max(...carta.cuadrantes) : 0
  const cuadMax = carta.cuadrantes ? carta.cuadrantes.flatMap((n, i) => (n === maxCuad ? [i] : [])) : []
  const lecturaCuadrante = cuadMax.length === 1 ? LECTURA_CUADRANTE[cuadMax[0]] : LECTURA_CUADRANTE_REPARTIDO
  const utc = carta.instante.toISOString()
  const horaUniversal = `${utc.slice(0, 10)} ${utc.slice(11, 16)}`
  const decimal = (n: number) => n.toLocaleString(localeActual(), { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' })
  const descripcionRueda = `${t('Carta natal')}: ${planetas.map(p => `${p.id} ${p.signo} ${Math.floor(p.grados)}°`).join(', ')}${asc ? `, ${t('Ascendente')} ${asc.signo}` : ''}`

  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Carta Natal" rutaAtras="/universo" />
        <div className="text-center -mt-2">
          <p className="text-purple-300 text-xs">{resumenCarta}</p>
          <button onClick={volverAlFormulario} className="text-white/50 text-xs underline mt-1 py-1">Cambiar mis datos</button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
          {TABS.map(tab => (
            <button key={tab.id} role="tab" aria-selected={vista === tab.id} onClick={() => setVista(tab.id)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold border transition ${vista === tab.id ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/50'}`}>
              {tab.etiqueta}
            </button>
          ))}
        </div>

        {carta.avisoHorario && (
          <div className={`${card} p-3 border-amber-400/40`}>
            <p className="text-amber-300 text-xs leading-relaxed">
              {carta.avisoHorario === 'ambigua'
                ? 'Esa hora local se repitió el día del cambio de horario. Hemos usado la primera: si fue la segunda, el ascendente cambia.'
                : 'Esa hora local no existió el día del cambio de horario. La hemos corregido como hizo el reloj.'}
            </p>
          </div>
        )}

        {/* ── RUEDA ── */}
        {vista === 'rueda' && (
          <div className="flex flex-col gap-4">
            <div className={`${card} p-3`}>
              <RuedaNatal puntos={carta.puntos} casas={carta.casas} ascendente={asc?.longitud ?? null} medioCielo={mc?.longitud ?? null} aspectos={carta.aspectos} descripcion={descripcionRueda} />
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
            {!carta.horaConocida && (
              <p className="text-white/50 text-xs text-center leading-relaxed">Sin la hora de nacimiento no se puede calcular el ascendente ni las casas. La rueda empieza en el 0° de Aries.</p>
            )}
            <button onClick={generarLectura} disabled={cargandoIA} className={botonPrincipal}>Generar lectura natal completa</button>
            <p className="text-white/50 text-xs text-center leading-relaxed">
              {carta.sistemaCasas === 'Placidus'
                ? 'Calculada con efemérides astronómicas: zodiaco trópico, casas Placidus y nodo lunar medio.'
                : carta.sistemaCasas === 'Signo completo'
                  ? 'Calculada con efemérides astronómicas: zodiaco trópico, casas de signo completo (cerca de los polos Placidus no se puede calcular) y nodo lunar medio.'
                  : 'Calculada con efemérides astronómicas: zodiaco trópico y nodo lunar medio.'}
            </p>

            <div className={`${card} p-4 flex flex-col gap-2`}>
              <p className="text-white font-semibold text-sm">Datos del cálculo</p>
              <Fila izquierda={<span className="text-white/50 text-xs">Hora universal</span>} derecha={<span className="text-white text-sm">{horaUniversal}</span>} />
              <Fila izquierda={<span className="text-white/50 text-xs">Zona horaria</span>} derecha={<span className="text-white text-sm">{carta.datos.zona}</span>} />
              <Fila izquierda={<span className="text-white/50 text-xs">Latitud</span>} derecha={<span className="text-white text-sm">{decimal(carta.datos.latitud)}°</span>} />
              <Fila izquierda={<span className="text-white/50 text-xs">Longitud</span>} derecha={<span className="text-white text-sm">{decimal(carta.datos.longitud)}°</span>} />
              <p className="text-white/50 text-xs leading-relaxed">Con estos datos y la hora universal se calcula todo. Si un dato no es el tuyo, pulsa «Cambiar mis datos».</p>
            </div>

            <div className={`${card} p-4`}>
              <p className="text-white font-semibold text-sm mb-3">Sigue explorando</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { ruta: '/tus-tres-grandes', nombre: 'Tus Tres Grandes' },
                  { ruta: '/camino-de-vida', nombre: 'Tu Camino de Vida' },
                  { ruta: '/arcano-de-nacimiento', nombre: 'Tu Arcano de Nacimiento' },
                  { ruta: '/retorno-de-saturno', nombre: 'Tu Retorno de Saturno' },
                  { ruta: '/revolucion-solar', nombre: 'Revolución solar' },
                  { ruta: '/mi-identidad', nombre: 'Mi identidad simbólica' },
                ].map(e => (
                  <Link key={e.ruta} to={e.ruta} className="text-white text-xs border border-white/15 rounded-full px-3 py-1.5 hover:border-purple-500/50">{e.nombre}</Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── PLANETAS ── */}
        {vista === 'planetas' && (
          <div className="flex flex-col gap-3">
            {carta.signosDudosos.length > 0 && (
              <div className={`${card} p-4 border-amber-400/40`}>
                <p className="text-amber-300 text-sm font-semibold mb-2">Según la hora, estos astros pudieron estar en otro signo</p>
                <div className="flex flex-col gap-1.5">
                  {carta.signosDudosos.map(d => (
                    <Fila key={d.id} izquierda={<NombrePunto id={d.id} />} derecha={<span className="text-white text-sm">{d.signos[0]} / {d.signos[1]}</span>} />
                  ))}
                </div>
              </div>
            )}
            {[asc, mc].filter((p): p is PuntoNatal => !!p).map(p => (
              <div key={p.id} className={`${card} p-4`}>
                <Fila izquierda={<NombrePunto id={p.id} />} derecha={<span className="text-white font-semibold">{p.signo} {grados(p.grados)}</span>} />
                <p className="text-white/50 text-xs leading-relaxed mt-2">
                  {p.id === 'Ascendente'
                    ? 'Tu ascendente describe cómo te presentas al mundo y cómo te perciben a primera vista.'
                    : 'Tu medio cielo habla de tu vocación y de lo que quieres construir de cara al mundo.'}
                </p>
                {p.id === 'Ascendente' && carta.regenteAscendente && (
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <p className="text-purple-300 text-xs uppercase tracking-widest mb-1.5">Regente del ascendente</p>
                    <Fila izquierda={<NombrePunto id={carta.regenteAscendente.id} />}
                      derecha={<span className="text-white text-sm">{carta.regenteAscendente.signo}{carta.regenteAscendente.casa ? <> · <CasaN n={carta.regenteAscendente.casa} /></> : null}</span>} />
                  </div>
                )}
              </div>
            ))}
            {carta.puntos.map(p => {
              const info = PLANETAS_INFO[p.id]
              return (
                <div key={p.id} className={`${card} p-4`}>
                  <Fila
                    izquierda={<NombrePunto id={p.id} />}
                    derecha={
                      <span className="text-white font-semibold">
                        {p.signo} {grados(p.grados)}
                        {p.retrogrado && p.id !== 'Nodo Norte' && <span className="text-purple-300 ml-1" title="Retrógrado" aria-label="Retrógrado">℞</span>}
                      </span>
                    } />
                  <p className="text-white/50 text-xs mt-1">
                    {info ? info.rige : 'Rumbo de crecimiento'}{p.casa ? <> · <CasaN n={p.casa} /></> : null}
                  </p>
                  {info && <p className="text-white/50 text-xs leading-relaxed mt-2">{info.enSigno(p.signo)}</p>}
                </div>
              )
            })}
            {carta.puntos.some(p => p.retrogrado && p.id !== 'Nodo Norte') && (
              <p className="text-white/50 text-xs leading-relaxed text-center">{NOTA_RETROGRADO}</p>
            )}
            {carta.fortuna && (
              <div className={`${card} p-4`}>
                <Fila izquierda={<NombrePunto id="Parte de la Fortuna" />} derecha={<span className="text-white font-semibold">{carta.fortuna.signo} {grados(carta.fortuna.grados)}</span>} />
                <p className="text-white/50 text-xs mt-1">Punto calculado{carta.fortuna.casa ? <> · <CasaN n={carta.fortuna.casa} /></> : null}</p>
                <p className="text-white/50 text-xs leading-relaxed mt-2">La tradición la asocia con el área donde se busca el bienestar. Puede invitarte a mirar qué te sienta bien en esa área de tu vida.</p>
              </div>
            )}
            <div className={`${card} p-4`}>
              <Fila izquierda={<NombrePunto id="Lilith" />} derecha={<span className="text-white font-semibold">{carta.lilith.signo} {grados(carta.lilith.grados)}</span>} />
              <p className="text-white/50 text-xs mt-1">Luna Negra media{carta.lilith.casa ? <> · <CasaN n={carta.lilith.casa} /></> : null}</p>
              <p className="text-white/50 text-xs leading-relaxed mt-2">Es el punto más lejano de la órbita de la Luna, no un cuerpo físico. Su lectura es moderna y las escuelas no coinciden. Puede invitarte a mirar qué partes de ti has dejado a un lado.</p>
            </div>
          </div>
        )}

        {/* ── CASAS ── */}
        {vista === 'casas' && (
          <div className="flex flex-col gap-3">
            {!carta.casas ? (
              <div className={`${card} p-4`}>
                <p className="text-white font-semibold text-sm mb-1">Las casas necesitan la hora exacta</p>
                <p className="text-white/50 text-xs leading-relaxed">Sin la hora de nacimiento no se pueden calcular. Si puedes averiguarla (el certificado de nacimiento o la familia suelen tenerla), pulsa «Cambiar mis datos» y añádela.</p>
              </div>
            ) : (
              <>
                <div className={`${card} p-3 flex flex-col gap-2`}>
                  <p className="text-white/50 text-xs leading-relaxed">Las 12 casas dividen el cielo en áreas de vida.</p>
                  <Fila izquierda={<span className="text-white/50 text-xs">Sistema de casas</span>} derecha={<span className="text-white text-sm">{carta.sistemaCasas}</span>} />
                </div>
                {carta.casas.map((c, i) => {
                  const idx = Math.floor(c / 30)
                  const dentro = carta.puntos.filter(p => p.casa === i + 1)
                  return (
                    <div key={i} className={`${card} p-4`}>
                      <Fila
                        izquierda={<span className="text-white font-semibold text-sm"><CasaN n={i + 1} /></span>}
                        derecha={<span className="text-white text-sm">{GLIFO_SIGNO[idx] + TEXTO} {SIGNOS[idx]} {grados(c - idx * 30)}</span>} />
                      <p className="text-purple-300 text-xs mt-0.5">{CASAS_ASTROLOGICAS[i].area}</p>
                      {dentro.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {dentro.map(p => (
                            <span key={p.id} className="text-white text-xs border border-white/15 rounded-full px-2.5 py-1">
                              <span className="text-purple-300">{glifo(p.id)}</span> {p.id}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </>
            )}
          </div>
        )}

        {/* ── ASPECTOS ── */}
        {vista === 'aspectos' && (
          <div className="flex flex-col gap-3">
            <div className={`${card} p-4 flex flex-col gap-2.5`}>
              <p className="text-white font-semibold text-sm">Elementos</p>
              {ELEMENTOS.map(e => <Barra key={e} etiqueta={e} valor={carta.elementos[e]} total={totalEl} />)}
              <p className="text-white font-semibold text-sm mt-2">Modalidades</p>
              {MODALIDADES.map(m => <Barra key={m} etiqueta={m} valor={carta.modalidades[m]} total={totalEl} />)}
              <Fila izquierda={<span className="text-white/50 text-xs">Elemento dominante</span>} derecha={<span className="text-white text-sm">{dominante}</span>} />
              <Fila izquierda={<span className="text-white/50 text-xs">Modalidad dominante</span>} derecha={<span className="text-white text-sm">{modDominante}</span>} />
            </div>

            <div className={`${card} p-4 flex flex-col gap-2.5`}>
              <p className="text-white font-semibold text-sm">Polaridad</p>
              {POLARIDADES.map(pl => <Barra key={pl} etiqueta={pl} valor={carta.polaridades[pl]} total={totalEl} />)}
              <p className="text-white/50 text-xs leading-relaxed">{lecturaPolaridad}</p>
              <p className="text-white/50 text-xs leading-relaxed">Masculino y femenino son los polos tradicionales del yang y el yin; no hablan de género.</p>
            </div>

            <div className={`${card} p-4 flex flex-col gap-2.5`}>
              <p className="text-white font-semibold text-sm">Cuadrantes</p>
              {carta.cuadrantes ? (
                <>
                  {carta.cuadrantes.map((n, i) => <Barra key={i} etiqueta={t('Cuadrante {0}', [String(i + 1)])} valor={n} total={totalCuad} />)}
                  <p className="text-white/50 text-xs leading-relaxed">{lecturaCuadrante}</p>
                  <p className="text-white/50 text-xs leading-relaxed">Los cuadrantes agrupan las casas de tres en tres. Es una lectura para pensar, no una predicción.</p>
                </>
              ) : (
                <p className="text-white/50 text-xs leading-relaxed">Los cuadrantes necesitan la hora de nacimiento para colocar los planetas en las casas.</p>
              )}
            </div>

            <p className="text-purple-300 text-xs uppercase tracking-widest mt-1">Aspectos entre planetas</p>
            {carta.aspectos.length === 0 && <p className="text-white/50 text-sm">Esta carta no tiene aspectos mayores dentro de los orbes.</p>}
            {carta.aspectos.map((a, i) => (
              <div key={i} className={`${card} p-3`}>
                <div className="flex items-center justify-between gap-2">
                  <NombrePunto id={a.a} />
                  <span className="text-purple-300 text-lg" aria-hidden="true">{SIMBOLO_ASPECTO[a.tipo] + TEXTO}</span>
                  <NombrePunto id={a.b} />
                </div>
                <p className="text-white/50 text-xs text-center mt-1">{NOMBRE_ASPECTO[a.tipo]} · orbe {grados(a.orbe)}</p>
              </div>
            ))}
            {carta.aspectos.length > 0 && (
              <div className={`${card} p-4 flex flex-col gap-2`}>
                <p className="text-white font-semibold text-sm">Qué significa cada aspecto</p>
                {ASPECTOS.filter(a => carta.aspectos.some(x => x.tipo === a.id)).map(a => (
                  <p key={a.id} className="text-white/50 text-xs leading-relaxed">
                    <span className="text-purple-300">{a.simbolo + TEXTO}</span> <span className="text-white">{a.nombre}</span>. {SENTIDO_ASPECTO[a.id]}
                  </p>
                ))}
              </div>
            )}
            <p className="text-white/50 text-xs text-center leading-relaxed">Orbes: 8° con el Sol o la Luna, 6° entre el resto de planetas, 4° en los sextiles y 5° con el ascendente y el medio cielo.</p>
          </div>
        )}

        {/* ── TRÁNSITOS ── */}
        {vista === 'transitos' && (
          <div className="flex flex-col gap-3">
            <div className={`${card} p-4`}>
              <p className="text-white font-semibold text-sm mb-1">El cielo de hoy sobre tu carta</p>
              <p className="text-white/50 text-xs leading-relaxed">Son los aspectos que hoy hacen los planetas del cielo a los puntos de tu carta. Son un tema para observar y pensar, no una predicción. La Luna no se incluye: cambia cada pocas horas.</p>
            </div>
            {transitos.length === 0 && <p className="text-white/50 text-sm text-center">Hoy ningún planeta hace un aspecto cercano a tu carta.</p>}
            {transitos.map((x, i) => (
              <div key={i} className={`${card} p-3`}>
                <div className="flex items-center justify-between gap-2">
                  <NombrePunto id={x.transito} />
                  <span className="text-purple-300 text-lg" aria-hidden="true">{SIMBOLO_ASPECTO[x.tipo] + TEXTO}</span>
                  <NombrePunto id={x.natal} />
                </div>
                <p className="text-white/50 text-xs text-center mt-1">{NOMBRE_ASPECTO[x.tipo]} · orbe {grados(x.orbe)}</p>
              </div>
            ))}
            {proximoRetorno && (
              <div className={`${card} p-4 border-purple-500/50`}>
                <p className="text-purple-300 text-xs uppercase tracking-widest mb-1">Tu próximo cumpleaños astrológico</p>
                <p className="text-white font-semibold">{new Intl.DateTimeFormat(localeActual(), carta.horaConocida ? { dateStyle: 'long', timeStyle: 'short' } : { dateStyle: 'long' }).format(proximoRetorno)}</p>
                <p className="text-white/50 text-xs mt-1 leading-relaxed">El instante exacto en que el Sol vuelve al grado y minuto donde estaba cuando naciste, en la hora de tu dispositivo.</p>
                {!carta.horaConocida && <p className="text-white/50 text-xs mt-1 leading-relaxed">Sin la hora de nacimiento, el día puede variar en uno.</p>}
              </div>
            )}
          </div>
        )}

        {/* ── LECTURA IA ── */}
        {vista === 'lectura' && (
          <div className="flex flex-col gap-4">
            {!generado ? (
              <div className="flex flex-col gap-4 items-center text-center">
                <p className="text-6xl">🌌</p>
                <p className="text-white text-sm leading-relaxed">
                  {carta?.ascendente
                    ? t('Tu Sol está en {0}, tu Luna en {1} y tu ascendente en {2}. Si quieres, puedes pedir una lectura de cinco párrafos que una esas tres piezas con tus planetas, tus casas y tus aspectos más exactos, y que termina con una pregunta para que te la lleves.', [traducir(sol?.signo ?? ''), traducir(luna?.signo ?? ''), traducir(carta.ascendente.signo)])
                    : t('Tu Sol está en {0} y tu Luna en {1}. Si quieres, puedes pedir una lectura de cinco párrafos que una esas dos piezas con tus planetas y tus aspectos más exactos, y que termina con una pregunta para que te la lleves.', [traducir(sol?.signo ?? ''), traducir(luna?.signo ?? '')])}
                </p>
                <p className="text-white/50 text-sm leading-relaxed">Para escribirla solo se usan las posiciones de tu carta (signos, grados, casas y aspectos): tu nombre, tu fecha y tu lugar de nacimiento no se envían.</p>
                <button onClick={generarLectura} className={botonPrincipal}>Generar mi lectura</button>
              </div>
            ) : (
              <div className={`${card} p-5`}>
                <p className="text-purple-300 text-xs tracking-widest uppercase mb-3">Tu carta natal</p>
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
                <Compartir titulo={asc ? t('Mi Carta Natal · {0} · AC {1}', [t(sol?.signo ?? ''), t(asc.signo)]) : t('Mi Carta Natal · {0}', [t(sol?.signo ?? '')])} texto={interpretacion} hashtags={['CartaNatal', 'Semitua', 'Astrologia']} />
              </>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  )
}
