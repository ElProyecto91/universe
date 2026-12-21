-- ============================================================================
-- Semitua — Opiniones de la beta
--
-- Un canal sencillo para que quien prueba la beta cuente qué falla o qué echa en falta, sin salir
-- de la app. Solo se guarda lo que la persona escribe a propósito, el tipo (fallo, idea u otro), la
-- ruta de la pantalla donde estaba (solo la ruta, nunca «?» ni «#») y su idioma. Si tenía sesión se
-- guarda su identificador (y se borra con la cuenta); si no, queda anónima.
--
-- Quién ve qué: cualquiera puede ESCRIBIR (con longitudes acotadas); SOLO una administradora puede
-- LEER; nadie puede modificar ni borrar desde la aplicación.
-- El código nuevo funciona sin esta migración: el formulario avisa de que no pudo enviarse y el
-- panel dice «Aún no activado». Aditiva e idempotente.
-- ============================================================================

create table if not exists public.beta_opiniones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('fallo', 'idea', 'otro')),
  mensaje text not null check (char_length(mensaje) between 3 and 1000),
  ruta text check (ruta is null or char_length(ruta) <= 60),
  idioma text check (idioma is null or char_length(idioma) <= 8)
);

create index if not exists idx_beta_opiniones_fecha on public.beta_opiniones (created_at desc);

alter table public.beta_opiniones enable row level security;

revoke all on table public.beta_opiniones from anon, authenticated;
grant insert on table public.beta_opiniones to anon, authenticated;
grant select on table public.beta_opiniones to authenticated;

drop policy if exists "beta_opiniones_insert" on public.beta_opiniones;
create policy "beta_opiniones_insert" on public.beta_opiniones for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "beta_opiniones_select" on public.beta_opiniones;
create policy "beta_opiniones_select" on public.beta_opiniones for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
