-- ============================================================================
-- Semitua — Registro de auditoría del panel de administración (2026-12-07).
--
-- Hasta ahora, cambiar el plan de una persona, apagar la IA o tocar los
-- presupuestos desde /admin no dejaba ningún rastro. Esta migración añade:
--
--   1. public.admin_audit: tabla de solo lectura para admins y de solo
--      inserción para el servidor (nadie con sesión puede escribir, editar ni
--      borrar filas desde la API).
--   2. Dos triggers que anotan solos cada cambio, venga de donde venga
--      (panel, caducidad automática del plan, webhook de pago con service role):
--        · profiles.plan / profiles.plan_fin   → accion 'plan'
--        · ai_config.activo                    → accion 'ia_estado'
--        · ai_config.presupuesto_*             → accion 'ia_presupuesto'
--      `origen` distingue: 'admin' (otra persona con sesión), 'usuario' (la
--      propia persona, p. ej. caducidad del plan) y 'sistema' (sin sesión).
--   3. public.admin_registrar(): RPC para que el panel anote las exportaciones
--      de datos (solo admins; solo la acción 'exportacion').
--
-- Un fallo al anotar NUNCA debe impedir el cambio de negocio: los triggers
-- capturan la excepción y la dejan como WARNING.
--
-- Es aditiva: el frontend funciona con o sin esta migración (sin ella, la
-- pestaña «Registro» avisa de que aún no está activada). Idempotente.
-- No cambia es_admin(): sigue fijada a un único UUID (ver nota en el PR).
-- ============================================================================

create table if not exists public.admin_audit (
  id             bigint generated always as identity primary key,
  created_at     timestamptz not null default now(),
  actor_id       uuid,
  actor_email    text,
  origen         text not null check (origen in ('admin', 'usuario', 'sistema')),
  accion         text not null check (accion in ('plan', 'ia_estado', 'ia_presupuesto', 'exportacion')),
  objetivo_id    uuid,
  objetivo_email text,
  antes          jsonb,
  despues        jsonb
);

create index if not exists idx_admin_audit_fecha on public.admin_audit using btree (created_at desc);

alter table public.admin_audit enable row level security;

drop policy if exists "admin_audit_select" on public.admin_audit;
create policy "admin_audit_select" on public.admin_audit for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

-- Sin políticas de insert/update/delete y sin esos privilegios: append-only.
revoke all on public.admin_audit from anon, authenticated;
grant select on public.admin_audit to authenticated;

-- ─── Cambios de plan ────────────────────────────────────────────────────────

create or replace function public.auditar_cambio_plan()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $f$
declare
  v_actor uuid := auth.uid();
begin
  insert into public.admin_audit (actor_id, actor_email, origen, accion, objetivo_id, objetivo_email, antes, despues)
  values (
    v_actor,
    nullif(auth.jwt() ->> 'email', ''),
    case when v_actor is null then 'sistema' when v_actor = new.id then 'usuario' else 'admin' end,
    'plan',
    new.id,
    new.email,
    jsonb_build_object('plan', old.plan, 'plan_fin', old.plan_fin),
    jsonb_build_object('plan', new.plan, 'plan_fin', new.plan_fin)
  );
  return null;
exception when others then
  raise warning 'auditar_cambio_plan: %', sqlerrm;
  return null;
end
$f$;

revoke execute on function public.auditar_cambio_plan() from public, anon, authenticated;

drop trigger if exists trg_auditar_plan on public.profiles;
create trigger trg_auditar_plan
  after update of plan, plan_fin on public.profiles
  for each row
  when (old.plan is distinct from new.plan or old.plan_fin is distinct from new.plan_fin)
  execute function public.auditar_cambio_plan();

-- ─── Cambios de la configuración de IA ──────────────────────────────────────

create or replace function public.auditar_cambio_ia()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $f$
declare
  v_actor  uuid := auth.uid();
  v_email  text := nullif(auth.jwt() ->> 'email', '');
  v_origen text := case when auth.uid() is null then 'sistema' else 'admin' end;
begin
  if old.activo is distinct from new.activo then
    insert into public.admin_audit (actor_id, actor_email, origen, accion, antes, despues)
    values (v_actor, v_email, v_origen, 'ia_estado',
            jsonb_build_object('activo', old.activo),
            jsonb_build_object('activo', new.activo));
  end if;

  if old.presupuesto_diario_usd is distinct from new.presupuesto_diario_usd
     or old.presupuesto_mensual_usd is distinct from new.presupuesto_mensual_usd then
    insert into public.admin_audit (actor_id, actor_email, origen, accion, antes, despues)
    values (v_actor, v_email, v_origen, 'ia_presupuesto',
            jsonb_build_object('diario_usd', old.presupuesto_diario_usd, 'mensual_usd', old.presupuesto_mensual_usd),
            jsonb_build_object('diario_usd', new.presupuesto_diario_usd, 'mensual_usd', new.presupuesto_mensual_usd));
  end if;

  return null;
exception when others then
  raise warning 'auditar_cambio_ia: %', sqlerrm;
  return null;
end
$f$;

revoke execute on function public.auditar_cambio_ia() from public, anon, authenticated;

drop trigger if exists trg_auditar_ia on public.ai_config;
create trigger trg_auditar_ia
  after update on public.ai_config
  for each row
  execute function public.auditar_cambio_ia();

-- ─── Exportaciones (las anota el panel) ─────────────────────────────────────

create or replace function public.admin_registrar(p_accion text, p_detalle jsonb default '{}'::jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $f$
begin
  if auth.uid() is null
     or not exists (select 1 from public.admin_users a where a.user_id = auth.uid()) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_accion is distinct from 'exportacion' then
    raise exception 'Acción no permitida' using errcode = '22023';
  end if;
  insert into public.admin_audit (actor_id, actor_email, origen, accion, despues)
  values (auth.uid(), nullif(auth.jwt() ->> 'email', ''), 'admin', p_accion, p_detalle);
end
$f$;

revoke execute on function public.admin_registrar(text, jsonb) from public, anon;
grant execute on function public.admin_registrar(text, jsonb) to authenticated, service_role;
