// EventStub — the universal event card (photo + compact variants).
// Rebuilt native from the design-reference visual spec, with the LOCKED rules:
//   • LANE stripe (left edge), all variants — free community post vs paid
//     listing. This SUPERSEDES the earlier "stripe = category color" rule;
//     reasoning and the WCAG failure that forced it live in
//     theme/categoryColors.ts and docs/ACCESSIBILITY.md.
//   • perforated divider + right utility column with Montserrat countdown
//   • price line = ATTENDEE ENTRY FEE only, in the card body under the
//     location row: Free = green semantic pill; paid = green $ icon +
//     bright #eef0ff amount at 600, ONE $ only, never gradient
//   • category badges = informational, outlined/tinted, never gradient
//   • Going chip/button = SEMANTIC green; Saved = gold bookmark tint
// No photos table yet — the photo header renders a lane-tinted gradient
// placeholder until real uploads land (stage 5), so it is now one of two
// colors rather than thirteen. It disappears when uploads arrive.
// Save/Going buttons only render when handlers are passed; anonymous gating
// (route to auth) is the calling screen's decision.
//
// SEMANTICS (Arc G, 2026-09-18) — THE TITLE IS THE NAVIGATING CONTROL, NOT
// THE CARD. The whole card surface still tap-navigates for touch and mouse,
// but it is focusable={false} / tabIndex -1 with no role, and the title Text
// carries role="link" + onPress instead. WHY: Save and Going live INSIDE the
// card. A card with role="button" is a button containing two buttons —
// invalid ARIA — and some screen readers respond by flattening the card and
// swallowing the inner controls, which would remove working functionality
// from exactly the people the role was added for. With the title as the
// link, a screen-reader user gets the same three actions a sighted user has:
// open the event, Save, Going. When no `onTap` is passed (the wizard preview
// cards) the shell is a plain View with no focusable descendant at all.

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { GOING_COUNT_MIN } from '../lib/engagement';
import { hoursCardLines, hoursPickedLine, type HoursWindow } from '../lib/eventHours';
import { countdownLabelSpacing, countdownScale, eventStatus, eventWhen } from '../lib/eventTime';
import { useMinuteNow } from '../lib/useMinuteNow';
import { brand, useTheme } from '../theme';
import { laneStripeColor, type EventLane } from '../theme/categoryColors';

export interface FeedEvent {
  id: string;
  title: string;
  /** Null when a curbside poster chose "Post without my name" (0009 mask). */
  organizer_name: string | null;
  starts_at: string;
  ends_at: string | null;
  venue_name: string | null;
  entry_fee_cents: number;
  categories: string[] | null;
  /**
   * Which lane this listing is in — free community post vs paid listing. Drives
   * the stripe color ONLY.
   *
   * This is a DERIVED field, not `tier_id`. Callers compute it with `laneFor()`
   * and pass the result, so the card's data model never gains tier: the locked
   * EventStub rule is consumer-facing data only, and tier is host economics
   * (see the note at the top of organizer/[id].tsx). Standard and Plus both
   * arrive here as 'paid' and are indistinguishable, by design.
   */
  lane: EventLane;
  /** Present on feed RPC rows; absent on Saved-screen fetches (no origin). */
  distance_miles?: number;
  rsvp_count?: number;
  /**
   * The host pinned this event to a town, not an exact address (0035). Read
   * only by the distance suffix: "(approx.)" follows the miles, and is shown
   * ONLY where the card shows a distance — a bare "(approx.)" with no number
   * would qualify nothing.
   */
  location_approximate?: boolean;
  /** Daily hours (0039): one window per open day, or null = open the whole
   *  span. Absent and null render exactly as before stage 4a. */
  hours?: HoursWindow[] | null;
  /** EXPLORE ONLY (stage 4b): lib/eventTime.ts feedInstant, computed once in
   *  the feed's load and read by both its sort and its Timeline headers, so
   *  the two cannot disagree. Never read by the card. */
  feed_at?: string;
}

