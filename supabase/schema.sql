-- ============================================================================
-- QAZBEK'S COFFEE — Loyalty 5+1 Database Schema, Strict Privacy RLS & RPCs
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  phone text,
  role text not null default 'guest' check (role in ('guest', 'barista', 'owner')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.users(id) on delete cascade,
  card_code text unique not null,
  stamps integer not null default 0 check (stamps >= 0 and stamps <= 5),
  free_cups integer not null default 0 check (free_cups >= 0),
  total_stamps_earned integer not null default 0,
  total_free_redeemed integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.drinks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null,
  price_kzt integer not null check (price_kzt >= 0),
  can_earn_stamp boolean not null default false,
  can_redeem_free boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.barista_profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text not null unique,
  user_id uuid references public.users(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  guest_user_id uuid not null references public.users(id) on delete cascade,
  drink_id uuid references public.drinks(id) on delete set null,
  drink_name text not null,
  price_kzt integer not null default 0 check (price_kzt >= 0),
  type text not null check (type in ('paid', 'free_redeem')),
  barista_user_id uuid not null references public.users(id),
  barista_name text not null,
  stamps_after integer not null default 0,
  free_cups_after integer not null default 0,
  triggered_free_cup boolean not null default false,
  is_reverted boolean not null default false,
  reverted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_cards_card_code on public.cards(card_code);
create index if not exists idx_transactions_card_created on public.transactions(card_id, created_at desc);
create index if not exists idx_transactions_guest_created on public.transactions(guest_user_id, created_at desc);
create index if not exists idx_transactions_created on public.transactions(created_at desc);

-- ----------------------------------------------------------------------------
-- 2. HELPERS & TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_cards_updated_at on public.cards;
create trigger trg_cards_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

drop trigger if exists trg_drinks_updated_at on public.drinks;
create trigger trg_drinks_updated_at
  before update on public.drinks
  for each row execute function public.set_updated_at();

-- Helper: get current user's role safely without triggering RLS recursion
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

-- Helper: generate unique card code QC-XXXX
create or replace function public.generate_card_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_exists boolean;
begin
  loop
    v_code := 'QC-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    select exists(select 1 from public.cards where card_code = v_code) into v_exists;
    exit when not v_exists;
  end loop;
  return v_code;
end;
$$;

-- Trigger: auto-create public.users (role = 'guest') & public.cards on Google OAuth sign-up
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );

  insert into public.users (id, email, full_name, role, onboarding_completed)
  values (new.id, coalesce(new.email, ''), nullif(trim(v_name), ''), 'guest', false)
  on conflict (id) do nothing;

  insert into public.cards (user_id, card_code)
  values (new.id, public.generate_card_code())
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Trigger: prevent non-owners from escalating their own role via UPDATE
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and public.current_user_role() <> 'owner' then
      raise exception 'Изменение роли доступно только владельцу';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.users;
create trigger trg_prevent_role_escalation
  before update on public.users
  for each row execute function public.prevent_role_self_escalation();

-- ----------------------------------------------------------------------------
-- 3. STRICT PRIVACY ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.cards enable row level security;
alter table public.drinks enable row level security;
alter table public.barista_profiles enable row level security;
alter table public.transactions enable row level security;

-- USERS: strict self-only access. Baristas & other guests can NEVER select phone or email.
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
  on public.users for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- CARDS: guests see own card; barista & owner can read card balances (no PII in cards)
drop policy if exists "cards_select_own_or_staff" on public.cards;
create policy "cards_select_own_or_staff"
  on public.cards for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('barista', 'owner')
  );

-- DRINKS: everyone authenticated reads menu; only owner manages menu
drop policy if exists "drinks_select_authenticated" on public.drinks;
create policy "drinks_select_authenticated"
  on public.drinks for select
  to authenticated
  using (true);

drop policy if exists "drinks_owner_manage" on public.drinks;
create policy "drinks_owner_manage"
  on public.drinks for all
  to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

