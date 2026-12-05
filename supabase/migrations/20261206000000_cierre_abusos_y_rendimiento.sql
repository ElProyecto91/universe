-- ============================================================================
-- Semitua — Cierre de abusos, listas de espera y rendimiento (2026-12-06).
-- Se aplica DESPUÉS de la baseline y del endurecimiento. Es idempotente.
--
-- Qué hace, en orden:
--   1. Crea lista_espera y solicitudes_experto (el código ya escribe en ellas;
--      sin estas tablas, apuntarse falla).
--   2. Cierra la caché de IA: solo la escribe y la lee el servidor.
--   3. Pasa ai_config a "solo admin" y la alinea con los cupos de la función.
--   4. Pone límites a lo que el navegador puede escribir en analytics_eventos.
--   5. Cierra la creación de sesiones, regalos y reseñas de expertos desde el
--      navegador (necesitan cobro y servidor; hoy no hay ninguno de los dos).
--   6. Integra las políticas de admin (sustituye a 20261123000000, que no se
--      llegó a aplicar) sin duplicar políticas permisivas.
--   7. Rendimiento: envuelve auth.uid() en cada política, índices de claves
--      foráneas, permisos de sobra, índice duplicado.
--   8. Función de limpieza de datos caducados (la llama el cron diario).
--   9. reservar_consulta(): reserva el cupo de IA bajo un candado por usuario (la
--      Edge Function la usa; sin ella cae al recuento antiguo, que admitía ráfagas).
--  10. Topes de gasto de IA más bajos mientras no haya ingresos (solo si siguen
--      en los valores por defecto 5 $/día y 50 $/mes; Admin puede subirlos).
--
-- No toca: datos de usuarios, el esquema auth, ni las vistas ai_gasto_*.
-- Pendiente después de fusionar el PR y desplegar gemini v8:
--   20261206010000_cerrar_rpc_incrementar_consulta.sql
-- ============================================================================


-- ─── 1. Listas de espera ─────────────────────────────────────────────────────

create table if not exists public.lista_espera (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  plan text not null,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint lista_espera_plan_check check (plan in ('monthly', 'yearly', 'expertos')),
  constraint lista_espera_email_check check (
    length(email) between 5 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  )
);
-- Un email solo ocupa una fila por lista; repetirlo da 23505 y la web lo trata como éxito.
create unique index if not exists lista_espera_email_plan_uq on public.lista_espera (lower(email), plan);
create index if not exists idx_lista_espera_user on public.lista_espera (user_id);

alter table public.lista_espera enable row level security;
revoke all on public.lista_espera from anon, authenticated;
grant insert on public.lista_espera to anon, authenticated;
grant select on public.lista_espera to authenticated;

drop policy if exists "lista_espera_insert" on public.lista_espera;
create policy "lista_espera_insert" on public.lista_espera for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "lista_espera_select_admin" on public.lista_espera;
create policy "lista_espera_select_admin" on public.lista_espera for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));


create table if not exists public.solicitudes_experto (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  nombre_artistico text not null,
  datos jsonb not null default '{}'::jsonb,
  estado text not null default 'nueva',
  created_at timestamptz not null default now(),
  constraint solicitudes_experto_email_check check (
    length(email) between 5 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  constraint solicitudes_experto_nombre_check check (length(nombre_artistico) between 1 and 100),
  constraint solicitudes_experto_datos_check check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) <= 20000),
  constraint solicitudes_experto_estado_check check (estado in ('nueva', 'revisada', 'aceptada', 'rechazada'))
);
create index if not exists idx_solicitudes_experto_created on public.solicitudes_experto (created_at desc);

alter table public.solicitudes_experto enable row level security;
revoke all on public.solicitudes_experto from anon, authenticated;
grant insert on public.solicitudes_experto to anon, authenticated;
grant select on public.solicitudes_experto to authenticated;

-- Quien envía no puede darse por aceptado: solo se admite el estado inicial.
drop policy if exists "solicitudes_experto_insert" on public.solicitudes_experto;
create policy "solicitudes_experto_insert" on public.solicitudes_experto for insert to anon, authenticated
  with check (estado = 'nueva');

