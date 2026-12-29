-- "Friends" area (/app/friends): its own database, set in FRIENDS_DATABASE_URL.
-- Run it with "npm run friends:setup", never on the member-card database.
-- Safe to run again: it only adds what is missing. New columns for tables that
-- already exist go at the end, as "alter table ... add column if not exists".

create table if not exists friend_members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  -- new: still filling in her profile · pending: waiting for the team · approved
  status text not null default 'new' check (status in ('new', 'pending', 'approved')),
  hidden boolean not null default false,
  -- She ticked "I'm in the Lync WhatsApp group"; a person checks it.
  says_whatsapp boolean not null default false,
  -- Until then she can read the groups but not write in them.
  groups_muted_until timestamptz,
  -- Set together when she ticks the three boxes; consent_version says which text she saw.
  consented_at timestamptz,
  consent_version text,
  team_note text,
  first_name text,
  country text,
  neighbourhood text,
  here_from date,
  here_until date,
  types text[] not null default '{}',
  hobbies text[] not null default '{}',
  looking_for text[] not null default '{}',
  about text not null default '',
  events text[] not null default '{}',
  -- "Get to know me": [{"q": question id, "a": her answer}], in her order.
  answers jsonb not null default '[]',
  -- Her own words (name, neighbourhood, about, answers) as the team last approved
  -- them, to point out what changed since and to put them back if needed.
  checked jsonb not null default '{}',
  -- Goes up with every edit, so the team can only approve the version they read.
  rev integer not null default 1,
  -- Set by the team: nobody sees her and she can't do anything until it is lifted.
  paused_at timestamptz,
  -- What the email list and the bookings said. Null: could not check (yet).
  known text,
  -- How many new girls she may meet. Only the team can change it.
  plan text not null default 'free' check (plan in ('free', 'plus')),
  -- Since when something of hers waits for the team. Null: nothing waits.
  waiting_since timestamptz,
  -- The assistant's word on version helper_rev of her text, and the version it said yes to.
  helper_label text,
  helper_note text,
  helper_rev integer,
  text_ok_rev integer,
  -- A person looked at the waiting photo and wasn't sure.
  photo_unsure boolean not null default false,
  learning text[] not null default '{}',
  -- photo_id is what members see; a replacement waits in new_photo_id.
  photo_id uuid,
  new_photo_id uuid,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  last_seen_at timestamptz not null default now(),
  -- Emails she can switch off, and the secret in the link that does it.
  mail_hi boolean not null default true,
  mail_match boolean not null default true,
  mail_fresh boolean not null default true,
  mail_token uuid not null default gen_random_uuid()
);

create table if not exists friend_photos (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references friend_members(id) on delete cascade,
  image bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists friend_photos_member_idx on friend_photos (member_id);

-- One sign-in code per email at a time, apart for members and team. Only a hash is kept.
create table if not exists friend_codes (
  purpose text not null check (purpose in ('member', 'team')),
  email text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  primary key (purpose, email)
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

-- The matches she was given. How many and how often: src/lib/friends/plans.ts
create table if not exists friend_picks (
  id bigserial primary key,
  member_id uuid not null references friend_members(id) on delete cascade,
  other_id uuid not null references friend_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (member_id, other_id)
);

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

-- Group chats (switched off unless FRIENDS_GROUPS=on). The list of groups itself is in src/lib/friends/options.ts.
-- Which of them are open; no row means closed. The team's switches at /admin/friends.
create table if not exists friend_open_groups (
  group_slug text primary key,
  opened_at timestamptz not null default now()
);

create table if not exists friend_group_members (
  group_slug text not null,
  member_id uuid not null references friend_members(id) on delete cascade,
  -- The latest message when she joined: she only sees later ones.
  joined_after bigint not null,
  read_id bigint not null,
  -- Taken out by the team: she can't read, write or rejoin.
  removed boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (group_slug, member_id)
);
create index if not exists friend_group_members_member_idx on friend_group_members (member_id);

create table if not exists friend_group_messages (
  id bigserial primary key,
  group_slug text not null,
  sender_id uuid not null references friend_members(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists friend_group_messages_group_idx on friend_group_messages (group_slug, id);

-- transcript is a copy of the chat made when she reports it. The admin page
-- reads this copy and never the private chats themselves. A report outlives a deleted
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
  -- Copy of her text and answers at that moment.
  profile jsonb,
  -- Only for a reported group message.
  group_slug text,
  message_id bigint,
  -- Safety, threats, harassment or under 18.
  urgent boolean not null default false,
  -- When every team email got the alert. The daily job tries again while null.
  alerted_at timestamptz,
  -- The assistant's word. It never closes a report.
  helper_label text,
  helper_note text,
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

-- Emails that may come in while FRIENDS_ACCESS is "invite".
create table if not exists friend_invites (
  email text primary key,
  added_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists friend_team_sessions (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null
);

-- Who on the team did what. "about" is a first name or short note, never a chat or an email address.
create table if not exists friend_team_log (
  id bigserial primary key,
  email text not null,
  action text not null,
  about text not null default '',
  created_at timestamptz not null default now()
);

-- Small on/off switches for the team page. No row means on.
create table if not exists friend_switches (
  name text primary key,
  is_on boolean not null
);

-- One line per email that must never go out twice.
create table if not exists friend_sent (
  key text primary key,
  created_at timestamptz not null default now()
);

-- Phones that may get a notification: one per signed-in browser, only after she asked for it.
-- Tied to her session, so signing out, being removed or deleting her account deletes the address too.
create table if not exists friend_push (
  session_hash text primary key references friend_sessions(token_hash) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- "Share your ideas": what a member told the team. Goes when her account does.
create table if not exists friend_feedback (
  id bigserial primary key,
  member_id uuid not null references friend_members(id) on delete cascade,
  kind text not null check (kind in ('idea', 'problem', 'love')),
  body text not null check (char_length(body) between 1 and 1000),
  may_reply boolean not null default false,
  created_at timestamptz not null default now(),
  -- When someone on the team was done with it. Null: new.
  done_at timestamptz
);
create index if not exists friend_feedback_member_idx on friend_feedback (member_id);
