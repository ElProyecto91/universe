// src/pages/Rezados.tsx
// ============================================================
// Semitua — Rezados canarios (/rezados-canarios)
// Lista de rezados y santiguados de Canarias, agrupados por lo que se pedía con ellos, con buscador y filtro por isla.
// Datos propios (src/lib/rezados.ts): sin IA, sin red y sin coste por visita. El texto del rezado no se traduce (translate="no").
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import Emblema from '../components/Emblema'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { traducir } from '../i18n/motor'
import {
  DESPUES, FUENTES, ISLAS, NOTAS, TEXTO_AVISO, agrupados, buscar, comienzo, type Isla, type Rezado,
} from '../lib/rezados'

const HERRAMIENTA = 'rezados-canarios'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function Tarjeta({ r }: { r: Rezado }) {
  const [copiado, setCopiado] = useState(false)
  const fuente = FUENTES.find(f => f.id === r.fuente)!

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(r.texto)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2500)
    } catch {
      // Sin permiso de portapapeles: el texto se puede seleccionar a mano
    }
  }

  return (
    <details className={`${card} group`}>
      <summary className={`cursor-pointer list-none p-4 flex items-start gap-3 ${FOCO}`}>
        <span className="min-w-0 flex-1 flex flex-col gap-1">
          <span translate="no" lang="es" className="text-white text-sm leading-relaxed">{comienzo(r)}</span>
          <span className="text-white/50 text-xs">{r.isla}</span>
        </span>
        <span aria-hidden="true" className="text-purple-300 transition group-open:rotate-90">›</span>
      </summary>
      <div className="px-4 pb-4 flex flex-col gap-3 border-t border-white/15 pt-3">
        {r.nota && <p className="text-purple-300 text-xs leading-relaxed">{NOTAS[r.nota]}</p>}
        <p translate="no" lang="es" className="text-white text-base leading-loose">{r.texto}</p>
        {r.despues && <p className="text-white/50 text-sm leading-relaxed">{DESPUES[r.despues]}</p>}
        <button
          type="button" onClick={copiar}
          className={`self-start px-5 py-2 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-pink-600 ${FOCO}`}
        >
          {copiado ? 'Rezado copiado' : 'Copiar el rezado'}
        </button>
        <p className="text-white/50 text-xs leading-relaxed">
          <a href={fuente.url} target="_blank" rel="noopener noreferrer" className={`underline underline-offset-2 ${FOCO}`}>{fuente.texto}</a>
        </p>
      </div>
    </details>
  )
}

export default function Rezados() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [consulta, setConsulta] = useState('')
  const [isla, setIsla] = useState<Isla | null>(null)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const grupos = useMemo(() => agrupados(buscar(consulta, isla, traducir)), [consulta, isla])

  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Rezados canarios" rutaAtras="/tradiciones" />

        <div className="text-center">
          <Emblema simbolo="libro" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Rezados canarios</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">{TEXTO_AVISO}</p>
        </div>

        <input
          type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
          placeholder="Busca por palabra o por mal" className={campo} aria-label="Buscar un rezado"
        />

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Islas">
          {[null, ...ISLAS].map(i => (
            <button
              key={i ?? 'todas'} type="button" aria-pressed={isla === i} onClick={() => setIsla(i)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold border transition ${isla === i ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#0d0015] border-white/15 text-white/50'} ${FOCO}`}
            >
              {i ?? 'Todas las islas'}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-6" aria-live="polite">
          {grupos.map(g => (
            <section key={g.id} className="flex flex-col gap-3">
              <h2 className={etiqueta}>{g.nombre}</h2>
              {g.rezados.map(r => <Tarjeta key={r.id} r={r} />)}
            </section>
          ))}
          {grupos.length === 0 && (
            <p className="text-white/50 text-sm text-center leading-relaxed">No encontramos ningún rezado con esas palabras. Prueba con otra, como «sol», «aire» o «ojo».</p>
          )}
        </div>
      </div>
    </PageLayout>
  )
}
