-- The browser uses PawStory's own server routes. Browser database roles receive no grants.
-- Apply to a hosted Supabase project. This file does not start any local services.
begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'en' check (locale in ('en','de','fr','pt-br','es')),
  created_at timestamptz not null default now()
);

create table public.story_templates (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{0,48}$'),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.art_styles (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{0,48}$'),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.story_templates (id) values ('christmas'), ('superhero'), ('secret-life');
insert into public.art_styles (id) values ('classic'), ('cinematic'), ('watercolor');

create table public.app_settings (
  id smallint primary key default 1 check (id = 1),
  generation_paused boolean not null default false,
  preview_session_limit integer check (preview_session_limit >= 0),
  preview_ip_limit integer check (preview_ip_limit >= 0),
  daily_preview_cents integer check (daily_preview_cents >= 0),
  daily_ai_cents integer check (daily_ai_cents >= 0),
  disabled_tiers text[] not null default '{}'::text[] check (
    disabled_tiers <@ array['basic','premium','ultimate']::text[]
  ),
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);

create table public.story_projects (
  id uuid primary key,
  profile_id uuid references public.profiles (id) on delete set null,
  session_hash text not null check (session_hash ~ '^[0-9a-f]{64}$'),
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$'),
  locale text not null check (locale in ('en','de','fr','pt-br','es')),
  theme text not null references public.story_templates (id),
  style text not null references public.art_styles (id),
  input jsonb not null check (jsonb_typeof(input) = 'object'),
  attribution jsonb not null default '{}'::jsonb check (jsonb_typeof(attribution) = 'object'),
  created_at timestamptz not null default now(),
  uploads_expires_at timestamptz not null default now() + interval '30 days',
  photos_deleted_at timestamptz,
  photos_deletion_requested_at timestamptz,
  photos_cleanup_started_at timestamptz,
  deletion_requested_at timestamptz,
  deleted_at timestamptz
);
create index story_projects_session_day_idx on public.story_projects (session_hash, created_at desc);
create index story_projects_ip_day_idx on public.story_projects (ip_hash, created_at desc);
create index story_projects_uploads_expiry_idx on public.story_projects (uploads_expires_at) where photos_deleted_at is null;

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.story_projects (id) on delete cascade,
  pet_index smallint not null check (pet_index between 0 and 1),
  name text not null check (char_length(name) between 1 and 100),
  species text not null check (species in ('cat','dog')),
  details jsonb not null check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now(),
  unique (project_id, pet_index)
);

create table public.pet_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  pet_index smallint not null,
  position smallint not null check (position between 0 and 2),
  object_path text not null unique check (starts_with(object_path, project_id::text || '/')),
  created_at timestamptz not null default now(),
  foreign key (project_id, pet_index) references public.pets (project_id, pet_index) on delete cascade,
  unique (project_id, pet_index, position)
);

