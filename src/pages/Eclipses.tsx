// src/pages/Eclipses.tsx
// ============================================================
// Semitua — Eclipses desde tu ciudad
// Los eclipses de 2026 a 2031 y cómo se ven desde la ciudad elegida: hora de cada fase, cuánto se cubre el Sol y si el
// astro está sobre el horizonte. Una página por eclipse (/eclipses/2027-08-02-solar). Todo se calcula en el navegador
// (src/lib/eclipses.ts): sin IA y sin coste por visita. Información astronómica y reflexión, nunca predicción.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import SelectorCiudad from '../components/SelectorCiudad'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { guardarCiudad, leerCiudadGuardada, type Ciudad } from '../lib/ciudades'
import FotoTradicion from '../components/FotoTradicion'
import {
  DESCRIPCION_CLASE, ICONO, NOMBRE_CLASE, NOMBRE_EVENTO, RUTA_ECLIPSES, SEO_ECLIPSES, TRADICION_TIPO,
  claveEvento, eclipsePorId, eclipsesDelPeriodo, proximosDesde, proximoEclipse, rutaDeEclipse, seoDeEclipse, tablaDeCiudades, visibilidadPorCiudad, vistaDesde,
  type Eclipse, type Vista,
} from '../lib/eclipses'

const HERRAMIENTA = 'eclipses'
const CLAVE_LUGAR = 'lugarEclipses'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const DIA = 86_400_000

/** «86 %», «99,9 %»: nunca redondea hacia el 100 % lo que no es total */
function porcentaje(fraccion: number, locale: string): string {
  const p = fraccion * 100
  const valor = p >= 99 && p < 100 ? Math.floor(p * 10) / 10 : Math.round(p)
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(valor)
}

