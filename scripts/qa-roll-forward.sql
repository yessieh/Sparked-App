-- ============================================================================
-- QA ROLL-FORWARD — move ended QA test events back into the coming week.
--
-- RUN BY HAND in Supabase Dashboard → SQL Editor. Each numbered part is ONE
-- statement: select it alone and run it, in order — 1 (preview, read-only),
-- 2 (the update), 3a and 3b (verify, read-only). One statement per run
-- because the editor shows a single result grid.
-- This is NOT a migration and must never go in supabase/migrations: it
-- changes rows, not schema, and its result depends on when it is run.
-- DEV/STAGING ONLY — like scripts/qa-cleanup.sql, never against production.
--
-- WHAT IT MATCHES: events at the standing QA address ('18680 S Nogales Hwy',
-- prefix match, for the geocoder reason qa-cleanup.sql's header gives) whose
-- end is in the past, with status published, draft or pending_payment, not
-- soft-deleted. Seed events ('33333333-…') are excluded explicitly. "End" is
-- ends_at, or starts_at + 3 hours when ends_at is null — the app's own ended
-- rule (lib/eventTime.ts eventCountdown). cancelled and deleted rows are left
-- alone: they never show in the app, so moving them tests nothing.
--
-- HOW FAR: the smallest whole number of weeks that puts starts_at in the next
-- 7 days: weeks = ceil((now − starts_at) / 1 week), so the new starts_at lands
-- in [now, now + 7 days). Whole weeks keep the weekday and, in Arizona (no
-- daylight saving), the wall-clock time.
--
-- THE SHIFT IS 168 × weeks HOURS, an absolute interval, applied to starts_at,
-- ends_at and every opens_at / closes_at in events.hours in the SAME UPDATE.
-- 0039's events_validate_hours trigger (BEFORE INSERT OR UPDATE OF hours,
-- starts_at, ends_at) requires starts_at = the first opens_at and ends_at = the
-- last closes_at exactly (hours_span_mismatch); one identical absolute shift
-- keeps that true. Hours text is rewritten as Arizona wall clock + '-07:00'
-- ("2026-12-11T08:00:00-07:00"), the form the create forms write from a
-- Phoenix device and the form 0039's zone regex accepts. '-07:00' is a
-- constant because America/Phoenix has no daylight saving. Seconds are kept,
-- fractions are not: the app never writes fractional seconds, and if a row
-- had them the trigger would reject the span and the UPDATE would roll back
-- whole. hours NULL stays NULL.
--
-- REPEATABLE: a rolled event now ends in the future, so it no longer matches.
-- Running again the same week changes nothing.
--
-- THE CURBSIDE QUOTA LEDGER IS NOT TOUCHED — and that needs a guard. The
-- events_curbside_consume trigger (0018, WHEN clause from 0019 PART G) fires
-- AFTER UPDATE on any non-draft, non-deleted Curbside row. For an event that
-- already holds a ledger row it returns at once; for one that does NOT, the
-- update would WRITE a ledger row (consuming the poster's free post) or fail
-- with curbside_quota_exhausted. So a non-draft Curbside event with no ledger
-- row is SKIPPED, and part 1 says so. No inserts, no deletes, nothing written
-- to curbside_quota_ledger or any billing table.
--
-- GRANT SURFACE: none. This script creates and alters no table, column,
-- function, view or policy; it updates rows as the SQL Editor's role.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1. PREVIEW — read-only. Every QA-address event, what part 2 would do to it,
--    and the exact values it would write. Run this first, every time.
-- ---------------------------------------------------------------------------
with qa as (
  select
    e.*,
    exists (select 1 from public.curbside_quota_ledger l where l.event_id = e.id) as has_ledger_row,
    coalesce(e.ends_at, e.starts_at + interval '3 hours') < now() as ended,
    ceil(extract(epoch from (now() - e.starts_at)) / 604800.0)::int as weeks
  from public.events e
  where e.address like '18680 S Nogales Hwy%'
    and e.id::text not like '33333333-%'
),
plan as (
  select
    qa.*,
    make_interval(hours => 168 * qa.weeks) as shift,
    case
      when qa.deleted_at is not null then 'skip: deleted'
      when qa.status not in ('published', 'draft', 'pending_payment') then 'skip: status ' || qa.status
      when not qa.ended then 'skip: not ended'
      when qa.tier_id = 'curbside' and qa.status <> 'draft' and not qa.has_ledger_row
        then 'skip: would consume a Curbside credit'
      else 'roll'
    end as action
  from qa
)
select
  p.action,
  case when p.action = 'roll' then p.weeks end as weeks,
  p.title,
  p.status,
  p.tier_id,
  p.starts_at at time zone 'America/Phoenix' as starts_az,
  p.ends_at   at time zone 'America/Phoenix' as ends_az,
  case when p.action = 'roll' then (p.starts_at + p.shift) at time zone 'America/Phoenix' end as new_starts_az,
  case when p.action = 'roll' then (p.ends_at   + p.shift) at time zone 'America/Phoenix' end as new_ends_az,
  case when p.hours is null then 'null' else jsonb_array_length(p.hours)::text || ' windows' end as hours,
  case when p.action = 'roll' and p.hours is not null then (
    select jsonb_agg(jsonb_build_object(
             'opens_at',  to_char(((w.h ->> 'opens_at')::timestamptz  + p.shift) at time zone 'America/Phoenix',
                                  'YYYY-MM-DD"T"HH24:MI:SS') || '-07:00',
             'closes_at', to_char(((w.h ->> 'closes_at')::timestamptz + p.shift) at time zone 'America/Phoenix',
                                  'YYYY-MM-DD"T"HH24:MI:SS') || '-07:00')
           order by w.ord)
    from jsonb_array_elements(p.hours) with ordinality as w(h, ord)
  ) end as new_hours,
  p.id
from plan p
order by p.action, p.starts_at;


-- ---------------------------------------------------------------------------
-- 2. ROLL FORWARD — ONE UPDATE statement. Each matched event is updated once,
--    starts_at, ends_at and hours together (see the header). A single
--    statement is atomic: if 0039's trigger rejects any row, the statement
--    errors and NOTHING moves. The returned rows are what changed.
-- ---------------------------------------------------------------------------
with picked as (
  select
    e.id,
    make_interval(hours => 168 * ceil(extract(epoch from (now() - e.starts_at)) / 604800.0)::int) as shift
  from public.events e
  where e.address like '18680 S Nogales Hwy%'
    and e.id::text not like '33333333-%'
    and e.status in ('published', 'draft', 'pending_payment')
    and e.deleted_at is null
    and coalesce(e.ends_at, e.starts_at + interval '3 hours') < now()
    -- The Curbside guard: see the header.
    and not (
      e.tier_id = 'curbside'
      and e.status <> 'draft'
      and not exists (select 1 from public.curbside_quota_ledger l where l.event_id = e.id)
    )
)
update public.events e
set
  starts_at = e.starts_at + p.shift,
  ends_at   = e.ends_at + p.shift,
  hours     = case
                when e.hours is null then null
                else (
                  select jsonb_agg(jsonb_build_object(
                           'opens_at',  to_char(((w.h ->> 'opens_at')::timestamptz  + p.shift) at time zone 'America/Phoenix',
                                                'YYYY-MM-DD"T"HH24:MI:SS') || '-07:00',
                           'closes_at', to_char(((w.h ->> 'closes_at')::timestamptz + p.shift) at time zone 'America/Phoenix',
                                                'YYYY-MM-DD"T"HH24:MI:SS') || '-07:00')
                         order by w.ord)
                  from jsonb_array_elements(e.hours) with ordinality as w(h, ord)
                )
              end
from picked p
where e.id = p.id
returning
  e.title,
  e.status,
  e.starts_at at time zone 'America/Phoenix' as new_starts_az,
  e.ends_at   at time zone 'America/Phoenix' as new_ends_az,
  e.hours,
  e.id;


-- ---------------------------------------------------------------------------
-- 3a. VERIFY, counts — read-only.
--     still_ended_rollable: QA events part 2 should have moved but didn't.
--       Must be 0.
--     hours_span_ok: QA events whose starts_at = first opening and ends_at =
--       last closing. Must equal with_hours.
--     seed_events: the seeded demo set, untouched (9 per qa-cleanup.sql).
-- ---------------------------------------------------------------------------
select
  (select count(*) from public.events e
     where e.address like '18680 S Nogales Hwy%'
       and e.id::text not like '33333333-%'
       and e.status in ('published', 'draft', 'pending_payment')
       and e.deleted_at is null
       and coalesce(e.ends_at, e.starts_at + interval '3 hours') < now()
       and not (e.tier_id = 'curbside' and e.status <> 'draft'
                and not exists (select 1 from public.curbside_quota_ledger l where l.event_id = e.id))
  ) as still_ended_rollable,
  (select count(*) from public.events e
     where e.address like '18680 S Nogales Hwy%' and e.hours is not null) as with_hours,
  (select count(*) from public.events e
     where e.address like '18680 S Nogales Hwy%' and e.hours is not null
       and e.starts_at = (e.hours -> 0 ->> 'opens_at')::timestamptz
       and e.ends_at = (e.hours -> (jsonb_array_length(e.hours) - 1) ->> 'closes_at')::timestamptz
  ) as hours_span_ok,
  (select count(*) from public.events e where e.id::text like '33333333-%') as seed_events;


-- ---------------------------------------------------------------------------
-- 3b. VERIFY, list — read-only. Every QA event in Arizona time, soonest first.
-- ---------------------------------------------------------------------------
select
  e.title,
  e.status,
  e.tier_id,
  e.starts_at at time zone 'America/Phoenix' as starts_az,
  e.ends_at   at time zone 'America/Phoenix' as ends_az,
  case when e.hours is null then 'null' else jsonb_array_length(e.hours)::text || ' windows' end as hours,
  e.id
from public.events e
where e.address like '18680 S Nogales Hwy%'
  and e.id::text not like '33333333-%'
order by e.starts_at;