drop policy if exists "solicitudes_experto_select_admin" on public.solicitudes_experto;
create policy "solicitudes_experto_select_admin" on public.solicitudes_experto for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));


-- ─── 2. ai_cache: solo el servidor ───────────────────────────────────────────
-- Antes: cualquiera (incluso sin cuenta) podía INSERTAR filas. La clave de caché
-- es un hash de datos públicos (herramienta, modelo, prompt), así que se podía
-- sembrar de antemano una respuesta falsa para el prompt de mañana, y la caché
-- compartida se la serviría a todos. Y la lectura pública exponía respuestas que
-- pueden llevar nombres. La Edge Function (service_role, BYPASSRLS) es la única
-- que lee y escribe; el navegador ya no toca esta tabla.

drop policy if exists "Inserción autenticada en caché IA" on public.ai_cache;
drop policy if exists "Update del contador de hits" on public.ai_cache;
drop policy if exists "Lectura pública del caché IA" on public.ai_cache;
revoke all on public.ai_cache from anon, authenticated;

-- Limpieza única: filas anteriores a hoy (de la caché antigua del navegador y de
-- pruebas). Es una caché: se vuelve a generar. Las posteriores las escribe el servidor.
delete from public.ai_cache where created_at < timestamptz '2026-12-06 00:00:00+00';

-- Un índice duplica la restricción unique de cache_key
drop index if exists public.idx_ai_cache_key;


-- ─── 3. ai_config: solo admin, y alineada con los cupos de la función ────────
-- Antes: lectura pública (cualquiera veía presupuestos y kill switch).

drop policy if exists "Lectura pública de config IA" on public.ai_config;
drop policy if exists "ai_config_select_admin" on public.ai_config;
create policy "ai_config_select_admin" on public.ai_config for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists "ai_config_update_admin" on public.ai_config;
create policy "ai_config_update_admin" on public.ai_config for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

revoke all on public.ai_config from anon;
revoke insert, delete on public.ai_config from authenticated;

-- La función aplica el menor entre su techo y este valor; aquí solo se baja.
update public.ai_config set
  limite_calls_hora_free = least(limite_calls_hora_free, 6),
  limite_calls_dia_free = least(limite_calls_dia_free, 10),
  limite_calls_hora_premium = least(limite_calls_hora_premium, 40),
  limite_calls_dia_premium = least(limite_calls_dia_premium, 200),
  updated_at = now()
where id = 1;


-- ─── 4. analytics_eventos: lo que el navegador puede escribir ───────────────
-- Antes: INSERT con `with check (true)`: cualquiera podía escribir como otro
-- usuario y con textos de cualquier tamaño. Ahora: o sin usuario, o el propio,
-- y con longitudes acotadas (los valores reales miden menos de la mitad).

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
  );

revoke update, delete on public.analytics_eventos from anon, authenticated;
revoke select on public.analytics_eventos from anon;


-- ─── 5. Expertos: nada de crear sesiones, regalos ni reseñas desde el navegador
-- Reservar, regalar y reseñar suponen un cobro y una sala que no existen. Mientras
-- tanto, cualquier usuario podía insertar una sesión "completada" con importes
-- inventados, regalos sin pagar y reseñas sin sesión. Cuando el cobro funcione,
-- esas altas las hará el servidor (service_role) tras confirmar el pago.

-- sesiones_experto: solo lectura (propia, o las de quien es el experto)
drop policy if exists "sesiones_all_usuario" on public.sesiones_experto;
revoke insert, update, delete on public.sesiones_experto from anon, authenticated;
revoke select on public.sesiones_experto from anon;

-- consultas_email: lectura de las partes; el experto solo responde
drop policy if exists "consultas_experto" on public.consultas_email;
drop policy if exists "consultas_usuario" on public.consultas_email;
drop policy if exists "consultas_select" on public.consultas_email;
create policy "consultas_select" on public.consultas_email for select to authenticated
  using (
    usuario_id = (select auth.uid())
    or experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid()))
  );
