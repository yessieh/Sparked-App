// Explore — the anonymous radius-bounded feed, ordered by start time since Arc
// F (2026-09-17; it was distance-ordered before — see `load`), with save/going
// toggles on each card. Anonymous taps on either route to the auth screen (progressive
// gating); the feed itself never gates.
// Location and radius are USER-SET and PERSISTED (lib/origin.tsx) — the
// hardcoded Sahuarita origin retired 2026-08-20 along with lib/devOrigin.ts.
// Device geolocation is Stage 2b and is deliberately not here: nothing in this
// screen reads device position (the typed-vs-sensed privacy boundary).
// Refetch on pull-to-refresh + screen focus only (no polling; architecture
// lock #4) — focus refetch keeps rsvp_count and saved state current after
// actions elsewhere.
// ENDED EVENTS ARE FILTERED OUT BY THE SERVER, NOT HERE — CHANGED 2026-09-10.
//
// This file used to carry a client-side `hasEnded` filter over the RPC
// response, and a comment saying events_within_radius "has no date predicate
// and deliberately does not gain one" because a new argument forces a DROP that
// resets the wrapper's ACL. Migration 0031 gained the predicate; the drop was
// avoided by CREATING THE 5-ARGUMENT FORM ALONGSIDE the 3-argument one rather
// than replacing it, so no ACL was ever reset.
//
// The client filter is gone because the server's floor replaced it: the window
// this screen sends starts at `now`, so anything already over is excluded
// before it reaches us. `hasEnded` itself is untouched and still drives the
// countdown chip and the Saved / Workspace Past splits — only the feed's filter
// CALL went.
//
// THE COST, STATED: a stale PostgREST schema cache or a failed migration now
// SHOWS ended events rather than hiding them. That is why 0031 ends with
// `notify pgrst, 'reload schema'`, and why that line is load-bearing rather
// than hygiene.

import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';

import { GradientButton, SecondaryButton } from '../../../components/AuthControls';
import DateControl, { formatWindowLabel } from '../../../components/DateControl';
import EmptyState from '../../../components/EmptyState';
import EventStub, { type FeedEvent } from '../../../components/EventStub';
import ExploreSearch, { SearchTrigger } from '../../../components/ExploreSearch';
import InterestPills from '../../../components/InterestPills';
import LocationControl from '../../../components/LocationControl';
import Pill from '../../../components/Pill';
import SparkedLogo from '../../../components/SparkedLogo';
import ViewSwitcher, { type ViewMode } from '../../../components/ViewSwitcher';
import { useAuth } from '../../../lib/auth';
import { useEngagement } from '../../../lib/engagement';
import { useCategories } from '../../../lib/categories';
import {
  applyBlocks,
  blockedByLabel,
  buildFilterCounts,
  canAutoJoinCurbside,
  type SearchFilter,
} from '../../../lib/eventFilters';
import { useInterests } from '../../../lib/interests';
import { dayLabel, feedInstant, localDayKey } from '../../../lib/eventTime';
import { MAX_RADIUS, useOrigin } from '../../../lib/origin';
import { supabase } from '../../../lib/supabase';
import { brand, tracking, trackingEm, useTheme } from '../../../theme';
import { laneFor } from '../../../theme/categoryColors';

/**
 * The empty-feed escape hatch — a SHORTCUT now, no longer the only control.
 *
 * It was a one-shot 25->50 widen because there was no radius control and the
 * 1b ruling refused to build a "ladder" inside an empty state. The header
 * control IS that ladder now, so this button doubles the current radius (capped
 * at MAX_RADIUS) rather than jumping to a fixed 50 — at the seeded 25 that is
 * still exactly 25->50, and at 60 a fixed target would have NARROWED the feed.
 * It writes the persisted radius, same as the header, so there is one value and
 * one path. Hidden at MAX_RADIUS, where there is nothing further to offer.
 */
const widenTargetFor = (radius: number) => Math.min(radius * 2, MAX_RADIUS);

/** The free community lane. Auto-joins a user's first topical selection — see
 *  `togglePill`. Its `sort_order` of 0 already puts it leftmost in the row. */
const CURBSIDE = 'curbside';

/**
 * The date window the feed asks for, as INSTANTS.
 *
 * ==========================================================================
 * THE DEFAULT FLOOR IS `now`, NOT MIDNIGHT, AND THAT IS LOAD-BEARING.
 *
 * Read this before changing it. The feed's ENDED filter used to live in
 * `load` and is gone; the server's floor replaced it. So THIS VALUE now
 * decides whether a rule this screen has always had survives:
 *
 *   "an event that ended at 11am is out by 4pm, so nobody scrolls past this
 *    morning to reach tonight"
 *
 * A floor of local midnight today would return every event that finished
 * earlier today — the server admits them, nothing downstream removes them,
 * and this morning's finished events reappear on the feed at 4pm. That
 * regression would arrive as a side effect of a change that looks unrelated
 * to it, which is why the rule is restated here rather than only in a doc.
 *
 * SO THE DEFAULT IS NOT A DATE RANGE AT ALL. It is "from now through the end
 * of tomorrow". An explicitly PICKED start date means local midnight of that
 * date — EXCEPT today, which keeps the `now` floor. That exception is where a
 * ruling was retired, and the retirement is on the record here:
 *
 * The clause that stood here said a picked start date ALWAYS meant local
 * midnight, and justified it with "someone asking for a past Saturday means
 * the whole Saturday, not Saturday-from-this-hour". The two rules collided
 * precisely on today: a midnight floor on a picked "today" resurrects this
 * morning's ended events, which is the exact regression the `now` default
 * above was written to prevent — re-entered through the front door rather than
 * the side. So today keeps `now` even when it is chosen deliberately.
 *
 * And the past-Saturday case that justified the original clause NO LONGER
 * EXISTS. Past dates were made unselectable in the picker (`min` is today on
 * both fields, components/DateControl.tsx), and that was done BECAUSE the
 * conditional floor otherwise kept alive a rule nothing in the app would ever
 * exercise. Explore is a discovery surface; past events are reachable through
 * Saved and Workspace, which have their own Past splits for exactly that.
 * What remains of the asymmetry: the default answers "what is on from now", a
 * chosen range answers "what is on during these days" — from now if those
 * days start today, from midnight if they start later.
 * ==========================================================================
 *
 * THE CEILING is the start of the day after tomorrow MINUS ONE MILLISECOND.
 * The server predicate is `starts_at <= window_to`, so passing the start of
 * day+2 would admit an event beginning at exactly 00:00:00.000 on day+2 — a
 * day-after-tomorrow event inside a "today and tomorrow" window. Subtracting a
 * millisecond makes the interval effectively half-open, [from, to), which is
 * what "through tomorrow" means.
 *
 * Known and accepted: `timestamptz` is microsecond-precision and JS `Date` is
 * millisecond, so an event starting in the final 999µs of tomorrow falls
 * outside. Not worth code.
 *
 * BOTH BOUNDS ARE LOCAL. `new Date()` and the date arithmetic below resolve in
 * the device's timezone, and `toISOString()` converts to the instant that
 * actually is. This is the reason 0031 takes `timestamptz` and not `date`: a
 * `date` argument resolves at midnight in the SESSION timezone, which for
 * PostgREST is UTC, and an Arizona user asking for "today" would silently get
 * 5pm yesterday to 5pm today.
 */
