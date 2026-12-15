// src/lib/sonidoRespiracion.ts
// ============================================================
// Semitua — Sonido de la respiración guiada
// Unas notas suaves, sintetizadas en el navegador con Web Audio (sin archivos de audio, sin red y sin derechos de nadie), que
// avisan de cada cambio de fase: una nota que sube al inhalar, otra más baja al exhalar y una muy suave al mantener o hacer
// pausa. El audio solo se crea cuando la persona pulsa «Comenzar» (los navegadores no dejan sonar antes). Si el navegador no
// tiene Web Audio, todo sigue funcionando sin sonido.
// ============================================================

import type { TipoFase } from './respiracion'

type ContextoAudio = AudioContext

interface Nota { frecuencia: number; volumen: number; duracion: number }

/** Una nota por tipo de fase (frecuencias de una escala pentatónica: nunca suenan mal juntas) */
const NOTAS: Record<TipoFase, Nota | null> = {
  inhalar: { frecuencia: 392.0, volumen: 0.16, duracion: 2.4 }, // sol
  exhalar: { frecuencia: 293.66, volumen: 0.16, duracion: 3.2 }, // re
  mantener: { frecuencia: 523.25, volumen: 0.07, duracion: 1.4 }, // do
  pausar: { frecuencia: 329.63, volumen: 0.07, duracion: 1.4 }, // mi
  libre: null,
}

export interface Sonido {
  /** Suena la nota de una fase */
  fase(tipo: TipoFase): void
  /** El final de la sesión: dos notas */
  final(): void
  cerrar(): void
}

function crearContexto(): ContextoAudio | null {
  try {
    const Clase = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    return Clase ? new Clase() : null
  } catch {
    return null
  }
}

/** Crea el sonido. Hay que llamarlo desde un gesto de la persona (un toque en «Comenzar»). Devuelve null si no se puede. */
export function crearSonido(): Sonido | null {
  const ctx = crearContexto()
  if (!ctx) return null
  void ctx.resume?.().catch(() => undefined)

  const nota = (frecuencia: number, volumen: number, duracion: number, retraso = 0) => {
    try {
      const t0 = ctx.currentTime + retraso
      const salida = ctx.createGain()
      salida.gain.setValueAtTime(0.0001, t0)
      salida.gain.exponentialRampToValueAtTime(volumen, t0 + 0.06)
      salida.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion)
      salida.connect(ctx.destination)
      // La nota y un armónico más suave, como un cuenco
      for (const [factor, peso] of [[1, 1], [2.01, 0.25]] as const) {
        const osc = ctx.createOscillator()
        const ganancia = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = frecuencia * factor
        ganancia.gain.value = peso
        osc.connect(ganancia).connect(salida)
        osc.start(t0)
        osc.stop(t0 + duracion + 0.05)
      }
    } catch { /* sin sonido: no pasa nada */ }
  }

  return {
    fase(tipo) {
      const n = NOTAS[tipo]
      if (n) nota(n.frecuencia, n.volumen, n.duracion)
    },
    final() {
      nota(523.25, 0.14, 2.6)
      nota(659.25, 0.12, 3.2, 0.35)
    },
    cerrar() {
      try { void ctx.close() } catch { /* ya estaba cerrado */ }
    },
  }
}
