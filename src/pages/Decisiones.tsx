// src/pages/Decisiones.tsx
// ============================================================
// Semitua — Laboratorio de decisiones
// Cuatro pasos: la pregunta y las opciones, los criterios con su peso, la nota de cada opción en cada criterio y el resultado, con una
// comprobación de qué criterio inclina la balanza. Todo se calcula en el navegador (src/lib/decisiones.ts): sin IA y sin coste por visita.
// Lo que se escribe solo se guarda en este dispositivo. Ayuda a ordenar el pensamiento; no decide por la persona ni predice nada.
// ============================================================

import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import {
  CLAVE_DECISION, CRITERIOS_SUGERIDOS, MAX_CRITERIOS, MAX_OPCIONES, MAX_PREGUNTA, MAX_TEXTO, MIN_CRITERIOS, MIN_OPCIONES, NIVELES_NOTA,
  NIVELES_PESO, TEXTO_NOTA, agregarCriterio, ajustarNotas, aportes, claridad, clave, criteriosDecisivos, criteriosValidos, decisionCompleta,
  decisionVacia, leerDecision, notasCompletas, opcionesValidas, primeras, quitarCriterio, ranking, serializarDecision, totales, ventajasDe,
  type Decision,
} from '../lib/decisiones'
import Emblema from '../components/Emblema'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'decisiones'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = 'w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

type Paso = 'opciones' | 'criterios' | 'notas' | 'resultado'

function guardar(d: Decision) {
  try { localStorage.setItem(CLAVE_DECISION, serializarDecision(d)) } catch { /* sin almacenamiento: no pasa nada */ }
}
function borrar() {
  try { localStorage.removeItem(CLAVE_DECISION) } catch { /* sin almacenamiento: no pasa nada */ }
}
function leer(): Decision | null {
  try { return leerDecision(localStorage.getItem(CLAVE_DECISION)) } catch { return null }
}

/** Fila de cinco botones del 1 al 5 */
function Escala({ valor, onCambio, etiquetas, nombre }: { valor: number; onCambio: (n: number) => void; etiquetas: readonly string[]; nombre: string }) {
  return (
    <div className="flex gap-2" role="group" aria-label={nombre}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n} type="button" aria-pressed={valor === n} aria-label={`${n}: ${traducir(etiquetas[n - 1])}`} onClick={() => onCambio(n)}
          className={`flex-1 min-h-11 rounded-full border text-sm font-semibold transition ${valor === n ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/80'} ${FOCO}`}
        >{n}</button>
      ))}
    </div>
  )
}

