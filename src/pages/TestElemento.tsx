// src/pages/TestElemento.tsx
// ============================================================
// Semitua — Test del elemento
// Ocho preguntas, cuatro respuestas cada una, y un resultado: Fuego, Tierra, Aire o Agua (el principal y, si lo hay, el
// secundario). Además, una página por elemento (/test-del-elemento/fuego). Todo se calcula en el navegador
// (src/lib/testElemento.ts): sin IA y sin coste por visita. Las respuestas no salen del dispositivo; solo se guarda el último
// resultado en este navegador. Una invitación a reflexionar, nunca un diagnóstico ni una predicción.
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import FotoTradicion from '../components/FotoTradicion'
import {
  ELEMENTOS, FICHAS, NUM_PREGUNTAS, PREGUNTAS, RUTA_TEST_ELEMENTO, SEO_TEST_ELEMENTO, parsearElemento, puntuar, rutaDeElemento, seoDeElemento,
  type Elemento, type Resultado,
} from '../lib/testElemento'

const HERRAMIENTA = 'test-del-elemento'
const CLAVE_RESULTADO = 'testElementoResultado'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = 'bg-[#0d0015] border border-white/15 rounded-2xl py-4 px-3 text-center text-white text-sm transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

/** El último resultado de una visita anterior (solo vive en este dispositivo) */
function leerUltimo(): Elemento | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_RESULTADO) ?? 'null') as { principal?: unknown } | null
    return typeof guardado?.principal === 'string' ? parsearElemento(guardado.principal) : null
  } catch { return null }
}

function guardarResultado(r: Resultado) {
  try { localStorage.setItem(CLAVE_RESULTADO, JSON.stringify({ principal: r.principal, secundario: r.secundario })) } catch { /* sin almacenamiento: no pasa nada */ }
}

// ── Piezas ───────────────────────────────────────────────────

/** El emoji grande con el nombre y el lema del elemento */
function Cabecera({ e, h1 }: { e: Elemento; h1: boolean }) {
  const f = FICHAS[e]
  const Titulo = h1 ? 'h1' : 'h2'
  return (
    <div className="text-center">
      <p aria-hidden="true" className="text-6xl leading-none">{f.emoji}</p>
      <Titulo className="text-white font-bold text-2xl leading-snug mt-3">{f.nombre}</Titulo>
      <p className="text-purple-300 text-sm mt-1">{f.lema}</p>
    </div>
  )
}

