-- MyPawStory • 18/24-page packages and shared adventures for up to five pets.
-- Run the complete script in the project's Supabase SQL Editor before deploying.
-- Preserves existing orders, previews, role permissions and the previous storefront.
begin;

alter table public.pets drop constraint if exists pets_pet_index_check;
alter table public.pets add constraint pets_pet_index_check check (pet_index between 0 and 4);

create or replace function public.reserve_preview(
  p_project_id uuid, p_session_hash text, p_ip_hash text, p_request_hash text,
  p_input jsonb, p_attribution jsonb, p_images jsonb, p_estimated_cents integer,
  p_session_limit integer, p_ip_limit integer, p_daily_preview_cents integer, p_daily_ai_cents integer
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  existing_project public.story_projects;
  preview_status text;
  job_id uuid;
  usage_day date := (now() at time zone 'UTC')::date;
  day_start timestamptz := usage_day::timestamp at time zone 'UTC';
  daily_ai_cents bigint;
  daily_preview_cents bigint;
  settings public.app_settings;
begin
  -- Serialize spend reservations and exact-request admission across all app instances.
  perform pg_advisory_xact_lock(124620, 1);
  select * into existing_project from public.story_projects where id = p_project_id;
  if found then
    if existing_project.session_hash is distinct from p_session_hash or existing_project.request_hash is distinct from p_request_hash
      or existing_project.deletion_requested_at is not null or existing_project.deleted_at is not null then
      return jsonb_build_object('result', 'conflict');
    end if;
    select status into preview_status from public.previews where project_id = p_project_id;
    return jsonb_build_object('result', 'existing', 'project_id', p_project_id, 'status', preview_status);
  end if;

  select * into strict settings from public.app_settings where id = 1;
  if settings.generation_paused
    or not exists (select 1 from public.story_templates where id = p_input->>'theme' and enabled)
    or not exists (select 1 from public.art_styles where id = p_input->>'style' and enabled) then
    return jsonb_build_object('result', 'unavailable');
  end if;
  if p_estimated_cents is null or p_estimated_cents < 1 or p_session_hash is null or p_ip_hash is null
    or p_request_hash is null or jsonb_typeof(p_images) is distinct from 'array'
    or jsonb_typeof(p_input->'pets') is distinct from 'array' or p_session_limit is null or p_ip_limit is null
    or p_daily_ai_cents is null or p_daily_preview_cents is null then
    raise exception 'Invalid preview request' using errcode = '22023';
  end if;
  if jsonb_array_length(p_images) not between 1 and 5 or jsonb_array_length(p_input->'pets') not between 1 and 5 then
    raise exception 'Invalid photo count' using errcode = '22023';
  end if;

  if (select count(*) from public.story_projects where session_hash = p_session_hash and created_at >= day_start)
      >= least(p_session_limit, settings.preview_session_limit)
    or (select count(*) from public.story_projects where ip_hash = p_ip_hash and created_at >= day_start)
      >= least(p_ip_limit, settings.preview_ip_limit) then
    return jsonb_build_object('result', 'limited');
  end if;
  select coalesce(sum(reserved_cents), 0), coalesce(sum(reserved_cents) filter (where kind = 'preview'), 0)
    into daily_ai_cents, daily_preview_cents
  from public.ai_spend_reservations where usage_date = usage_day;
  if daily_ai_cents + p_estimated_cents > least(p_daily_ai_cents, settings.daily_ai_cents)
    or daily_preview_cents + p_estimated_cents > least(p_daily_preview_cents, settings.daily_preview_cents) then
    return jsonb_build_object('result', 'budget');
  end if;

  insert into public.story_projects (id, session_hash, ip_hash, request_hash, locale, theme, style, input, attribution)
  values (p_project_id, p_session_hash, p_ip_hash, p_request_hash, p_input->>'locale', p_input->>'theme',
          p_input->>'style', p_input, coalesce(p_attribution, '{}'::jsonb));
  insert into public.pets (project_id, pet_index, name, species, details)
  select p_project_id, (position - 1)::smallint, pet->>'name', pet->>'species', pet
  from jsonb_array_elements(p_input->'pets') with ordinality as input_pet(pet, position);
  insert into public.pet_images (project_id, pet_index, position, object_path)
  select p_project_id, image.pet_index, image.position, image.object_path
  from jsonb_to_recordset(p_images) as image(pet_index smallint, position smallint, object_path text);
  if exists (
    select 1 from public.pets as pet where pet.project_id = p_project_id and (
      (pet.details->>'photoCount')::integer is null
      or (pet.details->>'photoCount')::integer <> (
        select count(*) from public.pet_images as image
        where image.project_id = p_project_id and image.pet_index = pet.pet_index
          and image.position < (pet.details->>'photoCount')::integer
      )
      or not exists (
        select 1 from public.pet_images as image
        where image.project_id = p_project_id and image.pet_index = pet.pet_index and image.position = 0
      )
    )
  ) or jsonb_array_length(p_images) <> (
    select sum((pet.details->>'photoCount')::integer) from public.pets as pet where pet.project_id = p_project_id
  ) then
    raise exception 'Photos do not match the supplied pets' using errcode = '22023';
  end if;

  insert into public.previews (project_id) values (p_project_id);
  insert into public.generation_jobs (kind, project_id, status, budget_cents, deadline_at)
    values ('preview', p_project_id, 'awaiting_upload', p_estimated_cents, now() + interval '45 minutes')
    returning id into job_id;
  insert into public.ai_spend_reservations (job_id, usage_date, kind, reserved_cents)
    values (job_id, usage_day, 'preview', p_estimated_cents);
  return jsonb_build_object('result', 'reserved', 'project_id', p_project_id, 'status', 'awaiting_upload');
end;
$$;

create or replace function public.initialize_checkout(
  p_order_id uuid, p_project_id uuid, p_session_hash text, p_tier text, p_email text,
  p_subtotal_cents integer, p_currency text, p_items jsonb, p_consent_at timestamptz
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  project public.story_projects;
  previous_order public.orders;
  payment_email text := lower(trim(p_email));
  item_count integer;
  offer_name text;
  page_count integer;
  pet_limit integer;
begin
  select * into project from public.story_projects where id = p_project_id and session_hash = p_session_hash
    and deletion_requested_at is null and deleted_at is null and photos_deleted_at is null
    and photos_deletion_requested_at is null and photos_cleanup_started_at is null
    and uploads_expires_at > now()
  for update;
  if not found or not exists (
    select 1 from public.previews where project_id = p_project_id and status = 'completed'
  ) then
    return jsonb_build_object('result', 'unavailable');
  end if;

  update public.orders set status = 'payment_failed', updated_at = now()
  where project_id = project.id and status = 'checkout_pending' and stripe_session_id is null
    and created_at < now() - interval '45 minutes';

  if jsonb_typeof(p_items) is distinct from 'array' then
    return jsonb_build_object('result', 'unavailable');
  end if;
  item_count := jsonb_array_length(p_items);
  if item_count <> (select count(distinct item->>'theme') from jsonb_array_elements(p_items) as item) then
    return jsonb_build_object('result', 'unavailable');
  end if;
  -- The same validation applies to Stripe orders and authenticated zero-price tests.
  -- Previous deployments omit the offer field and only support 6/12 story pages.
  offer_name := p_items->0->>'offer';
  if offer_name is null then
    page_count := case when p_tier = 'basic' then 6 else 12 end;
    pet_limit := case when p_tier = 'basic' then 1 else 2 end;
  elsif p_currency is distinct from 'usd' then
    return jsonb_build_object('result', 'unavailable');
  elsif offer_name = 'comic' and p_tier = 'basic' and p_subtotal_cents = 1999 then
    page_count := 18;
    pet_limit := 1;
  elsif offer_name = 'bundle' and p_tier = 'basic' and p_subtotal_cents = 2999 then
    page_count := 18;
    pet_limit := 2;
  elsif offer_name = 'premium' and p_tier = 'premium' and p_subtotal_cents = 3999 then
    page_count := 24;
    pet_limit := 5;
  else
    return jsonb_build_object('result', 'unavailable');
  end if;
  if coalesce(jsonb_array_length(project.input->'pets'), 0) not between 1 and pet_limit then
    return jsonb_build_object('result', 'unavailable');
  end if;

  select * into previous_order from public.orders where project_id = project.id and status not in ('payment_failed','refunded')
  for update;
  if found then
    if previous_order.tier = p_tier and previous_order.email = payment_email
      and previous_order.currency = p_currency and previous_order.subtotal_cents = p_subtotal_cents
      and previous_order.status in ('checkout_pending','awaiting_payment')
      and item_count = (select count(*) from public.order_items where order_id = previous_order.id)
      and not exists (
        select 1 from jsonb_to_recordset(p_items) as requested(theme text, pages smallint, quality text, dedication text)
        left join public.order_items as saved on saved.order_id = previous_order.id and saved.theme = requested.theme
        where saved.id is null or saved.pages is distinct from requested.pages or saved.quality is distinct from requested.quality
          or saved.dedication is distinct from
            case when requested.quality = 'premium' then coalesce(requested.dedication, project.input->>'dedication') end
      ) then
      return jsonb_build_object('result', 'existing', 'order_id', previous_order.id,
                                'stripe_session_id', previous_order.stripe_session_id);
    end if;
    return jsonb_build_object('result', 'conflict');
  end if;

  if p_tier not in ('basic','premium','ultimate') or coalesce(p_subtotal_cents, 0) <= 0
    or p_consent_at is null
    or p_tier = any((select disabled_tiers from public.app_settings where id = 1)::text[])
    or (select generation_paused from public.app_settings where id = 1) then
    return jsonb_build_object('result', 'unavailable');
  end if;
  if item_count <> (case when p_tier = 'ultimate' then 3 else 1 end)
    or exists (
      select 1 from jsonb_to_recordset(p_items) as item(theme text, pages integer, quality text, estimated_cents integer)
      left join public.story_templates as theme on theme.id = item.theme
      where theme.enabled is distinct from true or item.estimated_cents is null or item.estimated_cents < 1
        or item.pages is distinct from page_count
        or item.quality is distinct from case when p_tier = 'basic' then 'standard' else 'premium' end
    )
    or not exists (select 1 from jsonb_array_elements(p_items) as item where item->>'theme' = project.theme) then
    return jsonb_build_object('result', 'unavailable');
  end if;

  insert into public.orders (id, project_id, tier, locale, email, subtotal_cents, currency, consent_at)
    values (p_order_id, project.id, p_tier, project.locale, payment_email, p_subtotal_cents, lower(p_currency), p_consent_at);
  insert into public.order_items (order_id, theme, pages, quality, estimated_cents, dedication)
  select p_order_id, item.theme, item.pages, item.quality, item.estimated_cents,
    case when item.quality = 'premium' then coalesce(item.dedication, project.input->>'dedication') end
  from jsonb_to_recordset(p_items) as item(theme text, pages smallint, quality text, estimated_cents integer, dedication text);

  return jsonb_build_object('result', 'created', 'order_id', p_order_id, 'stripe_session_id', null);
end;
$$;

commit;
