// src/pages/admin/TabAnaliticas.tsx
// Qué herramientas se usan, qué acciones hace la gente y cómo de contenta está. Todo sale de las vistas
// v_* de Supabase, que cuentan solo eventos de quien aceptó la analítica (ver src/lib/consentimiento.ts).
// Quién llega, de dónde y cuándo está en la pestaña Audiencia.

import {
  cargarAcciones, cargarHerramientasSesiones, cargarModelos, cargarPaywalls, cargarSatisfaccion,
} from './consultas'
import { EVENTOS_DE_LA_IA, etiquetaAccion, pct } from './etiquetas'
import { entero, useCarga } from './nucleo'
import { Aviso, Datos, FilaBarra, Tarjeta } from './ui'

export default function TabAnaliticas({ refresco }: { refresco: number }) {
  const herramientas = useCarga(cargarHerramientasSesiones, refresco)
  const acciones = useCarga(cargarAcciones, refresco)
  const satisfaccion = useCarga(cargarSatisfaccion, refresco)
  const paywalls = useCarga(cargarPaywalls, refresco)
  const modelos = useCarga(cargarModelos, refresco)

  return (
    <div className="flex flex-col gap-4">
      <Aviso tipo="info">
        Estas cifras solo incluyen visitas que aceptaron la analítica. Sirven para ver tendencias, no para contar personas.
      </Aviso>

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta
          titulo="Herramientas, últimos 30 días"
          ayuda="Aperturas, lecturas terminadas (con IA o desde la caché) y veces que se topan con el límite. «Leen» es el porcentaje de aperturas que acaban en lectura."
          className="md:col-span-2"
        >
          <Datos carga={herramientas} esVacio={r => r.length === 0} vacio="Aún no hay uso de herramientas registrado en 30 días.">
            {filas => {
              const max = Math.max(...filas.map(f => f.aperturas), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => {
                    const lecturas = f.lecturasIA + f.lecturasCache
                    const partes: string[] = []
                    if (lecturas > 0) partes.push(`${entero(lecturas)} lecturas (${pct(f.lecturasCache, lecturas)} % de la caché)`)
                    if (f.aperturas > 0 && lecturas > 0) partes.push(`leen ${Math.min(100, pct(lecturas, f.aperturas))} %`)
                    if (f.limites > 0) partes.push(`${f.limites} veces al límite`)
                    return (
                      <FilaBarra
                        key={f.herramienta}
                        etiqueta={f.herramienta}
                        valor={f.aperturas}
                        max={max}
                        detalle={`${entero(f.sesiones)} ses.`}
                        nota={partes.length > 0 ? partes.join(' · ') : undefined}
                      />
                    )
                  })}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Acciones" ayuda="Instalar la app, compartir, escuchar, cuenta, lista de espera y avisos. Últimos 30 días." className="md:col-span-2">
          <Datos carga={acciones} esVacio={a => a.filter(x => !EVENTOS_DE_LA_IA.has(x.evento)).length === 0} vacio="Aún no hay acciones registradas.">
            {todas => {
              const filas = todas.filter(a => !EVENTOS_DE_LA_IA.has(a.evento))
              const max = Math.max(...filas.map(f => f.veces), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra
                      key={`${f.evento}|${f.detalle}`}
                      etiqueta={etiquetaAccion(f.evento, f.detalle)}
                      valor={f.veces}
                      max={max}
                      detalle={`${f.sesiones} ses.`}
                    />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Satisfacción" ayuda="Porcentaje de valoraciones positivas por herramienta.">
          <Datos carga={satisfaccion} esVacio={s => s.length === 0} vacio="Aún no hay valoraciones.">
            {filas => (
              <ul className="flex flex-col gap-4">
                {filas.map(f => (
                  <FilaBarra
                    key={f.herramienta}
                    etiqueta={f.herramienta}
                    valor={f.pct}
                    unidad=" %"
                    max={100}
                    tono={f.pct >= 70 ? 'verde' : f.pct >= 40 ? 'dorado' : 'rojo'}
                    detalle={`${f.positivas}+ / ${f.negativas}−`}
                  />
                ))}
              </ul>
            )}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Dónde se topan con el límite" ayuda="Veces que alguien llegó al paywall, por herramienta.">
          <Datos carga={paywalls} esVacio={p => p.length === 0} vacio="Nadie ha llegado al paywall.">
            {filas => {
              const max = Math.max(...filas.map(f => f.veces), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={f.herramienta} etiqueta={f.herramienta} valor={f.veces} max={max} tono="dorado" detalle={`${f.usuarios} pers.`} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Modelos de IA" ayuda="Llamadas reales, sin contar las servidas desde la caché." className="md:col-span-2">
          <Datos carga={modelos} esVacio={m => m.length === 0}>
            {filas => (
              <ul className="divide-y divide-white/15">
                {filas.map(f => (
                  <li key={f.modelo} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0 truncate text-sm text-white" title={f.modelo}>{f.modelo}</span>
                    <span className="shrink-0 text-sm tabular-nums text-white">
                      {entero(f.llamadas)}
                      <span className="ml-2 text-xs text-white/50">
                        {f.tiempoMs !== null ? `${(f.tiempoMs / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s de media` : ''}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Datos>
        </Tarjeta>
      </div>
    </div>
  )
}
