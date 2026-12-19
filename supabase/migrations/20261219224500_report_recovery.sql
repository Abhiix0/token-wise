begin;

alter table report_private.reports drop constraint reports_schema_version_check;
alter table report_private.reports add constraint reports_schema_version_check check (schema_version in (1, 2));

alter table report_private.admissions add column claimed_at timestamptz;
alter table report_private.deliveries add column created_at timestamptz;
update report_private.deliveries d set created_at = l.created_at
  from report_private.leads l where d.lead_id = l.id;
alter table report_private.deliveries alter column created_at set default clock_timestamp(),
  alter column created_at set not null;
alter table report_private.attempts drop constraint attempts_bucket_check;
alter table report_private.attempts add constraint attempts_bucket_check
  check (bucket in ('submission', 'report-access', 'email-recovery', 'email-ip', 'email-recipient', 'email-global'));

-- Both creation and recovery enter here. A status lookup never claims an engine lease.
create function public.prepare_tokenwise_report(attempt_id uuid, fingerprint text, digest text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  saved record;
  admission report_private.admissions;
  now_at timestamptz;
begin
  if attempt_id is null or fingerprint is null or fingerprint !~ '^[a-f0-9]{64}$'
    or (digest is not null and digest !~ '^[a-f0-9]{64}$') then raise exception 'Invalid report request'; end if;
  perform pg_advisory_xact_lock(71035, 1);
  now_at := clock_timestamp();
  if report_private.limited('report-access', fingerprint, now_at, 12, 60) then
    return jsonb_build_object('status', 'limited');
  end if;
  insert into report_private.attempts values ('report-access', fingerprint, now_at);
  select r.public_id, r.request_digest, d.state, d.failure, d.attempts, d.first_attempt, d.created_at
    into saved
    from report_private.reports r left join report_private.leads l on l.report_id = r.id
    left join report_private.deliveries d on d.lead_id = l.id
    where r.attempt = attempt_id;
  if found then
    if digest is not null and saved.request_digest <> digest then return jsonb_build_object('status', 'conflict'); end if;
    return jsonb_build_object('status', 'saved', 'publicId', saved.public_id, 'email', coalesce(saved.state, 'none'),
      'retryable', saved.state is not null and saved.state <> 'accepted'
        and saved.failure is distinct from 'rejected' and saved.attempts < 3
        and saved.created_at > now_at - interval '7 days'
        and (saved.first_attempt is null or saved.first_attempt > now_at - interval '23 hours'));
  end if;
  select a.* into admission from report_private.admissions a where a.attempt = attempt_id;
  if found then
    if digest is not null and admission.digest <> digest then return jsonb_build_object('status', 'conflict'); end if;
    if admission.claimed_at > now_at - interval '15 seconds' then return jsonb_build_object('status', 'pending'); end if;
    if digest is null then return jsonb_build_object('status', 'missing'); end if;
    update report_private.admissions set claimed_at = now_at where attempt = attempt_id;
    return jsonb_build_object('status', 'allowed');
  end if;
  if digest is null then return jsonb_build_object('status', 'missing'); end if;
  if report_private.limited('submission', fingerprint, now_at, 5, 20) then return jsonb_build_object('status', 'limited'); end if;
  insert into report_private.attempts values ('submission', fingerprint, now_at);
  insert into report_private.admissions (attempt, digest, claimed_at) values (attempt_id, digest, now_at);
  return jsonb_build_object('status', 'allowed');
end;
$$;

revoke execute on function public.reserve_tokenwise_report(uuid,text,text) from service_role;
revoke all on function public.prepare_tokenwise_report(uuid,text,text) from public, anon, authenticated;
grant execute on function public.prepare_tokenwise_report(uuid,text,text) to service_role;

create or replace function public.save_tokenwise_report(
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
  insert into report_private.reports (public_id, attempt, request_digest, catalog_version, payload, schema_version)
    values (new_public_id, attempt_id, digest, report_payload->>'catalogVersion', report_payload, (report_payload->>'version')::integer)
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

create or replace function public.claim_tokenwise_email(
  attempt_id uuid, fingerprint text, lease_id uuid, canonical_origin text, from_address text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  outbox report_private.deliveries;
  recipient text;
  public_key text;
  recipient_key text;
  now_at timestamptz;
begin
  if attempt_id is null or fingerprint is null or fingerprint !~ '^[0-9a-f]{64}$' or lease_id is null
    or canonical_origin is null or length(canonical_origin) > 300
    or from_address is null or length(from_address) > 320 then raise exception 'Invalid email claim'; end if;
  perform pg_advisory_xact_lock(71035, 1);
  now_at := clock_timestamp();
  if report_private.limited('email-recovery', fingerprint, now_at, 8, 40) then
    return jsonb_build_object('state','limited');
  end if;
  insert into report_private.attempts values ('email-recovery', fingerprint, now_at);
  select d.* into outbox from report_private.reports r join report_private.leads l on l.report_id = r.id
    join report_private.deliveries d on d.lead_id = l.id where r.attempt = attempt_id;
  if not found then return jsonb_build_object('state','none'); end if;
  if outbox.state = 'accepted' then return jsonb_build_object('state','accepted'); end if;
  if outbox.state = 'sending' and outbox.last_attempt > now_at - interval '1 minute' then
    return jsonb_build_object('state','sending');
  end if;
  if outbox.attempts >= 3 or outbox.first_attempt <= now_at - interval '23 hours'
    or outbox.created_at <= now_at - interval '7 days'
    or outbox.failure = 'rejected' then
    if outbox.state = 'sending' then
      update report_private.deliveries set state = 'ambiguous', lease = null, failure = 'timeout' where id = outbox.id;
      return jsonb_build_object('state','ambiguous','retryable',false);
    end if;
    return jsonb_build_object('state',outbox.state,'retryable',false);
  end if;
  select l.email, r.public_id, l.recipient_hash into recipient, public_key, recipient_key
    from report_private.leads l join report_private.reports r on r.id = l.report_id where l.id = outbox.lead_id;
  if report_private.limited('email-global', repeat('0',64), now_at, 10, 100)
    or report_private.limited('email-ip', fingerprint, now_at, 2, 8)
    or report_private.limited('email-recipient', recipient_key, now_at, 2, 3) then
    return jsonb_build_object('state','limited');
  end if;
  insert into report_private.attempts values ('email-ip',fingerprint,now_at), ('email-recipient',recipient_key,now_at), ('email-global',repeat('0',64),now_at);
  update report_private.deliveries set state = 'sending', attempts = attempts+1, lease = lease_id,
    first_attempt = coalesce(first_attempt,now_at), last_attempt = now_at,
    sender = coalesce(sender,from_address), report_url = coalesce(report_url,canonical_origin||'/report/'||public_key)
    where id = outbox.id returning * into outbox;
  return jsonb_build_object('state','claimed','deliveryId',outbox.id,'recipient',recipient,
    'sender',outbox.sender,'url',outbox.report_url,'publicId',public_key);
end;
$$;

commit;
