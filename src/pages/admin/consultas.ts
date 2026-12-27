// src/pages/admin/consultas.ts
// ============================================================
// Semitua — Panel de administración: consultas a Supabase
//
// Toda lectura y escritura del panel pasa por aquí. Reglas que se cumplen en cada función:
//   · Si Supabase devuelve `error`, se lanza (ver nucleo.ts): nada falla en silencio.
//   · Las escrituras piden `.select()` y comprueban las filas: con RLS, un update bloqueado
//     responde sin error y con 0 filas.
//   · Los nombres de columnas son los reales de las vistas (ver 20261106000000_baseline_schema.sql).
//     El panel anterior leía `total`, `hora` y `total` de vistas que devuelven `total_usos`,
//     `hora_dia` y `total_eventos`, y por eso dos tarjetas nunca mostraron datos.
//
// La seguridad real son las políticas RLS (tabla admin_users); comprobarAcceso() solo decide
// qué pantalla se enseña.
// ============================================================

import { supabase } from '../../lib/supabase'
import { comprobar, comprobarConteo, ErrorAdmin, haceDias, hoyUTC } from './nucleo'

// ── Acceso ──────────────────────────────────────────────────

export type EstadoAcceso = 'si' | 'no' | 'sin-sesion'

export async function comprobarAcceso(): Promise<{ estado: EstadoAcceso; userId: string | null }> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return { estado: 'sin-sesion', userId: null }

  // getUser() valida el token en el servidor; getSession() solo lo lee del almacenamiento local.
  const { data, error } = await supabase.auth.getUser()
  if (error) {
    const status = (error as { status?: number }).status
    if (error.name === 'AuthSessionMissingError' || status === 401 || status === 403) {
      return { estado: 'sin-sesion', userId: null }
    }
    throw new ErrorAdmin(error.message)
  }
  if (!data.user) return { estado: 'sin-sesion', userId: null }

  // La política admin_users_select deja leer solo la propia fila: existe si y solo si es admin.
  const fila = comprobar(await supabase.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle())
  return { estado: fila ? 'si' : 'no', userId: data.user.id }
}

// ── Resumen ─────────────────────────────────────────────────

export async function cargarPersonas() {
  const contar = () => supabase.from('profiles').select('*', { count: 'exact', head: true })
  const [total, premium, nuevas] = await Promise.all([
    contar(),
    contar().eq('plan', 'premium'),
    contar().gte('created_at', haceDias(7)),
  ])
  return { total: comprobarConteo(total), premium: comprobarConteo(premium), nuevas7d: comprobarConteo(nuevas) }
}

export interface ConfigIA {
  activo: boolean
  presupuesto_diario_usd: number
  presupuesto_mensual_usd: number
  limite_calls_hora_free: number | null
  limite_calls_dia_free: number | null
  limite_calls_hora_premium: number | null
  limite_calls_dia_premium: number | null
  updated_at: string | null
}

const numero = (v: unknown, defecto = 0) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : defecto
}
const numeroONulo = (v: unknown) => (v === null || v === undefined ? null : numero(v))

function aConfigIA(f: Record<string, unknown>): ConfigIA {
  return {
    activo: f.activo !== false,
    presupuesto_diario_usd: numero(f.presupuesto_diario_usd),
    presupuesto_mensual_usd: numero(f.presupuesto_mensual_usd),
    limite_calls_hora_free: numeroONulo(f.limite_calls_hora_free),
    limite_calls_dia_free: numeroONulo(f.limite_calls_dia_free),
    limite_calls_hora_premium: numeroONulo(f.limite_calls_hora_premium),
    limite_calls_dia_premium: numeroONulo(f.limite_calls_dia_premium),
    updated_at: (f.updated_at as string | null) ?? null,
  }
}

export async function cargarConfigIA(): Promise<ConfigIA> {
  const fila = comprobar(await supabase.from('ai_config').select('*').eq('id', 1).maybeSingle())
  if (!fila) throw new ErrorAdmin('No existe la fila de configuración de la IA (ai_config, id = 1).', 'SIN_FILA')
  return aConfigIA(fila as Record<string, unknown>)
}

