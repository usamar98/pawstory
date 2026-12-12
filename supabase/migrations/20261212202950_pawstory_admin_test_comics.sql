begin;

-- Only an admin test can have a zero subtotal. It has no payment, checkout
-- consent or customer email receipts, even after completion or a retry.
alter table public.orders
  add column is_admin_test boolean not null default false,
  alter column consent_at drop not null,
  drop constraint orders_subtotal_cents_check,
  add constraint orders_checkout_or_admin_test check (
    (not is_admin_test and subtotal_cents > 0 and consent_at is not null)
    or (is_admin_test and subtotal_cents = 0 and total_cents is not distinct from 0
      and status in ('generating', 'completed', 'generation_failed')
      and consent_at is null and paid_at is null and stripe_session_id is null
      and stripe_payment_intent_id is null and payment_fee_cents is null
      and tax_cents = 0 and refund_cents = 0 and confirmation_sent_at is null and email_sent_at is null)
  );

-- Called only by the server after verifying both the admin and the preview's owner.
create function public.create_admin_test_comic(
  p_project_id uuid, p_session_hash text, p_admin_email text, p_tier text,
  p_catalog_cents integer, p_currency text, p_items jsonb, p_daily_ai_cents integer
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  test_order_id uuid;
  checkout jsonb;
  usage_day date := (now() at time zone 'UTC')::date;
  current_budget integer;
  reserved bigint;
  requested bigint;
begin
  if not exists (select 1 from public.admin_credentials where email = p_admin_email) then
    return jsonb_build_object('result', 'unavailable');
  end if;

  -- Use the same spend and project locks as preview admissions and the job queue.
  perform pg_advisory_xact_lock(124620, 1);
  perform 1 from public.story_projects
    where id = p_project_id and session_hash = p_session_hash
      and deleted_at is null and deletion_requested_at is null
    for update;
  if not found then return jsonb_build_object('result', 'unavailable'); end if;

  select id into test_order_id from public.orders
    where project_id = p_project_id and is_admin_test and email = p_admin_email;
  if found then
    return jsonb_build_object('result', 'existing', 'order_id', test_order_id);
  end if;

  if p_daily_ai_cents is null or jsonb_typeof(p_items) is distinct from 'array' then
    return jsonb_build_object('result', 'unavailable');
  end if;
  select least(p_daily_ai_cents, daily_ai_cents) into strict current_budget
    from public.app_settings where id = 1;
  select coalesce(sum(reserved_cents), 0) into reserved
    from public.ai_spend_reservations where usage_date = usage_day;
  select sum(estimated_cents) into requested
    from jsonb_to_recordset(p_items) as item(estimated_cents integer);
  if reserved + requested > current_budget then return jsonb_build_object('result', 'budget'); end if;

  -- Reuse checkout's entitlement, photo, catalog and pause checks. Only a row
  -- created in this transaction may be converted. Never adopt an existing checkout.
  test_order_id := gen_random_uuid();
  checkout := public.initialize_checkout(
    test_order_id, p_project_id, p_session_hash, p_tier, p_admin_email,
    p_catalog_cents, p_currency, p_items, now()
  );
  if checkout->>'result' in ('conflict', 'existing') then
    return jsonb_build_object('result', 'conflict');
  end if;
  if checkout->>'result' is distinct from 'created' then
    return jsonb_build_object('result', 'unavailable');
  end if;

  update public.orders set is_admin_test = true, status = 'generating',
    subtotal_cents = 0, total_cents = 0, consent_at = null
    where id = test_order_id;
  with jobs as (
    insert into public.generation_jobs (kind, project_id, order_item_id, status, budget_cents, deadline_at)
      select 'comic', p_project_id, id, 'queued', estimated_cents, now() + interval '2 days'
      from public.order_items where order_id = test_order_id
      returning id, budget_cents
  )
  insert into public.ai_spend_reservations (job_id, usage_date, kind, reserved_cents)
    select id, usage_day, 'comic', budget_cents from jobs;

  return jsonb_build_object('result', 'created', 'order_id', test_order_id);
end;
$$;

revoke all on function public.create_admin_test_comic(uuid,text,text,text,integer,text,jsonb,integer)
  from public, anon, authenticated;
grant execute on function public.create_admin_test_comic(uuid,text,text,text,integer,text,jsonb,integer)
  to service_role;

-- Customer jobs still require confirmation. Admin tests are delivered in the reader.
create or replace function public.claim_generation_jobs(
  p_limit integer, p_concurrency integer, p_lease_seconds integer, p_daily_ai_cents integer,
  p_daily_preview_cents integer default null
)
returns setof public.generation_jobs
language plpgsql
set search_path = ''
as $$
declare
  job public.generation_jobs;
  settings public.app_settings;
  available_slots integer;
  active_jobs integer;
  claimed_slots integer := 0;
  usage_day date := (now() at time zone 'UTC')::date;
  reserved_total bigint;
  reserved_preview bigint;
  cost_remaining integer;
begin
  perform pg_advisory_xact_lock(124620, 1);
  perform public.expire_generation_jobs(20);
  select * into strict settings from public.app_settings where id = 1;
  if settings.generation_paused or coalesce(p_limit, 0) < 1 or coalesce(p_concurrency, 0) < 1 or p_daily_ai_cents is null
    or least(p_daily_ai_cents, settings.daily_ai_cents) < 1 then
    return;
  end if;

  select least(p_limit, 20, p_concurrency - count(*)::integer) into available_slots
  from public.generation_jobs where status = 'running' and lease_expires_at > now();
  if available_slots < 1 then return; end if;
  select count(*)::integer into active_jobs from public.generation_jobs
  where status in ('queued','running') and started_at is not null;

  select coalesce(sum(reserved_cents), 0), coalesce(sum(reserved_cents) filter (where kind = 'preview'), 0)
    into reserved_total, reserved_preview from public.ai_spend_reservations where usage_date = usage_day;
  for job in
    select candidate.* from public.generation_jobs as candidate
    join public.story_projects as project on project.id = candidate.project_id
    left join public.order_items as item on item.id = candidate.order_item_id
    left join public.orders as customer_order on customer_order.id = item.order_id
    where candidate.deadline_at > now()
      and project.photos_deleted_at is null and project.deleted_at is null
      and ((candidate.status = 'queued' and candidate.available_at <= now())
        or (candidate.status = 'running' and candidate.lease_expires_at <= now()))
      and (candidate.kind = 'preview' or (
        customer_order.status in ('paid','generating','generation_failed')
        and (customer_order.is_admin_test or customer_order.confirmation_sent_at is not null)
      ))
    order by (candidate.started_at is null), candidate.available_at, candidate.created_at, candidate.id
    for update of candidate skip locked
  loop
    exit when claimed_slots >= available_slots;
    if job.started_at is null and active_jobs >= p_concurrency then exit; end if;

    -- Preview spend is booked on admission. Resumed jobs book their remaining
    -- estimated spend on a new UTC day before additional provider work starts.
    if not exists (
      select 1 from public.ai_spend_reservations as reservation where reservation.job_id = job.id and usage_date = usage_day
    ) then
      cost_remaining := job.budget_cents - job.estimated_cents;
      if reserved_total + cost_remaining > least(p_daily_ai_cents, settings.daily_ai_cents)
        or (job.kind = 'preview' and reserved_preview + cost_remaining > least(p_daily_preview_cents, settings.daily_preview_cents))
      then continue; end if;
      if cost_remaining > 0 then
        insert into public.ai_spend_reservations (job_id, usage_date, kind, reserved_cents)
          values (job.id, usage_day, job.kind, cost_remaining);
        reserved_total := reserved_total + cost_remaining;
        if job.kind = 'preview' then reserved_preview := reserved_preview + cost_remaining; end if;
      end if;
    end if;

    if job.started_at is null then active_jobs := active_jobs + 1; end if;
    update public.generation_jobs set status = 'running', run_token = gen_random_uuid(), updated_at = now(),
      started_at = coalesce(job.started_at, now()),
      lease_expires_at = least(job.deadline_at, now() + make_interval(secs => greatest(30, least(600, coalesce(p_lease_seconds, 120)))))
      where id = job.id returning * into job;
    if job.kind = 'preview' then
      update public.previews set status = 'generating' where project_id = job.project_id;
    else
      update public.order_items set status = 'generating' where id = job.order_item_id;
    end if;
    claimed_slots := claimed_slots + 1;
    return next job;
  end loop;
end;
$$;

-- Keep internal tests out of the customer delivery funnel.
create or replace function public.refresh_order_generation(p_order_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  target_order public.orders;
begin
  select * into target_order from public.orders where id = p_order_id for update;
  if not found or target_order.status not in ('paid','generating','generation_failed') then
    return;
  end if;
  if exists (select 1 from public.order_items where order_id = p_order_id and status in ('pending','generating')) then
    update public.orders set status = 'generating', updated_at = now() where id = p_order_id;
  elsif exists (select 1 from public.order_items where order_id = p_order_id and status in ('failed','cancelled')) then
    update public.orders set status = 'generation_failed', updated_at = now() where id = p_order_id;
  elsif exists (select 1 from public.order_items where order_id = p_order_id and status = 'completed') then
    update public.orders set status = 'completed', completed_at = now(), updated_at = now() where id = p_order_id;
    if target_order.is_admin_test then return; end if;
    insert into public.analytics_events (event_name, dedupe_key, locale, project_id, order_id, properties)
      values ('comic_delivered', 'delivery:' || target_order.id, target_order.locale, target_order.project_id,
              target_order.id, jsonb_build_object('tier', target_order.tier))
      on conflict (dedupe_key) do nothing;
  end if;
end;
$$;

notify pgrst, 'reload schema';

commit;
