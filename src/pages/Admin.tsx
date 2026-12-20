// src/pages/Admin.tsx
// ============================================================
// Semitua — Panel de administración (/admin)
//
// Este archivo es solo el marco: comprueba el acceso, pinta la cabecera y las pestañas, y deja
// que cada pestaña (src/pages/admin/Tab*.tsx) cargue sus propios datos.
//
// Acceso: es admin quien tiene fila en la tabla `admin_users` (la política RLS
// `admin_users_select` solo deja leer la propia fila). Esta comprobación decide qué pantalla se
// ve; lo que protege los datos de verdad son las políticas RLS de cada tabla, que aplican lo
// mismo aunque alguien se salte la interfaz. Ya no hay ningún correo escrito en el código.
//
// Página interna: solo en español (ver CLAUDE.md, «Fuera de alcance»).
// ============================================================

import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-500.css'
import { comprobarAcceso } from './admin/consultas'
import { useCarga, type PestanaId } from './admin/nucleo'
import TabAnaliticas from './admin/TabAnaliticas'
import TabAudiencia from './admin/TabAudiencia'
import TabIA from './admin/TabIA'
import TabRegistro from './admin/TabRegistro'
import TabResumen from './admin/TabResumen'
import TabUsuarios from './admin/TabUsuarios'
import { Boton, Esqueleto, FalloCarga, ProveedorAvisos } from './admin/ui'

const PESTANAS: { id: PestanaId; etiqueta: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen' },
  { id: 'audiencia', etiqueta: 'Audiencia' },
  { id: 'analiticas', etiqueta: 'Analíticas' },
  { id: 'ia', etiqueta: 'IA' },
  { id: 'usuarios', etiqueta: 'Personas' },
  { id: 'registro', etiqueta: 'Registro' },
]

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8980A]'

function pestanaInicial(): PestanaId {
  const hash = typeof window === 'undefined' ? '' : window.location.hash.slice(1)
  return PESTANAS.find(p => p.id === hash)?.id ?? 'resumen'
}

function Pantalla({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0d0015] px-6 text-white">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-3xl font-medium text-white">{titulo}</h1>
        <div className="mt-4 flex flex-col items-stretch gap-3 text-sm text-white/50">{children}</div>
      </div>
    </main>
  )
}

const ENLACE_PRIMARIO = `inline-flex min-h-11 items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 px-4 text-sm font-medium text-white transition hover:brightness-110 ${FOCO}`
const ENLACE_VOLVER = `inline-flex min-h-11 items-center justify-center text-sm text-purple-300 transition hover:text-white ${FOCO}`

