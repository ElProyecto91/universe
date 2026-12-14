// src/lib/seo.ts
// ============================================================
// Semitua — Título y descripción por ruta
//
// La app es de una sola página: sin esto todas las rutas compartirían el título de la portada.
// Solo se nombran las páginas abiertas a todo el mundo; el resto usa el título por defecto.
// ============================================================

import { t, traducir } from '../i18n/motor'
import { DESCRIPCION_POR_DEFECTO, DOMINIO, NOMBRE_SITIO, PAGINAS, PRIVADAS, TITULO_POR_DEFECTO, type Pagina } from './seoPaginas'

export { DESCRIPCION_POR_DEFECTO, DOMINIO, NOMBRE_SITIO, TITULO_POR_DEFECTO }

// Páginas con ruta variable (p. ej. /enciclopedia/runas/fehu): la propia página dice cómo se llama al abrirse.
const DINAMICAS = new Map<string, Pagina & { indexable?: boolean }>()

export function registrarSeo(ruta: string, pagina: Pagina & { indexable?: boolean }): void {
  DINAMICAS.set(normalizar(ruta), pagina)
}

function normalizar(ruta: string): string {
  return ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta
}

export function seoDeRuta(ruta: string): { titulo: string; descripcion: string; indexable: boolean; canonica: string } {
  const r = normalizar(ruta)
  const pagina = PAGINAS[r] ?? DINAMICAS.get(r)
  const vars = pagina?.vars?.map(traducir)
  return {
    titulo: pagina ? `${t(pagina.titulo, vars)} · ${NOMBRE_SITIO}` : t(TITULO_POR_DEFECTO),
    descripcion: t(pagina?.descripcion ?? DESCRIPCION_POR_DEFECTO, vars),
    indexable: !PRIVADAS.has(r) && DINAMICAS.get(r)?.indexable !== false,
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
