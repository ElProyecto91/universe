// src/pages/Evolucion.tsx
// ============================================================
// Semitua — Mi evolución (/mi-evolucion)
// Una mirada de conjunto a lo que la persona ha hecho en Semitua (racha de «Hoy», retos, academias, hábitos, emociones) y una línea temporal con fechas.
// Todo sale de lo que las demás herramientas ya guardan en este navegador (src/lib/evolucion.ts): no se sube nada, sin IA, sin red y sin coste por visita.
// Cuenta lo hecho, sin notas ni comparaciones: un día en blanco no resta. No es una medida de eficacia ni de progreso personal.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import { CLAVE_ACADEMIA } from '../lib/academia'
import { CLAVE_EMOCIONES, familiaPorSlug } from '../lib/emociones'
import { evolucion, type EstadoReto, type Guardado } from '../lib/evolucion'
import { CLAVE_HABITOS } from '../lib/habitos'
import { CLAVE_RACHA } from '../lib/hoy'
import { CLAVE_RETOS, DIAS_RETO } from '../lib/retos'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'mi-evolucion'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'
const enlace = `text-purple-300 text-sm underline underline-offset-4 min-h-11 inline-flex items-center ${FOCO}`

function leerGuardado(): Guardado {
  const leer = (clave: string) => { try { return localStorage.getItem(clave) } catch { return null } }
  return { racha: leer(CLAVE_RACHA), retos: leer(CLAVE_RETOS), academia: leer(CLAVE_ACADEMIA), habitos: leer(CLAVE_HABITOS), emociones: leer(CLAVE_EMOCIONES) }
}

/** «9 de diciembre» en el idioma elegido, a partir de AAAA-MM-DD */
function diaMes(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString(localeActual(), { day: 'numeric', month: 'long' })
}

const ETIQUETA_ESTADO: Record<EstadoReto, string> = {
  completo: 'Completado',
  encurso: 'En curso',
  incompleto: 'Sin terminar',
  nuevo: 'Sin empezar',
}

