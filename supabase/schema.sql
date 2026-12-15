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
  role text not null default 'guest' check (role in ('guest', 'barista', 'owner', 'developer')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  instagram_url text not null default 'https://instagram.com/qazbeks.coffee',
  twogis_url text not null default 'https://go.2gis.com/MXLer',
  whatsapp_url text not null default 'https://wa.me/77716378979',
  guest_banner_enabled boolean not null default false,
  guest_banner_text text not null default '',
  daily_stamp_limit integer not null default 3 check (daily_stamp_limit >= 1 and daily_stamp_limit <= 50),
  force_new_year_mode text not null default 'auto' check (force_new_year_mode in ('auto', 'on', 'off')),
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

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

insert into public.app_settings (id)
values (1)
on conflict (id) do nothing;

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

-- Trigger: prevent non-owners/non-developers from escalating roles via UPDATE
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role text;
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null then
      if old.id = auth.uid() then
        raise exception 'Нельзя изменить собственную роль';
      end if;

      v_actor_role := public.current_user_role();
      if v_actor_role = 'developer' then
        return new;
      elsif v_actor_role = 'owner' then
        if old.role in ('owner', 'developer') or new.role not in ('guest', 'barista') then
          raise exception 'Владелец может назначать только роли guest и barista';
        end if;
      else
        raise exception 'Изменение роли доступно только владельцу или разработчику';
      end if;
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
alter table public.app_settings enable row level security;
alter table public.cards enable row level security;
alter table public.drinks enable row level security;
alter table public.barista_profiles enable row level security;
alter table public.transactions enable row level security;

-- USERS: strict self-only access for non-developers; developer has full management access.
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

drop policy if exists "users_select_developer" on public.users;
create policy "users_select_developer"
  on public.users for select
  to authenticated
  using (public.current_user_role() = 'developer');

drop policy if exists "users_update_developer" on public.users;
create policy "users_update_developer"
  on public.users for update
  to authenticated
  using (public.current_user_role() = 'developer')
  with check (public.current_user_role() = 'developer');

-- APP SETTINGS: everyone reads settings; only developer manages
drop policy if exists "app_settings_select_all" on public.app_settings;
create policy "app_settings_select_all"
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "app_settings_developer_manage" on public.app_settings;
create policy "app_settings_developer_manage"
  on public.app_settings for all
  to authenticated
  using (public.current_user_role() = 'developer')
  with check (public.current_user_role() = 'developer');

-- CARDS: guests see own card; barista, owner & developer read balances; developer manages cards
drop policy if exists "cards_select_own_or_staff" on public.cards;
create policy "cards_select_own_or_staff"
  on public.cards for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('barista', 'owner', 'developer')
  );

drop policy if exists "cards_developer_manage" on public.cards;
create policy "cards_developer_manage"
  on public.cards for all
  to authenticated
  using (public.current_user_role() = 'developer')
  with check (public.current_user_role() = 'developer');

-- DRINKS: everyone authenticated reads menu; owner & developer manage menu
drop policy if exists "drinks_select_authenticated" on public.drinks;
create policy "drinks_select_authenticated"
  on public.drinks for select
  to authenticated
  using (true);

drop policy if exists "drinks_owner_manage" on public.drinks;
create policy "drinks_owner_manage"
  on public.drinks for all
  to authenticated
  using (public.current_user_role() in ('owner', 'developer'))
  with check (public.current_user_role() in ('owner', 'developer'));

-- BARISTA PROFILES: barista, owner & developer read; owner & developer manage
drop policy if exists "barista_profiles_select_staff" on public.barista_profiles;
create policy "barista_profiles_select_staff"
  on public.barista_profiles for select
  to authenticated
  using (public.current_user_role() in ('barista', 'owner', 'developer'));

drop policy if exists "barista_profiles_owner_manage" on public.barista_profiles;
create policy "barista_profiles_owner_manage"
  on public.barista_profiles for all
  to authenticated
  using (public.current_user_role() in ('owner', 'developer'))
  with check (public.current_user_role() in ('owner', 'developer'));

