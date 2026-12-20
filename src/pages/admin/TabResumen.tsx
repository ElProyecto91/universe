// src/pages/admin/TabResumen.tsx
// Vista rápida: cuánta gente hay, qué está gastando la IA y si la caché está funcionando.

import { cargarCacheHoy, cargarIAHoy, cargarPersonas } from './consultas'
import { entero, porcentaje, useCarga, usd, type PestanaId } from './nucleo'
import NegocioResumen from './NegocioResumen'
import { Aviso, Barra, Boton, Cifra, Datos, Tarjeta } from './ui'

// Por encima del 80 % del límite el gasto se marca en dorado; al llegar al 100 %, en rojo.
const tonoUso = (pct: number) => (pct >= 100 ? 'rojo' : pct >= 80 ? 'dorado' : 'morado')

function Consumo({ titulo, gasto, limite }: { titulo: string; gasto: number; limite: number }) {
  const pct = porcentaje(gasto, limite)
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-sm text-white">{titulo}</span>
        <span className="text-sm tabular-nums text-white">
          {usd(gasto)} <span className="text-xs text-white/50">de {usd(limite)}</span>
        </span>
      </div>
      <Barra valor={gasto} max={limite} tono={tonoUso(pct)} etiqueta={`${titulo}: ${pct} % del límite`} />
      <p className="mt-1.5 text-xs text-white/50">{pct} % del límite</p>
    </div>
  )
}

export default function TabResumen({ refresco, irA }: { refresco: number; irA: (id: PestanaId) => void }) {
  const personas = useCarga(cargarPersonas, refresco)
  const ia = useCarga(cargarIAHoy, refresco)
  const cache = useCarga(cargarCacheHoy, refresco)

  return (
    <div className="flex flex-col gap-4">
      {ia.datos && !ia.datos.config.activo && (
        <Aviso tipo="error" titulo="La IA está desactivada">
          <p>Todas las lecturas con IA fallan hasta que la reactives.</p>
          <Boton variante="secundario" onClick={() => irA('ia')} className="mt-3">Ir a IA</Boton>
        </Aviso>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta titulo="Personas" className="md:col-span-2">
          <Datos carga={personas}>
            {p => (
              <div className="grid grid-cols-3 gap-4">
                <Cifra valor={entero(p.total)} etiqueta="Registradas" />
                <Cifra valor={entero(p.premium)} etiqueta="Premium" tono="dorado" />
                <Cifra valor={entero(p.nuevas7d)} etiqueta="Nuevas en 7 días" tono="morado" />
              </div>
            )}
          </Datos>
        </Tarjeta>

        <NegocioResumen refresco={refresco} irAAudiencia={() => irA('audiencia')} />

        <Tarjeta titulo="IA hoy" ayuda="Llamadas reales a Gemini (día UTC). Lo servido desde la caché no cuenta.">
          <Datos carga={ia}>
            {d => (
              <div className="flex flex-col gap-5">
                <Cifra valor={entero(d.llamadasHoy)} etiqueta="Llamadas hoy" tono="morado" />
                <Consumo titulo="Gasto de hoy" gasto={d.gastoHoy} limite={d.config.presupuesto_diario_usd} />
                <Consumo titulo="Gasto del mes" gasto={d.gastoMes} limite={d.config.presupuesto_mensual_usd} />
              </div>
            )}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Caché hoy" ayuda="Lecturas servidas sin llamar a Gemini. Solo cuenta a quien aceptó la analítica.">
          <Datos carga={cache} esVacio={c => c.cacheadas + c.completadas === 0} vacio="Aún no hay lecturas hoy.">
            {c => {
              const total = c.cacheadas + c.completadas
              return (
                <div className="flex flex-col gap-5">
                  <Cifra valor={`${porcentaje(c.cacheadas, total)} %`} etiqueta="De las lecturas salieron de la caché" tono="verde" />
                  <div className="grid grid-cols-2 gap-4">
                    <Cifra valor={entero(c.cacheadas)} etiqueta="Desde caché (sin coste)" />
                    <Cifra valor={entero(c.completadas)} etiqueta="Con llamada a la IA" />
                  </div>
                </div>
              )
            }}
          </Datos>
        </Tarjeta>
      </div>
    </div>
  )
}
