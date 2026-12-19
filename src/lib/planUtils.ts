// src/lib/planUtils.ts
// ============================================================
// Semitua — Configuración única de planes, cupos y acceso a herramientas
//
// Este archivo es la ÚNICA fuente de verdad en el navegador:
//  · useUserPlan lee de aquí los cupos que enseña en pantalla.
//  · <PuertaPlan> (en App.tsx) lee de aquí qué rutas exigen Premium.
//  · Las páginas con una puerta parcial (tiradas de Tarot/Runas) usan bloqueaPlan().
//
// El cupo REAL lo aplica la Edge Function `gemini` (supabase/functions/gemini/index.ts),
// que tiene los mismos números como techo. Si cambias un límite, cámbialo en los dos sitios.
// ============================================================

// Interruptor de cobro. Mientras no exista una forma de pagar (Stripe), poner Premium como
// puerta dejaría sin uso ~75 % de las herramientas para todo el mundo y sin ningún camino
// para desbloquearlas. Con false, las herramientas «Premium» están abiertas a quien tenga
// cuenta, dentro de su cupo diario, y lo único que Premium cambia es el cupo.
// Cuando el cobro funcione: ponerlo en true. Las rutas de RUTAS_PREMIUM pasan a exigir plan.
export const PAGOS_ACTIVOS = false

// Interruptor de las consultas de pago con expertos (chat, llamada, email, regalos).
// Necesita cobro (Stripe) y una sala de sesión en directo, y ninguna de las dos existe todavía:
// la ruta /sesion/:id a la que redirigía «Consultar ahora» nunca se construyó. Con false, el
// perfil del experto se puede ver, pero en vez de reservar ofrece «avísame cuando abran».
export const EXPERTOS_ACTIVOS = false

// Cupos de consultas con IA (los mismos techos que tiene la Edge Function)
export const LIMITES = {
  invitado: { porDia: 6, porHora: 3 },
  free: { porDia: 10, porHora: 6 },
  premium: { porDia: 200, porHora: 40 },
} as const

// Rutas que exigen Premium cuando PAGOS_ACTIVOS es true (lecturas largas, no cacheables o
// avanzadas). Las rutas que no están aquí son gratuitas: horóscopo, carta del día,
// astro diario, afirmaciones, meditación, luna, rueda del año, numerología universal, año
// personal, horóscopo celta, biorritmos, color, elementos, cristales y el contenido estático.
// Tarot y Runas son parciales: la herramienta es gratis y solo las tiradas largas son
// Premium (ver ACCESO_PARCIAL y bloqueaPlan).
export const RUTAS_PREMIUM: ReadonlySet<string> = new Set([
  '/tarot78',
  '/carta-natal',
  '/transitos',
  '/compatibilidad',
  '/bazi',
  '/zi-wei',
  '/tzolkin',
  '/iching',
  '/scrying',
  '/mirror',
  '/geomancia',
  '/guia',
  '/oracle-mix',
  '/pagan',
  '/chakras',
  '/animales',
  '/plantas',
  '/suenos',
  '/manifestacion',
  '/vision-board',
  '/rueda-vida',
  '/palmisteria',
  '/numerologia',
  '/numerologia-nombre',
  '/arquetipo',
  '/rituales',
  '/ogham',
  '/omikuji',
  '/presagios',
  '/sincronicidad',
  '/tibetan-mo',
  '/litomancia',
  '/bibliomancia',
  '/dados',
  '/monedas',
  '/ifa',
  '/feng-shui',
])

// Funcionalidad parcial gratuita
// Tarot: 1 carta gratis, 3 y 5 cartas Premium · Runas: 1 runa gratis, 3 y 5 Premium
export const ACCESO_PARCIAL = {
  tarot: { free: ['una'], premium: ['tres', 'relacion', 'profunda'] },
  runas: { free: ['una'], premium: ['tres', 'cinco'] },
} as const

function normalizar(ruta: string): string {
  const limpia = ruta.split('?')[0].split('#')[0]
  return limpia.length > 1 ? limpia.replace(/\/+$/, '') : limpia
}

/** ¿Esta ruta exige hoy un plan Premium? (false mientras PAGOS_ACTIVOS sea false) */
export function rutaExigePremium(ruta: string): boolean {
  return PAGOS_ACTIVOS && RUTAS_PREMIUM.has(normalizar(ruta))
}

/** ¿Hay que mostrar el muro de pago a este usuario en una puerta parcial? */
export function bloqueaPlan(esPremium: boolean): boolean {
  return PAGOS_ACTIVOS && !esPremium
}

export function limiteDiario(esPremium: boolean): number {
  return esPremium ? LIMITES.premium.porDia : LIMITES.free.porDia
}
