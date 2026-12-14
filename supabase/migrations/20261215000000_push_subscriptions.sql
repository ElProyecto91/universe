-- ============================================================
-- Semitua — Recordatorio diario (notificaciones push)
-- ============================================================
-- Una fila por dispositivo que ha aceptado el aviso diario.
-- Solo personas con sesión iniciada: el aviso es un servicio de la cuenta.
--
-- Qué guarda y para qué:
--   endpoint, p256dh, auth  La dirección del servicio push del navegador y las
--                           claves públicas con las que se cifra cada aviso.
--                           Sin ellas no se puede enviar nada.
--   idioma                  Idioma del aviso (uno de los seis de la app).
--   zona                    Zona horaria IANA del dispositivo («Europe/Madrid»):
--                           el aviso llega por la mañana de esa persona.
--   ultimo_envio            Día local del último aviso enviado (evita repetir).
--   fallos                  Envíos fallidos seguidos; con 5 se desactiva solo.
--
-- Quien escribe en `ultimo_envio` y `fallos` es el servidor (service role):
-- el cliente no puede tocarlos. Idempotente.
-- ============================================================

create table if not exists public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  endpoint      text not null,
  p256dh        text not null,
  auth          text not null,
  idioma        text not null default 'es',
  zona          text not null default 'UTC',
  activo        boolean not null default true,
  ultimo_envio  date,
  fallos        smallint not null default 0,
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now(),
  constraint push_subscriptions_endpoint_key unique (endpoint),
  constraint push_subscriptions_endpoint_https check (endpoint like 'https://%' and length(endpoint) <= 2048),
  constraint push_subscriptions_claves_largo check (length(p256dh) <= 256 and length(auth) <= 128),
  constraint push_subscriptions_idioma_check check (idioma in ('es', 'en', 'pt', 'fr', 'it', 'de')),
  constraint push_subscriptions_zona_largo check (length(zona) between 1 and 64)
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
create index if not exists push_subscriptions_activo_idx on public.push_subscriptions (activo) where activo;

alter table public.push_subscriptions enable row level security;

-- Cada persona ve, crea y borra solo sus dispositivos.
drop policy if exists "push_select_propias" on public.push_subscriptions;
create policy "push_select_propias" on public.push_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "push_insert_propias" on public.push_subscriptions;
create policy "push_insert_propias" on public.push_subscriptions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "push_update_propias" on public.push_subscriptions;
create policy "push_update_propias" on public.push_subscriptions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "push_delete_propias" on public.push_subscriptions;
create policy "push_delete_propias" on public.push_subscriptions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Permisos por columna: el invitado no entra; la persona solo escribe lo suyo y no
-- puede tocar `activo`, `ultimo_envio` ni `fallos` (los gestiona el servidor).
revoke all on public.push_subscriptions from anon, authenticated;
grant select on public.push_subscriptions to authenticated;
grant delete on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, p256dh, auth, idioma, zona) on public.push_subscriptions to authenticated;
grant update (idioma, zona) on public.push_subscriptions to authenticated;

-- Mantiene `actualizado` al día en cada cambio.
create or replace function public.push_subscriptions_tocar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado := now();
  return new;
end;
$$;

drop trigger if exists push_subscriptions_tocar on public.push_subscriptions;
create trigger push_subscriptions_tocar
  before update on public.push_subscriptions
  for each row execute function public.push_subscriptions_tocar();
