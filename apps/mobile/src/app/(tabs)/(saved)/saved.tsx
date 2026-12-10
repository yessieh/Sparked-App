// Saved — bookmarked events grouped by WHEN they happen (design-reference
// SavedScreen): Today / This Weekend / Coming Up, sections render only when
// populated, grouping computed on-device from lib/eventTime.ts
// effectiveInstant — starts_at before stage 4b (architecture lock
// #4). Compact EventStub variant with Going/Saved chips + RSVP counts.
// Signed-out state is a small sign-in invitation (progressive gating) — the
// tab itself stays reachable so the gate is an invitation, not a wall.
// Data refreshes on screen focus — no polling, no Realtime.

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { GradientButton } from '../../../components/AuthControls';
import EventStub, { type FeedEvent } from '../../../components/EventStub';
import Pill from '../../../components/Pill';
import SparkedLogo from '../../../components/SparkedLogo';
import { useAuth } from '../../../lib/auth';
import { useEngagement } from '../../../lib/engagement';
import type { HoursWindow } from '../../../lib/eventHours';
import { effectiveInstant, hasEnded, savedBucket, type SavedBucket } from '../../../lib/eventTime';
import { enterActivates } from '../../../lib/linkKeyboard';
import { useGoToMain } from '../../../lib/navigation';
import { supabase } from '../../../lib/supabase';
import { brand, useTheme } from '../../../theme';
import { laneFor } from '../../../theme/categoryColors';

const BUCKET_LABELS: Record<SavedBucket, string> = {
  // "Today", not "Tonight" (stage 4b, Jas 2026-12-10): the bucket now holds
  // whatever is open right now, often a morning. Label only — the key stays.
  tonight: 'Today',
  weekend: 'This Weekend',
  coming: 'Coming Up',
};
const BUCKET_ORDER: SavedBucket[] = ['tonight', 'weekend', 'coming'];

interface SavedEventRow {
  id: string;
  title: string;
  /** Stripe lane only — never rendered. See the select list below. */
  tier_id: string | null;
  starts_at: string;
  ends_at: string | null;
  venue_name: string | null;
  entry_fee_cents: number;
  rsvp_count: number;
  curbside_anonymous: boolean;
  /** authenticated SELECT granted by 0036 PART E (behaviour-checked by
   * qa-0036 2m/2n/2p, 2026-11-06). */
  location_approximate: boolean;
  /** Daily hours. authenticated SELECT granted by 0039 PART A; direct reads
   * behaviour-checked per policy branch by qa-0039 7a–7d (host, stranger,
   * attendee, no-attendance control; evidence commit a2dad12, 2026-11-24). */
  hours: HoursWindow[] | null;
  /** Set once the host withdrew the listing (0019). Read-only to clients; the
   * server decides whether such a row reaches us at all (0022 attendee-history
   * branch), these two only decide how it is filed and rendered. */
  archived_at: string | null;
  deleted_at: string | null;
  workspaces: { name: string } | null;
  event_categories: { category_id: string }[];
}

// The local `FilterPill` that lived here was REPLACED BY components/Pill.tsx —
// the same control had been written twice (here and in the wizard's category
// picker) and both copies carried the same two defects: no `role`, so RNW
// rendered a bare div[tabindex="0"] (WCAG 4.1.2), and a height left to padding
// arithmetic that measured ~30pt against 2.5.5's 44. Both are fixed in the one
// component. `accessibilityState={{selected}}` went with it — inert on web per
// docs/ACCESSIBILITY.md Entry 5, replaced by `aria-pressed`.

function SignedOutSaved() {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <View style={{ maxWidth: 320, width: '100%', alignItems: 'center', gap: 12 }}>
        <Ionicons name="bookmark-outline" size={26} color={theme.colors.textFaint} />
        <Text
          role="heading"
          aria-level={1}
          accessibilityRole="header"
          style={{
            fontFamily: theme.fonts.displayBlack,
            fontWeight: '900',
            fontSize: 20,
            letterSpacing: -0.2,
            color: theme.colors.text,
            textAlign: 'center',
          }}
        >
          Keep what you find
        </Text>
        <Text
          style={{
            fontFamily: theme.fonts.bodyMedium,
            fontSize: theme.fontSizes.bodySm,
            lineHeight: 20,
            color: theme.colors.textMuted,
            textAlign: 'center',
            marginBottom: 8,
          }}
        >
          Saved events live here. Create a free account to start bookmarking.
        </Text>
        <GradientButton
          onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })}
          style={{ alignSelf: 'stretch' }}
        >
          Create free account
        </GradientButton>
      </View>
    </View>
  );
}