export default function Evolucion() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const [datos, setDatos] = useState<ReturnType<typeof evolucion> | null>(null)
  const ahora = useMemo(() => new Date(), [])

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  // El cálculo de los ciclos lunares se aplaza un momento para que la pantalla pinte antes
  useEffect(() => {
    const id = window.setTimeout(() => setDatos(evolucion(ahora, leerGuardado())), 30)
    return () => window.clearTimeout(id)
  }, [ahora])

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Mi evolución" rutaAtras="/tradiciones" />
        <div className="text-center">
          <FotoTradicion foto="/fotos/mi-evolucion.webp" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Lo que has ido haciendo</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            Un repaso de tus retos, tus academias, tus hábitos y tus emociones, con sus fechas. Sin notas y sin compararte con nadie.
          </p>
        </div>

        {!datos ? (
          <p className="text-white/50 text-sm text-center py-10">Reuniendo tu recorrido…</p>
        ) : datos.vacia ? (
          <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-3`}>
            <p className="text-white text-base leading-relaxed">Aquí aparecerá lo que hagas en Semitua. Todavía no hay nada, y no pasa nada: puedes empezar por lo que más te llame.</p>
            <Link to="/hoy" className={enlace}>Abrir «Hoy» para empezar una racha</Link>
            <Link to="/retos" className={enlace}>Empezar un reto de siete días</Link>
            <Link to="/habitos" className={enlace}>Elegir mis hábitos del ciclo lunar</Link>
            <Link to="/mapa-emocional" className={enlace}>Anotar cómo me siento</Link>
            <Link to="/academia-de-tarot" className={enlace}>Estudiar en la academia de tarot</Link>
          </section>
        ) : (
          <>
            <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-2`}>
              <h2 className={etiqueta}>Constancia en «Hoy»</h2>
              {datos.racha ? (
                <>
                  <p className="text-white text-lg leading-snug">{datos.racha.racha === 1 ? 'Llevas 1 día seguido' : `Llevas ${datos.racha.racha} días seguidos`}</p>
                  <p className="text-white/50 text-xs">{`Mejor racha: ${datos.racha.mejor}`}</p>
                </>
              ) : (
                <Link to="/hoy" className={enlace}>Abre «Hoy» cada día para empezar tu racha</Link>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className={etiqueta}>Retos de siete días</h2>
              {datos.retos.map(r => (
                <Link key={r.id} to="/retos" className={`${card} p-4 flex items-center gap-3 transition hover:border-purple-500/50 ${FOCO}`}>
                  <span aria-hidden="true" className="text-2xl">{r.icono}</span>
                  <span className="min-w-0">
                    <span className="block text-white text-sm font-semibold">{r.nombre}</span>
                    <span className="block text-white/50 text-xs mt-1">
                      {r.estado === 'nuevo' ? ETIQUETA_ESTADO[r.estado] : `${traducir(ETIQUETA_ESTADO[r.estado])} · ${t('{0} de {1} días hechos', [String(r.hechos), String(DIAS_RETO)])}`}
                    </span>
                  </span>
                </Link>
              ))}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className={etiqueta}>Academias</h2>
              {datos.academia.map(a => (
                <Link key={a.id} to={a.ruta} className={`${card} p-4 flex flex-col gap-1 transition hover:border-purple-500/50 ${FOCO}`}>
                  <span className="text-white text-sm font-semibold">{a.nombre}</span>
                  <span className="text-purple-300 text-xs">{t('{0} de {1} tarjetas aprendidas', [String(a.dominadas), String(a.total)])}</span>
                </Link>
              ))}
            </section>

            <section className={`${card} p-5 flex flex-col gap-2`}>
              <h2 className={etiqueta}>Hábitos por ciclos lunares</h2>
              {datos.habitos ? (
                <>
                  <p className="text-white text-sm">{`Días marcados en este ciclo: ${datos.habitos.cicloActual}`}</p>
                  <p className="text-white/50 text-xs">{`Días marcados en el ciclo anterior: ${datos.habitos.cicloAnterior}`}</p>
                  <Link to="/habitos" className={enlace}>Abrir mis hábitos</Link>
                </>
              ) : (
                <Link to="/habitos" className={enlace}>Elegir mis hábitos del ciclo lunar</Link>
              )}
            </section>

            <section className={`${card} p-5 flex flex-col gap-2`}>
              <h2 className={etiqueta}>Emociones anotadas</h2>
              {datos.emociones.total > 0 ? (
                <>
                  <p className="text-white text-sm">{`Anotaciones en los últimos 30 días: ${datos.emociones.total}`}</p>
                  {datos.emociones.familiaMayor && (
                    <p className="text-white/50 text-xs">{`Familia que más aparece: ${traducir(familiaPorSlug(datos.emociones.familiaMayor)?.nombre ?? '')}`}</p>
                  )}
                  <Link to="/mapa-emocional" className={enlace}>Abrir el mapa emocional</Link>
                </>
              ) : (
                <Link to="/mapa-emocional" className={enlace}>Anotar cómo me siento</Link>
              )}
            </section>

            {datos.linea.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className={etiqueta}>Tu línea temporal</h2>
                <ol className={`${card} p-5 flex flex-col gap-4`}>
                  {datos.linea.map((e, i) => (
                    <li key={`${e.fecha}-${e.tipo}-${i}`} className="flex items-start gap-3">
                      <span aria-hidden="true" className="text-xl w-7 text-center">{e.icono}</span>
                      <span className="min-w-0">
                        <span className="block text-white text-sm leading-snug">
                          {e.tipo === 'reto-empezado' && t('Empezaste «{0}»', [traducir(e.nombre)])}
                          {e.tipo === 'reto-terminado' && t('Terminaste «{0}»', [traducir(e.nombre)])}
                          {e.tipo === 'emocion' && t('Anotaste: {0} · {1}', [traducir(e.familia), traducir(e.matiz)])}
                        </span>
                        <span className="block text-white/50 text-xs mt-1">{diaMes(e.fecha)}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </>
        )}

        <p className="text-white/50 text-xs text-center leading-relaxed">
          Esto cuenta lo que has hecho, no cómo vas: no es una medida de progreso personal ni de eficacia, y un día en blanco no te resta nada. Todo sale de lo que ya
          guardan tus herramientas en este dispositivo y no se envía a ningún sitio.
        </p>
      </div>
    </PageLayout>
  )
}
