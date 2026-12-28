// src/pages/Rezados.tsx
// ============================================================
// Semitua — Rezados y ensalmos (/rezados-canarios; la ruta conserva su nombre para no romper enlaces)
// Se elige una región y salen sus rezados agrupados por lo que se pedía con ellos, con el uso de cada uno (corto en la lista, con más detalle
// al abrirlo). El buscador busca en todas las regiones.
// Datos propios (src/lib/rezados.ts): sin IA, sin red y sin coste por visita. El texto del rezado no se traduce (translate="no").
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { traducir } from '../i18n/motor'
import FotoTradicion from '../components/FotoTradicion'
import {
  CON_MEDICO, DESPUES, DETALLES, ENSALMO, HISTORIA, NOTAS, REGIONES, REZADOS, TEXTO_AVISO, TEXTO_MEDICO, USOS, agrupados, buscar, comienzo, malesQueNombra,
  regionDe, type RegionId, type Rezado,
} from '../lib/rezados'

const HERRAMIENTA = 'rezados-canarios'
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400'
const card = 'bg-[#0d0015] border border-white/15 rounded-3xl'
const campo = 'w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base placeholder:text-white/50 focus:outline-none focus:border-purple-500/60'
const etiqueta = 'text-purple-300 text-xs tracking-widest uppercase'

function Relato({ titulo, parrafos }: { titulo: string; parrafos: string[] }) {
  return (
    <details className={`${card} group`}>
      <summary className={`cursor-pointer list-none p-4 flex items-center justify-between gap-3 ${FOCO}`}>
        <span className="text-white text-sm font-semibold">{titulo}</span>
        <span aria-hidden="true" className="text-purple-300 transition group-open:rotate-90">›</span>
      </summary>
      <div className="px-4 pb-4 flex flex-col gap-3 border-t border-white/15 pt-3">
        {parrafos.map(p => <p key={p} className="text-white/80 text-sm leading-relaxed">{p}</p>)}
      </div>
    </details>
  )
}

function Tarjeta({ r, conRegion }: { r: Rezado; conRegion: boolean }) {
  const [copiado, setCopiado] = useState(false)
  const males = malesQueNombra(r)
  const region = REGIONES.find(x => x.id === regionDe(r))!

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
          <span translate="no" lang={region.lengua} className="text-white text-sm leading-relaxed">{comienzo(r)}</span>
          {conRegion && <span className="text-white/50 text-xs">{region.nombre}</span>}
          <span className="text-purple-300 text-xs leading-relaxed">{USOS[r.para]}</span>
        </span>
        <span aria-hidden="true" className="text-purple-300 transition group-open:rotate-90">›</span>
      </summary>
      <div className="px-4 pb-4 flex flex-col gap-3 border-t border-white/15 pt-3">
        {r.nota && <p className="text-purple-300 text-xs leading-relaxed">{NOTAS[r.nota]}</p>}
        <p translate="no" lang={region.lengua} className="text-white text-base leading-loose whitespace-pre-line">{r.texto}</p>
        {r.despues && <p className="text-white/50 text-sm leading-relaxed">{DESPUES[r.despues]}</p>}
        <div className="flex flex-col gap-2 border-t border-white/15 pt-3">
          <h3 className={etiqueta}>Para qué se rezaba</h3>
          <p className="text-white/80 text-sm leading-relaxed">{DETALLES[r.para]}</p>
          {males.length > 0 && (
            <>
              <p className="text-white/50 text-xs">Sus palabras nombran:</p>
              <ul className="flex flex-wrap gap-2">
                {males.map(m => <li key={m} className="border border-white/15 rounded-full px-3 py-1 text-white text-xs">{m}</li>)}
              </ul>
            </>
          )}
          {CON_MEDICO.has(r.para) && <p className="text-purple-300 text-xs leading-relaxed">{TEXTO_MEDICO}</p>}
        </div>
        <button
          type="button" onClick={copiar}
          className={`self-start px-5 py-2 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-pink-600 ${FOCO}`}
        >
          {copiado ? 'Rezado copiado' : 'Copiar el rezado'}
        </button>
      </div>
    </details>
  )
}

export default function Rezados() {
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)

  const [consulta, setConsulta] = useState('')
  const [region, setRegion] = useState<RegionId>('canarias')

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  const buscando = consulta.trim() !== ''
  const grupos = useMemo(
    () => agrupados(buscando ? buscar(consulta, traducir) : REZADOS.filter(r => regionDe(r) === region)),
    [buscando, consulta, region],
  )
  const nota = REGIONES.find(x => x.id === region)!.nota

  return (
    <PageLayout>
      <div className="flex flex-col gap-5">
        <CabeceraPagina titulo="Rezados y ensalmos" rutaAtras="/tradiciones" />

        <div className="text-center">
          <FotoTradicion foto="/fotos/rezados-pintaderas.webp" className="mb-2" />
          <h1 className="text-white font-bold text-2xl leading-snug">Rezados y ensalmos</h1>
          <p className="text-white/80 text-sm leading-relaxed mt-2">{TEXTO_AVISO}</p>
        </div>

        <Relato titulo="Qué es un ensalmo" parrafos={ENSALMO} />

        <input
          type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => setConsulta(e.target.value)}
          placeholder="Busca por palabra o por mal" className={campo} aria-label="Buscar un rezado"
        />

        {!buscando && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Región">
              {REGIONES.map(x => (
                <button
                  key={x.id} type="button" aria-pressed={region === x.id} onClick={() => setRegion(x.id)}
                  className={`px-4 py-2 rounded-2xl text-sm text-white border ${region === x.id ? 'border-purple-500/50 bg-gradient-to-r from-purple-600 to-pink-600' : 'border-white/15 bg-[#0d0015]'} ${FOCO}`}
                >
                  {x.nombre}
                </button>
              ))}
            </div>
            <p className="text-white/50 text-xs text-center leading-relaxed">{nota}</p>
            <Relato key={region} titulo="Historia y origen" parrafos={HISTORIA[region]} />
          </div>
        )}

        <div className="flex flex-col gap-6" aria-live="polite">
          {grupos.map(g => (
            <section key={g.id} className="flex flex-col gap-3">
              <h2 className={etiqueta}>{g.nombre}</h2>
              {g.rezados.map(r => <Tarjeta key={r.id} r={r} conRegion={buscando} />)}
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
