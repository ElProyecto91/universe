// src/components/BotonVoz.tsx
// ============================================================
// Semitua — Botón «Escuchar»: lee en voz alta una lectura con la voz del dispositivo (ver src/lib/voz.ts).
// Solo voces locales: si el dispositivo no tiene una en este idioma, el botón no aparece.
// Nada de esto usa IA, red ni cupo.
// ============================================================

import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import { idiomaActual } from '../i18n/motor'
import { alCambiarVoces, estadoVoz, hayVoz, leerEnVoz, pararVoz, pausarVoz, seguirVoz, suscribirVoz } from '../lib/voz'

const boton = 'px-4 py-2 rounded-full border border-white/15 text-purple-300 text-sm active:bg-white/10'

export default function BotonVoz({ texto }: { texto: string }) {
  const id = useId()
  const idioma = idiomaActual()
  const [disponible, setDisponible] = useState(() => hayVoz(idioma))
  const estado = useSyncExternalStore(suscribirVoz, () => estadoVoz(id), () => 'parado' as const)

  // Las voces pueden tardar en cargar (o instalarse mientras tanto)
  useEffect(() => {
    setDisponible(hayVoz(idioma))
    return alCambiarVoces(() => setDisponible(hayVoz(idioma)))
  }, [idioma])

  // Al salir de la pantalla o bloquear el móvil la voz no debe seguir sonando
  useEffect(() => {
    const alOcultar = () => { if (document.visibilityState === 'hidden') pausarVoz(id) }
    document.addEventListener('visibilitychange', alOcultar)
    return () => { document.removeEventListener('visibilitychange', alOcultar); pararVoz(id) }
  }, [id])

  if (!disponible) return null

  return (
    <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Escuchar esta lectura">
      {estado === 'parado' && (
        <button type="button" onClick={() => { leerEnVoz(id, texto, idioma) }} className={boton}><span aria-hidden="true">🔊</span> Escuchar</button>
      )}
      {estado === 'leyendo' && (
        <button type="button" onClick={() => pausarVoz(id)} className={boton}>Pausar</button>
      )}
      {estado === 'pausado' && (
        <button type="button" onClick={() => seguirVoz(id)} className={boton}>Seguir escuchando</button>
      )}
      {estado !== 'parado' && (
        <button type="button" onClick={() => pararVoz(id)} className={boton}>Parar</button>
      )}
    </div>
  )
}
