// src/pages/HorasPlanetarias.tsx
// ============================================================
// Semitua — Horas planetarias
// Las 24 horas del día regidas por los siete planetas clásicos, con el amanecer y el atardecer reales del
// lugar elegido. Se calcula en el navegador (sin IA, sin coste) y el lugar solo se guarda en el dispositivo.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { buscarCiudades, nombrePais, zonaValida, type Ciudad } from '../lib/ciudades'
import {
  ASOCIACION, GLIFO_PLANETA, ORDEN_CALDEO, diaPlanetario, fechaCivil, horaActual, sumarDias,
  type HoraPlanetaria, type Planeta,
} from '../lib/horasPlanetarias'

const HERRAMIENTA = 'horas-planetarias'
const CLAVE = 'lugarHoras'

const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'

// Ciudades de uso habitual para elegir con un toque (mismas coordenadas y zonas que el buscador)
const RAPIDAS: Ciudad[] = [
  { nombre: 'Madrid', pais: 'ES', latitud: 40.417, longitud: -3.703, zona: 'Europe/Madrid', miles: 3256 },
  { nombre: 'Barcelona', pais: 'ES', latitud: 41.389, longitud: 2.159, zona: 'Europe/Madrid', miles: 1622 },
  { nombre: 'Ciudad de México', pais: 'MX', latitud: 19.428, longitud: -99.128, zona: 'America/Mexico_City', miles: 12294 },
  { nombre: 'Buenos Aires', pais: 'AR', latitud: -34.613, longitud: -58.377, zona: 'America/Argentina/Buenos_Aires', miles: 13076 },
  { nombre: 'Bogotá', pais: 'CO', latitud: 4.61, longitud: -74.082, zona: 'America/Bogota', miles: 7674 },
  { nombre: 'Lima', pais: 'PE', latitud: -12.043, longitud: -77.028, zona: 'America/Lima', miles: 7737 },
  { nombre: 'Santiago', pais: 'CL', latitud: -33.457, longitud: -70.648, zona: 'America/Santiago', miles: 4837 },
]

function leerGuardado(): Ciudad | null {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Ciudad | null
    if (c && typeof c.nombre === 'string' && typeof c.pais === 'string' && Math.abs(c.latitud) <= 90 && Math.abs(c.longitud) <= 180 && zonaValida(c.zona)) return c
  } catch { /* sin almacenamiento: se pide el lugar cada vez */ }
  return null
}

function guardar(c: Ciudad | null) {
  try {
    if (c) localStorage.setItem(CLAVE, JSON.stringify(c))
    else localStorage.removeItem(CLAVE)
  } catch { /* nada que hacer */ }
}

