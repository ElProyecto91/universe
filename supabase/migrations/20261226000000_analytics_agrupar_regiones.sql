-- Semitua — Medición: botón «Regiones» de Explorar Tradiciones
-- Añade el evento `agrupar_regiones` (sin detalle) a la vista de acciones del panel.
-- La tabla no necesita cambios: la política de inserción ya admite cualquier nombre de evento de hasta 40 caracteres.
-- Idempotente. El código nuevo funciona aunque esta migración aún no esté aplicada (el evento se guarda; solo falta verlo en la vista).

create or replace view public.v_acciones as
  select evento,
         coalesce(detalle, '') as detalle,
         count(*) as veces,
         count(distinct session_id) as sesiones
  from public.v_eventos_30d
  where evento in ('instalacion_pwa', 'compartir', 'escucha_voz', 'fallo_ia', 'registro_enviado',
                   'sesion_iniciada', 'lista_espera', 'push_activado', 'lilith_calculada', 'agrupar_regiones')
  group by evento, coalesce(detalle, '')
  order by count(*) desc;
alter view public.v_acciones set (security_invoker = true);