/**
 * HOST-ONLY per-event engagement, shown as count chips on the compact variant.
 * Consumer surfaces never pass this: `saves` is own-rows RLS, so a save total
 * is only reachable through the member-scoped `workspace_event_stats` RPC
 * (0017). When absent the card keeps its consumer treatment (the quiet
 * "N RSVPs" line), so Saved and Explore are untouched.
 */
export interface EngagementCounts {
  rsvps: number;
  saves: number;
}

export interface EventStubProps {
  event: FeedEvent;
  variant?: 'photo' | 'compact';
  saved?: boolean;
  going?: boolean;
  /** Workspace listings only — see {@link EngagementCounts}. */
  counts?: EngagementCounts;
  onToggleSave?: () => void;
  onToggleGoing?: () => void;
  onTap?: () => void;
  /**
   * Compact only: append ` · X.X mi` to the venue line, in the photo variant's
   * exact format, when `distance_miles` is present. Default false, so Saved,
   * Workspace and Organizer — whose rows carry no distance — are untouched.
   * Explore's timeline opts in: Arc F moved the hyperlocal promise from a
   * sort claim to a FILTER claim, and "every card states its own distance" is
   * one of the three things carrying it.
   */
  showDistance?: boolean;
  /**
   * How far past the searched radius this event sits, in miles. Set ONLY by
   * Explore search's "just past your radius" overflow band; absent everywhere
   * else, so every existing call site is unaffected.
   *
   * Presence — not truthiness — is the switch: a card 0.4 mi past the radius is
   * still an overflow card, and `0.4` must not be read as "not set".
   *
   * WHAT IT DOES: steps the card back (dimmed) and adds a "+X mi" badge stating
   * the excess. The TRUE total distance is NOT duplicated here — the meta line
   * below already renders `venue · X.X mi` from `distance_miles`, so the card
   * shows both numbers without this prop restating one of them.
   *
   * PORTED HALFWAY, DELIBERATELY. The reference's overflow treatment is
   * `opacity: 0.82` PLUS `filter: saturate(0.55)` and a stripe recoloured to
   * grey (design-reference/ui_kits/mobile-app/event-stub.jsx:164-167). `filter`
   * is not a React Native style property — it would be silently dropped on
   * native — so only the opacity half is portable, and these cards read as
   * DIMMED rather than desaturated. The stripe is deliberately NOT recoloured:
   * muting it would drop the lane cue and introduce a hardcoded hex beside a
   * token, and dimming the card already dims the stripe with it.
   */
  pastRadiusMi?: number;
  /**
   * EXPLORE ONLY, and only while the user has revealed blocked events: the
   * label of the first category blocking this event by taxonomy order, with
   * "+N" when more than one does ("Music +1" — lib/eventFilters.ts
   * blockedByLabel). Absent everywhere else, so every other consumer renders
   * exactly as before.
   *
   * WHAT IT DOES: a DASHED card border (matching the Blocked pill's off state)
   * and a neutral outlined chip "Blocked · <Label>". NOT reduced opacity —
   * dimming already means "deleted, inert" on Saved and stepped-back overflow
   * in search, and it drags text contrast down. No green, gold or gradient.
   * The card stays fully tappable; the title link (Arc G) is unchanged.
   * Contrast in docs/ACCESSIBILITY.md Entry 13.
   *
   * UNVERIFIED: that `borderStyle: 'dashed'` renders on iOS/Android. Web
   * renders it; native was not run. If native draws it solid, the chip still
   * carries the state in words.
   */
  blockedBy?: string;
  /**
   * EXPLORE ONLY (stage 4b): the date range Explore asked for. While it is a
   * FUTURE pick, a card with daily hours shows that range's first open day as
   * line 2 — "Sun, Dec 13 · 8:00am–1:00pm" (lib/eventHours.ts
   * hoursPickedLine). Absent, a range from today, or an event without hours:
   * line 2 is unchanged. The countdown column stays live status either way.
   */
  pickedRange?: { from: string; to: string } | null;
}

/**
 * "Blocked · Music". Two surfaces, two colourings:
 *   • on the PHOTO header — dark in BOTH themes — fixed light text on the
 *     badge's dark backing: 11.93:1 worst case (dark theme, free-lane stripe);
 *   • on a CARD (compact variant) — themed `colors.text` on the card surface:
 *     12.63 dark / 14.72 light.
 * Outline only; never filled with colour, never gradient.
 */
