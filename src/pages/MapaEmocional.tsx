// src/pages/MapaEmocional.tsx
// ============================================================
// Semitua — Mapa emocional
// Tres pasos —una familia de emociones, un matiz y una intensidad— y una ficha con lo que ese matiz suele señalar y una pregunta para
// pensar. Se puede guardar en un registro que solo vive en este navegador (src/lib/emociones.ts) y que resume los últimos 14 días.
// Sin IA y sin coste por visita. No es un test ni un diagnóstico ni una terapia: ninguna emoción es buena ni mala.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { localeActual, t, traducir } from '../i18n/motor'
import {
  AVISO_INTENSA, CLAVE_EMOCIONES, DIAS_RESUMEN, FAMILIAS, INTENSIDADES, TEXTO_NOTA, agregarRegistro, familiaPorSlug, fechaLocal, leerRegistros,
  matizPorSlug, quitarRegistro, recientes, resumen, serializarRegistros, type Familia, type Intensidad, type Matiz, type Registro,
} from '../lib/emociones'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'mapa-emocional'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = 'w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

type Vista = 'inicio' | 'matiz' | 'intensidad' | 'ficha'

function leer(): Registro[] {
  try { return leerRegistros(localStorage.getItem(CLAVE_EMOCIONES)) } catch { return [] }
}
function guardar(r: readonly Registro[]) {
  try { localStorage.setItem(CLAVE_EMOCIONES, serializarRegistros(r)) } catch { /* sin almacenamiento: no pasa nada */ }
}

function fechaCorta(f: string): string {
  const [a, m, d] = f.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString(localeActual(), { day: 'numeric', month: 'long' })
}

