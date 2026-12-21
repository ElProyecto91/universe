// src/components/Emblema.tsx
// ============================================================
// Medallón dibujado (SVG) para las cabeceras de las herramientas.
// Sustituye al emoji grande: se ve igual en todos los móviles, usa la paleta
// de la marca (dorado y morado) y no depende de la fuente de emojis del sistema.
// Decorativo: aria-hidden. El anillo gira muy despacio (CSS; quieto con «reducir movimiento»).
// ============================================================

export type SimboloEmblema =
  | 'estrella' | 'luna' | 'sol' | 'ojo' | 'hoja' | 'ola' | 'brujula' | 'numeros' | 'burbuja'
  | 'lunanegra' | 'balanza' | 'templo' | 'hexagono' | 'carta' | 'dado' | 'moneda' | 'cristal' | 'libro' | 'espiral'

// Trazos de 24×24 con la misma línea (1.4) y extremos redondos.
const GLIFOS: Record<SimboloEmblema, JSX.Element> = {
  lunanegra: (
    <>
      <path d="M15.2 3.2A6.1 6.1 0 1 0 17.6 12 5 5 0 0 1 15.2 3.2Z" />
      <path d="M12 14.6V21M9.4 17.8h5.2" />
    </>
  ),
  estrella: <path d="M12 3 13.8 10.2 21 12 13.8 13.8 12 21 10.2 13.8 3 12 10.2 10.2Z" />,
  luna: <path d="M15.5 4.5A8.5 8.5 0 1 0 19.5 15.5 7 7 0 0 1 15.5 4.5Z" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7" />
    </>
  ),
  ojo: (
    <>
      <path d="M2.5 12C6 6.5 18 6.5 21.5 12 18 17.5 6 17.5 2.5 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  hoja: <path d="M5 19C5 9 11 4 19 5 20 13 15 19 5 19ZM5 19 13 11" />,
  ola: <path d="M3 9.5q3-4 6 0t6 0 6 0M3 14.5q3-4 6 0t6 0 6 0M3 19.5q3-4 6 0t6 0 6 0" />,
  brujula: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 6.5 14 12l-2 5.5L10 12Z" />
    </>
  ),
  numeros: <path d="M9 4 7.5 20M16.5 4 15 20M4.5 9H20M4 15h15.5" />,
  burbuja: (
    <>
      <circle cx="11" cy="13" r="7" />
      <path d="M7.5 11.5A4 4 0 0 1 10 8.8" />
      <circle cx="18.5" cy="5.5" r="1.8" />
    </>
  ),
  balanza: <path d="M12 4v15M6 19h12M5 8h14M5 8l-2.5 6h5ZM19 8l-2.5 6h5Z" />,
  templo: <path d="M3 9.5 12 4l9 5.5ZM5.5 11v7M10 11v7M14 11v7M18.5 11v7M3 20h18" />,
  hexagono: (
    <>
      <path d="M12 3.5 19.4 7.75v8.5L12 20.5 4.6 16.25v-8.5Z" />
      <path d="M12 8 16 14.5H8Z" />
    </>
  ),
  carta: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <path d="M12 8.5 13 11l2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" />
    </>
  ),
  dado: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <circle cx="8.8" cy="8.8" r=".7" />
      <circle cx="12" cy="12" r=".7" />
      <circle cx="15.2" cy="15.2" r=".7" />
    </>
  ),
  moneda: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <rect x="9.2" y="9.2" width="5.6" height="5.6" rx=".6" />
    </>
  ),
  cristal: <path d="M12 3 19 9 12 21 5 9ZM5 9h14M9 9l3-6 3 6M9 9l3 12M15 9l-3 12" />,
  libro: <path d="M4 5h7a1 1 0 0 1 1 1v13H5a1 1 0 0 1-1-1ZM20 5h-7a1 1 0 0 0-1 1v13h7a1 1 0 0 0 1-1Z" />,
  espiral: <path d="M12 12a1.2 1.2 0 1 1 1.6 1.1 3 3 0 1 1-3.7-3.6 5.2 5.2 0 1 1 6.3 6.6" />,
}

interface Props {
  simbolo: SimboloEmblema
  /** Lado en píxeles (por defecto 88). */
  tam?: number
  className?: string
}

export default function Emblema({ simbolo, tam = 88, className = '' }: Props) {
  const id = `emb-${simbolo}`
  const marcas = Array.from({ length: 24 }, (_, i) => i)
  return (
    <div className={`mx-auto flex items-center justify-center ${className}`} style={{ width: tam, height: tam }} aria-hidden="true">
      <svg viewBox="0 0 96 96" width={tam} height={tam} fill="none" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id={`${id}-oro`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E7C45A" />
            <stop offset="1" stopColor="#C8980A" />
          </linearGradient>
          <radialGradient id={`${id}-luz`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#a855f7" stopOpacity="0.38" />
            <stop offset="1" stopColor="#a855f7" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle className="emblema-luz" cx="48" cy="48" r="58" fill={`url(#${id}-luz)`} />
        <g className="emblema-anillo">
          {marcas.map(i => (
            <line
              key={i} x1="48" y1="4.5" x2="48" y2={i % 6 === 0 ? 10.5 : 7.5}
              stroke="#C8980A" strokeOpacity={i % 6 === 0 ? 0.9 : 0.45} strokeWidth="1.2" strokeLinecap="round"
              transform={`rotate(${i * 15} 48 48)`}
            />
          ))}
        </g>
        <circle cx="48" cy="48" r="38" stroke="#a855f7" strokeOpacity="0.55" strokeWidth="1" />
        <g className="emblema-anillo-inverso">
          <circle cx="48" cy="48" r="32" stroke="#a855f7" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 5" strokeLinecap="round" />
        </g>
        <circle cx="48" cy="48" r="27" fill="#0d0015" stroke={`url(#${id}-oro)`} strokeWidth="1.4" />
        <g transform="translate(30 30) scale(1.5)" stroke={`url(#${id}-oro)`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {GLIFOS[simbolo]}
        </g>
      </svg>
    </div>
  )
}
