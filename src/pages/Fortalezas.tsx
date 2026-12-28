// src/pages/Fortalezas.tsx
// ============================================================
// Semitua — Mapa de fortalezas
// La persona se valora de 1 a 4 en 24 fortalezas (cinco áreas) y ve las que más la describen y cómo se reparten por áreas. Todo se
// calcula en el navegador (src/lib/fortalezas.ts): sin IA y sin coste por visita. Las respuestas no salen del dispositivo; solo se
// guardan en este navegador. Una herramienta de reflexión: no es un test psicológico ni un diagnóstico.
// ============================================================

import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Compartir from '../components/Compartir'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { t, traducir } from '../i18n/motor'
import {
  AREAS, FORTALEZAS, NIVELES, TEXTO_NOTA, areaConMasEspacio, contestadas, destacadas, fortalezasDeArea, limpiarRespuestas,
  promediosPorArea, respuestasCompletas, type Respuestas,
} from '../lib/fortalezas'
import Emblema from '../components/Emblema'
import FotoTradicion from '../components/FotoTradicion'

const HERRAMIENTA = 'fortalezas'
const CLAVE = 'fortalezasRespuestas'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const botonPrincipal = 'w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-4 rounded-full disabled:opacity-40'
const botonSecundario = 'w-full bg-[#0d0015] border border-white/15 rounded-full py-4 text-white text-sm font-semibold transition hover:border-purple-500/50'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

/** Las respuestas de una visita anterior (solo viven en este dispositivo) */
function leerGuardado(): Respuestas | null {
  try {
    const r = limpiarRespuestas(JSON.parse(localStorage.getItem(CLAVE) ?? 'null'))
    return respuestasCompletas(r) ? r : null
  } catch { return null }
}

function guardar(r: Respuestas) {
  try { localStorage.setItem(CLAVE, JSON.stringify(r)) } catch { /* sin almacenamiento: no pasa nada */ }
}

function borrarGuardado() {
  try { localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento: no pasa nada */ }
}

export default function Fortalezas() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const [guardado] = useState(leerGuardado)
  const [r, setR] = useState<Respuestas>(guardado ?? {})
  const [verResultado, setVerResultado] = useState(!!guardado)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => { window.scrollTo(0, 0) }, [verResultado])

  // ── Responder ───────────────────────────────────────────────
  if (!verResultado) {
    const hechas = contestadas(r)
    return (
      <PageLayout>
        <div className="flex flex-col gap-5">
          <CabeceraPagina titulo="Mapa de fortalezas" rutaAtras="/tradiciones" />
          <div className="text-center">
            <FotoTradicion foto="/fotos/fortalezas.webp" className="mb-2" />
            <h1 className="text-white font-bold text-2xl leading-snug">Lo que ya haces bien</h1>
            <p className="text-white/80 text-sm leading-relaxed mt-2">
              Valora de 1 a 4 cuánto te describe cada fortaleza en esta etapa de tu vida. No hay respuestas correctas: piensa en cómo eres de verdad, no en cómo te gustaría ser.
            </p>
          </div>
          <p className={`${etiqueta} text-center`} aria-live="polite">{`${hechas} / ${FORTALEZAS.length}`}</p>
          {AREAS.map(area => (
            <section key={area.id} className="flex flex-col gap-3">
              <div>
                <h2 className="text-white font-semibold text-lg">{area.nombre}</h2>
                <p className="text-white/50 text-xs leading-relaxed">{area.idea}</p>
              </div>
              {fortalezasDeArea(area.id).map(f => (
                <div key={f.slug} className={`${card} p-4 flex flex-col gap-3 ${r[f.slug] ? 'border-purple-500/50' : ''}`}>
                  <div>
                    <p className="text-white font-semibold">{f.nombre}</p>
                    <p className="text-white/50 text-xs leading-relaxed mt-1">{f.idea}</p>
                  </div>
                  <div className="grid grid-cols-4 gap-2" role="group" aria-label={f.nombre}>
                    {NIVELES.map(n => (
                      <button
                        key={n.valor} type="button" aria-pressed={r[f.slug] === n.valor} onClick={() => setR({ ...r, [f.slug]: n.valor })}
                        className={`min-h-11 rounded-full border text-xs font-semibold px-1 transition ${FOCO} ${r[f.slug] === n.valor ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/80'}`}
                      >{n.texto}</button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
          <button type="button" disabled={!respuestasCompletas(r)} onClick={() => { guardar(r); setVerResultado(true) }} className={botonPrincipal}>Ver mi mapa</button>
          <p className="text-white/50 text-xs text-center leading-relaxed">Tus respuestas no salen de este dispositivo.</p>
        </div>
      </PageLayout>
    )
  }

  // ── Resultado ───────────────────────────────────────────────
  const fuertes = destacadas(r)
  const promedios = promediosPorArea(r)
  const espacio = areaConMasEspacio(r)
  const primera = fuertes[0]
  const textoCompartir = fuertes.length > 0
    ? t('Mis fortalezas más claras: {0}.', [fuertes.slice(0, 5).map(f => traducir(f.nombre)).join(', ')])
    : t('Mi mapa de fortalezas en Semitua.')
  return (
    <PageLayout>
      <div className="flex flex-col gap-6">
        <CabeceraPagina titulo="Mapa de fortalezas" rutaAtras="/tradiciones" />
        <div className="text-center">
          <Emblema simbolo="estrella" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Tu mapa de fortalezas</h1>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Las que más te describen</h2>
          {fuertes.length === 0 && (
            <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
              Has marcado todas las fortalezas con el mismo nivel, así que no se puede destacar ninguna. Prueba a repetirlo diferenciando: ¿cuáles te salen más natural que el resto?
            </p>
          )}
          {fuertes.map((f, i) => (
            <div key={f.slug} className={`${card} p-4 ${i === 0 ? 'border-purple-500/50' : ''}`}>
              <p className="text-white font-semibold">{f.nombre}</p>
              <p className="text-white/50 text-xs leading-relaxed mt-1">{f.idea}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={etiqueta}>Cómo se reparten por áreas</h2>
          <div className={`${card} p-5 flex flex-col gap-4`}>
            {promedios.map(p => (
              <div key={p.area.id}>
                <div className="flex justify-between text-sm">
                  <span className="text-white">{p.area.nombre}</span>
                  <span className="text-purple-300">{p.promedio.toFixed(1)} / 4</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 mt-2 overflow-hidden" aria-hidden="true">
                  <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: `${(p.promedio / 4) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          {espacio && (
            <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>
              {t('El área donde ahora mismo hay más espacio para crecer es {0}: {1}', [traducir(espacio.nombre), traducir(espacio.idea)])}
            </p>
          )}
        </section>

        {primera && (
          <section className="flex flex-col gap-2">
            <h2 className={etiqueta}>Para pensar</h2>
            <p className={`${card} p-5 text-white/80 text-sm leading-relaxed`}>{primera.reflexion}</p>
          </section>
        )}

        <Compartir titulo="Mi mapa de fortalezas" texto={textoCompartir} hashtags={['Semitua', 'Fortalezas']} />

        <button type="button" onClick={() => setVerResultado(false)} className={botonSecundario}>Cambiar mis respuestas</button>
        <button type="button" onClick={() => { borrarGuardado(); setR({}); setVerResultado(false) }} className={botonSecundario}>Empezar de nuevo</button>

        <p className="text-white/50 text-xs text-center leading-relaxed">{TEXTO_NOTA}</p>
      </div>
    </PageLayout>
  )
}