/** «1 h 12 min» o «23 min». */
function duracion(ms: number): string {
  const min = Math.max(Math.ceil(ms / 60_000), 1)
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`
}

export default function HorasPlanetarias() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const locale = localeActual()

  const [lugar, setLugar] = useState<Ciudad | null>(leerGuardado)
  const [editando, setEditando] = useState(false)
  const [consulta, setConsulta] = useState('')
  const [sugerencias, setSugerencias] = useState<Ciudad[]>([])
  const [listaNoCargo, setListaNoCargo] = useState(false)
  const [ahora, setAhora] = useState(() => new Date())
  const [desplazamiento, setDesplazamiento] = useState(0) // días respecto de hoy

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // El reloj avanza cada 15 s (y al volver a la pestaña) para que la hora en curso y la cuenta atrás no se queden atrás
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 15_000)
    const alVolver = () => { if (document.visibilityState === 'visible') setAhora(new Date()) }
    document.addEventListener('visibilitychange', alVolver)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', alVolver) }
  }, [])

  // Búsqueda con un pequeño retardo para no cargar listas a cada tecla
  useEffect(() => {
    if (!editando && lugar) { setSugerencias([]); return }
    const espera = setTimeout(async () => {
      const r = await buscarCiudades(consulta)
      if (r === null) { setListaNoCargo(true); setSugerencias([]) } else { setListaNoCargo(false); setSugerencias(r) }
    }, 160)
    return () => clearTimeout(espera)
  }, [consulta, editando, lugar])

  const elegir = (c: Ciudad) => {
    setLugar(c); guardar(c); setEditando(false); setConsulta(''); setSugerencias([]); setDesplazamiento(0)
  }

  const zona = lugar?.zona ?? 'UTC'
  const hoy = lugar ? fechaCivil(ahora, zona) : ''
  const fechaVista = hoy ? sumarDias(hoy, desplazamiento) : ''

  const actual = useMemo(() => (lugar ? horaActual(ahora, lugar) : null), [ahora, lugar])
  const dia = useMemo(() => (lugar && fechaVista ? diaPlanetario(fechaVista, lugar) : null), [fechaVista, lugar])

  // Al minuto más cercano (como las tablas de amanecer y atardecer): el límite entre dos horas se ve igual en las dos
  const hm = (f: Date) => new Date(+f + 30_000).toLocaleTimeString(locale, { timeZone: zona, hour: '2-digit', minute: '2-digit' })
  const fechaLarga = (iso: string) => {
    const [a, m, d] = iso.split('-').map(Number)
    return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString(locale, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
  }

  const textoCompartir = actual
    ? t('Hora planetaria actual: {0}. Termina a las {1}.', [traducir(actual.hora.planeta), hm(actual.hora.hasta)])
    : ''

  const fila = (h: HoraPlanetaria, enCurso: boolean) => (
    <li key={`${h.diurna ? 'd' : 'n'}${h.numero}`}
      className={`bg-[#0d0015] border rounded-2xl px-4 py-3 flex items-center gap-3 ${enCurso ? 'border-purple-500/50' : 'border-white/15'}`}>
      <span className="text-white/50 text-xs w-5 shrink-0 text-right">{h.numero}</span>
      <span className="text-2xl w-8 shrink-0 text-center text-purple-300" aria-hidden="true">{GLIFO_PLANETA[h.planeta]}</span>
      <span className="text-white text-sm font-semibold flex-1">{h.planeta}</span>
      {enCurso && <span className="text-xs text-purple-300">Ahora</span>}
      <span className="text-white/80 text-sm tabular-nums">{`${hm(h.desde)} – ${hm(h.hasta)}`}</span>
    </li>
  )

  const enCursoEn = (h: HoraPlanetaria) => !!actual && +actual.hora.desde === +h.desde

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">

        <CabeceraPagina titulo="Horas planetarias" rutaAtras="/tradiciones" />

        <div className="text-center">
          <h1 className="text-white font-bold text-2xl leading-snug">Horas planetarias</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">El día se divide en 24 horas y cada una la rige un planeta clásico. Se calculan con el amanecer y el atardecer de tu ciudad.</p>
        </div>

        {/* Lugar */}
        {lugar && !editando ? (
          <div className="bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-purple-300 text-xs tracking-widest uppercase">Tu lugar</p>
              <p className="text-white text-sm font-semibold truncate">{`${lugar.nombre}, ${nombrePais(lugar.pais, locale)}`}</p>
              <p className="text-white/50 text-xs">{lugar.zona}</p>
            </div>
            <button type="button" onClick={() => { setEditando(true); setConsulta('') }} className="text-purple-300 text-sm underline py-2 pl-2">Cambiar</button>
          </div>
        ) : (
          <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
            <p className="text-purple-300 text-xs tracking-widest uppercase">Elige tu ciudad</p>
            <input type="text" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
              placeholder="Escribe el nombre de tu ciudad" className={campo} aria-label="Ciudad" />
            {sugerencias.length > 0 && (
              <ul className="bg-[#0d0015] border border-white/15 rounded-2xl overflow-hidden">
                {sugerencias.map((c, i) => (
                  <li key={`${c.nombre}-${c.pais}-${i}`}>
                    <button type="button" onClick={() => elegir(c)} className="w-full text-left px-4 py-3 border-b border-white/10 last:border-b-0 active:bg-white/10">
                      <span className="text-white text-sm block">{c.nombre}</span>
                      <span className="text-white/50 text-xs">{nombrePais(c.pais, locale)} · {new Intl.NumberFormat(locale, { notation: 'compact' }).format(c.miles * 1000)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {sugerencias.length === 0 && consulta.trim().length >= 2 && !listaNoCargo && (
              <p className="text-white/50 text-xs leading-relaxed">No encontramos esa ciudad. Prueba con la ciudad grande más cercana: el amanecer solo cambia unos minutos entre ciudades próximas.</p>
            )}
            {listaNoCargo && <p className="text-white/50 text-xs leading-relaxed">No se pudo cargar la lista de ciudades. Revisa la conexión e inténtalo de nuevo.</p>}
            {consulta.trim().length < 2 && (
              <div className="flex flex-wrap gap-2">
                {RAPIDAS.map(c => (
                  <button key={c.nombre} type="button" onClick={() => elegir(c)}
                    className="px-4 py-2 rounded-full border border-white/15 text-white text-sm active:bg-white/10">{c.nombre}</button>
                ))}
              </div>
            )}
            {lugar && <button type="button" onClick={() => setEditando(false)} className="text-purple-300 text-sm underline self-start py-1">{`Seguir con ${lugar.nombre}`}</button>}
            <p className="text-white/50 text-xs leading-relaxed">Tu ciudad se queda solo en este dispositivo y no se envía a ningún sitio.</p>
          </div>
        )}

        {lugar && !editando && (
          <>
            {/* Ahora */}
            {actual ? (
              <div className="bg-[#0d0015] border border-purple-500/50 rounded-3xl p-6 text-center">
                <p className="text-purple-300 text-xs tracking-widest uppercase">Hora regida por</p>
                <p className="text-6xl text-purple-300 my-2" aria-hidden="true">{GLIFO_PLANETA[actual.hora.planeta]}</p>
                <p className="text-white text-3xl font-bold">{actual.hora.planeta}</p>
                <p className="text-white/80 text-sm mt-2">{ASOCIACION[actual.hora.planeta]}</p>
                <div className="h-2 rounded-full bg-white/10 mt-5 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(actual.avance * 100)}>
                  <div className="h-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${Math.round(actual.avance * 100)}%` }} />
                </div>
                <div className="flex justify-between text-xs mt-2">
                  <span className="text-white/50 tabular-nums">{hm(actual.hora.desde)}</span>
                  <span className="text-white tabular-nums">{`Quedan ${duracion(+actual.hora.hasta - +ahora)} de esta hora`}</span>
                  <span className="text-white/50 tabular-nums">{hm(actual.hora.hasta)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="border border-white/15 rounded-2xl py-3">
                    <p className="text-purple-300 text-base font-bold">{actual.dia.regente}</p>
                    <p className="text-white/50 text-xs mt-1">Día regido por</p>
                  </div>
                  <div className="border border-white/15 rounded-2xl py-3">
                    <p className="text-white text-base font-bold">{actual.hora.diurna ? 'De día' : 'De noche'}</p>
                    <p className="text-white/50 text-xs mt-1">{`Hora ${actual.hora.numero} de 12`}</p>
                  </div>
                </div>
                {actual.dia.fecha !== hoy && (
                  <p className="text-white/50 text-xs leading-relaxed mt-4">Todavía no ha amanecido: sigue la noche del día anterior.</p>
                )}
              </div>
            ) : null}

            {/* Fecha */}
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDesplazamiento(d => d - 1)} aria-label="Día anterior"
                className="w-12 h-12 rounded-full border border-white/15 text-white text-xl active:bg-white/10">‹</button>
              <div className="flex-1 text-center">
                <p className="text-white text-sm font-semibold first-letter:uppercase">{fechaVista ? fechaLarga(fechaVista) : ''}</p>
                {desplazamiento !== 0 && (
                  <button type="button" onClick={() => setDesplazamiento(0)} className="text-purple-300 text-xs underline py-1">Volver a hoy</button>
                )}
              </div>
              <button type="button" onClick={() => setDesplazamiento(d => d + 1)} aria-label="Día siguiente"
                className="w-12 h-12 rounded-full border border-white/15 text-white text-xl active:bg-white/10">›</button>
            </div>

            {dia ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-center">
                    <p className="text-white/50 text-xs">Amanecer</p>
                    <p className="text-white text-xl font-bold tabular-nums">{hm(dia.amanecer)}</p>
                  </div>
                  <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-center">
                    <p className="text-white/50 text-xs">Atardecer</p>
                    <p className="text-white text-xl font-bold tabular-nums">{hm(dia.atardecer)}</p>
                  </div>
                  <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-center">
                    <p className="text-white/50 text-xs">Cada hora de día dura</p>
                    <p className="text-white text-base font-bold">{`${Math.round(dia.minutosHoraDia)} min`}</p>
                  </div>
                  <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 text-center">
                    <p className="text-white/50 text-xs">Cada hora de noche dura</p>
                    <p className="text-white text-base font-bold">{`${Math.round(dia.minutosHoraNoche)} min`}</p>
                  </div>
                </div>

                <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 flex items-center justify-between">
                  <span className="text-white/50 text-xs">Día regido por</span>
                  <span className="text-purple-300 text-base font-bold">{dia.regente}</span>
                </div>

                <section>
                  <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">De día</h2>
                  <ul className="flex flex-col gap-2">{dia.horas.filter(h => h.diurna).map(h => fila(h, enCursoEn(h)))}</ul>
                </section>
                <section>
                  <h2 className="text-purple-300 text-xs tracking-widest uppercase mb-3">De noche</h2>
                  <ul className="flex flex-col gap-2">{dia.horas.filter(h => !h.diurna).map(h => fila(h, enCursoEn(h)))}</ul>
                </section>
              </>
            ) : (
              <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 text-center">
                <p className="text-white text-sm leading-relaxed">En este lugar el Sol no sale o no se pone en esta fecha, así que no hay horas planetarias tradicionales. Prueba con otro día o con otra ciudad.</p>
              </div>
            )}

            {actual && (
              <Compartir titulo="Horas planetarias" texto={textoCompartir} hashtags={['HorasPlanetarias', 'Semitua', 'Astrología']} />
            )}
          </>
        )}

        {/* Qué se asocia a cada planeta */}
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-white font-semibold">Qué se asocia a cada hora</h2>
          <ul className="flex flex-col gap-3">
            {ORDEN_CALDEO.map((p: Planeta) => (
              <li key={p} className="flex items-center gap-3">
                <span className="text-2xl w-8 shrink-0 text-center text-purple-300" aria-hidden="true">{GLIFO_PLANETA[p]}</span>
                <div>
                  <p className="text-white text-sm font-semibold">{p}</p>
                  <p className="text-white/80 text-sm">{ASOCIACION[p]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Explicación */}
        <section className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
          <h2 className="text-white font-semibold">Cómo se calculan</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            El día planetario no empieza a medianoche, sino al amanecer. Desde el amanecer hasta el atardecer hay 12 horas, y desde el atardecer hasta el siguiente amanecer, otras 12. Como el día y la noche rara vez duran lo mismo, estas horas casi nunca duran 60 minutos: en invierno las de día son más cortas, y en verano, más largas.
          </p>
          <h2 className="text-white font-semibold mt-2">El orden de los planetas</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            La primera hora la rige el planeta del día: el Sol el domingo, la Luna el lunes, Marte el martes, Mercurio el miércoles, Júpiter el jueves, Venus el viernes y Saturno el sábado. Las siguientes siguen el orden caldeo, del planeta que parece más lento al más rápido: Saturno, Júpiter, Marte, Sol, Venus, Mercurio y Luna.
          </p>
          <h2 className="text-white font-semibold mt-2">Qué dice la tradición</h2>
          <p className="text-white/80 text-sm leading-relaxed">
            Desde la antigüedad se ha elegido el momento de cada tarea según su planeta: escribir en la hora de Mercurio, cuidar los afectos en la de Venus, planificar en la de Saturno. Es una tradición simbólica para reflexionar y organizar el día, no un hecho comprobado ni una predicción.
          </p>
        </section>

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Cálculo astronómico propio, hecho en tu navegador. Las horas son las del lugar elegido. Ciudades: GeoNames (CC BY 4.0).
        </p>

      </div>
    </PageLayout>
  )
}