function BlockedChip({ label, onPhoto }: { label: string; onPhoto: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={
        onPhoto
          ? [styles.badge, { borderColor: 'rgba(238,240,255,0.60)' }]
          : {
              alignSelf: 'flex-start',
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: theme.colors.textMuted,
            }
      }
    >
      <Text
        style={[
          styles.badgeText,
          { letterSpacing: 0.6, color: onPhoto ? '#eef0ff' : theme.colors.text },
        ]}
      >
        {`BLOCKED · ${label.toUpperCase()}`}
      </Text>
    </View>
  );
}

const CATEGORY_LABELS: Record<string, string> = {
  curbside: 'Curbside',
  markets: 'Markets',
  music: 'Music',
  art: 'Art',
  food: 'Food',
  community: 'Community',
  'pop-ups': 'Pop-Ups',
  outdoors: 'Outdoors',
  family: 'Family',
  wellness: 'Wellness',
  nightlife: 'Nightlife',
  sports: 'Sports',
  tech: 'Tech',
};

/** Outlined informational category badges — never gradient. Cards cap at 2
 * (+N); Event Detail passes a higher max. */
export function CategoryBadges({ categories, max = 2 }: { categories: string[]; max?: number }) {
  const shown = categories.slice(0, max);
  const extra = categories.length - shown.length;
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {shown.map((c) => (
        <View key={c} style={styles.badge}>
          <Text style={styles.badgeText}>{(CATEGORY_LABELS[c] ?? c).toUpperCase()}</Text>
        </View>
      ))}
      {extra > 0 && (
        <View style={[styles.badge, { borderColor: 'rgba(255,255,255,0.20)' }]}>
          <Text style={[styles.badgeText, { color: '#eef0ff', letterSpacing: 0.4 }]}>+{extra}</Text>
        </View>
      )}
    </View>
  );
}

/** Bookmark / check icons — prototype's icon paths (event-stub.jsx _SIcon). */
function BookmarkIcon({ size = 13, color, fill = false }: { size?: number; color: string; fill?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? color : 'none'}>
      <Path
        d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CheckIcon({ size = 13, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6 9 17l-5-5" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** 28×28 utility-column action button (prototype _stubBtn). `tint` colors the
 * active state: gold for save, semantic green for going.
 * Pre-use affordance (locked): a small label chip appears on hover (desktop)
 * or press (mobile) naming the action — label only, NO animation; the stamp
 * celebration stays reserved for Event Detail. */
function StubButton({
  active,
  tint,
  label,
  onPress,
  children,
}: {
  active: boolean;
  tint: 'gold' | 'green';
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  // Hover and press tracked separately so a desktop click doesn't hide the
  // chip out from under a still-hovering pointer on press-out.
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const labelVisible = hovered || pressed;
  // Chip pop: quick scale-in (~180ms settle), fired on EVERY activation —
  // appearance (hover/press-in) AND each click/tap while visible. Chip
  // feedback only — the stamp celebration stays reserved for Event Detail.
  const chipScale = useRef(new Animated.Value(0.7)).current;
  const pop = () => {
    chipScale.setValue(0.7);
    Animated.spring(chipScale, {
      toValue: 1,
      speed: 40,
      bounciness: 9,
      useNativeDriver: true,
    }).start();
  };
  useEffect(() => {
    if (labelVisible) pop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelVisible]);
  const activeBg = tint === 'gold' ? 'rgba(252,163,17,0.14)' : 'rgba(74,222,128,0.14)';
  const activeBorder = tint === 'gold' ? 'rgba(252,163,17,0.35)' : 'rgba(74,222,128,0.36)';
  return (
    <View style={{ alignItems: 'center' }}>
      {labelVisible && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 33,
            // Right-anchored to the button, growing leftward over the card
            // interior: buttons live at the card's right boundary and the
            // card clips at overflow:hidden, so a center-anchored chip cut
            // off ("I'm going" on the rightmost button). -6 keeps short
            // chips near-centered while the right edge stays inside.
            right: -6,
            zIndex: 10,
            backgroundColor: brand.deepNavy,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.14)',
            borderRadius: 7,
            paddingHorizontal: 8,
            paddingVertical: 4,
            transform: [{ scale: chipScale }],
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              fontFamily: theme.fonts.bodySemiBold,
              fontSize: 10,
              color: '#eef0ff',
            }}
          >
            {label}
          </Text>
        </Animated.View>
      )}
      <Pressable
        onPress={(e) => {
          // Cards are whole-surface tap targets (detail navigation) — the
          // action buttons must never bubble a click into that navigation
          // (RN-web clicks propagate to parent Pressables; native doesn't).
          e?.stopPropagation?.();
          onPress();
        }}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPressIn={() => {
          // Desktop clicks happen while hover already shows the chip, so the
          // appearance effect won't re-fire — pop explicitly on every press.
          setPressed(true);
          pop();
        }}
        onPressOut={() => setPressed(false)}
        // Part of the same defect as the card (Arc G): these announced their
        // NAME but never that they were buttons.
        role="button"
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        hitSlop={6}
        style={{
          width: 28,
          height: 28,
          borderRadius: 9,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? activeBg : 'rgba(255,255,255,0.07)',
          borderWidth: 1,
          borderColor: active ? activeBorder : 'rgba(255,255,255,0.12)',
        }}
      >
        {children}
      </Pressable>
    </View>
  );
}