/** Llamadas a Gemini y gasto. El día es UTC, igual que el contador del servidor. */
export async function cargarIAHoy() {
  const hoy = hoyUTC()
  // ai_usage lo escribe solo la Edge Function: no depende del consentimiento de analítica. Las
  // respuestas servidas desde la caché no llaman a Gemini y no aparecen. Los fallos con gasto
  // llevan el sufijo «/fallo» y no son consultas servidas.
  const [llamadas, gastoHoy, gastoMes, config] = await Promise.all([
    supabase.from('ai_usage').select('*', { count: 'exact', head: true }).gte('created_at', hoy).not('herramienta', 'like', '%/fallo'),
    supabase.from('ai_gasto_hoy').select('*').maybeSingle(),
    supabase.from('ai_gasto_mes').select('*').maybeSingle(),
    cargarConfigIA(),
  ])
  const hoyFila = comprobar(gastoHoy) as { gasto_usd_hoy?: unknown } | null
  const mesFila = comprobar(gastoMes) as { gasto_usd_mes?: unknown } | null
  return {
    llamadasHoy: comprobarConteo(llamadas),
    // Las vistas devuelven USD; sum() sin filas es null.
    gastoHoy: numero(hoyFila?.gasto_usd_hoy),
    gastoMes: numero(mesFila?.gasto_usd_mes),
    config,
  }
}

/**
 * Aciertos de caché de hoy. Se compara «lectura_cacheada» con «lectura_completada»: el panel
 * anterior contaba como fallo cualquier evento con desde_cache = false (aperturas de herramienta,
 * valoraciones, paywalls…) y el porcentaje salía muy por debajo del real.
 * Solo cuenta a quien aceptó la analítica.
 */
export async function cargarCacheHoy() {
  const hoy = hoyUTC()
  const contar = (evento: string) =>
    supabase.from('analytics_eventos').select('*', { count: 'exact', head: true }).eq('evento', evento).gte('created_at', hoy)
  const [cacheadas, completadas] = await Promise.all([contar('lectura_cacheada'), contar('lectura_completada')])
  return { cacheadas: comprobarConteo(cacheadas), completadas: comprobarConteo(completadas) }
}

// ── Analíticas ──────────────────────────────────────────────

export interface FilaRanking {
  herramienta: string
  total_usos: number
  usuarios_unicos: number
  pct_completadas: number | null
}

export async function cargarRanking(): Promise<FilaRanking[]> {
  const filas = comprobar(
    await supabase.from('v_herramientas_ranking').select('herramienta, total_usos, usuarios_unicos, pct_completadas').limit(15),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({
    herramienta: String(f.herramienta),
    total_usos: numero(f.total_usos),
    usuarios_unicos: numero(f.usuarios_unicos),
    pct_completadas: numeroONulo(f.pct_completadas),
  }))
}

export async function cargarUsoPorHora(): Promise<{ hora: number; total: number }[]> {
  const filas = comprobar(
    await supabase.from('v_uso_por_hora').select('hora_dia, total_eventos').order('hora_dia'),
  ) as Record<string, unknown>[] | null
  return (filas ?? [])
    .filter(f => f.hora_dia !== null && f.hora_dia !== undefined)
    .map(f => ({ hora: numero(f.hora_dia), total: numero(f.total_eventos) }))
}

export async function cargarUsuariosDiarios(): Promise<{ fecha: string; activos: number; nuevos: number }[]> {
  const filas = comprobar(
    await supabase.from('v_usuarios_diarios').select('fecha, usuarios_activos, usuarios_nuevos').order('fecha', { ascending: true }),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({ fecha: String(f.fecha), activos: numero(f.usuarios_activos), nuevos: numero(f.usuarios_nuevos) }))
}

export async function cargarSatisfaccion(): Promise<{ herramienta: string; positivas: number; negativas: number; pct: number }[]> {
  const filas = comprobar(
    await supabase.from('v_satisfaccion').select('herramienta, positivas, negativas, pct_positivas').limit(10),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({
    herramienta: String(f.herramienta),
    positivas: numero(f.positivas),
    negativas: numero(f.negativas),
    pct: numero(f.pct_positivas),
  }))
}