function defaultWindow(): { from: string; to: string } {
  const now = new Date();
  const dayAfterTomorrow = new Date(now);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
  dayAfterTomorrow.setHours(0, 0, 0, 0);
  return {
    from: now.toISOString(),
    to: new Date(dayAfterTomorrow.getTime() - 1).toISOString(),
  };
}

/** Nothing hidden — the blocked set for signed out, or when the read failed. */
const NO_BLOCKS: ReadonlySet<string> = new Set();

/** Every empty-state button: full width up to 300, CENTRED by EmptyState's
 *  `alignItems: 'center'` — no alignSelf, which would override it. */
const EMPTY_BUTTON = { minHeight: 44, width: '100%', maxWidth: 300 } as const;

/**
 * The empty state's headline and body, so the JSX below is one element with
 * props rather than a ternary four deep (Entry 2: one EmptyState element, its
 * node survives every branch).
 *
 * TWO CAUSES, IN PRIORITY ORDER (Explore-blocks arc, 2026-09-23):
 *
 *   1. SERVER-EMPTY — the RPC returned nothing for this radius and window.
 *      Headline "Nothing within your radius or dates"; each window cell keeps
 *      its existing body (and, in the JSX, its existing buttons):
 *        A. default window — the radius sentence, widen offered;
 *        C. picked window, no pills — "the dates are what's narrowing this";
 *        D. picked window + pills — "both the dates and the filters …".
 *   2. FILTERED-EMPTY — events came back, and blocks and/or pills hid every
 *      one. Headline "Nothing matches your filters"; body LOCKED by Jas
 *      2026-09-25 — "Nothing nearby matches your filters." when any filter
 *      is on, "Everything nearby is in interests you've blocked." when blocks
 *      alone did it. The Blocked pill stays visible above it.
 *
 * The headlines no longer name the pills or the window: with blocks as a
 * second cause, "Nothing tagged Music" could be false (Music events exist;
 * all are blocked). The status line still names both.
 */
/** A window instant as a US short date — "Dec 27". Local time: `to` is a
 *  millisecond before the next local midnight, so it reads the last picked
 *  day, not the one after. Same shape as DateControl's `shortDate`. */
const usShortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function emptyCopy(o: {
  filteredEmpty: boolean;
  blocksEmptied: boolean;
  pillsLit: boolean;
  windowNarrow: boolean;
  window: { from: string; to: string };
  radius: number;
  canWiden: boolean;
}): { headline: string; body: string } {
  if (o.filteredEmpty) {
    // Body copy LOCKED by Jas (2026-09-25); the headline is unchanged. The
    // ACTUAL CAUSE decides the sentence and the button (2026-09-26):
    //   nothing survived BLOCKS (server returned events, after-blocks list is
    //   empty) → blocks body + Show blocked events — EVEN WITH filters on,
    //   because clearing filters could not bring anything back;
    //   otherwise the filters emptied it → filters body + Clear filters.
    return {
      headline: 'Nothing matches your filters',
      body: o.blocksEmptied
        ? 'Everything nearby is in interests you’ve blocked.'
        : 'Nothing nearby matches your filters.',
    };
  }
  if (o.windowNarrow) {
    return {
      headline: 'Nothing within your radius or dates',
      // Cell C's body (PROVISIONAL, 2026-09-23) names the actual dates and
      // radius and says what to do. Cell D's is unchanged — listed as unclear
      // in the arc report, not changed here.
      // One picked day reads "on Sep 28", not "between Sep 28 and Sep 28"
      // (2026-09-26). Compared as LOCAL calendar days, the same way the
      // window was built.
      body: o.pillsLit
        ? `Everything else within ${o.radius} mi is still here — both the dates and the filters are narrowing this.`
        : new Date(o.window.from).toDateString() === new Date(o.window.to).toDateString()
          ? `No events on ${usShortDate(o.window.from)} within ${o.radius} mi. Try different dates.`
          : `No events between ${usShortDate(o.window.from)} and ${usShortDate(o.window.to)} within ${o.radius} mi. Try different dates.`,
    };
  }
  return {
    headline: 'Nothing within your radius or dates',
    // The second sentence is dropped at MAX_RADIUS: there is no further
    // control behind it, and an instruction with nothing to act on is a dead
    // end. The condition used to be "has already widened once"; with a
    // persisted, user-set radius that test stopped meaning anything (anyone
    // sitting at 50 would have lost the sentence permanently), so it now
    // tracks whether widening is still POSSIBLE.
    body: o.canWiden
      ? "Sparked only shows what's actually within your radius — no filler from other cities. Try looking a little further out."
      : "Sparked only shows what's actually within your radius — no filler from other cities.",
  };
}

