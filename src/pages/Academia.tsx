// src/pages/Academia.tsx
// ============================================================
// Semitua — Academias de tarot y de runas (/academia-de-tarot y /academia-de-runas)
// Tarjetas de estudio y series de 10 preguntas sobre los 22 arcanos mayores o las 24 runas del Futhark. Los textos son los que ya tienen las
// demás herramientas (src/lib/academia.ts los reutiliza). El progreso vive solo en este navegador (localStorage, `semitua_academia`).
// Sin IA, sin red y sin coste por visita. Es material de estudio, nunca una predicción.
// ============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import FotoTradicion from '../components/FotoTradicion'
import {
  CLAVE_ACADEMIA, NOTAS, PREGUNTAS_POR_SERIE, crearSerie, leerProgreso, mazoDe, registrarRespuesta, reiniciarMazo, resultadoSerie,
  resumenProgreso, serializarProgreso, tarjetaPorId, textoDeOpcion, RACHA_DOMINADA,
  type MazoId, type Pregunta, type Progreso, type Tarjeta,
} from '../lib/academia'

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = `w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50 ${FOCO}`
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

type Vista = 'inicio' | 'estudio' | 'practica' | 'resultado'

function leer(): Progreso {
  try { return leerProgreso(localStorage.getItem(CLAVE_ACADEMIA)) } catch { return leerProgreso(null) }
}
function guardar(p: Progreso) {
  try { localStorage.setItem(CLAVE_ACADEMIA, serializarProgreso(p)) } catch { /* sin almacenamiento: no pasa nada */ }
}

/** La carta o el signo de una tarjeta. En las preguntas se recorta la lámina para que no se vea el nombre ni el número impresos. */
function Visual({ tarjeta, oculto = false }: { tarjeta: Tarjeta; oculto?: boolean }) {
  if (tarjeta.simbolo) {
    return oculto
      ? <p role="img" aria-label="Signo de una runa" className="text-white text-7xl leading-none py-2 text-center">{tarjeta.simbolo}</p>
      : <p aria-hidden="true" className="text-white text-7xl leading-none py-2 text-center">{tarjeta.simbolo}</p>
  }
  if (oculto) {
    return (
      <div className="w-36 overflow-hidden rounded-xl border border-white/15 mx-auto" style={{ aspectRatio: '400 / 537' }}>
        <img src={tarjeta.imagen} alt="Una carta del tarot" width={400} height={671} decoding="async" className="w-full h-auto block" style={{ marginTop: '-15.1%' }} />
      </div>
    )
  }
  return <img src={tarjeta.imagen} alt={tarjeta.nombre} width={400} height={671} decoding="async" className="w-36 h-auto rounded-xl border border-white/15 mx-auto" />
}

