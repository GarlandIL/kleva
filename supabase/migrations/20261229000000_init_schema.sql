-- Kleva Initial Schema (Sprint 0)
-- Aligned with Solution Architecture v0.1 & Content Strategy v0.1

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Syllabus & Content Tables
-- ============================================================================

create table public.subjects (
  code text primary key check (code in ('ENG', 'MTH', 'BIO', 'CHM', 'PHY')),
  name text not null,
  exam_question_count smallint not null check (exam_question_count > 0),
  version integer not null default 1
);

create table public.topics (
  id text primary key,
  subject_code text not null references public.subjects(code) on delete cascade,
  name text not null,
  sort_order smallint not null default 0
);

create table public.subtopics (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  name text not null,
  objectives jsonb not null default '[]'::jsonb,
  jamb_weight real not null check (jamb_weight > 0 and jamb_weight <= 1),
  prereqs text[] not null default '{}'
);

create table public.passages (
  id text primary key,
  subject_code text not null references public.subjects(code) on delete cascade,
  passage_type text not null check (passage_type in ('comprehension', 'cloze')),
  title text,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.items (
  id text primary key,
  subject_code text not null references public.subjects(code),
  subtopic_id text not null references public.subtopics(id),
  secondary_subtopics text[] not null default '{}',
  stem text not null,
  options jsonb not null,
  answer text not null check (answer in ('A', 'B', 'C', 'D')),
  explanation jsonb not null,
  difficulty_init smallint not null check (difficulty_init between 1 and 5),
  b real,
  avg_time_s smallint not null default 60 check (avg_time_s > 0),
  pool text not null check (pool in ('practice', 'mock', 'diagnostic')),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published', 'flagged', 'retired')),
  passage_id text references public.passages(id),
  media jsonb not null default '[]'::jsonb,
  source text not null check (source in ('ai_generated', 'human_authored', 'oer_adapted')),
  reviewed_by uuid references auth.users(id),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_items_subtopic_status_pool on public.items (subtopic_id, status, pool);
create index idx_items_subject_status on public.items (subject_code, status);

-- ============================================================================
-- 2. Reviewers & Editorial Workflow
-- ============================================================================

create table public.reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('reviewer', 'admin')),
  subjects text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references public.items(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id),
  decision text not null check (decision in ('approve', 'edit', 'reject', 'retire')),
  reason text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. Student Profiles, Event Log & Outcomes
-- ============================================================================

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  exam_date date,
  subjects text[] not null default '{ENG}',
  target_score smallint check (target_score between 100 and 400),
  daily_minutes smallint not null default 30 check (daily_minutes between 10 and 240),
  birth_year smallint check (birth_year between 1980 and 2020),
  plan text not null default 'free' check (plan in ('free', 'weekly', 'monthly', 'season')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.responses (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.items(id),
  subtopic_id text not null references public.subtopics(id),
  choice text check (choice is null or choice in ('A', 'B', 'C', 'D')),
  correct boolean not null,
  idk boolean not null default false,
  time_ms integer not null check (time_ms >= 0),
  context text not null check (context in ('diagnostic', 'mission', 'practice', 'mock')),
  session_id text not null,
  device_id text not null,
  created_at timestamptz not null,
  synced_at timestamptz not null default now(),
  constraint chk_idk_choice check (not idk or (choice is null and not correct))
);

create index idx_responses_user_created on public.responses (user_id, created_at desc);
create index idx_responses_item on public.responses (item_id);

create table public.mock_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scores jsonb not null,
  total_score smallint not null check (total_score between 0 and 400),
  started_at timestamptz not null,
  submitted_at timestamptz not null
);

create index idx_mock_attempts_user on public.mock_attempts (user_id, submitted_at desc);

create table public.item_reports (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references public.items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('wrong_answer', 'unclear_wording', 'typo_or_formula', 'duplicate', 'other')),
  note text,
  created_at timestamptz not null default now(),
  unique (item_id, user_id)
);

create table public.outcomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  utme_score smallint not null check (utme_score between 0 and 400),
  slip_url text,
  testimonial text,
  consent_at timestamptz,
  consent_withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.item_stats (
  item_id text primary key references public.items(id) on delete cascade,
  n integer not null default 0,
  p_correct real,
  discrimination real,
  avg_time_s real,
  updated_at timestamptz not null default now()
);

create table public.remote_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 4. Helper Functions & Triggers
-- ============================================================================

create or replace function public.is_reviewer(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.reviewers r
    where r.user_id = uid and r.role in ('reviewer', 'admin')
  );
$$;

create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.reviewers r
    where r.user_id = uid and r.role = 'admin'
  );
$$;

-- Prevent students from modifying their own plan column directly
create or replace function public.protect_profile_plan()
returns trigger
language plpgsql
as $$
begin
  if new.plan is distinct from old.plan and current_user <> 'service_role' then
    raise exception 'plan cannot be modified directly';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_protect_profile_plan
