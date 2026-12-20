// src/components/MedirNavegacion.tsx
// ============================================================
// Semitua — Una «página vista» por pantalla y cuánto tiempo estuvo a la vista
//
// No pinta nada. Si la persona aceptó las analíticas (`registrarEvento` lo comprueba cada vez), anota:
//   · `pagina_vista`: al entrar en una pantalla, con su ruta (sin «?» ni «#»).
//   · `permanencia`: al salir de ella o al pasar la app a segundo plano, con los milisegundos que estuvo a la
//     vista. Es aproximado: si el navegador cierra la pestaña sin avisar, ese último tramo no llega.
// Las pantallas internas (administración, panel de expertos…) no se miden: ver `rutaMedible`.
// ============================================================

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { registrarEvento } from '../hooks/useAnalytics'
import { analiticasPermitidas, EVENTO_CONSENTIMIENTO } from '../lib/consentimiento'
import { crearCronometro, permanenciaValida, rutaMedible } from '../lib/medicion'

const aVista = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'

export default function MedirNavegacion() {
  const { pathname } = useLocation()
  const cronometro = useRef(crearCronometro(Date.now(), aVista()))
  const rutaActual = useRef<string | null>(null)

  // Anota el tiempo acumulado de la pantalla actual y vuelve a poner el reloj a cero
  const anotarPermanencia = (sigueVisible: boolean) => {
    const ahora = Date.now()
    const ruta = rutaActual.current
    const ms = permanenciaValida(cronometro.current.leer(ahora))
    cronometro.current.reiniciar(ahora, sigueVisible)
    if (ruta && ms !== null) registrarEvento({ evento: 'permanencia', ruta, tiempoMs: ms })
  }

  // Cambio de pantalla: cierra la anterior y abre la nueva
  useEffect(() => {
    anotarPermanencia(aVista())
    const ruta = rutaMedible(pathname)
    rutaActual.current = ruta
    if (ruta) registrarEvento({ evento: 'pagina_vista', ruta })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // Segundo plano: se anota lo acumulado y el reloj se para hasta que la app vuelva a verse
  useEffect(() => {
    const alCambiar = () => {
      const ahora = Date.now()
      if (document.visibilityState === 'hidden') {
        anotarPermanencia(false)
        cronometro.current.pausar(ahora)
      } else {
        cronometro.current.seguir(ahora)
      }
    }
    // Si la persona acepta las analíticas con la pantalla ya abierta, esa pantalla cuenta desde ese momento
    const alDecidir = () => {
      cronometro.current.reiniciar(Date.now(), aVista())
      if (analiticasPermitidas() && rutaActual.current) registrarEvento({ evento: 'pagina_vista', ruta: rutaActual.current })
    }
    document.addEventListener('visibilitychange', alCambiar)
    window.addEventListener(EVENTO_CONSENTIMIENTO, alDecidir)
    return () => {
      document.removeEventListener('visibilitychange', alCambiar)
      window.removeEventListener(EVENTO_CONSENTIMIENTO, alDecidir)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}
