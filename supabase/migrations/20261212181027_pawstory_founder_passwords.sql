begin;

create table public.admin_credentials (
  email text primary key check (char_length(email) between 3 and 254 and email = lower(btrim(email))),
  password_hash text not null check (password_hash ~ '^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{43}$'),
  created_at timestamptz not null default now()
);

alter table public.admin_credentials enable row level security;
revoke all on table public.admin_credentials from public, anon, authenticated, service_role;
grant select, insert on table public.admin_credentials to service_role;

notify pgrst, 'reload schema';

commit;