export default function Saved() {
  const theme = useTheme();
  const { session } = useAuth();
  const { savedIds, goingIds, toggleSave, toggleRsvp, refresh, rsvpDelta } = useEngagement();
  const goToMain = useGoToMain();
  const [rows, setRows] = useState<SavedEventRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // All is the default — nothing is ever hidden by default (locked ruling).
  const [filter, setFilter] = useState<'all' | 'going'>('all');
  // Past is collapsed by default and the state is session-only, deliberately:
  // this screen is about what's ahead, and a finished event is reference, not
  // a plan. Nothing persisted — reopening Saved starts collapsed again.
  const [pastOpen, setPastOpen] = useState(false);

  const userId = session?.user.id ?? null;

  const load = useCallback(async () => {
    if (!userId) return;
    // UNION of saved OR going (ruling: unsaving an event you're still Going
    // to must never remove it — a commitment outranks a tidied bookmark).
    // Events may sit outside the feed radius, so this reads events directly
    // (published-only per RLS) rather than the feed RPC.
    await refresh();
    const [saveRows, rsvpRows] = await Promise.all([
      supabase.from('saves').select('event_id'),
      supabase.from('rsvps').select('event_id'),
    ]);
    const fetchError = saveRows.error ?? rsvpRows.error;
    if (fetchError) {
      setError(fetchError.message);
      return;
    }
    const ids = [
      ...new Set(
        [...(saveRows.data ?? []), ...(rsvpRows.data ?? [])].map((r) => r.event_id),
      ),
    ];
    if (ids.length === 0) {
      setError(null);
      setRows([]);
      return;
    }
    // NO deleted_at / archived_at filter here, deliberately (0022). Saved is
    // the ONE read path where a withdrawn listing may still appear: what
    // already happened stays in the attendee's record. The RLS policy is what
    // decides admission — it hands back an archived or deleted event only when
    // it has ENDED and this user has a save or RSVP on it. Filtering here would
    // simply re-close the exception the policy exists to open.
    //
    // AMENDED 2026-08-25, BUILT 2026-09-02 in migration 0030. That rule is now
    // PAID TIERS ONLY. An ended CURBSIDE post leaves every surface including
    // this one's Past section: a yard sale posted from a home address, under
    // the "Local host" mask 0028/0029 closed at the API layer, leaves a
    // persistent trace of that neighbour's activity if it sits in a stranger's
    // Saved forever. Same leak, displaced in time rather than surface.
    //
    // NOTHING IN THIS FILE CHANGED TO ACHIEVE THAT, WHICH IS THE POINT. 0030
    // added the guard to branches 2 and 3 of `events_select_public`, so the
    // policy now refuses the row before this query ever sees it. Verified at
    // the surface on 2026-09-02, signed in: an ended Curbside event with a live
    // `rsvps` row belonging to the caller is gone from Past here, gone from the
    // Explore feed, and its direct link does not render — while the rsvps row
    // itself still exists. Only visibility changed.
    //
    // IT LANDED IN THE POLICY, NOT HERE. The comment above is
    // still the operative instruction for this file: RLS decides admission and
    // a client filter cannot narrow a policy that already handed the row over.
    // Adding a `tier_id !== 'curbside'` guard at this call site would hide the
    // row while the RPC kept serving it — the appearance of the fix without
    // the fix. See SPARKED_STATE.md, "Curbside history does not survive."
    const { data, error: eventsError } = await supabase
      .from('events')
      .select(
        // tier_id is read ONLY to derive the stripe lane (laneFor) — it is never
        // rendered and never reaches FeedEvent, per the locked consumer-facing
        // rule that keeps tier off the card.
        'id,title,tier_id,starts_at,ends_at,venue_name,entry_fee_cents,rsvp_count,curbside_anonymous,location_approximate,hours,archived_at,deleted_at,workspaces(name),event_categories(category_id)',
      )
      .in('id', ids)
      .eq('status', 'published')
      .order('starts_at', { ascending: true });
    if (eventsError) setError(eventsError.message);
    else {
      setError(null);
      setRows(data as unknown as SavedEventRow[]);
    }
  }, [userId, refresh]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // The live sets drive visibility so toggles reflect instantly without a
  // refetch: a card stays while EITHER state holds and drops only at neither.
  // Within each time bucket, Going events sort first (structural priority —
  // rows arrive starts_at-ordered, and the stable partition preserves that
  // inside each half). The Going pill narrows the list; All hides nothing.
  const grouped = useMemo(() => {
    if (!rows) return null;
    const visible = rows.filter((r) =>
      filter === 'going' ? goingIds.has(r.id) : savedIds.has(r.id) || goingIds.has(r.id),
    );
    const buckets: Record<SavedBucket, FeedEvent[]> = { tonight: [], weekend: [], coming: [] };
    const past: FeedEvent[] = [];
    // ONE instant for the whole grouping, so two cards cannot be judged
    // against clocks a few ms apart. And each upcoming card's effective
    // instant (stage 4b), kept for the in-bucket sort below.
    const now = new Date();
    const at = new Map<string, number>();
    // Events the host DELETED. They stay in the attendee's history (0022) but
    // event_detail still filters deleted_at, so their rows must not offer a tap
    // that would land on an empty screen. Archived events are NOT in here —
    // event_detail has no archive filter, so those still open normally.
    const inert = new Set<string>();
    for (const r of visible) {
      const event: FeedEvent = {
        id: r.id,
        title: r.title,
        // Same mask the RPCs apply server-side (this path reads the table
        // directly, so the client honors the display-only anonymity here).
        organizer_name: r.curbside_anonymous ? null : (r.workspaces?.name ?? ''),
        starts_at: r.starts_at,
        ends_at: r.ends_at,
        venue_name: r.venue_name,
        entry_fee_cents: r.entry_fee_cents,
        rsvp_count: r.rsvp_count + rsvpDelta(r.id),
        categories: r.event_categories.map((c) => c.category_id),
        lane: laneFor(r.tier_id),
        location_approximate: r.location_approximate,
        hours: r.hours,
      };
      // Ended events split off BEFORE bucketing. savedBucket reads starts_at
      // against two forward-looking windows only, so anything in the past fell
      // through its default and landed in "Coming Up" — a card stamped ENDED
      // sitting under a header promising it hadn't happened yet.
      //
      // The test is hasEnded — eventCountdown's own verdict, the SAME util the
      // card's chip renders from (locked client-side-time rule), so the section
      // split and the chip cannot disagree. It also gets live events right for
      // free: an event that has started but not ended reads LIVE, not ENDED, so
      // it stays in its upcoming bucket exactly as the Me hub's Saved card
      // treats it. Shared with the Workspace listings' Past section.
      //
      // WITHDRAWN LISTINGS ARE ALWAYS HISTORY. The policy only returns an
      // archived or deleted row once the SERVER's clock says it ended, but the
      // section split runs on the DEVICE's clock. At the boundary — or on a
      // skewed device — hasEnded could disagree and file a withdrawn listing
      // under Today, which is exactly the state the amended rule forbids.
      // The flag wins: the server already ruled this is history, so it can only
      // ever be Past.
      if (r.deleted_at) inert.add(r.id);
      //
      // STAGE 4b: bucketed by effectiveInstant, for every event with or
      // without hours (Jas, 2026-12-10). By starts_at, anything that started
      // on an earlier day and was still running missed both forward-looking
      // buckets and fell into Coming Up. Now: happening now → Today; between
      // daily windows → its next opening's bucket; not started → starts_at.
      if (r.archived_at || r.deleted_at || hasEnded(r.starts_at, r.ends_at, now)) past.push(event);
      else {
        const eff = effectiveInstant(r.starts_at, r.ends_at, r.hours, now);
        at.set(r.id, Date.parse(eff));
        buckets[savedBucket(eff, now)].push(event);
      }
    }
    // Rows arrive starts_at-ordered; inside a bucket the effective instant
    // decides (stable, so equal instants keep starts_at order). Then the
    // Going-first partition, which is stable too.
    const byAt = (list: FeedEvent[]) =>
      [...list].sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
    return {
      upcoming: BUCKET_ORDER.map((key) => {
        const sorted = byAt(buckets[key]);
        return {
          key,
          label: BUCKET_LABELS[key],
          items: [
            ...sorted.filter((e) => goingIds.has(e.id)),
            ...sorted.filter((e) => !goingIds.has(e.id)),
          ],
        };
      }).filter((s) => s.items.length > 0),
      // Most-recent-first: rows arrive starts_at ASCENDING, so the reverse is
      // "just finished" at the top. No Going-first partition here — that rule
      // exists to surface commitments you still have to keep, and a finished
      // event has none.
      past: [...past].reverse(),
      inert,
    };
  }, [rows, savedIds, goingIds, filter, rsvpDelta]);

  const sections = grouped?.upcoming ?? null;
  const past = grouped?.past ?? [];
  const inert = grouped?.inert ?? new Set<string>();

  if (!session) return <SignedOutSaved />;

  // Two counts, because they answer different questions and Past made them
  // diverge:
  //   inventoryTotal — everything saved/going regardless of filter or whether
  //     it has happened. Gates the filter pills and the true-empty state, so a
  //     user whose events have all ended keeps their pills and doesn't get
  //     told to go bookmark something while their history sits below.
  //   upcomingTotal — what the subtitle counts. Past carries its own count in
  //     its header, so counting it twice would overstate what's ahead.
  const inventoryTotal = rows
    ? rows.filter((r) => savedIds.has(r.id) || goingIds.has(r.id)).length
    : 0;
  const upcomingTotal = sections?.reduce((n, s) => n + s.items.length, 0) ?? 0;
  const filteredTotal = upcomingTotal + past.length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{
        padding: 20,
        paddingBottom: 48,
        maxWidth: 560,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      <View style={{ paddingTop: 4, paddingBottom: 16 }}>
        <SparkedLogo mode={theme.mode} variant="lockup" size={22} />
      </View>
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
        }}
      >
        Saved
      </Text>
      <Text
        style={{
          fontFamily: theme.fonts.bodyMedium,
          fontSize: 13,
          color: theme.colors.textMuted,
          marginTop: 4,
          marginBottom: 22,
        }}
      >
        {inventoryTotal === 0
          ? 'Bookmark events from the feed to see them here.'
          : upcomingTotal === 0
            ? 'Nothing coming up — your past events are below.'
            : `${upcomingTotal} ${upcomingTotal === 1 ? 'event' : 'events'}, sorted by when they happen.`}
      </Text>

      {inventoryTotal > 0 && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          <Pill label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Pill
            label="Going"
            selected={filter === 'going'}
            onPress={() => setFilter('going')}
          />
        </View>
      )}

      {error ? (
        <Text style={{ fontFamily: theme.fonts.bodyMedium, fontSize: 13, color: theme.colors.danger }}>
          Couldn't load saved events: {error}
        </Text>
      ) : sections === null ? (
        <View style={{ paddingVertical: 48, alignItems: 'center' }}>
          <ActivityIndicator color={brand.brightOrange} />
        </View>
      ) : filteredTotal === 0 ? (
        <View
          style={{
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: 'rgba(255,255,255,0.12)',
            borderRadius: 18,
            paddingVertical: 28,
            paddingHorizontal: 18,
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Ionicons
            name={filter === 'going' ? 'checkmark-circle-outline' : 'bookmark-outline'}
            size={22}
            color={theme.colors.textFaint}
          />
          <Text
            style={{
              fontFamily: theme.fonts.bodyMedium,
              fontSize: theme.fontSizes.caption,
              lineHeight: 18,
              color: theme.colors.textFaint,
              textAlign: 'center',
            }}
          >
            {filter === 'going'
              ? "Nothing marked Going yet — tap the check on any event you're attending."
              : 'Tap the bookmark icon on any event to save it.'}
          </Text>
          {/* All only (ruled by Jas, polish batch 2026-11-01). Me's Saved-card
              link exactly — words, type, colour, role, 44 tall — copied from
              (me)/me.tsx:424-449, centred here because the box is centred.
              Enter is wired by enterActivates — rnw skips onPress on Enter
              for role="link" (lib/linkKeyboard.ts). */}
          {filter === 'all' && (
            <Pressable
              onPress={() => goToMain('explore')}
              {...enterActivates(() => goToMain('explore'))}
              accessibilityRole="link"
              accessibilityLabel="Explore events near you"
              style={({ pressed }) => ({
                alignSelf: 'center',
                paddingHorizontal: 9,
                minHeight: 44,
                justifyContent: 'center',
                borderRadius: 10,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: theme.fonts.bodySemiBold,
                  fontSize: 12,
                  fontWeight: '800',
                  color: brand.brightOrange,
                }}
              >
                Explore events near you →
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ gap: 26 }}>
          {sections.map((sec) => (
            <View key={sec.key}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13 }}>
                <Text
                  style={{
                    fontFamily: theme.fonts.displayBlack,
                    fontWeight: '900',
                    fontSize: 13,
                    letterSpacing: 1.8,
                    textTransform: 'uppercase',
                    color: brand.brightOrange,
                  }}
                >
                  {sec.label}
                </Text>
                <Text
                  style={{
                    fontFamily: theme.fonts.displayExtraBold,
                    fontSize: 11,
                    color: theme.colors.textFaint,
                  }}
                >
                  {sec.items.length}
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(252,163,17,0.25)' }} />
              </View>
              <View style={{ gap: 16 }}>
                {sec.items.map((e) => (
                  <EventStub
                    key={e.id}
                    event={e}
                    variant="compact"
                    saved={savedIds.has(e.id)}
                    going={goingIds.has(e.id)}
                    onToggleSave={() => toggleSave(e.id)}
                    onToggleGoing={() => toggleRsvp(e.id)}
                    onTap={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })}
                  />
                ))}
              </View>
            </View>
          ))}

          {/* PAST — always last, collapsed by default. Muted rather than
              brand-orange like the upcoming headers: it's an archive drawer,
              not a section competing for attention. */}
          {past.length > 0 && (
            <View>
              <Pressable
                onPress={() => setPastOpen((o) => !o)}
                accessibilityRole="button"
                accessibilityState={{ expanded: pastOpen }}
                accessibilityLabel={`Past, ${past.length} ${past.length === 1 ? 'event' : 'events'}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: 6,
                  marginBottom: pastOpen ? 13 : 0,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: theme.fonts.displayBlack,
                    fontWeight: '900',
                    fontSize: 13,
                    letterSpacing: 1.8,
                    textTransform: 'uppercase',
                    color: theme.colors.textMuted,
                  }}
                >
                  Past
                </Text>
                <Text
                  style={{
                    fontFamily: theme.fonts.displayExtraBold,
                    fontSize: 11,
                    color: theme.colors.textFaint,
                  }}
                >
                  {past.length}
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.divider }} />
                <Ionicons
                  name={pastOpen ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={theme.colors.textFaint}
                />
              </Pressable>
              {pastOpen && (
                <View style={{ gap: 16 }}>
                  {past.map((e) => (
                    // A host-deleted event stays in this list — it happened,
                    // and that is the attendee's to keep — but it is a RECORD,
                    // not a listing: no tap target (the ticket is gone) and
                    // dimmed so it reads as history rather than something still
                    // on offer. Archived events keep their tap; only deleted
                    // ones go inert.
                    <View key={e.id} style={{ opacity: inert.has(e.id) ? 0.55 : 1 }}>
                      <EventStub
                        event={e}
                        variant="compact"
                        saved={savedIds.has(e.id)}
                        going={goingIds.has(e.id)}
                        onToggleSave={() => toggleSave(e.id)}
                        onToggleGoing={() => toggleRsvp(e.id)}
                        onTap={
                          inert.has(e.id)
                            ? undefined
                            : () => router.push({ pathname: '/event/[id]', params: { id: e.id } })
                        }
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}