export default function Academia({ mazo: mazoId }: { mazo: MazoId }) {
  const userPlan = useUserPlan()
  const herramienta = mazoId === 'tarot' ? 'academia-de-tarot' : 'academia-de-runas'
  const analytics = useAnalytics(herramienta, userPlan.esPremium)
  const mazo = mazoDe(mazoId)
  const esTarot = mazoId === 'tarot'

  const [vista, setVista] = useState<Vista>('inicio')
  const [progreso, setProgreso] = useState<Progreso>(leer)
  const [indice, setIndice] = useState(0)
  const [serie, setSerie] = useState<Pregunta[]>([])
  const [paso, setPaso] = useState(0)
  const [elegida, setElegida] = useState<number | null>(null)
  const [respuestas, setRespuestas] = useState<{ id: string; acierto: boolean }[]>([])
  const [confirmar, setConfirmar] = useState(false)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [vista, paso])

  // Al cambiar de academia (de /academia-de-tarot a /academia-de-runas) se vuelve a la portada
  useEffect(() => {
    setVista('inicio'); setIndice(0); setSerie([]); setPaso(0); setElegida(null); setRespuestas([]); setConfirmar(false)
  }, [mazoId])

  const resumen = resumenProgreso(mazo, progreso)
  const icono = esTarot ? '🃏' : 'ᚱ'

  const empezarPractica = () => {
    setSerie(crearSerie(mazo, progreso, PREGUNTAS_POR_SERIE))
    setPaso(0); setElegida(null); setRespuestas([]); setVista('practica')
  }

  const responder = (i: number) => {
    if (elegida !== null) return
    const p = serie[paso]
    const acierto = i === p.correcta
    setElegida(i)
    setRespuestas(r => [...r, { id: p.id, acierto }])
    const nuevo = registrarRespuesta(progreso, mazo, p.id, acierto)
    setProgreso(nuevo)
    guardar(nuevo)
  }

  const siguiente = () => {
    if (paso + 1 >= serie.length) { setVista('resultado'); return }
    setPaso(paso + 1); setElegida(null)
  }

  const borrar = () => {
    const vacio = reiniciarMazo(progreso, mazo)
    setProgreso(vacio); guardar(vacio); setConfirmar(false)
  }

  // ── Estudio ──
  if (vista === 'estudio') {
    const tj = mazo.tarjetas[indice]
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo={esTarot ? 'Academia de tarot' : 'Academia de runas'} rutaAtras={mazo.ruta} />
          <p className="text-purple-300 text-sm text-center" aria-live="polite">{t('Tarjeta {0} de {1}', [String(indice + 1), String(mazo.tarjetas.length)])}</p>
          <section className={`${card} border-purple-500/50 p-5 flex flex-col items-center text-center gap-4`}>
            <Visual tarjeta={tj} />
            <div>
              <h1 className="text-white font-bold text-2xl leading-snug">{tj.nombre}</h1>
              <p className="text-white/50 text-xs mt-1">{`${traducir(mazo.nombreClave)}: ${tj.clave}`}</p>
              <p className="text-purple-300 text-sm mt-2">{tj.palabras}</p>
            </div>
            <p className="text-white/80 text-sm leading-relaxed text-left">{tj.texto}</p>
            <Link to={tj.ficha} className={`text-purple-300 text-sm underline underline-offset-4 min-h-11 inline-flex items-center ${FOCO}`}>Ver la ficha completa</Link>
          </section>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={indice === 0} onClick={() => setIndice(indice - 1)} className={`${botonSecundario} disabled:opacity-40`}>← Anterior</button>
            <button type="button" disabled={indice === mazo.tarjetas.length - 1} onClick={() => setIndice(indice + 1)} className={`${botonSecundario} disabled:opacity-40`}>Siguiente →</button>
          </div>
          <button type="button" onClick={empezarPractica} className={botonPrincipal}>Practicar con preguntas</button>
          <button type="button" onClick={() => setVista('inicio')} className={botonSecundario}>Volver a la academia</button>
        </div>
      </PageLayout>
    )
  }

  // ── Práctica ──
  if (vista === 'practica' && serie[paso]) {
    const p = serie[paso]
    const tj = tarjetaPorId(mazo, p.id)!
    const respondida = elegida !== null
    const pregunta = p.tipo === 'visual'
      ? (esTarot ? '¿Qué carta es esta?' : '¿Cómo se llama esta runa?')
      : p.tipo === 'palabras'
        ? (esTarot ? '¿Qué carta se asocia a estas palabras?' : '¿Qué runa se asocia a estas palabras?')
        : (esTarot ? t('¿Qué número lleva {0}?', [traducir(tj.nombre)]) : t('¿Qué letra representa la runa {0}?', [traducir(tj.nombre)]))
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo={esTarot ? 'Academia de tarot' : 'Academia de runas'} rutaAtras={mazo.ruta} />
          <p className="text-purple-300 text-sm text-center">{t('Pregunta {0} de {1}', [String(paso + 1), String(serie.length)])}</p>
          <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-4`}>
            {p.tipo === 'visual' && <Visual tarjeta={tj} oculto />}
            {p.tipo === 'palabras' && <p className="text-white text-lg text-center leading-relaxed">{tj.palabras}</p>}
            <h1 className="text-white font-bold text-xl leading-snug text-center">{pregunta}</h1>
          </section>
          <div className="flex flex-col gap-3" role="group" aria-label="Respuestas">
            {p.opciones.map((o, i) => {
              const esCorrecta = i === p.correcta
              const estilo = !respondida
                ? 'border-white/15 hover:border-purple-500/50'
                : esCorrecta ? 'border-emerald-400 bg-emerald-950' : i === elegida ? 'border-rose-400 bg-rose-950' : 'border-white/15 opacity-60'
              return (
                <button key={`${p.id}-${i}`} type="button" disabled={respondida} onClick={() => responder(i)}
                  className={`w-full min-h-12 bg-[#0d0015] border rounded-2xl px-4 py-3 text-white text-left transition disabled:cursor-default ${estilo} ${FOCO}`}>
                  <span>{o}</span>
                  {respondida && esCorrecta && <span className="sr-only"> (respuesta correcta)</span>}
                </button>
              )
            })}
          </div>
          <div aria-live="polite" className="flex flex-col gap-3">
            {respondida && (
              <>
                <section className={`${card} p-5 flex flex-col gap-2`}>
                  <p className="text-white font-semibold">
                    {elegida === p.correcta ? 'Correcto.' : t('No era esa: la respuesta es {0}.', [traducir(textoDeOpcion(p.tipo, tj))])}
                  </p>
                  <p className="text-white/80 text-sm leading-relaxed">{`${traducir(tj.nombre)} · ${traducir(mazo.nombreClave)}: ${tj.clave}`}</p>
                  <p className="text-purple-300 text-sm">{tj.palabras}</p>
                </section>
                <button type="button" autoFocus onClick={siguiente} className={botonPrincipal}>{paso + 1 >= serie.length ? 'Ver mi resultado' : 'Siguiente pregunta'}</button>
              </>
            )}
          </div>
        </div>
      </PageLayout>
    )
  }

  // ── Resultado ──
  if (vista === 'resultado') {
    const r = resultadoSerie(respuestas)
    const nombre = esTarot ? 'Academia de tarot' : 'Academia de runas'
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo={nombre} rutaAtras={mazo.ruta} />
          <section className={`${card} border-purple-500/50 p-6 text-center flex flex-col gap-2`}>
            <p aria-hidden="true" className="text-4xl">{icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{t('Has acertado {0} de {1}', [String(r.aciertos), String(r.total)])}</h1>
            <p className="text-white/80 text-sm leading-relaxed">
              {r.repasar.length === 0
                ? 'No has fallado ninguna: las tarjetas que se te dan bien saldrán menos veces y las demás, más.'
                : 'Los fallos son parte de aprender: estas tarjetas volverán a salir en la próxima serie.'}
            </p>
          </section>
          {r.repasar.length > 0 && (
            <section className={`${card} p-5 flex flex-col gap-3`}>
              <h2 className={etiqueta}>Para repasar</h2>
              <ul className="flex flex-col gap-2">
                {r.repasar.map(id => {
                  const tj = tarjetaPorId(mazo, id)!
                  return (
                    <li key={id}>
                      <Link to={tj.ficha} className={`flex items-center justify-between gap-3 min-h-11 text-white text-sm ${FOCO}`}>
                        <span className="font-semibold">{tj.nombre}</span>
                        <span className="text-white/50 text-xs">{`${tj.clave} · ${traducir(tj.palabras)}`}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          <Compartir titulo={nombre} texto={t('Mi práctica: {0} de {1} aciertos.', [String(r.aciertos), String(r.total)])} hashtags={['Semitua', esTarot ? 'Tarot' : 'Runas']} />
          <button type="button" onClick={empezarPractica} className={botonPrincipal}>Otra serie de preguntas</button>
          <button type="button" onClick={() => { setIndice(0); setVista('estudio') }} className={botonSecundario}>Estudiar con tarjetas</button>
          <button type="button" onClick={() => setVista('inicio')} className={botonSecundario}>Volver a la academia</button>
        </div>
      </PageLayout>
    )
  }

  // ── Inicio ──
  const porcentaje = Math.round((resumen.dominadas / resumen.total) * 100)
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo={esTarot ? 'Academia de tarot' : 'Academia de runas'} rutaAtras="/tradiciones" />
        <div className="text-center">
          <FotoTradicion foto={esTarot ? '/fotos/academia-de-tarot.webp' : '/fotos/academia-de-runas.webp'} className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">{esTarot ? 'Aprende los 22 arcanos mayores' : 'Aprende las 24 runas del Futhark'}</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">
            {esTarot
              ? 'Estudia cada carta con tarjetas y practica con preguntas cortas: la imagen, el número, el nombre y el significado.'
              : 'Estudia cada runa con tarjetas y practica con preguntas cortas: el signo, el nombre, la letra y el significado.'}
          </p>
        </div>

        <section className={`${card} border-purple-500/50 p-5 flex flex-col gap-3`}>
          <h2 className={etiqueta}>Tu avance</h2>
          <p className="text-white text-lg leading-snug">{t('{0} de {1} tarjetas aprendidas', [String(resumen.dominadas), String(resumen.total)])}</p>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={resumen.total} aria-valuenow={resumen.dominadas} aria-label="Tarjetas aprendidas">
            <div className="h-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${porcentaje}%` }} />
          </div>
          <p className="text-white/50 text-xs leading-relaxed">{t('En repaso: {0} · Sin ver: {1}', [String(resumen.enRepaso), String(resumen.nuevas)])}</p>
          <p className="text-white/50 text-xs leading-relaxed">{t('Una tarjeta se da por aprendida al acertarla {0} veces seguidas.', [String(RACHA_DOMINADA)])}</p>
        </section>

        <div className="flex flex-col gap-3">
          <button type="button" onClick={empezarPractica} className={botonPrincipal}>{t('Practicar con {0} preguntas', [String(PREGUNTAS_POR_SERIE)])}</button>
          <button type="button" onClick={() => { setIndice(0); setVista('estudio') }} className={botonSecundario}>Estudiar con tarjetas</button>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>{esTarot ? 'Las 22 cartas' : 'Las 24 runas'}</h2>
          <div className="grid grid-cols-2 gap-3">
            {mazo.tarjetas.map((tj, i) => {
              const a = progreso[mazoId][tj.id]
              const aprendida = !!a && a.racha >= RACHA_DOMINADA
              return (
                <button key={tj.id} type="button" onClick={() => { setIndice(i); setVista('estudio') }}
                  className={`bg-[#0d0015] border rounded-2xl p-3 flex items-center gap-3 text-left transition hover:border-purple-500/50 min-h-12 ${aprendida ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
                  <span aria-hidden="true" className="text-purple-300 text-sm font-bold w-9 text-center shrink-0">{tj.simbolo ?? tj.clave}</span>
                  <span className="text-white text-xs leading-snug">{tj.nombre}</span>
                  {aprendida && <span className="sr-only"> (aprendida)</span>}
                </button>
              )
            })}
          </div>
        </section>

        <p className="text-white/50 text-xs text-center leading-relaxed">{NOTAS[mazoId]}</p>
        <p className="text-white/50 text-xs text-center leading-relaxed">Tu avance se guarda solo en este dispositivo.</p>

        {confirmar ? (
          <div className="flex gap-3">
            <button type="button" onClick={borrar} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm font-semibold ${FOCO}`}>Sí, borrar mi avance</button>
            <button type="button" onClick={() => setConfirmar(false)} className={`flex-1 bg-[#0d0015] border border-white/15 rounded-full py-3 text-white text-sm ${FOCO}`}>Cancelar</button>
          </div>
        ) : (
          resumen.nuevas < resumen.total && <button type="button" onClick={() => setConfirmar(true)} className={`self-center text-white/50 text-xs underline underline-offset-4 min-h-11 ${FOCO}`}>Borrar mi avance</button>
        )}
      </div>
    </PageLayout>
  )
}
