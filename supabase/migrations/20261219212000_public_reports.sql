begin;

create schema report_private;
revoke all on schema report_private from public, anon, authenticated, service_role;

create table report_private.admissions (
  attempt uuid primary key,
  digest text not null check (digest ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default clock_timestamp()
);
alter table report_private.admissions enable row level security;

create table report_private.reports (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique check (public_id ~ '^[0-9a-f]{48}$'),
  attempt uuid not null unique,
  request_digest text not null check (request_digest ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default clock_timestamp(),
  schema_version integer not null default 1 check (schema_version = 1),
  analysis_version text not null default '2' check (analysis_version = '2'),
  catalog_version text not null check (length(catalog_version) between 1 and 128),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 250000
    and payload ?& array['version','analysisVersion','catalogVersion','status','savingsStatus','totals','partial','waterfall','meterline','workloads','models','sources']
    and (payload - array['version','analysisVersion','catalogVersion','status','savingsStatus','totals','partial','waterfall','meterline','workloads','models','sources']) = '{}'::jsonb
    and payload->>'version' = schema_version::text and payload->>'analysisVersion' = analysis_version
    and payload->>'catalogVersion' = catalog_version and jsonb_typeof(payload->'workloads') = 'array'
    and jsonb_array_length(payload->'workloads') between 1 and 20)
);

create table report_private.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references report_private.reports(id) on delete cascade,
  email text not null check (length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  recipient_hash text not null check (recipient_hash ~ '^[a-f0-9]{64}$'),
  company text check (length(company) <= 100),
  role text check (length(role) <= 100),
  spend_band text check (spend_band in ('under-50','50-999','1000-4999','5000-plus')),
  website_intent text not null check (website_intent in ('save-report','consultation','price-drop')),
  interest_consent boolean not null check (interest_consent = (website_intent <> 'save-report')),
  created_at timestamptz not null default clock_timestamp()
);

create table report_private.deliveries (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references report_private.leads(id) on delete cascade,
  email_type text not null default 'report-link' check (email_type = 'report-link'),
  state text not null default 'pending' check (state in ('pending','sending','accepted','failed','ambiguous')),
  attempts integer not null default 0 check (attempts between 0 and 3),
  first_attempt timestamptz,
  last_attempt timestamptz,
  lease uuid,
  sender text,
  report_url text,
  provider_id text check (length(provider_id) <= 128),
  failure text check (failure in ('rejected','timeout','network','temporary')),
  check ((state = 'sending') = (lease is not null)),
  check ((state = 'accepted') = (provider_id is not null))
);

create table report_private.attempts (
  bucket text not null check (bucket in ('submission','email-ip','email-recipient')),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  at timestamptz not null
);
create index on report_private.attempts (bucket, fingerprint, at);
create index on report_private.attempts (at);

alter table report_private.reports enable row level security;
alter table report_private.leads enable row level security;
alter table report_private.deliveries enable row level security;
alter table report_private.attempts enable row level security;
revoke all on all tables in schema report_private from public, anon, authenticated, service_role;

create function report_private.immutable_report() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Saved reports are immutable';
end;
$$;
create trigger immutable_report before update on report_private.reports
for each row execute function report_private.immutable_report();

create function report_private.limited(kind text, key text, now_at timestamptz, minute_limit integer, day_limit integer)
returns boolean language sql set search_path = '' as $$
  select count(*) filter (where a.at > now_at - interval '1 minute') >= minute_limit or count(*) filter (where a.at >= date_trunc('day', now_at, 'UTC')) >= day_limit
  from report_private.attempts a
  where a.bucket = kind and a.fingerprint = key and a.at >= date_trunc('day', now_at, 'UTC') - interval '1 minute'
    and (a.at >= date_trunc('day', now_at, 'UTC') or a.at > now_at - interval '1 minute')
$$;

create function public.reserve_tokenwise_report(attempt_id uuid, fingerprint text, digest text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  prior text;
  now_at timestamptz;
begin
  if attempt_id is null or fingerprint is null or fingerprint !~ '^[a-f0-9]{64}$'
    or digest is null or digest !~ '^[a-f0-9]{64}$' then raise exception 'Invalid admission'; end if;
  perform pg_advisory_xact_lock(71035, 1);
  select r.request_digest into prior from report_private.reports r where r.attempt = attempt_id;
  if not found then select a.digest into prior from report_private.admissions a where a.attempt = attempt_id; end if;
  if found then return case when prior = digest then 'allowed' else 'conflict' end; end if;
  now_at := clock_timestamp();
  if report_private.limited('submission', fingerprint, now_at, 5, 20) then return 'limited'; end if;
  insert into report_private.attempts values ('submission', fingerprint, now_at);
  insert into report_private.admissions (attempt,digest) values (attempt_id,digest);
  return 'allowed';
end;
$$;

create function public.save_tokenwise_report(
  attempt_id uuid, digest text, new_public_id text, report_payload jsonb,
  intent text, contact jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  existing report_private.reports;
  saved_id uuid;
  lead uuid;
  delivery_state text;
begin
  if attempt_id is null or digest is null or digest !~ '^[a-f0-9]{64}$'
    or intent is null or intent not in ('save-report','consultation','price-drop')
    or (contact is null and intent <> 'save-report')
    or (contact is not null and (jsonb_typeof(contact) <> 'object'
       or (contact - array['email','company','role','spendBand','consent','recipientHash']) <> '{}'::jsonb
       or (contact->'consent') is distinct from to_jsonb(intent <> 'save-report'))) then
    raise exception 'Invalid submission';
  end if;
  perform pg_advisory_xact_lock(71035, 1);
  select * into existing from report_private.reports r where r.attempt = attempt_id;
  if found then
    if existing.request_digest <> digest then return jsonb_build_object('status','conflict'); end if;
    select d.state into delivery_state from report_private.leads l
      join report_private.deliveries d on d.lead_id = l.id where l.report_id = existing.id;
    return jsonb_build_object('status','saved','publicId',existing.public_id,'email',coalesce(delivery_state,'none'));
  end if;
  if not exists (select 1 from report_private.admissions a where a.attempt = attempt_id and a.digest = save_tokenwise_report.digest)
    then return jsonb_build_object('status','conflict'); end if;
  insert into report_private.reports (public_id, attempt, request_digest, catalog_version, payload)
    values (new_public_id, attempt_id, digest, report_payload->>'catalogVersion', report_payload)
    returning id into saved_id;
  if contact is not null then
    insert into report_private.leads (report_id,email,recipient_hash,company,role,spend_band,website_intent,interest_consent)
      values (saved_id, contact->>'email', contact->>'recipientHash', contact->>'company', contact->>'role', contact->>'spendBand', intent,
        (contact->>'consent')::boolean) returning id into lead;
    if intent = 'save-report' then
      insert into report_private.deliveries (lead_id) values (lead);
      delivery_state := 'pending';
    end if;
  end if;
  delete from report_private.admissions where attempt = attempt_id;
  return jsonb_build_object('status','saved','publicId',new_public_id,'email',coalesce(delivery_state,'none'));
end;
$$;

create function public.read_tokenwise_report(public_key text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('createdAt', to_char(r.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'payload',r.payload)
  from report_private.reports r where r.public_id = public_key
$$;

create function public.claim_tokenwise_email(
  attempt_id uuid, fingerprint text, lease_id uuid, canonical_origin text, from_address text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  outbox report_private.deliveries;
  recipient text;
  public_key text;
  recipient_key text;
  now_at timestamptz;
begin
  if fingerprint is null or fingerprint !~ '^[0-9a-f]{64}$' or lease_id is null
    or canonical_origin is null or length(canonical_origin) > 300
    or from_address is null or length(from_address) > 320 then raise exception 'Invalid email claim'; end if;
  perform pg_advisory_xact_lock(71035, 1);
  select d.* into outbox from report_private.reports r join report_private.leads l on l.report_id = r.id
    join report_private.deliveries d on d.lead_id = l.id where r.attempt = attempt_id;
  if not found then return jsonb_build_object('state','none'); end if;
  now_at := clock_timestamp();
  if outbox.state = 'accepted' then return jsonb_build_object('state','accepted'); end if;
  if outbox.state = 'sending' and outbox.last_attempt > now_at - interval '1 minute' then
    return jsonb_build_object('state','sending');
  end if;
  if outbox.attempts >= 3 or outbox.first_attempt <= now_at - interval '23 hours'
    or outbox.failure = 'rejected' then
    if outbox.state = 'sending' then
      update report_private.deliveries set state = 'ambiguous', lease = null, failure = 'timeout' where id = outbox.id;
      return jsonb_build_object('state','ambiguous','retryable',false);
    end if;
    return jsonb_build_object('state',outbox.state,'retryable',false);
  end if;
  select l.email, r.public_id, l.recipient_hash into recipient, public_key, recipient_key
    from report_private.leads l join report_private.reports r on r.id = l.report_id where l.id = outbox.lead_id;
  if report_private.limited('email-ip', fingerprint, now_at, 2, 8)
    or report_private.limited('email-recipient', recipient_key, now_at, 2, 3) then
    return jsonb_build_object('state','limited');
  end if;
  insert into report_private.attempts values ('email-ip',fingerprint,now_at), ('email-recipient',recipient_key,now_at);
  update report_private.deliveries set state = 'sending', attempts = attempts+1, lease = lease_id,
    first_attempt = coalesce(first_attempt,now_at), last_attempt = now_at,
    sender = coalesce(sender,from_address), report_url = coalesce(report_url,canonical_origin||'/report/'||public_key)
    where id = outbox.id returning * into outbox;
  return jsonb_build_object('state','claimed','deliveryId',outbox.id,'recipient',recipient,
    'sender',outbox.sender,'url',outbox.report_url,'publicId',public_key);
end;
$$;

create function public.settle_tokenwise_email(
  delivery uuid, claim uuid, outcome text, message_id text, category text
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if outcome is null or outcome not in ('accepted','failed','ambiguous') or claim is null
    or (outcome = 'accepted' and (message_id is null or length(message_id) not between 1 and 128))
    or (outcome <> 'accepted' and (category is null or category not in ('rejected','timeout','network','temporary'))) then
    raise exception 'Invalid email outcome';
  end if;
  update report_private.deliveries d
    set state = outcome, lease = null,
      provider_id = case when outcome = 'accepted' then message_id end,
      failure = case when outcome <> 'accepted' then category end
    where d.id = delivery and d.state = 'sending' and d.lease = claim;
  return found;
end;
$$;

revoke all on all functions in schema report_private from public, anon, authenticated, service_role;
revoke all on function public.reserve_tokenwise_report(uuid,text,text), public.save_tokenwise_report(uuid,text,text,jsonb,text,jsonb),
  public.read_tokenwise_report(text), public.claim_tokenwise_email(uuid,text,uuid,text,text),
  public.settle_tokenwise_email(uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.reserve_tokenwise_report(uuid,text,text), public.save_tokenwise_report(uuid,text,text,jsonb,text,jsonb),
  public.read_tokenwise_report(text), public.claim_tokenwise_email(uuid,text,uuid,text,text),
  public.settle_tokenwise_email(uuid,uuid,text,text,text) to service_role;
commit;
