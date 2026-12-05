// src/components/SelectorIdioma.tsx
// ============================================================
// Semitua — Selector de idioma
// Cambiar de idioma guarda la elección y recarga la página (ver i18n/motor.ts).
// translate="no": los nombres de los idiomas se escriben siempre en su propio idioma.
// ============================================================

import { IDIOMAS, type IdiomaCodigo } from '../i18n/idiomas'
import { cambiarIdioma, idiomaActual, t } from '../i18n/motor'

interface Props {
  /** compacto: solo el código (ES, EN…), para cabeceras; completo: nombre del idioma. */
  compacto?: boolean
  className?: string
}

export default function SelectorIdioma({ compacto = false, className = '' }: Props) {
  const actual = idiomaActual()
  return (
    <label className={`inline-flex items-center ${className}`} translate="no">
      <span className="sr-only">{t('Idioma')}</span>
      <select
        value={actual}
        onChange={e => cambiarIdioma(e.target.value as IdiomaCodigo)}
        aria-label={t('Idioma')}
        className="bg-[#0d0015] border border-white/15 text-white text-xs rounded-full px-3 py-1.5 outline-none focus:border-purple-500/50"
      >
        {IDIOMAS.map(i => (
          <option key={i.codigo} value={i.codigo}>
            {compacto ? i.codigo.toUpperCase() : i.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}
