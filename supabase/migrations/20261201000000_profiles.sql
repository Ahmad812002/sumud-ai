-- profiles table: one row per user, created at signup (data_access/db.py:22-26)

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  preferences text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- RLS on with no policies: only the backend (service_role) can read or write
alter table public.profiles enable row level security;