export default function MapaEmocional() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const [vista, setVista] = useState<Vista>('inicio')
  const [familia, setFamilia] = useState<Familia | null>(null)
  const [matiz, setMatiz] = useState<Matiz | null>(null)
  const [intensidad, setIntensidad] = useState<Intensidad>(2)
  const [registros, setRegistros] = useState<Registro[]>(leer)
  const [guardada, setGuardada] = useState(false)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [vista])

  const hoy = fechaLocal(new Date())
  const ultimos = useMemo(() => recientes(registros, hoy, DIAS_RESUMEN), [registros, hoy])
  const res = useMemo(() => resumen(ultimos), [ultimos])
  const cab = <CabeceraPagina titulo="Mapa emocional" rutaAtras="/tradiciones" />

  const volver = () => { setFamilia(null); setMatiz(null); setGuardada(false); setVista('inicio') }

  // ── 1. Familias ─────────────────────────────────────────────
  if (vista === 'inicio') {
    const maxVeces = Math.max(1, ...res.porFamilia.map(x => x.veces))
    const frecuente = res.matizFrecuente ? matizPorSlug(res.matizFrecuente.familia, res.matizFrecuente.matiz) : null
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <FotoTradicion foto="/fotos/mapa-emocional.webp" className="mb-2" />
            <h1 className="text-white font-bold text-2xl leading-snug">Ponle nombre a lo que sientes</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Nombrar con precisión una emoción ayuda a entenderla. Elige la familia que más se parece a cómo estás ahora.
            </p>
          </div>

          <section className="flex flex-col gap-3" aria-label="Familias de emociones">
            {FAMILIAS.map(f => (
              <button
                key={f.slug} type="button" onClick={() => { setFamilia(f); setVista('matiz') }}
                className={`${card} p-4 flex items-center gap-4 text-left transition hover:border-purple-500/50 ${FOCO}`}
              >
                <span aria-hidden="true" className="text-3xl leading-none w-10 text-center shrink-0">{f.icono}</span>
                <span className="min-w-0 flex flex-col">
                  <span className="text-white font-semibold">{f.nombre}</span>
                  <span className="text-white/50 text-xs leading-relaxed">{f.matices.map(m => traducir(m.nombre)).join(' · ')}</span>
                </span>
              </button>
            ))}
          </section>

          {res.total > 0 && (
            <section className={`${card} p-5 flex flex-col gap-3`}>
              <h2 className={etiqueta}>Tus últimos días</h2>
              <p className="text-white/50 text-xs">{t('Registros en los últimos {0} días: {1}', [String(DIAS_RESUMEN), String(res.total)])}</p>
              <div className="flex flex-col gap-2">
                {res.porFamilia.map(x => {
                  const f = familiaPorSlug(x.familia)
                  if (!f) return null
                  return (
                    <div key={x.familia} className="flex items-center gap-3">
                      <span className="text-white/80 text-sm w-24 shrink-0">{f.nombre}</span>
                      <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                        <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${(x.veces / maxVeces) * 100}%` }} />
                      </div>
                      <span className="text-white/50 text-xs w-5 text-right">{x.veces}</span>
                    </div>
                  )
                })}
              </div>
              {frecuente && (
                <p className="text-white/80 text-sm leading-relaxed">{t('El matiz que más has marcado: {0}.', [traducir(frecuente.nombre)])}</p>
              )}
              <p className="text-white/50 text-xs leading-relaxed">Es solo un reflejo de lo que has marcado, no una valoración de cómo estás.</p>
            </section>
          )}

          {registros.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className={etiqueta}>Lo último que has guardado</h2>
              {registros.slice(-5).reverse().map(r => {
                const idx = registros.lastIndexOf(r)
                const m = matizPorSlug(r.familia, r.matiz)
                return (
                  <div key={`${r.fecha}-${idx}`} className={`${card} px-4 py-3 flex items-center gap-3`}>
                    <span className="min-w-0 flex-1">
                      <span className="text-white text-sm font-semibold">{m ? traducir(m.nombre) : ''}</span>
                      <span className="block text-white/50 text-xs">{`${fechaCorta(r.fecha)} · ${traducir(INTENSIDADES[r.intensidad - 1])}`}</span>
                    </span>
                    <button
                      type="button" aria-label={`${t('Quitar')} ${m ? traducir(m.nombre) : ''}`}
                      onClick={() => { const n = quitarRegistro(registros, idx); setRegistros(n); guardar(n) }}
                      className={`w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white ${FOCO}`}
                    >✕</button>
                  </div>
                )
              })}
            </section>
          )}

          <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
          <p className="text-white/50 text-xs text-center leading-relaxed">Lo que guardas no sale de este dispositivo.</p>
        </div>
      </PageLayout>
    )
  }

  // ── 2. Matices ──────────────────────────────────────────────
  if (vista === 'matiz' && familia) {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <p aria-hidden="true" className="text-5xl mb-2">{familia.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{familia.nombre}</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">¿Cuál se parece más a lo que sientes?</p>
          </div>
          <section className="flex flex-col gap-3" aria-label="Matices">
            {familia.matices.map(m => (
              <button
                key={m.slug} type="button" onClick={() => { setMatiz(m); setVista('intensidad') }}
                className={`${card} p-4 text-left transition hover:border-purple-500/50 ${FOCO}`}
              >
                <span className="text-white font-semibold">{m.nombre}</span>
                <span className="block text-white/50 text-xs leading-relaxed mt-1">{m.idea}</span>
              </button>
            ))}
          </section>
          <button type="button" onClick={volver} className={botonSecundario}>Volver a las familias</button>
        </div>
      </PageLayout>
    )
  }

  // ── 3. Intensidad ───────────────────────────────────────────
  if (vista === 'intensidad' && familia && matiz) {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          {cab}
          <div className="text-center">
            <p aria-hidden="true" className="text-5xl mb-2">{familia.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{matiz.nombre}</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">¿Con qué intensidad lo notas ahora?</p>
          </div>
          <div className="flex flex-col gap-3" role="group" aria-label="Intensidad">
            {INTENSIDADES.map((nombre, i) => {
              const n = (i + 1) as Intensidad
              return (
                <button
                  key={nombre} type="button" aria-pressed={intensidad === n} onClick={() => setIntensidad(n)}
                  className={`${card} p-4 text-left text-white font-semibold transition ${intensidad === n ? 'border-purple-500/50' : ''} ${FOCO}`}
                >{nombre}</button>
              )
            })}
          </div>
          <button type="button" onClick={() => setVista('ficha')} className={botonPrincipal}>Ver mi ficha</button>
          <button type="button" onClick={() => setVista('matiz')} className={botonSecundario}>Volver a los matices</button>
        </div>
      </PageLayout>
    )
  }

  // ── 4. Ficha ────────────────────────────────────────────────
  if (vista === 'ficha' && familia && matiz) {
    const textoCompartir = t('Mi emoción de hoy: {0}, intensidad {1}.', [traducir(matiz.nombre), traducir(INTENSIDADES[intensidad - 1])])
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          {cab}
          <div className="text-center">
            <p aria-hidden="true" className="text-6xl leading-none mb-3">{familia.icono}</p>
            <h1 className="text-white font-bold text-2xl leading-snug">{matiz.nombre}</h1>
            <p className="text-purple-300 text-sm mt-2">{`${traducir(familia.nombre)} · ${traducir(INTENSIDADES[intensidad - 1])}`}</p>
          </div>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Cómo se vive</h2>
            <p className="text-white/80 text-sm leading-relaxed">{matiz.idea}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Lo que suele señalar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{familia.senal}</p>
          </section>

          <section className={`${card} p-5 flex flex-col gap-2`}>
            <h2 className={etiqueta}>Para pensar</h2>
            <p className="text-white/80 text-sm leading-relaxed">{matiz.reflexion}</p>
          </section>

          {intensidad === 3 && (
            <p className={`${card} border-purple-500/50 p-5 text-white/80 text-sm leading-relaxed`}>{AVISO_INTENSA}</p>
          )}

          {guardada ? (
            <p className="text-purple-300 text-sm text-center" role="status">Guardado en tu registro.</p>
          ) : (
            <button
              type="button" className={botonPrincipal}
              onClick={() => {
                const n = agregarRegistro(registros, { fecha: hoy, familia: familia.slug, matiz: matiz.slug, intensidad })
                setRegistros(n); guardar(n); setGuardada(true)
              }}
            >Guardar en mi registro</button>
          )}

          <Compartir titulo="Mi emoción de hoy" texto={textoCompartir} hashtags={['Semitua', 'Emociones']} />

          <button type="button" onClick={volver} className={botonSecundario}>Elegir otra emoción</button>
          <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
        </div>
      </PageLayout>
    )
  }

  return null
}
