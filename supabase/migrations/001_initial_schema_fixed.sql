-- PrepRoom Initial Schema (fixed ordering)
-- Run this in Supabase SQL Editor

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ============================================================
-- UPDATED_AT function (needed by triggers below)
-- ============================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================
-- PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text not null unique,
  avatar_url text,
  university text,
  bio text,
  timezone text default 'UTC',
  study_interests text[] default '{}',
  default_focus_duration int default 25,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view all profiles"
  on public.profiles for select using (true);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can delete own profile"
  on public.profiles for delete using (auth.uid() = id);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url, onboarding_completed)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- ROOMS (no RLS policies yet — added after room_members exists)
-- ============================================================
create table if not exists public.rooms (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  subject text not null default 'general',
  cover_theme text default 'aurora',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  mode text not null default 'silent' check (mode in ('silent', 'discussion', 'voice')),
  capacity int not null default 10 check (capacity between 2 and 30),
  focus_duration int not null default 25,
  status text not null default 'active' check (status in ('active', 'closed')),
  invite_token text unique default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index rooms_owner_id_idx on public.rooms(owner_id);
create index rooms_status_visibility_idx on public.rooms(status, visibility);
create index rooms_subject_idx on public.rooms(subject);

alter table public.rooms enable row level security;

create trigger rooms_updated_at
  before update on public.rooms
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- ROOM MEMBERS
-- ============================================================
create table if not exists public.room_members (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  unique(room_id, user_id)
);

create index room_members_room_id_idx on public.room_members(room_id);
create index room_members_user_id_idx on public.room_members(user_id);

alter table public.room_members enable row level security;

create policy "Members can view room_members for rooms they're in"
  on public.room_members for select
  using (
    exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id
        and rm.user_id = auth.uid()
    )
    or
    exists (
      select 1 from public.rooms r
      where r.id = room_members.room_id
        and r.visibility = 'public'
    )
  );

create policy "Users can join rooms"
  on public.room_members for insert
  with check (auth.uid() = user_id);

create policy "Owners and mods can update member roles"
  on public.room_members for update
  using (
    exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id
        and rm.user_id = auth.uid()
        and rm.role in ('owner', 'moderator')
    )
  );

create policy "Users can remove themselves; owners/mods can remove others"
  on public.room_members for delete
  using (
    auth.uid() = user_id
    or
    exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id
        and rm.user_id = auth.uid()
        and rm.role in ('owner', 'moderator')
    )
  );

-- ============================================================
-- ROOMS RLS POLICIES (now that room_members exists)
-- ============================================================
create policy "Anyone can view public active rooms"
  on public.rooms for select
  using (visibility = 'public' and status = 'active');

create policy "Members can view private rooms"
  on public.rooms for select
  using (
    status = 'active' and
    (visibility = 'public' or
     exists (
       select 1 from public.room_members
       where room_id = rooms.id and user_id = auth.uid()
     ))
  );

create policy "Owners can view their own rooms"
  on public.rooms for select
  using (owner_id = auth.uid());

create policy "Authenticated users can create rooms"
  on public.rooms for insert
  with check (auth.uid() = owner_id and auth.uid() is not null);

create policy "Owners can update their rooms"
  on public.rooms for update
  using (owner_id = auth.uid());

create policy "Owners can delete their rooms"
  on public.rooms for delete
  using (owner_id = auth.uid());

