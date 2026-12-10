// Client-side time derivation — EVERYTHING displayed about an event's time is
// computed on-device from the single UTC starts_at/ends_at (architecture lock:
// no stored display strings, no polling/subscriptions to keep time current).
// Ported from the prototype's eventCountdown logic.

import { clock, hhmmOf, type HoursWindow } from './eventHours';

export interface Countdown {
  /** Big Montserrat value, e.g. "4h", "2", "NOW" */
  big: string;
  /** Small caps label under it, e.g. "STARTS IN", "DAYS", "LIVE NOW" */
  label: string;
  live: boolean;
}

export function eventCountdown(
  startsAtISO: string,
  endsAtISO?: string | null,
  now: Date = new Date(),
): Countdown {
  const start = new Date(startsAtISO);
  const end = endsAtISO ? new Date(endsAtISO) : new Date(start.getTime() + 3 * 3600000);

  if (now >= start && now <= end) {
    return { big: 'NOW', label: 'LIVE', live: true };
  }
  const ms = start.getTime() - now.getTime();
  if (ms <= 0) return { big: '—', label: 'ENDED', live: false };

  const mins = Math.round(ms / 60000);
  if (mins < 60) return { big: `${mins}m`, label: 'STARTS IN', live: false };
  const hours = Math.round(mins / 60);
  if (hours < 24) return { big: `${hours}h`, label: 'STARTS IN', live: false };
  const days = Math.round(hours / 24);
  return { big: `${days}`, label: days === 1 ? 'DAY' : 'DAYS', live: false };
}

export interface EventStatus extends Countdown {
  /** Event Detail's clock row in words — "Open now · until 4:00pm". Null
   *  when the event has no daily hours, or has not started or has ended (the
   *  countdown alone says it then). */
  words: string | null;
}