export async function cargarPaywalls(): Promise<{ herramienta: string; veces: number; usuarios: number }[]> {
  const filas = comprobar(
    await supabase.from('v_paywalls').select('herramienta, veces_bloqueado, usuarios_bloqueados').limit(10),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({
    herramienta: String(f.herramienta ?? 'Sin herramienta'),
    veces: numero(f.veces_bloqueado),
    usuarios: numero(f.usuarios_bloqueados),
  }))
}

export async function cargarDispositivos(): Promise<{ dispositivo: string; usuarios: number; pct: number }[]> {
  const filas = comprobar(
    await supabase.from('v_dispositivos').select('dispositivo, usuarios_unicos, pct'),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({ dispositivo: String(f.dispositivo), usuarios: numero(f.usuarios_unicos), pct: numero(f.pct) }))
}

export async function cargarModelos(): Promise<{ modelo: string; llamadas: number; tiempoMs: number | null }[]> {
  const filas = comprobar(
    await supabase.from('v_modelos_ia').select('modelo_ia, total_llamadas, tiempo_medio_ms'),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({ modelo: String(f.modelo_ia), llamadas: numero(f.total_llamadas), tiempoMs: numeroONulo(f.tiempo_medio_ms) }))
}

export async function cargarOrigenes(): Promise<{ origen: string; campana: string | null; sesiones: number; vuelven: number; lecturas: number }[]> {
  const filas = comprobar(
    await supabase.from('v_origenes').select('origen, campana, sesiones, sesiones_que_vuelven, lecturas').limit(12),
  ) as Record<string, unknown>[] | null
  return (filas ?? []).map(f => ({
    origen: String(f.origen),
    campana: f.campana ? String(f.campana) : null,
    sesiones: numero(f.sesiones),
    vuelven: numero(f.sesiones_que_vuelven),
    lecturas: numero(f.lecturas),
  }))
}

// ── Audiencia y acciones (migración 20261221000000_analytics_medicion) ─────────
// Todo se cuenta por SESIÓN (la mayoría de las visitas son anónimas y no tienen user_id), de los últimos
// 30 días y sin la cuenta administradora. Si la migración aún no está aplicada, cada tarjeta enseña
// «Aún no activado» (ver describirError).

type Fila = Record<string, unknown>
const filasDe = (r: { data: unknown; error: { message: string; code?: string } | null }): Fila[] => (comprobar(r as { data: Fila[] | null; error: { message: string; code?: string } | null }) ?? [])

export interface KpisSesiones {
  hoy: number; sietedias: number; treintadias: number
  vuelven: number; conLectura: number; conLimite: number
  conPaginas: number; unaPagina: number
  paginasPorSesion: number; segundosPorSesion: number
}

export async function cargarKpisSesiones(): Promise<KpisSesiones> {
  const f = comprobar(await supabase.from('v_kpis_sesiones').select('*').maybeSingle()) as Fila | null
  return {
    hoy: numero(f?.sesiones_hoy), sietedias: numero(f?.sesiones_7d), treintadias: numero(f?.sesiones_30d),
    vuelven: numero(f?.vuelven_30d), conLectura: numero(f?.con_lectura_30d), conLimite: numero(f?.con_limite_30d),
    conPaginas: numero(f?.con_paginas_30d), unaPagina: numero(f?.una_pagina_30d),
    paginasPorSesion: numero(f?.paginas_por_sesion), segundosPorSesion: numero(f?.segundos_por_sesion),
  }
}

export async function cargarSesionesDiarias(): Promise<{ fecha: string; valor: number; vuelven: number; conLectura: number }[]> {
  return filasDe(await supabase.from('v_sesiones_diarias').select('fecha, sesiones, vuelven, con_lectura').order('fecha'))
    .map(f => ({ fecha: String(f.fecha), valor: numero(f.sesiones), vuelven: numero(f.vuelven), conLectura: numero(f.con_lectura) }))
}

export async function cargarEtapasVisita(): Promise<{ etapa: string; sesiones: number }[]> {
  return filasDe(await supabase.from('v_etapas_visita').select('orden, etapa, sesiones').order('orden'))
    .map(f => ({ etapa: String(f.etapa), sesiones: numero(f.sesiones) }))
}

