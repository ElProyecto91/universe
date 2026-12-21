// src/components/OpinionBeta.tsx
// ============================================================
// Canal de opiniones de la beta: un botón que abre un formulario corto (tipo + texto) y lo guarda
// en `beta_opiniones`. Solo se guarda lo que la persona escribe a propósito, el tipo, la ruta de la
// pantalla (sin «?» ni «#») y el idioma; con sesión iniciada, también su identificador.
// Dos aspectos: `tarjeta` (bloque con texto, para Universo y Perfil) y `enlace` (una línea).
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase'
import { rutaMedible } from '../lib/medicion'
import { idiomaActual } from '../i18n/motor'
import {
  limpiarOpinion, MAX_OPINION, opinionValida, puedeEnviar, TIPOS_OPINION, type TipoOpinion,
} from '../lib/opiniones'

const CLAVE_ULTIMO = 'semitua_opinion_ultima'

function leerUltimo(): number {
  try { return Number(localStorage.getItem(CLAVE_ULTIMO)) || 0 } catch { return 0 }
}
function guardarUltimo(ms: number) {
  try { localStorage.setItem(CLAVE_ULTIMO, String(ms)) } catch { /* sin almacenamiento: no pasa nada */ }
}

type Estado = 'escribiendo' | 'enviando' | 'enviado' | 'fallo'

export default function OpinionBeta({ variante = 'tarjeta' }: { variante?: 'tarjeta' | 'enlace' }) {
  const [abierto, setAbierto] = useState(false)
  const [tipo, setTipo] = useState<TipoOpinion>('idea')
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<Estado>('escribiendo')
  const [espera, setEspera] = useState(false)
  const areaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!abierto) return
    const alt = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    areaRef.current?.focus()
    const cerrarConEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', cerrarConEscape)
    return () => { document.body.style.overflow = alt; window.removeEventListener('keydown', cerrarConEscape) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto])

  function abrir() {
    setEstado('escribiendo')
    setEspera(false)
    setAbierto(true)
  }
  function cerrar() {
    setAbierto(false)
    if (estado === 'enviado') { setTexto(''); setEstado('escribiendo') }
  }

  async function enviar() {
    if (estado === 'enviando' || !opinionValida(texto)) return
    if (!puedeEnviar(leerUltimo(), Date.now())) { setEspera(true); return }
    setEspera(false)
    setEstado('enviando')
    try {
      const { data } = await supabase.auth.getSession()
      const { error } = await supabase.from('beta_opiniones').insert({
        tipo,
        mensaje: limpiarOpinion(texto),
        ruta: rutaMedible(window.location.pathname),
        idioma: idiomaActual(),
        user_id: data.session?.user.id ?? null,
      })
      if (error) throw error
      guardarUltimo(Date.now())
      setTexto('')
      setEstado('enviado')
    } catch {
      setEstado('fallo')
    }
  }

  const disparador = variante === 'enlace' ? (
    <button type="button" onClick={abrir} className="text-purple-300 text-xs underline underline-offset-2 py-2">
      Cuéntanos qué te parece
    </button>
  ) : (
    <button
      type="button"
      onClick={abrir}
      className="w-full rounded-3xl border border-[#C8980A]/40 bg-[#0d0015] p-4 text-left transition hover:border-[#C8980A]/70"
    >
      <p className="text-[#C8980A] text-[11px] font-semibold tracking-widest uppercase">Beta</p>
      <p className="mt-1 text-white text-sm font-semibold">Semitua está en pruebas</p>
      <p className="mt-0.5 text-white/50 text-xs leading-relaxed">Si algo falla o echas algo en falta, cuéntanoslo en un minuto.</p>
    </button>
  )

  return (
    <>
      {disparador}
      {abierto && createPortal(
        <div
          className="fixed inset-0 flex items-end justify-center sm:items-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.92)', zIndex: 70 }}
          role="dialog"
          aria-modal="true"
          aria-label="Tu opinión sobre la beta"
          onClick={e => { if (e.target === e.currentTarget) cerrar() }}
        >
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#0d0015] p-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
            {estado === 'enviado' ? (
              <>
                <p className="text-white font-semibold text-lg">Gracias por contárnoslo</p>
                <p className="text-white/60 text-sm leading-relaxed">Lo leeremos con calma. Cada opinión nos ayuda a mejorar Semitua.</p>
                <button
                  type="button"
                  onClick={cerrar}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-3 rounded-full"
                >
                  Cerrar
                </button>
              </>
            ) : (
              <>
                <div>
                  <p className="text-white font-semibold text-lg">Tu opinión sobre la beta</p>
                  <p className="text-white/50 text-xs mt-1 leading-relaxed">Escribe con confianza. No incluyas contraseñas ni datos que no quieras compartir.</p>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de opinión">
                  {TIPOS_OPINION.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={tipo === t.id}
                      onClick={() => setTipo(t.id)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold border transition ${
                        tipo === t.id ? 'bg-purple-600 border-purple-400 text-white' : 'bg-[#0d0015] border-white/15 text-white/70'
                      }`}
                    >
                      {t.etiqueta}
                    </button>
                  ))}
                </div>
                <div>
                  <textarea
                    ref={areaRef}
                    value={texto}
                    onChange={e => setTexto(e.target.value.slice(0, MAX_OPINION))}
                    rows={5}
                    placeholder="¿Qué pasó o qué te gustaría ver?"
                    className="w-full bg-transparent border border-white/15 rounded-2xl p-3 text-white text-sm resize-none outline-none placeholder-white/30 focus:border-purple-500/50"
                  />
                  <p className="text-white/30 text-xs text-right mt-1">{texto.length} / {MAX_OPINION}</p>
                </div>
                {estado === 'fallo' && (
                  <p role="alert" className="text-red-300 text-xs">No pudimos enviarlo. Inténtalo de nuevo en un momento.</p>
                )}
                {espera && (
                  <p role="status" className="text-amber-300 text-xs">Acabas de enviar una opinión. Espera unos segundos antes de enviar otra.</p>
                )}
                <div className="flex gap-3">
                  <button type="button" onClick={cerrar} className="flex-1 border border-white/15 text-white/70 text-sm font-semibold py-3 rounded-full">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={enviar}
                    disabled={!opinionValida(texto) || estado === 'enviando'}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold py-3 rounded-full disabled:opacity-40"
                  >
                    {estado === 'enviando' ? 'Enviando…' : 'Enviar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