create table public.previews (
  project_id uuid primary key references public.story_projects (id) on delete cascade,
  status text not null default 'awaiting_upload' check (status in ('awaiting_upload','pending','generating','completed','failed')),
  title text,
  intro text,
  cover_path text check (starts_with(cover_path, project_id::text || '/')),
  character jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.orders (
  id uuid primary key,
  project_id uuid not null references public.story_projects (id) on delete restrict,
  tier text not null check (tier in ('basic','premium','ultimate')),
  locale text not null check (locale in ('en','de','fr','pt-br','es')),
  email text not null check (char_length(email) between 3 and 320),
  status text not null default 'checkout_pending' check (status in (
    'checkout_pending','awaiting_payment','payment_failed','paid','generating','completed','generation_failed','refunded'
  )),
  subtotal_cents integer not null check (subtotal_cents > 0),
  total_cents integer check (total_cents >= subtotal_cents),
  currency text not null check (currency in ('usd','eur','brl','mxn')),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  refund_cents integer not null default 0 check (refund_cents >= 0),
  payment_fee_cents integer check (payment_fee_cents >= 0),
  stripe_session_id text unique,
  stripe_payment_intent_id text unique,
  consent_at timestamptz not null,
  paid_at timestamptz,
  completed_at timestamptz,
  confirmation_sent_at timestamptz,
  confirmation_attempt_after timestamptz not null default now(),
  email_sent_at timestamptz,
  email_attempt_after timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index orders_one_open_per_project on public.orders (project_id)
  where status not in ('payment_failed','refunded');
create index orders_project_idx on public.orders (project_id);
create index orders_email_idx on public.orders (email, created_at desc);
create index orders_delivery_idx on public.orders (email_attempt_after)
  where status = 'completed' and email_sent_at is null;
create index orders_confirmation_idx on public.orders (confirmation_attempt_after)
  where status = 'paid' and confirmation_sent_at is null;
create index orders_unattached_checkout_idx on public.orders (created_at)
  where status = 'checkout_pending' and stripe_session_id is null;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  theme text not null references public.story_templates (id),
  pages smallint not null check (pages between 1 and 24),
  quality text not null check (quality in ('standard','premium')),
  dedication text check (char_length(dedication) <= 240),
  estimated_cents integer not null check (estimated_cents > 0),
  status text not null default 'pending' check (status in ('pending','generating','completed','failed','cancelled')),
  title text,
  cover_path text,
  pdf_path text,
  share_square_path text,
  share_story_path text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (order_id, theme),
  unique (id, order_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete restrict,
  stripe_payment_intent_id text not null unique,
  total_cents integer not null check (total_cents > 0),
  tax_cents integer not null check (tax_cents >= 0),
  refund_cents integer not null default 0 check (refund_cents between 0 and total_cents),
  currency text not null check (currency in ('usd','eur','brl','mxn')),
  status text not null default 'paid' check (status in ('paid','partially_refunded','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_access_tokens (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  order_id uuid not null references public.orders (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);
create index order_access_tokens_order_idx on public.order_access_tokens (order_id);
create index order_access_tokens_expiration_idx on public.order_access_tokens (expires_at);

create table public.order_recovery_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 320),
  locale text not null check (locale in ('en','de','fr','pt-br','es')),
  order_id uuid references public.orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  attempt_after timestamptz not null default now(),
  processed_at timestamptz
);
create index order_recovery_queue_idx on public.order_recovery_requests (attempt_after) where processed_at is null;
create index order_recovery_expiration_idx on public.order_recovery_requests (created_at);

create table public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('preview','comic')),
  project_id uuid not null references public.story_projects (id) on delete cascade,
  order_item_id uuid unique references public.order_items (id) on delete cascade,
  status text not null check (status in ('awaiting_upload','queued','running','completed','failed','cancelled')),
  stage text not null default 'pending' check (char_length(stage) between 1 and 40),
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object'),
  progress smallint not null default 0 check (progress between 0 and 100),
  failures smallint not null default 0 check (failures >= 0),
  error_code text,
  budget_cents integer not null check (budget_cents > 0),
  estimated_cents integer not null default 0 check (estimated_cents between 0 and budget_cents),
  available_at timestamptz not null default now(),
  started_at timestamptz,
  deadline_at timestamptz not null,
  run_token uuid,
  lease_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'preview') = (order_item_id is null)),
  check ((status = 'running') = (run_token is not null and lease_expires_at is not null))
);
create unique index generation_one_job_per_preview on public.generation_jobs (project_id) where kind = 'preview';
create index generation_jobs_queue_idx on public.generation_jobs (available_at, created_at)
  where status in ('queued','running');
create index generation_jobs_deadline_idx on public.generation_jobs (deadline_at)
  where status in ('awaiting_upload','queued','running');
create index generation_jobs_active_idx on public.generation_jobs (started_at) where status in ('queued','running');
create index generation_jobs_project_idx on public.generation_jobs (project_id);

create table public.generated_pages (
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  number smallint not null check (number between 1 and 24),
  path text not null unique,
  text text not null,
  dialogue text not null,
  created_at timestamptz not null default now(),
  primary key (order_item_id, number)
);

create table public.comic_exports (
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  kind text not null check (kind in ('cover','pdf','share_square','share_story')),
  object_path text not null,
  created_at timestamptz not null default now(),
  primary key (order_item_id, kind)
);

create table public.share_links (
  slug text primary key check (slug ~ '^[A-Za-z0-9_-]{16,80}$'),
  order_id uuid not null,
  order_item_id uuid not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  foreign key (order_item_id, order_id) references public.order_items (id, order_id) on delete cascade,
  unique (order_item_id)
);
create index share_links_order_idx on public.share_links (order_id);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  code text not null check (char_length(code) between 1 and 80),
  source_order_id uuid references public.orders (id) on delete set null,
  project_id uuid references public.story_projects (id) on delete set null,
  order_id uuid not null unique references public.orders (id) on delete restrict,
  created_at timestamptz not null default now()
);
create index referrals_code_idx on public.referrals (code);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  event_name text not null check (event_name ~ '^[a-z][a-z0-9_]{0,63}$'),
  dedupe_key text unique,
  locale text check (locale in ('en','de','fr','pt-br','es')),
  session_hash text,
  project_id uuid references public.story_projects (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  attribution jsonb not null default '{}'::jsonb check (jsonb_typeof(attribution) = 'object'),
  properties jsonb not null default '{}'::jsonb check (jsonb_typeof(properties) = 'object'),
  created_at timestamptz not null default now()
);
create index analytics_event_day_idx on public.analytics_events (event_name, created_at desc);
create index analytics_event_project_idx on public.analytics_events (project_id) where project_id is not null;