/** «1 min 54 s» */
function duracion(seg: number): string {
  const m = Math.floor(seg / 60)
  const s = seg % 60
  return m > 0 ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`
}

function AvisoSeguridad({ solo }: { solo?: 'solar' }) {
  return (
    <section className="bg-[#0d0015] border border-[#C8980A]/60 rounded-3xl p-5 flex flex-col gap-3" aria-labelledby="seguridad-eclipse">
      <h2 id="seguridad-eclipse" className="text-[#C8980A] text-xs tracking-widest uppercase">Mirar el Sol sin protección daña los ojos</h2>
      <p className="text-white text-sm leading-relaxed">Un eclipse solar nunca se mira directamente sin protección: puede dañar la retina de forma permanente aunque en el momento no duela.</p>
      <p className="text-white/80 text-sm leading-relaxed">Usa gafas de eclipse con el certificado ISO 12312-2. Las gafas de sol, los cristales ahumados, las radiografías y las cámaras o prismáticos sin filtro no protegen.</p>
      <p className="text-white/80 text-sm leading-relaxed">Solo durante la totalidad de un eclipse total, con el Sol cubierto del todo, se pueden quitar las gafas. En cuanto reaparezca un destello de luz, vuelve a ponértelas. Un eclipse anular o parcial no se puede mirar sin filtro en ningún momento.</p>
      {!solo && <p className="text-white/80 text-sm leading-relaxed">Un eclipse lunar es seguro: se mira a simple vista, sin ninguna protección.</p>}
    </section>
  )
}

export default function Eclipses() {
  const { id } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const locale = localeActual()

  const [lugar, setLugar] = useState<Ciudad | null>(() => leerCiudadGuardada(CLAVE_LUGAR))
  const [ahora, setAhora] = useState(() => new Date())

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // «Ya ha pasado» y la cuenta atrás se ponen al día al volver a la pestaña (y cada cinco minutos)
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 300_000)
    const alVolver = () => { if (document.visibilityState === 'visible') setAhora(new Date()) }
    document.addEventListener('visibilitychange', alVolver)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', alVolver) }
  }, [])

  const eclipse = id === undefined ? null : eclipsePorId(id)

  useEffect(() => {
    if (id !== undefined && !eclipse) return
    registrarSeo(pathname, eclipse ? seoDeEclipse(eclipse, locale) : SEO_ECLIPSES)
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, id, eclipse, locale])

  const elegir = (c: Ciudad) => { setLugar(c); guardarCiudad(CLAVE_LUGAR, c) }

  const zona = lugar?.zona
  const fecha = (f: Date) => f.toLocaleDateString(locale, { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const fechaCorta = (f: Date) => f.toLocaleDateString(locale, { timeZone: zona, day: 'numeric', month: 'long', year: 'numeric' })
  const hora = (f: Date) => f.toLocaleTimeString(locale, { timeZone: zona, hour: '2-digit', minute: '2-digit' })
  const horaZona = (f: Date) => f.toLocaleTimeString(locale, { timeZone: zona, hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })

  const proximos = useMemo(() => (lugar ? proximosDesde(lugar, ahora, 8) : []), [lugar, ahora])
  const vista = useMemo(() => (lugar && eclipse ? vistaDesde(eclipse, lugar) : null), [lugar, eclipse])
  const tabla = useMemo(() => (eclipse && eclipse.tipo === 'solar' ? tablaDeCiudades(eclipse).slice(0, 10) : []), [eclipse])
  const visibles = useMemo(() => (eclipse && eclipse.tipo === 'lunar' ? visibilidadPorCiudad(eclipse) : []), [eclipse])

  if (id !== undefined && !eclipse) return <Navigate to={RUTA_ECLIPSES} replace />

  const todos = eclipsesDelPeriodo()
  const anios = [...new Set(todos.map(e => e.maximo.getUTCFullYear()))]

  /** Una tarjeta de eclipse para las listas */
  const tarjeta = (e: Eclipse, v: Vista | null, destacada = false) => {
    const pasado = +e.maximo < +ahora
    return (
      <li key={e.id}>
        <Link to={rutaDeEclipse(e)} className={`bg-[#0d0015] border rounded-2xl px-4 py-3 flex items-center gap-4 transition hover:border-purple-500/50 ${destacada ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
          <span aria-hidden="true" className="text-3xl leading-none">{ICONO[e.tipo]}</span>
          <span className="flex-1 min-w-0">
            <span className="text-white text-sm font-semibold block">{NOMBRE_EVENTO[claveEvento(e)]}</span>
            <span className="text-white/50 text-xs block first-letter:uppercase">{fecha(v ? v.maximo : e.maximo)}</span>
            {v && v.visibilidad === 'parcial' && <span className="text-purple-300 text-xs block">Se ve solo una parte</span>}
            {pasado && !v && <span className="text-white/50 text-xs block">Ya ha pasado</span>}
          </span>
          {v && (e.tipo === 'solar' || v.clase !== 'penumbral') && v.cubierto > 0 && (
            <span className="text-[#C8980A] text-sm font-bold tabular-nums shrink-0">{`${porcentaje(v.cubierto, locale)} %`}</span>
          )}
        </Link>
      </li>
    )
  }

  // ── Página de un eclipse ─────────────────────────────────────
  if (eclipse) {
    const clave = claveEvento(eclipse)
    const nombre = NOMBRE_EVENTO[clave]
    const pasado = +eclipse.maximo < +ahora
    const i = todos.findIndex(e => e.id === eclipse.id)
    const anterior = todos[i - 1]
    const siguiente = todos[i + 1]
    const solar = eclipse.tipo === 'solar'
    const textoCompartir = t('{0}: {1}.', [t(nombre), fechaCorta(eclipse.maximo)])

    const resumen = (v: Vista): string => {
      if (solar) {
        if (v.clase === 'total') return 'Desde tu ciudad es un eclipse total: el Sol queda cubierto del todo.'
        if (v.clase === 'anular') return 'Desde tu ciudad es un eclipse anular: queda un anillo de Sol alrededor de la Luna.'
        return `Desde tu ciudad es un eclipse parcial: la Luna cubre el ${porcentaje(v.cubierto, locale)} % del Sol.`
      }
      if (v.clase === 'total') return 'Desde tu ciudad la Luna entra del todo en la sombra de la Tierra.'
      if (v.clase === 'parcial') return `Desde tu ciudad la sombra de la Tierra cubre el ${porcentaje(v.cubierto, locale)} % de la Luna.`
      return 'Desde tu ciudad la Luna solo pasa por la penumbra: el cambio es casi imperceptible.'
    }
    const visibilidadTexto = (v: Vista | null): string => {
      if (!v) return solar ? 'Este eclipse solar no se ve desde tu ciudad.' : 'Este eclipse lunar no se ve desde tu ciudad.'
      if (v.visibilidad === 'completa') return 'Se ve de principio a fin.'
      if (v.visibilidad === 'parcial') return solar ? 'Se ve solo una parte: el Sol sale o se pone mientras dura el eclipse.' : 'Se ve solo una parte: la Luna sale o se pone mientras dura el eclipse.'
      return solar ? 'No se ve desde aquí: el Sol está bajo el horizonte mientras dura el eclipse.' : 'No se ve desde aquí: la Luna está bajo el horizonte mientras dura el eclipse.'
    }

    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Los eclipses" rutaAtras={RUTA_ECLIPSES} />

          <div className="text-center">
            <p aria-hidden="true" className="text-5xl leading-none mb-3">{ICONO[eclipse.tipo]}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{nombre}</h1>
            <p className="text-purple-300 text-sm mt-2 first-letter:uppercase">{fecha(eclipse.maximo)}</p>
            {pasado && <p className="text-white/50 text-xs mt-1">Ya ha pasado</p>}
          </div>

          <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
            <p className="text-white/80 text-sm leading-relaxed">{DESCRIPCION_CLASE[clave]}</p>
            <div className="border-t border-white/15 pt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-purple-300 text-xs tracking-widest uppercase">Máximo del eclipse</p>
                <p className="text-white text-sm font-semibold mt-1 tabular-nums">{horaZona(eclipse.maximo)}</p>
              </div>
              <div>
                <p className="text-purple-300 text-xs tracking-widest uppercase">Signo del eclipse</p>
                <p className="text-white text-sm font-semibold mt-1"><span>{eclipse.signo}</span> <span className="tabular-nums">{`${eclipse.grados}°`}</span></p>
              </div>
            </div>
          </section>

          {solar ? <AvisoSeguridad solo="solar" /> : (
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
              <p className="text-white/80 text-sm leading-relaxed">Un eclipse lunar es seguro: se mira a simple vista, sin ninguna protección. Si te acompaña un cielo despejado, basta con salir y mirar hacia la Luna.</p>
            </section>
          )}

          {/* Desde tu ciudad */}
          <SelectorCiudad lugar={lugar} onElegir={elegir} />
          {lugar && (
            <section className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5 flex flex-col gap-4">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase">{`Cómo se ve desde ${lugar.nombre}`}</h2>
              {vista ? (
                <>
                  <p className="text-white text-base font-semibold leading-snug">{resumen(vista)}</p>
                  <p className={`text-sm leading-relaxed ${vista.visibilidad === 'ninguna' ? 'text-[#C8980A]' : 'text-white/80'}`}>{visibilidadTexto(vista)}</p>
                  {vista.duracionTotalSeg !== null && (
                    <div>
                      <p className="text-purple-300 text-xs tracking-widest uppercase">{solar ? (vista.clase === 'anular' ? 'Duración de la fase anular' : 'Duración de la totalidad') : 'Duración de la totalidad lunar'}</p>
                      <p className="text-[#C8980A] text-2xl font-bold tabular-nums mt-1">{duracion(vista.duracionTotalSeg)}</p>
                    </div>
                  )}
                  <ul className="flex flex-col">
                    {vista.fases.map(f => (
                      <li key={f.clave} className="flex items-center gap-3 py-2 border-b border-white/10 last:border-b-0">
                        <span className={`text-sm flex-1 ${f.clave === 'Máximo' ? 'text-white font-semibold' : 'text-white/80'}`}>{f.clave}</span>
                        {f.altura <= 0 && <span className="text-white/50 text-xs">Bajo el horizonte</span>}
                        <span className={`text-sm tabular-nums ${f.altura <= 0 ? 'text-white/50' : 'text-white'}`}>{hora(f.fecha)}</span>
                      </li>
                    ))}
                  </ul>
                  {vista.alturaMaximo > 0 && vista.alturaMaximo < 10 && (
                    <p className="text-white/80 text-sm leading-relaxed">{solar ? 'El Sol estará muy bajo en el cielo: busca un lugar con el horizonte despejado.' : 'La Luna estará muy baja en el cielo: busca un lugar con el horizonte despejado.'}</p>
                  )}
                  <p className="text-white/50 text-xs leading-relaxed">{`Horas en la zona horaria de ${lugar.nombre} (${lugar.zona}). Son aproximadas: cuenta con un margen de un par de minutos.`}</p>
                </>
              ) : (
                <p className="text-white/80 text-sm leading-relaxed">{visibilidadTexto(null)}</p>
              )}
            </section>
          )}

          {/* Otras ciudades */}
          {tabla.length > 0 && (
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Desde otras ciudades</h2>
              <ul className="flex flex-col">
                {tabla.map(({ lugar: c, vista: v }) => (
                  <li key={c.nombre} className="flex items-center gap-3 py-2 border-b border-white/10 last:border-b-0">
                    <span className="text-white text-sm flex-1 min-w-0 truncate">{c.nombre}</span>
                    <span className="text-white/50 text-xs">{NOMBRE_CLASE[v.clase]}</span>
                    <span className="text-[#C8980A] text-sm font-bold tabular-nums w-16 text-right">{`${porcentaje(v.cubierto, locale)} %`}</span>
                    <span className="text-white/80 text-sm tabular-nums w-14 text-right">{new Date(+v.maximo).toLocaleTimeString(locale, { timeZone: c.zona, hour: '2-digit', minute: '2-digit' })}</span>
                  </li>
                ))}
              </ul>
              <p className="text-white/50 text-xs leading-relaxed mt-3">Hora del máximo en la zona horaria de cada ciudad.</p>
            </section>
          )}
          {visibles.length > 0 && (
            <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5">
              <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">Desde otras ciudades</h2>
              <ul className="flex flex-col">
                {visibles.map(({ lugar: c, vista: v }) => (
                  <li key={c.nombre} className="flex items-center gap-3 py-2 border-b border-white/10 last:border-b-0">
                    <span className="text-white text-sm flex-1 min-w-0 truncate">{c.nombre}</span>
                    <span className={`text-xs ${v && v.visibilidad !== 'ninguna' ? 'text-[#C8980A]' : 'text-white/50'}`}>
                      {!v || v.visibilidad === 'ninguna' ? 'No se ve' : v.visibilidad === 'completa' ? 'Se ve entero' : 'Se ve en parte'}
                    </span>
                    <span className="text-white/80 text-sm tabular-nums w-14 text-right">{new Date(+eclipse.maximo).toLocaleTimeString(locale, { timeZone: c.zona, hour: '2-digit', minute: '2-digit' })}</span>
                  </li>
                ))}
              </ul>
              <p className="text-white/50 text-xs leading-relaxed mt-3">Hora del máximo en la zona horaria de cada ciudad.</p>
            </section>
          )}

          <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">Lectura tradicional</h2>
            <p className="text-white/80 text-sm leading-relaxed">{TRADICION_TIPO[eclipse.tipo]}</p>
          </section>

          <Compartir titulo={nombre} texto={textoCompartir} hashtags={['Semitua', 'Eclipse']} />

          <nav aria-label={t('Otros eclipses')} className="grid grid-cols-2 gap-3">
            {anterior
              ? <Link to={rutaDeEclipse(anterior)} className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>{`← ${fechaCorta(anterior.maximo)}`}</Link>
              : <span />}
            {siguiente
              ? <Link to={rutaDeEclipse(siguiente)} className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>{`${fechaCorta(siguiente.maximo)} →`}</Link>
              : <span />}
          </nav>
          <Link to={RUTA_ECLIPSES} className={`text-purple-300 text-sm underline text-center py-1 ${FOCO}`}>Ver todos los eclipses</Link>

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Lista de eclipses ─────────────────────────────────────────
  const proximoGrande = proximoEclipse(ahora, 'solar')
  const siguienteTotal = todos.find(e => e.tipo === 'solar' && e.clase === 'total' && +e.maximo > +ahora) ?? proximoGrande
  const dias = siguienteTotal ? Math.max(Math.ceil((+siguienteTotal.maximo - +ahora) / DIA), 0) : 0
  const textoCompartir = siguienteTotal
    ? t('Próximo eclipse solar: {0}, el {1}.', [t(NOMBRE_EVENTO[claveEvento(siguienteTotal)]), fechaCorta(siguienteTotal.maximo)])
    : t('Eclipses de 2026 a 2031, con la hora desde tu ciudad.')

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Los eclipses" rutaAtras="/tradiciones" />

        <FotoTradicion foto="/fotos/eclipses.webp" />
        <div className="text-center">
          <h1 className="text-white font-bold text-2xl leading-snug">Eclipses desde tu ciudad</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Cuándo hay un eclipse, a qué hora empieza en tu ciudad y cuánto se cubre el Sol o la Luna. Del 2026 al 2031, calculado en tu navegador.</p>
        </div>

        {siguienteTotal && (
          <Link to={rutaDeEclipse(siguienteTotal)} className={`bg-[#0d0015] border border-purple-500/50 rounded-3xl p-5 block transition hover:border-purple-400 ${FOCO}`}>
            <p className="text-purple-300 text-xs tracking-widest uppercase mb-1">El próximo eclipse solar</p>
            <p className="text-white font-semibold text-lg leading-snug">{NOMBRE_EVENTO[claveEvento(siguienteTotal)]}</p>
            <p className="text-white/50 text-xs mt-1 first-letter:uppercase">{fecha(siguienteTotal.maximo)}</p>
            <p className="text-[#C8980A] text-2xl font-bold tabular-nums mt-3">{dias === 1 ? 'Queda 1 día' : `Quedan ${dias} días`}</p>
          </Link>
        )}

        <AvisoSeguridad />

        <SelectorCiudad lugar={lugar} onElegir={elegir} />

        {lugar && (
          <section className="flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">{`Próximos eclipses desde ${lugar.nombre}`}</h2>
            {proximos.length > 0 ? (
              <ul className="flex flex-col gap-3">{proximos.map((v, k) => tarjeta(v.eclipse, v, k === 0))}</ul>
            ) : (
              <p className="text-white/50 text-sm leading-relaxed">No hay eclipses visibles desde esta ciudad en los próximos años de la lista.</p>
            )}
          </section>
        )}

        {anios.map(anio => (
          <section key={anio} className="flex flex-col gap-3">
            <h2 className="text-purple-300 text-xs tracking-widest uppercase">{anio}</h2>
            <ul className="flex flex-col gap-3">
              {todos.filter(e => e.maximo.getUTCFullYear() === anio).map(e => tarjeta(e, null))}
            </ul>
          </section>
        ))}

        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-purple-300 text-xs tracking-widest uppercase">Qué es un eclipse</h2>
          <p className="text-white/80 text-sm leading-relaxed">Un eclipse solar ocurre cuando la Luna pasa entre la Tierra y el Sol y proyecta su sombra sobre nosotros. Un eclipse lunar ocurre cuando la Tierra pasa entre el Sol y la Luna y su sombra cae sobre ella.</p>
          <p className="text-white/80 text-sm leading-relaxed">Un eclipse solar solo se ve completo desde una franja estrecha de la Tierra; desde el resto del mundo se ve parcial o no se ve. Un eclipse lunar se ve desde todo el lado de la Tierra donde es de noche.</p>
        </section>

        <Compartir titulo="Eclipses desde tu ciudad" texto={textoCompartir} hashtags={['Semitua', 'Eclipse']} />

        <div className="grid grid-cols-2 gap-3">
          <Link to="/calendario-astral" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>Calendario astral</Link>
          <Link to="/solsticios-equinoccios" className={`bg-[#0d0015] border border-white/15 rounded-2xl py-3 px-3 text-center text-white text-xs transition hover:border-purple-500/50 ${FOCO}`}>Solsticios y equinoccios</Link>
        </div>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Una invitación a reflexionar, no una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