drop policy if exists "consultas_update_experto" on public.consultas_email;
create policy "consultas_update_experto" on public.consultas_email for update to authenticated
  using (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())))
  with check (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
revoke all on public.consultas_email from anon;
revoke insert, delete on public.consultas_email from authenticated;
-- El experto solo puede cambiar la respuesta, no la pregunta ni el precio
revoke update on public.consultas_email from authenticated;
grant update (respuesta, estado, respondida_at) on public.consultas_email to authenticated;

-- regalos_experto: antes lectura pública de todos (con usuario y mensaje)
drop policy if exists "regalos_insertar" on public.regalos_experto;
drop policy if exists "regalos_lectura_publica" on public.regalos_experto;
drop policy if exists "regalos_select" on public.regalos_experto;
create policy "regalos_select" on public.regalos_experto for select to authenticated
  using (
    usuario_id = (select auth.uid())
    or experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid()))
  );
revoke all on public.regalos_experto from anon;
revoke insert, update, delete on public.regalos_experto from authenticated;

-- resenas_experto: solo con una sesión completada propia con ese experto
drop policy if exists "resenas_insert" on public.resenas_experto;
create policy "resenas_insert" on public.resenas_experto for insert to authenticated
  with check (
    usuario_id = (select auth.uid())
    and exists (
      select 1 from public.sesiones_experto s
      where s.id = resenas_experto.sesion_id
        and s.usuario_id = (select auth.uid())
        and s.experto_id = resenas_experto.experto_id
        and s.estado = 'completada'
    )
  );
revoke insert on public.resenas_experto from anon;

-- favoritos_experto: una política por acción (antes solapaban en SELECT)
drop policy if exists "favoritos_lectura_experto" on public.favoritos_experto;
drop policy if exists "favoritos_usuario" on public.favoritos_experto;
drop policy if exists "favoritos_select" on public.favoritos_experto;
create policy "favoritos_select" on public.favoritos_experto for select to authenticated
  using (
    usuario_id = (select auth.uid())
    or experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid()))
  );
drop policy if exists "favoritos_insert" on public.favoritos_experto;
create policy "favoritos_insert" on public.favoritos_experto for insert to authenticated
  with check (usuario_id = (select auth.uid()));
drop policy if exists "favoritos_update" on public.favoritos_experto;
create policy "favoritos_update" on public.favoritos_experto for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
drop policy if exists "favoritos_delete" on public.favoritos_experto;
create policy "favoritos_delete" on public.favoritos_experto for delete to authenticated
  using (usuario_id = (select auth.uid()));
revoke all on public.favoritos_experto from anon;

