-- "Friends" area (/app/friends). In test mode this runs in a local file
-- database. It has NOT been run on the hosted database. Safe to re-run.

create table if not exists friend_members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  -- new: still filling in her profile · pending: waiting for the team · approved
  status text not null default 'new' check (status in ('new', 'pending', 'approved')),
  hidden boolean not null default false,
  -- Set together when she ticks the three boxes; consent_version says which text she saw.
  consented_at timestamptz,
  consent_version text,
  team_note text,
  first_name text,
  country text,
  neighbourhood text,
  here_from date,
  here_until date,
  occupation text,
  hobbies text[] not null default '{}',
  looking_for text[] not null default '{}',
  about text not null default '',
  events text[] not null default '{}',
  -- photo_id is what members see; a replacement waits in new_photo_id.
  photo_id uuid,
  new_photo_id uuid,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  last_seen_at timestamptz not null default now()
);

create table if not exists friend_photos (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references friend_members(id) on delete cascade,
  image bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists friend_photos_member_idx on friend_photos (member_id);

-- One sign-in code per email at a time. Only a hash is kept.
create table if not exists friend_codes (
  email text primary key,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null
);

create table if not exists friend_sessions (
  token_hash text primary key,
  member_id uuid not null references friend_members(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists friend_hellos (
  from_id uuid not null references friend_members(id) on delete cascade,
  to_id uuid not null references friend_members(id) on delete cascade,
  kind text not null check (kind in ('hi', 'later')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id)
);
create index if not exists friend_hellos_to_idx on friend_hellos (to_id);

create table if not exists friend_chats (
  id uuid primary key default gen_random_uuid(),
  a_id uuid not null references friend_members(id) on delete cascade,
  b_id uuid not null references friend_members(id) on delete cascade,
  a_read bigint not null default 0,
  b_read bigint not null default 0,
  created_at timestamptz not null default now(),
  unique (a_id, b_id),
  check (a_id < b_id)
);
create index if not exists friend_chats_b_idx on friend_chats (b_id);

create table if not exists friend_messages (
  id bigserial primary key,
  chat_id uuid not null references friend_chats(id) on delete cascade,
  sender_id uuid not null references friend_members(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists friend_messages_chat_idx on friend_messages (chat_id, id);

create table if not exists friend_blocks (
  blocker_id uuid not null references friend_members(id) on delete cascade,
  blocked_id uuid not null references friend_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
create index if not exists friend_blocks_blocked_idx on friend_blocks (blocked_id);

-- transcript is a copy of the chat made when she reports it. The admin page
-- reads this copy and never the chats themselves. A report outlives a deleted
-- account so nobody can delete her way out of one.
create table if not exists friend_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references friend_members(id) on delete set null,
  reported_id uuid references friend_members(id) on delete set null,
  reporter_name text not null,
  reported_name text not null,
  reported_email text not null,
  reason text not null,
  details text not null default '',
  transcript jsonb,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- People the team removed: only a fingerprint of the email, so she can't rejoin with it.
create table if not exists friend_banned (
  email_hash text primary key,
  created_at timestamptz not null default now()
);

create table if not exists friend_limits (
  key text not null,
  bucket bigint not null,
  count integer not null default 1,
  created_at timestamptz not null default now(),
  primary key (key, bucket)
);

-- Test mode only: emails land here instead of being sent.
create table if not exists friend_test_emails (
  id bigserial primary key,
  email text not null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now()
);