create table public.webhook_events (
  event_id text primary key,
  event_type text not null,
  order_id uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.rate_limit_windows (
  rate_key text not null,
  window_seconds integer not null,
  window_started_at timestamptz not null,
  hits integer not null default 1,
  primary key (rate_key, window_seconds, window_started_at)
);
create index rate_limit_windows_cleanup_idx on public.rate_limit_windows (window_started_at);

create table public.ai_spend_reservations (
  job_id uuid not null references public.generation_jobs (id) on delete restrict,
  usage_date date not null,
  kind text not null check (kind in ('preview','comic')),
  reserved_cents integer not null check (reserved_cents > 0),
  primary key (job_id, usage_date)
);
create index ai_spend_by_date_idx on public.ai_spend_reservations (usage_date, kind);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pawstory-private', 'pawstory-private', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Supabase combines permissive policies with OR. A restrictive policy prevents a broad
-- unrelated policy on storage.objects from accidentally granting access to this bucket.
create policy pawstory_browser_bucket_denied on storage.objects as restrictive for all
  to anon, authenticated using (bucket_id <> 'pawstory-private')
  with check (bucket_id <> 'pawstory-private');

do $permissions$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'story_templates', 'art_styles', 'story_projects', 'pets', 'pet_images', 'previews',
    'orders', 'order_items', 'payments', 'order_access_tokens', 'order_recovery_requests', 'generation_jobs', 'generated_pages',
    'comic_exports', 'share_links', 'referrals', 'analytics_events', 'webhook_events',
    'rate_limit_windows', 'ai_spend_reservations', 'app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on table public.%I to service_role', table_name);
  end loop;
end;
$permissions$;
revoke all on sequence public.analytics_events_id_seq from public, anon, authenticated;
grant usage, select on sequence public.analytics_events_id_seq to service_role;

create function public.take_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  window_start timestamptz;
  allowed boolean;
begin
  if coalesce(p_limit, 0) < 1 or coalesce(p_window_seconds, 0) not between 1 and 86400
    or coalesce(char_length(p_key), 0) not between 1 and 180 then
    return false;
  end if;
  window_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limit_windows (rate_key, window_seconds, window_started_at)
  values (p_key, p_window_seconds, window_start)
  on conflict (rate_key, window_seconds, window_started_at) do update
    set hits = rate_limit_windows.hits + 1 where rate_limit_windows.hits < p_limit
  returning true into allowed;
  return coalesce(allowed, false);
end;
$$;

