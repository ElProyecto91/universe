// src/pages/admin/TabAnaliticas.tsx
// Qué se usa, cuándo y cómo de contenta está la gente. Todo sale de las vistas v_* de Supabase,
// que cuentan solo eventos de quien aceptó la analítica (ver src/lib/consentimiento.ts).

import {
  cargarDispositivos, cargarModelos, cargarOrigenes, cargarPaywalls, cargarRanking,
  cargarSatisfaccion, cargarUsoPorHora, cargarUsuariosDiarios,
} from './consultas'
import { entero, useCarga } from './nucleo'
import { Aviso, Datos, FilaBarra, GraficoBarras, Tarjeta, type PuntoBarra } from './ui'

const DIAS_GRAFICO = 30

/** Rellena con ceros los días sin actividad: la vista solo devuelve los días con eventos. */
function ultimosDias(filas: { fecha: string; activos: number }[]): PuntoBarra[] {
  const porFecha = new Map(filas.map(f => [f.fecha, f.activos]))
  const hoy = Date.now()
  return Array.from({ length: DIAS_GRAFICO }, (_, i) => {
    const iso = new Date(hoy - (DIAS_GRAFICO - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    const [, mes, dia] = iso.split('-')
    const valor = porFecha.get(iso) ?? 0
    return {
      clave: iso,
      valor,
      titulo: `${dia}/${mes}: ${valor} ${valor === 1 ? 'persona activa' : 'personas activas'}`,
      marca: i % 7 === 0 ? `${dia}/${mes}` : undefined,
    }
  })
}

export default function TabAnaliticas({ refresco }: { refresco: number }) {
  const ranking = useCarga(cargarRanking, refresco)
  const diarios = useCarga(cargarUsuariosDiarios, refresco)
  const horas = useCarga(cargarUsoPorHora, refresco)
  const satisfaccion = useCarga(cargarSatisfaccion, refresco)
  const paywalls = useCarga(cargarPaywalls, refresco)
  const dispositivos = useCarga(cargarDispositivos, refresco)
  const modelos = useCarga(cargarModelos, refresco)
  const origenes = useCarga(cargarOrigenes, refresco)

  return (
    <div className="flex flex-col gap-4">
      <Aviso tipo="info">
        Estas cifras solo incluyen visitas que aceptaron la analítica. Sirven para ver tendencias, no para contar personas.
      </Aviso>

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta titulo="Herramientas más usadas" ayuda="Eventos registrados por herramienta, con personas distintas y lecturas completadas." className="md:col-span-2">
          <Datos carga={ranking} esVacio={r => r.length === 0}>
            {filas => {
              const max = Math.max(...filas.map(f => f.total_usos), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra
                      key={f.herramienta}
                      etiqueta={f.herramienta}
                      valor={f.total_usos}
                      max={max}
                      detalle={`${entero(f.usuarios_unicos)} pers.${f.pct_completadas !== null ? ` · ${f.pct_completadas} % completadas` : ''}`}
                    />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Personas activas por día" ayuda="Últimos 30 días.">
          <Datos carga={diarios} esVacio={d => d.length === 0}>
            {filas => {
              const puntos = ultimosDias(filas)
              const pico = puntos.reduce((a, b) => (b.valor > a.valor ? b : a), puntos[0])
              return <GraficoBarras puntos={puntos} resumen={`Personas activas por día en los últimos 30 días. Máximo: ${pico.titulo}`} />
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Uso por hora" ayuda="Últimos 7 días, en hora UTC (en España, sumar 1 h en invierno y 2 h en verano).">
          <Datos carga={horas} esVacio={h => h.length === 0}>
            {filas => {
              const porHora = new Map(filas.map(f => [f.hora, f.total]))
              const puntos: PuntoBarra[] = Array.from({ length: 24 }, (_, h) => {
                const valor = porHora.get(h) ?? 0
                return { clave: String(h), valor, titulo: `${h} h UTC: ${valor} eventos`, marca: h % 6 === 0 ? `${h} h` : undefined }
              })
              const pico = puntos.reduce((a, b) => (b.valor > a.valor ? b : a), puntos[0])
              return <GraficoBarras puntos={puntos} resumen={`Uso por hora en los últimos 7 días. Máximo: ${pico.titulo}`} />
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

        <Tarjeta titulo="De dónde llegan" ayuda="Sesiones de los últimos 30 días por enlace o web de origen. «directo» es quien escribe la dirección o abre la app instalada. Si publicas con un enlace como semitua.com/hoy?utm_source=instagram&utm_campaign=carta-del-dia, aparece aquí con ese nombre." className="md:col-span-2">
          <Datos carga={origenes} esVacio={o => o.length === 0} vacio="Aún no hay visitas con origen registrado.">
            {filas => {
              const max = Math.max(...filas.map(f => f.sesiones), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra
                      key={`${f.origen}|${f.campana ?? ''}`}
                      etiqueta={f.campana ? `${f.origen} · ${f.campana}` : f.origen}
                      valor={f.sesiones}
                      max={max}
                      detalle={`${f.vuelven} vuelven · ${f.lecturas} lecturas`}
                    />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Dispositivos">
          <Datos carga={dispositivos} esVacio={d => d.length === 0}>
            {filas => (
              <ul className="flex flex-col gap-4">
                {filas.map(f => (
                  <FilaBarra key={f.dispositivo} etiqueta={f.dispositivo} valor={f.pct} unidad=" %" max={100} detalle={`${f.usuarios} pers.`} />
                ))}
              </ul>
            )}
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
