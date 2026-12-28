// src/pages/MiIdentidad.tsx
// ============================================================
// Semitua — Mi identidad simbólica
// Con la fecha de nacimiento (y, si se sabe, la hora y la ciudad) junta en una tarjeta lo que calculan las demás herramientas públicas:
// Sol, Luna y Ascendente, camino de vida, arcano de nacimiento, animal y elemento chinos, piedra del mes y el último resultado del
// test del elemento. Todo se calcula en el navegador (src/lib/miIdentidad.ts): sin IA, sin red y sin coste por visita. La fecha, la
// hora y el lugar no salen del dispositivo. Es un retrato simbólico para reflexionar, nunca una predicción ni una definición.
// ============================================================

import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import SelectorCiudad from '../components/SelectorCiudad'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { zonaValida, type Ciudad } from '../lib/ciudades'
import { FECHA_MAXIMA, FECHA_MINIMA, TEXTO_NOTA, calcularIdentidad, fechaValida, leerResultadoElemento, type Identidad, type ResultadoElemento } from '../lib/miIdentidad'
import { GLIFOS, ICONO_ROL, PALABRAS, rutaDe as rutaTresGrandes, type Signo } from '../lib/tresGrandes'
import { FICHAS as FICHAS_CAMINO, rutaDe as rutaCamino } from '../lib/caminoDeVida'
import { rutaDeArcano } from '../lib/arcanoDeNacimiento'
import { rutaDeAnimal, fichaDe } from '../lib/horoscopoChino'
import { nombreDeMes, rutaDeMes } from '../lib/piedraDeNacimiento'
import { FICHAS as FICHAS_ELEMENTO, rutaDeElemento } from '../lib/testElemento'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'mi-identidad'
const CLAVE_DATOS = 'cartaNatalDatos' // el mismo que la carta natal y «Tus tres grandes»: se escribe la fecha una sola vez
const CLAVE_ELEMENTO = 'testElementoResultado'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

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

function leerElemento(): ResultadoElemento | null {
  try { return leerResultadoElemento(localStorage.getItem(CLAVE_ELEMENTO)) } catch { return null }
}

function zonaDelDispositivo(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}

// ── Piezas ───────────────────────────────────────────────────

function Fila({ icono, etiqueta, valor, detalle, a }: { icono: ReactNode; etiqueta: string; valor: string; detalle?: string; a?: string }) {
  const cuerpo = (
    <>
      <span aria-hidden="true" className="text-2xl leading-none w-9 text-center shrink-0">{icono}</span>
      <span className="min-w-0 flex-1 flex flex-col">
        <span className="text-purple-300 text-xs tracking-widest uppercase">{etiqueta}</span>
        <span className="text-white font-semibold text-base leading-snug">{valor}</span>
        {detalle && <span className="text-white/50 text-xs leading-relaxed">{detalle}</span>}
      </span>
      {a && <span aria-hidden="true" className="text-white/50 text-lg shrink-0">›</span>}
    </>
  )
  const base = 'flex items-center gap-3 py-3'
  return a
    ? <Link to={a} className={`${base} rounded-2xl transition hover:bg-white/5 ${FOCO}`}>{cuerpo}</Link>
    : <div className={base}>{cuerpo}</div>
}

const nombreSigno = (s: Signo) => `${GLIFOS[s]} ${traducir(s)}`

// ── Página ───────────────────────────────────────────────────

