// src/lib/azar.ts
// Entero al azar sin sesgo, con el generador del navegador (o de Node) si existe.
// Módulo mínimo (sin datos) para que cualquier página pueda sortear sin cargar otro módulo grande.

/** Entero al azar en [0, n) sin sesgo de módulo. */
export function enteroAlAzar(n: number): number {
  const c = (globalThis as { crypto?: Crypto }).crypto
  if (!c?.getRandomValues) return Math.floor(Math.random() * n)
  const tope = Math.floor(0x100000000 / n) * n
  const buf = new Uint32Array(1)
  do { c.getRandomValues(buf) } while (buf[0] >= tope)
  return buf[0] % n
}
