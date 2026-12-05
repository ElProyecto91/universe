// src/lib/cargaPerezosa.ts
// ============================================================
// Semitua — Carga bajo demanda de páginas
//
// Cada página es un trozo de JavaScript que se descarga al entrar en ella. Tras un despliegue
// nuevo, una pestaña abierta con la versión anterior puede pedir un trozo que ya no existe:
// en ese caso se recarga la página UNA vez (con la versión nueva) en vez de dejarla en blanco.
// ============================================================

import { lazy, type ComponentType } from 'react'

const CLAVE = 'semitua_recarga_por_trozo'

export function cargaPerezosa<T extends ComponentType<any>>(importar: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const modulo = await importar()
      try { sessionStorage.removeItem(CLAVE) } catch { /* sin almacenamiento */ }
      return modulo
    } catch (err) {
      let yaRecargado = false
      try { yaRecargado = sessionStorage.getItem(CLAVE) === '1' } catch { /* sin almacenamiento */ }
      if (!yaRecargado && typeof window !== 'undefined') {
        try { sessionStorage.setItem(CLAVE, '1') } catch { /* sin almacenamiento */ }
        window.location.reload()
        // La página se recarga; esta promesa no debe resolverse ni fallar mientras tanto
        return new Promise<{ default: T }>(() => {})
      }
      throw err
    }
  })
}
