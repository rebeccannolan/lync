-- The creator program (/creators and /admin/creators). Lives in the member-card
-- database (DATABASE_URL), next to partners and redemptions. Never in the friends one.
-- Run once: npm run creators:setup
-- Only adds what is missing. Safe to run again; it never changes or deletes a row.

create table if not exists creators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  tiktok text not null default '',
  instagram text not null default '',
  best_video text not null,
  neighborhood text not null,
  -- What she ticked, and when.
  adult boolean not null check (adult),
  agreed_to text not null,
  agreed_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'active', 'not_yet')),
  -- Filled in by hand by the team.
  usual_views integer check (usual_views >= 0),
  engagement numeric(5, 2) check (engagement between 0 and 100),
  posts_week numeric(4, 1) check (posts_week >= 0),
  note text not null default '',
  -- Her own page (step 2): "first" is one event for one video, "creator" has her own code.
  level text not null default 'first' check (level in ('first', 'creator')),
  code text unique,
  created_at timestamptz not null default now()
);
create index if not exists creators_status_idx on creators (status, created_at desc);
-- Two girls with the same email can't both be active: she will sign in with it.
create unique index if not exists creators_active_email_idx on creators (email) where status = 'active';

create table if not exists creator_screenshots (
  creator_id uuid primary key references creators(id) on delete cascade,
  image bytea not null
);

-- One date of an event, with its free places. Name, date and place are copied from Acuity.
create table if not exists creator_events (
  id uuid primary key default gen_random_uuid(),
  acuity_id text not null unique,
  slug text not null,
  title text not null,
  place text not null,
  starts_at timestamptz not null,
  places integer not null default 0,
  taken integer not null default 0,
  -- The database itself refuses one girl too many.
  constraint creator_events_not_over check (taken >= 0 and taken <= places)
);

create table if not exists creator_invites (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references creators(id) on delete cascade,
  event_id uuid not null references creator_events(id),
  status text not null default 'invited' check (status in ('invited', 'coming', 'done')),
  video_due date not null,
  stories integer not null default 0 check (stories between 0 and 20),
  video_url text not null default '',
  invited_at timestamptz not null default now(),
  reminded_at timestamptz,
  -- For the to-do list on her own page (step 2).
  said_yes_at timestamptz,
  brief_read_at timestamptz,
  video_sent_at timestamptz,
  video_views integer check (video_views >= 0),
  unique (creator_id, event_id)
);
create index if not exists creator_invites_event_idx on creator_invites (event_id);

-- Every email the team sent her. test = written down only, never sent.
create table if not exists creator_emails (
  id bigserial primary key,
  creator_id uuid not null references creators(id) on delete cascade,
  kind text not null check (kind in ('invite', 'remind', 'not_yet')),
  subject text not null,
  body text not null,
  test boolean not null,
  created_at timestamptz not null default now()
);

-- The table "how many views for which event", as the team last saved it.
create table if not exists creator_settings (
  key text primary key,
  value text not null
);

-- Against spam. Holds scrambled addresses only, for two days.
create table if not exists creator_limits (
  key text not null,
  bucket bigint not null,
  count integer not null default 1,
  created_at timestamptz not null default now(),
  primary key (key, bucket)
);

-- ── Step 2, her own page. Nothing on the site uses these yet. ──

create table if not exists creator_payouts (
  id uuid primary key default gen_random_uuid(),
  -- Payments stay for the accounts when her other details are deleted.
  creator_id uuid references creators(id) on delete set null,
  amount_cents integer not null check (amount_cents >= 0),
  due_on date not null,
  paid_at timestamptz
);

create table if not exists creator_sales (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references creators(id) on delete set null,
  -- The booking number, so the same sale never counts twice.
  booking_id text not null unique,
  event_title text not null,
  code text not null,
  amount_cents integer not null check (amount_cents >= 0),
  commission_cents integer not null check (commission_cents >= 0),
  sold_at timestamptz not null,
  payout_id uuid references creator_payouts(id) on delete set null
);
create index if not exists creator_sales_creator_idx on creator_sales (creator_id, sold_at desc);

create table if not exists creator_codes (
  email text primary key,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null
);

create table if not exists creator_sessions (
  token_hash text primary key,
  creator_id uuid not null references creators(id) on delete cascade,
  expires_at timestamptz not null
);