export async function cargarPaginas(): Promise<{ ruta: string; vistas: number; sesiones: number; segundos: number }[]> {
  return filasDe(await supabase.from('v_paginas').select('ruta, vistas, sesiones, segundos_medios').limit(15))
    .map(f => ({ ruta: String(f.ruta), vistas: numero(f.vistas), sesiones: numero(f.sesiones), segundos: numero(f.segundos_medios) }))
}

export async function cargarEntradas(): Promise<{ ruta: string; sesiones: number; siguen: number; conLectura: number }[]> {
  return filasDe(await supabase.from('v_entradas').select('ruta, sesiones, siguen, con_lectura').limit(10))
    .map(f => ({ ruta: String(f.ruta), sesiones: numero(f.sesiones), siguen: numero(f.siguen), conLectura: numero(f.con_lectura) }))
}

export async function cargarFlujoPaginas(): Promise<{ origen: string; destino: string; veces: number }[]> {
  return filasDe(await supabase.from('v_flujo_paginas').select('origen, destino, veces').limit(10))
    .map(f => ({ origen: String(f.origen), destino: String(f.destino), veces: numero(f.veces) }))
}

export async function cargarRetencionSesiones(): Promise<{ tramo: string; sesiones: number; conLectura: number }[]> {
  return filasDe(await supabase.from('v_retencion_sesiones').select('tramo, orden, sesiones, con_lectura').order('orden'))
    .map(f => ({ tramo: String(f.tramo), sesiones: numero(f.sesiones), conLectura: numero(f.con_lectura) }))
}

export type DimensionPerfil = 'idioma' | 'pais' | 'dispositivo' | 'navegador' | 'hora' | 'dia' | 'signo' | 'edad' | 'intencion'

export async function cargarPerfilVisitantes(): Promise<Record<DimensionPerfil, { valor: string; sesiones: number }[]>> {
  const vacio = (): Record<DimensionPerfil, { valor: string; sesiones: number }[]> =>
    ({ idioma: [], pais: [], dispositivo: [], navegador: [], hora: [], dia: [], signo: [], edad: [], intencion: [] })
  const salida = vacio()
  for (const f of filasDe(await supabase.from('v_perfil_visitantes').select('dimension, valor, sesiones'))) {
    const d = String(f.dimension) as DimensionPerfil
    if (salida[d]) salida[d].push({ valor: String(f.valor), sesiones: numero(f.sesiones) })
  }
  for (const d of Object.keys(salida) as DimensionPerfil[]) salida[d].sort((a, b) => b.sesiones - a.sesiones)
  return salida
}

/** Páginas abiertas en los últimos 30 días: solo ruta, visita y momento (ni cuenta ni contenido). */
export async function cargarVistasPagina(): Promise<{ ruta: string; sesion: string; fecha: string }[]> {
  const filas: { ruta: string; sesion: string; fecha: string }[] = []
  // Supabase devuelve como mucho 1000 filas por petición: se pide por páginas, con un tope
  for (let inicio = 0; inicio < 20_000; inicio += 1000) {
    const lote = filasDe(await supabase.from('v_eventos_30d').select('ruta, session_id, created_at')
      .eq('evento', 'pagina_vista').order('created_at', { ascending: false }).order('session_id').range(inicio, inicio + 999))
    filas.push(...lote.map(f => ({ ruta: String(f.ruta ?? ''), sesion: String(f.session_id), fecha: String(f.created_at) })))
    if (lote.length < 1000) break
  }
  return filas
}

export interface AccionMedida { evento: string; detalle: string; veces: number; sesiones: number }

export async function cargarAcciones(): Promise<AccionMedida[]> {
  return filasDe(await supabase.from('v_acciones').select('evento, detalle, veces, sesiones'))
    .map(f => ({ evento: String(f.evento), detalle: String(f.detalle ?? ''), veces: numero(f.veces), sesiones: numero(f.sesiones) }))
}

export interface HerramientaSesiones {
  herramienta: string; sesiones: number; aperturas: number; lecturasIA: number; lecturasCache: number
  limites: number; positivas: number; negativas: number
}

