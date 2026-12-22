-- Esquema de Pasionaria (Postgres / Neon). Se puede ejecutar más de una vez.

create table if not exists admins (
  id            serial primary key,
  usuario       text not null unique,
  nombre        text,
  password_hash text not null,
  creado_en     timestamptz not null default now()
);

create table if not exists pedidos (
  id               serial primary key,
  -- ID visible del pedido: PAS-00001, PAS-00002, ...
  codigo           text generated always as ('PAS-' || lpad(id::text, 5, '0')) stored,
  canal            text not null default 'minorista' check (canal in ('minorista', 'mayorista')),
  estado           text not null default 'nuevo' check (estado in ('nuevo', 'confirmado', 'entregado', 'cancelado')),
  cliente_nombre   text not null,
  cliente_telefono text not null,
  forma_pago       text,
  notas            text,
  total            numeric(12, 2) not null default 0,
  total_completo   boolean not null default true,
  recargo_pct      numeric(6, 2),
  creado_por       integer references admins (id) on delete set null,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

create unique index if not exists pedidos_codigo_idx on pedidos (codigo);
create index if not exists pedidos_creado_en_idx on pedidos (creado_en desc);
create index if not exists pedidos_estado_idx on pedidos (estado);

create table if not exists pedido_items (
  id              serial primary key,
  pedido_id       integer not null references pedidos (id) on delete cascade,
  producto_id     text,
  nombre          text not null,
  categoria       text,
  presentacion    text,
  cantidad        numeric(10, 2) not null check (cantidad > 0),
  precio_base     numeric(12, 2),
  precio_unitario numeric(12, 2),
  subtotal        numeric(12, 2)
);

create index if not exists pedido_items_pedido_idx on pedido_items (pedido_id);

create table if not exists config (
  clave text primary key,
  valor text not null
);

insert into config (clave, valor) values ('recargo_mayorista', '20') on conflict (clave) do nothing;

create table if not exists login_fallidos (
  usuario   text not null,
  creado_en timestamptz not null default now()
);

create index if not exists login_fallidos_idx on login_fallidos (usuario, creado_en);

-- Pedidos a proveedor: cada pedido de cliente puede estar en uno solo.
create table if not exists pedidos_proveedor (
  id         serial primary key,
  codigo     text generated always as ('PROV-' || lpad(id::text, 5, '0')) stored,
  creado_por integer references admins (id) on delete set null,
  creado_en  timestamptz not null default now()
);

alter table pedidos add column if not exists pedido_proveedor_id integer references pedidos_proveedor (id);

create index if not exists pedidos_proveedor_idx on pedidos (pedido_proveedor_id);

-- Precios del pedido a proveedor, como estaban al cerrarlo.
alter table pedidos_proveedor add column if not exists total numeric(14, 2);
alter table pedidos_proveedor add column if not exists total_efectivo numeric(14, 2);
alter table pedidos_proveedor add column if not exists ajuste_pct numeric(6, 2);
alter table pedidos_proveedor add column if not exists total_completo boolean;
alter table pedidos_proveedor add column if not exists detalle jsonb;