-- BARISTA PROFILES: barista & owner can read; only owner can manage
drop policy if exists "barista_profiles_select_staff" on public.barista_profiles;
create policy "barista_profiles_select_staff"
  on public.barista_profiles for select
  to authenticated
  using (public.current_user_role() in ('barista', 'owner'));

drop policy if exists "barista_profiles_owner_manage" on public.barista_profiles;
create policy "barista_profiles_owner_manage"
  on public.barista_profiles for all
  to authenticated
  using (public.current_user_role() = 'owner')
  with check (public.current_user_role() = 'owner');

-- TRANSACTIONS: guests see own; owners see all; baristas use dedicated privacy-safe RPC without financial analytics
drop policy if exists "transactions_select_guest_or_owner" on public.transactions;
create policy "transactions_select_guest_or_owner"
  on public.transactions for select
  to authenticated
  using (
    guest_user_id = auth.uid()
    or public.current_user_role() = 'owner'
  );

-- ----------------------------------------------------------------------------
-- 4. ATOMIC RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- 4.1 Complete one-time onboarding (saves name + phone for support)
create or replace function public.complete_onboarding(
  p_full_name text,
  p_phone text
)
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
begin
  if auth.uid() is null then
    raise exception 'Необходима авторизация';
  end if;

  if length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Введите корректное имя';
  end if;

  if length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 10 then
    raise exception 'Введите корректный номер телефона';
  end if;

  update public.users
  set
    full_name = trim(p_full_name),
    phone = trim(p_phone),
    onboarding_completed = true
  where id = auth.uid()
  returning * into v_user;

  return v_user;
end;
$$;

