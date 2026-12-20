// src/pages/admin/SaludIA.tsx
// Cómo le va a la IA de cara a la gente (30 días): qué fallos ve la persona, cuánto tarda y cuánto cuesta cada llamada.
// Los fallos y la rapidez salen de la analítica (solo de quien la aceptó); el coste, de ai_usage (todas las llamadas).

import { cargarAcciones, cargarContadoresNegocio, cargarLatenciaIA } from './consultas'
import { esFalloDeCupo, etiquetaFalloIA } from './etiquetas'
import { entero, useCarga, usd } from './nucleo'
import { Cifra, Datos, FilaBarra, Tarjeta } from './ui'

export default function SaludIA({ refresco }: { refresco: number }) {
  const acciones = useCarga(cargarAcciones, refresco)
  const latencia = useCarga(cargarLatenciaIA, refresco)
  const contadores = useCarga(cargarContadoresNegocio, refresco)

  return (
    <>
      <Tarjeta
        titulo="Fallos que ve la gente"
        ayuda="Últimos 30 días. Un cupo agotado no es una avería: es el límite haciendo su trabajo. En rojo, lo que sí hay que mirar."
      >
        <Datos carga={acciones} esVacio={a => a.filter(x => x.evento === 'fallo_ia').length === 0} vacio="Ningún fallo de la IA registrado en 30 días.">
          {todas => {
            const filas = todas.filter(a => a.evento === 'fallo_ia')
            const max = Math.max(...filas.map(f => f.veces), 1)
            return (
              <ul className="flex flex-col gap-4">
                {filas.map(f => (
                  <FilaBarra
                    key={f.detalle}
                    etiqueta={etiquetaFalloIA(f.detalle || 'desconocido')}
                    valor={f.veces}
                    max={max}
                    tono={esFalloDeCupo(f.detalle) ? 'dorado' : 'rojo'}
                    detalle={`${f.sesiones} ses.`}
                  />
                ))}
              </ul>
            )
          }}
        </Datos>
      </Tarjeta>

      <Tarjeta titulo="Rapidez de la IA" ayuda="Tiempo hasta recibir la lectura, últimos 30 días. La mediana es lo habitual; el percentil 95, lo que tardan las más lentas.">
        <Datos carga={latencia} esVacio={l => l.length === 0} vacio="Aún no hay lecturas con IA registradas.">
          {filas => (
            <ul className="divide-y divide-white/15">
              {filas.map(f => (
                <li key={f.modelo} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="min-w-0 truncate text-sm text-white">{f.modelo}</span>
                  <span className="shrink-0 text-sm tabular-nums text-white">
                    {(f.p50 / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s
                    <span className="ml-2 text-xs text-white/50">
                      típico · {(f.p95 / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s las lentas · {entero(f.llamadas)} llamadas
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Datos>
      </Tarjeta>

      <Tarjeta titulo="Coste, 30 días" ayuda="De la tabla de uso del servidor: cuenta todas las llamadas, hayan aceptado o no la analítica." className="md:col-span-2">
        <Datos carga={contadores}>
          {c => (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Cifra valor={usd(c.iaCoste30d)} etiqueta="Gasto en Gemini" tono="dorado" />
              <Cifra valor={entero(c.iaLlamadas30d)} etiqueta="Llamadas a Gemini" tono="morado" />
              <Cifra valor={c.iaLlamadas30d > 0 ? usd(c.iaCoste30d / c.iaLlamadas30d) : '—'} etiqueta="Coste medio por llamada" />
              <Cifra valor={entero(c.iaFallos30d)} etiqueta="Fallos con gasto registrado" tono={c.iaFallos30d > 0 ? 'rojo' : 'blanco'} />
            </div>
          )}
        </Datos>
      </Tarjeta>
    </>
  )
}
