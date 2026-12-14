// src/lib/posicionesPlanetas.ts
// ============================================================
// Semitua — Posiciones planetarias de un instante (signo, grado y si va retrógrado), con efemérides reales
// (src/lib/efemerides.ts, astronomy-engine). La usa la página de Tránsitos.
// Antes eran fórmulas simplificadas que fallaban el signo de Mercurio y Venus en ~88 % de las fechas y el
// de Marte en ~72 %.
// ============================================================

import { esRetrogrado, normalizar, posiciones, type Cuerpo } from './efemerides'

const SIGNOS = ['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis']
const SIGNOS_EMOJI = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓']

function gradosASigno(grados: number): { signo: string; emoji: string; grado: number } {
  const g = normalizar(grados)
  const idx = Math.floor(g / 30)
  return { signo: SIGNOS[idx], emoji: SIGNOS_EMOJI[idx], grado: Math.floor(g % 30) }
}

export interface PlanetaInfo {
  nombre: string
  emoji: string
  signo: string
  signoEmoji: string
  grado: number
  retrogrado: boolean
  keywords: string
}

const PLANETAS: { nombre: Cuerpo; emoji: string; keywords: string }[] = [
  { nombre: 'Sol',      emoji: '☀️', keywords: 'Identidad · Propósito · Vitalidad' },
  { nombre: 'Luna',     emoji: '🌙', keywords: 'Emociones · Intuición · Ciclos' },
  { nombre: 'Mercurio', emoji: '☿',  keywords: 'Comunicación · Mente · Viajes' },
  { nombre: 'Venus',    emoji: '♀',  keywords: 'Amor · Belleza · Valores' },
  { nombre: 'Marte',    emoji: '♂',  keywords: 'Acción · Deseo · Energía' },
  { nombre: 'Júpiter',  emoji: '♃',  keywords: 'Expansión · Abundancia · Sabiduría' },
  { nombre: 'Saturno',  emoji: '♄',  keywords: 'Estructura · Karma · Responsabilidad' },
  { nombre: 'Urano',    emoji: '♅',  keywords: 'Revolución · Cambio · Originalidad' },
  { nombre: 'Neptuno',  emoji: '♆',  keywords: 'Espiritualidad · Ilusión · Compasión' },
  { nombre: 'Plutón',   emoji: '♇',  keywords: 'Transformación · Poder · Renacimiento' },
]

export function calcularTransitos(fecha: Date): PlanetaInfo[] {
  const pos = posiciones(fecha)
  return PLANETAS.map(p => {
    const s = gradosASigno(pos[p.nombre])
    return {
      nombre: p.nombre,
      emoji: p.emoji,
      signo: s.signo,
      signoEmoji: s.emoji,
      grado: s.grado,
      retrogrado: esRetrogrado(p.nombre, fecha),
      keywords: p.keywords,
    }
  })
}

