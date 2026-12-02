-- Un solo pedido de arrepentimiento abierto por mail y número de operación: un doble envío (o un
-- reintento después de un timeout) devuelve el mismo código en vez de duplicar la fila.
create unique index withdrawal_requests_open_unique on public.withdrawal_requests (email, operation_id) where status = 'open';
