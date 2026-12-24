-- DualBoot Cloud real schema (Supabase Postgres + strict Row Level Security)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  tier text not null default 'free' check (tier in ('free', 'paid')),
  kyc_status text not null default 'none' check (kyc_status in ('none', 'pending', 'verified', 'rejected')),
  network_killed boolean not null default false,
  active_os text check (active_os in ('kali', 'parrot') or active_os is null),
  last_mode text not null default 'desktop' check (last_mode in ('desktop', 'terminal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_fs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  node_type text not null check (node_type in ('dir', 'file')),
  content text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, path)
);

create table if not exists public.vm_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  os text not null check (os in ('kali', 'parrot')),
  mode text not null check (mode in ('desktop', 'terminal')),
  network_profile text not null check (network_profile in ('lab', 'egress')),
  event text not null check (event in ('boot', 'switch', 'poweroff')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('waitlist_enabled', 'false'::jsonb)
on conflict (key) do nothing;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  admin_email text not null,
  action text not null,
  target text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

-- Security-definer helper avoids RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Provision profile & starter shared ~/shared folders on real signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role, tier, kyc_status)
  values (new.id, coalesce(new.email, ''), 'user', 'free', 'none')
  on conflict (id) do nothing;

  insert into public.shared_fs (user_id, path, node_type, content) values
    (new.id, '/home/labuser/shared', 'dir', ''),
    (new.id, '/home/labuser/shared/Documents', 'dir', ''),
    (new.id, '/home/labuser/shared/Documents/welcome.txt', 'file',
      E'Welcome to DualBoot Cloud!\n\nThis file lives in real Supabase Postgres and persists across Kali Linux and Parrot OS switches and across devices.\n'),
    (new.id, '/home/labuser/shared/Downloads', 'dir', ''),
    (new.id, '/home/labuser/shared/Notes', 'dir', ''),
    (new.id, '/home/labuser/shared/Notes/checklist.md', 'file',
      E'# Dual-Boot Notes\n- Shared mount: /mnt/shared (~/shared)\n- OS-specific configs remain isolated per OS\n'),
    (new.id, '/home/labuser/shared/Projects', 'dir', ''),
    (new.id, '/home/labuser/shared/Tools', 'dir', ''),
    (new.id, '/home/labuser/shared/Wordlists', 'dir', '')
  on conflict (user_id, path) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable RLS everywhere
alter table public.profiles enable row level security;
alter table public.shared_fs enable row level security;
alter table public.vm_sessions enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: users read own profile; can update only active_os / last_mode / updated_at (cannot escalate role/tier/kyc)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and tier = (select tier from public.profiles where id = auth.uid())
    and kyc_status = (select kyc_status from public.profiles where id = auth.uid())
    and network_killed = (select network_killed from public.profiles where id = auth.uid())
  );

-- Shared FS: strictly per-user read/write
drop policy if exists "shared_fs_own_all" on public.shared_fs;
create policy "shared_fs_own_all"
  on public.shared_fs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- VM Sessions: user reads/inserts own; admin reads all
drop policy if exists "vm_sessions_select" on public.vm_sessions;
create policy "vm_sessions_select"
  on public.vm_sessions for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "vm_sessions_insert_own" on public.vm_sessions;
create policy "vm_sessions_insert_own"
  on public.vm_sessions for insert
  with check (auth.uid() = user_id);

-- App settings: readable by signed-in users, writable only by admin
drop policy if exists "app_settings_select" on public.app_settings;
create policy "app_settings_select"
  on public.app_settings for select
  using (auth.role() = 'authenticated');

drop policy if exists "app_settings_admin_all" on public.app_settings;
create policy "app_settings_admin_all"
  on public.app_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Audit logs: admin only
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select"
  on public.audit_logs for select
  using (public.is_admin());

drop policy if exists "audit_logs_admin_insert" on public.audit_logs;
create policy "audit_logs_admin_insert"
  on public.audit_logs for insert
  with check (public.is_admin());

create index if not exists idx_shared_fs_user_path on public.shared_fs (user_id, path);
create index if not exists idx_vm_sessions_user_created on public.vm_sessions (user_id, created_at desc);

-- Tighten function execution privileges
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
