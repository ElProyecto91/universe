// src/hooks/useBuscarCiudades.ts
// ============================================================
// Semitua — Búsqueda de lugares con un pequeño retardo (para no cargar ficheros a cada tecla).
// Lo usan el selector de ciudad y la Carta Natal.
// ============================================================

import { useEffect, useState } from 'react'
import { buscarCiudades, type Ciudad } from '../lib/ciudades'
import { idiomaActual } from '../i18n/motor'

export function useBuscarCiudades(consulta: string, activo: boolean) {
  const [sugerencias, setSugerencias] = useState<Ciudad[]>([])
  const [listaNoCargo, setListaNoCargo] = useState(false)

  useEffect(() => {
    if (!activo) { setSugerencias([]); return }
    let vigente = true
    const espera = setTimeout(async () => {
      const r = await buscarCiudades(consulta, 8, idiomaActual())
      if (!vigente) return
      if (r === null) { setListaNoCargo(true); setSugerencias([]) } else { setListaNoCargo(false); setSugerencias(r) }
    }, 160)
    return () => { vigente = false; clearTimeout(espera) }
  }, [consulta, activo])

  return { sugerencias, listaNoCargo }
}
