-- ════════════════════════════════════════════════════════════════
--  OC 1095 (Lipiner S.A.): Est. Llegada 02/12 → 01/12/2026
--
--  La Est. Llegada no se guarda: es fecha de la orden + demora_dias.
--  La OC es del 30/11 con demora 2 → 02/12. Bajando la demora a 1
--  queda 01/12, sin tocar la fecha de emisión de la orden.
--  Son 5 renglones (ids 1014–1018), ninguno recibido todavía.
-- ════════════════════════════════════════════════════════════════

update public.pedidos
   set demora_dias = 1
 where n_orden = '1095'
   and proveedor = 'Lipiner S.A.'
   and fecha = '2026-11-30';

-- Control: tienen que salir 5 filas con est = 2026-12-01
select id, n_orden, fecha, demora_dias, fecha + demora_dias as est
  from public.pedidos
 where n_orden = '1095'
 order by id;
