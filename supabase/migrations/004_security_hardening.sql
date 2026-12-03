-- PingCue Migration 004: Security hardening
-- 1) Keep reminder_logs quota history when an invoice is deleted (ON DELETE SET NULL).
-- 2) Enforce atomic DB-level test_email hourly/daily limits (blocks concurrent bursts).
-- 3) Enforce DB-level invoice bounds, reminder_offsets range, and per-user total invoice cap.
-- Safe to run idempotently in Supabase Dashboard -> SQL Editor.

-- 1. Preserve reminder_logs on invoice deletion so deleting an invoice cannot reset quotas
alter table public.reminder_logs
  alter column invoice_id drop not null;

do $$
declare
  fk_name text;
begin
  for fk_name in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.reminder_logs'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.invoices'::regclass
  loop
    execute format('alter table public.reminder_logs drop constraint %I', fk_name);
  end loop;
end
$$;

alter table public.reminder_logs
  add constraint reminder_logs_invoice_id_fkey
  foreign key (invoice_id) references public.invoices(id) on delete set null;

drop index if exists public.reminder_logs_unique_scheduled_send;
create unique index if not exists reminder_logs_unique_scheduled_send
  on public.reminder_logs (invoice_id, offset_days, coalesce(scheduled_for, date '1970-01-01'))
  where channel = 'email' and invoice_id is not null;

-- 2. Atomic test-email rate limit trigger (5/hour, 10/day per user)
create or replace function public.enforce_test_email_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  daily_count integer;
  hourly_count integer;
begin
  if new.channel = 'test_email' then
    perform pg_advisory_xact_lock(hashtext('test_email:' || new.user_id::text));

    select count(*)
    into daily_count
    from public.reminder_logs
    where user_id = new.user_id
      and channel = 'test_email'
      and sent_at >= now() - interval '24 hours';

    if daily_count >= 10 then
      raise exception 'TEST_EMAIL_DAILY_LIMIT: Daily test email limit reached (10 per 24 hours).'
        using errcode = 'P0001';
    end if;

    select count(*)
    into hourly_count
    from public.reminder_logs
    where user_id = new.user_id
      and channel = 'test_email'
      and sent_at >= now() - interval '1 hour';

    if hourly_count >= 5 then
      raise exception 'TEST_EMAIL_HOURLY_LIMIT: Hourly test email limit reached (5 per hour).'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists reminder_logs_enforce_test_email_limit on public.reminder_logs;
create trigger reminder_logs_enforce_test_email_limit
  before insert on public.reminder_logs
  for each row execute function public.enforce_test_email_rate_limit();

-- 3. DB-level invoice validation constraints (NOT VALID preserves any legacy rows while guarding all new writes)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'invoices_payment_link_https_chk'
      and conrelid = 'public.invoices'::regclass
  ) then
    alter table public.invoices
      add constraint invoices_payment_link_https_chk
      check (payment_link is null or (length(payment_link) <= 500 and payment_link ~* '^https://'))
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'invoices_title_len_chk'
      and conrelid = 'public.invoices'::regclass
  ) then
    alter table public.invoices
      add constraint invoices_title_len_chk
      check (length(btrim(title)) between 1 and 140 and title !~ '[[:cntrl:]]')
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'invoices_client_name_len_chk'
      and conrelid = 'public.invoices'::regclass
  ) then
    alter table public.invoices
      add constraint invoices_client_name_len_chk
      check (length(btrim(client_name)) between 1 and 120 and client_name !~ '[[:cntrl:]]')
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'invoices_client_email_len_chk'
      and conrelid = 'public.invoices'::regclass
  ) then
    alter table public.invoices
      add constraint invoices_client_email_len_chk
      check (length(btrim(client_email)) between 3 and 254 and client_email !~ '[[:cntrl:][:space:]]')
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'invoices_due_date_range_chk'
      and conrelid = 'public.invoices'::regclass
  ) then
    alter table public.invoices
      add constraint invoices_due_date_range_chk
      check (due_date between date '1970-01-01' and date '2100-12-31')
      not valid;
  end if;
end
$$;

-- 4. Upgrade invoice trigger: enforce reminder_offsets bounds (-60..180), total invoice cap, and Free 1-active-invoice cap
create or replace function public.enforce_free_plan_invoice_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan text;
  total_count integer;
  total_limit integer;
begin
  if exists (
    select 1
    from unnest(new.reminder_offsets) as o
    where o is null or o < -60 or o > 180
  ) then
    raise exception 'INVALID_REMINDER_OFFSETS: Reminder offsets must be between -60 and 180 days.'
      using errcode = '22023';
  end if;

  if tg_op = 'INSERT' or new.amount_received_minor < new.amount_minor then
    perform pg_advisory_xact_lock(hashtext(new.user_id::text));

    select plan
    into user_plan
    from public.profiles
    where id = new.user_id;

    if tg_op = 'INSERT' then
      total_limit := case when coalesce(user_plan, 'free') = 'founding_pass' then 2000 else 50 end;

      select count(*)
      into total_count
      from public.invoices
      where user_id = new.user_id;

      if total_count >= total_limit then
        raise exception 'TOTAL_INVOICE_LIMIT: Stored invoice limit reached (%).', total_limit
          using errcode = 'P0001';
      end if;
    end if;

    if new.amount_received_minor < new.amount_minor
      and coalesce(user_plan, 'free') = 'free'
      and exists (
        select 1
        from public.invoices
        where user_id = new.user_id
          and id is distinct from new.id
          and amount_received_minor < amount_minor
      ) then
      raise exception 'FREE_PLAN_LIMIT: Free plan allows 1 active invoice at a time.'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;
