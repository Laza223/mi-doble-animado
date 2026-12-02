-- Mi Doble Animado: interesados, visitas, pedidos y descargas.
-- La base se toca solo desde el servidor (service role). RLS prendido y sin políticas: anon y
-- authenticated no ven nada aunque alguien consiga la clave pública.

-- De qué cuenta de Instagram vino (`?de=`). `directo` = sin marca o con una que no conocemos.
create domain public.traffic_source as text check (value in ('futbol', 'marcas', 'terror', 'directo'));

-- Etapa 1: el que no compra deja el mail.
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- La cuenta de la PRIMERA vez que dejó el mail (un segundo envío no la pisa).
  source public.traffic_source not null default 'directo',
  created_at timestamptz not null default now()
);

-- Una fila por visita, sin datos personales: solo de dónde vino y cuándo.
create table public.visits (
  id bigint generated always as identity primary key,
  source public.traffic_source not null default 'directo',
  created_at timestamptz not null default now()
);
create index visits_created_at_idx on public.visits (created_at);

-- Etapa 2: la compra del kit (un solo producto).
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- El link único de la descarga (/descarga/<access_token>). 32 bytes al azar en base64url.
  access_token text not null unique check (access_token ~ '^[A-Za-z0-9_-]{43}$'),
  -- El precio vigente al crear el pedido (lanzamiento o regular). El pago se compara contra esto.
  amount_cents integer not null check (amount_cents > 0),
  customer_email text not null check (char_length(customer_email) <= 254 and customer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source public.traffic_source not null default 'directo',
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'approved', 'rejected', 'refunded', 'charged_back')),
  -- La order de Mercado Pago del link de pago abierto (API de Orders, `ORD…`), el link y hasta cuándo vale:
  -- un reintento reusa este en vez de abrir otro cobro.
  mp_order_id text,
  checkout_url text check (checkout_url is null or checkout_url ~ '^https?://'),
  checkout_expires_at timestamptz,
  -- La order de Mercado Pago que aprobó el pedido. Única: un cobro no puede aprobar dos pedidos.
  paid_mp_order_id text unique,
  -- Número de operación del comprobante de Mercado Pago: con él y el mail se recupera la descarga.
  mp_operation_id text,
  paid_at timestamptz,
  -- Comprobante del mail con el link (sirve ante un contracargo).
  link_emailed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_paid_has_payment check (
    payment_status not in ('approved', 'refunded', 'charged_back') or (paid_mp_order_id is not null and paid_at is not null)
  )
);
-- El contador de accesos cuenta los aprobados.
create index orders_payment_status_idx on public.orders (payment_status);
create index orders_operation_idx on public.orders (mp_operation_id) where mp_operation_id is not null;

-- Cada descarga queda registrada con fecha (comprobante de entrega).
create table public.downloads (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete restrict,
  file text not null check (file in ('zip', 'pdf')),
  created_at timestamptz not null default now()
);
create index downloads_order_id_idx on public.downloads (order_id);

alter table public.leads enable row level security;
alter table public.visits enable row level security;
alter table public.orders enable row level security;
alter table public.downloads enable row level security;
revoke all on public.leads, public.visits, public.orders, public.downloads from anon, authenticated;
-- Solo el servidor (service_role) toca las tablas. Explícito: los proyectos nuevos de Supabase pueden no dar
-- permisos automáticos a las tablas nuevas.
grant select, insert, update, delete on public.leads, public.visits, public.orders, public.downloads to service_role;

-- El kit (ZIP y PDF): bucket privado. Se baja solo con un link firmado que arma el servidor.
insert into storage.buckets (id, name, public)
values ('kit', 'kit', false)
on conflict (id) do nothing;
