-- ============================================================================
-- Migration: Add dev_reset_loyalty_data RPC for Developer account
-- Idempotent: Safe to run on an existing QAZBEK'S COFFEE Supabase database
-- ============================================================================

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
