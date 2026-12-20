// src/components/CargandoLectura.tsx
// Cargador de las lecturas de IA: un arco dorado que gira alrededor de una estrella que late.
// Sustituye a los tres puntos que rebotaban. Quieto con «reducir movimiento».
interface Props {
  /** Color del arco y de la estrella; por defecto el morado de la marca. */
  color?: string
  /** Centrado (para pantallas completas) o alineado a la izquierda (dentro de una tarjeta). */
  centrado?: boolean
}

export default function CargandoLectura({ color = '#a855f7', centrado = false }: Props) {
  return (
    <div role="status" aria-label="Cargando..." className={`flex py-3 ${centrado ? 'justify-center' : ''}`}>
      <svg viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="19" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.5" />
        <g className="cargador-arco">
          <path d="M24 5a19 19 0 0 1 19 19" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="5" r="2" fill="#E7C45A" />
        </g>
        <path
          className="cargador-estrella"
          d="M24 15 25.9 22.1 33 24 25.9 25.9 24 33 22.1 25.9 15 24 22.1 22.1Z"
          fill={color}
        />
      </svg>
    </div>
  )
}
