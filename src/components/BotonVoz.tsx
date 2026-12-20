// src/components/BotonVoz.tsx
// ============================================================
// Semitua — Botón «Escuchar»: lee en voz alta una lectura con la voz del dispositivo (ver src/lib/voz.ts).
// Por defecto solo voces locales. Las voces de red (mejores, pero el navegador manda el texto a su empresa para generarlas)
// solo se usan si la persona las activa en «Cambiar voz» tras leer el aviso; la elección se guarda en su dispositivo.
// Nada de esto usa IA, red de Semitua ni cupo.
// ============================================================

import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import { idiomaActual, t } from '../i18n/motor'
import { registrarEvento } from '../hooks/useAnalytics'
import {
  alCambiarVoces, estadoVoz, guardarPreferenciaVoz, leerEnVoz, leerPreferenciaVoz, pararVoz, pausarVoz, seguirVoz,
  suscribirVoz, vocesDisponibles, type PreferenciaVoz, type VozDispositivo,
} from '../lib/voz'

const boton = 'px-4 py-2 rounded-full border border-white/15 text-purple-300 text-sm active:bg-white/10'

export default function BotonVoz({ texto }: { texto: string }) {
  const id = useId()
  const idioma = idiomaActual()
  const [voces, setVoces] = useState(() => vocesDisponibles(idioma))
  const [pref, setPref] = useState<PreferenciaVoz>(leerPreferenciaVoz)
  const [ajustes, setAjustes] = useState(false)
  const estado = useSyncExternalStore(suscribirVoz, () => estadoVoz(id), () => 'parado' as const)

  // Las voces pueden tardar en cargar (o instalarse mientras tanto)
  useEffect(() => {
    setVoces(vocesDisponibles(idioma))
    return alCambiarVoces(() => setVoces(vocesDisponibles(idioma)))
  }, [idioma])

  // Al salir de la pantalla o bloquear el móvil la voz no debe seguir sonando
  useEffect(() => {
    const alOcultar = () => { if (document.visibilityState === 'hidden') pausarVoz(id) }
    document.addEventListener('visibilitychange', alOcultar)
    return () => { document.removeEventListener('visibilitychange', alOcultar); pararVoz(id) }
  }, [id])

  if (voces.locales.length === 0 && voces.deRed.length === 0) return null

  const permitidas: VozDispositivo[] = pref.red ? [...voces.locales, ...voces.deRed] : voces.locales
  const sinVozPermitida = permitidas.length === 0 // solo hay voces de red y la persona aún no las ha admitido

  const cambiar = (nueva: PreferenciaVoz) => {
    pararVoz(id)
    setPref(nueva)
    guardarPreferenciaVoz(nueva)
  }

  const escuchar = () => {
    if (sinVozPermitida) { setAjustes(true); return }
    leerEnVoz(id, texto, idioma)
    void registrarEvento({ evento: 'escucha_voz' })
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Escuchar esta lectura">
        {estado === 'parado' && (
          <button type="button" onClick={escuchar} className={boton}><span aria-hidden="true">🔊</span> Escuchar</button>
        )}
        {estado === 'leyendo' && <button type="button" onClick={() => pausarVoz(id)} className={boton}>Pausar</button>}
        {estado === 'pausado' && <button type="button" onClick={() => seguirVoz(id)} className={boton}>Seguir escuchando</button>}
        {estado !== 'parado' && <button type="button" onClick={() => pararVoz(id)} className={boton}>Parar</button>}
        <button type="button" onClick={() => setAjustes(a => !a)} aria-expanded={ajustes} className="px-2 py-2 text-purple-300 text-sm underline">Cambiar voz</button>
      </div>

      {ajustes && (
        <div className="bg-[#0d0015] border border-white/15 rounded-2xl p-4 flex flex-col gap-3">
          {permitidas.length > 0 && (
            <label className="flex flex-col gap-1.5">
              <span className="text-purple-300 text-xs tracking-widest uppercase">Voz</span>
              <select
                value={permitidas.some(v => v.name === pref.voces[idioma]) ? pref.voces[idioma] : ''}
                onChange={e => {
                  const voces2 = { ...pref.voces }
                  if (e.target.value) voces2[idioma] = e.target.value
                  else delete voces2[idioma]
                  cambiar({ ...pref, voces: voces2 })
                }}
                className="w-full bg-[#0d0015] border border-white/15 rounded-2xl text-white px-4 py-3 text-base focus:outline-none focus:border-purple-500/60"
                aria-label="Voz"
              >
                <option value="">{t('Automática (la mejor)')}</option>
                {permitidas.map(v => (
                  <option key={v.name} value={v.name}>{v.localService ? v.name : t('{0} · de red', [v.name])}</option>
                ))}
              </select>
            </label>
          )}

          {voces.deRed.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="flex items-start gap-3 text-white text-sm">
                <input type="checkbox" checked={pref.red} onChange={e => cambiar({ ...pref, red: e.target.checked })} className="w-5 h-5 mt-0.5 accent-purple-600" />
                <span>Usar voces mejoradas de red</span>
              </label>
              <p className="text-white/50 text-xs leading-relaxed">Las voces de red las genera tu navegador en los servidores de su empresa (por ejemplo, Google en Chrome). Si las activas, el texto de esta lectura se envía allí para convertirlo en voz. Semitua no lo recibe ni lo guarda. Si tu lectura incluye datos personales, mejor déjalo desactivado.</p>
            </div>
          )}

          {voces.locales.length > 0 && (
            <p className="text-white/50 text-xs leading-relaxed">¿Suena robótica? Puedes instalar una voz mejor en los ajustes de tu móvil (en Android: Ajustes, Idioma, Salida de texto a voz) y volver aquí.</p>
          )}
          {sinVozPermitida && (
            <p className="text-white/50 text-xs leading-relaxed">Tu dispositivo no tiene una voz propia en este idioma. Puedes usar las voces de red de tu navegador activando la casilla de arriba.</p>
          )}
        </div>
      )}
    </div>
  )
}