/** Todo lo que se dice de un elemento: se usa en el resultado y en cada ficha */
function Ficha({ e }: { e: Elemento }) {
  const f = FICHAS[e]
  return (
    <div className="flex flex-col gap-4">
      <section className={`${card} border-purple-500/50 p-5`}>
        <p className="text-white/80 text-sm leading-relaxed">{f.descripcion}</p>
      </section>

      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex flex-col gap-2">
          <h2 className={etiqueta}>Tus fortalezas</h2>
          <ul className="flex flex-wrap gap-2">
            {f.fortalezas.map(x => <li key={x} className="rounded-full border border-purple-500/40 px-3 py-1.5 text-xs text-white">{x}</li>)}
          </ul>
        </div>
        <div className="flex flex-col gap-2 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Lo que conviene cuidar</h2>
          <ul className="flex flex-wrap gap-2">
            {f.desafios.map(x => <li key={x} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80">{x}</li>)}
          </ul>
        </div>
      </section>

      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <h2 className={etiqueta}>En las relaciones</h2>
          <p className="text-white/80 text-sm leading-relaxed">{f.relaciones}</p>
        </div>
        <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4">
          <h2 className={etiqueta}>Una práctica sencilla</h2>
          <p className="text-white/80 text-sm leading-relaxed">{f.practica}</p>
        </div>
      </section>

      <section className={`${card} p-5 flex flex-col gap-3`}>
        <h2 className={etiqueta}>En la tradición</h2>
        <p className="text-white/80 text-sm leading-relaxed">{t('Signos de {0}: {1}.', [traducir(f.nombre), f.signos.map(traducir).join(', ')])}</p>
        <p className="text-white/80 text-sm leading-relaxed">{t('Palo del tarot: {0}.', [traducir(f.palo)])}</p>
      </section>

      <section className={`${card} p-5 flex flex-col gap-1.5`}>
        <h2 className={etiqueta}>Afirmación</h2>
        <p className="text-white text-base leading-relaxed italic">{f.afirmacion}</p>
      </section>
    </div>
  )
}

/** Cuántas respuestas de cada elemento, en barras */
function Barras({ r }: { r: Resultado }) {
  return (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <h2 className={etiqueta}>Cómo salió tu test</h2>
      <ul className="flex flex-col gap-3">
        {[...ELEMENTOS].sort((a, b) => r.conteo[b] - r.conteo[a]).map(e => (
          <li key={e} className="flex items-center gap-3">
            <span aria-hidden="true" className="text-xl w-7 text-center">{FICHAS[e].emoji}</span>
            <span className="text-white text-sm w-16 shrink-0">{FICHAS[e].nombre}</span>
            <span className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
              <span className="block h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${(r.conteo[e] / NUM_PREGUNTAS) * 100}%` }} />
            </span>
            <span className="text-white/80 text-xs tabular-nums w-8 text-right">{r.conteo[e]}/{NUM_PREGUNTAS}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Los cuatro elementos, cada uno con su lema */
function Elementos({ actual }: { actual?: Elemento }) {
  return (
    <nav aria-label={t('Explora cada elemento')} className="flex flex-col gap-3">
      <h2 className={etiqueta}>Explora cada elemento</h2>
      <div className="grid grid-cols-2 gap-3">
        {ELEMENTOS.map(e => (
          <Link key={e} to={rutaDeElemento(e)} aria-current={e === actual ? 'page' : undefined}
            className={`bg-[#0d0015] border rounded-2xl p-3 flex items-center gap-3 transition hover:border-purple-500/50 ${e === actual ? 'border-purple-500/50' : 'border-white/15'} ${FOCO}`}>
            <span aria-hidden="true" className="text-2xl w-9 text-center shrink-0">{FICHAS[e].emoji}</span>
            <span className="flex flex-col">
              <span className="text-white text-sm font-semibold">{FICHAS[e].nombre}</span>
              <span className="text-white/50 text-xs leading-snug">{FICHAS[e].lema}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

// ── Página ───────────────────────────────────────────────────

export default function TestElemento() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const elementoFicha = slug === undefined ? null : parsearElemento(slug)

  const [paso, setPaso] = useState(-1) // -1: inicio · 0 a 7: pregunta · NUM_PREGUNTAS: resultado
  const [respuestas, setRespuestas] = useState<number[]>([])
  const [ultimo] = useState(leerUltimo)
  const titulo = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && elementoFicha === null) return
    registrarSeo(pathname, elementoFicha === null ? SEO_TEST_ELEMENTO : seoDeElemento(elementoFicha))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, elementoFicha]) // eslint-disable-line react-hooks/exhaustive-deps

  // Al cambiar de pregunta, el foco va al título para que un lector de pantalla la lea
  useEffect(() => { if (paso >= 0) titulo.current?.focus() }, [paso])

  if (slug !== undefined && elementoFicha === null) return <Navigate to={RUTA_TEST_ELEMENTO} replace />

  const elegir = (i: number) => {
    const nuevas = [...respuestas.slice(0, paso), i]
    setRespuestas(nuevas)
    if (paso + 1 === NUM_PREGUNTAS) {
      const r = puntuar(nuevas)
      if (r) guardarResultado(r)
    }
    setPaso(paso + 1)
  }
  const reiniciar = () => { setRespuestas([]); setPaso(-1) }

  // ── Página de un elemento ───────────────────────────────────
  if (elementoFicha !== null) {
    const e = elementoFicha
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Test del elemento" rutaAtras={RUTA_TEST_ELEMENTO} />
          <Cabecera e={e} h1 />
          <Ficha e={e} />

          <Link to={RUTA_TEST_ELEMENTO} className={`w-full text-center ${botonPrincipal} ${FOCO}`}>Hacer el test</Link>

          <Elementos actual={e} />

          <Compartir titulo={t('Elemento {0}', [traducir(FICHAS[e].nombre)])} texto={traducir(FICHAS[e].descripcion)} hashtags={['Semitua', 'Astrologia']} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no una predicción. Ningún elemento te define del todo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Resultado ────────────────────────────────────────────────
  const resultado = paso === NUM_PREGUNTAS ? puntuar(respuestas) : null
  if (resultado) {
    const e = resultado.principal
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Test del elemento" rutaAtras={RUTA_TEST_ELEMENTO} />
          <p className={`${etiqueta} text-center`}>Tu elemento es</p>
          <Cabecera e={e} h1 />
          {resultado.secundario && (
            <p className="text-white/80 text-sm leading-relaxed text-center">{t('Tu elemento secundario es {0}.', [traducir(FICHAS[resultado.secundario].nombre)])}</p>
          )}
          <Barras r={resultado} />
          <Ficha e={e} />

          <Compartir titulo={t('Mi elemento es {0}', [traducir(FICHAS[e].nombre)])} texto={traducir(FICHAS[e].descripcion)} hashtags={['Semitua', 'Astrologia']} />

          <button onClick={reiniciar} className={`${botonPrincipal} ${FOCO}`}>Repetir el test</button>
          <Link to={rutaDeElemento(e)} className={`${botonSecundario} ${FOCO}`}>Ver la ficha de tu elemento</Link>
          <Link to="/carta-natal" className={`${botonSecundario} ${FOCO}`}>Descubrir tu carta natal</Link>

          <Elementos actual={e} />

          <p className="text-white/50 text-xs leading-relaxed text-center">
            Una invitación a reflexionar, no un diagnóstico ni una predicción. Tus respuestas no salen de tu dispositivo.
          </p>
        </div>
      </PageLayout>
    )
  }

  // ── Una pregunta ─────────────────────────────────────────────
  if (paso >= 0 && paso < NUM_PREGUNTAS) {
    const p = PREGUNTAS[paso]
    return (
      <PageLayout>
        <div className="flex flex-col gap-6">
          <CabeceraPagina titulo="Test del elemento" rutaAtras={RUTA_TEST_ELEMENTO} />

          <div className="flex flex-col gap-2">
            <p className={etiqueta}>{t('Pregunta {0} de {1}', [String(paso + 1), String(NUM_PREGUNTAS)])}</p>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={NUM_PREGUNTAS} aria-valuenow={paso + 1} aria-label={t('Progreso del test')} className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${((paso + 1) / NUM_PREGUNTAS) * 100}%` }} />
            </div>
          </div>

          <h1 ref={titulo} tabIndex={-1} className="text-white font-bold text-xl leading-snug outline-none">{p.texto}</h1>

          <ul className="flex flex-col gap-3">
            {p.respuestas.map((x, i) => (
              <li key={x.texto}>
                <button onClick={() => elegir(i)} aria-pressed={respuestas[paso] === i}
                  className={`w-full text-left ${card} px-4 py-4 text-white text-sm leading-relaxed transition hover:border-purple-500/50 ${respuestas[paso] === i ? 'border-purple-500/50' : ''} ${FOCO}`}>
                  {x.texto}
                </button>
              </li>
            ))}
          </ul>

          <button onClick={() => setPaso(paso - 1)} disabled={paso === 0} className={`text-purple-300 text-sm py-2 disabled:opacity-30 ${FOCO}`}>← Anterior</button>
        </div>
      </PageLayout>
    )
  }

  // ── Inicio ───────────────────────────────────────────────────
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Test del elemento" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/test-del-elemento.webp" className="mb-3" />
          <h1 className="text-white font-bold text-2xl leading-snug">Test del elemento</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">Ocho preguntas para descubrir qué elemento predomina en tu forma de sentir, pensar y actuar: Fuego, Tierra, Aire o Agua. Responde sin darle muchas vueltas.</p>
        </div>

        <button onClick={() => setPaso(0)} className={botonPrincipal}>Empezar el test</button>

        {ultimo && (
          <Link to={rutaDeElemento(ultimo)} className={`${botonSecundario} ${FOCO}`}>{t('Tu último resultado: {0}', [traducir(FICHAS[ultimo].nombre)])}</Link>
        )}

        <p className="text-white/50 text-xs text-center leading-relaxed">
          Tus respuestas se quedan en tu dispositivo. Del resultado, solo se guarda en este navegador cuál fue el último.
        </p>

        <Elementos />

        <p className="text-white/50 text-xs leading-relaxed text-center">
          Los cuatro elementos son una tradición simbólica de la astrología y del tarot. Una invitación a reflexionar, no un diagnóstico ni una predicción.
        </p>
      </div>
    </PageLayout>
  )
}
