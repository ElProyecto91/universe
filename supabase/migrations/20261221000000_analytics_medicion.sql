-- ============================================================================
-- Semitua — Medición ampliada: páginas, acciones, sesiones y contadores del negocio
--
-- Qué hace:
--   1. Añade dos columnas cortas a analytics_eventos: `ruta` (la ruta de la web donde ocurre el evento, sin «?»
--      ni «#») y `detalle` (texto corto y controlado: qué botón, qué código de fallo, qué plan).
--   2. Ajusta la política de inserción para limitar su longitud (misma política que antes más los dos campos).
--   3. Crea vistas v_* por SESIÓN (no por persona: la mayoría de las visitas son anónimas y no tienen user_id) con
--      los últimos 30 días y SIN contar las visitas de la cuenta administradora que mira el panel.
--   4. Crea admin_contadores(): una función solo para administradores que devuelve cifras agregadas del negocio
--      (registros, lista de espera, avisos push, historial, salud del cron de horóscopos, gasto de IA). Solo
--      cuenta filas; nunca devuelve correos ni contenido de nadie.
--
-- Qué NO guarda: lo que escribe la persona, ni la dirección completa, ni la IP. Solo si aceptó las analíticas.
--
-- El código nuevo funciona aunque esta migración no esté aplicada: sin las columnas, useAnalytics guarda el evento
-- sin ellas y el panel avisa de que esa parte aún no está activada. Es aditiva y no quita permisos a nadie.
-- Idempotente.
-- ============================================================================

alter table public.analytics_eventos add column if not exists ruta text;
alter table public.analytics_eventos add column if not exists detalle text;

create index if not exists idx_analytics_sesion on public.analytics_eventos using btree (session_id, created_at);

drop policy if exists "analytics_insert" on public.analytics_eventos;
create policy "analytics_insert" on public.analytics_eventos for insert to anon, authenticated
  with check (
    (user_id is null or user_id = (select auth.uid()))
    and length(coalesce(evento, '')) between 1 and 40
    and length(coalesce(herramienta, '')) <= 60
    and length(coalesce(herramienta_anterior, '')) <= 60
    and length(coalesce(session_id, '')) <= 64
    and length(coalesce(signo_zodiacal, '')) <= 20
    and length(coalesce(rango_edad, '')) <= 10
    and length(coalesce(intencion, '')) <= 60
    and length(coalesce(region, '')) <= 60
    and length(coalesce(dispositivo, '')) <= 20
    and length(coalesce(navegador, '')) <= 20
    and length(coalesce(idioma, '')) <= 8
    and length(coalesce(origen, '')) <= 40
    and length(coalesce(campana, '')) <= 40
    and length(coalesce(ruta, '')) <= 60
    and length(coalesce(detalle, '')) <= 40
  );

-- ─── Base de las vistas: últimos 30 días, sin las visitas de la cuenta administradora ───────────────
-- Con security_invoker, quien consulta es quien mira el panel: la política admin_users_select le deja ver solo su
-- propia fila, así que se excluye justo su cuenta (las pruebas del dueño no cuentan como visitas).

create or replace view public.v_eventos_30d as
  select e.session_id, e.user_id, e.created_at, e.evento, e.herramienta, e.ruta, e.detalle,
         e.num_sesion, e.es_premium, e.desde_cache, e.tiempo_ms, e.modelo_ia, e.valoracion,
         e.llego_paywall, e.limite_alcanzado, e.completo_lectura,
         e.signo_zodiacal, e.rango_edad, e.intencion, e.pais_iso, e.dispositivo, e.navegador, e.idioma,
         e.hora_dia, e.dia_semana, e.origen, e.campana
  from public.analytics_eventos e
  where e.created_at >= now() - interval '30 days'
    and e.session_id is not null
    and (e.user_id is null
         or not exists (select 1 from public.admin_users a where a.user_id = e.user_id));
alter view public.v_eventos_30d set (security_invoker = true);

-- ─── Cifras clave: una sola fila ────────────────────────────────────────────────────────────────────
create or replace view public.v_kpis_sesiones as
  with s as (
    select session_id,
           min(created_at) as inicio,
           coalesce(max(num_sesion), 1) as num_sesion,
           bool_or(evento in ('lectura_completada', 'lectura_cacheada')) as con_lectura,
           bool_or(llego_paywall or limite_alcanzado) as con_limite,
           count(*) filter (where evento = 'pagina_vista') as paginas,
           count(*) as eventos,
           coalesce(sum(tiempo_ms) filter (where evento = 'permanencia'), 0) as ms_a_la_vista
    from public.v_eventos_30d
    group by session_id
  )
  select count(*) filter (where inicio >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc')) as sesiones_hoy,
         count(*) filter (where inicio >= now() - interval '7 days') as sesiones_7d,
         count(*) as sesiones_30d,
         count(*) filter (where num_sesion > 1) as vuelven_30d,
         count(*) filter (where con_lectura) as con_lectura_30d,
         count(*) filter (where con_limite) as con_limite_30d,
         count(*) filter (where paginas >= 1) as con_paginas_30d,
         count(*) filter (where paginas = 1) as una_pagina_30d,
         coalesce(round((avg(paginas) filter (where paginas >= 1))::numeric, 1), 0) as paginas_por_sesion,
         coalesce(round((avg(ms_a_la_vista) filter (where ms_a_la_vista > 0) / 1000.0)::numeric), 0) as segundos_por_sesion
  from s;
alter view public.v_kpis_sesiones set (security_invoker = true);

-- ─── Sesiones por día ───────────────────────────────────────────────────────────────────────────────
create or replace view public.v_sesiones_diarias as
  select (created_at at time zone 'utc')::date as fecha,
         count(distinct session_id) as sesiones,
         count(distinct session_id) filter (where num_sesion > 1) as vuelven,
         count(distinct session_id) filter (where evento in ('lectura_completada', 'lectura_cacheada')) as con_lectura
  from public.v_eventos_30d
  group by 1
  order by 1;
alter view public.v_sesiones_diarias set (security_invoker = true);

-- ─── Qué hacen las visitas (etapas; no es un embudo estricto: alguien puede llegar al límite sin leer) ─
create or replace view public.v_etapas_visita as
  with s as (
    select session_id,
           bool_or(evento = 'herramienta_abierta') as abre,
           bool_or(evento in ('lectura_completada', 'lectura_cacheada')) as lee,
           bool_or(llego_paywall or limite_alcanzado) as limite,
           bool_or(evento in ('registro_enviado', 'sesion_iniciada')) as cuenta,
           bool_or(evento = 'lista_espera') as espera
    from public.v_eventos_30d
    group by session_id
  )
  select 1 as orden, 'Visitas' as etapa, count(*) as sesiones from s
  union all select 2, 'Abren una herramienta', count(*) filter (where abre) from s
  union all select 3, 'Terminan una lectura', count(*) filter (where lee) from s
  union all select 4, 'Llegan al límite o al paywall', count(*) filter (where limite) from s
  union all select 5, 'Crean cuenta o inician sesión', count(*) filter (where cuenta) from s
  union all select 6, 'Se apuntan a la lista de espera', count(*) filter (where espera) from s;
alter view public.v_etapas_visita set (security_invoker = true);

-- ─── Páginas más vistas y tiempo a la vista ─────────────────────────────────────────────────────────
create or replace view public.v_paginas as
  select ruta,
         count(*) filter (where evento = 'pagina_vista') as vistas,
         count(distinct session_id) filter (where evento = 'pagina_vista') as sesiones,
         coalesce(round((avg(tiempo_ms) filter (where evento = 'permanencia') / 1000.0)::numeric), 0) as segundos_medios
  from public.v_eventos_30d
  where ruta is not null and evento in ('pagina_vista', 'permanencia')
  group by ruta
  having count(*) filter (where evento = 'pagina_vista') > 0
  order by count(*) filter (where evento = 'pagina_vista') desc
  limit 30;
alter view public.v_paginas set (security_invoker = true);

-- ─── Por dónde entran (primera página de cada sesión) ───────────────────────────────────────────────
create or replace view public.v_entradas as
  with primera as (
    select distinct on (session_id) session_id, ruta, created_at
    from public.v_eventos_30d
    where evento = 'pagina_vista' and ruta is not null
    order by session_id, created_at
  )
  select p.ruta,
         count(*) as sesiones,
         count(*) filter (where exists (
           select 1 from public.v_eventos_30d x
           where x.session_id = p.session_id and x.evento = 'pagina_vista' and x.created_at > p.created_at
         )) as siguen,
         count(*) filter (where exists (
           select 1 from public.v_eventos_30d x
           where x.session_id = p.session_id and x.evento in ('lectura_completada', 'lectura_cacheada')
         )) as con_lectura
  from primera p
  group by p.ruta
  order by count(*) desc
  limit 20;
alter view public.v_entradas set (security_invoker = true);

-- ─── De qué página a qué página ─────────────────────────────────────────────────────────────────────
create or replace view public.v_flujo_paginas as
  with v as (
    select session_id, ruta, created_at,
           lag(ruta) over (partition by session_id order by created_at) as anterior
    from public.v_eventos_30d
    where evento = 'pagina_vista' and ruta is not null
  )
  select anterior as origen, ruta as destino, count(*) as veces
  from v
  where anterior is not null and anterior <> ruta
  group by anterior, ruta
  order by count(*) desc
  limit 15;
alter view public.v_flujo_paginas set (security_invoker = true);

-- ─── Quién es la visita: idioma, país, dispositivo, navegador, hora, día, signo, edad, intención ────
create or replace view public.v_perfil_visitantes as
  select 'idioma' as dimension, idioma as valor, count(distinct session_id) as sesiones
    from public.v_eventos_30d where idioma is not null group by idioma
  union all
  select 'pais', pais_iso, count(distinct session_id)
    from public.v_eventos_30d where pais_iso is not null group by pais_iso
  union all
  select 'dispositivo', dispositivo, count(distinct session_id)
    from public.v_eventos_30d where dispositivo is not null group by dispositivo
  union all
  select 'navegador', navegador, count(distinct session_id)
    from public.v_eventos_30d where navegador is not null group by navegador
  union all
  select 'hora', hora_dia::text, count(distinct session_id)
    from public.v_eventos_30d where hora_dia is not null group by hora_dia
  union all
  select 'dia', dia_semana::text, count(distinct session_id)
    from public.v_eventos_30d where dia_semana is not null group by dia_semana
  union all
  select 'signo', signo_zodiacal, count(distinct session_id)
    from public.v_eventos_30d where signo_zodiacal is not null group by signo_zodiacal
  union all
  select 'edad', rango_edad, count(distinct session_id)
    from public.v_eventos_30d where rango_edad is not null group by rango_edad
  union all
  select 'intencion', intencion, count(distinct session_id)
    from public.v_eventos_30d where intencion is not null group by intencion;
alter view public.v_perfil_visitantes set (security_invoker = true);

-- ─── Cuántas veces vuelve cada dispositivo (número de sesión del dispositivo) ───────────────────────
create or replace view public.v_retencion_sesiones as
  with s as (
    select session_id,
           coalesce(max(num_sesion), 1) as n,
           bool_or(evento in ('lectura_completada', 'lectura_cacheada')) as con_lectura
    from public.v_eventos_30d
    group by session_id
  )
  select case when n <= 1 then '1.ª visita'
              when n = 2 then '2.ª visita'
              when n = 3 then '3.ª visita'
              when n <= 5 then '4.ª o 5.ª'
              else '6.ª o más' end as tramo,
         min(n) as orden,
         count(*) as sesiones,
         count(*) filter (where con_lectura) as con_lectura
  from s
  group by 1
  order by min(n);
alter view public.v_retencion_sesiones set (security_invoker = true);

-- ─── Acciones: instalar, compartir, escuchar, fallos de IA, cuenta, lista de espera, avisos ─────────
create or replace view public.v_acciones as
  select evento,
         coalesce(detalle, '') as detalle,
         count(*) as veces,
         count(distinct session_id) as sesiones
  from public.v_eventos_30d
  where evento in ('instalacion_pwa', 'compartir', 'escucha_voz', 'fallo_ia', 'registro_enviado',
                   'sesion_iniciada', 'lista_espera', 'push_activado')
  group by evento, coalesce(detalle, '')
  order by count(*) desc;
alter view public.v_acciones set (security_invoker = true);

-- ─── Herramientas por sesión (aperturas, lecturas, caché, límites, valoraciones) ────────────────────
create or replace view public.v_herramientas_sesiones as
  select herramienta,
         count(distinct session_id) as sesiones,
         count(*) filter (where evento = 'herramienta_abierta') as aperturas,
         count(*) filter (where evento = 'lectura_completada') as lecturas_ia,
         count(*) filter (where evento = 'lectura_cacheada') as lecturas_cache,
         count(*) filter (where llego_paywall or limite_alcanzado) as limites,
         count(*) filter (where valoracion = 1) as positivas,
         count(*) filter (where valoracion = -1) as negativas
  from public.v_eventos_30d
  where herramienta is not null
  group by herramienta
  order by count(*) filter (where evento = 'herramienta_abierta') desc, count(distinct session_id) desc
  limit 30;
alter view public.v_herramientas_sesiones set (security_invoker = true);

-- ─── Rapidez de la IA: mediana y percentil 95 por modelo ────────────────────────────────────────────
create or replace view public.v_latencia_ia as
  select modelo_ia,
         count(*) as llamadas,
         round((percentile_cont(0.5) within group (order by tiempo_ms))::numeric) as p50_ms,
         round((percentile_cont(0.95) within group (order by tiempo_ms))::numeric) as p95_ms
  from public.v_eventos_30d
  where evento = 'lectura_completada'
    and modelo_ia is not null and modelo_ia <> 'cache'
    and tiempo_ms is not null
  group by modelo_ia
  order by count(*) desc;
alter view public.v_latencia_ia set (security_invoker = true);

-- ─── Contadores del negocio (solo administradores; solo cifras agregadas) ───────────────────────────
create or replace function public.admin_contadores()
 returns jsonb
 language plpgsql
 stable
 security definer
 set search_path to 'public'
as $f$
declare
  r jsonb;
begin
  if auth.uid() is null
     or not exists (select 1 from public.admin_users a where a.user_id = auth.uid()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'registradas',          (select count(*) from public.profiles),
    'registradas_7d',       (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'registradas_30d',      (select count(*) from public.profiles where created_at >= now() - interval '30 days'),
    'premium',              (select count(*) from public.profiles where plan = 'premium'),
    'lista_espera_total',   (select count(*) from public.lista_espera),
    'lista_espera_7d',      (select count(*) from public.lista_espera where created_at >= now() - interval '7 days'),
    'lista_espera_por_plan', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb)
                              from (select plan, count(*) as n from public.lista_espera group by plan) x),
    'push_activos',         (select count(*) from public.push_subscriptions where activo),
    'lecturas_guardadas_30d', (select count(*) from public.historial_lecturas where created_at >= now() - interval '30 days'),
    'personas_con_historial', (select count(distinct user_id) from public.historial_lecturas),
    'horoscopo_dias_completos_7d',
                            (select count(*) from (
                               select fecha from public.horoscopo_cache
                               where fecha >= current_date - 6
                               group by fecha having count(distinct signo) >= 12) x),
    'horoscopo_ultimo_dia_completo',
                            (select max(fecha) from (
                               select fecha from public.horoscopo_cache
                               group by fecha having count(distinct signo) >= 12) x),
    'cache_ia_filas',       (select count(*) from public.ai_cache),
    'ia_llamadas_30d',      (select count(*) from public.ai_usage
                             where created_at >= now() - interval '30 days' and herramienta not like '%/fallo'),
    'ia_fallos_30d',        (select count(*) from public.ai_usage
                             where created_at >= now() - interval '30 days' and herramienta like '%/fallo'),
    'ia_coste_30d_usd',     (select coalesce(sum(coste_usd), 0) from public.ai_usage
                             where created_at >= now() - interval '30 days')
  ) into r;

  return r;
end
$f$;

revoke execute on function public.admin_contadores() from public, anon;
grant execute on function public.admin_contadores() to authenticated, service_role;