export default function Explore() {
  const theme = useTheme();
  const { session } = useAuth();
  const { savedIds, goingIds, toggleSave, toggleRsvp, refresh, rsvpDelta } = useEngagement();
  const [events, setEvents] = useState<FeedEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Search is a pure OVERLAY over this feed. It reads `events`, `place` and
  // `radius`; it never writes them, and nothing below this line changed when it
  // was added. The feed's own filtering — the radius passed to the RPC and the
  // ENDED filter in `load` — is exactly what it was.
  const [searchOpen, setSearchOpen] = useState(false);

  /**
   * The view — list, map or timeline. SAME CLASS AS THE PILLS AND THE DATE
   * WINDOW: plain useState, session-only, survives a trip to an event detail
   * and back because this screen never unmounts on that trip (Entry 7 proved
   * it by node identity), and resets on a real app termination — with the same
   * native caveat that backgrounding is not termination.
   *
   * NOT persisted, deliberately. The pills are not persisted either, and
   * whether Explore's view state should survive a relaunch is one question
   * about all of it, not a new one this arc gets to answer alone.
   */
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // --- Interest pills ------------------------------------------------------
  //
  // PLAIN useState, AND THAT IS THE WHOLE MECHANISM. The requirement is that
  // active pills survive a trip to an event and back but reset when the app is
  // closed — and that is exactly what component state does here, because this
  // screen never unmounts on that trip. Measured, not assumed: `event/[id]` is
  // a Tabs.Screen in the SAME navigator as this file ((tabs)/_layout.tsx:85),
  // and after a real card tap and Back the header's DOM nodes were IDENTICAL
  // (docs/ACCESSIBILITY.md Entry 7). No context, no AsyncStorage — the origin's
  // persistence is longer-lived than this on purpose, and nothing here belongs
  // in it.
  //
  // ONE CAVEAT, RECORDED IN ENTRY 7: on native, backgrounding the app does not
  // clear JS state, so "resets when the app is closed" means a real
  // termination. A resumed app still holds the user's pills.
  const [selected, setSelected] = useState<string[]>([]);
  /**
   * "The user has an opinion about Curbside" — NOT "auto-join has run".
   *
   * The distinction is the whole rule. Curbside is not lit on open (a lit pill
   * with no filter applied is phantom state), and it joins the FIRST topical
   * selection so the free community lane arrives with the user's choice instead
   * of vanishing behind it. After that it is an ordinary pill.
   *
   * The flag is set by EITHER path, and both are opinions:
   *   • auto-join fires — the question is now settled, so it never fires again;
   *   • the user taps Curbside directly, at any point, in either direction.
   *
   * The second is why the flag is not called `autoJoinUsed`. Someone who turns
   * Curbside OFF before touching any topical pill has said something, and
   * silently re-adding it on their next tap would contradict the rule this flag
   * exists to enforce.
   */
  const [curbsideDecided, setCurbsideDecided] = useState(false);
  const categories = useCategories();

  /**
   * The date window, SESSION-ONLY — plain useState, exactly like the pills
   * above and for the same measured reason: this screen never unmounts on a
   * trip to an event and back (docs/ACCESSIBILITY.md Entry 7 proved it by node
   * identity), so the window survives that and resets when the app is killed.
   *
   * NOT persisted to lib/origin.tsx, deliberately, and the contrast with radius
   * is the argument: how far someone will travel is a stable preference, so it
   * persists. A date range is a QUERY. A stored "last week" would silently
   * answer a question nobody asked on the next launch.
   *
   * SAME NATIVE CAVEAT AS THE PILLS: backgrounding does not clear JS state, so
   * "resets each session" means a real termination, not a return from the
   * app switcher.
   *
   * Computed once at mount. It is not re-derived on every render — a window
   * whose floor crept forward under a paused thumb would refetch the feed for
   * no reason the user can see.
   */
  // TWO PIECES OF STATE THAT MUST MOVE TOGETHER. `dateWindow` is the bounds the
  // RPC receives; `windowIsDefault` is whether they came from defaultWindow()
  // or from the picker. Both are written ONLY inside onWindowChange and
  // onWindowReset below, and nowhere else, so they cannot drift apart — a
  // window that reads as default while carrying picked bounds would show the
  // wrong empty state and hide the Reset segment.
  const [dateWindow, setDateWindow] = useState(defaultWindow);
  const [windowIsDefault, setWindowIsDefault] = useState(true);
  // PERSISTED, reversing the 1b ruling that lived here.
  //
  // That comment argued radius must be session-only because "a stored 100mi
  // radius silently breaks the hyperlocal promise for someone who set it once
  // and forgot." The location lock AMENDED 2026-08-21 overrules it: a radius is
  // a user-DECLARED preference, in the same class as a typed town, and the
  // amendment says those persist so returning users and travellers do not
  // re-enter them. The forgetting risk is real and is answered by the header
  // control stating the current radius on every visit, which the old one-shot
  // widen never did.
  const { place, radius, loaded, setRadius } = useOrigin();
  const canWiden = radius < MAX_RADIUS;

  // --- Category blocks (Explore-blocks arc; AD 7 RULINGS as amended) ------
  //
  // Signed out there are no blocks at all. Signed in, a FAILED read shows the
  // feed unfiltered (with a line saying so where the Blocked pill would be)
  // rather than hiding everything or nothing silently.
  const {
    blocked,
    loaded: interestsLoaded,
    readFailed: blocksFailed,
    reveal,
    setReveal,
    refresh: refreshInterests,
  } = useInterests();
  const blocksOn = !!session && !blocksFailed;
  const activeBlocked = blocksOn ? blocked : NO_BLOCKS;
  /**
   * THE FEED HOLDS ITS LOADING STATE until the blocks have loaded, signed in —
   * otherwise blocked cards render from the RPC, then vanish when the blocks
   * land. `null` is already the EmptyState pending phase. Signed out the
   * provider reports loaded immediately, so nothing waits.
   */
  const feedEvents = session && !interestsLoaded ? null : events;

  /** Taxonomy order + labels, for the blocked chip ("Music +1"). */
  const categoryOrder = useMemo(() => new Map(categories.map((c, i) => [c.id, i])), [categories]);
  const labelOf = useCallback(
    (id: string) => categories.find((c) => c.id === id)?.label ?? id,
    [categories],
  );

  // --- Derived: blocks, counts, the pill set, and the filtered view --------

  /** Selected ids as filters, so the feed runs the SAME predicate the search
   *  panel runs (lib/eventFilters.ts) rather than a second inline `includes`. */
  const activeFilters = useMemo<SearchFilter[]>(
    () => selected.map((id) => ({ id, label: id, kind: 'category' as const })),
    [selected],
  );

  /**
   * Blocks, then pills — lib/eventFilters.ts `applyBlocks`, pure and tested.
   *   base    = the feed after blocks (every event if revealed) — the status
   *             line's "m", and what the pill counts are built from;
   *   visible = base narrowed by the pills (OR) — what is on screen, "n";
   *   blockedCategoryCount = the Blocked pill's N (distinct CATEGORIES).
   *
   * KNOWN AND ACCEPTED (recorded in the tracker, not fixed here): an event with
   * NO categories matches no pill and therefore leaves the feed whenever any
   * pill is active. Categories are optional at publish — create/event.tsx's
   * `missing` list requires only a title and an address — so such events exist.
   * It is also never blocked (NULL categories block nothing).
   */
  const blockedFeed = useMemo(
    () =>
      feedEvents === null
        ? null
        : applyBlocks(feedEvents, { blocked: activeBlocked, reveal, filters: activeFilters }),
    [feedEvents, activeBlocked, reveal, activeFilters],
  );

  // OVER `base`, THE FEED BEFORE PILLS — never over `visible`. Counting the
  // filtered view would zero every unselected category on first tap, and since
  // a pill exists only when its count is > 0, the rest of the row would
  // disappear the moment anyone used it. Base is AFTER blocks (unless
  // revealed), so a blocked category's pill disappears with its events.
  const counts = useMemo(() => buildFilterCounts(blockedFeed?.base ?? []), [blockedFeed]);
  const blockedN = blockedFeed?.blockedCategoryCount ?? 0;

  /**
   * Which pills exist: a category with at least one event in the current feed,
   * PLUS anything currently selected.
   *
   * THE SECOND CLAUSE IS A DELIBERATE EXCEPTION TO THE EXISTENCE RULE — do not
   * "fix" it into consistency. Without it, a feed refresh that drops the last
   * Music event would unmount the lit Music pill while it was still filtering,
   * leaving the user looking at a short feed with no visible cause and no way
   * to release it. Dropping it from `selected` instead would silently change
   * what they asked for. So it stays, lit and at zero, until they let go of it.
   */
  const pillCategories = useMemo(
    () => categories.filter((c) => (counts.get(c.id) ?? 0) > 0 || selected.includes(c.id)),
    [categories, counts, selected],
  );

  /** OR, not AND: Music + Food shows events tagged either. After blocks. */
  const visibleEvents = blockedFeed?.visible ?? null;

  /** Labels of the active pills, in row order (taxonomy sort_order). */
  const selectedLabels = useMemo(
    () => categories.filter((c) => selected.includes(c.id)).map((c) => c.label),
    [categories, selected],
  );

  /**
   * The server returned events, and blocks and/or pills hid every one.
   *
   * Pills alone make this RARE BY CONSTRUCTION: a pill only exists when its
   * count is > 0, so tapping one can never empty the feed on its own. It fires
   * when the feed changes underneath an active filter — or, since the blocks
   * arc, whenever blocks hide everything in range, which is NOT rare.
   */
  const filteredEmpty =
    feedEvents !== null && feedEvents.length > 0 && (visibleEvents?.length ?? 0) === 0;
  /** Of those: BLOCKS are the cause — nothing survived them, before any
   *  filter. (Revealed, `base` holds every event, so this is false.) */
  const blocksEmptied = filteredEmpty && (blockedFeed?.base.length ?? 0) === 0;

  const pillsLit = selected.length > 0;
  const windowNarrow = !windowIsDefault;
  /** The short range the status line and the empty state name — "Sep 20–22". */
  const windowLabel = useMemo(() => formatWindowLabel(dateWindow), [dateWindow]);

  /**
   * The filter-status line. "of ${m}" appears ONLY when pills are lit.
   *   m = the feed AFTER blocks (every event if revealed), BEFORE pills;
   *   n = what is actually on screen.
   * Revealing changes both. With no pills n === m and "Showing 4 of 4" reads
   * as a broken partition.
   *
   * "No events on <range>" is said ONLY when the SERVER returned nothing for
   * the window (2026-09-25). When events came back and blocks and/or filters
   * hid them all, the line says "Showing 0 · <range>" — the range did not come
   * up empty; the feed's own filters emptied it, and the empty state explains
   * which.
   */
  const statusVisible = (pillsLit || windowNarrow) && visibleEvents !== null;
  const serverEmpty = (feedEvents?.length ?? 0) === 0;
  const statusText = (() => {
    if (!visibleEvents) return '';
    const n = visibleEvents.length;
    const m = blockedFeed?.base.length ?? 0;
    const pills = selectedLabels.join(', ');
    if (pillsLit && windowNarrow) {
      return serverEmpty
        ? `No events on ${windowLabel}`
        : `Showing ${n} of ${m} · ${pills} · ${windowLabel}`;
    }
    if (pillsLit) {
      return n === 0 ? `No events match ${pills}` : `Showing ${n} of ${m} · ${pills}`;
    }
    return serverEmpty ? `No events on ${windowLabel}` : `Showing ${n} · ${windowLabel}`;
  })();

  const empty = emptyCopy({ filteredEmpty, blocksEmptied, pillsLit, windowNarrow, window: dateWindow, radius, canWiden });

  const togglePill = useCallback(
    (id: string) => {
      const adding = !selected.includes(id);

      // A direct tap on Curbside settles the question in either direction.
      if (id === CURBSIDE) {
        setCurbsideDecided(true);
        setSelected(adding ? [...selected, id] : selected.filter((x) => x !== id));
        return;
      }

      let next = adding ? [...selected, id] : selected.filter((x) => x !== id);
      // THE AUTO-JOIN. Fires at most once, because firing sets the flag.
      // GUARDED: never while Curbside is blocked and hidden (reveal off) — it
      // would light a pill for a category the feed is hiding. The flag is NOT
      // set when the guard stops it: the question was not settled, only
      // deferred, so a later topical tap after revealing still auto-joins.
      if (adding && !curbsideDecided && canAutoJoinCurbside(activeBlocked, reveal)) {
        setCurbsideDecided(true);
        if (!next.includes(CURBSIDE)) next = [...next, CURBSIDE];
      }
      setSelected(next);
    },
    [selected, curbsideDecided, activeBlocked, reveal],
  );

  /** Filtered-empty's one action. Releases the pills but NOT `curbsideDecided`:
   *  the user's opinion about Curbside outlives a clear, so auto-join does not
   *  come back and surprise them on the next tap. */
  const clearFilters = useCallback(() => setSelected([]), []);

  const load = useCallback(
    async (
      origin: { lat: number; lng: number },
      miles: number,
      window: { from: string; to: string },
    ) => {
      // FIVE ARGUMENTS since 0031. The 3-argument form still exists and still
      // works — 0031 created this one alongside rather than replacing it, which
      // is why nothing broke in the gap between that migration and this commit.
      // Nothing should call the 3-argument form after this; dropping it is its
      // own migration, once that is confirmed.
      const { data, error: rpcError } = await supabase.rpc('events_within_radius', {
        origin_lat: origin.lat,
        origin_lng: origin.lng,
        radius_miles: miles,
        window_from: window.from,
        window_to: window.to,
      });
      if (rpcError) {
        setError(rpcError.message);
      } else {
        setError(null);
        // THE CLIENT ENDED FILTER IS GONE — the server owns the floor now.
        //
        // What stood here filtered `hasEnded` over the response, and its
        // comment explained that the floor was `now` rather than midnight so
        // that "an event that ended at 11am is out by 4pm". That rule is not
        // retired; it MOVED. It now lives in `defaultWindow()` at the top of
        // this file, which is the value that enforces it, and it is spelled out
        // there because the next person to change the default is the person who
        // could undo it without noticing.
        //
        // `hasEnded` itself is untouched — the countdown chip and the Saved and
        // Workspace Past splits still call it. Only this filter went.
        //
        // The single-`now` care that used to be here went with it: the server
        // evaluates its predicate against one transaction clock, so the whole
        // response is judged against a single instant by construction rather
        // than by us remembering to pass one.
        //
        // Mapped rather than cast: the RPC returns tier_id, FeedEvent
        // deliberately has no such field, and `lane` is derived from it here. A
        // blanket cast would have compiled while leaving every stripe undefined.
        //
        // SORTED BY starts_at ASCENDING, HERE, ONCE — Arc F (2026-09-17). This
        // reversed the "by distance, honestly" ordering lock; SPARKED_STATE.md
        // carries the reversal and its reason (a LIVE event rendered fourth,
        // under three future ones). `visibleEvents` FILTERS this array and so
        // inherits the order; do not sort there too — two sorts is two sources
        // of truth for one order.
        //
        // THE SORT IS STABLE AND THE SERVER'S ORDER BY IS LOAD-BEARING FOR THE
        // TIE. Array.prototype.sort is spec-stable since ES2019, so rows with
        // equal starts_at keep the order the server returned them in — and the
        // RPC returns them `order by st_distance(...) asc` (0031 PART A, line
        // 216). The effective order is therefore starts_at, then distance, at
        // no cost. That server line is NOT redundant now that the client
        // sorts: removing it would make tie order arbitrary with no error, no
        // failing test and nothing visible until two events at the same
        // instant swapped places between loads.
        //
        // NO SECOND SORT KEY, and rsvp_count is refused by name: it is in the
        // return set, it is the one tiebreak already to hand, and it is an
        // ENGAGEMENT SIGNAL — using it would put algorithmic ranking into the
        // feed through a tiebreak nobody would think to audit.
        //
        // STAGE 4b — THE KEY IS feed_at, NOT starts_at. lib/eventTime.ts
        // feedInstant: starts_at for every event without hours (unchanged);
        // with daily hours, the window it is in or next opens — or, on a
        // future picked range, that range's own first opening. Computed here,
        // once, against one `now`, and STORED on the row so the Timeline
        // headers below read the same value the sort used.
        const now = new Date();
        setEvents(
          (data ?? [])
            .map((r: FeedEvent & { tier_id?: string | null }) => ({
              ...r,
              lane: laneFor(r.tier_id),
              feed_at: feedInstant(r.starts_at, r.hours, window, now),
            }))
            // Compared as instants, not as strings: a lexical compare is only
            // correct while every row carries the same UTC offset, which is
            // true of PostgREST today and is not something to lean on.
            .sort(
              (a: FeedEvent, b: FeedEvent) =>
                new Date(a.feed_at ?? a.starts_at).getTime() - new Date(b.feed_at ?? b.starts_at).getTime(),
            ),
        );
      }
    },
    [],
  );

  // Focus = initial mount + every return to this tab (covers RSVP counts and
  // saved state changed elsewhere). Never a poll.
  // `place` and `radius` are dependencies so a location or radius change
  // refetches through this same path rather than a second one — one place
  // where the feed is read.
  //
  // GATED ON `loaded`: AsyncStorage is async and this screen loads on mount.
  // Firing before the stored origin resolves would read the feed against the
  // seed and then re-read against the real value — a visible swap and a wasted
  // round trip. Until then `events` stays null, which is already the
  // EmptyState pending phase, so the existing spinner covers the gap.
  // `dateWindow` joins the dependency list for the same reason `place` and
  // `radius` are in it: a change to any of the three is a different question
  // for the feed, and all three refetch through this one path rather than
  // growing a second.
  useFocusEffect(
    useCallback(() => {
      if (!loaded || !place) return;
      load(place, radius, dateWindow);
      refresh();
    }, [load, refresh, loaded, place, radius, dateWindow]),
  );

  // Clears to null FIRST, the same move onWiden makes below and for the same
  // reason: the live region only announces content that changes AFTER it is
  // already in the tree (docs/ACCESSIBILITY.md Entry 2). Going from cards to an
  // empty feed would otherwise mount the region together with its text, which
  // is silent — and the ENDED filter above turns cards→empty from a theoretical
  // path into a common one. Blanking puts the region back into its pending
  // phase so the message that lands is a CHANGE to a node that already exists.
  // The brief empty beneath the refresh spinner is what the gesture means.
  const onRefresh = useCallback(async () => {
    if (!place) return;
    setRefreshing(true);
    setEvents(null);
    await Promise.all([load(place, radius, dateWindow), refresh()]);
    setRefreshing(false);
  }, [load, refresh, place, radius, dateWindow]);

  // Clearing `events` first puts the shared live region back into its pending
  // phase, so the message that eventually lands is a CHANGE to the region
  // rather than a silent in-place edit of identical text.
  const onWiden = useCallback(() => {
    setEvents(null);
    setRadius(widenTargetFor(radius));
  }, [radius, setRadius]);

  // THE setEvents(null) IS LOAD-BEARING — the third instance of the move
  // onRefresh and onWiden make above, for the reason both state: the live
  // region only announces content that changes AFTER it is already in the tree
  // (docs/ACCESSIBILITY.md Entry 2). Without it a window change goes cards →
  // cards, and a feed that empties under the new window announces nothing.
  //
  // NO NEW EFFECT. `dateWindow` is already in useFocusEffect's dependency list
  // and in onRefresh's; setting it here refetches through that one path.
  const onWindowChange = useCallback((next: { from: string; to: string }) => {
    setEvents(null);
    setDateWindow(next);
    setWindowIsDefault(false);
  }, []);

  // Recomputes defaultWindow() FRESH rather than restoring the mount-time
  // value, so the floor is `now` at reset time. This does not conflict with the
  // "computed once at mount" note on the state: that forbids re-deriving on
  // every RENDER, which would refetch under a paused thumb. A reset is an
  // explicit user action, and one fresh derivation per tap is what it means.
  const onWindowReset = useCallback(() => {
    setEvents(null);
    setDateWindow(defaultWindow());
    setWindowIsDefault(true);
  }, []);

  /** Cell D's one action: releases the pills AND the window in a single tap.
   *  Same `curbsideDecided` rule as clearFilters — the opinion outlives it. */
  const showEverythingNearby = useCallback(() => {
    setSelected([]);
    onWindowReset();
  }, [onWindowReset]);

  // Progressive gating: anonymous engagement taps invite an account; the
  // auth screen is a modal, so dismissing/finishing lands right back here.
  const gated = useCallback(
    (action: () => void) => () => {
      if (session) action();
      else router.push({ pathname: '/auth', params: { mode: 'signup' } });
    },
    [session],
  );

  /**
   * The blocked chip's label for a card — ONLY while revealed (a hidden event
   * is not on screen to label). `undefined` for every unblocked card and
   * whenever blocks are off, which leaves EventStub rendering as it always has.
   */
  /**
   * STAGE 4b: the picked range, for line 2 of daily-hours cards. Null with no
   * date picked. A range picked from TODAY is passed too, and EventStub keeps
   * line 2 unchanged for it — "future" is decided once, in
   * lib/eventHours.ts hoursPickedLine (range start after now), not here.
   */
  const pickedRange = windowIsDefault ? null : dateWindow;

  const blockedByFor = useCallback(
    (item: FeedEvent) =>
      reveal ? blockedByLabel(item, activeBlocked, categoryOrder, labelOf) : undefined,
    [reveal, activeBlocked, categoryOrder, labelOf],
  );

  /**
   * One card, rendered identically wherever it appears. Search results get the
   * same save/going wiring, the same anonymous gating and the same rsvp delta
   * as feed cards because they come through here — rather than ExploreSearch
   * learning anything about engagement or auth.
   *
   * A tap CLOSES the panel before navigating, so returning from a detail screen
   * lands on the feed rather than under a stale overlay.
   *
   * `blockedBy` — computed by search from its own blocked set — draws the
   * blocked treatment. It is set for a blocked card in the dropdown (reveal
   * off) or inline in the results (reveal on), and undefined for every
   * unblocked card.
   */
  const renderSearchEvent = useCallback(
    (item: FeedEvent, pastRadiusMi?: number, blockedBy?: string) => (
      <EventStub
        event={
          typeof item.rsvp_count === 'number'
            ? { ...item, rsvp_count: item.rsvp_count + rsvpDelta(item.id) }
            : item
        }
        saved={savedIds.has(item.id)}
        going={goingIds.has(item.id)}
        pastRadiusMi={pastRadiusMi}
        blockedBy={blockedBy}
        pickedRange={pickedRange}
        onToggleSave={gated(() => toggleSave(item.id))}
        onToggleGoing={gated(() => toggleRsvp(item.id))}
        onTap={() => {
          setSearchOpen(false);
          router.push({ pathname: '/event/[id]', params: { id: item.id } });
        }}
      />
    ),
    [savedIds, goingIds, rsvpDelta, gated, toggleSave, toggleRsvp, pickedRange],
  );

  /**
   * THE FEED CARD, list and timeline alike. One function, two callers, so a
   * timeline card cannot save, gate or navigate differently from a list card —
   * the only difference between the two views is `variant`, which the caller
   * passes. Search has its own renderer above because its tap must close the
   * overlay first; that is the one legitimate divergence.
   */
  const renderFeedCard = useCallback(
    (item: FeedEvent, variant: 'photo' | 'compact') => (
      <EventStub
        event={
          typeof item.rsvp_count === 'number'
            ? { ...item, rsvp_count: item.rsvp_count + rsvpDelta(item.id) }
            : item
        }
        variant={variant}
        // Arc F moved the hyperlocal promise from a sort claim to a FILTER
        // claim, and "every card states its own distance" carries a third of
        // it; timeline was the one view where no card did.
        showDistance
        saved={savedIds.has(item.id)}
        going={goingIds.has(item.id)}
        onToggleSave={gated(() => toggleSave(item.id))}
        onToggleGoing={gated(() => toggleRsvp(item.id))}
        onTap={() => router.push({ pathname: '/event/[id]', params: { id: item.id } })}
        blockedBy={blockedByFor(item)}
        pickedRange={pickedRange}
      />
    ),
    [savedIds, goingIds, rsvpDelta, gated, toggleSave, toggleRsvp, blockedByFor, pickedRange],
  );

  /**
   * The switcher only means something over a populated feed — a view switcher
   * above an empty state has nothing to switch. Same gate shape as the pill
   * row. When the feed is empty or pending the view is FORCED to list so the
   * empty state's four cells render exactly as before; `viewMode` itself is
   * left alone, so a feed that refills comes back in the view the user chose.
   */
  const hasFeed = feedEvents !== null && feedEvents.length > 0;

  /**
   * The end of the pill row. Three states, and `undefined` in the common one
   * (signed out, or nothing hidden) so the row renders exactly as before:
   *   • BLOCKED PILL — whenever N > 0. Off: dashed, "Blocked (N)"; on: solid,
   *     "Showing blocked (N)". Never gradient (Pill's `outline` variant).
   *     N counts CATEGORIES hiding something the current pills would show.
   *   • READ FAILED — the feed is shown unfiltered, and this line says why
   *     (PROVISIONAL copy). `colors.text`, not textMuted: light-mode textMuted
   *     is 3.43:1 (Entry 12).
   */
  const blockedNoun = blockedN === 1 ? 'category' : 'categories';
  const blocksTrailing: React.ReactNode =
    blocksOn && blockedN > 0 ? (
      <Pill
        label={reveal ? `Showing blocked (${blockedN})` : `Blocked (${blockedN})`}
        selected={reveal}
        outline={reveal ? 'solid' : 'dashed'}
        // The name STARTS WITH the visible label (WCAG 2.5.3 Label in Name —
        // a voice-control user says what they see), then names the result.
        ariaLabel={
          reveal
            ? `Showing blocked (${blockedN}), hide ${blockedN} blocked ${blockedNoun}`
            : `Blocked (${blockedN}), show ${blockedN} blocked ${blockedNoun}`
        }
        onPress={() => setReveal(!reveal)}
      />
    ) : session && blocksFailed ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontFamily: theme.fonts.bodyMedium, fontSize: theme.fontSizes.caption, color: theme.colors.text }}>
          Couldn’t load your blocks ·
        </Text>
        <Pressable
          onPress={() => refreshInterests()}
          role="button"
          aria-label="Retry loading your blocks"
          style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 4 }}
        >
          <Text
            style={{
              fontFamily: theme.fonts.bodySemiBold,
              fontWeight: '800',
              fontSize: theme.fontSizes.caption,
              color: theme.colors.text,
              textDecorationLine: 'underline',
            }}
          >
            Retry
          </Text>
        </Pressable>
      </View>
    ) : undefined;
  const effectiveView: ViewMode = hasFeed ? viewMode : 'list';

  /**
   * ONE FlatList, THREE ROW SHAPES. Switching the list's `data` rather than
   * swapping the list keeps the header, the live regions, the refresh control
   * and the EmptyState node in place across a view change — the same reason
   * EmptyState is one element with four cells and not four elements.
   *
   * TIMELINE GROUPS BY LOCAL DAY, IN ARRIVAL ORDER. `visibleEvents` is sorted
   * by feed_at (starts_at before stage 4b, and still for every event without
   * daily hours) and is NOT re-sorted here; a day header is
   * emitted the first time a new day key appears. A DAY WITH NO EVENTS HAS NO
   * GROUP AND NO HEADER — the rows are built from the events that exist,
   * never from a calendar range with gaps filled in. Two rows sharing a
   * starts_at (the seeded tie case) arrive in the server's distance order and
   * stay that way, which is Arc F's load-bearing claim rendered.
   */
  type Row =
    | { kind: 'event'; event: FeedEvent }
    | { kind: 'day'; key: string; label: string }
    | { kind: 'map' };
  const rows = useMemo<Row[]>(() => {
    if (!visibleEvents) return [];
    if (effectiveView === 'map') return [{ kind: 'map' }];
    if (effectiveView === 'list') return visibleEvents.map((event) => ({ kind: 'event', event }));
    const out: Row[] = [];
    let lastDay: string | null = null;
    for (const event of visibleEvents) {
      // feed_at, the value the sort used (stage 4b) — see `load`.
      const at = event.feed_at ?? event.starts_at;
      const key = localDayKey(at);
      if (key !== lastDay) {
        out.push({ kind: 'day', key, label: dayLabel(at) });
        lastDay = key;
      }
      out.push({ kind: 'event', event });
    }
    return out;
  }, [visibleEvents, effectiveView]);

  const header = (
    <View style={{ paddingTop: 24, paddingBottom: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <SparkedLogo mode={theme.mode} variant="lockup" size={34} />
        <View style={{ flex: 1 }} />
        <SearchTrigger open={searchOpen} onPress={() => setSearchOpen((v) => !v)} />
      </View>
      <View>
        <Text
          style={{
            fontFamily: theme.fonts.bodySemiBold,
            fontSize: theme.fontSizes.eyebrow,
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: tracking(trackingEm.eyebrow, theme.fontSizes.eyebrow),
            color: brand.brightOrange,
          }}
        >
          Soonest first · nothing from other cities
        </Text>
        <Text
          role="heading"
          aria-level={1}
          accessibilityRole="header"
          style={{
            fontFamily: theme.fonts.displayBlack,
            fontWeight: '900',
            fontSize: theme.fontSizes.h2,
            letterSpacing: -0.28,
            color: theme.colors.text,
            marginTop: 6,
          }}
        >
          Explore
        </Text>
        {/* Was the literal string "Sahuarita, AZ · within {radius} mi". Both
            halves are controls now, and the component owns the live region
            that announces a change to either. */}
        <LocationControl />
        <DateControl
          value={dateWindow}
          isDefault={windowIsDefault}
          onChange={onWindowChange}
          onReset={onWindowReset}
        />
      </View>

      {/* ===== FILTER STATUS — THE LIVE REGION FOR PILL CHANGES ==============
          MOUNTED HERE, UNCONDITIONALLY, AND NOT INSIDE THE PILL ROW. This is
          the fifth instance of the shape Entry 5 wrote the rule for, and the
          FIRST where the rule alone was not enough: "unconditional node,
          children swap" assumes a node exists to change, and the obvious place
          to announce a filter result — EmptyState — is only in the tree WHEN
          THE LIST IS EMPTY. Going from cards to filtered-empty therefore mounts
          that region together with its text, which is silent.

          The row itself is gated on load (below), so a region inside it would
          be conditional for a second reason. Hence: here, one level up, in a
          header that always renders. Only the children swap; the absence is
          styled with padding rather than unmounted.

          THE CHILDREN ARE GATED ON PILLS OR A PICKED WINDOW, not pills alone.
          The node was already unconditional (Entry 7's ruling, untouched), but
          its children rendered only for pills, so a window change was a SILENT
          feed change. Sixth instance of the Entry 5 shape, and the one where
          the node was right and the gate on its children was the defect.

          REPARENTED BY ARC E (2026-09-18), AND THAT IS SAFE — read this before
          treating the wrapper as an Entry 2 violation. Entry 2's rule forbids
          the region REMOUNTING AT RUNTIME, which is what makes a region arrive
          already holding its text. A wrapper added in source changes the tree
          once, at build time; after that the region mounts with the screen
          and stays, exactly as before. The region keeps its node, its props
          and its children logic — only its parent changed, so the view
          switcher could sit BESIDE it. The switcher must not go INSIDE it:
          a region re-announces everything it contains on every transition,
          the reason PlacePanel and DatePanel both mount outside theirs. ===== */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          // Holds the switcher's vertical position when the region has no
          // children, so the row does not collapse and re-expand as the
          // status line comes and goes.
          minHeight: 44,
        }}
      >
        <View
          role="status"
          aria-live="polite"
          style={{ flex: 1, minWidth: 0, paddingBottom: statusVisible ? 2 : 0 }}
        >
          {statusVisible ? (
            <Text
              style={{
                fontFamily: theme.fonts.bodyMedium,
                fontSize: theme.fontSizes.caption,
                color: theme.colors.textMuted, // 4.57:1 on the page background
              }}
            >
              {statusText}
            </Text>
          ) : null}
        </View>
        {hasFeed && <ViewSwitcher value={viewMode} onChange={setViewMode} />}
      </View>

      {/* GATED, NOT HEIGHT-RESERVED. Two async reads feed this row — the
          taxonomy (lib/categories.ts) and the feed itself — and it renders
          nothing until both have landed. Reserving a height instead would mean
          guessing one, and the row's height is genuinely unknowable in advance:
          it wraps to one line or two depending on how many categories have
          events at the current radius, so a reserved height would be wrong as
          often as right and would leave a hole on a thin feed.
          The residual, recorded rather than hidden: the taxonomy read is a tiny
          indexed table select and the feed read is a PostGIS radius query, so
          categories normally win and the row appears in the same frame as the
          cards. If that order ever inverts, the row lands one frame late.
          SINCE THE BLOCKS ARC the row also renders when it holds ONLY the
          Blocked pill (or the read-failed line) — blocks can hide every
          category, and the pill is the one way back. */}
      {categories.length > 0 &&
        feedEvents !== null &&
        (pillCategories.length > 0 || blocksTrailing !== undefined) && (
          <InterestPills
            categories={pillCategories}
            selected={selected}
            onToggle={togglePill}
            trailing={blocksTrailing}
          />
        )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <FlatList
        // The FILTERED view. `events` stays the unfiltered feed — the ENDED
        // filter still runs once at fetch time inside `load` and writes it, and
        // this is a pure derivation downstream that never writes back. The two
        // do not contend: one is a fetch-time filter on the response, the other
        // a render-time filter on the result.
        data={rows}
        keyExtractor={(r) => (r.kind === 'event' ? r.event.id : r.kind === 'day' ? `day:${r.key}` : 'map')}
        renderItem={({ item }) => {
          if (item.kind === 'event') {
            return renderFeedCard(item.event, effectiveView === 'timeline' ? 'compact' : 'photo');
          }
          if (item.kind === 'day') {
            // A REAL HEADING, not a styled Text: `role="heading"` + aria-level
            // for web, accessibilityRole="header" for native. Screen readers
            // navigate by heading; a bold caption is invisible to that.
            return (
              <Text
                role="heading"
                aria-level={2}
                accessibilityRole="header"
                style={{
                  fontFamily: theme.fonts.bodySemiBold,
                  fontSize: theme.fontSizes.eyebrow,
                  fontWeight: '900',
                  textTransform: 'uppercase',
                  letterSpacing: tracking(trackingEm.eyebrow, theme.fontSizes.eyebrow),
                  color: theme.colors.text, // 14.11:1 on the page; not textMuted, a heading is not a caption
                  paddingTop: 10,
                }}
              >
                {item.label}
              </Text>
            );
          }
          // THE MAP POSITION — a disclosure, not an implementation. The
          // header and switcher stay above it so one tap returns to the list.
          // Wording borrowed from the Settings stubs; the component is not,
          // because SettingsStub is a full-screen shell with its own header
          // and back control. A CARD surface, so every line is colors.text —
          // textMuted composites to 4.32:1 on #1d2a45 (Entry 2). NOT a live
          // region: nothing here changes after it mounts.
          return (
            <View
              style={{
                paddingVertical: 36,
                paddingHorizontal: 20,
                alignItems: 'center',
                gap: 6,
                borderRadius: theme.radii.lg,
                backgroundColor: theme.colors.cardBg,
                borderWidth: 1,
                borderColor: theme.colors.cardBorder,
              }}
            >
              <Text
                style={{
                  fontFamily: theme.fonts.displayBlack,
                  fontWeight: '900',
                  fontSize: 15,
                  letterSpacing: -0.15,
                  color: theme.colors.text,
                }}
              >
                Map view
              </Text>
              <Text style={{ fontFamily: theme.fonts.bodyMedium, fontSize: 12.5, color: theme.colors.text }}>
                Coming soon
              </Text>
            </View>
          );
        }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 48,
          maxWidth: 560, // discovery surface: centered column on desktop
          width: '100%',
          alignSelf: 'center',
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={brand.brightOrange} />}
        // Passed as an ELEMENT, not an inline `() => <…>` component. An inline
        // arrow is a new component type on every render, which would remount
        // the live region inside EmptyState and break the announcement it
        // exists to make.
        ListEmptyComponent={
          error ? (
            <View style={{ paddingVertical: 48, alignItems: 'center', gap: 10 }}>
              <Text style={{ fontFamily: theme.fonts.bodyMedium, fontSize: 13, color: theme.colors.danger, textAlign: 'center' }}>
                Couldn't load events: {error}
              </Text>
            </View>
          ) : (
            // ONE EmptyState ELEMENT, FOUR CELLS — not four elements. Swapping
            // in a different component for any cell would swap the live region
            // node with it, and a region that arrives already holding its text
            // announces nothing (Entry 2). Same element, same position, only
            // props change, so the node survives every branch. The copy is
            // composed in emptyCopy() above; the cells are named there.
            //
            // WIDENING IS NOT OFFERED WHEN A FILTER IS WHAT EMPTIED THE FEED.
            // That was the whole hazard here: "Widen to 50 miles" as the remedy
            // for a Music filter is an action that cannot work, and a user who
            // takes it ends up further from what they wanted with more distance
            // between them and it.
            //
            // THE SAME RULING, EXTENDED TO A SECOND CAUSE, NOT RE-DERIVED: a
            // picked date window is another thing that can empty the feed
            // without distance being the reason, so cells C and D suppress the
            // widen too. D offers ONE button that clears pills and dates
            // together, because in D both remedies would work and the user has
            // no way to know which constraint is responsible — making them
            // guess hands them an action that may not help, the same failure
            // as offering a widen that cannot.
            //
            // BLOCKS ARC — the buttons follow the empty-state PRIORITY
            // (emptyCopy): FILTERED-EMPTY first (events exist; pills and/or
            // blocks hid them) — any filter on → Clear filters (gradient, as
            // before); blocks alone → a SECONDARY "Show blocked events" that
            // turns reveal on (2026-09-25). Otherwise SERVER-EMPTY, exactly as
            // before: C/D reset, A widens.
            <EmptyState
              pending={feedEvents === null}
              headline={empty.headline}
              body={empty.body}
            >
              {/* CTA HIERARCHY (locked 2026-09-26): every RECOVERY button
                  here — Clear filters, Reset dates, Widen, Show everything
                  nearby, Show blocked events — is SECONDARY; the gradient is
                  for primary / host actions only, so "Post something
                  yourself" is the one gradient in this state.
                  CENTRED: `width: '100%', maxWidth: 300` with NO alignSelf —
                  EmptyState's row is `alignItems: 'center'`, and the
                  `alignSelf: 'stretch'` that used to sit here overrode it and
                  pinned each 300-wide button to the left edge of a wider
                  column (off-centre on desktop). */}
              {filteredEmpty ? (
                blocksEmptied ? (
                  // BLOCKS emptied it — even with filters on, clearing them
                  // could not bring anything back (nothing survived blocks).
                  <SecondaryButton onPress={() => setReveal(true)} style={EMPTY_BUTTON}>
                    Show blocked events
                  </SecondaryButton>
                ) : (
                  <SecondaryButton onPress={clearFilters} style={EMPTY_BUTTON}>
                    Clear filters
                  </SecondaryButton>
                )
              ) : windowNarrow ? (
                <SecondaryButton
                  onPress={pillsLit ? showEverythingNearby : onWindowReset}
                  style={EMPTY_BUTTON}
                >
                  {pillsLit ? 'Show everything nearby' : 'Reset dates'}
                </SecondaryButton>
              ) : (
                <>
                  {canWiden && (
                    <SecondaryButton onPress={onWiden} style={EMPTY_BUTTON}>
                      Widen to {widenTargetFor(radius)} miles
                    </SecondaryButton>
                  )}
                  {/* Host path — the one gradient (a host action, not a
                      recovery). gated() rather than letting /create self-gate
                      with router.replace: someone who taps from an empty feed
                      and decides not to sign up lands back HERE, not stranded
                      with no back path. */}
                  <GradientButton onPress={gated(() => router.push('/create'))} style={EMPTY_BUTTON}>
                    Post something yourself
                  </GradientButton>
                  <Text
                    style={{
                      fontFamily: theme.fonts.bodyMedium,
                      fontSize: 12.5,
                      lineHeight: 19,
                      color: theme.colors.textMuted, // 4.57:1 on #14213D
                      textAlign: 'center',
                      maxWidth: 300,
                    }}
                  >
                    Yard sale, block party, or a full event listing.
                  </Text>
                </>
              )}
            </EmptyState>
          )
        }
      />

      {/* Mounted only while open, so the panel's live region enters the tree
          EMPTY and its first result count is a change to a node already there
          (docs/ACCESSIBILITY.md Entry 5). Gating inside the component instead
          would have meant an early return before its hooks. */}
      {searchOpen && (
        <ExploreSearch
          // The feed BEFORE PILLS AND BEFORE BLOCKS. Search is not narrowed by
          // the header pills, deliberately: its Tier-1 rows offer filters, so
          // counts already reduced by another filter would state a number
          // true of neither surface. BLOCKS it applies ITSELF, on every path
          // (RULING 2026-09-27): reveal OFF sends blocked matches to one
          // collapsed dropdown at the bottom; reveal ON shows them inline with
          // the blocked treatment — so it needs the unblocked list to find
          // them, the blocked set to split it, and `reveal` to choose.
          events={feedEvents ?? []}
          blocked={activeBlocked}
          reveal={reveal}
          radius={radius}
          place={place}
          dateWindow={dateWindow}
          onClose={() => setSearchOpen(false)}
          renderEvent={renderSearchEvent}
        />
      )}
    </View>
  );
}
