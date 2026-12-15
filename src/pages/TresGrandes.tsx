// src/pages/TresGrandes.tsx
// ============================================================
// Semitua — Tus tres grandes: Sol, Luna y Ascendente
// Con la fecha (y, si se sabe, la hora y la ciudad) de nacimiento calcula los tres signos más citados de la carta natal
// y los explica. Además, una página por combinación (/tus-tres-grandes/luna-en-escorpio). Todo se calcula en el navegador
// (src/lib/tresGrandes.ts): sin IA y sin coste por visita. La fecha, la hora y el lugar no salen del dispositivo.
// Es una invitación a reflexionar, nunca una predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import SelectorCiudad from '../components/SelectorCiudad'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { zonaValida, type Ciudad } from '../lib/ciudades'
import {
  EXPLICACION_ROL, GLIFOS, ICONO_ROL, LEMA_ROL, NOMBRE_ROL, PALABRAS, REGENTE, ROLES, RUTA_TRES_GRANDES, SEO_TRES_GRANDES, SIGNOS, TEXTOS,
  calcularTresGrandes, elementoDe, modalidadDe, parsearSlug, rutaDe, seoDeRol, type PosicionSigno, type Rol, type Signo, type TresGrandes as Resultado,
} from '../lib/tresGrandes'

const HERRAMIENTA = 'tus-tres-grandes'
const CLAVE_DATOS = 'cartaNatalDatos' // el mismo que la carta natal: se escribe la fecha una sola vez
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const enlace = `bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`

const ETIQUETA: Record<Rol, string> = { sol: 'Tu Sol', luna: 'Tu Luna', ascendente: 'Tu Ascendente' }
const CALCULA: Record<Rol, string> = { sol: 'Calcula tu Sol', luna: 'Calcula tu Luna', ascendente: 'Calcula tu Ascendente' }
const TITULO: Record<Rol, (signo: string) => string> = {
  sol: s => t('Sol en {0}', [s]),
  luna: s => t('Luna en {0}', [s]),
  ascendente: s => t('Ascendente en {0}', [s]),
}
const tituloDe = (rol: Rol, signo: Signo) => TITULO[rol](traducir(signo))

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

function zonaDelDispositivo(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}

// ── Piezas ───────────────────────────────────────────────────

function SignoGrande({ s, grados }: { s: Signo; grados?: number }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span aria-hidden="true" className="text-purple-300 text-2xl">{GLIFOS[s]}</span>
      <span className="text-white font-bold text-2xl">{s}</span>
      {grados !== undefined && <span className="text-white/50 text-sm tabular-nums">{`${Math.floor(grados)}°`}</span>}
    </span>
  )
}

