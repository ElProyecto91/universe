// src/components/ListaLugares.tsx
// ============================================================
// Semitua — Lista de lugares encontrados (misma tarjeta en todos los buscadores).
// Segunda línea: país, «Cerca de …» si hay otro sitio con el mismo nombre en el país, y habitantes.
// ============================================================

import { localeActual, t } from '../i18n/motor'
import { nombrePais, type Ciudad } from '../lib/ciudades'

interface Props {
  lugares: Ciudad[]
  onElegir: (c: Ciudad) => void
}

export default function ListaLugares({ lugares, onElegir }: Props) {
  const locale = localeActual()
  if (lugares.length === 0) return null
  return (
    <ul className="bg-[#0d0015] border border-white/15 rounded-2xl overflow-hidden">
      {lugares.map((c, i) => {
        const detalle = [
          nombrePais(c.pais, locale),
          c.cerca ? t('Cerca de {0}', [c.cerca]) : '',
          c.miles > 0 ? new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(c.miles * 1000) : '',
        ].filter(Boolean).join(' · ')
        return (
          <li key={`${c.nombre}-${c.pais}-${c.latitud}-${c.longitud}-${i}`}>
            <button type="button" onClick={() => onElegir(c)} className="w-full text-left px-4 py-3 border-b border-white/10 last:border-b-0 active:bg-white/10">
              <span className="text-white text-sm block">{c.nombre}</span>
              <span className="text-white/50 text-xs">{detalle}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
