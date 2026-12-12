begin;

create table public.owner_ad_spend (
  spend_date date not null,
  currency text not null check (currency in ('usd','eur','brl','mxn')),
  amount_cents integer not null check (amount_cents >= 0),
  updated_at timestamptz not null default now(),
  primary key (spend_date, currency)
);
alter table public.owner_ad_spend enable row level security;
revoke all on table public.owner_ad_spend from public, anon, authenticated;
grant select, insert, update, delete on table public.owner_ad_spend to service_role;

create index orders_paid_metrics_idx on public.orders (paid_at) where paid_at is not null;
create index orders_recent_idx on public.orders (created_at desc);
create index previews_completed_metrics_idx on public.previews (completed_at) where completed_at is not null;
create index previews_created_metrics_idx on public.previews (created_at);
create index generation_jobs_cost_metrics_idx on public.generation_jobs (created_at) where estimated_cents > 0;
create index generation_jobs_failed_metrics_idx on public.generation_jobs (updated_at desc) where status = 'failed';

-- A read-only report for an authenticated founder's server route. Returning only
-- operational columns keeps email, token, photo and generation payloads out of the dashboard.
create function public.owner_metrics(p_since timestamptz default null)
returns jsonb
language sql stable
set search_path = ''
as $$
  with report_window as (
    select least(now(), coalesce(p_since, now() - interval '30 days')) as since
  ),
  landing_views as materialized (
    select event.session_hash
    from public.analytics_events as event
    where event.event_name = 'landing_viewed' and event.created_at >= (select since from report_window)
  ),
  visitors as materialized (
    select distinct session_hash from landing_views where session_hash is not null
  ),
  paid as materialized (
    select customer_order.id, customer_order.project_id, customer_order.locale,
      customer_order.currency, customer_order.total_cents, customer_order.tax_cents,
      customer_order.refund_cents, customer_order.payment_fee_cents,
      project.session_hash, project.style,
      case when project.attribution->>'country' ~ '^[A-Z]{2}$' then project.attribution->>'country'
        else 'unknown' end as country,
      coalesce(nullif(left(trim(project.attribution->>'utm_source'), 70), ''),
        case when coalesce(project.attribution->>'referral', project.attribution->>'ref') is not null then 'referral'
          else 'direct_or_unattributed' end) as source
    from public.orders as customer_order
    join public.story_projects as project on project.id = customer_order.project_id
    where customer_order.paid_at >= (select since from report_window) and customer_order.total_cents is not null
  ),
  report_revenue as (
    select currency, sum(total_cents) as gross_cents, sum(tax_cents) as tax_cents, sum(refund_cents) as refund_cents,
      coalesce(sum(payment_fee_cents), 0) as fee_cents, count(payment_fee_cents) as fee_known_orders,
      count(*) as paid_orders, round(avg(total_cents))::bigint as average_order_cents,
      bool_or(refund_cents > 0 and tax_cents > 0) as refund_tax_uncertain
    from paid group by currency
  ),
  report_ads as (
    select currency, sum(amount_cents) as ad_spend_cents
    from public.owner_ad_spend
    where spend_date between ((select since from report_window) at time zone 'UTC')::date and (now() at time zone 'UTC')::date
    group by currency
  ),
  report_costs as (
    select coalesce(sum(job.estimated_cents), 0) as total_cents,
      coalesce(sum(job.estimated_cents) filter (
        where (job.kind = 'preview' and project.locale = 'en') or customer_order.currency = 'usd'
      ), 0) as usd_market_cents
    from public.generation_jobs as job
    join public.story_projects as project on project.id = job.project_id
    left join public.order_items as item on item.id = job.order_item_id
    left join public.orders as customer_order on customer_order.id = item.order_id
    where job.created_at >= (select since from report_window) and job.estimated_cents > 0
  ),
  revenue as (
    select coalesce(report_revenue.currency, report_ads.currency) as currency,
      coalesce(gross_cents, 0) as gross_cents, coalesce(tax_cents, 0) as tax_cents,
      coalesce(refund_cents, 0) as refund_cents, coalesce(fee_cents, 0) as fee_cents,
      coalesce(fee_known_orders, 0) as fee_known_orders, coalesce(paid_orders, 0) as paid_orders,
      average_order_cents, ad_spend_cents,
      case when report_revenue.currency = 'usd' and fee_known_orders = paid_orders
          and not refund_tax_uncertain and ad_spend_cents is not null
        then gross_cents - tax_cents - refund_cents - fee_cents - ad_spend_cents - (select usd_market_cents from report_costs)
      end as estimated_contribution_cents
    from report_revenue full join report_ads using (currency)
  ),
  countries as (
    select country as value, currency, count(*) as orders, sum(total_cents) as gross_cents
    from paid group by country, currency order by orders desc, country, currency limit 20
  ),
  languages as (
    select locale as value, currency, count(*) as orders, sum(total_cents) as gross_cents
    from paid group by locale, currency order by orders desc, locale, currency limit 20
  ),
  sources as (
    select source as value, currency, count(*) as orders, sum(total_cents) as gross_cents
    from paid group by source, currency order by orders desc, source, currency limit 20
  ),
  themes as (
    select item.theme as value, count(*) as orders from paid
    join public.order_items as item on item.order_id = paid.id
    group by item.theme order by orders desc, item.theme limit 20
  ),
  styles as (
    select style as value, count(*) as orders from paid group by style order by orders desc, style limit 20
  ),
  recent_orders as (
    select id, created_at, paid_at, status, tier, locale, currency, subtotal_cents, total_cents,
      tax_cents, refund_cents, payment_fee_cents, confirmation_sent_at, email_sent_at
    from public.orders where created_at >= (select since from report_window)
    order by created_at desc, id limit 25
  ),
  failed_jobs as materialized (
    select id, project_id, order_item_id, created_at, updated_at, kind, stage, error_code, failures,
      estimated_cents, budget_cents, state
    from public.generation_jobs where status = 'failed' and updated_at >= (select since from report_window)
  ),
  recent_failed_jobs as (
    select job.id, job.created_at, job.updated_at, job.kind, job.stage, job.error_code, job.failures,
      job.estimated_cents, item.order_id,
      (
        job.estimated_cents < job.budget_cents and job.error_code is distinct from 'upload_deadline'
        and job.state->>'llmPending' is distinct from 'true'
        and not exists (
          select 1 from jsonb_each(case when jsonb_typeof(job.state->'illustrations') = 'object'
            then job.state->'illustrations' else '{}'::jsonb end) as illustration
          where illustration.value->>'submissionPending' = 'true'
        )
        and project.photos_deleted_at is null and project.photos_deletion_requested_at is null
        and project.deletion_requested_at is null and project.deleted_at is null
        and project.photos_cleanup_started_at is null and project.uploads_expires_at > now()
        and (job.kind = 'preview' or customer_order.status in ('paid','generating','generation_failed'))
      ) as can_retry
    from failed_jobs as job join public.story_projects as project on project.id = job.project_id
    left join public.order_items as item on item.id = job.order_item_id
    left join public.orders as customer_order on customer_order.id = item.order_id
    order by job.updated_at desc, job.id limit 20
  )
  select jsonb_build_object(
    'since', (select since from report_window),
    'visitors', (select count(*) from visitors),
    'landing_views', (select count(*) from landing_views),
    'previews', (select count(*) from public.previews where completed_at >= (select since from report_window)),
    'previews_requested', (select count(*) from public.previews where created_at >= (select since from report_window)),
    'paid_orders', (select count(*) from paid),
    'conversion_rate', (
      select count(*) filter (where exists (select 1 from paid where paid.session_hash = visitors.session_hash))::numeric
        / nullif(count(*), 0) from visitors
    ),
    'failed_jobs', (select count(*) from failed_jobs),
    'ai_estimated_usd_cents', (select total_cents from report_costs),
    'revenue', coalesce((select jsonb_agg(revenue order by currency) from revenue), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(countries order by orders desc, value, currency) from countries), '[]'::jsonb),
    'languages', coalesce((select jsonb_agg(languages order by orders desc, value, currency) from languages), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(sources order by orders desc, value, currency) from sources), '[]'::jsonb),
    'themes', coalesce((select jsonb_agg(themes order by orders desc, value) from themes), '[]'::jsonb),
    'styles', coalesce((select jsonb_agg(styles order by orders desc, value) from styles), '[]'::jsonb),
    'recent_orders', coalesce((select jsonb_agg(recent_orders order by created_at desc, id) from recent_orders), '[]'::jsonb),
    'recent_failed_jobs', coalesce((select jsonb_agg(recent_failed_jobs order by updated_at desc, id) from recent_failed_jobs), '[]'::jsonb)
  );
$$;

revoke all on function public.owner_metrics(timestamptz) from public, anon, authenticated;
grant execute on function public.owner_metrics(timestamptz) to service_role;

commit;
