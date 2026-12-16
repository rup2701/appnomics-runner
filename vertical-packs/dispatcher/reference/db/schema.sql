-- One database per shop, as every Appnomics site has. Neon supports btree_gist.
create extension if not exists btree_gist;

create table techs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  skills text[] not null default '{}',
  licenses text[] not null default '{}',
  zips text[] not null default '{}'
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  name text,
  phone text not null unique,
  opted_out_at timestamptz,
  marketing_consent_at timestamptz
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  status text not null default 'new' check (status in ('new','needs_person','offered','booked','on_the_way','in_progress','done','canceled')),
  urgency text not null default 'needs_person' check (urgency in ('emergency','needs_person','soon','routine')),
  message text not null,               -- the customer's own words, never rewritten
  reading jsonb,                       -- what the model took from them, kept apart
  skill text,
  zip text,
  equipment text,                      -- in the customer's words
  created_at timestamptz not null default now(),
  done_at timestamptz
);

-- A lock on a row cannot protect a booking that does not exist yet. This rule can: two live bookings for one tech never overlap.
create table bookings (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id),
  tech_id uuid not null references techs(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  arrive_from timestamptz not null,
  arrive_by timestamptz not null,
  canceled_at timestamptz,
  check (ends_at > starts_at),
  check (arrive_by >= arrive_from),
  constraint no_double_booking exclude using gist (tech_id with =, tstzrange(starts_at, ends_at, '[)') with &&) where (canceled_at is null)
);
create unique index one_live_booking_per_job on bookings (job_id) where canceled_at is null;

create table messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id),
  customer_id uuid not null references customers(id),
  direction text not null check (direction in ('in','out')),
  kind text not null,
  body text not null,
  dedupe_key text unique,              -- messageKey(), or the provider's id for a message that came in
  status text not null default 'waiting' check (status in ('waiting','sent','failed','blocked','received')),
  created_at timestamptz not null default now()
);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id),
  action jsonb not null,               -- exactly what will happen if approved
  reason text not null,
  decision text check (decision in ('approved','changed','declined')),
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check ((decision is null) = (decided_at is null))
);

-- Every change to a job, by whom and why. Only added to.
create table job_events (
  id bigint generated always as identity primary key,
  job_id uuid not null references jobs(id),
  actor text not null check (actor in ('system','customer','tech','dispatcher')),
  from_status text,
  to_status text,
  note text not null,
  created_at timestamptz not null default now()
);
