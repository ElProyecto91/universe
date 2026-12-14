// src/components/PageLayout.tsx
// ============================================================
// Semitua — Layout base para todas las páginas
// Fondo + overlay + resplandor resueltos aquí una vez para siempre.
// Las capas usan style inline para garantizar que funcionan
// independientemente de la configuración de Tailwind.
//
// Las capas de fondo son `position: fixed` en vez de
// `background-attachment: fixed`: en el móvil, esta última obliga a
// repintar la imagen en cada fotograma del desplazamiento y en iOS se ignora.
// ============================================================

import { ReactNode } from 'react'

interface PageLayoutProps {
  children: ReactNode
  fullWidth?: boolean
}

const capa = {
  position: 'fixed' as const,
  inset: 0,
  pointerEvents: 'none' as const,
}

// Estrellas, casi tapadas por el overlay (queda un 8 % de imagen)
const estilosEstrellas = {
  ...capa,
  backgroundImage: 'url(/fondo-estrellas.webp)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  zIndex: 0,
}

// Overlay inline — NO depende de Tailwind, siempre funciona
const estilosOverlay = {
  ...capa,
  backgroundColor: 'rgba(0, 0, 0, 0.92)',
  zIndex: 0,
}

// Resplandor de marca: morado (#a855f7) desde arriba. Da profundidad a las pantallas con poco
// contenido sin bajar el contraste del texto (el fondo sigue siendo casi negro a media pantalla).
const estilosResplandor = {
  ...capa,
  background: 'radial-gradient(120% 55% at 50% -8%, rgba(168, 85, 247, 0.30), transparent 62%)',
  zIndex: 0,
}

export default function PageLayout({ children, fullWidth = false }: PageLayoutProps) {
  return (
    <div className="pagina-base text-white flex flex-col relative" style={{ backgroundColor: '#0d0015' }}>
      <div aria-hidden="true" style={estilosEstrellas} />
      <div aria-hidden="true" style={estilosOverlay} />
      <div aria-hidden="true" style={estilosResplandor} />
      <div
        className={`pagina-entrada relative flex flex-col flex-1 ${
          fullWidth ? 'w-full' : 'w-full max-w-sm mx-auto px-6 py-10'
        }`}
        style={{ zIndex: 1 }}
      >
        {children}
      </div>
    </div>
  )
}
