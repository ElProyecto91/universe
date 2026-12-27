// src/pages/admin/TabAudiencia.tsx
// Quién llega, de dónde, por qué página entra, qué hace y si vuelve. Todo se cuenta por SESIÓN de los
// últimos 30 días, de quien aceptó la analítica y sin la cuenta administradora (migración
// 20261221000000_analytics_medicion). No son personas: una persona puede abrir varias sesiones.

import { useState } from 'react'
import { CATEGORIAS } from '../Tradiciones'
import {
  cargarVistasPagina,
  cargarEntradas, cargarEtapasVisita, cargarFlujoPaginas, cargarKpisSesiones, cargarOrigenes, cargarPaginas,
  cargarPerfilVisitantes, cargarRetencionSesiones, cargarSesionesDiarias,
  type DimensionPerfil,
} from './consultas'
import { avisoDeMuestra, consultasPorDia, etiquetaDia, etiquetaRuta, formatearSegundos, pct } from './etiquetas'
import { entero, useCarga } from './nucleo'
import { Aviso, Cifra, Datos, FilaBarra, GraficoBarras, serieDiaria, Tarjeta, type PuntoBarra } from './ui'

type Perfil = Record<DimensionPerfil, { valor: string; sesiones: number }[]>

/** Lista de barras de una dimensión (idioma, país…). */
function ListaPerfil({ titulo, filas, etiqueta }: { titulo: string; filas: { valor: string; sesiones: number }[]; etiqueta?: (v: string) => string }) {
  const max = Math.max(...filas.map(f => f.sesiones), 1)
  return (
    <div>
      <h3 className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-purple-300">{titulo}</h3>
      {filas.length === 0 ? (
        <p className="text-sm text-white/50">Sin datos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filas.slice(0, 6).map(f => (
            <FilaBarra key={f.valor} etiqueta={etiqueta ? etiqueta(f.valor) : f.valor} valor={f.sesiones} max={max} />
          ))}
        </ul>
      )}
    </div>
  )
}

/** Barras de 24 horas (UTC) o 7 días de la semana a partir de la dimensión. */
function serieDe(filas: { valor: string; sesiones: number }[], n: number, rotulo: (i: number) => string, marcaCada: number): PuntoBarra[] {
  const porValor = new Map(filas.map(f => [Number(f.valor), f.sesiones]))
  return Array.from({ length: n }, (_, i) => {
    const valor = porValor.get(i) ?? 0
    return { clave: String(i), valor, titulo: `${rotulo(i)}: ${valor} ${valor === 1 ? 'sesión' : 'sesiones'}`, marca: i % marcaCada === 0 ? rotulo(i) : undefined }
  })
}

const HERRAMIENTAS = CATEGORIAS.flatMap(c => c.tradiciones)

/** Un día cada vez, elegido en una lista: en el móvil cabe entero. */
function ConsultasDelDia({ vistas }: { vistas: { ruta: string; sesion: string; fecha: string }[] }) {
  const [elegido, setElegido] = useState('')
  const dias = consultasPorDia(vistas, HERRAMIENTAS)
  const dia = dias.find(d => d.dia === elegido) ?? dias[0]
  if (!dia) return <p className="text-sm text-white/50">Aún no se ha abierto ninguna herramienta.</p>
  const max = Math.max(...dia.tradiciones.map(f => f.sesiones), 1)
  const nombreDelDia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'long' })
  return (
    <div className="flex flex-col gap-4">
      <select aria-label="Día" value={dia.dia} onChange={e => setElegido(e.target.value)}
        className="w-full rounded-2xl border border-white/15 bg-[#0d0015] px-4 py-3 text-sm text-white">
        {dias.map(d => <option key={d.dia} value={d.dia}>{nombreDelDia(d.dia)}</option>)}
      </select>
      <ul className="flex flex-col gap-3">
        {dia.tradiciones.map(f => <FilaBarra key={f.nombre} etiqueta={f.nombre} valor={f.sesiones} max={max} />)}
      </ul>
    </div>
  )
}

