-- ============================================================================
-- QAZBEK'S COFFEE — Planned Visits & Cafe Events Schema + RLS + RPCs
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PLANNED VISITS (Гости планируют визиты в кофейню)
-- ----------------------------------------------------------------------------

create table if not exists public.planned_visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  visit_date date not null,
  visit_time text not null,
  visit_format text not null default 'dine_in' check (visit_format in ('dine_in', 'takeaway')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migration if planned_visits was created before visit_format existed
alter table public.planned_visits
  add column if not exists visit_format text not null default 'dine_in'
  check (visit_format in ('dine_in', 'takeaway'));

create index if not exists idx_planned_visits_date
  on public.planned_visits(visit_date asc, visit_time asc);

create index if not exists idx_planned_visits_user
  on public.planned_visits(user_id, visit_date asc);

drop trigger if exists trg_planned_visits_updated_at on public.planned_visits;
create trigger trg_planned_visits_updated_at
  before update on public.planned_visits
  for each row execute function public.set_updated_at();

alter table public.planned_visits enable row level security;

drop policy if exists "planned_visits_select_own_or_staff" on public.planned_visits;
create policy "planned_visits_select_own_or_staff"
  on public.planned_visits for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('barista', 'owner')
  );

drop policy if exists "planned_visits_insert_own" on public.planned_visits;
create policy "planned_visits_insert_own"
  on public.planned_visits for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "planned_visits_update_own" on public.planned_visits;
create policy "planned_visits_update_own"
  on public.planned_visits for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "planned_visits_delete_own" on public.planned_visits;
create policy "planned_visits_delete_own"
  on public.planned_visits for delete
  to authenticated
  using (user_id = auth.uid());

-- Privacy-safe RPC: aggregated dine-in hall load per (date, time) for all authenticated users (no PII)
create or replace function public.get_hall_load(
  p_from_date date default (now() at time zone 'Asia/Almaty')::date
)
returns table (
  visit_date date,
  visit_time text,
  dine_in_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    pv.visit_date,
    pv.visit_time,
    count(*)::int as dine_in_count
  from public.planned_visits pv
  where pv.visit_date >= coalesce(p_from_date, (now() at time zone 'Asia/Almaty')::date)
    and pv.visit_format = 'dine_in'
  group by pv.visit_date, pv.visit_time;
$$;

-- Privacy-safe RPC for owner & barista to view planned visits without guest phone/email
drop function if exists public.get_owner_planned_visits(date);
create or replace function public.get_owner_planned_visits(
  p_from_date date default (now() at time zone 'Asia/Almaty')::date
)
returns table (
  id uuid,
  visit_date date,
  visit_time text,
  visit_format text,
  note text,
  guest_name text,
  card_code text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() not in ('barista', 'owner') then
    raise exception 'Доступ запрещён: требуется роль бариста или владельца';
  end if;

  return query
  select
    pv.id,
    pv.visit_date,
    pv.visit_time,
    pv.visit_format,
    pv.note,
    coalesce(nullif(trim(u.full_name), ''), 'Гость') as guest_name,
    c.card_code,
    pv.created_at
  from public.planned_visits pv
  join public.users u on u.id = pv.user_id
  left join public.cards c on c.user_id = pv.user_id
  where pv.visit_date >= coalesce(p_from_date, (now() at time zone 'Asia/Almaty')::date)
  order by pv.visit_date asc, pv.visit_time asc;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. CAFE EVENTS (События кофейни от владельца)
-- ----------------------------------------------------------------------------

create table if not exists public.cafe_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  event_time text not null,
  badge text not null default 'event' check (badge in ('event', 'promo', 'holiday', 'notice')),
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_cafe_events_date
  on public.cafe_events(event_date asc, event_time asc);

alter table public.cafe_events enable row level security;

-- Все авторизованные пользователи (гости, бариста, владелец) могут читать события
drop policy if exists "cafe_events_select_authenticated" on public.cafe_events;
create policy "cafe_events_select_authenticated"
  on public.cafe_events for select
  to authenticated
  using (true);

-- Создавать, редактировать и удалять события может только владелец (role = 'owner')
drop policy if exists "cafe_events_owner_insert" on public.cafe_events;
create policy "cafe_events_owner_insert"
  on public.cafe_events for insert
  to authenticated
  with check (public.current_user_role() = 'owner');

drop policy if exists "cafe_events_owner_update" on public.cafe_events;
create policy "cafe_events_owner_update"
  on public.cafe_events for update
  to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

drop policy if exists "cafe_events_owner_delete" on public.cafe_events;
create policy "cafe_events_owner_delete"
  on public.cafe_events for delete
  to authenticated
  using (public.current_user_role() = 'owner');
