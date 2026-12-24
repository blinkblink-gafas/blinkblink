-- blink blink order database (Postgres / Neon). Safe to run more than once:
-- `yarn db:setup` applies it and fills stock counts from data/products.csv.

-- Live stock per color. quantity NULL = not counted yet (sellable, never lowered).
create table if not exists stock (
  sku text primary key,
  quantity integer check (quantity is null or quantity >= 0),
  updated_at timestamptz not null default now()
);

-- One row per paid Stripe Checkout session. Amounts in cents, VAT included.
create table if not exists orders (
  id text primary key,
  stripe_session_id text not null unique,
  status text not null default 'paid' check (status in ('paid', 'shipped', 'cancelled')),
  email text not null,
  phone text,
  shipping jsonb,
  lines jsonb not null,
  subtotal_cents integer not null,
  shipping_cents integer not null,
  total_cents integer not null,
  currency text not null,
  carrier text,
  tracking_number text,
  created_at timestamptz not null default now(),
  shipped_at timestamptz
);

create index if not exists orders_created_at_idx on orders (created_at desc);
