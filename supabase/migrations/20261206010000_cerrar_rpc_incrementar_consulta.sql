-- ============================================================================
-- Semitua — Cerrar la RPC del contador de consultas (2026-12-06).
--
-- APLICAR SOLO DESPUÉS de fusionar el PR que quita las llamadas del navegador a
-- esta función y de desplegar la Edge Function `gemini` v8, que pasa a llevar
-- el contador diario (profiles.consultas_hoy) desde el servidor. Si se aplica
-- antes, el frontend antiguo seguirá llamando a una función que ya no puede
-- ejecutar y el contador de pantalla dejará de moverse.
--
-- Qué cierra: `incrementar_consulta` es SECURITY DEFINER y estaba expuesta por
-- /rest/v1/rpc a cualquier usuario con sesión. Solo debe usarla el servidor.
-- `es_admin()` tampoco necesita ser pública: el trigger que la usa es SECURITY
-- DEFINER y la ejecuta con los permisos de su propietario, y las políticas
-- comprueban admin_users directamente.
-- Idempotente.
-- ============================================================================

revoke execute on function public.incrementar_consulta(uuid) from public, anon, authenticated;
grant execute on function public.incrementar_consulta(uuid) to service_role;

revoke execute on function public.es_admin() from public, anon, authenticated;
grant execute on function public.es_admin() to service_role;
