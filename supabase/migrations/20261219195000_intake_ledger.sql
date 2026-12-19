begin;

create schema if not exists intake_private;
revoke all on schema intake_private from public, anon, authenticated;

create table intake_private.attempts (
  id uuid primary key,
  ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
  reserved_at timestamptz not null,
  reserved_micros integer not null check (reserved_micros = 23020),
  settled_at timestamptz,
  settled_micros integer,
  check ((settled_at is null) = (settled_micros is null)),
  check (settled_micros between 0 and reserved_micros)
);
create index on intake_private.attempts (ip_hash, reserved_at);
create index on intake_private.attempts (settled_at);
alter table intake_private.attempts enable row level security;
revoke all on table intake_private.attempts from public, anon, authenticated, service_role;

create function public.reserve_intake(attempt uuid, ip_hash text, amount integer)
returns text language plpgsql security definer set search_path = '' as $$
declare
  current_time_utc timestamptz;
  start_of_day timestamptz;
  used_micros bigint;
begin
  if attempt is null or ip_hash is null or ip_hash !~ '^[a-f0-9]{64}$' or amount is distinct from 23020 then
    raise exception 'Invalid intake reservation';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(71034, 23020);
  current_time_utc := pg_catalog.clock_timestamp();
  start_of_day := pg_catalog.date_trunc('day', current_time_utc, 'UTC');
  if exists (select 1 from intake_private.attempts a where a.id = attempt) then
    return 'duplicate';
  end if;
  if current_time_utc >= start_of_day + interval '23 hours 58 minutes' then
    return 'budget-boundary';
  end if;
  if (select count(*) from intake_private.attempts a
      where a.ip_hash = reserve_intake.ip_hash and a.reserved_at > current_time_utc - interval '1 minute') >= 5
     or (select count(*) from intake_private.attempts a
      where a.ip_hash = reserve_intake.ip_hash and a.reserved_at >= start_of_day) >= 20 then
    return 'rate-limited';
  end if;
  select coalesce(sum(coalesce(a.settled_micros, a.reserved_micros)), 0)
    into used_micros from intake_private.attempts a
    where a.settled_at is null or a.settled_at >= start_of_day;
  if used_micros + amount > 4000000 then
    return 'budget-exhausted';
  end if;
  insert into intake_private.attempts (id, ip_hash, reserved_at, reserved_micros)
    values (attempt, reserve_intake.ip_hash, current_time_utc, amount);
  return 'reserved';
end;
$$;

create function public.settle_intake(attempt uuid, amount integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  prior integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(71034, 23020);
  update intake_private.attempts a
    set settled_micros = amount, settled_at = pg_catalog.clock_timestamp()
    where a.id = attempt and a.settled_at is null and amount between 0 and a.reserved_micros;
  if found then return true; end if;
  select a.settled_micros into prior from intake_private.attempts a where a.id = attempt;
  return coalesce(prior = amount, false);
end;
$$;

revoke all on function public.reserve_intake(uuid, text, integer), public.settle_intake(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_intake(uuid, text, integer), public.settle_intake(uuid, integer) to service_role;
commit;
