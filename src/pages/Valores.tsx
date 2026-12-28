// src/pages/Valores.tsx
// ============================================================
// Semitua — Explorador de valores
// Tres pasos: elegir entre 5 y 10 valores, ordenarlos de más a menos importante y ver el resultado con las posibles tensiones entre los
// valores principales. Todo se calcula en el navegador (src/lib/valores.ts): sin IA y sin coste por visita. La elección no sale del
// dispositivo; solo se guarda el último orden en este navegador. Una herramienta de reflexión: no es un test psicológico ni un diagnóstico.
// ============================================================

import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import {
  MAX_ELEGIDOS, MIN_ELEGIDOS, PRINCIPALES, VALORES, alternar, eleccionValida, mover, tensionesEntre, valorPorSlug,
} from '../lib/valores'
import Emblema from '../components/Emblema'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'valores'
const CLAVE = 'valoresOrden'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = 'w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

type Paso = 'elegir' | 'ordenar' | 'resultado'

/** El último orden de una visita anterior (solo vive en este dispositivo) */
function leerGuardado(): string[] | null {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as unknown
    return Array.isArray(g) && g.every(x => typeof x === 'string') && eleccionValida(g) ? (g as string[]) : null
  } catch { return null }
}

function guardar(orden: string[]) {
  try { localStorage.setItem(CLAVE, JSON.stringify(orden)) } catch { /* sin almacenamiento: no pasa nada */ }
}

function borrarGuardado() {
  try { localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento: no pasa nada */ }
}

