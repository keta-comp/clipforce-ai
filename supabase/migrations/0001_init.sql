-- ============================================================================
-- ClipForge AI — initial schema
-- Run in the Supabase SQL editor (or via the CLI). Enables RLS so users can
-- only access their own rows. Mirrors backend/src/types.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'creator')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled Project',
  source_url text,
  source_type text not null default 'youtube' check (source_type in ('youtube', 'upload')),
  source_duration integer,
  status text not null default 'CREATED',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on public.projects (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- transcripts
-- ---------------------------------------------------------------------------
create table if not exists public.transcripts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  language text not null default 'en',
  text text not null default '',
  segments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists transcripts_project_idx on public.transcripts (project_id);

-- ---------------------------------------------------------------------------
-- moments
-- ---------------------------------------------------------------------------
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  start_time double precision not null default 0,
  end_time double precision not null default 0,
  score integer not null default 0,
  reason text not null default '',
  hook text not null default '',
  title text not null default '',
  category text not null default '',
  selected boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists moments_project_idx on public.moments (project_id, score desc);

-- ---------------------------------------------------------------------------
-- clips
-- ---------------------------------------------------------------------------
create table if not exists public.clips (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  moment_id uuid references public.moments (id) on delete set null,
  title text not null default '',
  status text not null default 'PENDING',
  video_url text,
  thumbnail_url text,
  duration integer,
  subtitle_style text not null default 'creator',
  aspect_ratio text not null default '9:16',
  watermark boolean not null default true,
  mock boolean not null default false,
  hook text,
  created_at timestamptz not null default now()
);
create index if not exists clips_project_idx on public.clips (project_id);

-- ---------------------------------------------------------------------------
-- usage
-- ---------------------------------------------------------------------------
create table if not exists public.usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null, -- YYYY-MM
  videos_processed integer not null default 0,
  clips_generated integer not null default 0,
  minutes_processed integer not null default 0,
  unique (user_id, month)
);

-- ---------------------------------------------------------------------------
-- jobs (pipeline progress)
-- ---------------------------------------------------------------------------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  type text not null,
  status text not null default 'queued',
  progress integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_project_idx on public.jobs (project_id, created_at);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.transcripts enable row level security;
alter table public.moments enable row level security;
alter table public.clips enable row level security;
alter table public.usage enable row level security;
alter table public.jobs enable row level security;

-- profiles
create policy "profiles_owner" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- projects
create policy "projects_owner" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- transcripts (via project ownership)
create policy "transcripts_owner" on public.transcripts
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

-- moments
create policy "moments_owner" on public.moments
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

-- clips
create policy "clips_owner" on public.clips
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

-- usage
create policy "usage_owner" on public.usage
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- jobs
create policy "jobs_owner" on public.jobs
  for all using (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

-- Keep projects.updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('source-videos', 'source-videos', false),
  ('generated-clips', 'generated-clips', false),
  ('thumbnails', 'thumbnails', false)
on conflict (id) do nothing;

-- Storage: only the owning user may read/write their folder prefix (user_id/).
create policy "source_owner" on storage.objects
  for all using (bucket_id = 'source-videos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'source-videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "clips_owner" on storage.objects
  for all using (bucket_id = 'generated-clips' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'generated-clips' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "thumbs_owner" on storage.objects
  for all using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = auth.uid()::text);
