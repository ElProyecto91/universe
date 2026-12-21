// src/components/RuedaLilith.tsx
// ============================================================
// Semitua — Rueda para comparar la Lilith media y la verdadera sobre el zodiaco.
// El 0° de Aries queda a la izquierda, como en una carta astrológica sin hora. Cada punto está en su longitud real; el arco que
// los une muestra la diferencia. La rueda es una ayuda visual: el mismo dato está en texto en la tarjeta de al lado (`descripcion`).
// Con hora de nacimiento se dibujan además las cúspides de las casas.
// ============================================================

import { GLIFO_SIGNO } from './RuedaNatal'

interface Props {
  media: number
  verdadera: number
  /** 12 cúspides, o null si no hay hora. */
  casas?: number[] | null
  /** Texto equivalente para lectores de pantalla. */
  descripcion: string
}

const TEXTO = '︎' // fuerza el símbolo en versión de texto, no emoji
const C = 150
const R_EXT = 144
const R_SIGNOS = 124
const R_INT = 104
const R_MEDIA = 82
const R_VERD = 62
const COLOR_MEDIA = '#C8980A'
const COLOR_VERD = '#a855f7'

// Longitud eclíptica → ángulo matemático con el 0° de Aries a la izquierda y el zodiaco en sentido antihorario
const angulo = (lon: number) => 180 + lon
const xy = (r: number, lon: number) => {
  const a = (angulo(lon) * Math.PI) / 180
  return { x: C + r * Math.cos(a), y: C - r * Math.sin(a) }
}

export default function RuedaLilith({ media, verdadera, casas, descripcion }: Props) {
  const pm = xy(R_MEDIA, media)
  const pv = xy(R_VERD, verdadera)
  const km = xy(R_INT, media)
  const kv = xy(R_INT, verdadera)
  // Arco más corto entre las dos longitudes, dibujado a un radio intermedio
  const dif = ((verdadera - media + 540) % 360) - 180
  const rArco = 72
  const a0 = xy(rArco, media)
  const a1 = xy(rArco, verdadera)
  const grande = Math.abs(dif) > 180 ? 1 : 0
  // En pantalla el zodiaco crece en sentido antihorario matemático; con y invertida, sweep-flag 0 sigue ese sentido
  const barrido = dif >= 0 ? 0 : 1

  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-[320px] mx-auto" role="img" aria-label={descripcion}>
      <circle cx={C} cy={C} r={R_EXT} fill="#0d0015" stroke="#ffffff" strokeOpacity="0.2" />
      <circle cx={C} cy={C} r={R_INT} fill="none" stroke="#ffffff" strokeOpacity="0.15" />

      {GLIFO_SIGNO.map((g, i) => {
        const lim = xy(R_EXT, i * 30)
        const lim2 = xy(R_INT, i * 30)
        const med = xy(R_SIGNOS, i * 30 + 15)
        return (
          <g key={i} aria-hidden="true">
            <line x1={lim.x} y1={lim.y} x2={lim2.x} y2={lim2.y} stroke="#ffffff" strokeOpacity="0.15" />
            <text x={med.x} y={med.y} fill="#ffffff" fillOpacity="0.7" fontSize="14" textAnchor="middle" dominantBaseline="central">{g + TEXTO}</text>
          </g>
        )
      })}

      {casas && casas.map((c, i) => {
        const a = xy(R_INT, c)
        const b = xy(26, c)
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ffffff" strokeOpacity="0.12" strokeDasharray="2 3" aria-hidden="true" />
      })}

      {Math.abs(dif) > 0.3 && (
        <path d={`M ${a0.x} ${a0.y} A ${rArco} ${rArco} 0 ${grande} ${barrido} ${a1.x} ${a1.y}`} fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 3" aria-hidden="true" />
      )}

      <g aria-hidden="true">
        <line x1={km.x} y1={km.y} x2={pm.x} y2={pm.y} stroke={COLOR_MEDIA} strokeOpacity="0.5" />
        <circle cx={pm.x} cy={pm.y} r="9" fill={COLOR_MEDIA} />
        <text x={pm.x} y={pm.y} fill="#0d0015" fontSize="11" fontWeight="700" textAnchor="middle" dominantBaseline="central">M</text>

        <line x1={kv.x} y1={kv.y} x2={pv.x} y2={pv.y} stroke={COLOR_VERD} strokeOpacity="0.6" />
        <circle cx={pv.x} cy={pv.y} r="9" fill={COLOR_VERD} />
        <text x={pv.x} y={pv.y} fill="#ffffff" fontSize="11" fontWeight="700" textAnchor="middle" dominantBaseline="central">V</text>
      </g>
    </svg>
  )
}