before update on public.profiles
for each row execute function public.protect_profile_plan();

-- Auto-flag published items once >= 3 distinct students report them
create or replace function public.auto_flag_reported_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  report_count integer;
begin
  select count(*) into report_count
  from public.item_reports
  where item_id = new.item_id;

  if report_count >= 3 then
    update public.items
    set status = 'flagged', updated_at = now()
    where id = new.item_id and status = 'published';
  end if;

  return new;
end;
$$;

create trigger trg_auto_flag_reported_item
after insert on public.item_reports
for each row execute function public.auto_flag_reported_item();

-- ============================================================================
-- 5. Row-Level Security (RLS)
-- ============================================================================

alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.subtopics enable row level security;
alter table public.passages enable row level security;
alter table public.items enable row level security;
alter table public.reviewers enable row level security;
alter table public.reviews enable row level security;
alter table public.profiles enable row level security;
alter table public.responses enable row level security;
alter table public.mock_attempts enable row level security;
alter table public.item_reports enable row level security;
alter table public.outcomes enable row level security;
alter table public.item_stats enable row level security;
alter table public.remote_config enable row level security;

-- Public read-only syllabus & config
create policy "subjects_read_all" on public.subjects for select using (true);
create policy "topics_read_all" on public.topics for select using (true);
create policy "subtopics_read_all" on public.subtopics for select using (true);
create policy "remote_config_read_all" on public.remote_config for select using (true);

-- Admin writes on syllabus & config
create policy "subjects_admin_all" on public.subjects for all using (public.is_admin());
create policy "topics_admin_all" on public.topics for all using (public.is_admin());
create policy "subtopics_admin_all" on public.subtopics for all using (public.is_admin());
create policy "remote_config_admin_all" on public.remote_config for all using (public.is_admin());

-- Items & passages: never exposed to students via API (served via signed/CDN packs); reviewers/admins only
create policy "items_reviewer_read" on public.items for select using (public.is_reviewer());
create policy "items_reviewer_write" on public.items for all using (public.is_reviewer());
create policy "passages_reviewer_read" on public.passages for select using (public.is_reviewer());
create policy "passages_reviewer_write" on public.passages for all using (public.is_reviewer());
create policy "item_stats_reviewer_read" on public.item_stats for select using (public.is_reviewer());

-- Reviewers & reviews
create policy "reviewers_read_self_or_admin" on public.reviewers
  for select using (auth.uid() = user_id or public.is_admin());
create policy "reviewers_admin_write" on public.reviewers
  for all using (public.is_admin());
create policy "reviews_reviewer_all" on public.reviews
  for all using (public.is_reviewer());

-- Student-owned tables
create policy "profiles_owner_select" on public.profiles
  for select using (auth.uid() = user_id);
create policy "profiles_owner_insert" on public.profiles
  for insert with check (auth.uid() = user_id and plan = 'free');
create policy "profiles_owner_update" on public.profiles
  for update using (auth.uid() = user_id);

create policy "responses_owner_select" on public.responses
  for select using (auth.uid() = user_id);
create policy "responses_owner_insert" on public.responses
  for insert with check (auth.uid() = user_id);

create policy "mock_attempts_owner_select" on public.mock_attempts
  for select using (auth.uid() = user_id);
create policy "mock_attempts_owner_insert" on public.mock_attempts
  for insert with check (auth.uid() = user_id);

create policy "item_reports_owner_select" on public.item_reports
  for select using (auth.uid() = user_id or public.is_reviewer());
create policy "item_reports_owner_insert" on public.item_reports
  for insert with check (auth.uid() = user_id);

create policy "outcomes_owner_all" on public.outcomes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 6. Initial Seed Data
-- ============================================================================

insert into public.subjects (code, name, exam_question_count, version) values
  ('ENG', 'Use of English', 60, 1),
  ('MTH', 'Mathematics', 40, 1),
  ('BIO', 'Biology', 40, 1),
  ('CHM', 'Chemistry', 40, 1),
  ('PHY', 'Physics', 40, 1)
on conflict (code) do nothing;

insert into public.remote_config (key, value) values
  ('engine_params', '{
    "guessingFloorC": 0.2,
    "k0": 0.8,
    "alpha": 0.15,
    "diagnosticK": 1.2,
    "mockKMultiplier": 0.5,
    "priorTheta": 0,
    "bRef": 0,
    "initialStabilityDays": 2,
    "stabilityGrowth": 2.2,
    "stabilityDecay": 0.5,
    "maxStabilityDays": 120,
    "reviewThresholdR": 0.85,
    "targetPracticeP": 0.7,
    "masteryGateM": 70,
    "masteryGateN": 6,
    "masteredM": 80,
    "masteredS": 14,
    "recencyExclusionDays": 14,
    "prereqPropagationFactor": 0.3
  }'::jsonb)
on conflict (key) do nothing;