export default function TabAudiencia({ refresco }: { refresco: number }) {
  const kpis = useCarga(cargarKpisSesiones, refresco)
  const diarias = useCarga(cargarSesionesDiarias, refresco)
  const etapas = useCarga(cargarEtapasVisita, refresco)
  const origenes = useCarga(cargarOrigenes, refresco)
  const entradas = useCarga(cargarEntradas, refresco)
  const paginas = useCarga(cargarPaginas, refresco)
  const flujo = useCarga(cargarFlujoPaginas, refresco)
  const retencion = useCarga(cargarRetencionSesiones, refresco)
  const perfil = useCarga(cargarPerfilVisitantes, refresco)
  const vistas = useCarga(cargarVistasPagina, refresco)

  const aviso = kpis.datos ? avisoDeMuestra(kpis.datos.treintadias) : null

  return (
    <div className="flex flex-col gap-4">
      <Aviso tipo="info">
        Se cuentan sesiones (visitas), no personas, de los últimos 30 días y solo de quien aceptó la analítica.
        No incluye tu propia cuenta cuando has iniciado sesión.
      </Aviso>
      {aviso && <Aviso tipo="alerta" titulo="Poca muestra">{aviso}</Aviso>}

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta titulo="Visitas" ayuda="Sesiones nuevas de cada periodo (día UTC)." className="md:col-span-2">
          <Datos carga={kpis}>
            {k => (
              <div className="flex flex-col gap-6">
                <div className="grid grid-cols-3 gap-4">
                  <Cifra valor={entero(k.hoy)} etiqueta="Hoy" tono="morado" />
                  <Cifra valor={entero(k.sietedias)} etiqueta="7 días" tono="morado" />
                  <Cifra valor={entero(k.treintadias)} etiqueta="30 días" tono="morado" />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Cifra valor={`${pct(k.vuelven, k.treintadias)} %`} etiqueta="Ya habían venido antes" tono="verde" />
                  <Cifra valor={`${pct(k.conLectura, k.treintadias)} %`} etiqueta="Terminan una lectura" tono="verde" />
                  <Cifra valor={k.conPaginas > 0 ? `${pct(k.unaPagina, k.conPaginas)} %` : '—'} etiqueta="Se van tras una sola página" tono="dorado" />
                  <Cifra valor={k.conPaginas > 0 ? k.paginasPorSesion.toLocaleString('es-ES') : '—'} etiqueta="Páginas por visita" />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Cifra valor={formatearSegundos(k.segundosPorSesion)} etiqueta="Tiempo con la pantalla a la vista" />
                  <Cifra valor={entero(k.conLimite)} etiqueta="Visitas que llegan al límite" tono="dorado" />
                </div>
              </div>
            )}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Visitas por día" ayuda="Últimos 30 días.">
          <Datos carga={diarias} esVacio={d => d.length === 0}>
            {filas => {
              const puntos = serieDiaria(filas.map(f => ({ fecha: f.fecha, valor: f.valor })), n => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`)
              const pico = puntos.reduce((a, b) => (b.valor > a.valor ? b : a), puntos[0])
              return <GraficoBarras puntos={puntos} resumen={`Sesiones por día en los últimos 30 días. Máximo: ${pico.titulo}`} />
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Qué hacen las visitas" ayuda="Cuántas sesiones llegan a cada etapa. No es un embudo estricto: alguien puede llegar al límite sin haber leído.">
          <Datos carga={etapas} esVacio={e => e.every(x => x.sesiones === 0)}>
            {filas => {
              const total = Math.max(filas[0]?.sesiones ?? 0, 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={f.etapa} etiqueta={f.etapa} valor={f.sesiones} max={total} detalle={`${pct(f.sesiones, total)} %`} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Tradiciones consultadas cada día" ayuda="Cuántas visitas abrieron cada herramienta ese día, sin nombres ni consultas. Últimos 30 días." className="md:col-span-2">
          <Datos carga={vistas} esVacio={v => v.length === 0} vacio="Aún no hay páginas vistas registradas.">
            {filas => <ConsultasDelDia vistas={filas} />}
          </Datos>
        </Tarjeta>

        <Tarjeta
          titulo="De dónde llegan"
          ayuda="Sesiones por enlace o web de origen. «directo» es quien escribe la dirección o abre la app instalada. Si publicas con un enlace como semitua.com/hoy?utm_source=instagram&utm_campaign=carta-del-dia, aparece aquí con ese nombre."
          className="md:col-span-2"
        >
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

        <Tarjeta titulo="Por dónde entran" ayuda="Primera página de cada visita. «Siguen» son las que abren otra página después.">
          <Datos carga={entradas} esVacio={e => e.length === 0} vacio="Aún no hay páginas vistas registradas.">
            {filas => {
              const max = Math.max(...filas.map(f => f.sesiones), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={f.ruta} etiqueta={etiquetaRuta(f.ruta)} valor={f.sesiones} max={max} detalle={`${f.siguen} siguen · ${f.conLectura} leen`} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Páginas más vistas" ayuda="Vistas y tiempo medio con la pantalla a la vista (aproximado).">
          <Datos carga={paginas} esVacio={p => p.length === 0} vacio="Aún no hay páginas vistas registradas.">
            {filas => {
              const max = Math.max(...filas.map(f => f.vistas), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={f.ruta} etiqueta={etiquetaRuta(f.ruta)} valor={f.vistas} max={max} detalle={f.segundos > 0 ? formatearSegundos(f.segundos) : undefined} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Recorridos" ayuda="De qué página a cuál pasan las visitas." className="md:col-span-2">
          <Datos carga={flujo} esVacio={f => f.length === 0} vacio="Aún no hay recorridos registrados.">
            {filas => {
              const max = Math.max(...filas.map(f => f.veces), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={`${f.origen}>${f.destino}`} etiqueta={`${etiquetaRuta(f.origen)}  →  ${etiquetaRuta(f.destino)}`} valor={f.veces} max={max} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Vuelven" ayuda="Número de visita del dispositivo (cuenta las veces que ha vuelto el mismo navegador).">
          <Datos carga={retencion} esVacio={r => r.length === 0}>
            {filas => {
              const max = Math.max(...filas.map(f => f.sesiones), 1)
              return (
                <ul className="flex flex-col gap-4">
                  {filas.map(f => (
                    <FilaBarra key={f.tramo} etiqueta={f.tramo} valor={f.sesiones} max={max} detalle={`${f.conLectura} leen`} />
                  ))}
                </ul>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Cuándo se conectan" ayuda="Sesiones por hora (UTC; en España, +1 h en invierno y +2 h en verano).">
          <Datos carga={perfil} esVacio={(p: Perfil) => p.hora.length === 0}>
            {p => {
              const horas = serieDe(p.hora, 24, i => `${i} h`, 6)
              const dias = serieDe(p.dia, 7, i => etiquetaDia(i).slice(0, 3), 1)
              return (
                <div className="flex flex-col gap-6">
                  <GraficoBarras puntos={horas} resumen="Sesiones por hora del día (UTC)" />
                  <GraficoBarras puntos={dias} resumen="Sesiones por día de la semana" alto={64} />
                </div>
              )
            }}
          </Datos>
        </Tarjeta>

        <Tarjeta titulo="Quién visita" ayuda="Sesiones por idioma del navegador, país aproximado (de ese idioma, no de la IP), dispositivo y navegador." className="md:col-span-2">
          <Datos carga={perfil} esVacio={(p: Perfil) => p.idioma.length === 0 && p.dispositivo.length === 0}>
            {p => (
              <div className="grid gap-6 sm:grid-cols-2">
                <ListaPerfil titulo="Idioma" filas={p.idioma} />
                <ListaPerfil titulo="País" filas={p.pais} />
                <ListaPerfil titulo="Dispositivo" filas={p.dispositivo} />
                <ListaPerfil titulo="Navegador" filas={p.navegador} />
              </div>
            )}
          </Datos>
        </Tarjeta>

        <Tarjeta
          titulo="Lo que cuentan de sí mismos"
          ayuda="Signo, edad e intención que la persona indicó en la app. Solo salen de quien los rellenó."
          className="md:col-span-2"
        >
          <Datos carga={perfil} esVacio={(p: Perfil) => p.signo.length === 0 && p.edad.length === 0 && p.intencion.length === 0} vacio="Nadie ha indicado signo, edad o intención todavía.">
            {p => (
              <div className="grid gap-6 sm:grid-cols-3">
                <ListaPerfil titulo="Signo" filas={p.signo} />
                <ListaPerfil titulo="Edad" filas={p.edad} />
                <ListaPerfil titulo="Intención" filas={p.intencion} />
              </div>
            )}
          </Datos>
        </Tarjeta>
      </div>
    </div>
  )
}