-- TRANSACTIONS: guests see own; owners & developer see all; baristas use dedicated privacy-safe RPC
drop policy if exists "transactions_select_guest_or_owner" on public.transactions;
create policy "transactions_select_guest_or_owner"
  on public.transactions for select
  to authenticated
  using (
    guest_user_id = auth.uid()
    or public.current_user_role() in ('owner', 'developer')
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

-- 4.2 Privacy-safe guest lookup by QR / card code (barista, owner & developer)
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
  if v_role not in ('barista', 'owner', 'developer') then
    raise exception 'Доступ запрещён: требуется роль бариста, владельца или разработчика';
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

-- 4.3 Atomic award_stamp (barista, owner & developer; dynamic anti-fraud limit; auto 5 -> 0 + 1 free cup)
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
  v_daily_limit integer;
  v_new_stamps integer;
  v_new_free_cups integer;
  v_triggered_free boolean := false;
  v_tx_id uuid;
  v_normalized text;
  v_barista_label text;
begin
  v_role := public.current_user_role();
  if v_role not in ('barista', 'owner', 'developer') then
    raise exception 'Доступ запрещён: начислять штампы может только бариста, владелец или разработчик';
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

  -- Anti-fraud: configurable daily limit per guest (Asia/Almaty)
  select coalesce((select daily_stamp_limit from public.app_settings where id = 1), 3)
  into v_daily_limit;

  select count(*)::int into v_stamps_today
  from public.transactions
  where card_id = v_card.id
    and type = 'paid'
    and is_reverted = false
    and (created_at at time zone 'Asia/Almaty')::date = (now() at time zone 'Asia/Almaty')::date;

  if v_stamps_today >= v_daily_limit then
    raise exception 'Достигнут лимит антифрода: максимум % штампа(ов) одному гостю в день', v_daily_limit;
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

-- 4.4 Atomic redeem_free_cup (barista, owner & developer; checks free_cups > 0 & can_redeem_free = true)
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
  if v_role not in ('barista', 'owner', 'developer') then
    raise exception 'Доступ запрещён: выдавать 6-ю чашку может только бариста, владелец или разработчик';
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

-- 4.5 Atomic undo_last_transaction (within 3 minutes, barista, owner & developer)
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
  if v_role not in ('barista', 'owner', 'developer') then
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
  if public.current_user_role() not in ('barista', 'owner', 'developer') then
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
  if public.current_user_role() not in ('owner', 'developer') then
    raise exception 'Доступ запрещён: только для владельца или разработчика';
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
  if public.current_user_role() not in ('owner', 'developer') then
    raise exception 'Доступ запрещён: только для владельца или разработчика';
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
  if public.current_user_role() not in ('owner', 'developer') then
    raise exception 'Доступ запрещён: только для владельца или разработчика';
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
  v_actor_role text;
  v_target public.users;
begin
  v_actor_role := public.current_user_role();
  if v_actor_role not in ('owner', 'developer') then
    raise exception 'Доступ запрещён: только для владельца или разработчика';
  end if;

  select * into v_target
  from public.users
  where lower(email) = lower(trim(p_email));

  if not found then
    raise exception 'Пользователь с email % ещё не входил в приложение', p_email;
  end if;

  if v_target.id = auth.uid() then
    raise exception 'Нельзя изменить собственную роль';
  end if;

  if v_actor_role = 'owner' then
    if p_role not in ('guest', 'barista') or v_target.role in ('owner', 'developer') then
      raise exception 'Владелец может назначать только роли guest или barista';
    end if;
  else
    if p_role not in ('guest', 'barista', 'owner') then
      raise exception 'Можно назначать только роли guest, barista или owner';
    end if;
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

-- 4.10 Developer Analytics, User/Card Management & Preview RPCs
create or replace function public.dev_get_overview_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_users bigint;
  v_guests_count bigint;
  v_baristas_count bigint;
  v_owners_count bigint;
  v_developers_count bigint;
  v_onboarded_guests_count bigint;
  v_new_users_today bigint;
  v_new_users_7d bigint;
  v_new_users_30d bigint;
  v_active_guests_total bigint;
  v_active_guests_7d bigint;
  v_active_guests_30d bigint;
  v_total_drinks bigint;
  v_active_drinks bigint;
  v_eligible_drinks bigint;
  v_paid_count bigint;
  v_paid_kzt bigint;
  v_free_count bigint;
  v_free_kzt bigint;
  v_pending_coupons bigint;
  v_total_stamps_on_cards bigint;
  v_popular jsonb;
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  select
    count(*),
    count(*) filter (where role = 'guest'),
    count(*) filter (where role = 'barista'),
    count(*) filter (where role = 'owner'),
    count(*) filter (where role = 'developer'),
    count(*) filter (where role = 'guest' and onboarding_completed),
    count(*) filter (where (created_at at time zone 'Asia/Almaty')::date = (now() at time zone 'Asia/Almaty')::date),
    count(*) filter (where created_at >= now() - interval '7 days'),
    count(*) filter (where created_at >= now() - interval '30 days')
  into
    v_total_users,
    v_guests_count,
    v_baristas_count,
    v_owners_count,
    v_developers_count,
    v_onboarded_guests_count,
    v_new_users_today,
    v_new_users_7d,
    v_new_users_30d
  from public.users;

  select
    count(distinct guest_user_id) filter (where not is_reverted),
    count(distinct guest_user_id) filter (where not is_reverted and created_at >= now() - interval '7 days'),
    count(distinct guest_user_id) filter (where not is_reverted and created_at >= now() - interval '30 days'),
    count(*) filter (where type = 'paid' and not is_reverted),
    coalesce(sum(price_kzt) filter (where type = 'paid' and not is_reverted), 0),
    count(*) filter (where type = 'free_redeem' and not is_reverted),
    coalesce(sum(price_kzt) filter (where type = 'free_redeem' and not is_reverted), 0)
  into
    v_active_guests_total,
    v_active_guests_7d,
    v_active_guests_30d,
    v_paid_count,
    v_paid_kzt,
    v_free_count,
    v_free_kzt
  from public.transactions;

  select
    count(*),
    count(*) filter (where is_active),
    count(*) filter (where is_active and can_earn_stamp)
  into v_total_drinks, v_active_drinks, v_eligible_drinks
  from public.drinks;

  select
    coalesce(sum(free_cups), 0),
    coalesce(sum(stamps), 0)
  into v_pending_coupons, v_total_stamps_on_cards
  from public.cards;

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
    'total_users', v_total_users,
    'guests_count', v_guests_count,
    'baristas_count', v_baristas_count,
    'owners_count', v_owners_count,
    'developers_count', v_developers_count,
    'onboarded_guests_count', v_onboarded_guests_count,
    'active_guests_total', v_active_guests_total,
    'active_guests_7d', v_active_guests_7d,
    'active_guests_30d', v_active_guests_30d,
    'new_users_today', v_new_users_today,
    'new_users_7d', v_new_users_7d,
    'new_users_30d', v_new_users_30d,
    'total_drinks', v_total_drinks,
    'active_drinks', v_active_drinks,
    'eligible_drinks', v_eligible_drinks,
    'paid_count', v_paid_count,
    'paid_kzt', v_paid_kzt,
    'free_count', v_free_count,
    'free_kzt', v_free_kzt,
    'pending_coupons', v_pending_coupons,
    'total_stamps_on_cards', v_total_stamps_on_cards,
    'popular_drinks', v_popular
  );
