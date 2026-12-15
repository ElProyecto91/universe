// src/components/SelectorCiudad.tsx
// ============================================================
// Semitua — Selector de lugar
// Tarjeta con el lugar elegido y, al cambiarlo, un buscador (public/ciudades/, GeoNames) de ciudades, pueblos y aldeas
// de todo el mundo, con ciudades de un toque y la opción de escribir las coordenadas. Se puede buscar «pueblo, país».
// El lugar solo se guarda en el dispositivo (lo persiste quien lo usa con `guardarCiudad`) y no se envía a ningún sitio.
// ============================================================

import { useMemo, useState } from 'react'
import { localeActual } from '../i18n/motor'
import { CIUDADES_RAPIDAS, ciudadDeCoordenadas, etiquetaCiudad, leerGrados, zonaValida, type Ciudad } from '../lib/ciudades'
import { useBuscarCiudades } from '../hooks/useBuscarCiudades'
import ListaLugares from './ListaLugares'

const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const atribucion = <p className="text-white/50 text-xs">Ciudades: GeoNames (CC BY 4.0)</p>

interface Props {
  lugar: Ciudad | null
  onElegir: (c: Ciudad) => void
}

export default function SelectorCiudad({ lugar, onElegir }: Props) {
  const locale = localeActual()
  const [editando, setEditando] = useState(false)
  const [consulta, setConsulta] = useState('')
  const [manual, setManual] = useState(false)
  const [latTxt, setLatTxt] = useState('')
  const [lonTxt, setLonTxt] = useState('')
  const [zonaTxt, setZonaTxt] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [errorManual, setErrorManual] = useState('')
  const { sugerencias, listaNoCargo } = useBuscarCiudades(consulta, editando || !lugar)

  const zonasConocidas = useMemo(() => {
    try { return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [] } catch { return [] }
  }, [])

  const elegir = (c: Ciudad) => {
    setEditando(false); setConsulta(''); setManual(false); setErrorManual('')
    onElegir(c)
  }

  const usarCoordenadas = () => {
    const la = leerGrados(latTxt, 90), lo = leerGrados(lonTxt, 180)
    if (la === null || lo === null) return setErrorManual('Escribe la latitud (−90 a 90) y la longitud (−180 a 180) en grados, por ejemplo 40,4168 y −3,7038.')
    if (!zonaValida(zonaTxt)) return setErrorManual('Esa zona horaria no se reconoce. Usa una como Europe/Madrid o America/Bogota.')
    elegir(ciudadDeCoordenadas(la, lo, zonaTxt))
  }

  if (lugar && !editando) {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-purple-300 text-xs tracking-widest uppercase">Tu lugar</p>
            <p className="text-white text-sm font-semibold truncate">{etiquetaCiudad(lugar, locale)}</p>
            <p className="text-white/50 text-xs">{lugar.zona}</p>
          </div>
          <button type="button" onClick={() => { setEditando(true); setConsulta('') }} className="text-purple-300 text-sm underline py-2 pl-2">Cambiar</button>
        </div>
        {atribucion}
      </div>
    )
  }

  const buscando = consulta.trim().length >= 2

  return (
    <div className="bg-[#0d0015] border border-white/15 rounded-3xl p-5 flex flex-col gap-3">
      <p className="text-purple-300 text-xs tracking-widest uppercase">Elige tu lugar</p>
      {!manual ? (
        <>
          <input type="text" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
            placeholder="Escribe tu ciudad o tu pueblo" className={campo} aria-label="Ciudad o pueblo" />
          <ListaLugares lugares={sugerencias} onElegir={elegir} />
          {sugerencias.length === 0 && buscando && !listaNoCargo && (
            <p className="text-white/50 text-xs leading-relaxed">No encontramos ese lugar. Prueba con otra ortografía, añade el país («Santa Cruz, Bolivia»), elige el pueblo más cercano (a pocos kilómetros, el ascendente casi no cambia) o escribe las coordenadas.</p>
          )}
          {listaNoCargo && <p className="text-white/50 text-xs leading-relaxed">No se pudo cargar la lista de lugares. Revisa la conexión e inténtalo de nuevo.</p>}
          {!buscando && (
            <div className="flex flex-wrap gap-2">
              {CIUDADES_RAPIDAS.map(c => (
                <button key={c.nombre} type="button" onClick={() => elegir(c)}
                  className="px-4 py-2 rounded-full border border-white/15 text-white text-sm active:bg-white/10">{c.nombre}</button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setManual(true)} className="text-purple-300 text-sm underline self-start py-1">Escribir las coordenadas a mano</button>
        </>
      ) : (
        <>
          <div className="flex gap-2">
            <input type="text" inputMode="decimal" value={latTxt} onChange={e => setLatTxt(e.target.value)} placeholder="Latitud, p. ej. 40,4168" className={campo} aria-label="Latitud" />
            <input type="text" inputMode="decimal" value={lonTxt} onChange={e => setLonTxt(e.target.value)} placeholder="Longitud, p. ej. −3,7038" className={campo} aria-label="Longitud" />
          </div>
          <input type="text" list="zonas-horarias-selector" value={zonaTxt} onChange={e => setZonaTxt(e.target.value)} placeholder="Zona horaria, p. ej. Europe/Madrid" className={campo} aria-label="Zona horaria" autoCapitalize="off" />
          <datalist id="zonas-horarias-selector">{zonasConocidas.map(z => <option key={z} value={z} />)}</datalist>
          <p className="text-white/50 text-xs leading-relaxed">Latitud positiva al norte y longitud positiva al este. La zona horaria sirve para pasar tu hora local a la universal, con los cambios de horario de verano de aquella época.</p>
          {errorManual && <p className="text-rose-300 text-sm" role="alert">{errorManual}</p>}
          <button type="button" onClick={usarCoordenadas} className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold text-base">Usar estas coordenadas</button>
          <button type="button" onClick={() => setManual(false)} className="text-purple-300 text-sm underline self-start py-1">Buscar mi lugar en la lista</button>
        </>
      )}
      {lugar && <button type="button" onClick={() => { setEditando(false); setManual(false) }} className="text-purple-300 text-sm underline self-start py-1">{`Seguir con ${lugar.nombre}`}</button>}
      <p className="text-white/50 text-xs leading-relaxed">Tu lugar se queda solo en este dispositivo y no se envía a ningún sitio.</p>
      {atribucion}
    </div>
  )
}