-- ============================================================
-- STUDY SESSIONS
-- ============================================================
create table if not exists public.study_sessions (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  status text not null default 'focus' check (status in ('focus', 'break', 'paused', 'completed')),
  duration_seconds int not null,
  remaining_seconds int,
  started_at timestamptz not null default now(),
  ends_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index study_sessions_room_id_idx on public.study_sessions(room_id);
create index study_sessions_status_idx on public.study_sessions(status);

alter table public.study_sessions enable row level security;

create policy "Room members can view sessions"
  on public.study_sessions for select
  using (
    exists (
      select 1 from public.room_members
      where room_id = study_sessions.room_id and user_id = auth.uid()
    )
  );

create policy "Room owners and mods can manage sessions"
  on public.study_sessions for insert
  with check (
    exists (
      select 1 from public.room_members
      where room_id = study_sessions.room_id
        and user_id = auth.uid()
        and role in ('owner', 'moderator')
    )
  );

create policy "Room owners and mods can update sessions"
  on public.study_sessions for update
  using (
    exists (
      select 1 from public.room_members
      where room_id = study_sessions.room_id
        and user_id = auth.uid()
        and role in ('owner', 'moderator')
    )
  );

-- ============================================================
-- ROOM MESSAGES
-- ============================================================
create table if not exists public.room_messages (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index room_messages_room_id_idx on public.room_messages(room_id, created_at desc);
create index room_messages_user_id_idx on public.room_messages(user_id);

alter table public.room_messages enable row level security;

create policy "Room members can read messages"
  on public.room_messages for select
  using (
    exists (
      select 1 from public.room_members
      where room_id = room_messages.room_id and user_id = auth.uid()
    )
  );

create policy "Room members can send messages"
  on public.room_messages for insert
  with check (
    auth.uid() = user_id and
    exists (
      select 1 from public.room_members
      where room_id = room_messages.room_id and user_id = auth.uid()
    )
  );

create policy "Users can delete own messages; mods can delete any"
  on public.room_messages for delete
  using (
    auth.uid() = user_id
    or
    exists (
      select 1 from public.room_members
      where room_id = room_messages.room_id
        and user_id = auth.uid()
        and role in ('owner', 'moderator')
    )
  );

-- ============================================================
-- STUDY GOALS
-- ============================================================
create table if not exists public.study_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 500),
  status text not null default 'in_progress' check (status in ('pending', 'in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index study_goals_user_id_idx on public.study_goals(user_id, status);

alter table public.study_goals enable row level security;

create policy "Users can manage own goals"
  on public.study_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger study_goals_updated_at
  before update on public.study_goals
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- FOCUS RECORDS
-- ============================================================
create table if not exists public.focus_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  total_seconds int not null default 0,
  sessions_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, date)
);

create index focus_records_user_date_idx on public.focus_records(user_id, date desc);

alter table public.focus_records enable row level security;

create policy "Users can manage own focus records"
  on public.focus_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger focus_records_updated_at
  before update on public.focus_records
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- MEMBER SESSIONS
-- ============================================================
create table if not exists public.member_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz
);

create index member_sessions_user_idx on public.member_sessions(user_id, joined_at desc);
create index member_sessions_room_idx on public.member_sessions(room_id);

alter table public.member_sessions enable row level security;

create policy "Users can insert own sessions"
  on public.member_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can view own sessions"
  on public.member_sessions for select
  using (auth.uid() = user_id);

create policy "Users can update own sessions"
  on public.member_sessions for update
  using (auth.uid() = user_id);

-- ============================================================
-- ROOM ANNOUNCEMENTS
-- ============================================================
create table if not exists public.room_announcements (
  id uuid primary key default uuid_generate_v4(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);

create index room_announcements_room_id_idx on public.room_announcements(room_id, created_at desc);

alter table public.room_announcements enable row level security;

create policy "Room members can view announcements"
  on public.room_announcements for select
  using (
    exists (
      select 1 from public.room_members
      where room_id = room_announcements.room_id and user_id = auth.uid()
    )
  );

create policy "Owners and mods can post announcements"
  on public.room_announcements for insert
  with check (
    auth.uid() = created_by and
    exists (
      select 1 from public.room_members
      where room_id = room_announcements.room_id
        and user_id = auth.uid()
        and role in ('owner', 'moderator')
    )
  );

-- ============================================================
-- REALTIME publication
-- ============================================================
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime for table
    public.study_sessions,
    public.room_messages,
    public.room_members,
    public.rooms;
commit;