/** Going (semantic green) / Saved (muted) status chip — compact variant. */
function StatusChip({ going, saved }: { going: boolean; saved: boolean }) {
  const theme = useTheme();
  if (!going && !saved) return null;
  const c = going ? theme.colors.green : 'rgba(238,240,255,0.62)';
  const bg = going ? 'rgba(74,222,128,0.12)' : 'rgba(255,255,255,0.05)';
  const bd = going ? 'rgba(74,222,128,0.36)' : 'rgba(238,240,255,0.16)';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 9999,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: bd,
      }}
    >
      {going ? <CheckIcon size={11} color={c} /> : <BookmarkIcon size={11} color={c} fill />}
      <Text style={{ fontFamily: theme.fonts.bodySemiBold, fontSize: 10.5, fontWeight: '800', color: c }}>
        {going ? 'Going' : 'Saved'}
      </Text>
    </View>
  );
}

/** Informational count chip — host listings only. Deliberately NEUTRAL: green
 * is semantic (going/free) and gold reads as the save-active state, so an
 * engagement TALLY borrows neither. Same outlined, non-gradient language as the
 * category badges. Callers zero-suppress; this just draws. */
function CountChip({ icon, label }: { icon: 'rsvp' | 'save'; label: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 9999,
        backgroundColor: theme.colors.iconChipBg,
        borderWidth: 1,
        borderColor: theme.colors.cardBorder,
      }}
    >
      {icon === 'rsvp' ? (
        <CheckIcon size={10} color={theme.colors.textFaint} />
      ) : (
        <BookmarkIcon size={10} color={theme.colors.textFaint} fill />
      )}
      <Text
        style={{
          fontFamily: theme.fonts.bodySemiBold,
          fontSize: 10.5,
          fontWeight: '700',
          color: theme.colors.textMuted,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

/** Dashed perforation with the ticket notches biting top & bottom edges. */
export function Perforation() {
  const theme = useTheme();
  return (
    <View style={{ width: 2, marginVertical: 14, alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: 0,
          borderLeftWidth: 2,
          borderStyle: 'dotted',
          borderLeftColor: theme.colors.textHint,
        }}
      />
      <View style={[styles.notch, { top: -21, backgroundColor: theme.colors.bg }]} />
      <View style={[styles.notch, { bottom: -21, backgroundColor: theme.colors.bg }]} />
    </View>
  );
}

/** Entry-fee line per the LOCKED price spec. */
export function PriceLine({ cents }: { cents: number }) {
  const theme = useTheme();
  if (cents <= 0) {
    return (
      <View style={[styles.freePill, { borderColor: 'rgba(74,222,128,0.35)', backgroundColor: 'rgba(74,222,128,0.14)' }]}>
        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 9.5V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2.5a2.5 2.5 0 0 0 0-5Z"
            stroke={theme.colors.green}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d="M14.5 6v12" stroke={theme.colors.green} strokeWidth={2} strokeDasharray="2 2.5" />
        </Svg>
        <Text style={{ fontFamily: theme.fonts.bodySemiBold, fontSize: 11.5, color: theme.colors.green }}>Free</Text>
      </View>
    );
  }
  const dollars = cents / 100;
  const amount = Number.isInteger(dollars) ? `${dollars}` : dollars.toFixed(2);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 }}>
      <Text style={{ fontFamily: theme.fonts.bodySemiBold, fontSize: 13, lineHeight: 13, color: theme.colors.green }}>$</Text>
      {/* amount = bright theme text (locked: #eef0ff in dark), 600, NOT green */}
      <Text style={{ fontFamily: theme.fonts.bodySemiBold, fontSize: 11.5, color: theme.colors.text }}>
        {amount} per person
      </Text>
    </View>
  );
}

