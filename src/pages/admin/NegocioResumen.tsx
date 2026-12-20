// src/pages/admin/NegocioResumen.tsx
// Para el Resumen: las visitas de un vistazo y las cifras del negocio que no salen de la analítica
// (registros, lista de espera, avisos push, historial) más la salud del cron de horóscopos.
// Todo cuenta filas; nunca se muestran correos ni contenido de nadie (función admin_contadores).

import { cargarContadoresNegocio, cargarKpisSesiones } from './consultas'
import { avisoDeMuestra, pct } from './etiquetas'
import { entero, fechaCorta, useCarga } from './nucleo'
import { Aviso, Cifra, Datos, Insignia, Tarjeta } from './ui'

const NOMBRE_PLAN: Record<string, string> = { monthly: 'mensual', yearly: 'anual', expertos: 'expertos' }

export default function NegocioResumen({ refresco, irAAudiencia }: { refresco: number; irAAudiencia: () => void }) {
  const kpis = useCarga(cargarKpisSesiones, refresco)
  const negocio = useCarga(cargarContadoresNegocio, refresco)

  return (
    <>
      <Tarjeta
        titulo="Visitas"
        ayuda="Sesiones de quien aceptó la analítica, sin contar tu cuenta. El detalle está en Audiencia."
        accion={<button type="button" onClick={irAAudiencia} className="text-xs text-purple-300 underline hover:text-white">Ver Audiencia</button>}
        className="md:col-span-2"
      >
        <Datos carga={kpis}>
          {k => {
            const aviso = avisoDeMuestra(k.treintadias)
            return (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-3 gap-4">
                  <Cifra valor={entero(k.hoy)} etiqueta="Hoy" tono="morado" />
                  <Cifra valor={entero(k.sietedias)} etiqueta="7 días" tono="morado" />
                  <Cifra valor={entero(k.treintadias)} etiqueta="30 días" tono="morado" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Cifra valor={`${pct(k.conLectura, k.treintadias)} %`} etiqueta="Terminan una lectura" tono="verde" />
                  <Cifra valor={`${pct(k.vuelven, k.treintadias)} %`} etiqueta="Ya habían venido antes" tono="verde" />
                </div>
                {aviso && <Aviso tipo="alerta">{aviso}</Aviso>}
              </div>
            )
          }}
        </Datos>
      </Tarjeta>

      <Tarjeta titulo="Negocio" ayuda="Lista de espera, avisos del recordatorio diario y lecturas guardadas.">
        <Datos carga={negocio}>
          {n => (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                <Cifra valor={entero(n.listaEspera)} etiqueta="En la lista de espera" tono="dorado" />
                <Cifra valor={entero(n.listaEspera7d)} etiqueta="Nuevas en 7 días" tono="morado" />
              </div>
              {Object.keys(n.listaEsperaPorPlan).length > 0 && (
                <p className="text-xs text-white/50">
                  {Object.entries(n.listaEsperaPorPlan).map(([plan, v]) => `${entero(v)} ${NOMBRE_PLAN[plan] ?? plan}`).join(' · ')}
                </p>
              )}
              <div className="grid grid-cols-2 gap-4">
                <Cifra valor={entero(n.pushActivos)} etiqueta="Dispositivos con aviso diario" />
                <Cifra valor={entero(n.lecturasGuardadas30d)} etiqueta="Lecturas guardadas en 30 días" />
              </div>
              <p className="text-xs text-white/50">
                {n.personasConHistorial === 1 ? '1 persona tiene' : `${entero(n.personasConHistorial)} personas tienen`} historial guardado.
              </p>
            </div>
          )}
        </Datos>
      </Tarjeta>

      <Tarjeta titulo="Salud" ayuda="El cron de horóscopos y la caché de la IA.">
        <Datos carga={negocio}>
          {n => (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-white">Horóscopo de los 12 signos, últimos 7 días</span>
                <Insignia tono={n.horoscopoDiasCompletos7d >= 6 ? 'verde' : n.horoscopoDiasCompletos7d >= 3 ? 'dorado' : 'rojo'}>
                  {n.horoscopoDiasCompletos7d} de 7 días
                </Insignia>
              </div>
              <p className="text-xs text-white/50">
                Último día con los 12 signos: {n.horoscopoUltimoDiaCompleto ? fechaCorta(n.horoscopoUltimoDiaCompleto) : 'ninguno'}. Si fallan, la página
                sigue funcionando con la caché y la IA ligera, pero cuesta más.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Cifra valor={entero(n.cacheIAFilas)} etiqueta="Respuestas en la caché de la IA" />
                <Cifra valor={entero(n.iaFallos30d)} etiqueta="Fallos con gasto en 30 días" tono={n.iaFallos30d > 0 ? 'rojo' : 'blanco'} />
              </div>
            </div>
          )}
        </Datos>
      </Tarjeta>
    </>
  )
}
