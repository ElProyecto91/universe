// src/lib/rezados.ts
// ============================================================
// Semitua — Rezados canarios
// Rezados y santiguados de la tradición oral de Canarias, agrupados por lo que se pedía con ellos. Solo están las palabras del rezado:
// las «curas» y remedios que las fuentes describen junto a ellas NO se publican (alguno es peligroso). Es patrimonio y fe popular, NO medicina.
// Los textos viven en rezados-textos.json a propósito: no se traducen (se rezan en su español) y así el extractor de traducciones no los toca.
// Sin IA y sin red. Módulo puro (sin React): lo prueba Node y lo lee scripts/prerender-seo.mjs.
// ============================================================

import datos from './rezados-textos.json'

export const RUTA_REZADOS = '/rezados-canarios'

export const GRUPOS = [
  { id: 'malhecho', nombre: 'Contra cualquier malhecho' },
  { id: 'mal-de-ojo', nombre: 'Para el mal de ojo' },
  { id: 'aire', nombre: 'Para el aire y la erisipela' },
  { id: 'sol', nombre: 'Para sacar el sol de la cabeza' },
  { id: 'pomo', nombre: 'Para el pomo, el empacho y el estómago' },
  { id: 'dolores', nombre: 'Para dolores, fiebre, pasmo y susto' },
  { id: 'piel', nombre: 'Para el lamparón y los males de la piel' },
  { id: 'garganta', nombre: 'Para la garganta, los ahogos y las heridas' },
  { id: 'carne', nombre: 'Para la carne abierta y las quebradas' },
  { id: 'bendicion', nombre: 'De protección y bendición' },
] as const
export type GrupoId = (typeof GRUPOS)[number]['id']

export const ISLAS = ['Lanzarote', 'Tenerife'] as const
export type Isla = (typeof ISLAS)[number]

/** Lo que se reza o se repite al terminar (solo oraciones, nunca curas) */
export const DESPUES: Record<string, string> = {
  'un-credo': 'Al terminar se reza un Credo.',
  'tres-credos': 'Al terminar se rezan tres Credos.',
  'uno-o-tres-credos': 'Al terminar se rezan uno o tres Credos.',
  avemaria: 'Al terminar se reza un Ave María.',
  'avemarias-credo': 'Al terminar se rezan tres Ave Marías y un Credo.',
  salve: 'Al terminar se reza una Salve.',
  'salve-credo': 'Se empieza con una Salve y se termina con un Credo.',
  'credo-padrenuestros': 'Se repite varias veces y se termina con un Credo y tres Padrenuestros.',
  'tres-veces': 'Se repite tres veces.',
  'tres-veces-credo': 'Se repite tres veces, con un Credo cada vez.',
  'tres-veces-salve': 'Al terminar se rezan tres veces una Salve, un Ave María y un Gloria.',
  'tres-veces-tres-dias': 'Se reza tres veces, durante tres días.',
  'credos-tres-dias': 'Al terminar se rezan tres Credos en tres días.',
  'credo-tres-veces': 'Al terminar se reza el Credo y se repite tres veces.',
  'padrenuestro-tres-dias': 'Al terminar se reza un Padrenuestro; se hace tres veces al día, durante tres días.',
}

/** De dónde sale un rezado concreto, cuando la fuente lo precisa */
export const NOTAS: Record<string, string> = {
  'san-luis-beltran': 'Conocido como rezado de San Luis Beltrán; recogido por Jiménez Sánchez en 1955.',
  rambla: 'Recogido en San Juan de la Rambla.',
  guimar: 'Recogido en Güímar.',
  erisipela: 'Este es para la erisipela.',
  empacho: 'Este es para el empacho.',
  susto: 'Este es para el susto.',
  'carne-dialogo': 'La santiguadora pregunta y el enfermo responde.',
}

export interface Fuente { id: string; texto: string; url: string }
export const FUENTES: readonly Fuente[] = [
  {
    id: 'cancionero',
    texto: 'Jesús M.ª Godoy Pérez, «Curandería y cancionero lanzaroteños» (1986), según la web Historia de Haría, de Óscar Torres Perdomo y Jesús Perdomo Ramírez.',
    url: 'https://historiadeharia.com/TRADICION/Rezados/index.htm',
  },
  {
    id: 'haria',
    texto: 'Web Historia de Haría, sección «Rezados y santiguados», de Óscar Torres Perdomo y Jesús Perdomo Ramírez.',
    url: 'https://historiadeharia.com/TRADICION/Rezados/index.htm',
  },
  {
    id: 'casariego',
    texto: 'Carlos P. Casariego Ramírez y Conrado Rodríguez Martín, «Visión sinóptica de la actual medicina popular canaria» (Museos de Tenerife, 1998).',
    url: 'https://www.museosdetenerife.org/assets/downloads/publication-c4793dc528.pdf',
  },
]

export interface Rezado {
  id: string
  grupo: GrupoId
  isla: Isla
  fuente: string
  /** Las palabras del rezado, en su español: no se traducen */
  texto: string
  despues?: string
  nota?: string
}

export const REZADOS = datos as readonly Rezado[]

export const TEXTO_AVISO =
  'Rezados de la tradición oral de Canarias, tal como se recogieron. Son patrimonio y fe popular, no medicina: ante una enfermedad o un dolor, acude a un profesional sanitario.'

const quitarTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Primeras palabras del rezado, para reconocerlo en la lista */
export function comienzo(r: Rezado, largo = 60): string {
  if (r.texto.length <= largo) return r.texto
  const corte = r.texto.slice(0, largo)
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[,;:.]+$/, '')}…`
}

/** Busca en las palabras del rezado y en el nombre del grupo; `textos` busca también el grupo en el idioma elegido */
export function buscar(consulta: string, isla: Isla | null = null, textos?: (clave: string) => string): Rezado[] {
  const q = quitarTildes(consulta.trim())
  const base = isla ? REZADOS.filter(r => r.isla === isla) : [...REZADOS]
  if (!q) return base
  const tr = textos ?? ((x: string) => x)
  return base.filter(r => {
    const g = GRUPOS.find(x => x.id === r.grupo)!.nombre
    return [r.texto, g, tr(g)].some(c => quitarTildes(c).includes(q))
  })
}

/** Los rezados agrupados en el orden de GRUPOS, sin grupos vacíos */
export function agrupados(lista: readonly Rezado[]) {
  return GRUPOS.map(g => ({ ...g, rezados: lista.filter(r => r.grupo === g.id) })).filter(g => g.rezados.length > 0)
}