/**
 * ONE distance formatter for BOTH variants. Arc F sorts same-instant ties on
 * the server's distance order, and the timeline shows compact cards while the
 * list shows photo cards — if the two rounded differently, one event would
 * state two numbers and the on-screen order would stop matching the sort. The
 * expression is the photo variant's original, moved, not rewritten.
 */
function distanceSuffix(miles: number | undefined, approximate?: boolean): string {
  if (typeof miles !== 'number') return '';
  return ` · ${miles.toFixed(1)} mi${approximate ? ' (approx.)' : ''}`;
}

/**
 * The card shell. A Pressable when the card navigates — kept for touch and
 * mouse, but taken OUT of the keyboard and accessibility tree as a control
 * (see the header note: the title is the link, and a button-in-button would
 * swallow Save and Going). A plain View when there is no `onTap`: the wizard
 * preview cards used to be tabbable and inert, which is a focus trap.
 */
function CardShell({
  onTap,
  style,
  children,
}: {
  onTap?: () => void;
  style: React.ComponentProps<typeof View>['style'];
  children: React.ReactNode;
}) {
  if (!onTap) return <View style={style}>{children}</View>;
  return (
    <Pressable
      onPress={onTap}
      focusable={false}
      tabIndex={-1}
      style={style}
    >
      {children}
    </Pressable>
  );
}

/** The props that make the title the navigating control — or nothing at all
 *  when the card does not navigate, so a preview title is plain text with no
 *  role and no tab stop. NO aria-label: the visible title IS the accessible
 *  name, complete even when CSS truncates it.
 *
 *  ENTER IS WIRED BY HAND. rnw's Text maps `onPress` to `onClick` and nothing
 *  else (dist/exports/Text/index.js:93-111) — a `div[role=link][tabindex=0]`
 *  gets no synthetic click from the keyboard the way a native <a> does, so
 *  without this the title is focusable and inert, the focus-trap shape this
 *  arc removes from the preview cards. Enter only: link semantics, Space is
 *  for buttons. `onKeyDown` is forwarded by rnw (forwardedProps
 *  keyboardProps) but not typed by RN 0.86 on Text, hence the untyped spread
 *  — Pill.tsx's aria-pressed shim, same reason. Native ignores it. */
function titleLinkProps(onTap: (() => void) | undefined): Record<string, unknown> {
  if (!onTap) return {};
  return {
    role: 'link',
    accessibilityRole: 'link',
    tabIndex: 0,
    onPress: onTap,
    onKeyDown: (e: { key?: string; preventDefault?: () => void }) => {
      if (e.key === 'Enter') {
        e.preventDefault?.();
        onTap();
      }
    },
  };
}

/** The card's date line(s), both variants. A span of 24 hours or more gets
 *  two fixed lines, Starts / Ends — one wrapping range line cut off the end
 *  time at 390px (measured 2026-11-03; ruled by Jas the same day).
 *  Daily hours (stage 4a) take the same two lines: the date range, then
 *  "Daily 8:00am–2:00pm" / "Hours vary · Sat closed" — no height change. */
