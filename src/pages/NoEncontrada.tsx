// src/pages/NoEncontrada.tsx
// Ruta comodín: una dirección que no existe ya no deja la pantalla en blanco.

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import Emblema from '../components/Emblema'

export default function NoEncontrada() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Página no encontrada · Semitua'
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (robots) robots.setAttribute('content', 'noindex, nofollow')
  }, [])

  return (
    <PageLayout>
      <div className="flex flex-col items-center gap-6 pt-16 text-center">
        <Emblema simbolo="luna" className="mb-3" />
        <h1 className="text-2xl font-bold text-white">Este camino no existe</h1>
        <p className="text-white/50 text-sm leading-relaxed max-w-xs">
          La página que buscas no está aquí. Puede que la dirección esté mal escrita o que ya no exista.
        </p>
        <button
          onClick={() => navigate('/')}
          className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 px-8 rounded-full hover:opacity-90 transition"
        >
          Volver al inicio
        </button>
      </div>
    </PageLayout>
  )
}
