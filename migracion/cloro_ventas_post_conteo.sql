-- ============================================================
--  PREVISION CLORO  ·  lo vendido despues del conteo, en su semana
--
--  El stock arranca del conteo (cl_stock_inicial.fecha) y las ventas se
--  guardan POR SEMANA. En la semana del conteo el modulo no sabe que
--  parte se vendio antes de contar (ya descontada por el conteo) y que
--  parte despues (hay que restarla), asi que no restaba nada.
--
--  Era cierto mientras las ventas cargadas terminaban el dia del conteo.
--  El conteo de 2026-27 fue el martes 08/09/2026 y el listado completo
--  trajo tambien del 9 al 13/9: ~380 unidades entre todos los productos
--  (36 de Regulador PH MAS) que no se descontaban de ningun lado.
--
--  `ventas_post` = unidades vendidas DESPUES del dia del conteo y hasta el
--  domingo de esa semana. La calcula el importador con las fechas de las
--  facturas (que cl_ventas pierde al agrupar por semana).
--    null = no se sabe todavia: el modulo avisa y se comporta como antes.
--    Puede ser negativa (notas de credito), por eso no lleva check.
--  Si se cambia la FECHA del conteo, la pantalla la vuelve a null.
--
--  Columna nueva en una tabla que ya tiene RLS y grants: no hace falta
--  tocar permisos.
-- ============================================================

alter table public.cl_stock_inicial
  add column if not exists ventas_post numeric;

comment on column public.cl_stock_inicial.ventas_post is
  'Unidades vendidas despues de `fecha` y hasta el domingo de esa semana de temporada. null = no se sabe.';

-- Control: la columna existe y arranca vacia en todas las filas.
select t.nombre, count(*) as conteos, count(s.ventas_post) as con_ventas_post
  from public.cl_stock_inicial s
  join public.cl_temporadas t on t.id = s.temporada_id
 group by t.nombre order by t.nombre;