function WhenLines({
  startsAt,
  endsAt,
  hours,
  pickedRange,
  now,
}: {
  startsAt: string;
  endsAt: string | null;
  hours?: HoursWindow[] | null;
  pickedRange?: { from: string; to: string } | null;
  now: Date;
}) {
  const theme = useTheme();
  const when = eventWhen(startsAt, endsAt);
  const style = [styles.metaLine, { color: theme.colors.textMuted, fontFamily: theme.fonts.bodyMedium }];
  if (hours && hours.length > 0) {
    const lines = hoursCardLines(hours);
    // Stage 4b: a future picked range swaps line 2 for that range's first
    // open day; null keeps the usual "Daily …" line.
    const picked = pickedRange ? hoursPickedLine(hours, pickedRange, now) : null;
    return (
      <>
        <Text numberOfLines={1} style={style}>
          {lines.dates}
        </Text>
        <Text numberOfLines={1} style={style}>
          {picked ?? lines.hours}
        </Text>
      </>
    );
  }
  if (!when.multiDay) {
    return (
      <Text numberOfLines={1} style={style}>
        {when.line}
      </Text>
    );
  }
  return (
    <>
      <Text numberOfLines={1} style={style}>
        {when.dateRow}
      </Text>
      <Text numberOfLines={1} style={style}>
        {when.timeRow}
      </Text>
    </>
  );
}

