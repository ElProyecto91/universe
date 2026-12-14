// src/components/CabeceraPagina.tsx
// Cabecera de las páginas públicas de contenido: «← Volver» y el título centrado.
import { useNavigate } from 'react-router-dom'

export default function CabeceraPagina({ titulo, rutaAtras }: { titulo: string; rutaAtras: string }) {
  const navigate = useNavigate()
  return (
    <div className="flex items-center">
      <button onClick={() => navigate(rutaAtras)} className="text-purple-300 text-sm py-2 pr-3">← Volver</button>
      <div className="flex-1 text-center pr-10">
        <p className="text-white font-semibold text-sm">{titulo}</p>
      </div>
    </div>
  )
}
