// src/pages/Rezados.tsx
// ============================================================
// Semitua — Rezados y ensalmos (/rezados-canarios; la ruta conserva su nombre para no romper enlaces)
// La entrada enseña una tarjeta por región y un buscador en todas. Cada región tiene su página (/rezados/<región>) con su imagen, su historia,
// su buscador y sus rezados agrupados por lo que se pedía con ellos, con el uso de cada uno (corto en la lista, con más detalle al abrirlo).
// Datos propios (src/lib/rezados.ts): sin IA, sin red y sin coste por visita. El texto del rezado no se traduce (translate="no").
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import PageLayout from '../components/PageLayout'
import CabeceraPagina from '../components/CabeceraPagina'
import { useUserPlan } from '../hooks/useUserPlan'
import { useAnalytics } from '../hooks/useAnalytics'
import { idiomaActual, traducir } from '../i18n/motor'
import { pronunciar } from '../lib/pronunciacion'
import { aplicarSeo, registrarSeo } from '../lib/seo'
import { PAGINAS } from '../lib/seoPaginas'
import FotoTradicion from '../components/FotoTradicion'
import {
  CON_MEDICO, DESPUES, DETALLES, ENSALMO, HISTORIA, IMAGENES, NOTAS, REGIONES, REZADOS, RUTA_REZADOS, TEXTO_AVISO, TEXTO_MEDICO, USOS, agrupados, buscar, comienzo,
  malesQueNombra, regionDe, regionPorSlug, rutaDeRegion, seoDeRegion, type Region, type Rezado,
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
  const guia = useMemo(() => pronunciar(r.texto, region.id, idiomaActual()), [r, region])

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
        {guia && (
          <details className="border border-white/15 rounded-2xl">
            <summary className={`cursor-pointer px-4 py-2 text-purple-300 text-sm font-semibold rounded-2xl ${FOCO}`}>Cómo se pronuncia</summary>
            <div className="px-4 pb-3 flex flex-col gap-2">
              <p translate="no" className="text-white text-base leading-loose whitespace-pre-line">{guia}</p>
              <p className="text-white/50 text-xs leading-relaxed">Guía aproximada: léela como si fuera tu idioma. La parte en MAYÚSCULAS se dice con más fuerza.</p>
              <p className="text-white/50 text-xs leading-relaxed">«rr» es una erre fuerte; «sh» suena como al pedir silencio y «zh», igual pero con voz.</p>
            </div>
          </details>
        )}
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

function Credito({ region }: { region: Region }) {
  const c = IMAGENES[region.id].credito
  if (!c) return null
  return (
    <p className="text-white/50 text-xs text-center leading-relaxed">
      <span>Fotografía adaptada de</span>{' '}
      <a href={c.pagina} target="_blank" rel="noopener noreferrer" translate="no" className={`underline ${FOCO}`}>{c.autor}</a>
      {' · '}
      {c.licurl
        ? <a href={c.licurl} target="_blank" rel="noopener noreferrer license" translate="no" className={`underline ${FOCO}`}>{c.licencia}</a>
        : <span>{c.licencia}</span>}
      <span translate="no">{` · ${c.archivo ?? 'Wikimedia Commons'}`}</span>
    </p>
  )
}

function Lista({ rezados, conRegion }: { rezados: Rezado[]; conRegion: boolean }) {
  const grupos = agrupados(rezados)
  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      {grupos.map(g => (
        <section key={g.id} className="flex flex-col gap-3">
          <h2 className={etiqueta}>{g.nombre}</h2>
          {g.rezados.map(r => <Tarjeta key={r.id} r={r} conRegion={conRegion} />)}
        </section>
      ))}
      {grupos.length === 0 && (
        <p className="text-white/50 text-sm text-center leading-relaxed">No encontramos ningún rezado con esas palabras. Prueba con otra, como «sol», «aire» o «ojo».</p>
      )}
    </div>
  )
}

function Buscador({ consulta, onCambio }: { consulta: string; onCambio: (v: string) => void }) {
  return (
    <input
      type="search" inputMode="search" autoComplete="off" value={consulta} onChange={e => onCambio(e.target.value)}
      placeholder="Busca por palabra o por mal" className={campo} aria-label="Buscar un rezado"
    />
  )
}