export default function MiIdentidad() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [guardado] = useState(leerGuardado)
  const [fecha, setFecha] = useState(guardado.fecha ?? '')
  const [hora, setHora] = useState(guardado.hora ?? '')
  const [sinHora, setSinHora] = useState(!!guardado.sinHora)
  const [ciudad, setCiudad] = useState<Ciudad | null>(guardado.ciudad ?? null)
  const [identidad, setIdentidad] = useState<Identidad | null>(null)
  const [elemento, setElemento] = useState<ResultadoElemento | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (!fechaValida(fecha, hoyISO())) return setError('Esa fecha no es válida: usa una entre 1901 y hoy.')
    const conHora = !sinHora && /^\d{2}:\d{2}$/.test(hora)
    if (!sinHora && !conHora) return setError('Escribe la hora o marca que no la sabes.')
    if (conHora && !ciudad) return setError('Elige la ciudad de nacimiento para calcular el ascendente.')
    guardar({ fecha, hora, sinHora, ciudad })
    const r = calcularIdentidad({
      fecha, hora: conHora ? hora : null,
      zona: ciudad?.zona ?? zonaDelDispositivo(), latitud: ciudad?.latitud ?? 0, longitud: ciudad?.longitud ?? 0,
    }, hoyISO())
    if (!r) return setError('Esa fecha no es válida: usa una entre 1901 y hoy.')
    setIdentidad(r)
    setElemento(leerElemento())
    setTimeout(() => document.getElementById('tarjeta-identidad')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // Texto para compartir: las piezas que no dudan, separadas por «·»
  const textoCompartir = (() => {
    if (!identidad) return ''
    const { tresGrandes: g, camino, arcano, chino, mes } = identidad
    return [
      g.solDudoso ? null : t('Sol en {0}', [traducir(g.sol.signo)]),
      g.lunaDudosa ? null : t('Luna en {0}', [traducir(g.luna.signo)]),
      g.ascendente ? t('Ascendente en {0}', [traducir(g.ascendente.signo)]) : null,
      t('Camino de vida {0}', [camino.numero]),
      arcano.principal.nombre,
      `${traducir(chino.animal)} (${traducir(chino.elemento)})`,
      traducir(mes.piedra.nombre),
      elemento ? traducir(FICHAS_ELEMENTO[elemento.principal].nombre) : null,
    ].filter(Boolean).join(' · ')
  })()

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Mi identidad simbólica" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/mi-identidad.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Mi identidad simbólica</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Tu fecha de nacimiento vista por varias tradiciones a la vez: Sol, Luna, número, arcano, animal chino y piedra en una sola tarjeta que puedes guardar o compartir.</p>
        </div>

        <div className={`${card} p-4 flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className="text-purple-300 text-xs tracking-widest uppercase">Fecha de nacimiento</span>
            <input type="date" value={fecha} min={FECHA_MINIMA} max={FECHA_MAXIMA < hoyISO() ? FECHA_MAXIMA : hoyISO()} onChange={e => setFecha(e.target.value)} className={campo} style={{ colorScheme: 'dark' }} />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-purple-300 text-xs tracking-widest uppercase">Hora de nacimiento</span>
            <input type="time" value={hora} disabled={sinHora} onChange={e => setHora(e.target.value)} className={`${campo} disabled:opacity-40`} style={{ colorScheme: 'dark' }} aria-label="Hora de nacimiento" />
            <label className="flex items-center gap-2 text-white text-sm py-1">
              <input type="checkbox" checked={sinHora} onChange={e => setSinHora(e.target.checked)} className="w-5 h-5 accent-purple-600" />
              No sé mi hora de nacimiento
            </label>
            {sinHora && <p className="text-white/50 text-xs leading-relaxed">Sin hora no hay ascendente, y la Luna puede caer en dos signos.</p>}
          </div>

          {!sinHora && (
            <div className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Lugar de nacimiento</span>
              <SelectorCiudad lugar={ciudad} onElegir={setCiudad} />
            </div>
          )}
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Ver mi identidad simbólica</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha, hora y lugar no se envían a ningún sitio. Se guardan solo en este navegador para que no tengas que repetirlos.
        </p>

        {identidad && (
          <section id="tarjeta-identidad" className="flex flex-col gap-4 scroll-mt-4" aria-label={t('Tu identidad simbólica')}>
            <div className={`${card} border-purple-500/50 p-4 flex flex-col divide-y divide-white/10`}>
              <h2 className="text-white font-bold text-lg pb-3">Tu identidad simbólica</h2>

              <Fila
                icono={ICONO_ROL.sol} etiqueta="Tu Sol"
                valor={identidad.tresGrandes.solDudoso ? t('Entre {0} y {1}', [traducir(identidad.tresGrandes.solDudoso[0]), traducir(identidad.tresGrandes.solDudoso[1])]) : nombreSigno(identidad.tresGrandes.sol.signo)}
                detalle={identidad.tresGrandes.solDudoso ? undefined : PALABRAS[identidad.tresGrandes.sol.signo]}
                a={identidad.tresGrandes.solDudoso ? undefined : rutaTresGrandes('sol', identidad.tresGrandes.sol.signo)}
              />
              <Fila
                icono={ICONO_ROL.luna} etiqueta="Tu Luna"
                valor={identidad.tresGrandes.lunaDudosa ? t('Entre {0} y {1}', [traducir(identidad.tresGrandes.lunaDudosa[0]), traducir(identidad.tresGrandes.lunaDudosa[1])]) : nombreSigno(identidad.tresGrandes.luna.signo)}
                detalle={identidad.tresGrandes.lunaDudosa ? undefined : PALABRAS[identidad.tresGrandes.luna.signo]}
                a={identidad.tresGrandes.lunaDudosa ? undefined : rutaTresGrandes('luna', identidad.tresGrandes.luna.signo)}
              />
              {identidad.tresGrandes.ascendente && (
                <Fila
                  icono={ICONO_ROL.ascendente} etiqueta="Tu Ascendente" valor={nombreSigno(identidad.tresGrandes.ascendente.signo)}
                  detalle={PALABRAS[identidad.tresGrandes.ascendente.signo]} a={rutaTresGrandes('ascendente', identidad.tresGrandes.ascendente.signo)}
                />
              )}
              <Fila icono="🔢" etiqueta="Camino de vida" valor={String(identidad.camino.numero)} detalle={FICHAS_CAMINO[identidad.camino.numero].titulo} a={rutaCamino(identidad.camino.numero)} />
              <Fila icono="🃏" etiqueta="Arcano de nacimiento" valor={identidad.arcano.principal.nombre} detalle={identidad.arcano.principal.keywords} a={rutaDeArcano(identidad.arcano.principal)} />
              {identidad.arcano.alma.indice !== identidad.arcano.principal.indice && (
                <Fila icono="✨" etiqueta="Tu arcano del alma" valor={identidad.arcano.alma.nombre} detalle={identidad.arcano.alma.keywords} a={rutaDeArcano(identidad.arcano.alma)} />
              )}
              <Fila
                icono={fichaDe(identidad.chino.animal).caracter} etiqueta="Año chino" valor={traducir(identidad.chino.animal)}
                detalle={`${traducir(identidad.chino.elemento)} · ${traducir(identidad.chino.polaridad === 'yang' ? 'Yang' : 'Yin')}`} a={rutaDeAnimal(identidad.chino.animal)}
              />
              <Fila
                icono="💎" etiqueta="Piedra de nacimiento" valor={traducir(identidad.mes.piedra.nombre)}
                detalle={nombreDeMes(identidad.mes.mes, localeActual(), true)} a={rutaDeMes(identidad.mes)}
              />
              {elemento ? (
                <Fila
                  icono={FICHAS_ELEMENTO[elemento.principal].emoji} etiqueta="Tu elemento" valor={traducir(FICHAS_ELEMENTO[elemento.principal].nombre)}
                  detalle={elemento.secundario ? t('Y de segundo, {0}', [traducir(FICHAS_ELEMENTO[elemento.secundario].nombre)]) : FICHAS_ELEMENTO[elemento.principal].lema}
                  a={rutaDeElemento(elemento.principal)}
                />
              ) : (
                <Fila icono="🔥" etiqueta="Tu elemento" valor="Aún sin descubrir" detalle="Haz el test del elemento y aparecerá aquí." a="/test-del-elemento" />
              )}
            </div>

            <Compartir titulo="Mi identidad simbólica" texto={textoCompartir} hashtags={['Semitua', 'Astrologia']} />
            <Link to="/carta-natal" className="bg-[#0d0015] border border-white/15 rounded-2xl py-4 text-center text-white text-sm">Ver mi carta natal completa</Link>
          </section>
        )}

        <p className="text-white/50 text-xs leading-relaxed text-center">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
