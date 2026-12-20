-- ============================================================================
-- Semitua — De dónde llega cada visita
--
-- Añade dos columnas cortas a analytics_eventos (origen y campana), ajusta la política de inserción
-- para limitar su longitud y crea la vista v_origenes para el panel de administración.
--
-- Qué se guarda (solo si la persona aceptó las analíticas): la fuente del enlace (`utm_source` o `ref`) o el
-- DOMINIO desde el que llegó, y el nombre de campaña. Nunca la dirección completa ni la IP.
--
-- El código nuevo funciona aunque esta migración no esté aplicada: si la columna no existe, useAnalytics
-- guarda el evento sin ella. Aplicarla es aditivo y no quita permisos a nadie.
-- ============================================================================

alter table public.analytics_eventos add column if not exists origen text;
alter table public.analytics_eventos add column if not exists campana text;

-- Misma política que antes (anónimos y registrados pueden insertar, con topes de longitud) más los dos campos nuevos.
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
  );

-- Sesiones por origen en los últimos 30 días. Cuenta sesiones (session_id), no personas: la mayoría de las
-- visitas son anónimas y no tienen user_id.
create or replace view public.v_origenes as
  select origen,
         campana,
         count(distinct session_id) as sesiones,
         count(distinct case when num_sesion > 1 then session_id end) as sesiones_que_vuelven,
         count(*) filter (where evento in ('lectura_completada', 'lectura_cacheada')) as lecturas
  from public.analytics_eventos
  where origen is not null
    and created_at >= now() - interval '30 days'
  group by origen, campana
  order by count(distinct session_id) desc;

-- Como el resto de vistas v_*: solo ve lo que la política de lectura de analytics_eventos deja ver (administradores)
alter view public.v_origenes set (security_invoker = true);