end;
$$;

create or replace function public.dev_list_users(
  p_search text default null,
  p_role text default null,
  p_limit integer default 200
)
returns table (
  id uuid,
  email text,
  full_name text,
  phone text,
  role text,
  onboarding_completed boolean,
  created_at timestamptz,
  card_id uuid,
  card_code text,
  stamps integer,
  free_cups integer,
  total_stamps_earned integer,
  total_free_redeemed integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_search text;
  v_role_filter text;
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  v_search := nullif(trim(coalesce(p_search, '')), '');
  v_role_filter := nullif(trim(coalesce(p_role, '')), '');

  return query
  select
    u.id,
    u.email,
    u.full_name,
    u.phone,
    u.role,
    u.onboarding_completed,
    u.created_at,
    c.id as card_id,
    c.card_code,
    coalesce(c.stamps, 0)::integer as stamps,
    coalesce(c.free_cups, 0)::integer as free_cups,
    coalesce(c.total_stamps_earned, 0)::integer as total_stamps_earned,
    coalesce(c.total_free_redeemed, 0)::integer as total_free_redeemed
  from public.users u
  left join public.cards c on c.user_id = u.id
  where (v_role_filter is null or v_role_filter = 'all' or u.role = v_role_filter)
    and (
      v_search is null
      or coalesce(u.full_name, '') ilike '%' || v_search || '%'
      or u.email ilike '%' || v_search || '%'
      or coalesce(u.phone, '') ilike '%' || v_search || '%'
      or coalesce(c.card_code, '') ilike '%' || v_search || '%'
    )
  order by
    case u.role
      when 'developer' then 0
      when 'owner' then 1
      when 'barista' then 2
      else 3
    end,
    u.created_at desc
  limit greatest(1, least(coalesce(p_limit, 200), 500));
end;
$$;

create or replace function public.dev_update_user_role(
  p_user_id uuid,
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
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  if p_role not in ('guest', 'barista', 'owner') then
    raise exception 'Можно назначать только роли guest, barista или owner';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Нельзя изменить собственную роль разработчика';
  end if;

  select * into v_target
  from public.users
  where id = p_user_id;

  if not found then
    raise exception 'Пользователь не найден';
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

create or replace function public.dev_update_guest_card(
  p_user_id uuid,
  p_stamps integer,
  p_free_cups integer
)
returns public.cards
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards;
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  if p_stamps is null or p_stamps < 0 or p_stamps > 5 then
    raise exception 'Количество штампов должно быть от 0 до 5';
  end if;

  if p_free_cups is null or p_free_cups < 0 then
    raise exception 'Количество бесплатных чашек не может быть отрицательным';
  end if;

  if not exists(select 1 from public.users where id = p_user_id) then
    raise exception 'Пользователь не найден';
  end if;

  insert into public.cards (user_id, card_code)
  values (p_user_id, public.generate_card_code())
  on conflict (user_id) do nothing;

  update public.cards
  set
    stamps = p_stamps,
    free_cups = p_free_cups
  where user_id = p_user_id
  returning * into v_card;

  return v_card;
end;
$$;

create or replace function public.dev_get_guest_card(
  p_user_id uuid
)
returns public.cards
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.cards;
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  if not exists(select 1 from public.users where id = p_user_id) then
    raise exception 'Пользователь не найден';
  end if;

  insert into public.cards (user_id, card_code)
  values (p_user_id, public.generate_card_code())
  on conflict (user_id) do nothing;

  select * into v_card
  from public.cards
  where user_id = p_user_id;

  return v_card;
end;
$$;

create or replace function public.dev_get_guest_transactions(
  p_user_id uuid,
  p_limit integer default 100
)
returns setof public.transactions
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  return query
  select *
  from public.transactions
  where guest_user_id = p_user_id
  order by created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

create or replace function public.dev_reset_loyalty_data(
  p_reset_transactions boolean default true,
  p_reset_free_cups boolean default true,
  p_reset_stamps boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_txs bigint := 0;
  v_updated_cards bigint := 0;
begin
  if public.current_user_role() <> 'developer' then
    raise exception 'Доступ запрещён: только для разработчика';
  end if;

  if not coalesce(p_reset_transactions, false)
     and not coalesce(p_reset_free_cups, false)
     and not coalesce(p_reset_stamps, false) then
    raise exception 'Выберите хотя бы один пункт для аннулирования';
  end if;

  if coalesce(p_reset_transactions, false) then
    delete from public.transactions where id is not null;
    get diagnostics v_deleted_txs = row_count;
  end if;

  update public.cards
  set
    free_cups = case when coalesce(p_reset_free_cups, false) then 0 else free_cups end,
    stamps = case when coalesce(p_reset_stamps, false) then 0 else stamps end,
    total_stamps_earned = case when coalesce(p_reset_transactions, false) then 0 else total_stamps_earned end,
    total_free_redeemed = case when coalesce(p_reset_transactions, false) then 0 else total_free_redeemed end
  where id is not null;
  get diagnostics v_updated_cards = row_count;

  return jsonb_build_object(
    'deleted_transactions', v_deleted_txs,
    'updated_cards', v_updated_cards,
    'reset_transactions', coalesce(p_reset_transactions, false),
    'reset_free_cups', coalesce(p_reset_free_cups, false),
    'reset_stamps', coalesce(p_reset_stamps, false)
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