-- disponibilidad_experto y webinars_experto: lectura pública + escritura del propio experto
drop policy if exists "disponibilidad_escritura" on public.disponibilidad_experto;
drop policy if exists "disponibilidad_insert" on public.disponibilidad_experto;
create policy "disponibilidad_insert" on public.disponibilidad_experto for insert to authenticated
  with check (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
drop policy if exists "disponibilidad_update" on public.disponibilidad_experto;
create policy "disponibilidad_update" on public.disponibilidad_experto for update to authenticated
  using (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())))
  with check (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
drop policy if exists "disponibilidad_delete" on public.disponibilidad_experto;
create policy "disponibilidad_delete" on public.disponibilidad_experto for delete to authenticated
  using (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
revoke insert, update, delete on public.disponibilidad_experto from anon;

drop policy if exists "webinars_gestion" on public.webinars_experto;
drop policy if exists "webinars_insert" on public.webinars_experto;
create policy "webinars_insert" on public.webinars_experto for insert to authenticated
  with check (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
drop policy if exists "webinars_update" on public.webinars_experto;
create policy "webinars_update" on public.webinars_experto for update to authenticated
  using (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())))
  with check (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
drop policy if exists "webinars_delete" on public.webinars_experto;
create policy "webinars_delete" on public.webinars_experto for delete to authenticated
  using (experto_id in (select e.id from public.expertos e where e.user_id = (select auth.uid())));
revoke insert, update, delete on public.webinars_experto from anon;


-- ─── 6. Admin integrado (sustituye a 20261123000000_admin_panel_policies) ────
-- "Admin" = fila en public.admin_users. Una sola política por acción, para no
-- apilar políticas permisivas. El trigger trg_proteger_profiles sigue decidiendo
-- qué columnas del plan puede tocar cada cual.

drop policy if exists "profiles_select_admin" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
  using (
    id = (select auth.uid())
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    id = (select auth.uid())
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );

-- ai_usage: dos políticas SELECT → una
drop policy if exists "ai_usage_select_admin" on public.ai_usage;
drop policy if exists "ai_usage_select" on public.ai_usage;
create policy "ai_usage_select" on public.ai_usage for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );


-- ─── 7. Rendimiento ──────────────────────────────────────────────────────────

-- 7a. auth.uid() → (select auth.uid()) en TODAS las políticas que aún lo llamen
--     sin envolver: se evalúa una vez por consulta, no una por fila.
create or replace function pg_temp.envolver_uid(t text) returns text language sql immutable as $f$
  select replace(replace(replace(t, '( SELECT auth.uid() AS uid)', '@@UID@@'),
                         'auth.uid()', '(select auth.uid())'),
                 '@@UID@@', '(select auth.uid())')
$f$;

do $$
declare
  r record;
  nuevo_q text;
  nuevo_w text;
  sentencia text;
begin
  for r in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') like '%auth.uid()%' or coalesce(with_check, '') like '%auth.uid()%')
  loop
    nuevo_q := case when r.qual is null then null else pg_temp.envolver_uid(r.qual) end;
    nuevo_w := case when r.with_check is null then null else pg_temp.envolver_uid(r.with_check) end;
    if nuevo_q is not distinct from r.qual and nuevo_w is not distinct from r.with_check then
      continue;
    end if;
    sentencia := format('alter policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
    if nuevo_q is not null then sentencia := sentencia || format(' using (%s)', nuevo_q); end if;
    if nuevo_w is not null then sentencia := sentencia || format(' with check (%s)', nuevo_w); end if;
    execute sentencia;
  end loop;
end $$;

-- 7b. Índices en las claves foráneas que no tenían
create index if not exists idx_astrology_profiles_user on public.astrology_profiles (user_id);
create index if not exists idx_birth_data_user on public.birth_data (user_id);
create index if not exists idx_consultas_email_usuario on public.consultas_email (usuario_id);
create index if not exists idx_conversations_user on public.conversations (user_id);
create index if not exists idx_disponibilidad_experto_experto on public.disponibilidad_experto (experto_id);
create index if not exists idx_expert_sessions_expert on public.expert_sessions (expert_id);
create index if not exists idx_expert_sessions_user on public.expert_sessions (user_id);
create index if not exists idx_expertos_user on public.expertos (user_id);
create index if not exists idx_experts_user on public.experts (user_id);
create index if not exists idx_messages_conversation on public.messages (conversation_id);
create index if not exists idx_reading_cards_reading on public.reading_cards (reading_id);
create index if not exists idx_readings_user on public.readings (user_id);
create index if not exists idx_regalos_experto_experto on public.regalos_experto (experto_id);
create index if not exists idx_regalos_experto_usuario on public.regalos_experto (usuario_id);
create index if not exists idx_resenas_experto_sesion on public.resenas_experto (sesion_id);
create index if not exists idx_resenas_experto_usuario on public.resenas_experto (usuario_id);
create index if not exists idx_transactions_session on public.transactions (session_id);
create index if not exists idx_transactions_user on public.transactions (user_id);
create index if not exists idx_webinars_experto_experto on public.webinars_experto (experto_id);

-- 7c. horoscopo_cache: solo la escribe el cron (service_role); el navegador solo lee
revoke insert, update, delete on public.horoscopo_cache from anon, authenticated;

-- 7d. Permisos que ninguna política usa y nadie necesita desde la API
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;


-- ─── 8. Limpieza de datos caducados (la llama el cron diario) ────────────────
-- Caché de IA caducada y analíticas de más de 180 días. Solo service_role.
create or replace function public.limpiar_datos_caducados()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  borradas_cache integer;
  borradas_analitica integer;
begin
  delete from public.ai_cache
   where expires_at is not null and expires_at < now() - interval '1 day';
  get diagnostics borradas_cache = row_count;

  delete from public.analytics_eventos
   where created_at < now() - interval '180 days';
  get diagnostics borradas_analitica = row_count;

  return jsonb_build_object('ai_cache', borradas_cache, 'analytics_eventos', borradas_analitica);
end;
$$;
revoke execute on function public.limpiar_datos_caducados() from public, anon, authenticated;
grant execute on function public.limpiar_datos_caducados() to service_role;


-- ─── 9. Reserva atómica del cupo de IA ───────────────────────────────────────
-- La función `gemini` contaba las consultas del usuario, llamaba a Gemini y solo DESPUÉS
-- registraba el uso. Con N peticiones simultáneas todas veían «0 usadas» y pasaban: el cupo
-- diario se saltaba con una ráfaga. Aquí se cuenta y se reserva la fila bajo un candado
-- (advisory lock) por usuario, dentro de la misma transacción: las peticiones se serializan
-- y cada una ve las reservas de las anteriores.
--  · Día en UTC (igual que la app). Las filas «…/fallo» (consulta fallida con gasto) cuentan
--    para el gasto y para la hora, pero no para el cupo diario.
--  · Devuelve {ok, id, dia, hora} o {ok:false, codigo}. La función lo cierra después con
--    los tokens reales (o borra la fila si la consulta no llegó a gastar nada).
create or replace function public.reservar_consulta(
  p_user uuid,
  p_herramienta text,
  p_dia_max integer,
  p_hora_max integer,
  p_gasto_max numeric
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inicio_dia timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_dia integer;
  v_hora integer;
  v_gasto numeric;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 17));

  select
    count(*) filter (where created_at >= v_inicio_dia and herramienta not like '%/fallo'),
    count(*) filter (where created_at >= now() - interval '1 hour'),
    coalesce(sum(coste_usd) filter (where created_at >= v_inicio_dia), 0)
  into v_dia, v_hora, v_gasto
  from public.ai_usage
  where user_id = p_user
    and created_at >= least(v_inicio_dia, now() - interval '1 hour');

  if v_dia >= p_dia_max or v_gasto >= p_gasto_max then
    return jsonb_build_object('ok', false, 'codigo', 'limite_dia', 'dia', v_dia, 'hora', v_hora);
  end if;
  if v_hora >= p_hora_max then
    return jsonb_build_object('ok', false, 'codigo', 'limite_hora', 'dia', v_dia, 'hora', v_hora);
  end if;

  insert into public.ai_usage (user_id, herramienta, tokens_input, tokens_output, coste_usd)
  values (p_user, left(p_herramienta, 80), 0, 0, 0)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'dia', v_dia + 1, 'hora', v_hora + 1);
end;
$$;
revoke execute on function public.reservar_consulta(uuid, text, integer, integer, numeric) from public, anon, authenticated;
grant execute on function public.reservar_consulta(uuid, text, integer, integer, numeric) to service_role;


-- ─── 10. Topes de gasto de IA mientras no haya ingresos ──────────────────────
-- Si siguen en los valores por defecto (5 $/día, 50 $/mes) pasan a 1 $/día y 15 $/mes.
-- Hasta hoy el gasto total del proyecto es de centavos: el tope solo es un seguro contra
-- abuso. Si el tope se alcanza, la web sirve texto en caché o contenido de respaldo, no
-- errores. Se puede subir desde el panel de Admin; esta línea no pisa un valor ya editado.
update public.ai_config set
  presupuesto_diario_usd = 1,
  updated_at = now()
where id = 1 and presupuesto_diario_usd = 5;

update public.ai_config set
  presupuesto_mensual_usd = 15,
  updated_at = now()
where id = 1 and presupuesto_mensual_usd = 50;

-- Reversión: hay que volver a abrir lo cerrado a mano; no se ofrece un "deshacer"
-- porque lo que cierra es justo lo que no debe estar abierto.
