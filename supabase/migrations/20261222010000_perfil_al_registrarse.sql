-- ============================================================================
-- Semitua — Un perfil por cada persona registrada
--
-- Hasta ahora la fila de `profiles` solo la creaba el cliente al terminar el onboarding
-- (`guardarPerfil`). Quien se registraba con correo (o con Google) y no llegaba a terminarlo
-- existía en `auth.users` pero NO en `profiles`: no salía en /admin → Personas, no se le podía
-- dar Premium y los contadores de personas se quedaban cortos.
--
-- Esta migración:
--   1. crea el perfil en el mismo momento del registro (trigger sobre auth.users), con el correo
--      y, si el proveedor lo da, el nombre. El plan siempre nace «free»;
--   2. crea los perfiles que faltan de quien ya estaba registrada y rellena el correo que falte.
-- El trigger nunca puede impedir un registro: si algo falla, avisa y deja pasar a la persona
-- (el onboarding sigue pudiendo crear el perfil, como antes).
-- Aditiva e idempotente.
-- ============================================================================

create or replace function public.crear_perfil_al_registrarse()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  insert into public.profiles (id, email, name, language)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    'es'
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  raise warning 'crear_perfil_al_registrarse: % (%)', sqlerrm, sqlstate;
  return new;
end $function$;

-- Es una función de trigger: no debe poder llamarse desde la API.
revoke all on function public.crear_perfil_al_registrarse() from public, anon, authenticated;

drop trigger if exists trg_crear_perfil_al_registrarse on auth.users;
create trigger trg_crear_perfil_al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil_al_registrarse();

-- Quien ya estaba registrada y no tiene perfil.
insert into public.profiles (id, email, name, language)
select u.id, u.email, coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', ''), 'es'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- Perfiles antiguos sin correo (el panel busca por correo).
update public.profiles p
   set email = u.email
  from auth.users u
 where u.id = p.id and p.email is null and u.email is not null;