export async function cargarHerramientasSesiones(): Promise<HerramientaSesiones[]> {
  return filasDe(await supabase.from('v_herramientas_sesiones')
    .select('herramienta, sesiones, aperturas, lecturas_ia, lecturas_cache, limites, positivas, negativas').limit(15))
    .map(f => ({
      herramienta: String(f.herramienta), sesiones: numero(f.sesiones), aperturas: numero(f.aperturas),
      lecturasIA: numero(f.lecturas_ia), lecturasCache: numero(f.lecturas_cache), limites: numero(f.limites),
      positivas: numero(f.positivas), negativas: numero(f.negativas),
    }))
}

export async function cargarLatenciaIA(): Promise<{ modelo: string; llamadas: number; p50: number; p95: number }[]> {
  return filasDe(await supabase.from('v_latencia_ia').select('modelo_ia, llamadas, p50_ms, p95_ms'))
    .map(f => ({ modelo: String(f.modelo_ia), llamadas: numero(f.llamadas), p50: numero(f.p50_ms), p95: numero(f.p95_ms) }))
}

export interface ContadoresNegocio {
  registradas: number; registradas7d: number; registradas30d: number; premium: number
  listaEspera: number; listaEspera7d: number; listaEsperaPorPlan: Record<string, number>
  pushActivos: number; lecturasGuardadas30d: number; personasConHistorial: number
  horoscopoDiasCompletos7d: number; horoscopoUltimoDiaCompleto: string | null
  cacheIAFilas: number; iaLlamadas30d: number; iaFallos30d: number; iaCoste30d: number
}

export async function cargarContadoresNegocio(): Promise<ContadoresNegocio> {
  const f = comprobar(await supabase.rpc('admin_contadores')) as Fila | null
  const porPlan: Record<string, number> = {}
  const crudo = (f?.lista_espera_por_plan ?? {}) as Record<string, unknown>
  for (const [plan, n] of Object.entries(crudo)) porPlan[plan] = numero(n)
  return {
    registradas: numero(f?.registradas), registradas7d: numero(f?.registradas_7d), registradas30d: numero(f?.registradas_30d),
    premium: numero(f?.premium),
    listaEspera: numero(f?.lista_espera_total), listaEspera7d: numero(f?.lista_espera_7d), listaEsperaPorPlan: porPlan,
    pushActivos: numero(f?.push_activos), lecturasGuardadas30d: numero(f?.lecturas_guardadas_30d),
    personasConHistorial: numero(f?.personas_con_historial),
    horoscopoDiasCompletos7d: numero(f?.horoscopo_dias_completos_7d),
    horoscopoUltimoDiaCompleto: f?.horoscopo_ultimo_dia_completo ? String(f.horoscopo_ultimo_dia_completo) : null,
    cacheIAFilas: numero(f?.cache_ia_filas), iaLlamadas30d: numero(f?.ia_llamadas_30d),
    iaFallos30d: numero(f?.ia_fallos_30d), iaCoste30d: numero(f?.ia_coste_30d_usd),
  }
}

// ── IA ──────────────────────────────────────────────────────

export interface CostesIA {
  dias: number
  porDia: { fecha: string; llamadas: number; coste: number }[]
  porHerramienta: { herramienta: string; llamadas: number; coste: number }[]
}

