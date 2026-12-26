// src/lib/regiones.ts
// ============================================================
// Semitua — Tradiciones agrupadas por regiones del planeta (opción de /tradiciones).
// Criterio: la región donde nace, con pruebas, el sistema concreto que usa la herramienta; no donde se practica hoy ni a quién
// se atribuye por leyenda. Lo que mezcla varias va en «De varias regiones» y las herramientas propias o del cielo en «Sin una
// región concreta»: no se inventa un origen. Las fuentes y el grado de certeza de cada asignación están en docs/regiones-origen.md.
// Cada tarjeta de Tradiciones.tsx debe estar aquí una sola vez (lo comprueba scripts/regiones-prueba.mjs).
// Qué tarjeta va en cada región está en regiones-tarjetas.json (los id no son texto que traducir). Módulo puro (sin React).
// ============================================================

import tarjetas from './regiones-tarjetas.json'
import datos from './regiones-origen.json'

export const REGIONES = [
  { id: 'europa', nombre: 'Europa', nota: 'Del tarot italiano y las runas a la psicología de Jung y el calendario pagano moderno.' },
  { id: 'oriente', nombre: 'Oriente Próximo', nota: 'La astrología nace en Mesopotamia y toma su forma actual en el Egipto de época griega.' },
  { id: 'africa', nombre: 'África', nota: 'La tradición yoruba y el contenido egipcio de otras herramientas.' },
  { id: 'asia', nombre: 'Asia', nota: 'Tradiciones de China, Japón, India y Tíbet.' },
  { id: 'america', nombre: 'América', nota: 'El calendario maya y prácticas modernas nacidas en Estados Unidos, como la numerología actual.' },
  { id: 'varias', nombre: 'De varias regiones', nota: 'Reúnen o comparan tradiciones de distintos lugares.' },
  { id: 'sin-region', nombre: 'Sin una región concreta', nota: 'Herramientas propias, de autoconocimiento o del cielo, que no pertenecen a un lugar.' },
] as const
export type RegionId = (typeof REGIONES)[number]['id']

export const REGION_DE: Readonly<Record<string, RegionId>> = Object.fromEntries(
  REGIONES.flatMap(r => (tarjetas as Record<RegionId, string[]>)[r.id].map(id => [id, r.id])),
)

/** El origen que se enseña en cada tarjeta. Las de «De varias regiones» y «Sin una región concreta» no tienen. */
export const ORIGEN_DE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(datos.origenes).flatMap(([origen, ids]) => ids.map(id => [id, origen])),
)

/** Herramientas que salen además en otra región por parte de su contenido, con el motivo que se enseña. */
export const SECUNDARIAS: Readonly<Partial<Record<RegionId, Record<string, string>>>> = datos.secundarias

/**
 * Las herramientas agrupadas en el orden de REGIONES, sin grupos vacíos. En cada región van primero las de ese origen
 * (con `origen`) y después las que aparecen por su contenido (con `aporta`); dentro de cada bloque, el orden recibido.
 */
export function porRegiones<T extends { id: string }>(lista: readonly T[]) {
  return REGIONES.map(r => ({
    nombre: r.nombre,
    nota: r.nota,
    tradiciones: [
      ...lista.filter(x => REGION_DE[x.id] === r.id).map(x => ({ ...x, origen: ORIGEN_DE[x.id], aporta: undefined as string | undefined })),
      ...lista.filter(x => SECUNDARIAS[r.id]?.[x.id]).map(x => ({ ...x, origen: undefined as string | undefined, aporta: SECUNDARIAS[r.id]?.[x.id] })),
    ],
  })).filter(g => g.tradiciones.length > 0)
}
