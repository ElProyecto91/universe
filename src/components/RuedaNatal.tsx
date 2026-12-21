// src/components/RuedaNatal.tsx
// ============================================================
// Semitua — Rueda de la carta natal con posiciones REALES
// Cada planeta está en su longitud eclíptica; si hay hora de nacimiento, el ascendente queda a la izquierda
// (como en cualquier carta astrológica) y se dibujan las cúspides de las casas. Sin hora, el 0° de Aries
// queda a la izquierda y no hay casas ni ángulos. Las líneas del centro son los aspectos entre planetas.
// ============================================================

import type { Aspecto, IdAspecto, IdPunto } from '../lib/cartaNatalReal'

export interface PuntoRueda {
  id: IdPunto
  longitud: number
  retrogrado: boolean
}

interface Props {
  puntos: PuntoRueda[]
  /** 12 cúspides, o null si no hay hora de nacimiento. */
  casas: number[] | null
  ascendente: number | null
  medioCielo: number | null
  aspectos: Aspecto[]
  descripcion: string
}

export const GLIFO: Record<string, string> = {
  Sol: '☉', Luna: '☽', Mercurio: '☿', Venus: '♀', Marte: '♂', Júpiter: '♃', Saturno: '♄', Urano: '♅', Neptuno: '♆', Plutón: '♇',
  'Nodo Norte': '☊', Ascendente: 'AC', 'Medio Cielo': 'MC', 'Parte de la Fortuna': '⊗', Lilith: '⚸',
}
// U+FE0E fuerza la versión de texto del símbolo: sin ella algunos móviles dibujan ♀ y ♂ como emoji de colores
const TEXTO = '︎'

export const GLIFO_SIGNO = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓']
// Fuego, tierra, aire y agua, en el orden del zodiaco
const COLOR_SIGNO = ['#ef4444', '#22c55e', '#facc15', '#818cf8', '#f97316', '#16a34a', '#fb923c', '#a78bfa', '#eab308', '#15803d', '#60a5fa', '#c084fc']

const COLOR_ASPECTO: Record<IdAspecto, string> = {
  conjuncion: '#facc15', sextil: '#60a5fa', trigono: '#60a5fa', cuadratura: '#f87171', oposicion: '#f87171',
}

const C = 180
const R_EXTERIOR = 174
const R_SIGNOS = 148
const R_TICK = 140
const R_PLANETAS = 120
const R_CASAS_NUM = 90
const R_ASPECTOS = 80

/** Posición en pantalla: el ángulo es matemático (antihorario desde la derecha), como las cartas astrológicas. */
function xy(r: number, angulo: number): { x: number; y: number } {
  const a = (angulo * Math.PI) / 180
  return { x: C + r * Math.cos(a), y: C - r * Math.sin(a) }
}

/** Separa los glifos que caen demasiado cerca para que no se pisen (la marca de la posición exacta no se mueve). */
function separar(angulos: number[], minimo: number): number[] {
  const orden = angulos.map((a, i) => ({ a, i })).sort((p, q) => p.a - q.a)
  const n = orden.length
  const pos = orden.map(o => o.a)
  for (let vuelta = 0; vuelta < 60; vuelta++) {
    let movido = false
    for (let k = 0; k < n; k++) {
      const sig = (k + 1) % n
      const hueco = ((pos[sig] - pos[k]) % 360 + 360) % 360
      if (n > 1 && hueco < minimo) {
        const falta = (minimo - hueco) / 2
        pos[k] -= falta
        pos[sig] += falta
        movido = true
      }
    }
    if (!movido) break
  }
  const salida = new Array<number>(n)
  orden.forEach((o, k) => { salida[o.i] = pos[k] })
  return salida
}