-- 4.2 Privacy-safe guest lookup by QR / card code (barista & owner ONLY)
-- NEVER returns phone or email!
create or replace function public.lookup_guest_by_card(
  p_card_code text
)
returns table (
  card_id uuid,
  card_code text,
  guest_name text,
  stamps integer,
  free_cups integer,
  stamps_today integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_normalized text;
begin
  v_role := public.current_user_role();
  if v_role not in ('barista', 'owner') then
    raise exception 'Доступ запрещён: требуется роль бариста или владельца';
  end if;

  -- Accept either raw "QC-8492" or JSON/URI payload containing QC-XXXX
  v_normalized := upper(trim(coalesce(p_card_code, '')));
  if v_normalized ~ 'QC-[0-9]{4}' then
    v_normalized := (regexp_match(v_normalized, 'QC-[0-9]{4}'))[1];
  end if;

  return query
  select
    c.id as card_id,
    c.card_code,
    coalesce(nullif(trim(u.full_name), ''), 'Гость') as guest_name,
    c.stamps,
    c.free_cups,
    (
      select count(*)::int
      from public.transactions t
      where t.card_id = c.id
        and t.type = 'paid'
        and t.is_reverted = false
        and (t.created_at at time zone 'Asia/Almaty')::date = (now() at time zone 'Asia/Almaty')::date
    ) as stamps_today
  from public.cards c
  join public.users u on u.id = c.user_id
  where c.card_code = v_normalized;
end;
$$;

-- 4.3 Atomic award_stamp (barista & owner ONLY, anti-fraud max 3/day, auto 5 -> 0 + 1 free cup)
create or replace function public.award_stamp(
  p_card_code text,
  p_drink_id uuid,
  p_barista_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_card public.cards;
  v_drink public.drinks;
  v_guest_name text;
  v_stamps_today integer;
  v_new_stamps integer;
  v_new_free_cups integer;
  v_triggered_free boolean := false;
  v_tx_id uuid;
  v_normalized text;
  v_barista_label text;
begin
  v_role := public.current_user_role();
  if v_role not in ('barista', 'owner') then
    raise exception 'Доступ запрещён: начислять штампы может только бариста или владелец';
  end if;

  v_barista_label := nullif(trim(coalesce(p_barista_name, '')), '');
  if v_barista_label is null then
    raise exception 'Выберите активного бариста на смене';
  end if;

  v_normalized := upper(trim(coalesce(p_card_code, '')));
  if v_normalized ~ 'QC-[0-9]{4}' then
    v_normalized := (regexp_match(v_normalized, 'QC-[0-9]{4}'))[1];
  end if;

  -- Lock card row atomically
  select * into v_card
  from public.cards
  where card_code = v_normalized
  for update;

  if not found then
    raise exception 'Карта % не найдена', v_normalized;
  end if;

  -- Validate drink
  select * into v_drink
  from public.drinks
  where id = p_drink_id and is_active = true;

  if not found or not v_drink.can_earn_stamp then
    raise exception 'Этот напиток не участвует в начислении штампов 5+1';
  end if;

  -- Anti-fraud: max 3 stamps per guest per day (Asia/Almaty)
  select count(*)::int into v_stamps_today
  from public.transactions
  where card_id = v_card.id
    and type = 'paid'
    and is_reverted = false
    and (created_at at time zone 'Asia/Almaty')::date = (now() at time zone 'Asia/Almaty')::date;

  if v_stamps_today >= 3 then
    raise exception 'Достигнут лимит антифрода: максимум 3 штампа одному гостю в день';
  end if;

  -- 5+1 cycle logic
  if v_card.stamps + 1 >= 5 then
    v_new_stamps := 0;
    v_new_free_cups := v_card.free_cups + 1;
    v_triggered_free := true;
  else
    v_new_stamps := v_card.stamps + 1;
    v_new_free_cups := v_card.free_cups;
  end if;

  update public.cards
  set
    stamps = v_new_stamps,
    free_cups = v_new_free_cups,
    total_stamps_earned = total_stamps_earned + 1
  where id = v_card.id;

  insert into public.transactions (
    card_id,
    guest_user_id,
    drink_id,
    drink_name,
    price_kzt,
    type,
    barista_user_id,
    barista_name,
    stamps_after,
    free_cups_after,
    triggered_free_cup
  ) values (
    v_card.id,
    v_card.user_id,
    v_drink.id,
    v_drink.name,
    v_drink.price_kzt,
    'paid',
    auth.uid(),
    v_barista_label,
    v_new_stamps,
    v_new_free_cups,
    v_triggered_free
  )
  returning id into v_tx_id;

  select coalesce(nullif(trim(full_name), ''), 'Гость')
  into v_guest_name
  from public.users
  where id = v_card.user_id;

  return jsonb_build_object(
    'transaction_id', v_tx_id,
    'card_code', v_card.card_code,
    'guest_name', v_guest_name,
    'drink_name', v_drink.name,
    'stamps', v_new_stamps,
    'free_cups', v_new_free_cups,
    'triggered_free_cup', v_triggered_free,
    'stamps_today', v_stamps_today + 1
  );
end;
$$;

-- 4.4 Atomic redeem_free_cup (barista & owner ONLY, checks free_cups > 0 & can_redeem_free = true)
create or replace function public.redeem_free_cup(
  p_card_code text,
  p_drink_id uuid,
  p_barista_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_card public.cards;
  v_drink public.drinks;
  v_guest_name text;
  v_new_free_cups integer;
  v_tx_id uuid;
  v_normalized text;
  v_barista_label text;
begin
  v_role := public.current_user_role();
  if v_role not in ('barista', 'owner') then
    raise exception 'Доступ запрещён: выдавать 6-ю чашку может только бариста или владелец';
  end if;

  v_barista_label := nullif(trim(coalesce(p_barista_name, '')), '');
  if v_barista_label is null then
    raise exception 'Выберите активного бариста на смене';
  end if;

  v_normalized := upper(trim(coalesce(p_card_code, '')));
  if v_normalized ~ 'QC-[0-9]{4}' then
    v_normalized := (regexp_match(v_normalized, 'QC-[0-9]{4}'))[1];
  end if;

  select * into v_card
  from public.cards
  where card_code = v_normalized
  for update;

  if not found then
    raise exception 'Карта % не найдена', v_normalized;
  end if;

  if v_card.free_cups <= 0 then
    raise exception 'У гостя нет доступных бесплатных чашек';
  end if;

  select * into v_drink
  from public.drinks
  where id = p_drink_id and is_active = true;

  if not found or not v_drink.can_redeem_free then
    raise exception 'Этот напиток нельзя выдать как 6-ю бесплатную чашку';
  end if;

  v_new_free_cups := v_card.free_cups - 1;

  update public.cards
  set
    free_cups = v_new_free_cups,
    total_free_redeemed = total_free_redeemed + 1
  where id = v_card.id;

  -- Record real menu price_kzt for owner's gift accounting
  insert into public.transactions (
    card_id,
    guest_user_id,
    drink_id,
    drink_name,
    price_kzt,
    type,
    barista_user_id,
    barista_name,
    stamps_after,
    free_cups_after,
    triggered_free_cup
  ) values (
    v_card.id,
    v_card.user_id,
    v_drink.id,
    v_drink.name,
    v_drink.price_kzt,
    'free_redeem',
    auth.uid(),
    v_barista_label,
    v_card.stamps,
    v_new_free_cups,
    false
  )
  returning id into v_tx_id;

  select coalesce(nullif(trim(full_name), ''), 'Гость')
  into v_guest_name
  from public.users
  where id = v_card.user_id;

  return jsonb_build_object(
    'transaction_id', v_tx_id,
    'card_code', v_card.card_code,
    'guest_name', v_guest_name,
    'drink_name', v_drink.name,
    'stamps', v_card.stamps,
    'free_cups', v_new_free_cups
  );
end;
$$;

-- 4.5 Atomic undo_last_transaction (within 3 minutes, barista & owner ONLY)
create or replace function public.undo_last_transaction(
  p_transaction_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_tx public.transactions;
  v_card public.cards;
  v_new_stamps integer;
  v_new_free_cups integer;
begin
  v_role := public.current_user_role();
  if v_role not in ('barista', 'owner') then
    raise exception 'Доступ запрещён';
  end if;

  select * into v_tx
  from public.transactions
  where id = p_transaction_id
  for update;

  if not found then
    raise exception 'Транзакция не найдена';
  end if;

  if v_tx.is_reverted then
    raise exception 'Эта операция уже была отменена';
  end if;

  if v_tx.created_at < now() - interval '3 minutes' then
    raise exception 'Время отмены (3 минуты) истекло';
  end if;

  select * into v_card
  from public.cards
  where id = v_tx.card_id
  for update;

  if v_tx.type = 'paid' then
    if v_tx.triggered_free_cup then
      v_new_stamps := 4;
      v_new_free_cups := greatest(0, v_card.free_cups - 1);
    else
      v_new_stamps := greatest(0, v_card.stamps - 1);
      v_new_free_cups := v_card.free_cups;
    end if;

    update public.cards
    set
      stamps = v_new_stamps,
      free_cups = v_new_free_cups,
      total_stamps_earned = greatest(0, total_stamps_earned - 1)
    where id = v_card.id;
  else
    v_new_stamps := v_card.stamps;
    v_new_free_cups := v_card.free_cups + 1;

    update public.cards
    set
      free_cups = v_new_free_cups,
      total_free_redeemed = greatest(0, total_free_redeemed - 1)
    where id = v_card.id;
  end if;

  update public.transactions
  set
    is_reverted = true,
    reverted_at = now()
  where id = v_tx.id;

  return jsonb_build_object(
    'transaction_id', v_tx.id,
    'card_code', v_card.card_code,
    'stamps', v_new_stamps,
    'free_cups', v_new_free_cups,
    'reverted', true
  );
end;
$$;

-- 4.6 Barista shift list (today's operations WITHOUT financial analytics or guest PII)
create or replace function public.get_barista_shift_transactions()
returns table (
  id uuid,
  created_at timestamptz,
  card_code text,
  guest_name text,
  drink_name text,
  type text,
  barista_name text,
  is_reverted boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() not in ('barista', 'owner') then
    raise exception 'Доступ запрещён';
  end if;

  return query
  select
    t.id,
    t.created_at,
    c.card_code,
    coalesce(nullif(trim(u.full_name), ''), 'Гость') as guest_name,
    t.drink_name,
    t.type,
    t.barista_name,
    t.is_reverted
  from public.transactions t
  join public.cards c on c.id = t.card_id
  join public.users u on u.id = t.guest_user_id
  where (t.created_at at time zone 'Asia/Almaty')::date = (now() at time zone 'Asia/Almaty')::date
  order by t.created_at desc
  limit 100;
end;
$$;

-- 4.7 Owner dashboard KPIs & popular drinks
create or replace function public.get_owner_dashboard_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_paid_count bigint;
  v_paid_kzt bigint;
  v_free_count bigint;
  v_free_kzt bigint;
  v_pending_coupons bigint;
  v_gift_share numeric;
  v_popular jsonb;
begin
  if public.current_user_role() <> 'owner' then
    raise exception 'Доступ запрещён: только для владельца';
  end if;

  select
    count(*) filter (where type = 'paid' and not is_reverted),
    coalesce(sum(price_kzt) filter (where type = 'paid' and not is_reverted), 0),
    count(*) filter (where type = 'free_redeem' and not is_reverted),
    coalesce(sum(price_kzt) filter (where type = 'free_redeem' and not is_reverted), 0)
  into v_paid_count, v_paid_kzt, v_free_count, v_free_kzt
  from public.transactions;

  select coalesce(sum(free_cups), 0)
  into v_pending_coupons
  from public.cards;

  if (v_paid_count + v_free_count) > 0 then
    v_gift_share := round((v_free_count::numeric / (v_paid_count + v_free_count)::numeric) * 100, 1);
  else
    v_gift_share := 0;
  end if;

  select coalesce(
    jsonb_agg(row_to_json(p) order by p.count desc),
    '[]'::jsonb
  )
  into v_popular
  from (
    select drink_name, count(*)::int as count
    from public.transactions
    where not is_reverted
    group by drink_name
    order by count desc
    limit 6
  ) p;

  return jsonb_build_object(
    'paid_count', v_paid_count,
    'paid_kzt', v_paid_kzt,
    'free_count', v_free_count,
    'free_kzt', v_free_kzt,
    'pending_coupons', v_pending_coupons,
    'gift_share_percent', v_gift_share,
    'popular_drinks', v_popular
  );
end;
$$;

-- 4.8 Owner full transactions log (with card_code & guest first name for Z-report reconciliation)
create or replace function public.get_owner_transactions(p_limit integer default 200)
returns table (
  id uuid,
  created_at timestamptz,
  card_code text,
  guest_name text,
  drink_name text,
  price_kzt integer,
  type text,
  barista_name text,
  is_reverted boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() <> 'owner' then
    raise exception 'Доступ запрещён: только для владельца';
  end if;

  return query
  select
    t.id,
    t.created_at,
    c.card_code,
    coalesce(nullif(trim(u.full_name), ''), 'Гость') as guest_name,
    t.drink_name,
    t.price_kzt,
    t.type,
    t.barista_name,
    t.is_reverted
  from public.transactions t
  join public.cards c on c.id = t.card_id
  join public.users u on u.id = t.guest_user_id
  order by t.created_at desc
  limit greatest(1, least(coalesce(p_limit, 200), 1000));
end;
$$;

-- 4.9 Owner team management: list staff & assign/revoke barista role by email
create or replace function public.list_team_members()
returns table (
  id uuid,
  email text,
  full_name text,
  role text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() <> 'owner' then
    raise exception 'Доступ запрещён: только для владельца';
  end if;

  return query
  select u.id, u.email, u.full_name, u.role, u.created_at
  from public.users u
  where u.role in ('barista', 'owner')
  order by u.role desc, u.created_at asc;
end;
$$;

create or replace function public.set_user_role_by_email(
  p_email text,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target public.users;
begin
  if public.current_user_role() <> 'owner' then
    raise exception 'Доступ запрещён: только для владельца';
  end if;

  if p_role not in ('guest', 'barista') then
    raise exception 'Можно назначать только роли guest или barista';
  end if;

  select * into v_target
  from public.users
  where lower(email) = lower(trim(p_email));

  if not found then
    raise exception 'Пользователь с email % ещё не входил в приложение', p_email;
  end if;

  if v_target.id = auth.uid() then
    raise exception 'Нельзя изменить собственную роль владельца';
  end if;

  update public.users
  set role = p_role
  where id = v_target.id;

  return jsonb_build_object(
    'id', v_target.id,
    'email', v_target.email,
    'full_name', v_target.full_name,
    'role', p_role
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. SEED DATA: REAL QAZBEK'S COFFEE MENU & SHIFT BARISTAS
-- ----------------------------------------------------------------------------

insert into public.barista_profiles (display_name)
values
  ('Алия'),
  ('Данияр'),
  ('Айдана')
on conflict (display_name) do nothing;

insert into public.drinks (name, category, price_kzt, can_earn_stamp, can_redeem_free, sort_order)
values
  -- 12 warm coffees: earn stamps (first 7 also redeemable as 6th free cup)
  ('Эспрессо', 'Горячий кофе', 990, true, true, 1),
  ('Американо 250 мл', 'Горячий кофе', 990, true, true, 2),
  ('Американо 350 мл', 'Горячий кофе', 1190, true, true, 3),
  ('Капучино 250 мл', 'Горячий кофе', 1090, true, true, 4),
  ('Капучино 350 мл', 'Горячий кофе', 1390, true, true, 5),
  ('Флэт уайт', 'Горячий кофе', 1190, true, true, 6),
  ('Кофе Латте', 'Горячий кофе', 1390, true, true, 7),
  ('Мокко', 'Горячий кофе', 1390, true, false, 8),
  ('Раф', 'Горячий кофе', 1390, true, false, 9),
  ('Лактозсыз сүтті кофе', 'Горячий кофе', 1890, true, false, 10),
  ('V60 (Альтернативное кофе)', 'Альтернатива', 1890, true, false, 11),
  ('Aero press (Альтернативное кофе)', 'Альтернатива', 1890, true, false, 12),

  -- Excluded from 5+1 (can_earn_stamp = false, can_redeem_free = false)
  ('Ыстық шоколад', 'Горячие напитки', 1090, false, false, 20),
  ('Ыстық Какао', 'Горячие напитки', 1390, false, false, 21),
  ('Мохито', 'Салқын сусындар', 1290, false, false, 30),
  ('Салқын шәй', 'Салқын сусындар', 1190, false, false, 31),
  ('Салқын латте', 'Салқын сусындар', 1490, false, false, 32),
  ('Эспрессо тоник', 'Салқын сусындар', 1490, false, false, 33),
  ('Cherry coffee', 'Салқын сусындар', 1590, false, false, 34),
  ('Orange coffee', 'Салқын сусындар', 1590, false, false, 35),
  ('Матча', 'Салқын сусындар', 1590, false, false, 36),
  ('Лимонадттар', 'Лимонадттар', 1290, false, false, 40),
  ('Сүтті коктейльдер', 'Сүтті коктейльдер', 1490, false, false, 50),
  ('Смузи', 'Смузи', 1590, false, false, 60),
  ('Чай', 'Чай', 990, false, false, 70)
on conflict (name) do update set
  category = excluded.category,
  price_kzt = excluded.price_kzt,
  can_earn_stamp = excluded.can_earn_stamp,
  can_redeem_free = excluded.can_redeem_free,
  sort_order = excluded.sort_order;

-- ----------------------------------------------------------------------------
-- 6. PLANNED VISITS & CAFE EVENTS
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

drop policy if exists "cafe_events_select_authenticated" on public.cafe_events;
create policy "cafe_events_select_authenticated"
  on public.cafe_events for select
  to authenticated
  using (true);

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