export default function EventStub({
  event,
  variant = 'photo',
  saved = false,
  going = false,
  counts,
  onToggleSave,
  onToggleGoing,
  onTap,
  showDistance = false,
  pastRadiusMi,
  blockedBy,
  pickedRange,
}: EventStubProps) {
  const theme = useTheme();
  // Minute tick so the countdown stays current — local only, never a backend
  // poll (architecture lock #4). `now` is passed in; see lib/useMinuteNow.
  const now = useMinuteNow();

  const cats = event.categories ?? [];
  const stripe = laneStripeColor(event.lane, theme.colors);
  const cd = eventStatus(event.starts_at, event.ends_at, event.hours, now);
  const cdScale = countdownScale(cd.big);
  // PRESENCE, not truthiness — 0.4 mi past the radius is still overflow.
  const stepped = pastRadiusMi != null;
  // Spread LAST into the shell style, and `null` when absent — so an
  // unblocked card's style object has exactly the keys and values it always
  // had. textMuted as a border: 4.32:1 on the dark card, 3.74:1 on the light
  // card, 4.55 / 3.43 against the page (1.4.11 needs 3:1).
  const blockedBorder =
    blockedBy != null
      ? { borderStyle: 'dashed' as const, borderWidth: 1.5, borderColor: theme.colors.textMuted }
      : null;

  const actionButtons = (onToggleSave || onToggleGoing) && (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {onToggleSave && (
        <StubButton active={saved} tint="gold" label={saved ? 'Saved' : 'Save'} onPress={onToggleSave}>
          <BookmarkIcon color={saved ? brand.brightOrange : '#ffffff'} fill={saved} />
        </StubButton>
      )}
      {onToggleGoing && (
        <StubButton active={going} tint="green" label={going ? 'Going' : "I'm going"} onPress={onToggleGoing}>
          <CheckIcon color={going ? theme.colors.green : '#ffffff'} />
        </StubButton>
      )}
    </View>
  );

  if (variant === 'compact') {
    return (
      <CardShell
        onTap={onTap}
        style={{
          flexDirection: 'row',
          alignItems: 'stretch',
          backgroundColor: theme.colors.cardBg,
          borderWidth: 1,
          borderColor: theme.colors.cardBorder,
          borderRadius: theme.radii.xl,
          overflow: 'hidden',
          boxShadow: theme.shadows.card,
          ...blockedBorder,
        }}
      >
        {/* Decorative: the lane is stated in words by the CURBSIDE badge, so
            this carries no information of its own. Hidden from assistive tech
            rather than announced as an unlabelled element. */}
        <View
          style={{ width: 5, backgroundColor: stripe }}
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 15, paddingVertical: 13 }}>
          <CategoryBadges categories={cats} />
          {/* THE LINK. Annotated in place, not wrapped: a wrapper adds a
              layout box that breaks numberOfLines={1} truncation in this flex
              column. RN Web's Text takes role and onPress directly. */}
          <Text
            numberOfLines={1}
            {...titleLinkProps(onTap)}
            style={{
              fontFamily: theme.fonts.displayBlack,
              fontWeight: '900',
              fontSize: 16,
              letterSpacing: -0.16,
              color: theme.colors.text,
              marginTop: 9,
            }}
          >
            {event.title}
          </Text>
          <WhenLines startsAt={event.starts_at} endsAt={event.ends_at} hours={event.hours} pickedRange={pickedRange} now={now} />
          {/* Last-resort label for an anonymous curbside post with no venue.
              "Local host", never "verified" — Sparked verifies nobody. */}
          <Text numberOfLines={1} style={[styles.metaLine, { color: theme.colors.textMuted, fontFamily: theme.fonts.bodyMedium }]}>
            {event.venue_name ?? event.organizer_name ?? 'Local host'}
            {showDistance ? distanceSuffix(event.distance_miles, event.location_approximate) : ''}
          </Text>
          {/* Chip row. Host listings replace the consumer RSVP line with two
              count chips, each zero-suppressed independently — a listing with
              no engagement yet says nothing rather than "0". */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 }}>
            {blockedBy != null && <BlockedChip label={blockedBy} onPhoto={false} />}
            <StatusChip going={going} saved={saved} />
            {counts ? (
              <>
                {counts.rsvps > 0 && (
                  <CountChip
                    icon="rsvp"
                    label={`${counts.rsvps} ${counts.rsvps === 1 ? 'RSVP' : 'RSVPs'}`}
                  />
                )}
                {counts.saves > 0 && (
                  <CountChip
                    icon="save"
                    label={`${counts.saves} ${counts.saves === 1 ? 'save' : 'saves'}`}
                  />
                )}
              </>
            ) : (
              // Consumer line: only from GOING_COUNT_MIN up (lib/engagement.tsx).
              typeof event.rsvp_count === 'number' &&
              event.rsvp_count >= GOING_COUNT_MIN && (
                <Text style={{ fontFamily: theme.fonts.bodyMedium, fontSize: 11, color: theme.colors.textFaint }}>
                  {event.rsvp_count} {event.rsvp_count === 1 ? 'RSVP' : 'RSVPs'}
                </Text>
              )
            )}
          </View>
        </View>
        <Perforation />
        <View
          style={{
            width: 78,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            paddingHorizontal: 6,
            paddingVertical: 12,
          }}
        >
          <View style={{ alignItems: 'center' }}>
            <Text
              style={{
                fontFamily: theme.fonts.displayBlack,
                fontWeight: '900',
                fontSize: 22 * cdScale,
                lineHeight: 24,
                color: cd.live ? brand.flameRed : brand.sparkGold,
              }}
            >
              {cd.big}
            </Text>
            <Text
              style={{
                fontFamily: theme.fonts.bodySemiBold,
                fontSize: 8,
                letterSpacing: countdownLabelSpacing(cd.label),
                textTransform: 'uppercase',
                color: theme.colors.textMuted,
                marginTop: 4,
              }}
            >
              {cd.label}
            </Text>
          </View>
          {actionButtons}
        </View>
      </CardShell>
    );
  }

  return (
    <CardShell
      onTap={onTap}
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        backgroundColor: theme.colors.cardBg,
        borderWidth: 1,
        borderColor: theme.colors.cardBorder,
        borderRadius: theme.radii.xl,
        overflow: 'hidden',
        boxShadow: theme.shadows.card,
        // The "stepped back" overflow treatment — see `pastRadiusMi`. Opacity
        // only; the reference's companion `filter: saturate()` has no React
        // Native equivalent.
        opacity: stepped ? 0.82 : 1,
        ...blockedBorder,
      }}
    >
      {/* lane stripe — free community post vs paid listing, ALL variants.
          Decorative; hidden from assistive tech, see the compact variant. */}
      <View
        style={{ width: 5, backgroundColor: stripe }}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no"
      />

      <View style={{ flex: 1, minWidth: 0 }}>
        {/* photo header — gradient placeholder until real uploads (stage 5) */}
        <View style={{ height: 132 }}>
          <Svg width="100%" height="132">
            <Defs>
              <LinearGradient id={`ph-${event.id}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={brand.deepNavy} />
                <Stop offset="1" stopColor={stripe} stopOpacity={0.55} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="132" fill={`url(#ph-${event.id})`} />
          </Svg>
          <View
            style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 5 }}
          >
            <CategoryBadges categories={cats} />
            {/* "+X mi past your radius". OUTLINED AND TINTED, NOT GRADIENT: the
                reference paints this pill with the spark gradient, which this
                repo reserves for ACTIONABLE elements (theme/colors.ts:44-48)
                and which the locked card rule keeps off informational badges
                (see this file's header). It is informational, so it wears the
                informational treatment; its TEXT is what tells it apart from a
                category badge, and no icon library is pulled into this file to
                do a job a "+" already does.

                One decimal, not the reference's Math.round: a card 0.4 mi out
                would round to "+0 mi", and the meta line below already states
                the total to one decimal — the two now agree. */}
            {stepped && (
              <View style={styles.badge}>
                <Text style={[styles.badgeText, { fontSize: 9, letterSpacing: 0.5 }]}>
                  +{(pastRadiusMi as number).toFixed(1)} MI PAST
                </Text>
              </View>
            )}
            {blockedBy != null && <BlockedChip label={blockedBy} onPhoto />}
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
          <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12 }}>
            {/* THE LINK — same treatment as the compact title, same reason. */}
            <Text
              numberOfLines={1}
              {...titleLinkProps(onTap)}
              style={{
                fontFamily: theme.fonts.displayBlack,
                fontWeight: '900',
                fontSize: 17,
                letterSpacing: -0.17,
                color: theme.colors.text,
              }}
            >
              {event.title}
            </Text>
            <WhenLines startsAt={event.starts_at} endsAt={event.ends_at} hours={event.hours} pickedRange={pickedRange} now={now} />
            <Text numberOfLines={1} style={[styles.metaLine, { color: theme.colors.textMuted, fontFamily: theme.fonts.bodyMedium }]}>
              {event.venue_name ?? event.organizer_name ?? 'Local host'}
              {distanceSuffix(event.distance_miles, event.location_approximate)}
            </Text>
            {/* price + quiet social proof — "N going" only from GOING_COUNT_MIN
                up (lib/engagement.tsx) */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <PriceLine cents={event.entry_fee_cents} />
              {typeof event.rsvp_count === 'number' && event.rsvp_count >= GOING_COUNT_MIN && (
                <Text
                  style={{
                    fontFamily: theme.fonts.bodyMedium,
                    fontSize: 11,
                    color: theme.colors.textFaint,
                    marginTop: 5,
                  }}
                >
                  {event.rsvp_count} going
                </Text>
              )}
            </View>
          </View>

          <Perforation />

          {/* right utility column — Montserrat countdown + save/going actions */}
          <View
            style={{
              width: 78,
              alignItems: 'center',
              justifyContent: actionButtons ? 'space-between' : 'center',
              paddingHorizontal: 6,
              paddingVertical: actionButtons ? 12 : 0,
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text
                style={{
                  fontFamily: theme.fonts.displayBlack,
                  fontWeight: '900',
                  fontSize: 24 * cdScale,
                  lineHeight: 26,
                  color: cd.live ? brand.flameRed : brand.sparkGold,
                }}
              >
                {cd.big}
              </Text>
              <Text
                style={{
                  fontFamily: theme.fonts.bodySemiBold,
                  fontSize: 8,
                  letterSpacing: countdownLabelSpacing(cd.label),
                  textTransform: 'uppercase',
                  color: theme.colors.textMuted,
                  marginTop: 4,
                }}
              >
                {cd.label}
              </Text>
            </View>
            {actionButtons}
          </View>
        </View>
      </View>
    </CardShell>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: 'rgba(15,26,48,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(252,163,17,0.30)',
  },
  badgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#FCA311',
  },
  metaLine: { fontSize: 11.5, marginTop: 4 },
  freePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
  },
  notch: { position: 'absolute', width: 14, height: 14, borderRadius: 7, left: -6 },
});