/** Una de las tres tarjetas del resultado. Si el signo es dudoso (sin hora), enseña las dos lecturas. */
function TarjetaResultado({ rol, pos, dudoso }: { rol: Rol; pos: PosicionSigno | null; dudoso: [Signo, Signo] | null }) {
  const cabecera = (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="text-3xl leading-none">{ICONO_ROL[rol]}</span>
      <div>
        <h3 className="text-purple-300 text-xs tracking-widest uppercase">{ETIQUETA[rol]}</h3>
        <p className="text-white/50 text-xs">{LEMA_ROL[rol]}</p>
      </div>
    </div>
  )

  if (!pos) {
    return (
      <article className={`${card} p-5 flex flex-col gap-3`}>
        {cabecera}
        <p className="text-white/80 text-sm leading-relaxed">El ascendente necesita la hora y la ciudad de nacimiento. Si las sabes, añádelas arriba y vuelve a calcular.</p>
      </article>
    )
  }

  const opciones: { signo: Signo; grados?: number }[] = dudoso ? dudoso.map(s => ({ signo: s })) : [{ signo: pos.signo, grados: pos.grados }]
  return (
    <article className={`${card} border-purple-500/50 p-5 flex flex-col gap-4`}>
      {cabecera}
      {dudoso && (
        <p className="text-amber-300 text-xs leading-relaxed">
          {rol === 'sol'
            ? t('Naciste el día en que el Sol cambia de signo: estuvo en {0} y pasó a {1}. Sin la hora exacta no podemos saber cuál es el tuyo; mira las dos lecturas.', [traducir(dudoso[0]), traducir(dudoso[1])])
            : t('El día que naciste la Luna cambió de signo: estuvo en {0} y pasó a {1}. Sin la hora exacta no podemos saber cuál es la tuya; mira las dos lecturas.', [traducir(dudoso[0]), traducir(dudoso[1])])}
        </p>
      )}
      {opciones.map(o => (
        <div key={o.signo} className="flex flex-col gap-2">
          <SignoGrande s={o.signo} grados={o.grados} />
          <p className="text-white/80 text-sm leading-relaxed">{TEXTOS[rol][o.signo]}</p>
          <Link to={rutaDe(rol, o.signo)} className={`text-purple-300 text-sm underline self-start py-1 ${FOCO}`}>{`${tituloDe(rol, o.signo)} →`}</Link>
        </div>
      ))}
    </article>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function TresGrandes() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const parsed = slug === undefined ? null : parsearSlug(slug)

  const [guardado] = useState(leerGuardado)
  const [fecha, setFecha] = useState(guardado.fecha ?? '')
  const [hora, setHora] = useState(guardado.hora ?? '')
  const [sinHora, setSinHora] = useState(!!guardado.sinHora)
  const [ciudad, setCiudad] = useState<Ciudad | null>(guardado.ciudad ?? null)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && !parsed) return
    registrarSeo(pathname, parsed ? seoDeRol(parsed.rol, parsed.signo) : SEO_TRES_GRANDES)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, parsed?.rol, parsed?.signo]) // eslint-disable-line react-hooks/exhaustive-deps

  if (slug !== undefined && !parsed) return <Navigate to={RUTA_TRES_GRANDES} replace />

  const calcular = () => {
    setError('')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setError('Escribe tu fecha de nacimiento.')
    if (fecha > hoyISO() || fecha < '1800-01-01') return setError('Esa fecha no es válida: usa una entre 1800 y hoy.')
    const conHora = !sinHora && /^\d{2}:\d{2}$/.test(hora)
    if (!sinHora && !conHora) return setError('Escribe la hora o marca que no la sabes.')
    if (conHora && !ciudad) return setError('Elige la ciudad de nacimiento para calcular el ascendente.')
    guardar({ fecha, hora, sinHora, ciudad })
    setResultado(calcularTresGrandes({
      fecha, hora: conHora ? hora : null,
      zona: ciudad?.zona ?? zonaDelDispositivo(), latitud: ciudad?.latitud ?? 0, longitud: ciudad?.longitud ?? 0,
    }))
    setTimeout(() => document.getElementById('resultado-tres-grandes')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // ── Página de una combinación ───────────────────────────────
  if (parsed) {
    const { rol, signo } = parsed
    const otros = ROLES.filter(r => r !== rol)
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Tus tres grandes" rutaAtras={RUTA_TRES_GRANDES} />

          <div className="text-center">
            <p aria-hidden="true" className="text-5xl leading-none mb-3">{ICONO_ROL[rol]}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{tituloDe(rol, signo)}</h1>
            <p className="text-purple-300 text-sm mt-2">{PALABRAS[signo]}</p>
          </div>

          <section className={`${card} p-5 flex flex-col gap-4`}>
            <p className="text-white/80 text-sm leading-relaxed">{TEXTOS[rol][signo]}</p>
            <div className="border-t border-white/15 pt-4 grid grid-cols-3 gap-3">
              <div>
                <p className="text-purple-300 text-xs tracking-widest uppercase">Elemento</p>
                <p className="text-white text-sm font-semibold mt-1">{elementoDe(signo)}</p>
              </div>
              <div>
                <p className="text-purple-300 text-xs tracking-widest uppercase">Modalidad</p>
                <p className="text-white text-sm font-semibold mt-1">{modalidadDe(signo)}</p>
              </div>
              <div>
                <p className="text-purple-300 text-xs tracking-widest uppercase">Regente</p>
                <p className="text-white text-sm font-semibold mt-1">{REGENTE[signo]}</p>
              </div>
            </div>
          </section>

          <section className={`${card} p-5 flex flex-col gap-3`}>
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">{NOMBRE_ROL[rol]}</h2>
            <p className="text-white/80 text-sm leading-relaxed">{EXPLICACION_ROL[rol]}</p>
            <Link to={RUTA_TRES_GRANDES} className="w-full text-center bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full">
              {CALCULA[rol]}
            </Link>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">{t('Más de {0}', [traducir(signo)])}</h2>
            <div className="grid grid-cols-2 gap-3">
              {otros.map(r => <Link key={r} to={rutaDe(r, signo)} className={enlace}>{tituloDe(r, signo)}</Link>)}
            </div>
          </section>

          <nav aria-label={t(NOMBRE_ROL[rol])} className="flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">{NOMBRE_ROL[rol]}</h2>
            <div className="flex flex-wrap justify-center gap-2">
              {SIGNOS.map(s => (
                <Link key={s} to={rutaDe(rol, s)} aria-current={s === signo ? 'page' : undefined}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${s === signo ? 'border-purple-500/50 text-white' : 'border-white/15 text-white/50 hover:text-white'} ${FOCO}`}>{s}</Link>
              ))}
            </div>
          </nav>

          <Compartir titulo={tituloDe(rol, signo)} texto={TEXTOS[rol][signo]} hashtags={['Semitua', 'Astrologia']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ningún signo te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Calculadora ──────────────────────────────────────────────
  const textoCompartir = resultado
    ? [
        resultado.solDudoso ? null : tituloDe('sol', resultado.sol.signo),
        resultado.lunaDudosa ? null : tituloDe('luna', resultado.luna.signo),
        resultado.ascendente ? tituloDe('ascendente', resultado.ascendente.signo) : null,
      ].filter(Boolean).join(' · ')
    : ''

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Tus tres grandes" rutaAtras="/tradiciones" />

        <div className="text-center">
          <p aria-hidden="true" className="text-4xl leading-none mb-3">☀️ 🌙 🌅</p>
          <h1 className="text-white font-bold text-2xl leading-snug">Tus tres grandes</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Sol, Luna y Ascendente: los tres signos que más se citan de una carta natal. Descubre los tuyos con tu fecha, tu hora y tu ciudad de nacimiento.</p>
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
            {sinHora && <p className="text-white/50 text-xs leading-relaxed">Sin hora no hay ascendente, y la Luna puede caer en dos signos.</p>}
          </div>

          {!sinHora && (
            <div className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Lugar de nacimiento</span>
              <SelectorCiudad lugar={ciudad} onElegir={setCiudad} />
              <p className="text-white/50 text-xs">Ciudades: GeoNames (CC BY 4.0)</p>
            </div>
          )}
        </div>

        {error && <p className="text-rose-300 text-sm text-center" role="alert">{error}</p>}

        <button onClick={calcular} className={botonPrincipal}>Calcular mis tres grandes</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          El cálculo se hace en tu dispositivo: tu fecha, hora y lugar no se envían a ningún sitio. Se guardan solo en este navegador para que no tengas que repetirlos.
        </p>

        {resultado && (
          <section id="resultado-tres-grandes" className="flex flex-col gap-4 scroll-mt-4">
            {resultado.avisoHorario && (
              <div className={`${card} p-3 border-amber-400/40`}>
                <p className="text-amber-300 text-xs leading-relaxed">
                  {resultado.avisoHorario === 'ambigua'
                    ? 'Esa hora local se repitió el día del cambio de horario. Hemos usado la primera: si fue la segunda, el ascendente cambia.'
                    : 'Esa hora local no existió el día del cambio de horario. La hemos corregido como hizo el reloj.'}
                </p>
              </div>
            )}
            <TarjetaResultado rol="sol" pos={resultado.sol} dudoso={resultado.solDudoso} />
            <TarjetaResultado rol="luna" pos={resultado.luna} dudoso={resultado.lunaDudosa} />
            <TarjetaResultado rol="ascendente" pos={resultado.ascendente} dudoso={null} />
            {textoCompartir && <Compartir titulo="Mis tres grandes" texto={textoCompartir} hashtags={['Semitua', 'Astrologia']} />}
            <Link to="/carta-natal" className={`${enlace} py-4 text-sm`}>Ver mi carta natal completa</Link>
          </section>
        )}

        <section className="flex flex-col gap-4">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Explora cada signo</h2>
          {ROLES.map(rol => (
            <div key={rol} className={`${card} p-5 flex flex-col gap-3`}>
              <h3 className="text-white font-semibold text-base"><span aria-hidden="true">{ICONO_ROL[rol]}</span> {NOMBRE_ROL[rol]}</h3>
              <p className="text-white/80 text-sm leading-relaxed">{EXPLICACION_ROL[rol]}</p>
              <div className="flex flex-wrap gap-2">
                {SIGNOS.map(s => (
                  <Link key={s} to={rutaDe(rol, s)} className={`rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 transition hover:border-purple-500/50 hover:text-white ${FOCO}`}>{s}</Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