create function public.reserve_preview(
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
  if jsonb_array_length(p_images) not between 1 and 3 or jsonb_array_length(p_input->'pets') not between 1 and 2 then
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

create function public.activate_preview(p_project_id uuid, p_session_hash text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  preview_job public.generation_jobs;
begin
  select job.* into preview_job from public.generation_jobs as job
  join public.story_projects as project on project.id = job.project_id
  where job.project_id = p_project_id and job.kind = 'preview' and project.session_hash = p_session_hash
    and project.deletion_requested_at is null and project.deleted_at is null
  for update of job;
  if not found or preview_job.deadline_at <= now() or preview_job.status in ('failed','cancelled') then
    return false;
  end if;
  if preview_job.status = 'awaiting_upload' then
    update public.generation_jobs set status = 'queued', available_at = now(), updated_at = now()
    where id = preview_job.id;
    update public.previews set status = 'pending' where project_id = p_project_id;
    insert into public.analytics_events (event_name, dedupe_key, locale, project_id, attribution, properties)
      select 'preview_requested', 'preview_requested:' || project.id, project.locale, project.id, project.attribution,
        jsonb_build_object('theme', project.theme, 'style', project.style)
      from public.story_projects as project where project.id = p_project_id
      on conflict (dedupe_key) do nothing;
  end if;
  return true;
end;
$$;

create function public.initialize_checkout(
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
begin
  select * into project from public.story_projects where id = p_project_id and session_hash = p_session_hash
    and deletion_requested_at is null and deleted_at is null and photos_deleted_at is null
    and photos_deletion_requested_at is null and photos_cleanup_started_at is null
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
    or (p_tier = 'basic' and jsonb_array_length(project.input->'pets') > 1)
    or exists (
      select 1 from jsonb_to_recordset(p_items) as item(theme text, pages integer, quality text, estimated_cents integer)
      left join public.story_templates as theme on theme.id = item.theme
      where theme.enabled is distinct from true or item.estimated_cents is null or item.estimated_cents < 1
        or item.pages is distinct from case when p_tier = 'basic' then 6 else 12 end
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

create function public.record_stripe_event(
  p_event_id text, p_event_type text, p_outcome text, p_order_id uuid, p_session_id text,
  p_payment_intent_id text, p_currency text, p_subtotal_cents integer, p_total_cents integer,
  p_tax_cents integer, p_refund_cents integer, p_email text default null
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  target_order public.orders;
  target_project public.story_projects;
  source_referral text;
  refunded_amount integer;
  charged_amount integer;
  charged_tax integer;
  full_refund boolean;
begin
  if p_outcome is null or p_outcome not in ('pending','paid','failed','refunded') then
    raise exception 'Unrecognized Stripe event outcome' using errcode = '22023';
  end if;

  -- Dedupe in the same transaction as payment, order, attribution and job writes.
  insert into public.webhook_events (event_id, event_type) values (p_event_id, p_event_type)
    on conflict do nothing;
  if not found then
    return 'duplicate';
  end if;

  select * into target_order from public.orders
  where (p_order_id is not null and id = p_order_id)
    or (p_order_id is null and p_payment_intent_id is not null and stripe_payment_intent_id = p_payment_intent_id)
  for update;
  if not found then
    if p_order_id is not null then
      raise exception 'Stripe event references an unknown order' using errcode = '23503';
    end if;
    return 'ignored';
  end if;

  if (p_session_id is not null and target_order.stripe_session_id is not null
      and target_order.stripe_session_id <> p_session_id)
    or (p_payment_intent_id is not null and target_order.stripe_payment_intent_id is not null
      and target_order.stripe_payment_intent_id <> p_payment_intent_id)
    or (p_currency is not null and target_order.currency <> lower(p_currency))
    or (p_subtotal_cents is not null and target_order.subtotal_cents <> p_subtotal_cents) then
    raise exception 'Stripe event does not match the order' using errcode = '22023';
  end if;
  update public.webhook_events set order_id = target_order.id where event_id = p_event_id;

  if p_outcome in ('pending','failed') then
    if p_session_id is null then
      raise exception 'Unpaid checkout events require a session ID' using errcode = '22023';
    end if;
    update public.orders set status = case when p_outcome = 'failed' then 'payment_failed' else 'awaiting_payment' end,
      stripe_session_id = coalesce(stripe_session_id, p_session_id),
      stripe_payment_intent_id = coalesce(stripe_payment_intent_id, p_payment_intent_id), updated_at = now()
    where id = target_order.id and status in ('checkout_pending','awaiting_payment');
    if not found then return 'ignored'; end if;
    return p_outcome;
  end if;

  if p_outcome = 'refunded' then
    charged_amount := coalesce(target_order.total_cents, p_total_cents);
    charged_tax := coalesce(p_tax_cents, target_order.tax_cents);
    if p_payment_intent_id is null or p_currency is null or charged_amount is null
      or charged_amount < target_order.subtotal_cents
      or (p_tax_cents is not null and (p_tax_cents < 0 or charged_amount > target_order.subtotal_cents + p_tax_cents))
      or (target_order.paid_at is not null and charged_tax <> target_order.tax_cents)
      or (p_total_cents is not null and charged_amount <> p_total_cents)
      or p_refund_cents is null or p_refund_cents not between 0 and charged_amount then
      raise exception 'Invalid Stripe refund amounts' using errcode = '22023';
    end if;
    refunded_amount := greatest(target_order.refund_cents, p_refund_cents);
    full_refund := refunded_amount = charged_amount;

    update public.orders set refund_cents = refunded_amount, total_cents = charged_amount, tax_cents = charged_tax,
      stripe_session_id = coalesce(stripe_session_id, p_session_id),
      stripe_payment_intent_id = coalesce(stripe_payment_intent_id, p_payment_intent_id),
      paid_at = case when full_refund then coalesce(paid_at, now()) else paid_at end,
      status = case when full_refund then 'refunded' else status end, updated_at = now()
      where id = target_order.id;

    insert into public.payments (order_id, stripe_payment_intent_id, total_cents, tax_cents, refund_cents, currency, status)
      values (target_order.id, p_payment_intent_id, charged_amount, charged_tax, refunded_amount,
              target_order.currency, case when full_refund then 'refunded' when refunded_amount > 0 then 'partially_refunded' else 'paid' end)
      on conflict (order_id) do update set refund_cents = excluded.refund_cents, tax_cents = excluded.tax_cents,
        status = excluded.status, updated_at = now();
    if full_refund then
      update public.generation_jobs set status = 'cancelled', run_token = null, lease_expires_at = null, updated_at = now()
      where order_item_id in (select id from public.order_items where order_id = target_order.id)
        and status in ('queued','running');
      update public.order_items set status = 'cancelled' where order_id = target_order.id and status <> 'completed';
      update public.share_links set revoked_at = now() where order_id = target_order.id and revoked_at is null;
    end if;
    return 'refunded';
  end if;

  if p_session_id is null or p_payment_intent_id is null or p_currency is null
    or p_subtotal_cents is distinct from target_order.subtotal_cents
    or p_total_cents is null or p_tax_cents is null or p_tax_cents < 0
    or p_total_cents not between p_subtotal_cents and p_subtotal_cents + p_tax_cents
    or (target_order.total_cents is not null and target_order.total_cents <> p_total_cents) then
    raise exception 'Invalid paid checkout totals' using errcode = '22023';
  end if;
  if target_order.paid_at is not null or target_order.status = 'refunded' then
    return 'ignored';
  end if;

  -- A stale failed order must never override a later open order for the same project.
  -- A conflicting Stripe payment rolls back and is visible for reconciliation in Stripe.
  update public.orders set status = 'paid', paid_at = now(), updated_at = now(),
    stripe_session_id = p_session_id, stripe_payment_intent_id = p_payment_intent_id,
    total_cents = p_total_cents, tax_cents = p_tax_cents, email = coalesce(nullif(lower(trim(p_email)), ''), email)
  where id = target_order.id;

  insert into public.payments (order_id, stripe_payment_intent_id, total_cents, tax_cents, refund_cents, currency, status)
    values (target_order.id, p_payment_intent_id, p_total_cents, p_tax_cents, target_order.refund_cents,
            target_order.currency, case when target_order.refund_cents > 0 then 'partially_refunded' else 'paid' end)
    on conflict (order_id) do update set tax_cents = excluded.tax_cents, updated_at = now();

  insert into public.generation_jobs (kind, project_id, order_item_id, status, budget_cents, deadline_at)
    select 'comic', target_order.project_id, item.id, 'queued', item.estimated_cents, now() + interval '2 days'
    from public.order_items as item where item.order_id = target_order.id
    on conflict (order_item_id) do nothing;

  select * into strict target_project from public.story_projects where id = target_order.project_id;
  insert into public.analytics_events (event_name, dedupe_key, locale, project_id, order_id, attribution, properties)
    values ('purchase_completed', 'purchase:' || target_order.id, target_order.locale, target_project.id, target_order.id,
            target_project.attribution, jsonb_build_object('tier', target_order.tier, 'currency', target_order.currency,
            'amount', p_total_cents, 'theme', target_project.theme, 'style', target_project.style))
    on conflict (dedupe_key) do nothing;

  source_referral := coalesce(target_project.attribution->>'ref', target_project.attribution->>'referral');
  if char_length(source_referral) between 1 and 80 then
    insert into public.referrals (code, source_order_id, project_id, order_id)
      values (source_referral, (select order_id from public.share_links where slug = source_referral),
              target_project.id, target_order.id)
      on conflict (order_id) do nothing;
    insert into public.analytics_events (event_name, dedupe_key, locale, project_id, order_id, attribution)
      values ('referral_conversion', 'referral:' || target_order.id, target_order.locale, target_project.id,
              target_order.id, jsonb_build_object('ref', source_referral))
      on conflict (dedupe_key) do nothing;
  end if;
  return 'paid';
end;
$$;

create function public.refresh_order_generation(p_order_id uuid)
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
    insert into public.analytics_events (event_name, dedupe_key, locale, project_id, order_id, properties)
      values ('comic_delivered', 'delivery:' || target_order.id, target_order.locale, target_order.project_id,
              target_order.id, jsonb_build_object('tier', target_order.tier))
      on conflict (dedupe_key) do nothing;
  end if;
end;
$$;

create function public.expire_generation_jobs(p_limit integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  candidate record;
  job public.generation_jobs;
  failed_count integer := 0;
begin
  for candidate in
    select jobs.id, item.order_id from public.generation_jobs as jobs
    left join public.order_items as item on item.id = jobs.order_item_id
    where jobs.deadline_at <= now() and jobs.status in ('awaiting_upload','queued','running')
    order by jobs.deadline_at, jobs.id limit greatest(0, least(100, p_limit))
  loop
    -- Order then job is the lock order for all operations that may change an order.
    if candidate.order_id is not null then
      perform 1 from public.orders where id = candidate.order_id for update;
    end if;
    update public.generation_jobs set status = 'failed',
      error_code = case when status = 'awaiting_upload' then 'upload_deadline' else 'deadline' end, updated_at = now(),
      run_token = null, lease_expires_at = null
    where id = candidate.id and deadline_at <= now() and status in ('awaiting_upload','queued','running')
    returning * into job;
    if not found then continue; end if;

    if job.kind = 'preview' then
      update public.previews set status = 'failed' where project_id = job.project_id;
    else
      update public.order_items set status = 'failed' where id = job.order_item_id;
      perform public.refresh_order_generation(candidate.order_id);
    end if;
    failed_count := failed_count + 1;
  end loop;
  return failed_count;
end;
$$;

create function public.claim_generation_jobs(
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
        customer_order.status in ('paid','generating','generation_failed') and customer_order.confirmation_sent_at is not null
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

create function public.finish_generation_job(
  p_job_id uuid, p_run_token uuid, p_stage text, p_state jsonb, p_progress integer, p_delay_seconds integer,
  p_estimated_cents integer, p_preview jsonb, p_comic jsonb
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  job public.generation_jobs;
  comic_item public.order_items;
  target_order_id uuid;
  expected_prefix text;
  terminal boolean;
begin
  select item.order_id into target_order_id from public.generation_jobs as jobs
  join public.order_items as item on item.id = jobs.order_item_id where jobs.id = p_job_id;
  if target_order_id is not null then
    perform 1 from public.orders where id = target_order_id for update;
  end if;
  select * into job from public.generation_jobs where id = p_job_id and run_token = p_run_token
    and status = 'running' and lease_expires_at > clock_timestamp() and deadline_at > clock_timestamp() for update;
  if not found then return false; end if;

  if coalesce(p_estimated_cents, 0) < 0 or job.estimated_cents + coalesce(p_estimated_cents, 0) > job.budget_cents
    or (p_preview is not null and job.kind <> 'preview') or (p_comic is not null and job.kind <> 'comic') then
    raise exception 'Invalid job result or spend' using errcode = '22023';
  end if;

  terminal := p_preview is not null or p_comic is not null;
  if not terminal and p_stage = 'completed' then
    raise exception 'Completed jobs require a published artifact' using errcode = '22023';
  end if;
  expected_prefix := job.project_id::text || '/';
  if p_preview is not null then
    if jsonb_typeof(p_preview) <> 'object' or not coalesce(starts_with(p_preview->>'cover_path', expected_prefix), false)
      or coalesce(char_length(p_preview->>'title'), 0) < 1 or coalesce(char_length(p_preview->>'intro'), 0) < 1
      or p_preview->'character' is null then
      raise exception 'Incomplete preview output' using errcode = '22023';
    end if;
    update public.previews set status = 'completed', title = p_preview->>'title', intro = p_preview->>'intro',
      cover_path = p_preview->>'cover_path', character = p_preview->'character', completed_at = now()
    where project_id = job.project_id;
    insert into public.analytics_events (event_name, dedupe_key, locale, project_id, attribution, properties)
      select 'preview_completed', 'preview_completed:' || project.id, project.locale, project.id, project.attribution,
        jsonb_build_object('theme', project.theme, 'style', project.style)
      from public.story_projects as project where project.id = job.project_id
      on conflict (dedupe_key) do nothing;
  end if;

  if p_comic is not null then
    select * into strict comic_item from public.order_items where id = job.order_item_id;
    if jsonb_typeof(p_comic) <> 'object' or jsonb_typeof(p_comic->'pages') is distinct from 'array'
      or not coalesce(starts_with(p_comic->>'cover_path', expected_prefix), false)
      or not coalesce(starts_with(p_comic->>'pdf_path', expected_prefix), false)
      or coalesce(char_length(p_comic->>'title'), 0) < 1 then
      raise exception 'Incomplete comic output' using errcode = '22023';
    end if;
    if jsonb_array_length(p_comic->'pages') <> comic_item.pages or exists (
      select 1 from jsonb_to_recordset(p_comic->'pages') as page(number integer, path text, text text, dialogue text)
      where page.number is null or page.number not between 1 and comic_item.pages or page.text is null
        or not coalesce(starts_with(page.path, expected_prefix), false)
    ) then
      raise exception 'Comic output does not match the page entitlement' using errcode = '22023';
    end if;
    if ((p_comic->>'share_square_path') is not null and not starts_with(p_comic->>'share_square_path', expected_prefix))
      or ((p_comic->>'share_story_path') is not null and not starts_with(p_comic->>'share_story_path', expected_prefix)) then
      raise exception 'Invalid comic share asset' using errcode = '22023';
    end if;

    update public.order_items set status = 'completed', title = p_comic->>'title', cover_path = p_comic->>'cover_path',
      pdf_path = p_comic->>'pdf_path', share_square_path = p_comic->>'share_square_path',
      share_story_path = p_comic->>'share_story_path', completed_at = now()
    where id = job.order_item_id;
    insert into public.generated_pages (order_item_id, number, path, text, dialogue)
      select job.order_item_id, page.number, page.path, page.text, coalesce(page.dialogue, '')
      from jsonb_to_recordset(p_comic->'pages') as page(number smallint, path text, text text, dialogue text)
      on conflict (order_item_id, number) do update set path = excluded.path, text = excluded.text, dialogue = excluded.dialogue;
    insert into public.comic_exports (order_item_id, kind, object_path)
      select job.order_item_id, export.kind, export.path from (values
        ('cover', p_comic->>'cover_path'), ('pdf', p_comic->>'pdf_path'),
        ('share_square', p_comic->>'share_square_path'), ('share_story', p_comic->>'share_story_path')
      ) as export(kind, path) where export.path is not null
      on conflict (order_item_id, kind) do update set object_path = excluded.object_path;
  end if;

  update public.generation_jobs set status = case when terminal then 'completed' else 'queued' end,
    stage = case when terminal then 'completed' else p_stage end,
    progress = case when terminal then 100 else greatest(job.progress, least(99, coalesce(p_progress, job.progress))) end,
    state = coalesce(p_state, job.state), failures = 0, error_code = null,
    estimated_cents = job.estimated_cents + coalesce(p_estimated_cents, 0),
    available_at = now() + make_interval(secs => greatest(0, least(900, coalesce(p_delay_seconds, 0)))),
    run_token = null, lease_expires_at = null, updated_at = now()
  where id = job.id;
  if target_order_id is not null then perform public.refresh_order_generation(target_order_id); end if;
  return true;
end;
$$;

create function public.fail_generation_job(
  p_job_id uuid, p_run_token uuid, p_error_code text, p_retry boolean, p_delay_seconds integer, p_max_failures integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  job public.generation_jobs;
  target_order_id uuid;
  should_retry boolean;
  retry_at timestamptz := now() + make_interval(secs => greatest(0, least(1800, coalesce(p_delay_seconds, 0))));
begin
  select item.order_id into target_order_id from public.generation_jobs as jobs
  join public.order_items as item on item.id = jobs.order_item_id where jobs.id = p_job_id;
  if target_order_id is not null then perform 1 from public.orders where id = target_order_id for update; end if;

  select * into job from public.generation_jobs where id = p_job_id and run_token = p_run_token
    and status = 'running' and lease_expires_at > clock_timestamp() and deadline_at > clock_timestamp() for update;
  if not found then return false; end if;

  should_retry := coalesce(p_retry, false) and job.failures + 1 < greatest(1, least(12, p_max_failures))
    and retry_at < job.deadline_at;
  update public.generation_jobs set status = case when should_retry then 'queued' else 'failed' end,
    failures = job.failures + 1, available_at = retry_at, updated_at = now(),
    error_code = left(regexp_replace(lower(coalesce(p_error_code, 'generation_error')), '[^a-z0-9_-]', '', 'g'), 60),
    run_token = null, lease_expires_at = null where id = job.id;

  if not should_retry then
    if job.kind = 'preview' then
      update public.previews set status = 'failed' where project_id = job.project_id;
    else
      update public.order_items set status = 'failed' where id = job.order_item_id;
    end if;
  end if;
  if target_order_id is not null then perform public.refresh_order_generation(target_order_id); end if;
  return true;
end;
$$;

create function public.retry_generation_job(p_job_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  job public.generation_jobs;
  target_order_id uuid;
  target_order_status text;
begin
  select item.order_id into target_order_id from public.generation_jobs as jobs
  join public.order_items as item on item.id = jobs.order_item_id where jobs.id = p_job_id;
  if target_order_id is not null then
    select status into target_order_status from public.orders where id = target_order_id for update;
    if target_order_status not in ('paid','generating','generation_failed') then return false; end if;
  end if;

  select jobs.* into job from public.generation_jobs as jobs
  join public.story_projects as project on project.id = jobs.project_id
  where jobs.id = p_job_id and jobs.status = 'failed' and jobs.estimated_cents < jobs.budget_cents
    and jobs.error_code is distinct from 'upload_deadline'
    and jobs.state->>'llmPending' is distinct from 'true'
    and not exists (
      select 1 from jsonb_each(case when jsonb_typeof(jobs.state->'illustrations') = 'object'
        then jobs.state->'illustrations' else '{}'::jsonb end) as step
      where step.value->>'submissionPending' = 'true'
    )
    and project.photos_deleted_at is null and project.photos_deletion_requested_at is null
    and project.deletion_requested_at is null and project.deleted_at is null
    and project.photos_cleanup_started_at is null and project.uploads_expires_at > now()
  for update of jobs;
  if not found then return false; end if;

  update public.generation_jobs set status = 'queued', failures = 0, error_code = null, available_at = now(), started_at = null,
    deadline_at = now() + case when job.kind = 'preview' then interval '45 minutes' else interval '2 days' end,
    updated_at = now() where id = job.id;
  if job.kind = 'preview' then
    update public.previews set status = 'pending' where project_id = job.project_id;
  else
    update public.order_items set status = 'pending' where id = job.order_item_id;
    perform public.refresh_order_generation(target_order_id);
  end if;
  return true;
end;
$$;

create function public.claim_photo_cleanup(p_limit integer)
returns table (project_id uuid, paths text[])
language plpgsql
set search_path = ''
as $$
declare
  target public.story_projects;
begin
  for target in
    select project.* from public.story_projects as project where project.photos_deleted_at is null
      and (project.photos_deletion_requested_at is not null or project.uploads_expires_at <= now())
      and (project.photos_cleanup_started_at is null or project.photos_cleanup_started_at < now() - interval '10 minutes')
      and not exists (
        select 1 from public.generation_jobs as job where job.project_id = project.id
          and job.status in ('awaiting_upload','queued','running')
      )
      and not exists (
        select 1 from public.orders as customer_order where customer_order.project_id = project.id
          and customer_order.status in ('checkout_pending','awaiting_payment','paid','generating')
      )
    order by coalesce(project.photos_deletion_requested_at, project.uploads_expires_at), project.id
    limit greatest(0, least(p_limit, 50)) for update of project skip locked
  loop
    update public.story_projects set photos_cleanup_started_at = now() where id = target.id;
    project_id := target.id;
    select coalesce(array_agg(image.object_path order by image.pet_index, image.position), '{}'::text[]) into paths
    from public.pet_images as image where image.project_id = target.id;
    return next;
  end loop;
end;
$$;

create function public.finish_photo_cleanup(p_project_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  -- Call only after removal through the Storage API. Deleting storage.objects
  -- metadata with SQL alone does not remove the physical Storage objects.
  update public.story_projects set photos_deleted_at = now(), photos_cleanup_started_at = null
  where id = p_project_id and photos_cleanup_started_at is not null and photos_deleted_at is null;
  if not found then return false; end if;
  delete from public.pet_images where project_id = p_project_id;
  return true;
end;
$$;

create function public.cleanup_database_ephemera()
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.orders set status = 'payment_failed', updated_at = now()
  where status = 'checkout_pending' and stripe_session_id is null and created_at < now() - interval '45 minutes';
  delete from public.rate_limit_windows where window_started_at < now() - interval '2 days';
  delete from public.order_access_tokens where expires_at <= now();
  delete from public.order_recovery_requests where created_at < now() - interval '1 day';
end;
$$;

do $functions$
declare
  signature text;
begin
  foreach signature in array array[
    'take_rate_limit(text,integer,integer)',
    'reserve_preview(uuid,text,text,text,jsonb,jsonb,jsonb,integer,integer,integer,integer,integer)',
    'activate_preview(uuid,text)',
    'initialize_checkout(uuid,uuid,text,text,text,integer,text,jsonb,timestamptz)',
    'record_stripe_event(text,text,text,uuid,text,text,text,integer,integer,integer,integer,text)',
    'refresh_order_generation(uuid)', 'expire_generation_jobs(integer)',
    'claim_generation_jobs(integer,integer,integer,integer,integer)',
    'finish_generation_job(uuid,uuid,text,jsonb,integer,integer,integer,jsonb,jsonb)',
    'fail_generation_job(uuid,uuid,text,boolean,integer,integer)', 'retry_generation_job(uuid)',
    'claim_photo_cleanup(integer)', 'finish_photo_cleanup(uuid)', 'cleanup_database_ephemera()'
  ] loop
    execute 'revoke all on function public.' || signature || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || signature || ' to service_role';
  end loop;
end;
$functions$;

commit;