export async function cargarCostes(dias = 14): Promise<CostesIA> {
  const filas = comprobar(
    await supabase
      .from('ai_costes_resumen')
      .select('fecha, herramienta, total_llamadas, coste_usd_total')
      .gte('fecha', haceDias(dias).slice(0, 10)),
  ) as Record<string, unknown>[] | null

  const dia = new Map<string, { llamadas: number; coste: number }>()
  const herr = new Map<string, { llamadas: number; coste: number }>()
  for (const f of filas ?? []) {
    const llamadas = numero(f.total_llamadas)
    const coste = numero(f.coste_usd_total)
    const fecha = String(f.fecha)
    const nombre = String(f.herramienta)
    const d = dia.get(fecha) ?? { llamadas: 0, coste: 0 }
    dia.set(fecha, { llamadas: d.llamadas + llamadas, coste: d.coste + coste })
    const h = herr.get(nombre) ?? { llamadas: 0, coste: 0 }
    herr.set(nombre, { llamadas: h.llamadas + llamadas, coste: h.coste + coste })
  }
  return {
    dias,
    porDia: [...dia].map(([fecha, v]) => ({ fecha, ...v })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    porHerramienta: [...herr].map(([herramienta, v]) => ({ herramienta, ...v })).sort((a, b) => b.coste - a.coste).slice(0, 8),
  }
}

/** Cambia el kill switch y devuelve el estado que quedó guardado de verdad. */
export async function guardarEstadoIA(activo: boolean): Promise<boolean> {
  const filas = comprobar(
    await supabase.from('ai_config').update({ activo, updated_at: new Date().toISOString() }).eq('id', 1).select('activo'),
  ) as { activo: boolean }[] | null
  if (!filas || filas.length === 0) throw new ErrorAdmin('El cambio no se guardó: la base de datos no lo permitió.', 'RLS')
  return filas[0].activo !== false
}

export async function guardarPresupuestos(diario: number, mensual: number) {
  const filas = comprobar(
    await supabase
      .from('ai_config')
      .update({ presupuesto_diario_usd: diario, presupuesto_mensual_usd: mensual, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('presupuesto_diario_usd, presupuesto_mensual_usd'),
  ) as Record<string, unknown>[] | null
  if (!filas || filas.length === 0) throw new ErrorAdmin('El cambio no se guardó: la base de datos no lo permitió.', 'RLS')
  return { diario: numero(filas[0].presupuesto_diario_usd), mensual: numero(filas[0].presupuesto_mensual_usd) }
}

// ── Personas ────────────────────────────────────────────────

export interface Persona {
  id: string
  email: string | null
  plan: string | null
  plan_inicio: string | null
  plan_fin: string | null
  created_at: string
  consultas_hoy: number | null
}

export const TAM_PAGINA_PERSONAS = 25

export async function buscarPersonas(texto: string, desde: number): Promise<{ filas: Persona[]; total: number }> {
  let q = supabase
    .from('profiles')
    .select('id, email, plan, plan_inicio, plan_fin, created_at, consultas_hoy', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id')
    .range(desde, desde + TAM_PAGINA_PERSONAS - 1)
  const t = texto.trim()
  // % y _ son comodines de LIKE: se escapan para que «a_b» busque justo «a_b».
  if (t) q = q.ilike('email', `%${t.replace(/[\\%_]/g, m => `\\${m}`)}%`)
  const r = await q
  if (r.error) throw new ErrorAdmin(r.error.message, r.error.code)
  return { filas: (r.data ?? []) as Persona[], total: r.count ?? 0 }
}

export const DURACIONES_PREMIUM = [
  { dias: 30, etiqueta: '30 días' },
  { dias: 90, etiqueta: '90 días' },
  { dias: 365, etiqueta: '1 año' },
] as const

export const finPremium = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString()

/** Cambia el plan y devuelve la fila tal como quedó guardada. */
export async function cambiarPlan(id: string, plan: 'free' | 'premium', dias = 30) {
  const plan_fin = plan === 'premium' ? finPremium(dias) : null
  const filas = comprobar(
    await supabase.from('profiles').update({ plan, plan_fin }).eq('id', id).select('id, plan, plan_inicio, plan_fin'),
  ) as Pick<Persona, 'id' | 'plan' | 'plan_inicio' | 'plan_fin'>[] | null
  if (!filas || filas.length !== 1) throw new ErrorAdmin('El cambio no se guardó: la base de datos no lo permitió.', 'RLS')
  return filas[0]
}

// ── Registro de actividad (migración 20261207000000_auditoria_admin) ─────────

export interface FilaAuditoria {
  id: number
  created_at: string
  actor_email: string | null
  origen: 'admin' | 'usuario' | 'sistema'
  accion: 'plan' | 'ia_estado' | 'ia_presupuesto' | 'exportacion'
  objetivo_email: string | null
  antes: Record<string, unknown> | null
  despues: Record<string, unknown> | null
}

export async function cargarAuditoria(limite = 100): Promise<FilaAuditoria[]> {
  const filas = comprobar(
    await supabase
      .from('admin_audit')
      .select('id, created_at, actor_email, origen, accion, objetivo_email, antes, despues')
      .order('created_at', { ascending: false })
      .limit(limite),
  )
  return (filas ?? []) as FilaAuditoria[]
}

export type FilaOpinion = {
  id: string
  created_at: string
  tipo: 'fallo' | 'idea' | 'otro'
  mensaje: string
  ruta: string | null
  idioma: string | null
  user_id: string | null
}

/** Opiniones de la beta (tabla beta_opiniones, migración 20261222000000): solo las lee una administradora. */
export async function cargarOpiniones(limite = 50): Promise<FilaOpinion[]> {
  const filas = comprobar(
    await supabase
      .from('beta_opiniones')
      .select('id, created_at, tipo, mensaje, ruta, idioma, user_id')
      .order('created_at', { ascending: false })
      .limit(limite),
  )
  return (filas ?? []) as FilaOpinion[]
}

/** Anota una exportación. Devuelve false (sin lanzar) si el registro aún no está activado. */
export async function registrarExportacion(detalle: Record<string, unknown>): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('admin_registrar', { p_accion: 'exportacion', p_detalle: detalle })
    return !error
  } catch {
    return false
  }
}

// ── Exportaciones ───────────────────────────────────────────

export type TipoExportacion = 'usuarios' | 'eventos' | 'ia'
export type Periodo = 'mes' | 'mes-anterior' | '90d' | 'todo'

export const PERIODOS: { id: Periodo; etiqueta: string }[] = [
  { id: 'mes', etiqueta: 'Este mes' },
  { id: 'mes-anterior', etiqueta: 'Mes anterior' },
  { id: '90d', etiqueta: 'Últimos 90 días' },
  { id: 'todo', etiqueta: 'Todo' },
]

export function rangoDe(p: Periodo, ahora = new Date()): { desde?: string; hasta?: string } {
  const inicioMes = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), 1))
  if (p === 'mes') return { desde: inicioMes.toISOString() }
  if (p === 'mes-anterior') {
    return { desde: new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth() - 1, 1)).toISOString(), hasta: inicioMes.toISOString() }
  }
  if (p === '90d') return { desde: new Date(ahora.getTime() - 90 * 86_400_000).toISOString() }
  return {}
}

