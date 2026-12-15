// src/components/SelectorCiudad.tsx
// ============================================================
// Semitua — Selector de ciudad
// Tarjeta con la ciudad elegida y, al cambiarla, un buscador (public/ciudades/, GeoNames) con ciudades de un toque.
// La ciudad solo se guarda en el dispositivo (la persiste quien lo usa con `guardarCiudad`) y no se envía a ningún sitio.
// Es la misma interfaz que Horas planetarias, para herramientas que necesitan un lugar.
// ============================================================

import { useEffect, useState } from 'react'
import { localeActual } from '../i18n/motor'
import { CIUDADES_RAPIDAS, buscarCiudades, nombrePais, type Ciudad } from '../lib/ciudades'

const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'

interface Props {
  lugar: Ciudad | null
  onElegir: (c: Ciudad) => void
}

export default function SelectorCiudad({ lugar, onElegir }: Props) {
  const locale = localeActual()
  const [editando, setEditando] = useState(false)
  const [consulta, setConsulta] = useState('')
  const [sugerencias, setSugerencias] = useState<Ciudad[]>([])
  const [listaNoCargo, setListaNoCargo] = useState(false)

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
    setEditando(false); setConsulta(''); setSugerencias([])
    onElegir(c)
  }

  if (lugar && !editando) {
    return (
      <div className="bg-[#0d0015] border border-white/15 rounded-2xl px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-purple-300 text-xs tracking-widest uppercase">Tu lugar</p>
          <p className="text-white text-sm font-semibold truncate">{`${lugar.nombre}, ${nombrePais(lugar.pais, locale)}`}</p>
          <p className="text-white/50 text-xs">{lugar.zona}</p>
        </div>
        <button type="button" onClick={() => { setEditando(true); setConsulta('') }} className="text-purple-300 text-sm underline py-2 pl-2">Cambiar</button>
      </div>
    )
  }

  return (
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
        <p className="text-white/50 text-xs leading-relaxed">No encontramos esa ciudad. Prueba con la ciudad grande más cercana.</p>
      )}
      {listaNoCargo && <p className="text-white/50 text-xs leading-relaxed">No se pudo cargar la lista de ciudades. Revisa la conexión e inténtalo de nuevo.</p>}
      {consulta.trim().length < 2 && (
        <div className="flex flex-wrap gap-2">
          {CIUDADES_RAPIDAS.map(c => (
            <button key={c.nombre} type="button" onClick={() => elegir(c)}
              className="px-4 py-2 rounded-full border border-white/15 text-white text-sm active:bg-white/10">{c.nombre}</button>
          ))}
        </div>
      )}
      {lugar && <button type="button" onClick={() => setEditando(false)} className="text-purple-300 text-sm underline self-start py-1">{`Seguir con ${lugar.nombre}`}</button>}
      <p className="text-white/50 text-xs leading-relaxed">Tu ciudad se queda solo en este dispositivo y no se envía a ningún sitio.</p>
    </div>
  )
}
