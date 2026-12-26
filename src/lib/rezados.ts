// src/lib/rezados.ts
// ============================================================
// Semitua — Rezados canarios
// Rezados y santiguados de la tradición oral de Canarias, agrupados por lo que se pedía con ellos. Solo están las palabras del rezado:
// las «curas» y remedios que las fuentes describen junto a ellas NO se publican (alguno es peligroso). Es patrimonio y fe popular, NO medicina.
// Los textos viven en rezados-textos.json a propósito: no se traducen (se rezan en su español) y así el extractor de traducciones no los toca.
// La pantalla no muestra la isla ni la fuente de cada rezado. La procedencia queda anotada en el campo `fuente` de cada uno:
//   cancionero → J. M.ª Godoy Pérez, «Curandería y cancionero lanzaroteños» (1986), vía historiadeharia.com/TRADICION/Rezados
//   haria      → historiadeharia.com/TRADICION/Rezados (Ó. Torres Perdomo y J. Perdomo Ramírez)
//   casariego  → C. P. Casariego Ramírez y C. Rodríguez Martín, «Visión sinóptica de la actual medicina popular canaria» (1998)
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

/** Para qué se rezaba cada uno, según el rótulo o la explicación de su fuente: no se inventa ninguno */
export const USOS: Record<string, string> = {
  malhecho: 'Se rezaba contra cualquier mal o «malhecho», en personas y animales.',
  'ojo-personas-animales': 'Se rezaba contra el mal de ojo, en personas y animales.',
  ojo: 'Se rezaba contra el mal de ojo.',
  'ojo-y-males': 'Se rezaba contra el mal de ojo, los aires y cualquier otro mal.',
  'ojo-y-aire': 'Se rezaba contra el mal de ojo y el «mal de aire», en personas, animales y plantas; tres, cinco o nueve veces.',
  'aire-erisipela': 'Se rezaba contra el «aire» y la erisipela.',
  aire: 'Se rezaba contra el «aire» o «malaire».',
  erisipela: 'Se rezaba contra la erisipela, una infección de la piel.',
  sol: 'Se rezaba para «sacar el sol» de la cabeza, contra la insolación.',
  'pomo-hombre': 'Se rezaba a los hombres contra el mal del pomo.',
  'pomo-mujer': 'Se rezaba a las mujeres contra el mal del pomo.',
  pomo: 'Se rezaba contra el mal del «pomo» o «la madre» fuera de su sitio.',
  estomago: 'Se rezaba contra los males de estómago y de vientre.',
  dano: 'Se rezaba contra el «mal de daño», el que se notaba en la barriga.',
  empacho: 'Se rezaba contra el empacho.',
  dolores: 'Se rezaba contra los dolores, golpes y quebrantos.',
  fiebre: 'Se rezaba contra la fiebre o calentura.',
  pasmo: 'Se rezaba contra el pasmo y la pulmonía.',
  susto: 'Se rezaba contra el susto.',
  lamparon: 'Se rezaba contra el lamparón, un bulto o llaga del cuello.',
  sosano: 'Se rezaba contra el sosaño.',
  escrofulas: 'Se rezaba contra las escrófulas, el «fuego salvaje» y las fístulas, y para «purificar la sangre».',
  garganta: 'Se rezaba contra los males de garganta y de oídos.',
  agobios: 'Se rezaba contra los agobios, el asma y los ahogos.',
  heridas: 'Se rezaba contra las heridas emponzoñadas y las de los animales.',
  quebradas: 'Se rezaba contra las quebradas y la carne abierta.',
  carne: 'Se rezaba contra la carne abierta.',
  bendito: 'Santiguado «El Bendito» u oración de San José y María: se rezaba contra cualquier mal.',
  sagrado: 'Oración del Sagrado Corazón de Jesús: se rezaba contra cualquier enfermedad o herida.',
  desconjuracion: 'Desconjuración: se rezaba para quitar un mal, y también el sol de la cabeza.',
}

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

/** Aclaración sobre un rezado concreto */
export const NOTAS: Record<string, string> = {
  'san-luis-beltran': 'Conocido como rezado de San Luis Beltrán.',
  'carne-dialogo': 'La santiguadora pregunta y el enfermo responde.',
}

export interface Rezado {
  id: string
  grupo: GrupoId
  isla: 'Lanzarote' | 'Tenerife'
  fuente: string
  /** Clave de USOS */
  para: string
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

/** Busca en las palabras del rezado, en el nombre del grupo y en para qué se rezaba; `textos` busca los dos últimos en el idioma elegido */
export function buscar(consulta: string, textos?: (clave: string) => string): Rezado[] {
  const q = quitarTildes(consulta.trim())
  if (!q) return [...REZADOS]
  const tr = textos ?? ((x: string) => x)
  return REZADOS.filter(r => {
    const g = GRUPOS.find(x => x.id === r.grupo)!.nombre
    const uso = USOS[r.para]
    return [r.texto, g, tr(g), uso, tr(uso)].some(c => quitarTildes(c).includes(q))
  })
}

/** Los rezados agrupados en el orden de GRUPOS, sin grupos vacíos */
export function agrupados(lista: readonly Rezado[]) {
  return GRUPOS.map(g => ({ ...g, rezados: lista.filter(r => r.grupo === g.id) })).filter(g => g.rezados.length > 0)
}
