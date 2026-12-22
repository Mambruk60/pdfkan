-- Papercut clone schema
-- Server side: commerce only (documents never reach a server).
-- On-device data lives in IndexedDB; its stores are documented at the bottom.

-- ---------------------------------------------------------------------------
-- Commerce (Postgres)
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

create table purchases (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'stripe',
  -- one purchase per checkout session; the unique key makes webhook retries idempotent
  provider_session_id text not null,
  provider_payment_intent text,
  email text not null,
  sku text not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null check (char_length(currency) = 3),
  status text not null default 'paid'
    check (status in ('paid', 'refunded', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  refunded_at timestamptz,
  constraint purchases_provider_session unique (provider_session_id)
);
create index purchases_email_idx on purchases (email);
create index purchases_created_at_idx on purchases (created_at);

create table license_keys (
  id uuid primary key default gen_random_uuid(),
  -- keep the key if a purchase row is ever removed; the buyer paid for it
  purchase_id uuid references purchases (id) on delete set null,
  -- the payload the app verifies offline with an embedded Ed25519 public key
  key text not null unique,
  signature text not null,
  sku text not null,
  status text not null default 'active'
    check (status in ('active', 'revoked')),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index license_keys_purchase_idx on license_keys (purchase_id);
create index license_keys_sku_idx on license_keys (sku);

-- raw webhook log: lets a failed delivery be replayed without guessing
create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_event_id text not null unique,
  type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
create index webhook_events_unprocessed_idx on webhook_events (created_at)
  where processed_at is null;

-- Access rules: no end-user auth exists. Server routes use the service role;
-- enable RLS on all three tables with no anon/authenticated policies so the
-- public API key can read nothing. Admins work from the Stripe dashboard and
-- the database console.
-- alter table purchases enable row level security;
-- alter table license_keys enable row level security;
-- alter table webhook_events enable row level security;

-- ---------------------------------------------------------------------------
-- On-device stores (IndexedDB, database "papercut", version 1)
-- ---------------------------------------------------------------------------
-- history   { id, fileName, toolId, outputName, mime, byteLength,
--             bytes: Blob, createdAt }
--           indexes: createdAt, toolId
--           capped by bytes (default 200 MB) and by the history limit setting
--           (5/10/20/50/unlimited); auto-wipe deletes on a schedule.
-- settings  { key: 'settings', value: {
--               theme: 'light' | 'dark' | 'system',
--               haptics: boolean, autoDownload: boolean,
--               defaultAuthor: string, autoWipeHistory: boolean,
--               historyLimit: 5 | 10 | 20 | 50 | 0 /* 0 = unlimited */,
--               license: { key, signature } | null } }
-- signatures { id, png: Blob, createdAt }
--           indexes: createdAt
