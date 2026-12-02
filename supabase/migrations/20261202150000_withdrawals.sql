-- Botón de arrepentimiento: cada pedido queda guardado con un código de seguimiento que se le muestra
-- a la persona en el momento. Se resuelve a mano (se revisa si hubo descargas y se devuelve por Mercado Pago).
create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  -- Código de seguimiento que ve la persona (ej.: ARR-7K3QX9).
  code text not null unique check (code ~ '^ARR-[A-Z0-9]{6}$'),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Lo que escribió como número de operación (puede no coincidir con ninguna compra).
  operation_id text not null check (char_length(operation_id) between 1 and 80),
  -- El pedido aprobado con ese mail y ese número, si existe.
  order_id uuid references public.orders (id) on delete restrict,
  reason text check (reason is null or char_length(reason) <= 500),
  status text not null default 'open' check (status in ('open', 'refunded', 'rejected')),
  created_at timestamptz not null default now()
);
create index withdrawal_requests_status_idx on public.withdrawal_requests (status);

alter table public.withdrawal_requests enable row level security;
revoke all on public.withdrawal_requests from anon, authenticated;
grant select, insert, update, delete on public.withdrawal_requests to service_role;