const EXPORTACIONES: Record<TipoExportacion, { tabla: string; columnas: string; periodo: boolean }> = {
  usuarios: { tabla: 'profiles', columnas: 'id, email, plan, created_at, consultas_hoy, plan_inicio, plan_fin', periodo: false },
  eventos: {
    tabla: 'analytics_eventos',
    columnas: 'herramienta, evento, created_at, desde_cache, tiempo_ms, signo_zodiacal, dispositivo, pais_iso',
    periodo: true,
  },
  ia: { tabla: 'ai_usage', columnas: 'herramienta, tokens_input, tokens_output, coste_usd, created_at', periodo: true },
}

// Supabase limita cada respuesta (1000 filas por defecto): se pide por páginas hasta un tope.
const TAM_PAGINA_EXPORTACION = 1000
export const MAX_FILAS_EXPORTACION = 20_000

export async function exportar(tipo: TipoExportacion, periodo: Periodo) {
  const { tabla, columnas, periodo: usaPeriodo } = EXPORTACIONES[tipo]
  const { desde, hasta } = usaPeriodo ? rangoDe(periodo) : {}
  const filas: Record<string, unknown>[] = []
  let truncado = false

  for (let inicio = 0; ; inicio += TAM_PAGINA_EXPORTACION) {
    let q = supabase.from(tabla).select(columnas).order('created_at', { ascending: false }).order('id')
    if (desde) q = q.gte('created_at', desde)
    if (hasta) q = q.lt('created_at', hasta)
    const pagina = comprobar(await q.range(inicio, inicio + TAM_PAGINA_EXPORTACION - 1)) as unknown as Record<string, unknown>[] | null
    const lote = pagina ?? []
    filas.push(...lote)
    if (lote.length < TAM_PAGINA_EXPORTACION) break
    if (filas.length >= MAX_FILAS_EXPORTACION) { truncado = true; break }
  }
  return { filas, truncado, periodo: usaPeriodo ? periodo : 'todo' }
}