/** "4PM", "4:30PM" — the countdown column's short clock. */
function shortClock(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h >= 12 ? 'PM' : 'AM'}`;
}

/**
 * THE status of an event, for every countdown column and Event Detail's clock
 * row (stage 4a). hours = null is EXACTLY eventCountdown.
 *
 * With daily hours, between its first opening and its last closing:
 *   inside ANY window  → NOW,  "UNTIL 4PM"   (an 8pm–1am window is open at 12:30am)
 *   next opening today → "8AM", "OPENS TODAY"
 *   next opening later → "SUN", "OPENS 8AM"
 * Before the first opening and after the last closing it is eventCountdown's
 * own verdict — STARTS IN / DAYS, ENDED — because starts_at / ends_at ARE the
 * first opening and last closing (0039 hours_span_mismatch), so hasEnded and
 * this can never disagree.
 */
export function eventStatus(
  startsAtISO: string,
  endsAtISO: string | null | undefined,
  hours: HoursWindow[] | null | undefined,
  now: Date = new Date(),
): EventStatus {
  const base = eventCountdown(startsAtISO, endsAtISO, now);
  if (!hours || hours.length === 0) return { ...base, words: null };
  const t = now.getTime();
  if (t < Date.parse(hours[0].opens_at) || t >= Date.parse(hours[hours.length - 1].closes_at)) {
    return { ...base, words: null };
  }

  const inside = hours.find((w) => t >= Date.parse(w.opens_at) && t < Date.parse(w.closes_at));
  if (inside) {
    const c = new Date(inside.closes_at);
    return { big: 'NOW', label: `UNTIL ${shortClock(c)}`, live: true, words: `Open now · until ${clock(hhmmOf(c))}` };
  }

  // Between windows: t is before the last closing, so a next opening exists.
  const next = hours.find((w) => Date.parse(w.opens_at) > t) as HoursWindow;
  const o = new Date(next.opens_at);
  const today = localDayKey(now.toISOString());
  if (localDayKey(next.opens_at) === today) {
    return { big: shortClock(o), label: 'OPENS TODAY', live: false, words: `Opens today ${clock(hhmmOf(o))}` };
  }
  const weekday = o.toLocaleDateString(undefined, { weekday: 'short' });
  // "Closed today" only if today has no window at all; after today's closing
  // it is "Closed now" — the event WAS open today.
  const openedToday = hours.some((w) => localDayKey(w.opens_at) === today);
  return {
    big: weekday.toUpperCase(),
    label: `OPENS ${shortClock(o)}`,
    live: false,
    words: `${openedToday ? 'Closed now' : 'Closed today'} · opens ${weekday} ${clock(hhmmOf(o))}`,
  };
}

/** Font scale for a countdown value: "8:30AM" is twice the width of "NOW",
 *  and the column is fixed. Short values keep the design size. */
export function countdownScale(big: string): number {
  return big.length <= 4 ? 1 : 0.68;
}

/** Letter spacing for a countdown label. "OPENS TODAY" at the design's 1px
 *  needs 72px and Event Detail's column holds 68 (measured 2026-11-27, 390px);
 *  0.4px brings it to 65. Labels up to 9 characters keep 1px. */
export function countdownLabelSpacing(label: string): number {
  return label.length <= 9 ? 1 : 0.4;
}

/**
 * THE ended-test. Every "Past" split in the app goes through this, and it is
 * defined as eventCountdown's own verdict rather than a second comparison
 * against starts_at — so a section header and the chip on the card inside it
 * can never disagree. Live events (started, not finished) are NOT ended: they
 * read LIVE and stay in their upcoming bucket.
 *
 * Used by the Saved tab's Past section and the Workspace listings' Past
 * section. Adding a third caller is the point.
 */
export function hasEnded(
  startsAtISO: string,
  endsAtISO?: string | null,
  now?: Date,
): boolean {
  return eventCountdown(startsAtISO, endsAtISO, now).label === 'ENDED';
}

/**
 * Explore's ordering and Timeline-header instant (stage 4b). The feed sorts by
 * this and files each card under this instant's local day — one value for both,
 * so a card can never sit under one day's header while sorting by another.
 *
 *   hours null      → starts_at, exactly as before 4b (Jas, 2026-12-10).
 *   LIVE            → the opening of the first window still open at `now` or
 *   (default range,   later: an event inside a window sorts by that window's
 *   or a range        opening (≤ now, so among what is happening now), and
 *   picked from       between windows by its NEXT opening — not by starts_at,
 *   today)            which would float a Fri–Sun event to the top on Sunday
 *                     under Friday's header.
 *   FUTURE PICK     → that range's own first opening, ahead of a window
 *   (range.from is    carried over from the night before (Jas, 2026-12-10:
 *   a later day's     Saturday's 7pm opening beats Friday's 7pm–2am). Only
 *   local midnight)   when no window OPENS inside the range does the
 *                     carry-over decide.
 *
 * `>= anchor` on closes_at mirrors 0039's feed predicate (`closes_at >=
 * window_from`), so the row the server admitted at its closing instant still
 * finds its window here. starts_at is the fallback when nothing qualifies —
 * a row the server would not have returned.
 *
 * LIVE ANCHORS ON `now`, NOT range.from: the default range is computed once at
 * mount (index.tsx), so after a refocus range.from can be hours old, and an
 * event open then but between windows now would sort by the window it left.
 */
export function feedInstant(
  startsAtISO: string,
  hours: HoursWindow[] | null | undefined,
  range: { from: string; to: string },
  now: Date,
): string {
  if (!hours || hours.length === 0) return startsAtISO;
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);
  if (from > now.getTime()) {
    const own = hours.find((w) => {
      const o = Date.parse(w.opens_at);
      return o >= from && o <= to;
    });
    if (own) return own.opens_at;
  }
  const anchor = Math.max(from, now.getTime());
  const w = hours.find((x) => Date.parse(x.closes_at) >= anchor && Date.parse(x.opens_at) <= to);
  return w ? w.opens_at : startsAtISO;
}

/**
 * The instant an event that has NOT ended is "about" right now (stage 4b) —
 * what Saved buckets by and what Me's next-saved card picks by. For every
 * event, with or without hours (Jas, 2026-12-10):
 *
 *   happening now   → `now` itself (bucket Today). With hours that means
 *                     inside a window; without, between start and end — the
 *                     same LIVE test eventCountdown draws.
 *   between windows → the next opening.
 *   not started     → starts_at.
 *
 * Before 4b this was starts_at for everything, so anything that started on an
 * earlier day and was still running fell past both forward-looking buckets
 * into Coming Up.
 *
 * CALLERS FILTER ENDED EVENTS FIRST (hasEnded). Given that, "no window closes
 * after now" can only be the last window's closing instant, which
 * eventCountdown still calls LIVE — so it reads as now.
 */
export function effectiveInstant(
  startsAtISO: string,
  endsAtISO: string | null | undefined,
  hours: HoursWindow[] | null | undefined,
  now: Date,
): string {
  const t = now.getTime();
  if (hours && hours.length > 0) {
    const w = hours.find((x) => Date.parse(x.closes_at) > t);
    if (!w || Date.parse(w.opens_at) <= t) return now.toISOString();
    return w.opens_at;
  }
  return eventCountdown(startsAtISO, endsAtISO, now).live ? now.toISOString() : startsAtISO;
}

export type SavedBucket = 'tonight' | 'weekend' | 'coming';

/**
 * Saved-screen grouping (ported from the prototype's SavedScreen):
 * Today = today; This Weekend = the coming Sat/Sun; Coming Up = everything
 * later. Computed on-device (architecture lock #4). Callers pass
 * effectiveInstant(), not starts_at (stage 4b). The key stays 'tonight' — the
 * 4b rename was the label only.
 */
export function savedBucket(startsAtISO: string, now: Date = new Date()): SavedBucket {
  const s = new Date(startsAtISO);
  const sameDay =
    s.getFullYear() === now.getFullYear() &&
    s.getMonth() === now.getMonth() &&
    s.getDate() === now.getDate();
  if (sameDay) return 'tonight';
  const satOffset = (6 - now.getDay() + 7) % 7; // days until the coming Saturday (0 if today)
  const satStart = new Date(now);
  satStart.setDate(now.getDate() + satOffset);
  satStart.setHours(0, 0, 0, 0);
  const sunEnd = new Date(satStart);
  sunEnd.setDate(satStart.getDate() + 1);
  sunEnd.setHours(23, 59, 59, 999);
  const t = s.getTime();
  if (t >= satStart.getTime() && t <= sunEnd.getTime()) return 'weekend';
  return 'coming';
}

/**
 * The LOCAL calendar day an instant falls on, as 'YYYY-MM-DD'. The grouping key
 * for Explore's timeline (Arc E).
 *
 * LOCAL IS LOAD-BEARING. Seed event 0002 starts 02:45 UTC on Sep 20, which is
 * the evening of Sep 19 in Phoenix. `iso.slice(0, 10)` — the UTC day — files it
 * under the wrong header, and the bug is invisible to anyone testing in UTC+0.
 * `getFullYear`/`getMonth`/`getDate` resolve in the device timezone.
 */
export function localDayKey(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * The header a timeline day wears: "Today", "Tomorrow", the weekday name for
 * the five days after that, then "Sat, Sep 26" beyond. Days BEFORE today (a
 * multi-day event still running from yesterday) fall through to the dated
 * form rather than inventing "Yesterday" — a date is truthful, a relative word
 * for the past reads as an error on a discovery feed.
 *
 * Day distance is counted in LOCAL calendar days, not 24-hour spans, so an
 * event at 11pm tonight and one at 1am tomorrow are one day apart.
 */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const day = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(day) - startOf(now)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff >= 2 && diff <= 6) return day.toLocaleDateString(undefined, { weekday: 'long' });
  return eventDateLabel(iso);
}

/** "Sat, Jul 12" — device-local. */
export function eventDateLabel(startsAtISO: string): string {
  return new Date(startsAtISO).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** "7:00pm" — device-local. */
const clockLabel = (d: Date) =>
  d
    .toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    .toLowerCase()
    .replace(/\s/g, '');

/** "6:00 – 9:00pm" (or "6:00pm" when no end) — device-local. */
export function eventTimeLabel(startsAtISO: string, endsAtISO?: string | null): string {
  const start = new Date(startsAtISO);
  if (!endsAtISO) return clockLabel(start);
  return `${clockLabel(start)} – ${clockLabel(new Date(endsAtISO))}`;
}

export type EventWhen =
  /** Under 24 hours, or no end: `line` on cards; `dateRow` + `timeRow` on
   *  Event Detail's calendar and clock rows. */
  | { multiDay: false; line: string; dateRow: string; timeRow: string }
  /** 24 hours or more: the same two lines on cards, Event Detail and the
   *  wizard's Review. */
  | { multiDay: true; dateRow: string; timeRow: string };

/**
 * THE event date display — every surface that shows when an event happens
 * reads it from here (ruled by Jas 2026-11-03).
 *
 * A span of 24 hours or more names BOTH ends with their dates, on two lines —
 * "Starts Sun, Nov 1 · 7:00pm" / "Ends Mon, Nov 30 · 10:00pm": one stored span
 * (Nov 1 7:00pm → Nov 30 10:00pm) otherwise read "Sun, Nov 1 · 7:00pm –
 * 10:00pm", a one-night event. Under 24 hours — overnight included — and no
 * ends_at keep the one-day format, unchanged.
 */
export function eventWhen(startsAtISO: string, endsAtISO?: string | null): EventWhen {
  const start = new Date(startsAtISO);
  const end = endsAtISO ? new Date(endsAtISO) : null;
  if (end && end.getTime() - start.getTime() >= 86_400_000) {
    return {
      multiDay: true,
      dateRow: `Starts ${eventDateLabel(startsAtISO)} · ${clockLabel(start)}`,
      timeRow: `Ends ${eventDateLabel(endsAtISO as string)} · ${clockLabel(end)}`,
    };
  }
  const date = eventDateLabel(startsAtISO);
  const time = eventTimeLabel(startsAtISO, endsAtISO);
  return { multiDay: false, line: `${date} · ${time}`, dateRow: date, timeRow: time };
}