export default function Admin() {
  const acceso = useCarga(comprobarAcceso)
  const [pestana, setPestana] = useState<PestanaId>(pestanaInicial)
  // Una pestaña carga sus datos la primera vez que se abre y los conserva al cambiar de pestaña.
  const [visitadas, setVisitadas] = useState<Set<PestanaId>>(() => new Set([pestanaInicial()]))
  const [refresco, setRefresco] = useState(0)
  // Cada cambio hecho en una pestaña (IA, plan de una persona) hace que Resumen y Registro se
  // recarguen solos, para que no enseñen datos de antes del cambio.
  const [cambios, setCambios] = useState(0)
  const alCambiar = () => setCambios(n => n + 1)
  const [actualizado, setActualizado] = useState(() => new Date())

  function elegir(id: PestanaId) {
    setPestana(id)
    setVisitadas(prev => (prev.has(id) ? prev : new Set(prev).add(id)))
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${id}`)
  }

  function alPulsarTecla(e: KeyboardEvent<HTMLDivElement>) {
    const i = PESTANAS.findIndex(p => p.id === pestana)
    const destino =
      e.key === 'ArrowRight' ? (i + 1) % PESTANAS.length
      : e.key === 'ArrowLeft' ? (i - 1 + PESTANAS.length) % PESTANAS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? PESTANAS.length - 1
      : -1
    if (destino < 0) return
    e.preventDefault()
    elegir(PESTANAS[destino].id)
    document.getElementById(`pestana-${PESTANAS[destino].id}`)?.focus()
  }

  function actualizar() {
    setRefresco(n => n + 1)
    setActualizado(new Date())
  }

  // ── Comprobación de acceso ──────────────────────────────────
  if (acceso.datos === null) {
    if (acceso.error) {
      return (
        <Pantalla titulo="No se pudo comprobar el acceso">
          <FalloCarga error={acceso.error} alReintentar={acceso.recargar} />
          <Link to="/universo" className={ENLACE_VOLVER}>← Volver</Link>
        </Pantalla>
      )
    }
    return (
      <Pantalla titulo="Comprobando acceso">
        <Esqueleto filas={2} />
      </Pantalla>
    )
  }

  if (acceso.datos.estado === 'sin-sesion') {
    return (
      <Pantalla titulo="Inicia sesión">
        <p>Esta sección es solo para administradores.</p>
        <Link to="/auth" className={ENLACE_PRIMARIO}>Iniciar sesión</Link>
        <Link to="/universo" className={ENLACE_VOLVER}>← Volver</Link>
      </Pantalla>
    )
  }

  if (acceso.datos.estado === 'no') {
    return (
      <Pantalla titulo="Acceso restringido">
        <p>Esta sección es solo para administradores.</p>
        <Link to="/universo" className={ENLACE_VOLVER}>← Volver</Link>
      </Pantalla>
    )
  }

  const yo = acceso.datos.userId

  return (
    <ProveedorAvisos>
      <div className="min-h-screen bg-[#0d0015] text-white">
        <header className="sticky top-0 z-40 border-b border-white/15 bg-[#0d0015] pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-1">
            <Link to="/universo" className={ENLACE_VOLVER}>← Volver</Link>
            <Boton onClick={actualizar} className="px-4">Actualizar</Boton>
          </div>
          <div className="mx-auto max-w-5xl px-4 pb-2 pt-1">
            <p className="text-xs uppercase tracking-[0.3em] text-[#C8980A]">Semitua</p>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h1 className="font-display text-3xl font-medium leading-tight text-white">Panel de control</h1>
              <p className="text-xs text-white/50">
                Actualizado a las {actualizado.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
          <div
            role="tablist"
            aria-label="Secciones del panel"
            onKeyDown={alPulsarTecla}
            className="mx-auto flex max-w-5xl overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {PESTANAS.map(p => (
              <button
                key={p.id}
                id={`pestana-${p.id}`}
                type="button"
                role="tab"
                aria-selected={pestana === p.id}
                aria-controls={`panel-${p.id}`}
                tabIndex={pestana === p.id ? 0 : -1}
                onClick={() => elegir(p.id)}
                className={`min-h-11 shrink-0 border-b-2 px-2.5 text-sm transition ${FOCO} ${
                  pestana === p.id ? 'border-[#C8980A] font-medium text-white' : 'border-transparent text-white/50 hover:text-white'
                }`}
              >
                {p.etiqueta}
              </button>
            ))}
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-5 pb-28">
          {PESTANAS.filter(p => visitadas.has(p.id)).map(p => (
            <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`pestana-${p.id}`} hidden={pestana !== p.id}>
              {p.id === 'resumen' && <TabResumen refresco={refresco + cambios} irA={elegir} />}
              {p.id === 'audiencia' && <TabAudiencia refresco={refresco} />}
              {p.id === 'analiticas' && <TabAnaliticas refresco={refresco} />}
              {p.id === 'ia' && <TabIA refresco={refresco} alCambiar={alCambiar} />}
              {p.id === 'usuarios' && <TabUsuarios refresco={refresco} yo={yo} alCambiar={alCambiar} />}
              {p.id === 'registro' && <TabRegistro refresco={refresco + cambios} />}
            </div>
          ))}
        </main>
      </div>
    </ProveedorAvisos>
  )
}
