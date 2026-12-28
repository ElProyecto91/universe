// src/pages/admin/etiquetas.ts
// ============================================================
// Semitua — Panel de administración: cómo se nombran las cifras de audiencia
//
// Funciones puras (sin React ni Supabase) para poder probarlas desde Node: convierten los códigos que guarda la
// analítica (`compartir|imagen`, `fallo_ia|limite_dia`, `/hoy`…) en frases que se entienden en el panel.
// El panel está solo en español (ver CLAUDE.md, «Fuera de alcance»).
// ============================================================

const ACCIONES: Record<string, string> = {
  'instalacion_pwa|aviso_mostrado': 'Aviso de instalar la app mostrado',
  'instalacion_pwa|aceptada': 'Instalación aceptada en el aviso',
  'instalacion_pwa|rechazada': 'Instalación rechazada en el aviso',
  'instalacion_pwa|cerrada': 'Aviso de instalar cerrado sin elegir',
  'instalacion_pwa|instalada': 'App instalada',
  'compartir|imagen': 'Compartió una lectura como imagen',
  'compartir|texto': 'Compartió una lectura como texto',
  'compartir|descarga': 'Descargó la imagen de una lectura',
  'compartir|enlace': 'Copió el enlace de la web',
  'escucha_voz|': 'Escuchó una lectura en voz alta',
  'registro_enviado|email': 'Empezó a crear cuenta con email',
  'registro_enviado|google': 'Empezó a entrar con Google',
  'sesion_iniciada|email': 'Inició sesión con email',
  'sesion_iniciada|google': 'Inició sesión con Google',
  'lista_espera|monthly': 'Lista de espera: plan mensual',
  'lista_espera|yearly': 'Lista de espera: plan anual',
  'lista_espera|expertos': 'Lista de espera: consultas con expertos',
  'push_activado|': 'Activó el recordatorio diario',
  'lilith_calculada|con_hora': 'Calculó su Lilith con hora de nacimiento',
  'lilith_calculada|sin_hora': 'Calculó su Lilith sin hora de nacimiento',
  'agrupar_regiones|': 'Pulsó «Regiones» en Explorar Tradiciones',
}

/** Frase para una acción medida. Si no se conoce, enseña el código tal cual para que nada quede oculto. */
export function etiquetaAccion(evento: string, detalle: string): string {
  return ACCIONES[`${evento}|${detalle}`] ?? (detalle ? `${evento} · ${detalle}` : evento)
}

/** Acciones que se agrupan fuera de «Acciones» porque tienen su propia tarjeta (fallos de la IA). */
export const EVENTOS_DE_LA_IA = new Set(['fallo_ia'])

const FALLOS_IA: Record<string, string> = {
  limite_invitado: 'Visita sin cuenta: máximo alcanzado',
  limite_dia: 'Cupo diario del plan agotado',
  limite_hora: 'Demasiadas seguidas (límite por hora)',
  presupuesto: 'Presupuesto global agotado',
  pausado: 'IA pausada con el interruptor',
  ia_ocupada: 'Gemini saturado',
  ia: 'Gemini o la función no respondieron',
  sin_texto: 'Gemini no devolvió texto',
  peticion: 'Petición no válida',
  no_autorizado: 'Sesión o clave no válidas',
  interno: 'Fallo interno de la función',
  red: 'Sin conexión o tiempo agotado',
  desconocido: 'Motivo desconocido',
}

export function etiquetaFalloIA(codigo: string): string {
  return FALLOS_IA[codigo] ?? codigo
}

/** Un fallo de cupo no es una avería: es el límite haciendo su trabajo. */
export function esFalloDeCupo(codigo: string): boolean {
  return ['limite_invitado', 'limite_dia', 'limite_hora', 'presupuesto', 'pausado'].includes(codigo)
}

/** `/` → «Portada»; el resto se enseña como está. */
export function etiquetaRuta(ruta: string): string {
  return ruta === '/' ? 'Portada ( / )' : ruta
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
/** 0 = domingo, igual que `Date.getDay()` (es lo que guarda la analítica). */
export function etiquetaDia(n: number): string {
  return DIAS[n] ?? String(n)
}

/** Segundos → «45 s», «3 min 05 s». */
export function formatearSegundos(s: number): string {
  if (!Number.isFinite(s) || s <= 0) return '—'
  const total = Math.round(s)
  if (total < 60) return `${total} s`
  const m = Math.floor(total / 60)
  const r = total % 60
  return `${m} min ${String(r).padStart(2, '0')} s`
}

/** Porcentaje entero; 0 si no hay nada con lo que comparar. */
export function pct(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0
}

/**
 * Aviso sobre cuánto pesan las cifras: con pocas visitas son anécdotas, no tendencias.
 * Devuelve null cuando hay muestra suficiente.
 */
export function avisoDeMuestra(sesiones30d: number): string | null {
  if (sesiones30d === 0) return 'Ninguna visita en 30 días (sin contar tu cuenta). Los gráficos estarán vacíos hasta que alguien entre y acepte la analítica.'
  if (sesiones30d < 30) return `Solo ${sesiones30d} ${sesiones30d === 1 ? 'visita' : 'visitas'} en 30 días: son anécdotas, no tendencias. No saques conclusiones de los porcentajes.`
  return null
}

export interface VistaPagina { ruta: string; sesion: string; fecha: string }
export interface DiaConsultas { dia: string; tradiciones: { nombre: string; sesiones: number }[] }

/**
 * Qué herramientas se abrieron cada día (fecha local de quien mira el panel), el más reciente primero. Cada visita
 * cuenta una vez por herramienta y día. Las fichas (`/simbolos/serpiente`) suman en su herramienta y las pantallas que
 * no son una herramienta (portada, perfil…) se quedan fuera. No sale quién es nadie.
 */
export function consultasPorDia(vistas: readonly VistaPagina[], herramientas: readonly { nombre: string; ruta: string }[]): DiaConsultas[] {
  const porRuta = new Map(herramientas.map(h => [h.ruta, h.nombre]))
  const dias = new Map<string, Map<string, Set<string>>>()
  for (const v of vistas) {
    const cuando = new Date(v.fecha)
    // Las páginas de cada región de los rezados suman en su herramienta, que conserva la ruta antigua
    const partes = v.ruta.replace(/^\/rezados\//, '/rezados-canarios/').split('/')
    let nombre: string | undefined
    for (let n = partes.length; n > 1 && !nombre; n--) nombre = porRuta.get(partes.slice(0, n).join('/'))
    if (!nombre || Number.isNaN(cuando.getTime())) continue
    const dia = [cuando.getFullYear(), cuando.getMonth() + 1, cuando.getDate()].map(x => String(x).padStart(2, '0')).join('-')
    const delDia = dias.get(dia) ?? new Map<string, Set<string>>()
    dias.set(dia, delDia)
    delDia.set(nombre, (delDia.get(nombre) ?? new Set<string>()).add(v.sesion))
  }
  return [...dias.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dia, m]) => ({
      dia,
      tradiciones: [...m.entries()]
        .map(([nombre, s]) => ({ nombre, sesiones: s.size }))
        .sort((a, b) => b.sesiones - a.sesiones || a.nombre.localeCompare(b.nombre)),
    }))
}