export default function RuedaNatal({ puntos, casas, ascendente, medioCielo, aspectos, descripcion }: Props) {
  // Longitud → ángulo de pantalla: el ascendente a las 9 en punto; sin él, el 0° de Aries
  const giro = ascendente !== null ? 180 - ascendente : 180
  const ang = (lon: number) => lon + giro

  const visibles = puntos
  const angulosPlanetas = separar(visibles.map(p => ang(p.longitud)), 9)

  const lineasAspecto = aspectos
    .filter(a => a.a !== 'Nodo Norte' && a.b !== 'Nodo Norte' && a.a !== 'Ascendente' && a.b !== 'Ascendente' && a.a !== 'Medio Cielo' && a.b !== 'Medio Cielo')
    .map(a => {
      const A = visibles.find(p => p.id === a.a), B = visibles.find(p => p.id === a.b)
      return A && B ? { a, p1: xy(R_ASPECTOS, ang(A.longitud)), p2: xy(R_ASPECTOS, ang(B.longitud)) } : null
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  return (
    <svg viewBox="0 0 360 360" className="w-full h-auto block" role="img" aria-label={descripcion}>
      <circle cx={C} cy={C} r={R_EXTERIOR} fill="#0d0015" stroke="rgba(168,85,247,0.45)" strokeWidth="1" />

      {/* Anillo de signos */}
      {GLIFO_SIGNO.map((g, i) => {
        const a0 = ang(i * 30), a1 = ang(i * 30 + 30)
        const p0 = xy(R_EXTERIOR, a0), p1 = xy(R_EXTERIOR, a1), q1 = xy(R_SIGNOS, a1), q0 = xy(R_SIGNOS, a0)
        const medio = xy((R_EXTERIOR + R_SIGNOS) / 2, ang(i * 30 + 15))
        return (
          <g key={i}>
            <path d={`M ${p0.x} ${p0.y} A ${R_EXTERIOR} ${R_EXTERIOR} 0 0 0 ${p1.x} ${p1.y} L ${q1.x} ${q1.y} A ${R_SIGNOS} ${R_SIGNOS} 0 0 1 ${q0.x} ${q0.y} Z`}
              fill={COLOR_SIGNO[i]} fillOpacity="0.14" stroke={COLOR_SIGNO[i]} strokeOpacity="0.5" strokeWidth="0.6" />
            <text x={medio.x} y={medio.y} textAnchor="middle" dominantBaseline="central" fontSize="13" fill={COLOR_SIGNO[i]} aria-hidden="true">{g + TEXTO}</text>
          </g>
        )
      })}
      <circle cx={C} cy={C} r={R_SIGNOS} fill="none" stroke="rgba(168,85,247,0.4)" strokeWidth="0.8" />

      {/* Casas */}
      {casas && casas.map((c, i) => {
        const eje = i === 0 || i === 3 || i === 6 || i === 9
        const a = ang(c)
        const fuera = xy(R_SIGNOS, a), dentro = xy(R_ASPECTOS, a)
        const medioCasa = ang(c + (((casas[(i + 1) % 12] - c) + 360) % 360) / 2)
        const num = xy(R_CASAS_NUM, medioCasa)
        return (
          <g key={i}>
            <line x1={fuera.x} y1={fuera.y} x2={dentro.x} y2={dentro.y} stroke={eje ? 'rgba(200,152,10,0.85)' : 'rgba(168,85,247,0.3)'} strokeWidth={eje ? 1.2 : 0.6} />
            <text x={num.x} y={num.y} textAnchor="middle" dominantBaseline="central" fontSize="8" fill="rgba(255,255,255,0.5)" aria-hidden="true">{i + 1}</text>
          </g>
        )
      })}

      {/* Ejes: ascendente y medio cielo */}
      {ascendente !== null && (() => { const p = xy(R_EXTERIOR + 0, ang(ascendente)); return <text x={p.x - 2} y={p.y - 8} fontSize="9" fill="#C8980A" textAnchor="middle" aria-hidden="true">AC</text> })()}
      {medioCielo !== null && (() => { const p = xy(R_SIGNOS - 8, ang(medioCielo)); return <text x={p.x} y={p.y} fontSize="9" fill="#C8980A" textAnchor="middle" dominantBaseline="central" aria-hidden="true">MC</text> })()}

      <circle cx={C} cy={C} r={R_ASPECTOS} fill="rgba(168,85,247,0.05)" stroke="rgba(168,85,247,0.4)" strokeWidth="0.8" />

      {/* Aspectos */}
      {lineasAspecto.map((l, i) => (
        <line key={i} x1={l.p1.x} y1={l.p1.y} x2={l.p2.x} y2={l.p2.y}
          stroke={COLOR_ASPECTO[l.a.tipo]} strokeOpacity={Math.max(0.25, 0.85 - l.a.orbe / 10)} strokeWidth={l.a.tipo === 'conjuncion' ? 0 : 0.9} />
      ))}

      {/* Planetas: marca en la posición exacta y glifo separado de sus vecinos */}
      {visibles.map((p, i) => {
        const real = ang(p.longitud)
        const t0 = xy(R_SIGNOS, real), t1 = xy(R_TICK, real)
        const g = xy(R_PLANETAS, angulosPlanetas[i])
        const enlace = xy(R_TICK - 2, angulosPlanetas[i])
        const luminar = p.id === 'Sol' || p.id === 'Luna'
        return (
          <g key={p.id}>
            <line x1={t0.x} y1={t0.y} x2={t1.x} y2={t1.y} stroke="#e9d5ff" strokeWidth="1" />
            <line x1={t1.x} y1={t1.y} x2={enlace.x} y2={enlace.y} stroke="rgba(233,213,255,0.25)" strokeWidth="0.5" />
            <text x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" fontSize={luminar ? 17 : 15}
              fill={luminar ? '#C8980A' : '#ffffff'} aria-hidden="true">{GLIFO[p.id] + TEXTO}</text>
            {p.retrogrado && p.id !== 'Nodo Norte' && (
              <text x={g.x + 8} y={g.y + 7} fontSize="7" fill="#d8b4fe" aria-hidden="true">℞</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