export default function Valores() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const [guardado] = useState(leerGuardado)
  const [elegidos, setElegidos] = useState<string[]>(guardado ?? [])
  const [paso, setPaso] = useState<Paso>(guardado ? 'resultado' : 'elegir')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [paso])

  const nombre = (slug: string) => valorPorSlug(slug)?.nombre ?? slug

  // ── Paso 1: elegir ──────────────────────────────────────────
  if (paso === 'elegir') {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          <CabeceraPagina titulo="Explorador de valores" rutaAtras="/tradiciones" />
          <div className="text-center">
            <FotoTradicion foto="/fotos/valores.webp" className="mb-2" />
            <h1 className="text-white font-bold text-2xl leading-snug">Qué te importa de verdad</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Elige entre 5 y 10 valores que te resulten importantes en esta etapa de tu vida. No hay respuestas correctas: es una forma de ordenar lo que te mueve.
            </p>
          </div>
          <p className={`${etiqueta} text-center`} aria-live="polite">{`${elegidos.length} / ${MAX_ELEGIDOS}`}</p>
          <div className="flex flex-col gap-3" role="group" aria-label="Valores">
            {VALORES.map(v => {
              const activo = elegidos.includes(v.slug)
              const lleno = !activo && elegidos.length >= MAX_ELEGIDOS
              return (
                <button
                  key={v.slug} type="button" aria-pressed={activo} disabled={lleno} onClick={() => setElegidos(alternar(elegidos, v.slug))}
                  className={`${card} p-4 text-left transition disabled:opacity-40 ${activo ? 'border-purple-500/50' : ''} ${FOCO}`}
                >
                  <span className="text-white font-semibold">{v.nombre}</span>
                  <span className="block text-white/50 text-xs leading-relaxed mt-1">{v.idea}</span>
                </button>
              )
            })}
          </div>
          <button type="button" disabled={elegidos.length < MIN_ELEGIDOS} onClick={() => setPaso('ordenar')} className={botonPrincipal}>Ordenar mis valores</button>
          <p className="text-white/50 text-xs text-center leading-relaxed">Tus respuestas no salen de este dispositivo.</p>
        </div>
      </PageLayout>
    )
  }

  // ── Paso 2: ordenar ─────────────────────────────────────────
  if (paso === 'ordenar') {
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          <CabeceraPagina titulo="Explorador de valores" rutaAtras="/tradiciones" />
          <div className="text-center">
            <h1 className="text-white font-bold text-2xl leading-snug">Ponlos en orden</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              De más a menos importante. Para decidir, piensa en una semana difícil: ¿cuál no soltarías?
            </p>
          </div>
          <ol className="flex flex-col gap-3">
            {elegidos.map((slug, i) => (
              <li key={slug} className={`${card} p-4 flex items-center gap-3`}>
                <span className="text-purple-300 font-bold text-lg w-7 text-center shrink-0">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="text-white font-semibold">{nombre(slug)}</span>
                </span>
                <button
                  type="button" aria-label={`${t('Subir')} ${traducir(nombre(slug))}`} disabled={i === 0} onClick={() => setElegidos(mover(elegidos, i, -1))}
                  className={`w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white disabled:opacity-30 ${FOCO}`}
                >↑</button>
                <button
                  type="button" aria-label={`${t('Bajar')} ${traducir(nombre(slug))}`} disabled={i === elegidos.length - 1} onClick={() => setElegidos(mover(elegidos, i, 1))}
                  className={`w-11 h-11 rounded-full bg-[#0d0015] border border-white/15 text-white disabled:opacity-30 ${FOCO}`}
                >↓</button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => { guardar(elegidos); setPaso('resultado') }} className={botonPrincipal}>Ver mi resultado</button>
          <button type="button" onClick={() => setPaso('elegir')} className={botonSecundario}>Cambiar mi elección</button>
        </div>
      </PageLayout>
    )
  }

  // ── Paso 3: resultado ───────────────────────────────────────
  const principales = elegidos.slice(0, PRINCIPALES)
  const resto = elegidos.slice(PRINCIPALES)
  const tensiones = tensionesEntre(elegidos)
  const primero = valorPorSlug(elegidos[0])
  const textoCompartir = t('Mis valores principales: {0}.', [principales.map(s => traducir(nombre(s))).join(', ')])
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Explorador de valores" rutaAtras="/tradiciones" />
        <div className="text-center">
          <Emblema simbolo="brujula" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tus valores</h1>
          {primero && <p className="text-purple-300 text-sm mt-2">{t('Lo primero para ti ahora: {0}', [traducir(primero.nombre)])}</p>}
        </div>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Tus valores principales</h2>
          {principales.map((slug, i) => (
            <div key={slug} className={`${card} p-4 flex items-start gap-3 ${i === 0 ? 'border-purple-500/50' : ''}`}>
              <span className="text-purple-300 font-bold text-lg w-7 text-center shrink-0">{i + 1}</span>
              <span className="min-w-0">
                <span className="text-white font-semibold">{nombre(slug)}</span>
                <span className="block text-white/50 text-xs leading-relaxed mt-1">{valorPorSlug(slug)?.idea}</span>
              </span>
            </div>
          ))}
        </section>

        {resto.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className={etiqueta}>También te importan</h2>
            <p className="text-white/80 text-sm leading-relaxed">{resto.map(s => traducir(nombre(s))).join(' · ')}</p>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Dónde pueden chocar tus valores</h2>
          {tensiones.length === 0 && (
            <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
              Entre tus cinco valores principales no hay ninguna de las tensiones más habituales de nuestra lista. Eso no significa que no existan: son solo las más frecuentes.
            </p>
          )}
          {tensiones.map(x => (
            <div key={x.a + x.b} className={`${card} p-5 flex flex-col gap-2`}>
              <h3 className="text-white font-semibold">{t('{0} y {1}', [traducir(nombre(x.a)), traducir(nombre(x.b))])}</h3>
              <p className="text-white/80 text-sm leading-relaxed">{x.texto}</p>
            </div>
          ))}
        </section>

        {primero && (
          <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
            {t('Para pensar: ¿dónde está presente {0} en tu semana y dónde falta?', [traducir(primero.nombre)])}
          </p>
        )}

        <Compartir titulo="Mis valores" texto={textoCompartir} hashtags={['Semitua', 'Valores']} />

        <button type="button" onClick={() => setPaso('ordenar')} className={botonSecundario}>Cambiar el orden</button>
        <button type="button" onClick={() => { borrarGuardado(); setElegidos([]); setPaso('elegir') }} className={botonSecundario}>Empezar de nuevo</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">
          Esto no es un test psicológico: es una forma de ordenar lo que te importa. Tus valores pueden cambiar con el tiempo y no hay valores mejores que otros.
        </p>
      </div>
    </PageLayout>
  )
}