export default function Decisiones() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const [inicial] = useState(leer)
  const [d, setD] = useState<Decision>(inicial ?? decisionVacia())
  const [paso, setPaso] = useState<Paso>(inicial && decisionCompleta(inicial) ? 'resultado' : 'opciones')
  const [nuevoCriterio, setNuevoCriterio] = useState('')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [paso])

  const cambiar = (nueva: Decision) => { const n = ajustarNotas(nueva); setD(n); guardar(n) }
  const nombreOpcion = (i: number) => d.opciones[i].trim() || t('Opción {0}', [String(i + 1)])

  const cab = <CabeceraPagina titulo="Laboratorio de decisiones" rutaAtras="/tradiciones" />

  // ── Paso 1: pregunta y opciones ─────────────────────────────
  if (paso === 'opciones') {
    const rellenar = (i: number, v: string) => cambiar({ ...d, opciones: d.opciones.map((o, k) => (k === i ? v : o)) })
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <FotoTradicion foto="/fotos/laboratorio-de-decisiones.webp" className="mb-2" />
            <h1 className="text-white font-bold text-2xl leading-snug">Piensa una decisión</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Escribe lo que estás decidiendo y entre qué opciones dudas. Después pondrás lo que te importa y verás cómo sale cada una.
            </p>
          </div>
          <label className="flex flex-col gap-2">
            <span className={etiqueta}>¿Qué estás decidiendo?</span>
            <input
              type="text" value={d.pregunta} maxLength={MAX_PREGUNTA} onChange={e => cambiar({ ...d, pregunta: e.target.value })}
              placeholder="Por ejemplo: dónde vivir el próximo año" className={campo}
            />
          </label>
          <section className="flex flex-col gap-3">
            <h2 className={etiqueta}>Tus opciones</h2>
            {d.opciones.map((o, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text" value={o} maxLength={MAX_TEXTO} onChange={e => rellenar(i, e.target.value)}
                  aria-label={t('Opción {0}', [String(i + 1)])} placeholder={t('Opción {0}', [String(i + 1)])} className={campo}
                />
                {d.opciones.length > MIN_OPCIONES && (
                  <button
                    type="button" aria-label={`${t('Quitar')} ${t('Opción {0}', [String(i + 1)])}`} onClick={() => cambiar({ ...d, opciones: d.opciones.filter((_, k) => k !== i), notas: d.notas.filter((_, k) => k !== i) })}
                    className={`w-12 shrink-0 rounded-2xl bg-[#0d0015] border border-white/15 text-white ${FOCO}`}
                  >✕</button>
                )}
              </div>
            ))}
            {d.opciones.length < MAX_OPCIONES && (
              <button type="button" onClick={() => cambiar({ ...d, opciones: [...d.opciones, ''], notas: [...d.notas, []] })} className={botonSecundario}>Añadir otra opción</button>
            )}
          </section>
          {d.opciones.some(o => o.trim() !== '') && !opcionesValidas(d.opciones) && (
            <p className="text-purple-300 text-xs text-center leading-relaxed">Escribe entre 2 y 4 opciones, cada una con un nombre distinto.</p>
          )}
          <button
            type="button" disabled={!opcionesValidas(d.opciones)}
            onClick={() => {
              const quedan = d.opciones.map((o, i) => ({ o: o.trim(), i })).filter(x => x.o !== '')
              cambiar({ ...d, opciones: quedan.map(x => x.o), notas: quedan.map(x => d.notas[x.i] ?? []) })
              setPaso('criterios')
            }} className={botonPrincipal}
          >Siguiente: lo que te importa</button>
          <p className="text-white/50 text-xs text-center leading-relaxed">Lo que escribes no sale de este dispositivo.</p>
        </div>
      </PageLayout>
    )
  }

  // ── Paso 2: criterios y pesos ───────────────────────────────
  if (paso === 'criterios') {
    const añadir = (nombre: string) => { cambiar({ ...d, criterios: agregarCriterio(d.criterios, nombre) }); setNuevoCriterio('') }
    const sugeridos = CRITERIOS_SUGERIDOS.filter(s => !d.criterios.some(c => clave(c.nombre) === clave(traducir(s))))
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <h1 className="text-white font-bold text-2xl leading-snug">Qué te importa aquí</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Elige entre 2 y 6 cosas que pesan en esta decisión y di cuánto importa cada una, del 1 al 5.
            </p>
          </div>
          <p className={`${etiqueta} text-center`} aria-live="polite">{`${d.criterios.length} / ${MAX_CRITERIOS}`}</p>

          {d.criterios.map((c, j) => (
            <section key={c.nombre} className={`${card} p-4 flex flex-col gap-3`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-white font-semibold">{c.nombre}</h2>
                <button
                  type="button" aria-label={`${t('Quitar')} ${c.nombre}`} onClick={() => cambiar({ ...d, criterios: quitarCriterio(d.criterios, j), notas: d.notas.map(f => f.filter((_, k) => k !== j)) })}
                  className={`w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white ${FOCO}`}
                >✕</button>
              </div>
              <Escala
                valor={c.peso} nombre={`${traducir('Cuánto importa')}: ${c.nombre}`} etiquetas={NIVELES_PESO}
                onCambio={n => cambiar({ ...d, criterios: d.criterios.map((x, k) => (k === j ? { ...x, peso: n } : x)) })}
              />
              <p className="text-white/50 text-xs text-center">{NIVELES_PESO[c.peso - 1]}</p>
            </section>
          ))}

          {d.criterios.length < MAX_CRITERIOS && (
            <section className="flex flex-col gap-3">
              <h2 className={etiqueta}>Añade lo que te importa</h2>
              <div className="flex flex-wrap gap-2">
                {sugeridos.map(s => (
                  <button
                    key={s} type="button" onClick={() => añadir(traducir(s))}
                    className={`px-4 min-h-11 rounded-full text-sm border bg-[#0d0015] border-white/15 text-white/80 ${FOCO}`}
                  >{s}</button>
                ))}
              </div>
              <form className="flex gap-2" onSubmit={e => { e.preventDefault(); añadir(nuevoCriterio) }}>
                <input
                  type="text" value={nuevoCriterio} maxLength={MAX_TEXTO} onChange={e => setNuevoCriterio(e.target.value)}
                  aria-label="Otra cosa que te importa" placeholder="Otra cosa que te importa" className={campo}
                />
                <button type="submit" disabled={nuevoCriterio.trim() === ''} className={`px-5 rounded-2xl bg-purple-600 text-white font-semibold disabled:opacity-40 ${FOCO}`}>Añadir</button>
              </form>
            </section>
          )}

          {d.criterios.length > 0 && d.criterios.length < MIN_CRITERIOS && (
            <p className="text-purple-300 text-xs text-center leading-relaxed">Elige al menos 2 cosas que te importen.</p>
          )}
          <button type="button" disabled={!criteriosValidos(d.criterios)} onClick={() => setPaso('notas')} className={botonPrincipal}>Siguiente: puntuar las opciones</button>
          <button type="button" onClick={() => setPaso('opciones')} className={botonSecundario}>Volver a las opciones</button>
        </div>
      </PageLayout>
    )
  }

  // ── Paso 3: notas ───────────────────────────────────────────
  if (paso === 'notas') {
    const poner = (i: number, j: number, n: number) =>
      cambiar({ ...d, notas: d.notas.map((fila, a) => fila.map((v, b) => (a === i && b === j ? n : v))) })
    const puestas = d.notas.reduce((s, f) => s + f.filter(n => n > 0).length, 0)
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <h1 className="text-white font-bold text-2xl leading-snug">Puntúa cada opción</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Para cada cosa que te importa, di qué tal sale cada opción, del 1 (muy mal) al 5 (muy bien). Hazlo rápido: la primera impresión también cuenta.
            </p>
          </div>
          <p className={`${etiqueta} text-center`} aria-live="polite">{`${puestas} / ${d.opciones.length * d.criterios.length}`}</p>
          {d.criterios.map((c, j) => (
            <section key={c.nombre} className={`${card} p-4 flex flex-col gap-4`}>
              <h2 className="text-white font-semibold">{c.nombre}</h2>
              {d.opciones.map((_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <p className="text-white/80 text-sm">{nombreOpcion(i)}</p>
                  <Escala valor={d.notas[i]?.[j] ?? 0} nombre={`${nombreOpcion(i)} · ${c.nombre}`} etiquetas={NIVELES_NOTA} onCambio={n => poner(i, j, n)} />
                </div>
              ))}
            </section>
          ))}
          <button type="button" disabled={!notasCompletas(d)} onClick={() => setPaso('resultado')} className={botonPrincipal}>Ver el resultado</button>
          <button type="button" onClick={() => setPaso('criterios')} className={botonSecundario}>Volver a lo que te importa</button>
        </div>
      </PageLayout>
    )
  }

  // ── Paso 4: resultado ───────────────────────────────────────
  const orden = ranking(d)
  const pts = totales(d)
  const { tipo, diferencia } = claridad(d)
  const empatadas = primeras(d)
  const decisivos = criteriosDecisivos(d)
  const primera = orden[0]
  const segunda = orden[1]
  const ventajas = tipo === 'empate' ? [] : ventajasDe(d, primera, segunda)
  const aporte = aportes(d, primera).sort((a, b) => b.puntos - a.puntos)[0]
  const textoCompartir = tipo === 'empate'
    ? t('He pensado una decisión en Semitua y mis opciones han quedado igualadas.')
    : t('He pensado una decisión en Semitua: me ha salido {0} en primer lugar con {1} puntos de 100.', [traducir(nombreOpcion(primera)), String(pts[primera])])

  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        {cab}
        <div className="text-center">
          <Emblema simbolo="balanza" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">{d.pregunta.trim() || t('Tu decisión')}</h1>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Cómo ha salido cada opción</h2>
          {orden.map((i, pos) => (
            <div key={i} className={`${card} p-4 flex flex-col gap-2 ${empatadas.includes(i) ? 'border-purple-500/50' : ''}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-white font-semibold">{`${pos + 1}. ${nombreOpcion(i)}`}</span>
                <span className="text-purple-300 text-sm shrink-0">{t('{0} de 100', [String(pts[i])])}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${pts[i]}%` }} />
              </div>
            </div>
          ))}
        </section>

        <section className={`${card} p-5 flex flex-col gap-3`}>
          <h2 className={etiqueta}>Qué dice la matriz</h2>
          {tipo === 'clara' && (
            <p className="text-white/80 text-sm leading-relaxed">
              {t('Con lo que has puesto, {0} sale por delante con {1} puntos de ventaja.', [traducir(nombreOpcion(primera)), String(diferencia)])}
            </p>
          )}
          {tipo === 'ajustada' && (
            <p className="text-white/80 text-sm leading-relaxed">
              {t('Hay muy poca diferencia ({0} puntos) entre {1} y {2}. Una diferencia tan pequeña no basta para decidir: mira qué te dicen tus ganas y tu cuerpo.', [String(diferencia), traducir(nombreOpcion(primera)), traducir(nombreOpcion(segunda))])}
            </p>
          )}
          {tipo === 'empate' && (
            <p className="text-white/80 text-sm leading-relaxed">
              {t('Tus opciones han quedado igualadas: {0}. Eso suele indicar que falta algo por poner en la balanza.', [empatadas.map(i => traducir(nombreOpcion(i))).join(' · ')])}
            </p>
          )}
          {ventajas.length > 0 && (
            <p className="text-white/80 text-sm leading-relaxed">
              {t('Gana sobre todo en: {0}.', [ventajas.map(j => traducir(d.criterios[j].nombre)).join(', ')])}
            </p>
          )}
          {tipo !== 'empate' && aporte && (
            <p className="text-white/50 text-xs leading-relaxed">
              {t('Lo que más le suma a {0} es {1}.', [traducir(nombreOpcion(primera)), traducir(d.criterios[aporte.criterio].nombre)])}
            </p>
          )}
        </section>

        <section className={`${card} p-5 flex flex-col gap-2`}>
          <h2 className={etiqueta}>¿Es sólido el resultado?</h2>
          {decisivos.length === 0 ? (
            <p className="text-white/80 text-sm leading-relaxed">
              He quitado cada criterio, uno por uno, y la opción que va primera no cambia. Con lo que has puesto, el resultado no depende de una sola cosa.
            </p>
          ) : (
            <p className="text-white/80 text-sm leading-relaxed">
              {t('Ojo: si quitas {0}, el primer puesto cambia. Merece la pena preguntarte si le has dado el peso que de verdad le corresponde.', [decisivos.map(j => traducir(d.criterios[j].nombre)).join(', ')])}
            </p>
          )}
        </section>

        <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
          Para pensar: cuando has visto el resultado, ¿has sentido alivio o ganas de cambiarlo? Esa reacción dice algo de lo que de verdad quieres.
        </p>

        <Compartir titulo="Mi decisión" texto={textoCompartir} hashtags={['Semitua', 'Decisiones']} />

        <button type="button" onClick={() => setPaso('notas')} className={botonSecundario}>Cambiar las puntuaciones</button>
        <button type="button" onClick={() => setPaso('criterios')} className={botonSecundario}>Cambiar lo que me importa</button>
        <button type="button" onClick={() => { borrar(); setD(decisionVacia()); setPaso('opciones') }} className={botonSecundario}>Empezar otra decisión</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
