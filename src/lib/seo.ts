// src/lib/seo.ts
// ============================================================
// Semitua — Título y descripción por ruta
//
// La app es de una sola página: sin esto todas las rutas compartirían el título de la portada.
// Solo se nombran las páginas abiertas a todo el mundo; el resto usa el título por defecto.
// ============================================================

import { t } from '../i18n/motor'

export const NOMBRE_SITIO = 'Semitua'
export const TITULO_POR_DEFECTO = 'Semitua · Tarot, astrología y práctica espiritual'
export const DESCRIPCION_POR_DEFECTO =
  'Tarot, astrología, numerología, oráculos y práctica espiritual en un solo lugar. Lecturas de reflexión personal con IA, para entretenimiento y autoconocimiento.'
export const DOMINIO = 'https://semitua.com'

interface Pagina { titulo: string; descripcion: string }

const PAGINAS: Record<string, Pagina> = {
  '/horoscopo': { titulo: 'Horóscopo diario', descripcion: 'Tu horóscopo de hoy según tu signo, escrito para la reflexión y el autoconocimiento.' },
  '/tarot-diario': { titulo: 'Carta del día de tarot', descripcion: 'Descubre la carta del tarot de hoy y un mensaje para reflexionar sobre tu día.' },
  '/tarot': { titulo: 'Tirada de tarot', descripcion: 'Haz una tirada de tarot y recibe una interpretación pensada para la reflexión personal.' },
  '/runas': { titulo: 'Tirada de runas', descripcion: 'Saca tus runas y recibe una interpretación inspirada en la tradición germánica.' },
  '/luna': { titulo: 'La luna de hoy', descripcion: 'La fase lunar de hoy y una guía sencilla para acompañarla.' },
  '/astro-daily': { titulo: 'Astro Daily: tu energía de hoy', descripcion: 'La energía astrológica de tu signo para hoy, con consejos de amor y trabajo.' },
  '/horoscopo-celtico': { titulo: 'Horóscopo celta de los árboles', descripcion: 'Descubre tu árbol celta y su mensaje para hoy.' },
  '/numerologia-universal': { titulo: 'Numerología: tu año universal', descripcion: 'Calcula tu número del año y descubre su significado.' },
  '/ano-personal': { titulo: 'Tu año personal en numerología', descripcion: 'Calcula tu año personal y lo que su número te invita a trabajar.' },
  '/biorritmos': { titulo: 'Biorritmos', descripcion: 'Consulta tus ciclos físico, emocional e intelectual de hoy.' },
  '/rueda': { titulo: 'Rueda del Año', descripcion: 'El ciclo de los Sabbats y la práctica estacional de cada momento del año.' },
  '/meditacion': { titulo: 'Meditación del día', descripcion: 'Una meditación breve para centrarte hoy.' },
  '/afirmaciones': { titulo: 'Afirmaciones del día', descripcion: 'Afirmaciones positivas para empezar o cerrar tu día.' },
  '/cristales': { titulo: 'Cristales y su simbolismo', descripcion: 'Explora el simbolismo de los cristales y cómo se usan en la tradición.' },
  '/color': { titulo: 'Oráculo del color', descripcion: 'Qué color te acompaña hoy y qué simboliza.' },
  '/elementos': { titulo: 'Oráculo de los elementos', descripcion: 'Tierra, agua, aire y fuego: el elemento que te acompaña hoy.' },
  '/calendario-astral': { titulo: 'Calendario astral', descripcion: 'Fases de la luna, retrogradaciones, eclipses y cambios de signo del Sol de cada año, calculados con precisión astronómica.' },
  '/mercurio-retrogrado': { titulo: '¿Está Mercurio retrógrado hoy?', descripcion: 'Descubre si Mercurio está retrógrado hoy, cuándo empieza y termina cada periodo y qué es en realidad.' },
  '/legal': { titulo: 'Términos, privacidad y cookies', descripcion: 'Condiciones de uso, política de privacidad y cookies de Semitua.' },
  '/disclaimer': { titulo: 'Aviso importante', descripcion: 'Semitua es una herramienta de entretenimiento y reflexión personal, no de asesoramiento.' },
}

// Rutas que no deben indexarse ni compartirse con un título propio
const PRIVADAS = new Set(['/admin', '/perfil', '/historial', '/panel-experto', '/auth', '/auth/callback', '/onboarding'])

function normalizar(ruta: string): string {
  return ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta
}

export function seoDeRuta(ruta: string): { titulo: string; descripcion: string; indexable: boolean; canonica: string } {
  const r = normalizar(ruta)
  const pagina = PAGINAS[r]
  return {
    titulo: pagina ? `${t(pagina.titulo)} · ${NOMBRE_SITIO}` : t(TITULO_POR_DEFECTO),
    descripcion: t(pagina?.descripcion ?? DESCRIPCION_POR_DEFECTO),
    indexable: !PRIVADAS.has(r),
    canonica: `${DOMINIO}${r === '/' ? '/' : r}`,
  }
}

function ponerMeta(selector: string, crear: () => HTMLElement, atributo: string, valor: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) { el = crear(); document.head.appendChild(el) }
  el.setAttribute(atributo, valor)
}

/** Aplica título, descripción, canónica y robots de la ruta actual al documento. */
export function aplicarSeo(ruta: string): void {
  if (typeof document === 'undefined') return
  const seo = seoDeRuta(ruta)
  document.title = seo.titulo
  ponerMeta('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', seo.descripcion)
  ponerMeta('meta[property="og:title"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:title'); return m }, 'content', seo.titulo)
  ponerMeta('meta[property="og:description"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:description'); return m }, 'content', seo.descripcion)
  ponerMeta('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m }, 'content', seo.canonica)
  ponerMeta('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', seo.canonica)
  ponerMeta('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }), 'content', seo.indexable ? 'index, follow' : 'noindex, nofollow')
}