/** La página de una región: su imagen, su historia y solo sus rezados */
function PaginaRegion({ region }: { region: Region }) {
  const [consulta, setConsulta] = useState('')
  const rezados = useMemo(() => buscar(consulta, traducir).filter(r => regionDe(r) === region.id), [consulta, region])

  return (
    <div className="flex flex-col gap-5">
      <CabeceraPagina titulo="Rezados y ensalmos" rutaAtras={RUTA_REZADOS} />

      <div className="flex flex-col gap-2 text-center">
        <FotoTradicion foto={IMAGENES[region.id].foto} />
        <Credito region={region} />
        <h1 className="text-white font-bold text-2xl leading-snug">{seoDeRegion(region).titulo}</h1>
        <p className="text-white/80 text-sm leading-relaxed">{TEXTO_AVISO}</p>
        <p className="text-white/50 text-xs leading-relaxed">{region.nota}</p>
      </div>

      <Relato titulo="Historia y origen" parrafos={HISTORIA[region.id]} />
      <Buscador consulta={consulta} onCambio={setConsulta} />
      <Lista rezados={rezados} conRegion={false} />
    </div>
  )
}

/** La entrada: una tarjeta por región y un buscador en todas */
function Entrada() {
  const [consulta, setConsulta] = useState('')
  const buscando = consulta.trim() !== ''
  const rezados = useMemo(() => (buscando ? buscar(consulta, traducir) : []), [buscando, consulta])

  return (
    <div className="flex flex-col gap-5">
      <CabeceraPagina titulo="Rezados y ensalmos" rutaAtras="/tradiciones" />

      <div className="text-center">
        <h1 className="text-white font-bold text-2xl leading-snug">Rezados y ensalmos</h1>
        <p className="text-white/80 text-sm leading-relaxed mt-2">{TEXTO_AVISO}</p>
      </div>

      <Relato titulo="Qué es un ensalmo" parrafos={ENSALMO} />
      <Buscador consulta={consulta} onCambio={setConsulta} />

      {buscando ? <Lista rezados={rezados} conRegion /> : (
        <>
          <h2 className={`${etiqueta} text-center`}>Elige una región</h2>
          <div className="grid grid-cols-2 gap-4">
            {REGIONES.map(x => (
              <Link key={x.id} to={rutaDeRegion(x.id)} className={`flex flex-col items-center gap-1 text-center rounded-2xl ${FOCO}`}>
                <span className="block w-full aspect-[4/5] overflow-hidden rounded-t-[72px] rounded-b-2xl border border-[#C8980A]/50">
                  <img src={IMAGENES[x.id].foto} alt="" width={520} height={650} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </span>
                <span className="text-white text-sm font-semibold mt-1">{x.nombre}</span>
                <span className="text-white/50 text-xs">{`${REZADOS.filter(r => regionDe(r) === x.id).length} rezados`}</span>
              </Link>
            ))}
          </div>
          <details className="text-center">
            <summary className={`cursor-pointer text-white/50 text-xs py-2 ${FOCO}`}>Créditos de las fotografías</summary>
            <div className="flex flex-col gap-2 pt-2">
              {REGIONES.filter(x => IMAGENES[x.id].credito).map(x => (
                <div key={x.id}>
                  <p className="text-white text-xs">{x.nombre}</p>
                  <Credito region={x} />
                </div>
              ))}
            </div>
          </details>
        </>
      )}
    </div>
  )
}

export default function Rezados() {
  const { region: slug } = useParams()
  const { pathname } = useLocation()
  const userPlan = useUserPlan()
  const analytics = useAnalytics(HERRAMIENTA, userPlan.esPremium)
  const region = slug === undefined ? null : regionPorSlug(slug)

  useEffect(() => {
    if (!userPlan.cargando) analytics.registrarApertura()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPlan.cargando])

  useEffect(() => {
    if (slug !== undefined && region === null) return
    registrarSeo(pathname, region === null ? PAGINAS[RUTA_REZADOS] : seoDeRegion(region))
    aplicarSeo(pathname)
    window.scrollTo(0, 0)
  }, [pathname, slug, region])

  if (slug !== undefined && region === null) return <Navigate to={RUTA_REZADOS} replace />

  return (
    <PageLayout>
      {region === null ? <Entrada /> : <PaginaRegion key={region.id} region={region} />}
    </PageLayout>
  )
}
