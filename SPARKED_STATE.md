# SPARKED — Project State & Decision Record
*Handoff document. Captures brand, architecture, proven screens, build habits, and open work.*
*Read this first before working on Sparked.*

---

## WHAT SPARKED IS
A local-events discovery + hosting app. Mobile-first (the rebuild was triggered because the
original code wasn't written mobile-optimized). Two-sided:
- **Consumers** discover events near them, ranked **by distance, not by algorithm.** Core brand
  promise: "by distance, honestly — no feed fatigue, no algorithmic manipulation."
  **AMENDED 2026-09-17 (Arc F) — THE SORT REVERSED; THE PROMISE MOVED.** The rule as locked
  was "ranked by distance, not by algorithm," and the Explore eyebrow said it in those words:
  `Near you · by distance, honestly`. **Explore now orders by `starts_at` ascending.** The
  reason is an observation, not a preference: with the fixtures re-anchored and the radius at
  100 mi, a LIVE event — Downtown Food Truck Round-Up, happening at that moment, 18.3 mi —
  rendered FOURTH, under three events one, three and four days out. A live event buried under
  future ones is a product failure on a discovery feed, and no reading of "honestly" survives
  it. **The hyperlocal promise is not abandoned; it changes from a SORT claim to a FILTER
  claim:** the feed is radius-bounded, we never pad it with far-away filler, and every card
  states its own distance. The eyebrow now reads `Soonest first · nothing from other cities` —
  first half the new sort, second half the surviving promise. The no-algorithm half is intact
  and is what the sort key protects: `starts_at` is an objective, non-engagement field. Ties
  (identical `starts_at`) fall back to the server's distance order through a stable sort —
  the RPC's `order by st_distance` (0031:216) is LOAD-BEARING for that and is not redundant.
  `rsvp_count` was refused as a tiebreak by name: it is an engagement signal, and ranking on
  it through a tiebreak is algorithmic ranking through a door nobody audits. **THIS MAKES
  EXPLORE THE FIRST SURFACE IN THE APP TO ORDER BY SOMETHING OTHER THAN DISTANCE.** The ruling
  previously written for Timeline (OPEN WORK 1.5) now belongs here: a user-visible sort by an
  objective, non-engagement field is not algorithmic re-ranking. Timeline inherits that ruling
  rather than introducing it. The Curbside rule below ("feed stays distance-pure — NO
  re-ranking/balance") is unaffected in substance: it forbids re-ranking Curbside RELATIVE to
  paid rows, and a global time sort treats every tier identically. `docs/ACCESSIBILITY.md`
  Entry 9. Search (`ExploreSearch.tsx`) keeps its own ordering; its overflow band is
  distance-based by nature.
- **Hosts / event coordinators** (the paying customers) create and manage event listings.

Future vision (NOT MVP): advertising for local dining, shopping, and contractors/services.

Builder context: solo founder, newer to development, building in **Claude Design** (proving
screens visually) before handing to **Claude Code / Cursor** (production build). Stack target:
React + Vite frontend; **Supabase** (Postgres + PostGIS, Auth, Storage) backend; deploy to
iOS + Android via Expo/EAS. Read-heavy workload (far more reads than writes).

---

## BRAND SYSTEM (locked)

### Colors
- **Page base navy:** `#14213D`
- **Deep navy** (nav, shadows): `#0f1a30`
- **Card/surface fill:** `rgba(255,255,255,0.04)`; borders `rgba(255,255,255,0.08)`
- **Spark gradient (signature):** `linear-gradient(135deg, #ff5f4e 0%, #ff8c38 50%, #ffca3a 100%)`
  coral → orange → gold.
  **RULE: the spark gradient is reserved for ACTIONABLE elements only** — primary CTAs, host/
  monetization actions, active filter pills, countdowns, logo. Never decorative.
- **Accent stops:** `#ff5f4e` coral (energy/live/alerts), `#ff8c38` orange (eyebrows/icons/hover),
  `#ffca3a` gold (links/stat numbers/countdowns)
- **Green `#4ade80`:** SEMANTIC only — free / going / confirmed states. Not a brand accent, not a
  category color. (Documented so it doesn't cause drift.)
  **THIS RULE STANDS — it is the reason the whole category-colour map was
  rejected in its original form** (see schema lock 6). Note only that "not a
  category color" now describes a category that has no colour at all: the
  thirteen-hue map was retired 2026-08-19 and nothing in the product assigns a
  colour per category. Green's semantic reservation is unaffected and binding.
- **Text:** `#eef0ff` primary, `rgba(238,240,255,0.5)` muted, `rgba(238,240,255,0.25)` hint

### Light mode
Base `#f4f5f8`, cards `#ffffff`. Gradient stays UNCHANGED from dark mode. Wordmark goes flat navy
`#14213D` in light mode (gradient text is dark-mode only).

### Typography
- **Montserrat** (700–900): display, headings, countdowns
- **Inter** (400–600): body, UI

### Logo
**Twin Flames** — two opposing flame strokes (coral base rising, gold tip descending) forming an
implied S. Chosen for scalability, distinctiveness, and accessibility (high contrast, no fine
detail). Component built as `SparkedLogo.tsx` (props: mode dark/light, variant lockup/icon, size).

---

## CARD SYSTEM (locked) — the core of the visual identity

### The ticket stub is the universal event card
ONE `EventStub` component, multiple variants via a `variant` prop:
- **`photo`** — Explore / discovery feed (photo header + price badge overlaid)
- **`compact`** — Saved / logistics (no photo; status chips + countdown)
- **`expanded`** — event detail page (full-width ticket)

Constant across ALL variants:
- ~~**Category stripe** (left edge, color = event category)~~
  **SUPERSEDED 2026-08-19 → LANE stripe.** The left-edge stripe is constant on
  all variants as stated; what it ENCODES changed. It is now the lane — free
  community post (Curbside) vs paid listing (Standard/Plus) — in two near-
  identical hues per mode, not thirteen category colours. Full reasoning at the
  Stripe rule below.
- **Perforated divider** (dashed vertical line)
- **Right utility column** with the Montserrat countdown ("STARTS IN 4h", "IN 2 DAYS")

### Hard rules
- **The perforation is EVENTS-ONLY.** Future sponsored content (dining/shopping/services) uses
  DISTINCT card anatomies with the same tokens — never the perforation — and is always labeled
  "Sponsored." This protects feed trust, which is the whole "no algorithm" pitch.
- **Two badge languages, kept distinct:** *filter pills* (interactive, gradient when active) vs.
  *category badges* (informational, outlined/tinted, NEVER gradient).
- ~~**Stripe color = category.**~~ **SUPERSEDED 2026-08-19 → stripe colour =
  LANE.** See the Stripe rule below for why. **The second half of this line
  survives unchanged and is still binding:** green stripe/chip = semantic
  (free/going), never a lane colour and never a category.

### EventStub price line (LOCKED — resolved over a long debugging thread)
- **The card shows the ATTENDEE ENTRY FEE only — never the host publish fee.**
  The card is the consumer-facing artifact; host economics (publish fee, tier)
  live only in the Review overview + checkout, never on the card. General rule:
  the EventStub displays consumer-facing data only (also applies to the public
  Organizer Profile).
- **Value binding:** card price reads `entryFee` (attendee fee), NOT the derived
  publish `price`. **DECIDED: entry-fee display is ALL-TIER** (customer trust —
  a Standard event charging at the door must not imply "free"). The prototype's
  `isPlus &&` gate
  (`design-reference/ui_kits/mobile-app/AppScreens.jsx:404, :1009`) is a KNOWN
  BUG in frozen reference — production ignores it. Plus differentiates via
  gallery + site map/vendors.
- ~~**Stripe rule (DECIDED):** the card stripe is the CATEGORY COLOR on ALL
  variants.~~ **SUPERSEDED 2026-08-19 — the stripe encodes the LANE, not the
  category.** Two hues per mode instead of thirteen:
  `stripeFree` / `stripePaid` in `theme/colors.ts`, resolved by
  `laneFor(tier_id)` in `theme/categoryColors.ts`.
  **Why the original rule did not survive contact, kept because it is the
  argument against reinstating it:** it was never a complete system — only 9 of
  13 categories ever got a hue, so Wellness, Nightlife, Sports and Tech fell
  through to brand orange and their stripe already carried no category
  information, rendering the same colour as the badge beside it; and the badges
  render flat `#FCA311` regardless of category, so colour was doing half the job
  even where a hue existed. **The decisive reason was accessibility: all ten
  values FAILED WCAG 1.4.11 (3:1 non-text) against `#ffffff` light-mode cards,
  measured 1.67:1 to 2.98:1.** They passed only in dark mode, which is why it
  went unnoticed. Measurements and method in `docs/ACCESSIBILITY.md`.
  **No information was lost** — the category is still conveyed as TEXT in the
  badges, all thirteen labels intact.
  **The lane is never carried by colour alone:** the CURBSIDE badge states it in
  words, curbside is auto-tagged and sorts first (`sort_order` 0), so the
  2-badge cap can never push it into the `+N` overflow.
- **Gradient rule — STILL ABSOLUTE, with one named, expiring exception.**
  Production removes ALL decorative gradients; gradient = actionable only. The
  prototype's gradient STRIPE (photo variant, Event Detail) was undecided drift
  and is gone for good.
  **The exception, knowingly retained in the 2026-08-19 stripe pass:** the photo
  header on the `photo` variant renders a deep-navy → lane-colour gradient
  placeholder (`components/EventStub.tsx`) because **there is no photos table and
  no Supabase Storage bucket yet** — it stands in for a real uploaded image, not
  for decoration. It is now one of two colours rather than thirteen.
  **It dies when real image uploads land**; at that point the gradient rule has
  no exceptions again. Recorded here so the rule and its one carve-out are both
  on the record and neither is discovered as a surprise.
- **Free state:** green semantic pill ("Free" + ticket icon). `#4ade80`
  (light mode: `#16a34a`), never gradient.
- **Paid state:** inline "$N per person" — `$` ICON green `#4ade80`, amount text
  `#eef0ff` at weight 600 (bright, not washed out). Amount text NOT green. One
  `$` only (early bug double-rendered icon + `$` in string). Never gradient.
- **Placement:** in the card body under the location row, in the icon column.
- Shared component: Basics live preview and Review card render the same line.

### CTA hierarchy (locked)
- **Spark gradient** = primary + host/monetization actions everywhere (List an Event, tier
  signups, Publish, I'm Going).
- **Solid white** = consumer-entry actions on LANDING surfaces only (Browse Local Events). Never
  used in-app.
- **Secondary actions** = transparent + `rgba(255,255,255,0.12)` border (e.g. Share event).
- Apply this primary/secondary pattern to ANY screen with stacked actions.

---

## NAVIGATION & ENGAGEMENT SURFACES (LOCKED 2026-07-09)

- **Tab bar = Explore / Saved / Me (top-level).** SUPERSEDES the design
  reference's Me→Saved card placement. (Ruled after the fact — this class of
  user-visible deviation from the reference is stop-and-ask going forward.)
- **Saved screen = UNION of saved OR going.** Unsaving an event the user is
  still Going to never removes it — a commitment outranks a tidied bookmark.
  A card drops off only when NEITHER state holds. Chips render per-state:
  Going (semantic green, full weight) survives unsave; Saved (muted)
  survives un-RSVP.
- **Going gets structural priority, never hiding:** within each Today (was
  "Tonight" until 2026-12-10) / This Weekend / Coming Up group, Going events sort first; saved-only cards
  follow. "All / Going" filter pill row at top (locked pill language,
  gradient when active). All is the DEFAULT — nothing is ever hidden by
  default.
- **Feed photo cards show social proof:** muted "N going" beside the price
  line. A signal, not a shout — never bold, never gradient.
  **AMENDED 2026-11-03 (`9060ec2`) — shown only when N ≥ 10, not N > 0.**
  Below 10 nothing renders in its place. Applies to every ATTENDEE surface
  (feed and search cards, Saved and Organizer compact cards, Event Detail);
  HOST surfaces (Workspace's count chips) stay exact. One constant,
  `GOING_COUNT_MIN` in `lib/engagement.tsx`. See also "Be the first" under
  POLISH BATCH LOCKS (rejected).
- **Card action-button affordance:** bookmark + going buttons show a small
  label chip pre-use — hover on desktop, press on mobile ("Save" /
  "I'm going"; "Saved" / "Going" when active). AMENDED same day: the chip
  gets a small pop (~180ms scale-in, settles fast) on appearance AND on
  every click/tap — chip feedback ONLY; the stamp celebration stays
  reserved for Event Detail. Chips right-anchor to their button (buttons
  sit at the card's clipping edge; center-anchoring cut off wider labels).
  Both buttons render on BOTH variants (Saved is where plans firm up —
  promoting to Going must work there). Going-count is optimistic: it moves
  with the toggle, never waits for a focus change, vanishes entirely below
  10 (amended from "at 0", `9060ec2`).
- **Card tap-through → Event Detail: CONFIRMED WANTED from both Explore and
  Saved** — lands with the Event Detail stage, not before.

### ME HUB LAYOUT (BUILT 2026-07-29)

Signed-in Me, top to bottom — **logo → profile header → workspace slot →
Saved preview card → five settings rows → Sign out.** Signed-out Me is
untouched (still the signup invitation).

- **There is NO settings gear, anywhere. The rows ARE settings.** Deliberate
  divergence from the frozen reference, which routes them through a separate
  `SettingsScreen` behind a gear — one less hop to a five-row list. Rows, in
  locked order: Interests & blocks · Notifications · Privacy · Appearance ·
  Help & feedback. Each is label + chevron on card/surface tokens, no
  gradient, no icon chip (the reference's `LinkRow` is transparent with an
  icon chip and dividers — also deliberately not followed). All five open
  STUBS (title + "Coming soon") at `settings/*`; the real screens are a later
  arc.
- **Workspace slot** — three states, 2 tiles. See the proven-screens table row.
- **Saved preview card** — the workspace card's anatomy applied to the
  consumer side: bookmark chip + "SAVED" eyebrow + chevron, whole card taps to
  the Saved tab. Body is a ticket fragment — **title | perforation |
  Montserrat countdown** — through the shared `Perforation` and
  `eventCountdown`, so it cannot drift from the EventStub.
  - **Shows the next upcoming-OR-LIVE saved event**, from the union of
    saved/going. "Next" = soonest event that hasn't ENDED, so a multi-day
    festival already under way reads NOW/LIVE rather than being skipped for
    something further out. Matches how the Saved tab's Past split treats live
    events.
  - **Empty state forks its destinations** (the copy promised Explore while
    the card delivered Saved): the header still taps to Saved, and the body
    becomes its own link, "Explore events near you →", to Explore. Split
    STRUCTURALLY — the container is a plain View holding two SIBLING
    Pressables, because a nested Pressable behaves differently per platform
    (RN's responder system lets the inner win; on web the DOM click bubbles
    and BOTH fire).
  - Loading holds a muted body — never flashes "nothing coming up" at someone
    who has something coming up. This required a `loaded` flag on the
    engagement provider: an empty saved-set before the first read resolves is
    indistinguishable from "nothing saved".

### SAVED GROUPING — PAST SECTION (LOCKED 2026-07-29)

- **Ended events collapse into a "Past · N" section at the bottom**, chevron
  to expand, **collapse state session-only** (in-memory, nothing persisted —
  reopening Saved starts collapsed). Rows are the same compact EventStub in
  their existing ENDED state, sorted **most-recent-first**. No Going-first
  partition inside Past — that rule surfaces commitments you still have to
  keep, and a finished event has none.
- **The bug it fixes:** `savedBucket` reads `starts_at` against two
  forward-looking windows only, so every past event fell through its default
  `return 'coming'` — a card stamped ENDED sitting under a header promising it
  hadn't happened yet. Measured on real data before the fix: **7 of the 10
  events in "Coming Up" had already ended.**
- **"Ended" derives from `eventCountdown`, the same util the card's chip
  renders from** (locked client-side-time rule), so the section split and the
  chip can never disagree. This also gets live events right for free: started
  but not ended reads LIVE, **not** past, and stays in its upcoming bucket.
- **Subtitle counts UPCOMING only**; Past carries its own count. This forced a
  split of the old single `unionTotal`, which was also gating the filter pills
  and the empty state — without it, a user whose events had all ended would
  lose their pills and be told to go bookmark something while their history
  sat right below.
- **AMENDED 2026-12-10 (stage 4b):** the upcoming buckets read the EFFECTIVE
  instant, not `starts_at`, for every event, and "Tonight" is labelled
  "Today". See DAILY HOURS.



### WORKSPACE SCREEN — THE HOST SURFACE (BUILT 2026-07-30)

Replaces the header-only stub. Top to bottom: **header (back · WORKSPACE
eyebrow · name, carried over from the stub) → ACTIVE + UPCOMING stat tiles →
"+ New event" gradient CTA → published listings → muted destructive delete
row.** Coordinator surface: built mobile-first, structured desktop-worthy
(column widens 560 → 880 past `breakpoints.desktop`, listings go two-across).
Nothing is gated at any width; the full desktop batch still runs once at the end.

- **Listings need NO read RPC.** `events_select_public` (0001) already exposes
  every row of a workspace to its members, and 0011's per-column grants cover
  everything the card renders — so this is a direct `events` select filtered
  `workspace_id = <ws> AND status = 'published'`. **Published only**: drafts and
  `pending_payment` are deliberately absent (drafts management is its own arc).
  `publish_fee_cents` is never selected — the EventStub is consumer-facing data
  only, per the locked price rule.
- **Stats are the Me hub's two numbers, larger** — the same `workspace_stats`
  (0015) `active_listings` / `upcoming_events`, one surface per stat instead of
  two tiles sharing a card. Informational, so no gradient. Both always render,
  zero included.
- **Past section reuses Saved's pattern exactly** — collapsed by default,
  session-only state, most-recent-first, muted header rather than brand orange.
  The ended-test was EXTRACTED to `hasEnded()` in `lib/eventTime.ts` and BOTH
  screens now call it, so there is one definition of "ended" in the app and the
  section header can never disagree with the countdown chip inside it. Live
  events (started, not finished) are not past.
- **Per-event engagement chips: RSVP + Saves, zero-suppressed independently.**
  Rendered through an opt-in `counts` prop on the shared compact EventStub, so
  Saved and Explore are byte-identical to before (no prop ⇒ the old quiet
  "N RSVPs" line). Chips are NEUTRAL outlined, never green or gold — green is
  semantic (going/free) and gold reads as save-ACTIVE, and an engagement tally
  is neither. **Counts must be a server read**: `saves` is own-rows RLS, so a
  client counting saves sees only its own.
- **Delete is genuinely destructive and says so.** Muted row (trash icon,
  danger-tinted border, never gradient) → a confirm dialog stating the three
  consequences plainly: every event including drafts, removed from everyone's
  Saved lists, cannot be undone. Confirm → `delete_workspace` (0017) → back to
  Me, which shows the dashed invitation again. **Custom Modal, NOT
  `Alert.alert`** — multi-button Alert is a no-op on react-native-web.
  Owner-only in the UI as well as the RPC: editors write events, but ending the
  business is not theirs.
  **RECONCILED (2026-07-30):** this is a HARD cascade delete of the events, and
  that is now the deliberate ruling rather than an unreconciled leftover —
  workspace teardown is the business ending, so it sits with account erasure,
  not with per-event soft delete (Architecture Decision 8). It is no longer the
  only delete a host has: **per-event delete / archive / un-archive shipped in
  0019**, so this button is now the whole-business option beside them.
- **Multi-workspace picker: WIRED, DORMANT.** At 2+ the screen shows one row per
  workspace (name + its own Active/Upcoming) before any workspace's content, and
  Back from inside a workspace returns to the picker. At exactly 1 it never
  renders — the single workspace loads directly and a solo host never learns the
  concept exists (architecture lock #3). Picker rows each call `workspace_stats`
  themselves; N calls for N workspaces, acceptable because N is 2–3 by the time
  anyone sees it and the alternative is a schema addition for a dormant path.
- **Empty state** (workspace exists, zero published events): stats, CTA and the
  delete row all stay; only the list goes quiet with "No published events yet."
- **Anonymous curbside posts show the real workspace name here.** 0009's mask is
  a CONSUMER display rule; hiding a host's own listing from them would be a bug,
  not privacy.
- **Focus refresh, never polling** (architecture lock #4) — a host lands here
  straight from publishing and the new listing has to be present.
- Accepted degradation: if the counts RPC fails but the listings read succeeds,
  the rows still render and the RSVP chip falls back to the public
  `events.rsvp_count`; only the save chip is lost.

### EXPLORE DATE WINDOW (LOCKED 2026-09-17)

Shipped in `f204f32` (Arc D, UI only — `components/DateControl.tsx` under
`LocationControl` in the Explore header, "Now through Tomorrow", both ends
editable). The rulings it locked, recorded here as decisions rather than in
OPEN WORK, which is a sequence list. Evidence in `docs/ACCESSIBILITY.md`
Entry 8.

- **The default is not a date range. It is "from `now` through the end of
  tomorrow."** The floor is the current instant, never local midnight, because
  the server's window replaced the client's ENDED filter (017c9c5) and a
  midnight floor would return everything that finished earlier today — the
  "an event that ended at 11am is out by 4pm" rule, re-entering through a
  change that looks unrelated to it. `defaultWindow()` in `(tabs)/index.tsx`
  carries the full argument.
- **A picked start of TODAY keeps the `now` floor. A picked start of any later
  day means local midnight of that day.** This RETIRED the earlier clause "a
  picked start date always means local midnight — someone asking for a past
  Saturday means the whole Saturday". The two rules collided precisely on
  today: midnight on a picked "today" resurrects this morning's ended events,
  the exact regression the default exists to prevent, through the front door.
- **`min` is today on both fields. Past dates are unselectable on Explore.**
  Not a precaution — the past-Saturday case that justified the retired clause
  no longer exists BECAUSE of this, and the conditional floor was otherwise
  keeping alive a rule nothing in the app could exercise. Explore is a
  discovery surface; past events are reachable through Saved → Past and
  Workspace → Past.
- **The end bound is local midnight of the day AFTER the picked end, minus one
  millisecond** — the same half-open `[from, to)` `defaultWindow()` uses,
  because the server predicate is `starts_at <= window_to` and the start of
  the next day would admit an event at exactly 00:00:00.000 outside the range.
  Both bounds resolve in the DEVICE timezone and go over the wire as instants
  (`toISOString()`), which is why 0031 takes `timestamptz` and not `date`.
- **Session-only. Not persisted to `lib/origin.tsx`.** A radius is a
  PREFERENCE (how far someone will travel is stable, so it persists); a date
  range is a QUERY, and a stored "last week" would silently answer a question
  nobody asked on the next launch. Same native caveat as the pills:
  backgrounding does not clear JS state, so "resets each session" means a real
  termination.
- **Reset recomputes `defaultWindow()` FRESH**, so the floor is `now` at reset
  time rather than the mount-time value. This does not conflict with "computed
  once at mount", which forbids re-deriving on every RENDER (a floor creeping
  forward under a paused thumb would refetch for no visible reason); a reset
  is an explicit user action. The header `Reset` segment is the only reset on
  the screen and renders only when a window is picked.
- **NO PRESETS** (Today / This weekend / Next 7 days). If presets ever ship
  they DERIVE from `SavedBucket` in `lib/eventTime.ts`, never from fresh date
  definitions in the header — two definitions of "weekend" in one app is how a
  section header and the chip inside it end up disagreeing.
- **The picker never learns the 3-hour grace exists.** It emits bounds; the
  server owns that predicate. Client copies stay at exactly two
  (`lib/eventTime.ts`, `me.tsx:576`); this arc added zero.
- **The empty state went from two cells to FOUR on ONE element** (Entry 7's
  same-node constraint, extended): A no pills / default window (unchanged,
  offers the widen); B pills / default (unchanged, `Clear filters`); C no
  pills / picked window — `Nothing on Sep 20–22`, `Reset dates`; D pills AND
  picked window — `Nothing on Oct 5 matches your filters`, ONE button `Show
  everything nearby` that clears pills and dates in a single tap, because the
  user cannot know which constraint emptied the feed and making them guess
  hands them an action that may not help. **C and D suppress the radius
  widen** — Entry 7's ruling (a widen cannot fix a filter) extended to a second
  cause, not re-derived.
- **The filter-status live region's children are gated on pills OR a picked
  window**, not pills alone — the node was already unconditional (Entry 7) but
  a window change under no pills was a silent feed change. "of m" appears only
  when pills are lit; with none, n = m and "Showing 5 of 5" reads as a broken
  partition.
- **Layout: DateControl on its own line under LocationControl.** Measured at
  390×844: 44px tall, one line, first card at top 514 / bottom 613 — 231px
  above the fold with a 7-pill row above it. The same-line fallback is dead on
  that measurement: the combined sentence wraps at 390 and recovers nothing.
- **Consumed `DateField` as-is**, which costs a second tap (segment opens the
  panel, the shell opens the grid) and inherits `FieldShell`'s eyebrow at
  2.74:1 — both are `pickers.tsx` work, tracked as one arc in the tracker, and
  neither was patched here by the scope fence.

### SCREEN FOCUS, HEADINGS & CREATE-FORM EXIT (LOCKED 2026-10-14)

Screen-focus arc, `ac14fac`..`243d146`; evidence in `docs/ACCESSIBILITY.md`
Entry 14. Web only — native is unchanged.

- **Focus rules.**
  - Content navigation (a card, row, link or button) → focus the new
    screen's level-1 heading.
  - Tab-bar press → focus STAYS on the tab button.
  - Back (in-app chip, Leave, footer Back/Cancel leaving a screen, Chrome ←)
    → the element that opened the screen, if still live; else the heading.
  - No visible ring on a programmatically focused heading (tabindex -1, never
    a Tab stop). Real controls keep their rings.
  - Same route with new params (event A → event B) = a new screen → heading.
    The screen shows its loading state until its data matches the new id —
    focus never lands on the previous item's heading.
  - Wizard step change (Continue / footer Back between steps) → the new
    step's heading.
  - First load, refresh and cold deep links never move focus.
  - A screen with no heading (`workspace/edit`, by ruling) → its main
    content container.
- **Hidden screens.** **Inactive TAB screens are `inert`** (`ScreenFocus`,
  default) — the tabs navigator leaves them `display:flex` at `z-index:-1`.
  **Stack screens are NOT inert** (`inert={false}` from the root Stack and
  every `TabStack`): react-navigation's web stack already hides a covered
  screen with `display:none` + `aria-hidden` (`NativeStackView.js:88-93`,
  `elements/Screen.js:62`). AMENDED 2026-11-02, `e4d8fac` — previously every
  inactive screen was inert. **Why:** on a Stack pop the revealed screen
  flipped `display`, `aria-hidden` AND `inert` at once and was focused
  immediately, and NVDA's browse-mode buffer went stale — Enter on links did
  nothing until Insert+F5 (or a mouse click) refreshed it. Verified fixed by
  Jas with NVDA; evidence in `docs/ACCESSIBILITY.md` Entry 16.
- **Heading rule.** Exactly one level-1 heading per screen = the most
  prominent visible text at the top of the screen. No invented heading text,
  no visually hidden headings, no visual change from marking one.
- **`(tabs)` `backBehavior = "history"`.** In-app Back returns to the
  previous screen, not Explore. The two-deep limit (Event A → Organizer →
  Event B, second Back reached Explore) is **RESOLVED by per-tab Stacks**
  (`8f4ac39`, see PER-TAB STACKS below): Back now walks the tab's own Stack,
  and `history` only decides where Back goes from a tab's main page.
- **Create forms (event wizard, Curbside form) — the top-left exit is an
  ESCAPE HATCH, not step-back.**
  - One borderless button: mirrored exit icon + the word "leave"; accessible
    name "Leave"; ≥44 tall; pressed fill only. Stepping back is the footer
    button's job.
  - The wizard's step label reads "<STEP NAME> · STEP n OF 5", centred above the
    progress bars (the crumb's type style).
  - Leaving with input confirms: "Leave this event?" / "Leave this post?",
    "What you've entered won't be saved.", buttons "Keep editing" (secondary)
    and "Leave" (muted destructive, never gradient). Nothing entered → leave
    instantly. The footer "Cancel" on Basics confirms too.
  - Five screens keep the SubHeader arrow chip FOR NOW: the create fork,
    `settings/interests` and Curbside's quota screen hold no input (the other
    four `settings/*` screens hold none either, and carry `SettingsStub`'s
    own arrow chip); `workspace/edit`
    (a profile form) and checkout (payment details) DO hold input, and
    whether they get the leave confirmation is OPEN (tracker, "Carried out
    of the screen-focus arc": "workspace/edit and checkout hold input").

### PER-TAB STACKS (LOCKED 2026-10-20)

Per-tab stacks arc, `35db3e9..a1500f3`; focus evidence in
`docs/ACCESSIBILITY.md` Entry 15, library facts in `docs/STACK_FACTS.md`
(entries dated 2026-10-20).

- **Structure — Option 1.** One Stack per tab (Explore, Saved, Me) under
  `(tabs)`, each built by `components/TabStack.tsx`; screens that belong to
  more than one tab are SHARED through expo-router array groups
  (`(explore,saved,me)/`, `(me,explore)/`). Group segments never reach a URL,
  so **public URLs are unchanged** — `/event/<id>`, `/organizer/<id>`,
  `/workspace`, `/create`, `/published`, `/saved`, `/me`, `/settings/<name>`.
- **Tapping a tab ALWAYS opens its main page — `popToTopOnBlur`
  (`066cc59`, 2026-11-01; SUPERSEDES the arc's ruling (b), "a tab reopens
  where it was left").** Screens opened inside a tab are cleared when you
  leave it; the main pages stay mounted and keep their state (Explore's
  filters, scroll, date window). Back inside a tab still walks its trail.
  One option, `(tabs)/_layout.tsx` `screenOptions`. *Why:* Me → Appearance →
  Explore → Me reopening Appearance read as broken.
- **Links open inside the tab you are in.**
  - `event/[id]`, `organizer/[id]` — shared by all three tabs.
  - The create fork and `published` — shared by Me and Explore.
  - Interests & blocks — shared by Me and Explore (Me's row opens it in Me,
    Explore's "Edit blocks" in Explore).
  - Notifications, Privacy, Appearance, Help — Me only. Settings keep the
    tab bar: the chrome rule hides it only where there is unsaved input.
  - Workspace — Me only.
  - Create forms, checkout, auth, `reset-password` and `workspace/edit` stay
    chrome-less in the root Stack.
- **Cold links.** Content (`/event`, `/organizer`) opens in
  EXPLORE with the feed underneath (a cold `/published` goes to Me's main
  page — see POLISH BATCH LOCKS); settings open in ME with Me underneath
  (each tab's `_layout.tsx` declares its `anchor`). **Accepted edge: a cold
  `/settings/interests` opens in Explore** (feed underneath, Back → `/`). The
  shared-route tie falls to config order, where Explore is first; the only
  fix found relied on the router's `isInitial` tie-break, which the library
  source itself marks unfinished (TODO), plus an extra navigator — tried and
  reverted.
- **Jumps to a tab's main page go ONLY through `lib/navigation.ts`** —
  `backOr(to)` for "Back, else land on X" and `useGoToMain()` for "this tab's
  main page, nothing duplicated". Never a raw `replace` / `navigate` to a tab
  root: inside a tab's Stack those push a duplicate main page, and from a
  root-Stack screen they mount a second `(tabs)` navigator.
- **The Me tab's link depends on file order** — `(me)/me.tsx` must sort first
  among the files directly in `(me)/` (`(me)/_layout.tsx` documents why).
- **Deep-link params are cleared from main pages and tab routes** in
  `TabStack` (a cold link otherwise left `/?id=…` on Explore's URL and tab).
- **Chrome ← cold-entry fix (web only).** `ColdEntryHistoryFix` in
  `app/_layout.tsx` dispatches one no-op `replaceParams` after mount so the
  first history entry carries route keys and Chrome ← to it no longer
  rebuilds every screen (expo/expo#50317, #45588). Pinned to expo-router
  57.0.x by a dev-only warning; remove when upstream fixes the first history
  record.

### POLISH BATCH LOCKS (LOCKED 2026-11-03)

Polish batch, `751ebc7..0ef0867`. One entry per ruling.

- **The success screen ("You're live") always opens in ME, once.**
  - Checkout lands it on top of Me's main page in the EXISTING `(tabs)` —
    no second navigator; the wizard and checkout are gone (`5c704d4`,
    `useOpenOnMain` in `lib/navigation.ts`).
  - It shows only right after a publish: checkout grants a one-time,
    in-memory pass (`lib/publishPass.ts`). Any other arrival — Chrome ←/→,
    reload, a typed URL or deep link — goes to Me's main page, replacing
    that history entry, with no flash of the success content (`a032951`).
  - "View your listing" REPLACES it, so Back from the listing lands on Me's
    main page.
- **Going count — see NAVIGATION & ENGAGEMENT SURFACES** (amended in place:
  attendee surfaces only at ≥ 10, hosts exact, `9060ec2`).
- **REJECTED: a "Be the first" placeholder** where the count is hidden. At 0
  it advertises an empty event.
- **Spans of 24 hours or more show two stacked lines** — "Starts Sun, Nov 1 ·
  7:00pm" / "Ends Mon, Nov 30 · 10:00pm" — on cards, Event Detail and the
  wizard's Review "When" row. Shorter spans (overnight included) and no
  `ends_at` are unchanged. One formatter, `eventWhen()` in
  `lib/eventTime.ts` (`7df6164`). *Why:* one stored span read as a one-night
  event.
- **The create fork's crumb reads "Create · Choose a type"** (`0ef0867`;
  was "List an event", which read like a link). The crumb is not a heading;
  the fork's level-1 heading stays "What are you posting?".
- **Socials belong to the ORGANIZER PROFILE only, never to events.** A host
  edits them in `workspace/edit`; the public profile shows them. Events carry
  none (`events.socials` is an orphan column — tracker). Supersedes the event
  half of PRICING's "Socials moved from Plus to STANDARD".

### CONFIRMATION DIALOGS (LOCKED 2026-11-13)

- **One shared surface: `components/dialogSurface.ts`** — `DIALOG_BACKDROP`,
  `dialogCardSurface` (OPAQUE `bgDeep` card, `cardBorder`, elevation) and
  `dialogBodyColor` (the body text colour, never `textMuted` / `textFaint`).
  Used by Workspace's delete-workspace and event-delete dialogs, LeaveConfirm
  and Privacy's Delete account (`2fb7b7a`). *Why:* the event-delete card was
  `cardBg` (4% white in dark mode) — see-through — and dialog body text
  measured 3.74:1 in light mode.
- **Backdrops can't take focus** (`cbf4300`, Privacy `9d5cbdd`): the tap-to-
  close backdrop is a responder `View`, never a `Pressable` — RN-web's focus
  trap would otherwise wrap Tab onto an invisible "Dismiss".
- Custom `Modal`, never `Alert.alert` (a no-op on react-native-web).

---

## CREATE EVENT — CURBSIDE + SHARED FORM PATTERNS (LOCKED 2026-07-15)

- **US-first formatting, ALL user-facing surfaces.** Dates display as
  "Jul 15, 2026" (or MM/DD/YYYY in compact contexts); times as 12-hour
  "h:mm am/pm". NEVER ISO or 24-hour/military in front of the user. Storage
  is unchanged — a single UTC `starts_at`/`ends_at`; formatting is
  display-only (`formatUSDate` / `format12h` in components/pickers.tsx).
- **Typeable time input = THE shared time-entry pattern.** A forgiving text
  field ("1" / "130" / "9:30" / "18" → normalized to h:mm on blur; AM/PM
  chips; unparseable reverts to last-good) + a "Starts h:mm am/pm"
  confirmation line. Built on the Curbside form; the paid wizard's
  When/Where step INHERITS this exact input when built — it SUPERSEDES the
  design-reference's segment-highlight time picker (that pending reference
  fix is closed by this decision). The calendar date picker (month grid,
  gradient-selected day, min=today) is the parallel shared date pattern.
  Both live in `components/pickers.tsx` for reuse.
- **Curbside attribution — minimized display, full internal accountability.**
  NAMED curbside posts show NO ORGANIZER section; attribution folds into the
  ticket info card as "Posted by {first name} · community member" (first
  name = first token of the profile display name). The Curbside form carries
  a "Post without my name" toggle. The row stays fully attributed to the
  workspace/account INTERNALLY; quota, moderation, reports and lawful-request
  paths NEVER change. Implemented via `events.curbside_anonymous` (0009) with
  server-side name-masking in the feed + detail RPCs (an anonymized name never
  leaves the DB).
  **THE API-VISIBLE GAP IS CLOSED FOR anon — RESOLVED 2026-08-16 by the
  Curbside anonymity arc (migrations 0028 + 0029).** This paragraph read
  "DISPLAY ONLY" and carried a SCHEDULED limit until then, and the limit was
  real: `events.workspace_id` held an anon SELECT grant, so
  `/rest/v1/events?select=workspace_id,curbside_anonymous` joined to
  `workspaces(name)` resolved an anonymous poster to their organizer name in one
  request. The toggle was true in the UI and false over the REST API. 0029
  revoked the grant; 0028 was the conversion that made revoking it survivable.
  Verified live — that query, both embed directions, and the full
  deanonymization request all return 42501, while a control select without the
  column still returns rows.
  **THE TOGGLE COPY NEEDED NO EDIT, recorded explicitly so nobody later hunts
  for a change that was never made.** "Post without my name" and "Your post will
  show 'Local host' instead of your name" were always accurate about DISPLAY;
  what was missing sat behind them, at the API layer. Closing that made the
  existing words true at every layer rather than requiring different words. The
  tracker item reading "copy ships in THIS arc" was a SEQUENCING GUARD — it
  existed to stop a claim shipping AHEAD of the fix that would back it — not a
  rewrite request.
  **STILL OPEN, deliberately: `authenticated` retains SELECT on
  `events.workspace_id`.** An anonymous post is protected against anyone holding
  the anon key and remains correlatable by anyone holding an account, and
  accounts are free. Named as its own tracked item in
  SPARKED_CODE_STAGE_TRACKER.md rather than folded away here, with the four call
  sites that have to move first.
- **Anonymous Curbside identity = "Local host" — DECIDED 2026-07-29,
  supersedes "verified neighbor" entirely.** An anonymous post renders the
  STANDARD Organizer section (eyebrow + avatar chip + name) reading
  **"Local host"**, with a neutral non-gradient chip and NO tap-through —
  there is no profile behind it. Cards fall back to "Local host" on the venue
  line for the same reason.
  **Why the old copy had to go: we verify nothing.** "Verified neighbor"
  asserted a check Sparked does not perform, on the app's most-seen surface.
  That is a consumer-representation risk that sits OUTSIDE Section 230 — 230
  shields us from liability for what users post, not for claims *we* make
  about them in our own UI. The toggle's helper copy states the trade plainly:
  "Your post will show 'Local host' instead of your name. It stays tied to
  your account — you keep full access to this listing."
  **Standing rule: no "verified" language anywhere in the product** until
  something is actually verified.
- **Paid events keep the full ORGANIZER block** (name, avatar, tap-through —
  **LANDED 2026-08-02**, the block links to `/organizer/[workspace_id]`) — the
  minimized attribution model is Curbside-ONLY. The tap is gated on
  `workspace_id` being non-null, which 0023 nulls for an anonymous poster, so
  an anonymous Curbside post has no link and no profile to reach.
- **Curbside time fields mirror events (LOCKED 2026-11-13, Jas; `c385f8c`).**
  The optional start-time toggle is gone; Curbside uses the paid form's
  "Time · start → end" block (START / END, defaults 7:00 PM – 10:00 PM, the
  same end-after-start rule and error). ~~**Multi-day = one continuous span**,
  start time on the first day to end time on the last — as on paid events.~~
  **AMENDED 2026-12-10 — multi-day is now DAILY HOURS by default, on paid
  events and Curbside alike; see DAILY HOURS below.** No all-day posts.
  Supersedes the "Starts h:mm am/pm" confirmation line above for Curbside.
- **The free-post sentence shows on Curbside deletes only** (`58aa7dd`):
  "Deleting this won't give back your free Curbside post." Standard / Plus
  event deletes carry no credit sentence.
- **Curbside address geocoding = Nominatim** (OpenStreetMap, no key, plain
  fetch) for dev/MVP. Swap to a paid geocoder at scale — tracked. Shared by
  both create flows via `lib/geocode.ts` — ONE geocode interface. **Both
  flows CONFIRM the address since 2026-11-06** — see ADDRESS CONFIRMATION
  below.

### DAILY HOURS (LOCKED 2026-11-24 → 2026-12-10)

**The arc:** 0039 (`6edddd0`, evidence `a2dad12`) → stage 3 create forms
(`76d1dcd`) → stage 4a display (`7fb6d72`) → QA roll-forward script
(`bc075dc`) → stage 4b ordering (`c3f619b`).

**AMENDS the 2026-11-13 continuous-span lock** (Curbside time fields, above):
- **Daily hours (`events.hours`) are the multi-day DEFAULT.** A jsonb array of
  `{opens_at, closes_at}` windows, one per open day, ISO with an offset.
  **NULL = open the whole span** ("Open the whole time"). Never `[]`.
  Single-day events and ranges over 31 days send NULL.
- **`starts_at` = the first opening, `ends_at` = the last closing, exactly.**
  0039's `events_validate_hours` trigger enforces it (`hours_span_mismatch`),
  along with order, overlap, sorting, ≤24h per window and ≤31 windows. So
  every existing reader of `starts_at` / `ends_at` (the ended test, the 72h
  Curbside cap, pricing days) keeps working unchanged.
- Middle days can be Closed; the first and last day cannot (they ARE
  `starts_at` / `ends_at`).
- The feed RPC admits an event with hours only if one of its OPEN windows
  overlaps the requested range, so a range covering only closed days returns
  nothing.

**Stage 4a — display (`7fb6d72`):**
- **Card line 2:** "Daily 8:00am–2:00pm" when every day matches, otherwise
  "Hours vary"; closed days are named after either form ("· Sat closed").
  Line 1 is the date range. No card height change.
- **Status wording** (`lib/eventTime.ts` `eventStatus`; NULL hours =
  `eventCountdown` exactly). Inside any window: **NOW / UNTIL 4PM**. Next
  opening today: **8AM / OPENS TODAY**. Next opening another day:
  **SUN / OPENS 8AM**. Before the first opening and after the last closing it
  is the normal countdown (STARTS IN / ENDED). Event Detail's words: "Open now ·
  until 4:00pm", "Opens today 8:00am", "Closed now · opens Sun 8:00am" (today
  had a window), "Closed today · opens …" (it did not). Ruled by Jas: keep
  "Closed now" after today's close, and keep STARTS IN before the first
  opening.
- **Event Detail HOURS section** (before LOCATION): one row per calendar day,
  an outlined **Today** pill on today's row, closed days in muted "Closed",
  and **"(noon)" / "(midnight)"** on any 12:xx time (everywhere times are
  shown, create forms included).
- **Bug fixed alongside:** card countdowns were FROZEN by React Compiler — a
  discarded tick state re-rendered but reused the memoized countdown, so a
  card never updated until remounted. Fixed with `lib/useMinuteNow.ts`, which
  passes `now` into the status; applied to EventStub, Event Detail and Me.

**Stage 4b — ordering (`c3f619b`):**
- **One effective instant for Explore's sort AND its Timeline headers**
  (`feedInstant`, stored on the row as `feed_at`, so the two cannot disagree).
  No hours: `starts_at`, unchanged. Live: the window it is in, or its next
  opening. A future picked range: that range's own first opening.
- **Picked future day:** a daily-hours card's line 2 becomes that range's first
  open day — "Sun, Dec 13 · 8:00am–1:00pm". The right column stays LIVE status.
  With no date picked, line 2 is unchanged.
- **Past-midnight windows:** a picked day's OWN opening beats a window carried
  over from the night before (Saturday 7pm beats Friday 7pm–2am). The
  carry-over decides only when nothing opens inside the range.
- **Saved buckets ALL events (with or without hours) by the effective
  instant**: happening now → Today; between windows → its next opening's
  bucket; not started → `starts_at`. Fixes events that started on an earlier
  day falling into Coming Up. **The "Tonight" bucket is renamed "Today"**
  (label only; the key is unchanged). In-bucket order follows the same
  instant, Going-first kept.
- **Me "Next up" card** fetches 50 rows (was 5) and picks by the same
  effective instant. Known gap, tracked: it re-picks only when saves change.

### QA TEST DATA (LOCKED 2026-12-10)

- **Claude Code may publish real test events — only at the QA address
  `18680 S Nogales Hwy`**, and **never using Jas's main account's free
  Curbside post**. Also a standing rule in `CLAUDE.md`.
- **Jas's own pass is the second QA**, after Claude Code's.
- **QA events stay until launch.** They are rolled forward with
  `scripts/qa-roll-forward.sql` (hand-run in Supabase Dashboard → SQL Editor,
  dev only), not recreated.
- **Ending an arc with `scripts/qa-cleanup.sql` is RETIRED.** Test data goes
  in one pre-launch cleanup instead (tracker).

### ADDRESS CONFIRMATION (LOCKED 2026-11-06)

Address confirmation arc: migration 0035 (`790fa6b`, evidence `27311d0`), the
event wizard (`3fcb1bc`), the Curbside form (`bcdf103`). One shared component,
`components/AddressConfirm.tsx`; a11y in `docs/ACCESSIBILITY.md` Entry 17.

- **Find → pick a match.** The host types the address and taps Find; every
  match is listed with its full address. Nothing is chosen for them.
  **Continue (wizard "When & Where") / "Post it" (Curbside) stay blocked
  until the address is confirmed**, exactly or approximately. **Editing the
  text clears the confirmation.** The confirmed point is what's stored — no
  second geocode at checkout or post.
- **No autocomplete** — one request per Find tap, double-tap guarded
  (Nominatim's usage policy; enforcement is an IP ban on the app).
- **US-only** (`countrycodes=us`), **biased toward the host's Explore origin**
  (a ~50 mi viewbox, `bounded=0` — it ranks nearby matches first and excludes
  nothing).
- **Distance cue on every match: "N mi from <origin> (your Explore
  location)".**
- **Wording: "Pinned to this address"** when the match has a house number;
  otherwise **"near"** ("Near: …", "Pinned near this address").
- **The host's typed text is ALWAYS the display address**, stored exactly as
  typed. Only the point comes from the geocoder.
- **The old silent `geocode()` (one point, `limit=1`, no confirmation) is
  REMOVED** (`bcdf103`) — the function that published "123 Rainbow Road" 632
  miles away on 2026-07-21.
- **Bypass — "Confirm address anyway."** Under the matches and on no match:
  "Which town or zip is it near?" → pick a **US** town or zip → the event is
  pinned to that town's centre and stored with
  **`events.location_approximate = true`** (0035). Event Detail then reads
  **"N mi (approximate)"** in the ticket's info row, with a note under the
  address in Location: "This address isn't on our map yet, so it's pinned to
  the nearest town. Distance is measured from the town's center."
- **Cards — "(approx.)" after the distance, ONLY where a card shows a
  distance** (`da300a3`, on 0036). The location line reads e.g. "Sparked ·
  0.0 mi (approx.)", in the line's own muted style — no icon, no colour.
  That is the Explore feed (photo and timeline cards) and Explore search.
  **Saved and organizer-profile cards show no distance** (neither surface has
  an origin), **so they show no suffix** — Jas's ruling, 2026-11-09: a bare
  "(approx.)" would qualify nothing. Their reads carry the flag anyway.
  Workspace (host listings) does not read it.
- **Explore's place picker is unchanged** — it keeps its own ruling (no
  country filter). The create flows' town search is US-only by an explicit
  `usOnly` option on `geocodePlaces`.
- **Curbside free-tier rules — CHANGED 2026-07-29 (migration 0016).
  ONE free post per rolling 100-day window, spanning up to THREE consecutive
  days.** Supersedes "3 free single-day posts per 100 days" everywhere in this
  document. The WINDOW is still computed on demand, never a stored integer —
  what time changes cannot be a counter — but **what gets counted changed on
  2026-07-30: an immutable consumption LEDGER keyed on `user_id`, not live
  `events` rows keyed on `workspace_id`.** 0008/0016 counted `events` in the
  window, so deleting the post refunded the quota and deleting the WORKSPACE
  refunded it again; **migration 0018 replaced that** with
  `public.curbside_quota_ledger` and dropped the workspace-keyed functions
  outright. Ruling in Architecture Decision 8. At 1, the mini form renders the
  CONVERSION screen ("You've used your free post — Standard is $5"), an
  invitation, not an error.
  **Two triggers, deliberately not one:**
  - `events_curbside_consume` — AFTER **INSERT OR UPDATE** (0018; replaced
    0008's BEFORE-INSERT `events_curbside_quota`). It both checks and records,
    in that order, in one place. AFTER because the ledger's FK needs the event
    row to exist, and because in a multi-row insert every BEFORE fires before
    any AFTER — split across the two, a batch of curbside rows would all see an
    empty ledger and all pass. **`OR UPDATE` is new and closes
    draft-promotion**: `status` sits in the authenticated UPDATE grant (0011),
    so insert-as-draft → update-to-published used to consume nothing at all.
    0016's reason for skipping UPDATE — that the row being edited would count
    itself — is dissolved by the ledger: consumption is identified per EVENT, so
    an edit short-circuits on its own existing ledger row.
  - `events_curbside_span` — BEFORE **INSERT OR UPDATE**, because `starts_at`
    and `ends_at` both sit in the authenticated UPDATE column grant (0011).
    Insert-only would be trivially bypassed: post one compliant day, then
    widen it to a fortnight. Untouched by 0018.
  The mini form's date field is now Start + optional End, the End picker
  capped at start + 2 days (`max` prop on the shared `DateField`), so the
  picker cannot offer a span the server rejects. Copy: "Up to 3 consecutive
  days — perfect for a weekend sale."
- **Curbside "free items" flag — DECIDED 2026-08-03, build next.** A boolean on
  Curbside posts for "does this post include free items": a toggle on the mini
  form, a chip on the card. The use case is the lane's literal namesake —
  someone leaving things at the curb for whoever wants them — and right now
  there is no way to say so, which is the one thing a passer-by most needs to
  know before deciding to drive over.
  - ⚠️ **NAMING COLLISION RULE (LOCKED): two meanings of "free" must never share
    a treatment.** The green "Free" pill on event cards already means FREE
    ENTRY (`entry_fee_cents = 0`) and is semantic green, reserved for
    free/going/confirmed. The items flag is a different claim about different
    things, so it gets **distinct copy and distinct placement**: it reads
    **"Free items"**, never bare "Free", and it does not reuse the entry-fee
    pill's position or its green. Entry-fee "Free" is unchanged.
    A curbside yard sale can perfectly well charge nothing to attend AND put
    some things out for free — both chips can appear on one card, which is
    exactly why they cannot look alike.
- **"End early" on a Curbside post is CANCEL — NOT a fourth verb (LOCKED
  2026-08-03).** "The items are gone" / "we packed up early" is the first real
  implementation of the already-locked Cancel: greyed card, stamp, and a
  notification to everyone who saved or RSVP'd. The COPY is Curbside-specific
  ("Items are gone" reads better than "Cancelled" for a giveaway); the
  MECHANISM is the shared one.
  **The three-verb model stands — Cancel / Archive / Delete (Architecture
  Decision 8). Do not add a fourth.** The pull toward one is real, because
  "ended early" feels different from "cancelled" — but it is the same event:
  it was going to be there, it isn't, and the people who planned around it need
  telling. A fourth verb would mean a fourth set of read-path rules, and the
  read paths are the part of this system that has already proved hardest to
  keep straight.
- **ACCEPTED at MVP: the span cap is a 72-HOUR DURATION, not a calendar-day
  count.** A trigger has no client timezone with which to bucket `timestamptz`
  into local dates — the same limitation that made `publish_paid_event` take
  an explicit `tz` argument for its duration band; the server's own zone would
  be wrong for the host. Consequence, stated plainly: a hand-crafted request
  could touch FOUR calendar days while staying under 72 hours (e.g. Fri 23:00
  → Mon 22:00). **The mini form cannot produce this** — its widest legal post
  is 00:00 day 1 → 23:59:59 day 3 = 71:59:59. The cap's purpose is to keep
  week-long listings off the free lane, and a hard 72-hour ceiling does that.
  Fix if it ever matters: pass the client tz through the insert path (RPC
  instead of a bare insert) and bucket local dates there.

### Paid wizard (tier + checkout + publish built 2026-07-16; LOCKED rulings)

- **The wizard is FIVE steps: Basics → When/Where → Tier → Details → Review**
  → mock checkout. Tier is its own step (ruled 2026-07-16), NOT a field
  inside Details as the frozen reference has it. Every earlier "4-step
  wizard" note in this document is superseded by this line.
  **Tier's position is LOAD-BEARING (session-3 QA fix, same day):** it sits
  between When/Where and Details because its band price needs the dates
  behind it AND Details' photo cap needs the tier ahead of it. With Tier
  after Details, a host picked photos under Standard's cap of 3, upgraded
  to Plus, and was never shown the 7 slots they just bought.
- **Tier step shows ONE clean total per tier** for the draft's actual band
  ("4-day event · $12"). Per-day math appears nowhere.
- **Standard↔Plus preserves everything, by construction:** all wizard state
  lives in the parent and `selectTier` writes ONLY `tier` — no field can be
  lost because nothing else is touched. Photo cap tracks the tier live
  (Standard 3 / Plus 10).
- **Plus→Standard over cap: the switch is REFUSED, never a silent drop.**
  The intent is remembered, a trim panel opens inline, and the switch
  completes by itself the moment the host is under cap. "Never mind — stay
  on Plus" backs out with all photos intact.
- **Plus does NOT advertise "paid entry"** (ruled 2026-07-16). Entry-fee
  display is ALL-TIER and `tiers.allows_paid_entry_display` is seeded true
  for every tier, so selling it as a Plus unlock would advertise something
  Standard already does. Plus sells the 10-photo gallery + site map/vendor
  pins; socials sit at Standard. The reference's Plus bullet is dropped.
- **Publish fee is priced SERVER-SIDE (migration 0010, applied).** The
  client may not write `publish_fee_cents` at all — a guard trigger rejects
  it — and `publish_paid_event(event_id, tz)` re-derives the band, re-reads
  `tier_prices`, stamps the fee, and flips status to published. The price on
  screen is display-only. DECIDED 2026-07-16 over the full `orders` table:
  pricing authority now, payment rails with real Stripe at stage 6.
  **Not yet guarded (deliberate, 0004's job):** clients can still set
  `status='published'` directly on a paid tier; the RPC is the app's only
  publish path, not the DB's.
- **Duration band is computed on the HOST'S WALL CLOCK, not UTC** — the
  client passes its IANA zone to the RPC. A 7pm Fri → 10am Mon event spans 4
  local days but only 3 UTC days, which would underprice it a whole band.
  Flagged tradeoff: tz is client-supplied (a locale input, not a fee input —
  worst case shifts the band one day at a boundary). Revisit at stage 6.
- **Checkout = mock.** Stripe-style screen (Apple Pay / Google Pay / Link /
  Card, approximated marks), "Pay to publish · $X", 1.4s settle, no charge.
  Real SDK buttons + payment intents = stage 6 tracker item.
- **Address is REQUIRED to publish a paid event** (the reference allows
  venue-name-only). It's what geocodes, and without coordinates the event
  can never appear on a distance-ranked feed.
- **Event Detail is now `components/EventDetailView.tsx`**; the route
  (`app/event/[id].tsx`) is a data loader over it. The wizard's "Preview
  full listing" renders THAT component in `preview` mode — same pixels,
  every consumer action inert, persistent PREVIEW bar. Preview drift is
  structurally impossible.
- **Event Detail renders its description through `MarkdownText`** (shared
  with Review) — landed with publish, since published events now carry
  markdown.

### CREATE EVENT — ARC COMPLETE (2026-07-23)

The whole creation path is built and walked end to end. What exists, in the
order a host meets it:

1. **Entry fork** — "What are you posting?" → Curbside (free) or Event (paid).
2. **Curbside mini-form + quota** — auto-tagged; **1 free post per rolling
   100 days, up to 3 consecutive days** (**0016**, superseding 0008's
   3-single-day rule), block-at-quota renders the CONVERSION screen. The count
   reads a user-keyed immutable consumption ledger (**0018**), not live event
   rows — Architecture Decision 8. Display-only anonymity via `curbside_anonymous`
   (**0009**) with RPC name-masking; anonymous posts read **"Local host"**.
3. **5-step paid wizard** — Basics → When/Where → **Tier** → Details → Review.
   All state parent-owned, so back-nav and tier switches never lose a field.
4. **Tier + band pricing** — ONE clean total per tier for the draft's band,
   read from `tier_prices`; per-day math exists nowhere.
5. **Server-priced publish fee** (**0010**, SCHEMA_PLAN §7.2) — the client may
   not write `publish_fee_cents` (guard trigger); `publish_paid_event` re-reads
   `tier_prices` and stamps it. Fee is host-only: per-column grants (**0011**)
   exclude it from every consumer read, member-scoped reader on the
   `app`-definer/`public`-invoker convention (**0012**).
6. **Mock checkout → publish** — Stripe-style screen, 1.4s settle, no charge;
   real Stripe is stage 6.
7. **Plus site map + vendor pins + directory** (**0013**) — placeholder map
   image, event-owned vendor rows with relative 0..1 pins, read-only directory
   beneath the map on every consumer surface.

**Still open for this area (all tracked, none blocking):** real Stripe, real
image uploads, WYSIWYG description editor, ~~geocode confirmation~~ (DONE
2026-11-06 — ADDRESS CONFIRMATION above), published events in Workspace. (Wizard exit affordance: done, `f8ab34c` + `b917475`.)

### Workspace creation happens at PUBLISH, not at entry (LOCKED 2026-07-29)

- **Becoming a host is earned by publishing.** Opening the create flow creates
  nothing. Previously `getOrCreateWorkspace()` fired from three places —
  including the Me hub invitation tap, which *discarded the returned id
  entirely* — so anyone who tapped "Create your first event" and backed out
  owned an empty workspace and stared at a 0/0 stats card forever.
- **The two publish-time call sites:**
  - **Curbside** — inside `post()`, immediately before the event insert.
  - **Paid wizard** — top of `toCheckout()`, the Review CTA
    "Continue to payment", immediately before the draft insert.
  Both are `workspaceId ?? await getOrCreateWorkspace(...)`, sequential with
  the insert in the same action. Existing hosts are unaffected:
  `getOrCreateWorkspace` fetches first and returns early, so it is a no-op
  beyond one read.
- **Why the wizard lands at the Review CTA and not at checkout success:**
  the event row is written at `toCheckout()` as `status='pending_payment'`;
  the checkout screen only calls `publish_paid_event` on a row that already
  exists. `workspace_id` is set once at insert and is immutable (0011
  withholds it from the UPDATE grant), so this is the LAST moment it can be
  decided without restructuring the publish pipeline.
- **Residual, accepted:** a host who completes all five steps, taps
  "Continue to payment", then abandons checkout still becomes a host with a
  0/0 card — `workspace_stats` counts only `status='published'`, so the
  `pending_payment` draft doesn't register. Far narrower than the old
  entry-time leak (it costs a full wizard of intent), and closing it needs the
  deferred-insert rework tracked separately.
- **Nothing mid-flow needs the workspace to exist**, verified when this moved:
  the Curbside quota needs the COUNT (no workspace ⇒ provably zero posts), and
  the wizard preview needs the NAME (a workspace is named from the profile
  display name at creation, so a not-yet-host sees the identical string). Both
  entry-time reads are now fetch-only `getOwnWorkspaceId()`.
- **Failure state, accepted at MVP:** if the event insert fails after the
  workspace is created, the user owns an empty workspace and sees the 0/0
  card. Nothing rolls back; their next publish reuses that same workspace. No
  cleanup built.

### Paid wizard (structure built 2026-07-16; LOCKED rulings)

- **Live preview rail: collapsed by default on steps 1–3** (Basics,
  When/Where, Details) — it's a reassurance, not the main event there. The
  preview **earns full presence at Review**, rendered as the real EventStub.
- **Description markdown display rule.** Literal `**markers**` stay in the
  Basics input (markdown is saved as typed), but a labelled **Preview** now
  renders live UNDER the field (shipped 2026-07-22) through the SAME
  `MarkdownText` as Review and the live listing — so the host sees the
  formatted outcome, and preview cannot drift from what publishes. This
  supersedes the earlier "no live rendering" note. A true WYSIWYG editor that
  removes the markers entirely is the tracked follow-up.
  **Review MUST render the description FORMATTED** — Review is a "what
  buyers see" surface and raw asterisks break it. Shared renderer:
  `components/MarkdownText.tsx` (the locked subset only — **bold**,
  *italic*, "- " bullets; anything else renders literal, no HTML).
  **Pairing is BALANCE-AWARE with CommonMark flanking rules** (fixed
  2026-07-17): a delimiter opens a run only when a same-width delimiter
  closes it, an opener may not be followed by whitespace, a closer may not
  be preceded by one. The original regex paired greedily, so a stray `**`
  stole the next marker and formatted the span between it — "note: ** real
  text **bold** here" bolded " real text " and destroyed the host's real
  run, on live Event Detail as much as on Review. Tested invariant: real
  content is never dropped or invented, and markers only ever disappear in
  balanced pairs. The Basics toolbar additionally refuses to insert a
  marker adjacent to an existing one, so it cannot author that soup.
- **Review gains a "Preview full listing" action (BUILD NEXT SESSION).**
  Renders the DRAFT through the real Event Detail component in a preview
  mode — formatted description, photos, fee line — with NO live actions
  (no RSVP/save/share firing) and a clear PREVIEW marker. Rationale:
  coordinators must see BOTH consumer surfaces — the card (EventStub) and
  the full detail page — before they pay. Reuses the real component, never
  a lookalike, so preview drift is impossible.
- **Date range = two independently-controlled fields** (the control that
  failed 3× in Design): Start bumps End when it passes it; End takes
  `min=Start`, so earlier days render disabled and inert.
- **Wizard step content:** description lives on **Basics** (not the
  reference's Details), entry fee on **Details**. Deliberate divergence
  from the frozen reference's split, ruled 2026-07-16.

### Site map & vendors + create-flow chrome (LOCKED 2026-07-23)

- **Site-map section visibility = `tier = plus` AND `>= 1 vendor`.** The map
  IMAGE is an ephemeral placeholder (same pattern as photos — real uploads are
  stage 5), so only the vendor rows persist; an empty map has no pins worth
  showing. **REQUIREMENT ON THE UPLOADS ARC (added 2026-09-22):** today ONE
  gate controls both the map surface and the vendor directory
  (`components/EventDetailView.tsx:504` — `tier_id === 'plus'` AND
  `vendors.length > 0`, ruling 2026-07-23). When a site-map image becomes
  representable, **split it: the map surface renders only if an image exists,
  the directory only if vendors exist, and the heading adapts to whichever is
  present.** A Plus host who uploads no map sees no map surface — not an empty
  one. Mirrored on the tracker's "Real image uploads" item. Standard events show the section
  NOWHERE, and the wizard shows no in-form upsell — the tier card is the only
  pitch.
- **Vendors are EVENT-OWNED data, never accounts.** Name + type + a pin as
  RELATIVE 0..1 coords on the image (never geography — it's a diagram, not a
  location map). Custom vendor types title-case on save and dedupe
  case-insensitively against the seed list plus types already on the event.
  Plurality ("Drink" vs "Drinks") is deliberately NOT collapsed — tracked.
- **Vendor directory (read-only surfaces): peek at 5 + "Show all (N)"**, with
  ONE shared bidirectional selection — tapping a row highlights its pin,
  tapping a pin highlights its row. Selected pin takes a gold `#ffca3a` ring +
  a 2-cycle settling breath (never a loop), unselected pins dim, selected row
  takes a matching border; reduced motion applies end-states instantly. The
  pin callout is NAME ONLY and collision-aware so it never covers another pin.
  All of it renders through the shared `components/SiteMap.tsx`, which the
  Event Detail, the full-listing preview, AND the Review map toggle all use —
  drift is structurally impossible. The wizard's Details step uses the SAME
  component in interactive mode (tap-to-place) and shows no directory, because
  that step has its own editing list.
- **"Better on desktop" banner shows only below `breakpoints.desktop` (1024).**
  Nothing is gated at any width — the section stays fully usable on mobile.
- **Tab bar: hidden through the wizard AND checkout, RESTORED at the success
  screen and everywhere after.** The create flow is a deliberate chrome-less
  focus mode; the moment the listing goes live the host is back in the app. It
  is implemented by making "You're live" an `href: null` route INSIDE the
  `(tabs)` group, so the tab bar returns structurally rather than being
  redrawn. ~~Checkout `router.replace()`s there on success~~ — SUPERSEDED
  2026-11-03: checkout opens it in Me over Me's main page, once (POLISH BATCH
  LOCKS); the finished create stack is still dropped from under Back.
- **AMENDED 2026-07-30 — the ENTRY FORK keeps the tab bar; only the forms hide
  it.** The rule is not "the create flow is chrome-less," it is **chrome-less
  once there is input to lose.** The fork ("What are you posting?") is a
  BROWSING decision — nothing has been typed, and a host who opened it by
  mistake should be able to leave the way they arrived rather than hunting for
  Back. The Curbside mini form and every wizard step hide the tab bar, because
  there a stray tab tap costs unsaved input. **Implementation delta:**
  `create/index.tsx` sits in the root Stack today, outside `(tabs)`, so it
  currently hides the bar — this decision is recorded ahead of the code, and
  the change is tracked.

---

## ARCHITECTURE DECISIONS (locked — protect these)

### 1. Workspace-owns-events data model (THE most important decision)
- A **`user`** is a person (login).
- A **`workspace`** (organizer) is the thing that OWNS events — separate from the user.
- A **`membership`** table links users → workspaces with a **`role`** (owner/editor/viewer).
- **Events belong to a WORKSPACE, not directly to a user.**
- At MVP: every host workspace has exactly ONE membership (the owner). The UI shows none of this
  complexity — it feels like "one account."
- **Why:** makes teams, task assignment, and **account handoff (selling a business)** additive
  later with NO migration. Selling a business = swap membership rows; the workspace and its events
  persist. If events belonged to a *user*, all of that would require painful migration.
- This is a **Claude Code / schema / CLAUDE.md decision.** Lock it at build time.

### 2. Anonymous browse / progressive signup
- Browse WITHOUT an account (Explore, event detail, share links all open to guests).
- **Gated behind an account:** saving events, persisting filters/preferences, creating events.
- Logged-out "Me" = a signup invitation, NOT an empty profile shell. (This is the single best
  conversion moment.)

### 3. Personal ↔ Host = two levels, both progressive disclosure
- **Me hub** = personal/discovery identity (Saved, profile). **Workspace** = host identity
  (listings, RSVPs, reach). The "toggle" is just the existing Me→Workspace tap — no separate
  top-level switch needed.
- **Multi-workspace:** a host with 2+ workspaces taps Workspace → sees a PICKER (one row per
  business, isolated stats). Inside a workspace, a header switcher chip hops between them. A solo
  host (every MVP user) NEVER sees any multi-business UI — it appears only when earned.
- Full multi-workspace richness + teams = **desktop-first roadmap.**

### 4. Time is derived client-side (cost + correctness)
- Countdowns, "NOW" badges, Tonight/Weekend grouping are computed ON-DEVICE from a single
  immutable `starts_at` timestamp. Zero backend cost. **Since 0039 also from
  `events.hours`, still on-device** — the bucket is "Today" and its instant is
  the effective one (DAILY HOURS, 2026-12-10).
- **NEVER poll or subscribe to keep time displays current.** Refetch only on pull-to-refresh,
  screen focus, or cache expiry.
- Supabase Realtime is NOT used in MVP. RSVP counts refresh on screen focus.
- Store UTC (`timestamptz`), render device-local.

### 5. Responsive strategy (per-surface, not uniform)
- **Discovery surfaces** (Explore, detail, Saved, finder, radius overflow): mobile-first;
  desktop = responsive-clean (centered ~560px max-width column, don't stretch cards). Consumers
  are on phones.
- **Coordinator surfaces** (Create Event, Workspace, Pricing, organizer view): desktop-WORTHY —
  real multi-column layouts. Paying customers work at desks.
- Build mobile first, tag each screen's desktop decision as you go, run ONE responsive batch at
  the end. (Claude Code/Design preview only has a mobile toggle; verify desktop by resizing a
  real browser.)
- **Desktop pass EXECUTED (prototype):** at ≥1024px, coordinator surfaces render OUTSIDE the
  PhoneFrame as full-bleed responsive pages (Option 1; bezel disappears — prototype scaffolding
  only, production Expo web has no PhoneFrame). Create Event = 60/40 two-column wizard w/ sticky
  EventStub preview, site-map section expands full-width; fork centered ~640px; ~~checkout +
  Curbside mini form centered ~560px~~ **→ ~640px, AMENDED 2026-08-21, see below**; Workspace = 4-across stats + listings table; Pricing =
  3-column matrix from canonical PRICING_TIERS; Organizer Profile centered ~720px w/ 2-across
  event grid; Event Detail centered ~640px. Below 1024px everything stays in the phone frame.
  **As built 2026-08-02 the Organizer Profile is a single 560px column, not 720
  with a 2-across grid** — it was built mobile-first per the rule above and its
  desktop decision is deliberately deferred to the one responsive batch, not
  taken early. Tracked there, along with the back chip that currently sits in a
  640 column beside 560 content.

- **AMENDED 2026-08-21 — the create flow is ~640px END TO END. Checkout and the
  Curbside mini form move from 560 to 640; the SPEC changes, not the code.**
  The flow is fork → Curbside → wizard → checkout, and three of those four were
  already built at 640. A host moving through it should not watch the column
  narrow at the final step — the checkout is the moment to look most settled,
  not least. 640 also matches Event Detail, the other content-heavy reading
  surface, so the two places a user reads rather than scans now agree.
  **Why the built value wins over the written one here, which is NOT the default
  and must not be read as one:** the ~560 above was written in Design, before
  the create flow existed as four connected screens. It was a per-screen call
  made when there was no flow to be consistent with, so the built 640 reflects
  something the spec did not yet know rather than a drift away from something it
  did. Where a spec and the code disagree for any other reason, the spec still
  governs and the code is the thing that changes.
  **How this surfaced, because the mechanism matters more than the number.**
  Curbside at 640 and checkout at 560 were two independent judgment calls made
  against this one sentence, in opposite directions, and NEITHER was recorded.
  Nobody chose them as a pair; they were found on 2026-08-21 only while
  inventorying `maxWidth` line numbers for an unrelated tracker item. That is the
  same failure shape as the privilege-audit rule in `CLAUDE.md` — a value written
  once, reviewed once, then never re-read while things change around it. The
  shared width token queued in the responsive batch is what makes the next such
  divergence impossible rather than incidental.
  **Not yet applied to code.** `create/checkout.tsx:213` still reads 560. It
  moves with the token migration in the responsive batch, not before — this
  amendment settles what the token will encode.

### 6. Notifications = channel/category/frequency, fit-gated (design locked, behavior = Code stage)
- **Push fires only for USER-REQUESTED events** (bookmarks/RSVPs), never a discovery firehose.
  OS platforms do NOT rate-limit; over-notifying permanently kills the notification permission.
  Throttling is the app's job, built at Code stage.
- **User-controlled frequency** via inline-editable fields (mirroring Explore's zip/radius
  inline-edit pattern): Push "Event reminders & RSVPs [#]•[unit]" (number + min/hr toggle);
  Nearby "New events within [##] miles"; Weekly digest "A [day] roundup email" (Mon–Sun picker).
  Fields greyed/non-interactive when the row toggle is OFF.
- **Fit-gate:** Push + Nearby auto-disable and LOCK until ≥1 interest is selected. Locked state
  is visually DISTINCT from user-toggled-off and shows a tappable "Add interests to enable →"
  deep-link to the Me hub's Interests & blocks row. Weekly digest is NOT gated — it's the fallback for
  no-interest users (area's top events, weekend-weighted).
- **Quiet hours:** default 9PM–9AM, user-editable. Reached via a subordinate "Quiet hours" link
  under Push (not its own row); link stays visible even when Push is fit-gate-locked.
- **Late-night override control** (design only, firing = Code stage): Never / Ask each time /
  Always (default Ask). Intent: bookmarked/RSVP'd event in quiet hours → 8:59PM permission
  prompt for temporary/permanent override.

### 7. Interests & blocks (Settings home)
- **Persistent home:** the FIRST of the five settings rows on the Me hub (production has no
  Settings screen and no gear — see "ME HUB LAYOUT"; the reference's "Settings → Account"
  grouping does not exist). Previously onboarding-only; this screen is the source of truth
  (real storage = Code stage; the route is a stub as of 2026-07-29).
- **Three mutually-exclusive buckets:** I'm into / Undecided / Not for me — a category lives in
  exactly ONE. Tapping moves it live; counts update.
- **Peek + expand caps:** I'm into 5 / Undecided 6 / Not for me 3; "Show more (N)" only past cap.
- **Taxonomy = the canonical event-category list** (same vocabulary as Create Event categories
  and Explore filters). Onboarding shows a distilled subset; Settings exposes the fuller list.
- **Custom interests: PARKED to Code stage** (taxonomy-pollution/moderation decision).

#### RULINGS (LOCKED 2026-09-22)

- **A category block hides an event if ANY of the event's categories is
  blocked.** One blocked category is enough; the event's other categories do
  not rescue it.
- **Blocks apply ONLY to the signed-in user's Explore feed and every view of
  it** — list, timeline, and map when built — plus search/radius overflow and
  the filter finder counts. **NEVER to Saved (incl. Past), the Organizer
  Profile, or direct/shared event links. Signed-out users have no blocks.**
- **Disclosure: a "Blocked (N)" pill in the Explore filter pill row, shown
  WHENEVER N > 0** — not only when the feed is light — so hiding is never a
  decision the user loses track of. **Dashed outline when off; solid outline
  reading "Showing blocked (N)" when on. NEVER gradient:** revealing widens the
  feed, it is not a promoted action.
- ~~**N = events hidden by blocks within the CURRENT radius, date range, filters
  and view** — so the count always equals what the tap reveals.~~
  **SUPERSEDED (2026-09-23..28) → N counts blocked INTERESTS, not events. See
  "AMENDED 2026-09-23..28" below.**
- **Tapping reveals blocked events for the SESSION only** — in-memory, same as
  the Past collapse state. Nothing is persisted and Settings is untouched.
- **Revealed cards: a dashed card border matching the pill, plus a
  "Blocked · <Category>" chip naming the blocking category. NOT reduced
  opacity** — ~~dimming already means "deleted, inert" in Saved, and reduced
  opacity fails text contrast (the same WCAG failure that retired the category
  stripe hues).~~ **RATIONALE CORRECTED 2026-09-28 — the ruling stands, the
  reason was wrong: see "AMENDED 2026-09-23..28" below.** Revealed cards stay
  fully tappable.
- **Empty state: when blocks hide every in-radius event, say so in the radius
  empty-state pattern** ~~("All N nearby events are in categories you've
  blocked") with the Blocked pill beside it~~ **COPY SUPERSEDED 2026-09-25 →
  as shipped, see "AMENDED 2026-09-23..28" below** — **never the cold-start
  copy.** Filtering by a blocked category lands here too; no special rule.
- **"I'm into" never changes feed order** (the no-algorithm promise). It exists
  to feed the Notifications fit-gate (Architecture Decision 6).
- **This arc does NOT exercise `categories.show_in_onboarding`:** Settings
  shows the full list per this decision. Schema lock 4 stays half-open until
  Onboarding ships.

#### AMENDED 2026-09-23..28 (Interests & blocks arc, as built and re-tested by Jas)

Where a 09-22 line above is struck, this block is the ruling. Shipped in
`78a920d`, `400c931` and `b3a7b1d`; accessibility record in
`docs/ACCESSIBILITY.md` Entries 12 and 13.

- **Blocked (N) counts blocked INTERESTS, not events** — how many distinct
  blocked interests are hiding ≥1 event in the current view (radius, dates,
  filters). Supersedes "N = events".
  **Off:** styled exactly like the sibling filters — same size, type and
  fill — with a DASHED outline as the only difference, "Blocked (N)".
  **On:** "Showing blocked (N)", SOLID outline. **Never gradient** (revealing
  widens the feed; it is not a promoted action).
- **Reveal is session-only** (in-memory; nothing persisted, Settings
  untouched). Revealed cards: DASHED card border + a "Blocked · <Interest>"
  chip naming the first blocking interest by taxonomy order, "+N" when more
  than one blocks it. **Full opacity. RATIONALE, CORRECTED:** reduced opacity
  risks **WCAG 1.4.3** (text contrast) — every line on the card dims with it.
  The 09-22 text called that "the same failure that retired the stripe hues";
  it was not — the stripe retirement was **1.4.11** (non-text contrast,
  `docs/ACCESSIBILITY.md`, OPEN WORK 1.1). And dimming already means two other
  things in this app: deleted/inert in Saved (`opacity 0.55`,
  `(tabs)/saved.tsx:488`) and stepped-back past-radius overflow in search
  (`0.82`, `EventStub.tsx:739`).
- **Status line:** "Showing n of m", with **m counted AFTER blocks** (m is what
  the feed is built from). When events exist but blocks and/or filters hide
  them all: "Showing 0 · <range>". **"No events on <range>" ONLY when the
  server returned none** — otherwise the range did not come up empty; the
  feed's own filters emptied it, and the empty state explains which
  (`(tabs)/index.tsx`, status-line note, 2026-09-25).
- **Empty states: the body is chosen by the ACTUAL cause.** Filtered-empty
  keeps the headline "Nothing matches your filters"; the body is "Everything
  nearby is in interests you've blocked." when nothing survived BLOCKS (even
  with filters on — clearing them could bring nothing back) with a "Show
  blocked events" button, else "Nothing nearby matches your filters." with
  "Clear filters" (copy locked by Jas 2026-09-25). A single-day window reads
  "on Sep 28", never "between Sep 28 and Sep 28". **Every recovery button is
  SECONDARY; "Post something yourself" is the one gradient** (CTA hierarchy
  lock — a host action, not a recovery); all buttons **centred at every
  width**.
- **Search:**
  - Typed words match event **titles AND interests** and show matching events
    **at once** — the Filters suggestion row above them is an optional
    shortcut, never a required step.
  - **"Just past your radius" covers title matches, interest matches and
    applied filters.** Reach unchanged: `min(radius × 1.5, radius + 15 mi)`.
  - Filter rows read **"N events match within X mi · M hidden by your
    blocks"** (singular "1 event matches"; the blocks clause omitted when
    M = 0).
  - **Reveal OFF:** in-range blocked matches go to ONE panel at the bottom,
    **always collapsed by default** — grouped by first blocking interest,
    3-card cap, "+N more", and a quiet "Edit blocks" link that is **never a
    funnel into Settings** (it makes the choice visible; Entry 13).
  - **Blocked AND past the radius → nowhere ("two strikes").** The just-past
    band holds only unblocked events that miss on distance; the panel holds
    only blocked events inside the radius.
  - **Reveal ON:** blocked matches render inline in their normal place (in
    range, or in the just-past band) with their dashed border + chip; no
    panel. Search follows the feed's reveal state (reverses 2026-09-26's
    "whatever the reveal state").
  - **Everything blocked:** headline "Nothing matches your criteria", said
    ONCE — no body, the status line reads only "No matches shown", the
    explanation lives in the panel.
  - **Honest distance hint:** when a blocked match sits inside the radius,
    "Nothing within X mi" becomes "Nothing within X mi except what you've
    blocked — but there's N just past it…" — "nothing" would be false.
- **Settings → Interests & blocks:** tabs **Undecided (default) / I'm into /
  Not for me**, each with its count; ✓ − ✕ on every tile, so any move is one
  tap; signed out, an in-place invitation "Make your feed yours"; after a
  move, **focus goes to the next tile** (the moved tile leaves the visible
  tab) — else the previous tile, else the now-empty tab itself — and the
  live region announces the move (Entry 12).
- **STANDING COPY RULE: no "pill" in any user-facing text** (includes
  accessible names and announcements).
- **ONBOARDING REQUIREMENTS — PARKED for the Onboarding arc, recorded so it
  inherits them:**
  - Onboarding taps write STRAIGHT to into / blocked — **never Undecided**.
  - **Two distinct lists**: popular interests (for "I'm into") vs commonly
    blocked (for "Not for me"). `show_in_onboarding` is one boolean and cannot
    express two lists, so this needs a **second column beside it — shape
    decided in that arc**, not here.
  - Draft lists: **into** = Markets, Music, Food, Art, Community, Outdoors,
    Pop-Ups; **not for me** = Nightlife, Sports, Family, Curbside, Tech.

### 8. Data lifecycle — delete / archive / quota ledger (LOCKED 2026-07-30)

#### The three verbs (LOCKED)

Three verbs exist for "make this event go away," and they are deliberately
distinct. Each answers a different question, and the difference is who the
change is *for*:

| Verb | Means | Reversible | Built |
|---|---|---|---|
| **Cancel** | It's off — tell everyone. The card stays VISIBLE, greyed, stamped; attendees get a push/email. | n/a | **NOT BUILT** — separate consumer-facing verb, tracked |
| **Archive** | Off my storefront. Host housekeeping, nobody needs telling. | yes | 0019 |
| **Delete** | Withdraw the listing. Irreversible to the host, not to us. | no | 0019 |

Cancel is the only one that *announces itself*, because it is the only one where
someone made a plan that is no longer true. Archive and Delete are the host
tidying their own shop; the storefront changes and no one is notified.

**History survives all three.** See the attendee-history rule below — it is the
constraint that shapes what Archive and Delete are actually allowed to do.

- **Event deletion is SOFT DELETE (LOCKED).** A `deleted_at` timestamp, never a
  row removal. A soft-deleted event leaves every *discovery* surface — feed,
  search, detail-by-browse, Organizer Profile, Workspace — and **the host cannot
  recover it from the UI**: to them the action is final, and the copy must not
  imply otherwise. It does NOT leave the record of people who already attended
  (see below). A trailing job hard-purges at 90 days (Code-stage roadmap,
  **UNBUILT — a stated retention window nobody enforces is worse than none**).
  **Three reasons, all of which need the row to still exist:** dispute
  resolution (a chargeback or a report arrives after the host has deleted the
  evidence), a fat-finger recovery window we can honor via support even though
  the UI offers no undo, and ledger integrity — money and quota records point at
  event rows, and yanking them out from under a financial trail is how books
  stop balancing.
- **Archive is a SEPARATE host-facing verb (LOCKED).** Reversible,
  host-initiated. An archived event leaves the public discovery surfaces —
  **including the Organizer Profile's past-events list**, because archive means
  "off my storefront," not "hidden from the feed" — and moves to an
  "Archived · N" section in Workspace. Un-archive puts it back.
  **Mechanically an `archived_at` TIMESTAMP, not a status value** (0019), and
  distinct from `deleted_at`: they are not two settings of one field, and an
  event can be archived without being deleted or deleted without ever being
  archived. Four reasons it is not a `status` value, in descending order of how
  badly it would have bitten: `status` sits in the authenticated UPDATE grant
  (0011), so a status value would be client-writable and the RPC optional;
  `status` carries a CHECK constraint and drives publish/pricing/quota logic, so
  a fifth value means auditing every `status = 'published'` comparison in the
  system; two independent timestamps express independence, which one enum
  cannot; and a timestamp records WHEN, which a status discards.

#### Attendee history — the limit on both verbs (LOCKED 2026-08-02, AMENDS the above; **AMENDED 2026-08-25 — Curbside is carved out entirely, see "Curbside history does not survive" below**)

**What already happened stays in the attendee's record. What hasn't happened yet
is the host's to withdraw.** A host may take down a listing; they may not
rewrite a stranger's history. Someone who went to a market last month and saved
it should still find it, whatever the host later does to the listing.

This SUPERSEDES the earlier phrasing that a deleted event is "hidden from EVERY
read surface" and that an archived event "leaves ALL public surfaces." Both were
written before the rule existed and were too broad.

**SCOPE, AS OF 2026-08-25: this rule governs PAID listings only.** It is
unchanged for Standard and Plus and still says exactly what it said. **Curbside
no longer follows it** — an ended Curbside post leaves every surface including
the attendee's own Past. Read the amendment at the end of this section before
applying anything below to a Curbside row.

**The matrix below is the PAID-TIER matrix.** For `tier_id = 'curbside'` see the
amendment.

| Event state (Standard / Plus) | Feed / search / Organizer Profile | Attendee's Saved — upcoming | Attendee's Saved — Past |
|---|---|---|---|
| **Archived** | hidden | hidden | **visible** |
| **Deleted**, event in the future | hidden | hidden | n/a |
| **Deleted**, event already ended | hidden | n/a | **visible** |

- **The exception is narrow on purpose.** It requires all three of: the event has
  ENDED, the caller personally has a save or an RSVP on it, and the status is
  published/cancelled. A stranger never sees an archived or deleted event on any
  path — that is what keeps this an exception rather than a hole.
- Enforced in the `events_select_public` RLS policy as a third branch
  (0022), backed by definer `app.has_attendance(event_id)`. It could not live in
  client code: RLS is what denies the attendee, and no client filter can widen a
  policy. It could not be a Saved-only RPC either, because the history row must
  remain TAPPABLE and `event_detail` is an invoker function governed by that
  same policy.
- **Deleted-and-ended rows render INERT** — dimmed, no tap target. `event_detail`
  still filters `deleted_at`, so the ticket genuinely is gone; the row is a
  record, not a listing. **Archived rows keep their tap**, because
  `event_detail` deliberately has no archive filter and RLS lets the attendee
  through.
- **Clock-skew guard (client).** The server decides ADMISSION using the DB clock
  (`coalesce(ends_at, starts_at + interval '3 hours') < now()`, mirroring
  `eventCountdown`'s ENDED rule exactly). The client decides SECTION using the
  device clock. Those can disagree at the boundary, so **any row carrying
  `archived_at` or `deleted_at` is forced into Past client-side regardless of
  what the countdown math says.** A withdrawn listing can only ever be history —
  it must never surface in a Tonight/This Weekend bucket.
- **The Curbside quota counts an immutable CONSUMPTION LEDGER, not live event
  rows (LOCKED — this closes an exploit).** Publishing a free Curbside post
  writes a ledger row; deleting or archiving the event never removes it.
  **This SUPERSEDES the "computed on demand, never a stored counter" rule
  everywhere in this document.** That rule was right about time — a rolling
  window still can't be a stored integer — but wrong about the source: counting
  live rows means the host deletes the post and the quota comes back.
  The 0008/0016 descriptions below remain accurate as a record of what was
  APPLIED; **BUILT as migration 0018 on 2026-07-30.**
  - **Keyed on `user_id`, NOT `workspace_id`.** Workspaces are free to create
    and free to delete (the Workspace screen ships exactly that button), so
    workspace-keying hands out a fresh quota via delete-and-recreate — a second
    door to the same exploit. The person is the thing that's scarce.
  - **Minimal data by design:** an identifier and a timestamp, no post content.
    Retained under **legitimate-interest fraud prevention**, which is what lets
    it survive an erasure request; on account erasure the identifier may be
    hashed or otherwise anonymized while the row keeps doing its one job.
    Retention window goes to the pre-launch legal consult.
- **Account deletion is REAL ERASURE on request** — the existing delete-cascade
  spec is unchanged. Personal data is purged; a solo workspace and its events
  die with the account. Soft-delete is a HOST-facing convenience, not a way to
  keep a departed user's data: the two are different requests and get different
  answers. Retention windows (including the ledger's) go to the pre-launch legal
  consult.
  **ACCOUNT DELETION (LOCKED 2026-11-12, Jas; BUILT — 0037 `5185156` + `665e4e6`,
  Edge Function `2ad6d60`, Privacy screen `9d5cbdd`):**
  - **Immediate, real erasure.** No grace period, no soft delete of the account.
  - **The guard refuses** if the user OWNS a workspace with ANY other member,
    any role — error `transfer_ownership_first`; the UI says "You own a
    workspace with other members. Transfer ownership before deleting your
    account." Nothing is deleted on a refusal.
  - Otherwise **every workspace the user owns is hard-deleted with all its
    events** (every status, soft-deleted included). Attendees lose those events
    from Saved → Past — accepted, the same ruling as `delete_workspace`
    (2026-07-30, above). Memberships where the user is NOT owner cascade away
    with the profile.
  - **Curbside ledger rows are kept with `user_id` NULL** (0018's SET NULL — the
    anonymised row keeps doing its one job).
  - **`workspaces.created_by` is ON DELETE SET NULL** (0037) so it can never
    block a delete.
  - **The delete-account Edge Function is the ONLY sanctioned delete path.**
    NEVER delete users from the Supabase dashboard: that skips the guard, and
    since 0037 the FK no longer stops it, so a dashboard delete orphans the
    user's workspaces — live, published, with no members (QA 0037 step 2za).
  - **Confirmation:** type "delete" in any capitalisation (surrounding spaces
    ignored; label "Type DELETE to confirm"). On success the app clears recent
    places, signs out LOCALLY, lands on Explore and announces "Your account has
    been deleted."
- **TEAMS-ARC PRINCIPLES (Jas, 2026-11-12 — for the teams arc, NOT built):**
  only the owner can start an ownership transfer; the recipient must accept;
  the owner then re-confirms and gets an email; the old owner becomes an admin.
  Death or incapacity of an owner is a SUPPORT process with legal documents,
  never a button.

**RESOLVED 2026-07-30 — workspace teardown STAYS a hard cascade.** The shipped
Workspace "Delete event(s) & Workspace" action hard-deletes its events through
the FK cascade (0017), and that is now the deliberate answer rather than an
inherited accident. Tearing down the workspace is closer to "the account is
gone" than to "the host deleted some events": it is the business ending, not
housekeeping. The quota side is moot either way — consumption survives in the
ledger — and the FK's `on delete set null` is exactly what preserves it when the
event rows vanish. Consequence accepted and stated: this is the one path where
an attendee's history row does disappear, because the event row itself is gone.

#### Curbside history does not survive — full anonymity through time (LOCKED 2026-08-25, AMENDS the attendee-history rule above; **BUILT 2026-09-02, migration 0030 — verified in the database AND at the surface**)

**An ended Curbside event is removed from public reach ENTIRELY at end: the feed,
search, the detail page BY DIRECT LINK, and the attendee's Saved → Past. The host
retains it in Workspace.** Anonymity holds through time, not just at the moment
of posting.

**This AMENDS "what already happened stays in the attendee's record."** It does
not replace it, and the paid rule above is untouched — it still governs Standard
and Plus exactly as written, including the narrow archived/deleted exception and
its three conditions. Curbside is removed from that rule's scope, and only
Curbside.

**Why the original rule does not fit Curbside.** It was written for paid events,
where the host is a *business operating publicly* and an attendee's record of a
concert they went to is their own history to keep. **Curbside is the opposite
case in every particular**: a neighbour posting a yard sale, from a home address,
under the "Local host" mask that the 0028/0029 arc closed at the API layer. An
ended Curbside post sitting in a stranger's Saved → Past is a **persistent trace
of that neighbour's activity at their home** — which is the same leak that arc
closed, displaced in time rather than in surface. Closing a leak at the API layer
while leaving it open in a saved row is closing one door in a two-door room.

**What is new here, and why it needs its own build:**

- **The trigger is TIME, not a host action.** Every removal rule above fires on
  something the host DOES (archive, delete, cancel). This one fires when the
  event ENDS, with nobody acting. That is a genuinely new class of visibility
  change and it is why this is not a one-line predicate on an existing branch.
- **It removes a row the attendee-history branch currently ADMITS.** `0022`'s
  third branch of `events_select_public` exists precisely to let an ended,
  personally-saved event through. For Curbside, that branch must now refuse —
  so the change is inside the policy that the exception was built as, not
  alongside it.
- **`event_detail` by direct link has to close too.** The ruling says "by direct
  link" explicitly. A link that still resolves after the row has left every
  listing is the leak with extra steps.
- **The host keeps it in Workspace**, which is member-scoped and already reads
  through a definer — so the host side is a retention requirement, not a
  permission change.

**BUILT 2026-09-02 — migration 0030**
(`20260902000030_curbside_history_does_not_survive.sql`), applied to dev,
QA suite 45/45, post-arc audit diffed against the pre-arc baseline with every
delta explained. The full privilege gate ran, as required: a migration file was
written, so the SQL-free N/A carve-out did not reach this.

**Five objects, eight call sites, one definition.** `app.curbside_expired`
carries the rule and is called from branches 2 and 3 of both
`events_select_public` and `event_categories_select_public`, and from the three
definer read paths (`app.events_within_radius`, `app.event_detail`,
`app.organizer_profile`). **Branch 1 of both policies is untouched** — it is the
member branch and the only thing preserving the host's Workspace retention.

**No client file changed.** The list below was written as "surfaces that will
need to follow the server" and the answer turned out to be none of them: the
policy refuses the row before any client query sees it, and the three definers
carry the same guard. That is the enforcement rule holding, not an oversight.
`(tabs)/saved.tsx` (Past section), `(tabs)/index.tsx` (feed),
`components/ExploreSearch.tsx` (both tiers AND the widened overflow read, which
is a second call at a wider radius and would otherwise re-admit exactly what the
feed excluded), `(tabs)/event/[id].tsx` (direct link) — all correct as written.

**VERIFIED AT THE SURFACE, NOT ONLY IN THE DATABASE (2026-09-02, signed in).**
The database checks prove the policy refuses the row; they cannot prove the app
behaves. Driven end to end on `event 0003`:

- its `curbside_quota_ledger` row was present before the update, so
  `consume_curbside_credit`'s idempotency guard short-circuited both UPDATEs and
  **no quota was consumed** — the production-safety property the 0030 QA suite's
  header documents, confirmed by driving it rather than by reading the function;
- made live → **found in the Explore feed** at Sahuarita → marked **Going** →
  **confirmed present in Saved**;
- shifted to ended → **gone from Saved → Past, gone from the Explore feed, and
  the direct link does not render.**

**The `rsvps` row still exists.** Only visibility changed, which is exactly the
design: the attendee's record of having gone is not deleted, it is no longer
readable — and `app.has_attendance` still returns true for that caller while
branches 2 and 3 refuse the row anyway.

`event 0003` is **left in the ended state**, which is where it started.

**ARC C's PART NUMBERS, CORRECTED 2026-09-02.** The **date bounds are PART 1**
and **Curbside history (migration 0030) is PART 2**. Part 2 was BUILT FIRST, by
ruling: predicate-only work across five objects is lower risk than a
drop-and-recreate that resets an ACL, so the risky signature change happens once,
last, carrying an already-correct predicate. **Landing order and part number
disagree on purpose**, which is how they came to be written the wrong way round.

**0030's header contains the inverted labels at lines 87 and 233 and cannot be
corrected** — the migration is applied, and CLAUDE.md's immutability rule covers
comments as well as code (the same reason 0028's stale "four places" count was
corrected in 0030's header rather than in 0028). Its line 2, "Migration 1 of 2
in Arc C", is accurate: that is landing order. **This paragraph is the current
statement.** 0031 did NOT inherit the error, checked against its file after it
shipped (2026-09-09): its header line 2 reads "Arc C PART 1", and lines 4–11
restate this correction in full, naming 0030's lines 87 and 233 as the wrong
labels and line 2 as the accurate one. The two headers now disagree on purpose,
and 0031's is the one that is right.

### 9. Reputation and history — if it is ever built (ROADMAP, not MVP)

No reputation system exists and none is planned for MVP. Recording the shape now
because the attendee-history rule above is the first half of it, and a later
reputation feature built without these constraints would quietly undo it.

**If it ships, these ship together — not one at a time:**

- **Time-weighting.** A bad season three years ago must not read like last month.
  Recency is the honest signal; a flat lifetime average punishes anyone who has
  been around long enough to have a bad week.
- **Right of reply.** A host can respond to any review of them, publicly, always.
  A record someone cannot answer is an accusation, not a record.
- **Management-change markers.** Venues and markets change hands. History
  attaches to the business, so the record must be able to say "under previous
  management" or the new operator inherits someone else's reputation.

**NEVER — this is the hard line: no purchased and no discretionary removal of
history.** Not as a paid tier, not as a support favor, not quietly. The moment
reputation can be bought off, every clean record becomes unreadable — a reader
cannot tell "no complaints" from "complaints removed," so the whole surface
stops carrying information. That would break the same trust promise the
no-algorithm feed rests on: what you see is what is there, in the order it
actually is, because nobody paid to change it. Corrections happen through right
of reply and time-weighting, which are visible, or not at all.

---

## PROVEN SCREENS (Design-verified, ready for Claude Code handoff)

| Screen | State | Notes |
|---|---|---|
| **Filter finder** (Explore) | ✅ Proven | Inline expanding field; overlays dimmed feed (NOT full-screen). Matches filters only (interests/price/when/distance) via a **filter registry** array — new filters auto-searchable. Exact substring-on-label match (no fuzzy/keyword). Live "N nearby" counts computed from real events. Contiguous-only highlight. |
| **Radius overflow** | ✅ Proven | SEARCH results only — feed stays strict in-radius. Triggers when in-radius matches < 3. Expansion cap `min(radius×1.5, radius+15mi)`. Overflow cards stepped-back, show BOTH "+X mi past radius" AND true total distance. Respects active filters. Finder counts stay strictly in-radius. ~~**Demo distances are a hardcoded `mi` field — production MUST compute from real geography (PostGIS).**~~ **DONE — PostGIS distance is live.** `events_within_radius` computes `st_distance / 1609.344` and the feed renders real values (0.4 / 1.2 / 3.38 mi verified 2026-08-16 during the 0028 pass). The hardcoded `mi` field exists only in the frozen reference. |
| **Event detail** | ✅ Proven | Info card = full-width ticket (stripe/perforation/countdown). Category pills → outlined badges. RSVP "stamp" interaction (stripe turns green, Going chip + count, STAMPED mark animates in, CTA → confirmed). 1–3 photo gallery (swipeable hero w/ peek, gradient-pill dots, "1/3" counter, thumbnail strip w/ gold ring). "I'm Going" gradient primary; "Share" secondary outline. |
| **Saved page** | ✅ Proven · **PAST SECTION ADDED 2026-07-29** | Ticket stubs grouped Tonight (**"Today" since 2026-12-10**) / This Weekend / Coming Up (section renders only if populated). Compact EventStub variant. Green "Going" / muted "Saved" chips + RSVP count. **Ended events now collapse into a "Past · N" section at the bottom** — see the Saved grouping lock below. |
| **Logged-out "Me"** | ✅ Proven | Signup invitation (not empty shell). Lists what an account unlocks. Browse + share stay open to guests. |
| **Workspace slot** (Me hub) | ✅ Proven · **WIRED 2026-07-23 · REVISED 2026-07-29** | Three states off the real 0015 read path (`me.tsx`): non-host (`useMyWorkspace()` → null) = dashed "+ Create your first event" invitation (**navigates only — no workspace is created**, see the publish-time lock above); host = solid stats card — workspace name + **2 tiles (Active / Upcoming)** from `useWorkspaceStats()`, no gradient, taps `/workspace`; skeleton holds while the membership read resolves (never flashes the invitation, and its silhouette matches the 2-tile card so the slot doesn't reflow). **RSVPs / Saves were REMOVED from this card** — they are per-event numbers, and an aggregate "saves across everything" answered a question no host asks; they move to per-event display on the Workspace screen, zero-suppressed. The RPC still returns all four. At 2+ workspaces the slot shows ONE card — the most recently created (picker still DORMANT). |
| **Workspace screen** (host) | ✅ **BUILT 2026-07-30** | `app/workspace.tsx` — header · ACTIVE/UPCOMING tiles · "+ New event" · published listings with Past collapse and per-event RSVP/save chips · destructive delete row. Migration 0017. See the lock below. |
| **Create Event** | ✅ **ARC COMPLETE (2026-07-23)** | Mobile-first **5-step** wizard (Basics → When/Where → **Tier** → Details → Review → mock Stripe checkout). Live collapsible EventStub preview + "Preview full listing" through the real Event Detail. Transactional per-event duration-band pricing (NO subscription), publish fee stamped server-side by 0010. Plus site map + vendor pins + directory (0013). See "Paid wizard" locks + the arc summary below. |

### Create Event — pricing spine (LOCKED)
- Transactional, per-event, NO subscription. Price scales by **duration band**: Single-day /
  Multi-day (2–4) / Extended (5+), shown as ONE clean total (no per-day math).
- Two tiers, each priced by band: **Standard** (lower) and **Plus** (higher, unlocks features).
- Modest at launch (fills feed + spam filter), raise as audience is proven. **Charge for features
  + duration, NEVER for feed position** (selling feed rank would break the "no algorithm" brand).
- Real revenue ambition lives in **premium add-on services** built later from community feedback —
  not the base listing fee.
- Price shown at tier-selection AND on Review. Checkout = Stripe-style screen (Apple Pay / Google
  Pay / Link / Card), mock pay now, real Stripe at Code stage.

### Create Event — locked design decisions (today)
- **Unified image experience:** ONE photo section on the Details step. First image = cover by
  default. (Removed the separate cover-image step from Basics — it fragmented the experience.)
- **Map toggle on Review** shows the uploaded **SITE MAP** (amenity/vendor diagram), NOT a Google
  location map.
- Categories uncapped; gentle fade-in warning at the 4th selection; card shows 2–3 badges + "+N".
- Custom category/amenity entry: substring match + dedupe + **blocklist** on hate/harmful terms.
- Site map / amenities / vendors: collapsible section with a "better on desktop" banner — fully
  usable on mobile, nothing gated.
- "Venue Type" removed (didn't surface on card). Toolbar: Bold / Italic / bullet list only.
  "AI Draft" removed. CTA: "Continue to payment" → checkout; pay button "Pay to publish · $X".

### Create Event — OPEN fixes (Bucket 1 + 2, next Design prompt)
- **DATE RANGE still not editable — THIRD failed fix.** Needs a different implementation + the
  agent must DEMONSTRATE changing a date, not just claim it.
- Category popup: reposition under Categories (over the pills); trigger ONCE.
- Time picker: highlight active segment (hour, then minute) like AM/PM; STACK "Start → End".
- Details: restyle the ugly up/down stepper arrows.
- Vendor row: stack Type under Logo + Vendor name.
- Review: the "$X" price isn't showing on the card — make it appear.
- Checkout: real brand names/logos for Apple Pay/Google Pay/Link; debit-card icon for Card.

### Create Event — Code-stage requirements (Bucket 3, NOT fixable in Design)
Real image uploads (cover/gallery/vendor logo), Share button, gallery swipe + social links
rendering on Review, and published events appearing in Workspace. All need real backend/APIs
(Supabase + Stripe + device share). Wire at Code stage.
### PROVEN SCREENS, continued

*(These two rows belong to the table above. They were orphaned by the prose
sections inserted between — the header and separator are repeated here so they
render as a table at all.)*

| Screen | State | Notes |
|---|---|---|
| **Logo** (Twin Flames) | ✅ Proven | `SparkedLogo.tsx` + favicon SVG + 1024 app icon. Production component at `apps/mobile/src/components/SparkedLogo.tsx`. |
| **Pricing tiers** | ⚠️ **STALE — SUPERSEDED 2026-07 by the PRICING MODEL lock immediately below** | ~~Built (Standard $10/day, Plus $30/day Recommended, Enterprise Custom).~~ **DO NOT PRICE FROM THIS ROW.** Every number in it is dead: the **per-day model is dead everywhere**, there is no Enterprise tier, and the tiers are Curbside (free) / Standard / Plus priced by DURATION BAND — $5/$12/$20 and $15/$29/$49. See "PRICING MODEL (LOCKED)" directly below, which is the only pricing source of record. What survives from this row is the SCREEN's visual structure: "Everything in X, plus" additive layout and three checkmark states (orange-outline = included, solid-orange = new in tier, faded = coming soon). **Still open: re-sync the Pricing screen's rendered numbers with `PRICING_TIERS` / Create Event's tier step.** |

---

## PRICING MODEL (LOCKED — full overhaul, supersedes every earlier pricing note)

Strategic frame: Sparked sells LOCAL ADVERTISING/DISTRIBUTION to businesses, not ticketing.
Community-events forum, not a StubHub. No ticket rails at MVP (display entry fee only;
ticketing take-rate = named roadmap item once density exists).

Three tiers, ONE canonical `PRICING_TIERS` source rendered by BOTH the Pricing screen and
Create Event's tier step (per-day model is DEAD everywhere):

| Tier | Single-day | Multi (2–4) | Extended (5+) |
|---|---|---|---|
| **Curbside** (free) | Free | — (up to 3 consecutive days, one span) | — |
| **Standard** | $5 | $12 | $20 |
| **Plus** | $15 | $29 | $49 |

- **Curbside** (rebranded from "Pop-up" tier — the CONSUMER CATEGORY "Pop-Ups" still exists
  separately for businesses): community lane. 1 photo, description, address,
  **up to 3 consecutive days**.
  **1 free post per rolling 100 days** (CHANGED 2026-07-29, migration 0016 — supersedes the
  original 3-single-day-posts rule; casual neighbors free, every-weekend posters graduate to
  Standard). The rolling window is computed on demand, never a stored integer, but the thing
  it counts is an immutable **consumption ledger keyed on `user_id`** (Architecture Decision 8;
  migration **0018**) — counting live event rows let a host delete the post, or the whole
  workspace, and get the free lane back. Enforced by two triggers (consume on AFTER INSERT OR
  UPDATE, span on BEFORE INSERT OR UPDATE) — full rules in "Curbside free-tier rules" above.
  $1 gate held in reserve if spam materializes (free→$1 is an easy story; don't launch with it).
- **Curbside category rules:** auto-tagged "Curbside" (mini form has NO category picker),
  Curbside category is FIRST in every category lineup (new-term exposure), EXCLUDED from the
  paid Event wizard's picker. Consumer side: filterable/blockable like any category; the feed
  NEVER re-ranks Curbside relative to paid rows — no tier weighting, no "balance" — because
  that would break the no-algorithm promise; whatever the sort key is, it is the same key for
  every tier. **AMENDED 2026-09-18 (Arc F):** this read "feed stays distance-pure — NO
  re-ranking/'balance'". The feed is no longer distance-ordered (it orders by `starts_at`
  since Arc F — see the amendment under WHAT SPARKED IS), so the wording was rewritten
  tier-neutrally; the rule it states is unchanged. Disclosed
  display-collapse rule = roadmap only if overwhelm materializes.
- **Entry fork** (start of creation): "What are you posting?" → Curbside (free mini form:
  photo/title/description/address/date, "Post it — free", no checkout) or Event (4-step wizard).
  Standard↔Plus switching mid-wizard preserves entered data (fields lock, never clear).
- **Socials moved from Plus to STANDARD** (the Organizer Profile gives links away free —
  charging for them on the card would read as a scam). **AMENDED 2026-11-03:** socials live
  on the Organizer Profile only, never on an event — see POLISH BATCH LOCKS. Plus keeps: 10-photo gallery, paid-entry
  display, site map + vendor pins.
- **PRICING COUPLING — Plus is not sellable before media uploads (LOCKED 2026-09-22).**
  The Plus tier promises "Interactive site map with vendor pins" (the frozen reference's
  `PRICING_TIERS`, `design-reference/ui_kits/mobile-app/AppScreens.jsx:195`). Until media
  uploads ship, the map image is an ephemeral placeholder (see "Site map & vendors"), so that
  promise cannot be kept. **Plus must not be sold before uploads exist, or the Plus copy
  changes first.** Tracked under LAUNCH INFRASTRUCTURE.
- Multi-post packs (e.g. 10 Standard/$40), QR flyer generator, digest sponsorship, host
  analytics = revenue roadmap. Third paid tier = feature-pulled, post-MVP.

## REFUNDS & CANCELLATION (LOCKED)
- Host cancels 72+ hrs before event: 100% refund. <72 hrs: 50%. Same-day: none.
  (Stripe keeps its processing fee on refunds — absorbed.)
- Consumer display: cancelled event = fully greyed card, address/time stripped, light
  "Cancelled" stamp. Advance cancellations vanish from the feed by event day; SAME-DAY
  cancellations stay visible (greyed) so day-of attendees aren't confused.
- Cancellation must notify bookmarked/RSVP'd users (push/email) — Code stage.
  This is also the mechanism behind Curbside's "end early" — same verb,
  Curbside-specific copy (see the Curbside lock above).
- **Travel notifications: NOT BUILDING (DECIDED 2026-08-03).** Recorded here
  because it will be proposed again — "tell someone their event was cancelled
  while they're on the way" is an obviously good idea until you ask what it
  requires. Knowing a person is EN ROUTE means knowing where they are, over
  time, relative to an event: continuous location, stored and evaluated. That
  contradicts the locked privacy stance — location is **"used live, never
  stored"** — and it is not a stance worth trading for a nicety.
  **The buildable version already exists in the line above:** cancelling
  notifies everyone who saved or RSVP'd, whatever they are doing at the time.
  Someone driving over gets the message; we simply never learn that they were
  driving. That covers the actual need without acquiring a tracking dataset we
  would then have to defend, disclose, and secure.

  **AMENDED 2026-08-21 — the boundary is TYPED vs SENSED, not stored vs not.**
  The original phrasing ("used live, never stored") reads as a blanket ban on
  persisting anything location-shaped. The Stage 2a recon (2026-08-21)
  surfaced the ambiguity directly: it blocks a persisted browsing origin, and
  it never said whether a typed town counts as "location" at all. It doesn't.
  A town or zip a user TYPES is a self-declared preference, no different in
  kind from any other saved setting. A coordinate read from the device is a
  position TRACE, and a history of those traces is exactly what this lock was
  written to prevent — the travel-notifications case two paragraphs up,
  restated: knowing where someone physically was, over time. The amended lock:

  > Device position is used live and never stored. When a user taps the
  > locator, the coordinate resolves a town name and is discarded — no
  > coordinate is written to storage or retained anywhere. User-declared
  > locations (town, zip) and radius are preferences and persist, including a
  > recent-locations history, so returning users and travellers do not
  > re-enter them. History is user-deletable.

  Storing a resolved town name gives a list of places a user CHOSE, never a
  record of where they physically were — the distinction the original rule
  drew, now made explicit instead of left to inference. **What this does not
  reopen:** the travel-notifications case above stays blocked. That case
  needs an ONGOING, SENSED position evaluated against an event over time;
  this amendment permits one sensed reading, resolved once, discarded
  immediately, never stored — the opposite shape.

  **Two implementation decisions made alongside this ruling, recorded as
  decisions rather than left implicit:**
  - **Storage is DEVICE-LOCAL (AsyncStorage), not a `profiles` column.** It
    never leaves the phone, so there is nothing to purge server-side and it
    creates no data-export obligation. Revisit only if cross-device sync
    becomes a requirement.
  - **Recent-locations history caps at 5.** ~~The delete control ships with the
    Privacy screen build (`apps/mobile/src/app/settings/privacy.tsx`,
    currently a 7-line `SettingsStub`) — the history has no other delete
    path, so that screen is a hard dependency, not an optional nicety. See
    the tracker.~~ **SUPERSEDED 2026-11-10 by RECENT PLACES (LOCKED
    2026-11-10) below.** Reason: Privacy sits under Me, so a signed-out user —
    whose history is written just the same — had no delete path at all.
    **BUILT 2026-08-20, AND THE GAP IS NOW LIVE RATHER THAN THEORETICAL.**
    `lib/origin.tsx` writes the history; nothing in the app can clear it.
    Stated plainly because the ordering is backwards and should not be
    smoothed over in the record: user data is being persisted ahead of the
    control that erases it. It shipped anyway on the judgment that the data is
    self-declared town names, device-local, and never transmitted — but that is
    a reason it is TOLERABLE, not a reason it is fine. **Gap CLOSED 2026-11-10
    (`c28d601`)** — see RECENT PLACES below.

  **RECENT PLACES (LOCKED 2026-11-10, Jas; built `c28d601`):**
  - **Device-local for everyone**, signed in or out (`sparked.origin.v1`, as
    above). Nothing about the history touches the server.
  - **Removable in two places:** inline in Explore's location picker (a ✕ on
    each recent row) and on the Privacy screen (Remove per place, plus Clear
    all). `lib/origin.tsx` `removeRecent` / `clearRecent`.
  - **Signing out clears the history** (`me.tsx`'s Sign out — the app's only
    sign-out control).
  - **Removing or clearing NEVER changes the current origin** — the town the
    feed measures from stays put, even when the removed entry IS that town,
    and sign-out clears the history only.
  - The 5-entry cap and how places are added are unchanged.

  **SESSION CHECK (LOCKED 2026-11-13; built `87070be`, `lib/auth.tsx`):**
  - The stored session is validated with the SERVER (`getUser`) on app start
    and whenever the app returns to the foreground — at most once per 60 s.
  - **Sign out only on 401/403** (e.g. `user_not_found` for a deleted user),
    locally, then clear recent places and announce "You've been signed out."
    supabase-js already signs out by itself on `session_not_found` and on a
    dead refresh; the app does not repeat it.
  - **Network errors, timeouts and 5xx never sign anyone out.**

  **DATA EXPORT (LOCKED 2026-11-16, Jas; built 0038 `9825c40` + `d4403d0`,
  Privacy screen `dd2ed7c`):**
  - **One JSON file, instant download, web now** — `sparked-data-YYYY-MM-DD.json`
    (local date), pretty-printed. Native share sheet = tracked follow-up.
  - **Contents and exclusions as in 0038's header:** meta, profile, saves,
    RSVPs, category preferences, memberships, owned workspaces with EVERY
    event (archived / soft-deleted labelled) plus categories and vendors, and
    the Curbside ledger. Never another user's identity (no other members, no
    who-saved/RSVP'd — `rsvp_count` only); `workspaces.created_by` left out.
  - **Added on the client:** email and sign-in method(s) from the current
    session (0038 never reads `auth.users`), and recent places, labelled as
    stored on this device only.
  - Result shown under the button and announced once: "✓ Your data has
    downloaded." / "⚠ Couldn't prepare your data. Try again."

  **Implementation notes from the 2026-08-20 build, recorded because they are
  the kind of thing rediscovered expensively:**
  - **Storage is validated on READ, not merely on write.** On web the store is
    `localStorage`, writable by any script on the origin and by devtools. An
    out-of-range coordinate is the dangerous shape: it reaches Postgres as
    `null` and `events_within_radius` answers a null origin with an EMPTY FEED
    AND NO ERROR, indistinguishable from "nothing near you". A poisoned blob
    was written and the app verified to fall back to the seed.
  - **The typed value is the ONLY thing stored, and the coordinate beside it is
    the GEOCODER's answer for that typed place** — never a reading of where
    anyone was. That is the whole typed-vs-sensed distinction, in the one file
    that persists anything location-shaped.

## SCHEMA LOCKS (from the Code-stage conflict report — production rules; prototype is frozen reference and its bugs are IGNORED)

1. **entry_fee vs publish_fee are distinct columns.** Never one `price` field —
   the prototype overloads `price` two ways (feed events = entry fee; wizard =
   publish fee). Card/profile surfaces only ever read `entry_fee`.
2. **Curbside tier id = `curbside`** (prototype still uses `popup` — do not carry
   it into the schema; the consumer category "Pop-Ups" continues to exist
   separately).
3. **events.workspace_id is a foreign key.** Organizer display name is DERIVED
   from the workspace — never a free-text string on the event (prototype's
   organizer strings are a demo shim; sample data even mismatches ws_aurora).
4. **One canonical category taxonomy** feeding Create Event, Explore filters,
   Settings interests, onboarding. Prototype drift to fix in production: 'Live'
   is not a category (kill it); Explore's 9-item INTERESTS list vs the 13-item
   CREATE_CATEGORIES is the exact divergence that breaks fit-matching.
   **STATUS 2026-08-19 — RESOLVED IN SCHEMA, with one half not yet exercised.**
   Verified against `0001` and `apps/mobile/src` rather than assumed:
   - **'Live' is dead — confirmed.** It is absent from the 13 seeded rows in
     `public.categories` and appears nowhere in production source.
   - **The 9-vs-13 divergence cannot recur — confirmed structurally.** There is
     ONE table, and the onboarding subset is a COLUMN on it
     (`show_in_onboarding`: 9 true, 4 false — Wellness/Nightlife/Sports/Tech).
     ~~There is no hardcoded category list anywhere in production for a second
     list to drift from.~~ **CORRECTED 2026-09-28 — FALSE: `EventStub.tsx`
     carries a hardcoded 13-entry id→label map, `CATEGORY_LABELS`
     (`:177-191` as of `b3a7b1d`; it was `:121-135` before that arc), which
     the card badges read instead of `public.categories`. It is exactly the
     second list this lock forbids; a relabel in the table would not reach
     the cards. Retirement tracked in the tracker under INTERESTS & BLOCKS.**
     0001's own comment states the intent: "subset survives
     only as `show_in_onboarding`".
   - **CAVEAT, stated rather than glossed: nothing reads that column yet.** Both
     consumers — Onboarding and the Settings "Interests & blocks" screen — are
     unbuilt (Interests is a "Coming soon" stub). So the mechanism is correct and
     untested. **It gets its first real exercise when Interests persistence and
     Onboarding ship**, and that is when this lock is fully closed.
5. **All display dates/times derive from the single UTC `starts_at`.** The
   prototype's hardcoded `date`/`time` strings alongside startISO are a demo shim
   (same trap class as the hardcoded `mi` field).
6. ~~**Curbside category color: NOT green**~~ **— RESOLVED BY RETIREMENT
   2026-08-19. The binding half is the first clause and it STANDS:
   green stays semantic-only, for free/going/confirmed.**
   **The history, kept because it is the argument that stops someone re-picking
   green:** the prototype set `Curbside: '#4ade80'`, which collided head-on with
   the semantic reservation — a Curbside card would have wanted a green stripe
   while green already meant "free entry" and "you're going" on the same card.
   That is why it was rejected, and the reason has not expired.
   **Both open questions this lock carried are now moot rather than answered:**
   - *"pick a distinct hue at Code stage"* — there is no per-category hue to
     pick. The thirteen-hue map was retired 2026-08-19; the stripe encodes the
     LANE in two hues, and Curbside is a TIER/lane, not a coloured category.
   - *"give Outdoors' lime a squint"* — `#84cc16` no longer exists in the
     product. It was one of the ten values that failed WCAG 1.4.11 in light mode
     (1.98:1 against `#ffffff`), and the squint it needed turned out to be the
     whole map's.
   **Live constraint going forward:** neither lane hue may be green, and no
   future accent may take green for a non-semantic purpose. `stripeFree`
   `#E8964A` / `stripePaid` `#E86F52` (dark) and `#C4762E` / `#C4472C` (light)
   are all warm and deliberately nowhere near it.
7. **Backstage is NOT a pricing tier.** It's a demand-capture teaser card,
   deliberately outside PRICING_TIERS. Copy spec (LOCKED): vague deliverables —
   "We're building new event and collaboration tools for teams and audiences."
   REMOVE all AR references for now. Keep the interest/beta checkboxes and ADD a
   suggestion box (free-text) under them to collect feedback on this growth area.
8. **saves + rsvps = two independent tables** (an event can be saved AND going
   at once). Pattern rule that decided it: STORE what only transactions change
   (rsvp_count via trigger), COMPUTE what time changes (the curbside quota's
   trailing-100-day WINDOW). See SCHEMA_PLAN §11.
   **AMENDED 2026-07-30 — the rule needed a third clause: never compute over
   MUTABLE rows.** The quota's window is still computed, but it now counts an
   immutable consumption ledger rather than live `events` rows, because rows a
   host can delete make any count over them a refund button. Time decides
   whether you store or compute; mutability decides what you're allowed to
   compute over. Full ruling in Architecture Decision 8.
9. **Extensions install `with schema extensions` — never public.** PostGIS in
   public exposed spatial_ref_sys read-write through the Data API
   (extension-owned: can't RLS/revoke it). Fixed by relocation in 0003;
   applies to every future extension.

**Applied migrations (Sparked-App project):** 0001 core spine (+0002 grants),
0003 PostGIS → extensions schema, 0004 search_path pin, 0005 feed RPC,
0006 saves+rsvps (13/13 behavioral), 0007 event_detail RPC, 0008 curbside
quota gate (9/9 behavioral — SCHEMA_PLAN §6.4, pulled forward from the plan's
never-applied 0003_host_content batch), 0009 curbside attribution
(`curbside_anonymous` flag + RPC name-masking), 0010 publish pricing
(`publish_paid_event` definer RPC + `app.duration_band` + the
publish_fee_cents guard trigger — pricing authority pulled forward from the
never-applied 0004_payments batch), 0011 publish-fee column privacy
(per-column grants on `events` excluding `publish_fee_cents` from both
read and write; member-scoped reader — SCHEMA_PLAN §7.2 ruling, 10/10
behavioral), 0012 reader onto the `app`-definer/`public`-invoker
convention, 0013 `event_vendors` (the Plus site-map/vendor-pins feature —
name/type/logo_path/`pin_x`,`pin_y` as 0..1 relative coords/sort_order, pulled
forward from the never-applied `0003_host_content`; RLS cloned from
`event_categories`, anon read where the parent event is visible, owner/editor
write via `app.is_member`; APPLIED 2026-07-23, verified anon read = 200 empty
and anon insert = 42501), 0014 `publish_paid_event` onto the
`app`-definer/`public`-invoker convention (closes SCHEMA_PLAN §7.2 tradeoff 3;
behavior/signature/error codes unchanged — the public wrapper's `event_id`/`tz`
argument NAMES are load-bearing for PostgREST), 0015 workspace read path
(member-scoped `workspace_stats` RPC — 4 computed numbers, `app`-definer /
`public`-invoker — plus `workspaces.created_by` column-privacy lockdown closing
an organizer→auth-user-id leak on the public Organizer-Profile grant, plus a
`saves(event_id)` index; consumed by `lib/workspace.ts` `useMyWorkspace()` /
`useWorkspaceStats()` — **UI SHIPPED 2026-07-29**, Me hub reads 2 of the 4
stats), 0016 curbside rule change (**1 free post per rolling 100 days, span
≤ 3 days**: `app.enforce_curbside_quota` retargeted 3 → 1, new
`app.enforce_curbside_span` on BEFORE INSERT **OR UPDATE** because
`starts_at`/`ends_at` sit in 0011's UPDATE grant; 6/6 behavioral —
first-post allowed, second rejected `curbside_quota_exhausted`, widest legal
71:59:59 span allowed, 4-day rejected `curbside_span_too_long`,
insert-then-widen-via-UPDATE rejected, paid-tier 14-day span still allowed),
0017 workspace host screen (**APPLIED 2026-07-30**; two `app`-definer /
`public`-invoker pairs and nothing else — no new tables, columns or counters).
`workspace_event_stats(workspace_id)` returns one row per PUBLISHED event with
`rsvp_count` + `save_count`: a SIBLING of `workspace_stats` rather than an
extension of it, because that function returns exactly ONE aggregate row and the
dormant picker depends on that shape. RSVPs come from the existing
`events.rsvp_count` counter so the host's chip is byte-identical to the public
card's; saves are counted server-side because `saves` is own-rows RLS and no
client can total them. `delete_workspace(workspace_id)` is OWNER-only and
RAISES `not_an_owner` / 42501 for anyone else — unlike the read paths, a
destructive call that silently no-ops is the wrong shape. It deletes ONE row;
the existing FK cascade (workspaces → memberships/events → event_categories /
saves / rsvps / event_vendors) is what actually removes the events from
everyone's Saved lists, and it returns the event count (all statuses, drafts
included). Verified anon-denied 42501 on both, matching the `workspace_stats`
baseline. **Flagged for 0004_payments:** once real orders exist, a workspace
with settled payments should be soft-deleted or blocked rather than cascaded.
0018 curbside quota consumption ledger (**APPLIED 2026-07-30** — implements
Architecture Decision 8). New `public.curbside_quota_ledger`
(`user_id`/`event_id` both nullable FKs **on delete SET NULL**, `consumed_at`;
no content columns), RLS select-own with NO write policy or grant, partial
unique index on `event_id`, index on `(user_id, consumed_at)`.
`app.curbside_credits_used(user)` counts ledger rows in the rolling window and
backs BOTH the gate and the UI, so they cannot disagree.
`app.consume_curbside_credit()` on an **AFTER INSERT OR UPDATE** trigger
(`events_curbside_consume`) short-circuits on the event's existing ledger row,
takes a per-user advisory lock, then raises `curbside_quota_exhausted` or
records consumption — replacing 0008's BEFORE-INSERT `events_curbside_quota`.
`public.curbside_posts_used()` is now ZERO-argument (own count); the 1-arg
workspace-keyed forms in both schemas are DROPPED so a stale caller 404s
instead of silently receiving 0. Backfilled every existing non-draft Curbside
post at its own `created_at`. Verified anon-denied on the new RPC and the
table, and PGRST202 on the dropped signature; full behavioral suite lives in
`scripts/qa-0018-quota-ledger.sql`.
0019 soft delete + archive (**APPLIED 2026-07-30**). Adds
`events.deleted_at` and `events.archived_at` (both `timestamptz null`), and by
0011's fail-closed column grants they are **SELECT-only for clients — no INSERT,
no UPDATE**, so the RPCs are the only way to write them. Three definer+invoker
pairs, owner/editor gated: `delete_event` (sets `deleted_at`, irreversible to
the host), `archive_event` / `unarchive_event` (reversible), all raising
`not_an_editor` for non-members. `events_select_public` rewritten to
`deleted_at is null AND ((published/cancelled AND archived_at is null) OR
is_member)`, making the policy the structural chokepoint so a NEW read path is
safe by default. `event_categories` / `event_vendors` SELECT policies mirrored.
0018's consume trigger gained `new.deleted_at is null` in its WHEN clause so a
delete can never re-fire consumption.
0020 read-path filter REPAIR (**APPLIED 2026-07-30**). 0019's filters for six
functions were written by EDITING the already-applied migration files
(0009/0010/0012/0015/0017), so none of them ever reached the database — the
files and the live schema disagreed silently, and `migration list` cannot detect
it. Those five files were restored byte-identical and the filters landed here as
`create or replace`, preserving every signature, OUT column name, security mode
and search_path pin. What was actually broken until this shipped:
`workspace_stats` counted deleted AND archived events, so the Active/Upcoming
tiles disagreed with the listing on sight; `workspace_event_stats` returned
chips for deleted events; `event_publish_fee_cents` priced them; and
**`publish_paid_event` would pay for and publish a soft-deleted event** —
corrected target, since 0014 had moved the real body to
`app.publish_paid_event` and left `public` a thin wrapper.
`events_within_radius` gained an explicit `archived_at is null` because the
policy's member branch deliberately permits archived, so a host was seeing their
own archived listing on Explore. `event_detail` takes `deleted_at is null` only
— archived must stay openable by its owner or the Workspace archived rows become
dead links.
0021 anon grants for the lifecycle columns (**APPLIED 2026-07-30**, hotfix).
0020 broke the signed-out storefront: both `events_within_radius` and
`event_detail` returned `42501 permission denied for table events` for anon.
An RLS POLICY expression is evaluated internally and needs no caller column
privilege — which is why 0019's policy had referenced these columns for anon
since it shipped — but a **SECURITY INVOKER function body is the caller's own
query**, and every column it touches is privilege-checked, including ones that
appear only in a WHERE clause. 0019 had granted the two columns to
`authenticated` only. Granting anon SELECT leaks nothing: RLS already restricts
anon to rows where both are NULL.
0022 attendee-history exception (**APPLIED 2026-08-02** — amends Architecture
Decision 8). New definer `app.has_attendance(event_id)` (granted to **anon and
authenticated**, load-bearing: the policy carries no `TO` clause, so an anon
caller without EXECUTE would repeat the 0021 outage). `events_select_public`
gains a third branch — published/cancelled AND
`coalesce(ends_at, starts_at + interval '3 hours') < now()` AND
`has_attendance(id)` — admitting an archived or deleted event to the person who
actually attended it, after it ended. The ended test mirrors `eventCountdown`
exactly; drift would let a row through that the client then files under an
upcoming bucket. `event_categories_select_public` got the same branch so a
history ticket does not arrive with its category chips stripped;
`event_vendors` deliberately did not — vendors describe a live market, not a
record of having gone. Verified anon feed/detail/direct-read all still healthy
immediately after apply. Behavioral suite (27 assertions) in
`scripts/qa-0019-delete-archive.sql`.
0023 organizer profile read path (**APPLIED 2026-08-02**) and 0024
update_workspace_profile (**APPLIED 2026-08-03**) are applied but have NO entry
in this log — gap noticed 2026-08-13 while adding 0025, not yet filled. Tracked
as an open item in SPARKED_CODE_STAGE_TRACKER.md; this marker stays until the
entries land, so the hole is visible where a reader looks for it.
0025 grant hardening — REVOKES ONLY (**APPLIED 2026-08-10**; audited and
committed 2026-08-13). Nine privilege revokes, zero grants: PUBLIC/anon EXECUTE
off the three 0019 wrappers (`delete_event`, `archive_event`,
`unarchive_event`) and off `app.event_publish_fee_cents`; PUBLIC EXECUTE off
`app.duration_band`; `insert (rsvp_count)`, `insert (updated_at)` and
`update (updated_at)` off `public.events`; and the TABLE-level UPDATE off
`public.profiles`. Root cause of the three column revokes: 0011 wrote ONE
18-column list and used it for BOTH the SELECT and the INSERT grant on
`events` — correct as a read list, too wide as a write list. The UPDATE grant
two statements later WAS narrowed by hand, so the thinking was done and the
INSERT list simply never received it. **A read list and a write list answer
different questions and must be authored separately even when they look
identical at the moment of writing.** `profiles_update_own` is deliberately
left in place and is now dead — kept as the safety net if UPDATE is ever
re-granted, same reasoning as 0024's `workspaces_update_owner`. F1
RE-CONFIRMED: `events.status` and `events.cancelled_at` stay client-writable;
the guard that belongs there is a TRIGGER, not a revoke, and it lands with real
Stripe (0004_payments batch).
**First full run of the per-arc privilege audit gate, and it passed.** Pre-arc
baseline `supabase/audits/baselines/2026-08-10-pre-grant-hardening.md`,
post-arc `2026-08-13-post-grant-hardening.md`, diffed: nine deltas, every one
traced to a named revoke statement, zero additions, sections 2/3/5/6/7/8
identical. Behavioral verification (audit section 9) run by hand BEFORE the
commit — incognito feed + event detail + organizer profile, then host-side paid
publish end to end, archive, unarchive, delete, RSVP count increments, and
`updated_at` still stamping on update. All passed; the last two matter most,
since statements 6-8 revoke client privileges on trigger-maintained columns.
**No `qa-0025` script, deliberately** — the migration only removes privileges
and adds no behavior to assert, so the post-arc diff plus the section 9 run ARE
its verification. An arc that adds or changes behavior does not get that
exemption.
The gate also caught two defects in the audit TOOL on its first real use:
sections 1 and 5 ordered by fewer columns than they selected, so LIMIT/OFFSET
paging over tied rows silently skipped and duplicated them; and the SQL
Editor's 100-row cap truncated section 1 three separate times before anyone
noticed — in EVERY export format, not only on copy, which is what that file's
old note wrongly claimed. Both fixed in `supabase/audits/privilege_audit.sql`
(total ORDER BYs, paging procedure with an explicit terminating condition,
`count(*)` companion queries for sections 1 and 5, and a tiebreaker on
section 4 before it crosses 100), plus a defect-history header so the next
reader does not simplify them back out.
**THE PRIVILEGE HARDENING ARC IS THREE MIGRATIONS** and 0025 is the first —
named here the way `0004_payments` is, so the other two can be looked up before
they exist. Full detail and checkboxes in SPARKED_CODE_STAGE_TRACKER.md, "ARC:
Privilege hardening (migrations 1-3)"; the Curbside anonymity arc waits on all
three verifying green.
`0025_grant_hardening_revokes` — APPLIED 2026-08-10, above.
`0026_default_privilege_revokes` — APPLIED 2026-08-13, entry below.
`0027_wrapper_search_path_pins` — APPLIED 2026-08-15, entry below. 0026 and
0027 are the expected next file numbers; if something lands between, the NAME is
the anchor, not the number.
**THE PRIVILEGE HARDENING ARC IS COMPLETE** — all three applied, audited and
green: 0025 (2026-08-10), 0026 (2026-08-13), 0027 (2026-08-15). The Curbside
anonymity arc, which waited on all three verifying, is unblocked.
0026 default-privilege revokes — REVOKES ONLY (**APPLIED 2026-08-13**;
behaviorally verified and committed 2026-08-15). Migration 2 of the privilege
hardening arc. Removes TRUNCATE, TRIGGER, REFERENCES and MAINTAIN from `anon`
and `authenticated` on `public`, in two parts that are both required and
neither sufficient. **PART A** — `alter default privileges for role postgres in
schema public revoke ... on tables` for each role, killing the entries that
MINT this residue on every newly created table; PART B alone would be undone by
the next `create table`. **PART B** — `revoke ... on all tables in schema
public` for each role, clearing what the twelve existing tables already carry;
PART A alone leaves all twelve dirty. Then `notify pgrst, 'reload schema'`, so
the catalog the audit reads and the API verification reads cannot describe
different pictures at the same moment.
**These four privileges were never granted by this repo.** No migration here
names them; they arrive from Supabase's project-level ALTER DEFAULT PRIVILEGES,
the mechanism behind the dashboard's "Automatically expose new tables and
functions" toggle, which grants the full table privilege set to the client
roles on every table created in `public`. That is why fixing this per-table is
symptom treatment and why PART A comes first in the file.
**TRUNCATE is the one that matters, because RLS does not apply to it.** RLS
filters rows for SELECT/INSERT/UPDATE/DELETE; TRUNCATE is table-level and a
role holding it empties the table in full no matter how restrictive the
policies are. **Every "the policy protects it" argument in this codebase is
false for this one privilege.** The table where that bites is
`public.curbside_quota_ledger` — the immutable consumption record behind
Architecture Decision 8, written only by `app.consume_curbside_credit()` on an
AFTER trigger, select-own policy, no write policy and no write grant, FKs
`ON DELETE SET NULL` precisely so deleting an event cannot erase the evidence a
credit was spent. That whole design exists to stop delete-and-recreate quota
farming, and a reachable TRUNCATE discards it in one statement.
**Latent, not live — revoked anyway.** PostgREST exposes no TRUNCATE route, so
no anon or authenticated caller could reach any of the four through the API as
configured. Nothing here was an open hole. It is revoked because the privilege
is the wrong thing to be holding, and because "reachable but currently
harmless" is how the previous privilege incidents in this build began; the gap
between latent and live is one configuration change wide, made by someone with
no reason to read that migration.
**THE SOURCE IS STILL OPEN — the toggle is ON.** A migration cannot turn off
"Automatically expose new tables and functions" (Dashboard → Settings → API);
it is a project setting and a FOUNDER-OWNED action, alongside the service-role
key and key rotation. **While it is on, this residue can come back.** Treat
PART A as a repair, not a seal, and expect section 5 of the per-arc audit to be
what catches a reappearance.
**Documented non-target:** the `supabase_admin` default-privilege entry for
`public` tables still carries all eight privileges for both client roles. Not
an unexplained delta. Altering it needs `ALTER DEFAULT PRIVILEGES FOR ROLE
supabase_admin`, which requires membership in that role; migrations apply as
`postgres`, neither superuser nor a member, so the statement would fail 42501
and abort the migration — converting a known gap into a broken deploy. Default
privileges are selected by the role that CREATES the object, and every table
here is created by a migration running as `postgres`, so the entry 0026 did
remove is the one that fires for this repo's tables. Closing the remainder
needs the toggle off. Also unchanged and also correct: `postgres` and
`service_role` keep theirs — 0026 revoked from `anon` and `authenticated` only.
**Post-arc diff clean: 104 removals, zero additions.** Pre-arc source is
`supabase/audits/baselines/2026-08-13-post-grant-hardening.md`, the post-arc
baseline of 0025 — correct rather than a substitute, because no migration ran
between the two exports. Post-arc
`supabase/audits/baselines/2026-08-13-post-default-privileges.md`. Section 1
211 → 115 (**−96**, exactly 12 tables × 4 privileges × 2 roles, split 48/48);
section 5 276 → 268 (**−8**, both `postgres` entries vanishing entirely, which
is what happens when an entry's whole privilege set is revoked). Sections
2/3/4/6/7/8 byte-identical. **No SELECT, INSERT, UPDATE or DELETE row was
removed** — the column grants the signed-out storefront reads through are
intact. **No `qa-0026` script, deliberately**, same exemption as 0025: the
migration only removes privileges and adds no behavior to assert.
**No separate `2026-08-13-pre-default-privileges.md` was written, and none
should be.** 0026 was applied before a dedicated pre-arc export was taken, so a
file under that name would have captured the POST-0026 state — and diffing this
arc against it would have produced an empty delta and **reported a clean arc
while checking nothing.** A mistimed export reading as a passing run is the
exact failure the gate exists to prevent; the dated 0025 post-baseline is the
real pre-0026 record.
**Two export traps, recorded for whoever diffs the next one.** (1) Sections 1
and 5 both still exceed the SQL Editor's silent 100-row cap and were paged and
concatenated; both totals match the counts predicted from the migration BEFORE
it was applied (211 − 96 = 115, 276 − 8 = 268), which is the arithmetic
completeness check sections 1A and 5A exist to provide — a truncated section 1
would have landed on 100, a truncated section 5 on 100 or 200. (2) **Do not
trust a naive `diff` against the pre-arc file.** Section 1 there was
concatenated from pages whose markdown column WIDTHS differ, so a line-by-line
diff reports dozens of paired changes that are pure whitespace, including
apparent removals of SELECT/INSERT/UPDATE/DELETE rows that were never touched.
Normalise each row (split on `|`, trim every field) and sort first. The first
pass of this very diff produced exactly that false alarm.
**Behavioral verification (audit section 9) run by hand 2026-08-15, before the
commit — passed, no behavior change.** Signed-out in incognito: Explore feed,
event detail, organizer profile reached from a paid event. Signed in: publish,
archive, unarchive, delete. The prediction was that nothing would move, since
none of the four privileges appears in a PostgREST route and no SELECT or
EXECUTE was touched — but that argument is not what verifies the arc, the run
is. Section 9 exists because the 0020 → 0021 outage was catalog-clean too.
**Migrations apply from files via `npx supabase db push --linked`, never
pasted.** **The Supabase CLI is PINNED to 2.109.1 at the repo root**
(`package.json` + lockfile, `878154b`, 2026-11-04): a bare `npx supabase`
fetched 3.0.0 that day. The root `.npmrc` sets `ignore-scripts=true`, like
`apps/mobile` (the CLI ships its binary through per-platform packages, no
install scripts). Remote history verified matching the repo 2026-08-02, all 22 rows
`local == remote` (0013 had drifted from a dashboard paste and was repaired
with `migration repair --status applied`). **`migration list` compares VERSION
NUMBERS, never file contents** — it reported a clean all-green throughout the
0020 drift described above, so an all-green list proves the same migrations ran,
never that the repo describes the live schema. Editing an applied migration is
now a named rule in CLAUDE.md. **Advisor baseline CORRECTED 2026-08-13: 0
errors / 6 warnings.** This line recorded 0/3 from 2026-07-09 until the
correction, and the 0/3 was carried forward unchallenged in every entry that
cited it. Three warnings are the long-accepted ones (SCHEMA_PLAN §10.7 — two
rls_auto_enable platform warnings + leaked-password protection, Pro-gated on
the Free plan; DECIDED 2026-07-09: enable with the launch-prep Pro upgrade).
The other three are `function_search_path_mutable` on the three 0019 wrappers
(`public.delete_event`, `public.archive_event`, `public.unarchive_event`),
unfixed since 0019 shipped and **scheduled for
`0027_wrapper_search_path_pins`**, migration 3 of the privilege hardening arc
(named in the 0025 entry above, tracked in SPARKED_CODE_STAGE_TRACKER.md).
Corroborated
independently by section 4 of the post-0025 audit baseline: those three are the
ONLY functions in the database whose `config` reads `(NONE - INHERITS CALLER)`
— every other function pins `search_path`. Note the audit file already flags
this shape as a finding ("security_definer=false AND config='(NONE)' ->
convention break"), so the fact was visible in the pre-arc baseline too; a
stale summary line is what kept it from being counted. Historical entries below
that cite "0/3" describe what was believed at the time and are left as written.
0027 wrapper search_path pins (**APPLIED 2026-08-15**; verified and committed
the same day). Migration 3 of the privilege hardening arc, and the one that
CLOSES it. Three `create or replace function` statements pinning
`set search_path = public, app` on the 0019 public wrappers
`public.delete_event`, `public.archive_event` and `public.unarchive_event` —
the last three functions in the database whose `config` read
`(NONE - INHERITS CALLER)`, unpinned since 0019 shipped on 2026-07-30. Bodies,
signatures, `event_id` argument names (load-bearing for PostgREST), return
types, `language sql`, `security invoker` and the absent volatility keyword are
reproduced from 0019 verbatim; the added line is the only difference, so a body
drift could not hide inside a search_path fix. Then
`notify pgrst, 'reload schema'`.
**Grant surface: UNCHANGED — no grant added, none removed.** The implicit-grant
trap does not apply here: Postgres mints the default PUBLIC EXECUTE on CREATE of
a NEW function, and all three already existed, so `create or replace` mints
nothing.
**The ACL question, asked in the migration header and answered by the diff:
PRESERVED.** `create or replace function` keeps the existing ACL, so 0025's
revoke of PUBLIC EXECUTE on these same three wrappers survived all three
replacements — section 4 still reads `postgres:EXECUTE, authenticated:EXECUTE`,
and the catalog `proacl` is `{postgres=X/postgres,authenticated=X/postgres}`
with no bare `=X/postgres` entry. **No defensive revokes were written into
0027, deliberately**: re-adding 0025's statements would have made the outcome
unobservable, since the diff would come back clean whether the ACL was preserved
or silently reset. Had it reset, that was a finding worth having.
**Post-arc diff clean: three cells changed, zero rows added, zero removed.**
Pre-arc source is `supabase/audits/baselines/2026-08-13-post-default-privileges.md`,
the post-arc baseline of 0026 — correct rather than a substitute, because no
migration ran between the two exports. Post-arc
`supabase/audits/baselines/2026-08-15-post-wrapper-search-path.md`. The entire
delta is the `config` column on three section-4 rows, `(NONE - INHERITS CALLER)`
→ `search_path=public, app`; `execute_grants` unchanged on all three; sections
1/2/3/5/6/7/8 byte-identical (115 / 13 / 0 / 37 / 268 / 4 / 19 / 29 rows, every
count matching 0026's post numbers). `(NONE - INHERITS CALLER)` now appears
NOWHERE in section 4. Unusually, the two exports were byte-identical outside
those three rows, so the whitespace hazard 0026 documented did not bite —
a property of these two exports' column widths, not of the process; normalise
before diffing anyway.
**This arc got a REAL behavioral check, and 0025/0026 did not.** Both of those
were revokes only, exempt from a `qa-NNNN` script because they add no behavior
to assert. **0027 REPLACES function definitions, so it is not exempt** — a
replacement fails in ways a revoke cannot (drifted body, changed signature, an
argument name PostgREST routes on). Run by hand signed in as the workspace
owner: archive → left the storefront → unarchive → returned → delete → gone.
All three wrappers work, no behavior change.
**Advisor now reads 0 errors / 3 warnings, down from 6 — SUPERSEDES the 0/6
recorded in the 0026 entry above**, which was correct until this migration. The
three `function_search_path_mutable` warnings are gone; the three that remain
are the long-accepted ones (two `rls_auto_enable` platform entries + leaked-
password protection, Pro-gated, deferred to the launch-prep upgrade). **This is
the number that makes the corrected baseline true rather than merely accurate**
— it read 0/3 in this document from 2026-07-09 while the database said 0/6, and
it now says 0/3 because the database does.
0028 read paths to app-definer (**APPLIED 2026-08-16**; behaviorally verified
and committed the same day, **not pushed**). **Migration 1 of 2 in the Curbside
anonymity arc** — the arc that waited on the privilege hardening arc and was
unblocked by 0027. `public.events_within_radius` and `public.event_detail` move
onto the `app`-definer / `public`-invoker convention: `app.<name>` SECURITY
DEFINER holds the body, `public.<name>` SECURITY INVOKER is a thin wrapper,
matching `public.workspace_stats` (0015) and `public.organizer_profile` (0023).
Bodies reproduced from 0020 PART E and 0023 PART C, which is what the catalog
held — read back through `pg_get_functiondef` before writing, no drift.
`language sql stable` on all four, return types reproduced column-for-column
(11 and 16), `create or replace` on both wrappers and never drop + create, so
their ACLs survive. `search_path` on both definers is **`public, app,
extensions`** — `extensions` is load-bearing, PostGIS moved there in 0003 and
dropping it breaks `st_dwithin` / `st_distance` / `st_setsrid` / `st_makepoint`
and empties the feed with no obvious cause; matches `app.publish_paid_event`.
**IT CHANGES NO BEHAVIOR AND IT IS NOT A FEATURE. It is preparation.** 0029
revokes anon SELECT on `events.workspace_id`; both functions touch that column
(`event_detail` returns it masked, `events_within_radius` uses it in a JOIN
predicate). A SECURITY INVOKER body is the CALLER's own query and Postgres
privilege-checks every column it touches, **including ones that appear only in a
join or a WHERE clause** — an RLS policy expression is evaluated internally and
needs no such privilege, which is why the policy has referenced these columns
for anon since 0019 without incident. That asymmetry IS the 0020 → 0021 outage.
Running the bodies as owner stops the column-grant check, and 0029's revoke
becomes survivable.
**THE REASONING THAT WOULD NOT HAVE SURVIVED A WEEK, and the one place this
migration is not verbatim: SECURITY DEFINER BYPASSES RLS.** The brief said
reproduce the bodies verbatim, and for `event_detail` that would have been a
leak. Its only filters are `deleted_at is null` and the id match; **everything
else that hides a row comes from `events_select_public`**. Moved verbatim onto a
definer it leaves the policy behind, and drafts, `pending_payment` rows and
archived events become fetchable by anyone holding the id — **an archived
event's id being exactly the id that was in every share link while it was
live**, so archive would stop meaning "off my storefront" the moment this
shipped. PART C therefore transcribes the policy's three branches (0022 PART B)
into the body: the host and their team, the storefront, the attendee's own
history. That is not an addition to the rule, it is the rule following the body
— **a definer's filters ARE the visibility rule and have to be complete on
their own**, stated in 0023 and true again here. Returned set unchanged for
every caller.
**`events_within_radius` needed NO such transcription, and the reason is worth
keeping** so nobody "fixes" it later for symmetry: its own filters
(`deleted_at is null and archived_at is null and status = 'published'`) are
**strictly narrower than every policy branch that could admit its rows** —
every row it keeps already satisfies the storefront branch, so RLS was never
removing anything the body had not already removed. Definer and invoker return
the identical set. The `workspaces` join is `using(true)` and the
`event_categories` subquery's policy carries the same branches keyed on a parent
event that has already passed. One of the two needed the policy transcribed and
the other did not; the difference is whether the body's own filters imply a
policy branch, not which convention the function is on.
**THE ENDED TEST NOW LIVES IN FOUR PLACES AND MUST NOT DRIFT.**
`coalesce(ends_at, starts_at + interval '3 hours') < now()` appears in
`events_select_public` (0022, the source of truth), `app.organizer_profile`
(0023), `app.event_detail` (0028 branch 3) and `eventCountdown`
(`lib/eventTime.ts`, the client). The 3-hour fallback IS the grace window for an
event with no `ends_at`. A change to the window or the fallback column has to
land in all four at once — drift lets a row read ENDED in one and not another,
which is how a withdrawn listing surfaces in a Tonight bucket, precisely the
state Architecture Decision 8's table forbids. Named together in the PART C
comment so the next reader meets the hazard where they meet the expression.
**Masking unchanged**: `organizer_name` nulled on `curbside_anonymous` in both
functions, `workspace_id` nulled on `curbside_anonymous` in `event_detail`. The
direct-table-read gap is still open — **that is 0029's job and the reason this
arc has two migrations.** `event_detail` still filters `deleted_at` only, and
deliberately NOT `archived_at` or `status`, so cancelled and archived events stay
reachable by direct link for the callers entitled to them (0020 PART F); the
unconditional `deleted_at is null` beside a policy branch 3 that does not test it
is the intentional asymmetry that renders a deleted-and-ended row INERT in an
attendee's Past rather than openable.
**Grant surface: two EXECUTE grants, both on NEWLY CREATED objects, nothing
existing touched.** `app.events_within_radius` → `anon, authenticated`, consumed
by the public wrapper, which is INVOKER and therefore runs as the caller —
signed-out Explore feed. `app.event_detail` → `anon, authenticated`, same shape
— signed-out event detail and every shared listing link. **anon is REQUIRED on
both, not merely tolerated**, the same load-bearing grant as
`app.organizer_profile` (0023) and `app.has_attendance` (0022), and its absence
would reproduce 0021 from the other direction. Each is preceded by
`revoke all ... from public`, removing the PUBLIC EXECUTE **Postgres mints
implicitly on CREATE of a new function** — the implicit-grant trap that does not
apply to `create or replace` (0027) but does apply here. No existing grant added
or removed; no revoke at all, that is 0029.
**Two deltas the post-arc diff should show on EXISTING rows, both deliberate:**
the wrapper `search_path` moves `public, extensions` → `public, app` on both
(the bodies touch no PostGIS and no table — they call one schema-qualified
function each — and it matches the sibling wrappers), and nothing else. Section
4 additionally gains two `app` rows for the new definers. **Noted and NOT acted
on:** both public wrappers still carry `PUBLIC:EXECUTE` alongside
`postgres`/`anon`/`authenticated`, unlike the three 0019 wrappers that 0025
stripped. `create or replace` preserves it, which is correct here — a revoke is
0029's lane and writing one into this file would have made the ACL-preservation
question unobservable, 0027's reasoning.
**Behavioral pass run by hand against the linked project, all three branches
exercised.** Branch 2, signed out: feed loads, published events open including
ENDED ones (still published with `archived_at` null, correctly admitted). Signed
out, archived event fetched by direct id: returns nothing — the predicate
filters, confirmed against a real archived event id with the dev server verified
reachable first, so an empty result could not be mistaken for a dead server.
Branch 1: host viewing their own archived event renders. Branch 3: an ended
event owned by ANOTHER workspace and RSVP'd by the tester still opens from the
attendee side, RSVP and un-RSVP both working. **Drafts are not testable through
the UI and this is stated rather than glossed** — no draft id is ever surfaced
(the wizard's URL is `/create/event` throughout and a row id exists only after
insert), so the assurance is structural: `status = 'draft'` fails all three
branches.
**NO POST-ARC AUDIT AND NO `qa-0028` SCRIPT YET, deliberately, and neither is a
skip.** The arc is two migrations; the post-arc export and its diff cover 0028
and 0029 together, against pre-arc baseline
`supabase/audits/baselines/2026-08-15-post-wrapper-search-path.md` — the post-arc
baseline of 0027, correct rather than a substitute because no migration ran
between it and 0028. **The behavioral SQL suite is OWED and lands with 0029**,
and 0028 does not qualify for the 0025/0026 revokes-only exemption: it REPLACES
function definitions, which fails in ways a revoke cannot (drifted body, changed
signature, an argument name PostgREST routes on) — 0027's ruling, applied here.
The hand-run above is verification, not a substitute for the suite.
**Committed 2026-08-16 as `7c63cc3`, NOT pushed** — the push waits on 0029 and
the post-arc diff that covers both. (Both dates in this entry read 2026-08-15
when first written and were corrected to 2026-08-16 on the day, when the file
version `20260816000029` made the off-by-one visible. The log's value is being
accurate about WHEN things happened; 0027 was the 08-15 migration, not these.)
0029 revoke anon SELECT on events.workspace_id (**APPLIED 2026-08-16**;
behaviorally verified and committed the same day). **Migration 2 of 2 in the
Curbside anonymity arc, and the one that CLOSES it.** One statement naming one
role: `revoke select (workspace_id) on public.events from anon`. Then
`notify pgrst, 'reload schema'`, because PostgREST builds its queries from a
cached view of column privileges and would otherwise keep offering the column
and the embed until its next periodic refresh.
**WHAT IT CLOSES.** An anonymous caller holding nothing but the public anon key
could issue
`GET /rest/v1/events?select=id,curbside_anonymous,workspace_id,workspaces(name)`
and resolve an anonymous Curbside post to its owning workspace and organizer
name in a single request. `workspaces_select_public` is USING (true) and anon
holds SELECT on `workspaces.name` (0015) — both deliberate, the Organizer
Profile is a public surface — so the join finished the job unaided. **The RPCs
were never the hole**: 0009 masks the name and 0023 nulls `workspace_id` in RPC
output. The DIRECT TABLE READ was the uncovered path, and it made the mask a
formality for anyone who skipped the app.
**THE FLAG WAS NOT EVEN NEEDED, which is why this closes more than the case it
was written for.** `curbside_anonymous` narrows the search but is not required:
grouping ANY two events by `workspace_id` links them to the same poster, and any
one of them that is not anonymous carries the name. The exposure was never
"anonymous posts are deanonymizable" — it was that **every event on the table
carried a correlatable owner key**. This closes the whole CORRELATION CLASS.
**WHY IT WAS SAFE ONLY AFTER 0028.** Both public read paths touch the column —
`events_within_radius` joins `workspaces` ON it, `event_detail` returns it
masked. While those were SECURITY INVOKER their bodies were the CALLER's own
query, and either would have raised `42501 permission denied for table events`
for anon the moment the grant went away. That is the 0020 → 0021 outage exactly.
0028 moved both onto `app` definers that run as owner and no longer consult the
caller's column grants. **The ordering was recorded NON-NEGOTIABLE in the
tracker before either file was written**, and verified between them rather than
assumed.
**VERIFIED LIVE, anon side, probed through the REST API against the linked
project from the running dev server with the session confirmed signed out**
(zero console errors, no auth token). Five probes: the direct
`select=id,curbside_anonymous,workspace_id` → **42501**; the full
deanonymization query above → **42501**; the forward embed
`events?select=workspaces(name)` → **42501**; the REVERSE embed
`workspaces?select=events(id)` → **42501**; and a CONTROL
`select=id,title,starts_at` → **200 with rows**. The reverse-embed result
confirmed a claim the migration header asserted and nothing had yet checked —
both embed directions resolve through the same FK column. The control is what
proves the revoke is surgical rather than a blanket denial.
**Storefront intact, same run:** feed 11 rows with PostGIS distances computing
(0.4 / 1.2 / 3.38 mi, which also confirms `extensions` on the 0028 definers'
search_path); `event_detail` returns **null organizer_name AND null
workspace_id** on an anonymous post and both populated on a named one;
`organizer_profile` still reachable from the id `event_detail` hands back;
the archived event by direct id returns **zero rows rather than an error**. The
feed RPC returned exactly 3 masked rows while the rendered DOM showed exactly 3
"Local host" cards — **two independent surfaces agreeing**, which is the check
a single-source assertion cannot give you.
**Signed-in side verified by hand**, and the first two matter most because they
are the paths that depend on the grant this migration deliberately did NOT
touch: Saved renders and taps through to detail (the `workspaces(name)` embed at
`saved.tsx:187`); Workspace stats AND listings populate (the
`.eq('workspace_id', …)` filter at `workspace.tsx:501`); an archived event opens
from Workspace Past (branch 1); an ended RSVP'd event opens from Saved
(branch 3).
**WHAT IT DELIBERATELY DOES NOT CLOSE, and this is a limit rather than a
finished job: `authenticated` RETAINS SELECT on `events.workspace_id`.** In
plain terms — **an anonymous Curbside post is now protected against anyone
holding the anon key, and remains correlatable by anyone holding an account.
Accounts are free.** Revoking it there too requires converting the host-side
reads that filter or embed on that column onto definers FIRST: `saved.tsx`
(the embed), `workspace.tsx` (the filter), plus the Me hub and checkout reads
beside them. Each is its own outage path with its own verification, and bundling
four of them into an arc that already carried one conversion is **exactly how
the 0020 sequence happened** — several read paths changed at once, one of them
checked nothing, and the storefront went down for anon. Tracked as its own item
in SPARKED_CODE_STAGE_TRACKER.md; **this entry must not be read as the gap being
closed.**
**Attribution is UNCHANGED.** This removes a read privilege from one role, not
the attribution itself: `workspace_id` is still written at insert, still
immutable (0011 withholds it from the UPDATE grant), and still the FK that
moderation, the quota ledger and any lawful request read through. 0009's ruling
stands and is now true over the API as well as the UI.
**Behavioral suite: `scripts/qa-0028-0029-curbside-anonymity.sql`.** This arc
does NOT get 0025/0026's revokes-only exemption — 0028 replaced function
definitions and moved a visibility rule out of a policy and into a function
body, which fails in ways a revoke cannot. Post-arc audit diffed against
`supabase/audits/baselines/2026-08-15-post-wrapper-search-path.md`, the post-arc
baseline of 0027 — correct rather than a substitute, because no migration ran
between it and 0028. Expected deltas, all four named: two new `app` rows in
section 4 (the 0028 definers), the `config` cell on the two existing `public`
rows moving `search_path=public, extensions` → `public, app`, and section 1
losing exactly one row (`events | workspace_id | anon | SELECT`, 20 → 19 anon
column grants on `events`, total 115 → 114). Anything else is a finding.
0030 Curbside history does not survive (**APPLIED 2026-09-02**; committed
`0924890` 2026-09-08). **Arc C PART 2, landed FIRST** — see the corrected part
numbers under Architecture Decision 8. Implements the 2026-08-25 ruling: an
ended CURBSIDE event leaves public reach entirely — feed, search, detail by
direct link, and the attendee's Saved → Past — while the host keeps it in
Workspace. Amends 0022's attendee-history rule for Curbside ONLY; paid tiers
untouched. ONE new function, `app.curbside_expired(text, timestamptz,
timestamptz)` — `tier_id = 'curbside' AND coalesce(ends_at, starts_at +
interval '3 hours') < now()`, STABLE, SECURITY INVOKER, `search_path = public,
app` — the single definition of the rule, called at EIGHT sites across FIVE
objects: `events_select_public` and `event_categories_select_public`
(drop + create, guard on branches 2 and 3, **branch 1 deliberately untouched**
— it is what preserves the host's own ended posts in Workspace);
`app.events_within_radius(3)` (one added predicate, which also covers Explore
search's widened overflow read); `app.event_detail` (guard on the two
non-member branches — the "by direct link" closure); `app.organizer_profile`
(guard in the `visible` CTE, beside but distinct from 0009's
`not curbside_anonymous`). All three functions `create or replace` on
byte-identical signatures, so every ACL preserved. **Grant surface: one
addition** — the new function's implicit PUBLIC EXECUTE revoked, EXECUTE
granted to `anon, authenticated` (REQUIRED: a policy expression calling a
function needs the caller to hold EXECUTE, 0001's `is_member` / 0022's
`has_attendance` shape). No `notify pgrst` — no signature changed. Its header
also corrects 0028's stale "four places" count for the ENDED expression to
FIVE (`me.tsx:576`'s `graceISO` is the fifth) and introduces the helper so
this migration takes SQL occurrences to 5 rather than 12. Post-arc diff against
`supabase/audits/baselines/2026-09-02-pre-curbside-history.md` (`fd7be58`):
Section 4 40 → 41 (`app.curbside_expired`), Section 8 `events_select_public`
748 → 880 chars (the two guard calls); the Section 1 and 6 deltas are defects
in the PRE-ARC export, not privilege changes (tracker, STANDING PROCEDURES).
Post-arc `2026-09-02-post-curbside-history.md`. **Suite 45/45**,
`scripts/qa-0030-curbside-history.sql`, half of it negative controls.
**⚠️ ITS HEADER CARRIES THE INVERTED ARC C PART LABELS AT LINES 87 AND 233**
("Arc C Part 2 — the date bounds") **AND CANNOT BE CORRECTED** — the migration
is applied, and CLAUDE.md's immutability rule covers comments as well as code.
Line 2, "Migration 1 of 2 in Arc C", is accurate: landing order. The
correction lives in the Architecture Decision 8 paragraph and in the tracker's
corrections-index item ("ADD A 'CORRECTIONS TO APPLIED MIGRATIONS' SECTION",
DOC RECONCILIATION), which lists both lines.
0031 date range bounds on the Explore feed (**APPLIED 2026-09-09**; committed
`6ae8374` 2026-09-10). **Arc C PART 1, landed SECOND**; its header line 2 says
so and lines 4–11 restate the correction against 0030. Two `timestamptz`
bounds so Explore answers "what is on between these two instants". **The
predicate is an INTERVAL OVERLAP, not a start comparison:**
`coalesce(ends_at, starts_at + interval '3 hours') >= p_from AND starts_at <=
p_to` — `starts_at >= p_from` would drop a multi-day event still running, the
one row a live feed most wants; both halves inclusive. `timestamptz` NOT
`date`: a `date` resolves at midnight in the SESSION timezone, UTC under
PostgREST, so an Arizona "today" would run 5pm yesterday to 5pm today; the
client owns the conversion. **NO 3-ARGUMENT FUNCTION WAS DROPPED, a departure
from the arc as scoped**: the brief specified drop-and-recreate, and neither it
nor the recon COUNTED THE CALL SITES — there were two (`(tabs)/index.tsx`,
`components/ExploreSearch.tsx`), both sending three arguments, with the client
change sequenced after the migration, so a drop would have taken the signed-out
feed and search down between two commits (the 0020 → 0021 shape). So the
5-argument pair was **created ALONGSIDE, deliberately**: PART A
`app.events_within_radius(…, p_from, p_to)` transcribed from 0030 PART D with
the two bounds added; PART B `public.events_within_radius(origin_lat,
origin_lng, radius_miles, window_from, window_to)` as the INVOKER wrapper
(names load-bearing for PostgREST; `window_*` not `starts_*`, which would
imply the broken predicate); PART C the 3-argument app definer becomes a
DELEGATION to the 5-argument one with `-infinity` / `infinity` — the identity
element for this predicate, not a default — so one body serves both and the
Curbside guard cannot drift. No DEFAULTS on the 5-arg form, by 0018's
precedent: a client that forgets a bound gets PGRST202, not an unbounded feed
that includes ended events. **Grant surface: two new objects, four grants** —
`revoke all from public` then `grant execute to anon, authenticated` on each
5-argument function (anon REQUIRED; the wrapper is INVOKER). The 3-argument
pair's ACL preserved by `create or replace`, no defensive re-grant written so
the diff could answer whether it survived. Ends with `notify pgrst, 'reload
schema'`, LOAD-BEARING: once the client's ENDED filter came out, a stale cache
SHOWS ended events. Post-arc diff against
`supabase/audits/baselines/2026-09-09-pre-date-bounds.md` (`b9f5dfa`):
Section 4 41 → 43, the two new functions, `postgres, anon, authenticated` and
no PUBLIC on each; the 3-argument pair neither removed nor changed (the old
public wrapper keeps its 0005 `PUBLIC:EXECUTE`, the new one does not —
deliberate); Sections 1/2/3/5/6/7/8 identical, Section 8 meaningfully unchanged
for the first time under the fixed audit. Post-arc
`2026-09-09-post-date-bounds.md`. **Suite** `scripts/qa-0031-date-bounds.sql`:
Section 1 11/11, Section 3 16/16, 3k/3l the 3-arg and unbounded 5-arg forms
returning the SAME SET (19 rows, zero symmetric difference), 3m 19 unbounded
narrowing to 5 windowed, Section 4 both signatures resolving over PostgREST.
Tracked, not built: `app.event_end_instant(starts_at, ends_at)` — 0031's
inlined grace is the SIXTH SQL occurrence, and the extraction only pays if
`curbside_expired` calls it too, which the fence forbade. Client moved to five
arguments in `017c9c5` (2026-09-11), which also removed `(tabs)/index.tsx`'s
client `hasEnded` filter.
0032 drop the 3-argument `events_within_radius` pair (**APPLIED 2026-09-16**;
committed `f8b72ad` 2026-09-17). **Arc C's closing step. Drops two functions
and creates nothing:** `public.events_within_radius(double precision ×3)` then
`app.events_within_radius(double precision ×3)` — wrapper first, caller before
callee, the reverse of 0031's create order. **The engine does not hold that
order**: both bodies are `as $$ … $$` string bodies, so there is no `pg_depend`
edge; nothing could block the drop (no CASCADE) and nothing enforces the
sequence, which matters the day someone runs the two statements separately.
No `IF EXISTS`, deliberately — an already-missing object means history and
database disagree, and that should fail loudly. **Call-site census BY ARGUMENT
SET, not by name**, because PostgREST resolves an RPC by the exact set of
argument names in the body, so the question is "does anything send three
names": PostgREST call sites 2, both sending FIVE (`(tabs)/index.tsx`,
`components/ExploreSearch.tsx` — re-verified for this entry at :441 and :424);
direct SQL 3-argument calls 15, all in the historical suites qa-0019,
qa-0028-0029, qa-0030 and qa-0031, each now carrying a banner naming 0032 and
stating those calls are retired, not broken (banners re-verified present);
views, policies or bodies depending on either object, 0. Nothing ported —
0031 PART C had already made the 3-arg definer a delegation, so this removes a
wrapper around a wrapper; every filter lives in the 5-argument body. **Grant
surface: nothing added, eight ACL entries removed with their objects, one of
them the point** — `public.events_within_radius(3)`'s `PUBLIC:EXECUTE`, minted
implicitly by 0005 and preserved through 0009/0020/0028's `create or replace`,
was the ONLY PUBLIC execute on any `events_within_radius`; 0031 had revoked
PUBLIC from both 5-arg functions at creation. PUBLIC loses its last execute on
the feed RPC; anon and authenticated lose nothing. Read the diff with that in
hand or the removed grant looks like an incident. Ends with `notify pgrst,
'reload schema'`, LOAD-BEARING: without it PostgREST keeps advertising a
signature that no longer exists. Post-arc diff against
`supabase/audits/baselines/2026-09-15-pre-drop-3arg.md`, confirmed 2026-09-17
(`2026-09-17-post-drop-3arg.md`): Section 4 42 → 40 data rows, the two
functions and nothing else; Sections 1–3 and 5–8 identical. **Suite 23/23**,
`scripts/qa-0032-drop-3arg.sql` — absence via `pg_proc` counts and
`to_regprocedure` (never `has_function_privilege` on a dropped signature,
which raises and takes the grid down), survivors' exact grantee set vs the
baseline, both roles through the 5-arg path plus 42883 on both 3-arg forms,
and the PostgREST 404 PGRST202 probe that proves the notify took.
0033 `app.is_event_member` — the two cross-table policies stop naming a column
the caller cannot read (**APPLIED 2026-09-21**; suite green and post-arc diffed
the same day). **THE CAUSE WAS ONE COLUMN.** `event_vendors_select_public`
(0019) and `event_categories_select_public` (0030) both read
`events.workspace_id` through `exists (select 1 from public.events e where …
app.is_member(e.workspace_id, …))`. A subquery inside a policy is the CALLER's
own query against `events`, privilege-checked per column, and 0029 revoked
`workspace_id` from `anon` on 2026-08-16 — so every anonymous read of either
table raised `42501 permission denied for table events` from that day.
`event_vendors` has a live consumer path (`(tabs)/event/[id].tsx:109`, the
Plus tier's vendor pins and site map) and it failed SILENTLY: the caller takes
only `data`, so the error fell through `?? []` and rendered as "no vendors" for
every signed-out visitor for five weeks. `event_categories` has the identical
shape and no consumer path yet. `events_select_public` reads the same column on
its OWN table and never broke: a policy's references to the table it guards
are not privilege-checked; references to OTHER tables are (`docs/STACK_FACTS.md`
entries 1 and 8). **THE FIX SHAPE.** `app.is_member` was already a definer;
the leak was its ARGUMENT, evaluated by the caller. ONE new function,
`app.is_event_member(p_event_id uuid, p_roles text[]) returns boolean` —
`language sql stable security definer set search_path = public, app` — takes
the EVENT id (a column every role reads), resolves `workspace_id` inside its
own body and delegates to `app.is_member` UNCHANGED. Then TWO `alter policy …
using (…)` statements — ALTER, not drop + create, so the tables were never
unprotected and the diff shows a changed qual rather than remove + add — in
which **exactly one call changes**: `app.is_member(e.workspace_id, array[…])`
→ `app.is_event_member(e.id, array[…])`, the role array identical, every other
token of both predicates reproduced verbatim from 0019 and 0030 PART C. The two
public branches DIFFER (categories carries `deleted_at`, `curbside_expired` and
the attendee-history branch; vendors carries none) and were not unified: this
fixes a privilege bug and changes no visibility semantics. NOT the fix, named
in the header: re-granting `workspace_id` to anon (reverses 0029; the error's
own hint proposes a wider version), and moving `event_vendors` behind an RPC
(0028-pattern tidy-up, a separate decision). **Grant surface: one new
function, two grants, no PUBLIC.** The implicit PUBLIC EXECUTE that CREATE
FUNCTION mints is revoked, then EXECUTE granted to `anon, authenticated` —
CONSUMED BY both altered policies (an RLS expression calling a function needs
the caller to hold EXECUTE; anon is REQUIRED, the storefront is signed out and
the member branch is evaluated for anon on any row the public branch refuses).
The revoke is not boilerplate: `app.is_member` itself still carries
`PUBLIC:EXECUTE` as a tracked pre-launch item, and this arc must not add a
second. Escalation surface stated in the header: one bit — is the caller a
member of this event's workspace — which a member already knows; no row data
crosses. **THE SIX `_members` SIBLINGS** (INSERT/UPDATE/DELETE on both tables)
read `e.workspace_id` the same way for `authenticated` and are NOT broken,
because `authenticated` retains that column; the header records that a future
revoke from `authenticated` must land AFTER they move onto the helper — the
warning 0029 did not have. No `notify pgrst`: nothing in PostgREST's cache
changed. **Post-arc diff against
`supabase/audits/baselines/2026-09-17-post-drop-3arg.md`** (the pre-arc
baseline — no migration ran between; post-arc
`2026-09-21-post-event-member-predicate.md`): Section 4 41 → 42, the one new
function, `definer=true`, `search_path=public, app`, `postgres, anon,
authenticated`, NO PUBLIC; Section 8 exactly TWO `using_md5` changes —
`event_categories_select_public` f6ff7b47… → a51a4139…,
`event_vendors_select_public` 2d84b95f… → 0c5031e1… — and 27 of 29 policies
byte-identical on both hashes, all six `_members` siblings among them;
Sections 1/2/3/5/6/7 identical (114/13/0/268/4/19). **METHOD, worth keeping:
compare the md5 columns, not the rendered rows.** The raw text diff showed
ALL of Section 8 as changed — the longer expressions re-padded every column —
and only the hash comparison separated two real changes from 27 phantom ones.
**Suite `scripts/qa-0033-event-member-predicate.sql`: Section 1 12/12,
Section 2 18/18** — the first suite in this project written per ROLE AND PER
POLICY BRANCH (CLAUDE.md, "Catalog-verified is not behaviour-verified"): 2b/2c
anon reads vendors and categories on a published Plus event, `n=2` (was `ERR
42501` since 0029); 2d/2e anon on a DRAFT, `n=0` and NO ERROR — the member
branch evaluated for anon and false, which a published row cannot prove (the
OR short-circuits), and the world-readable control in the same query; 2f–2i
the stranger, public yes / member no; 2j/2k the host sees the draft's rows
through the helper, which cannot pass on a NULL `auth.uid()`; **2a asserted
`auth.uid()` resolved to the host BEFORE any member case**, so those rows are
meaningful rather than NULL-user artefacts. One suite fix on first run:
`p.provolatile` is `"char"` and `"char" || text` is ambiguous — cast to text
(committed with the close-out). The false comment at `(tabs)/event/[id].tsx:105`
was replaced in the same commit as the migration with one that cites 0033, the
suite and STACK_FACTS entry 1.
0034 `public.category_preferences` — the storage behind Settings → Interests &
blocks (**APPLIED 2026-09-22**, `20260922000034_category_preferences.sql`,
committed `4a8ec6a`). One row per (user, category) the user HAS an opinion on:
`stance` is `'into'` or `'blocked'` (check constraint), and **Undecided is the
absence of a row** — there is no third value. PK `(user_id, category_id)`;
`user_id` → `profiles(id)` and `category_id` → `categories(id)`, **both ON
DELETE CASCADE** (account deletion takes the preferences; a category row is
never deleted in practice — retirement is `categories.active = false` — but a
stance on a deleted category would mean nothing). No extra index: every read
is user-keyed and the PK's leading column covers it (0006's reasoning for
`saves`). RLS on, **four
own-rows policies** (`category_preferences_{select,insert,update,delete}_own`,
`user_id = auth.uid()`) that reference the **own table only** — no cross-table
subquery, no helper function, so 0033's defect class cannot occur. **Grant
surface: `authenticated` gains SELECT, INSERT, DELETE and UPDATE (`stance`)
only; `anon` gains nothing.** UPDATE is column-scoped because the key columns
are identity, not state — changing either is a delete plus an insert. **No
defensive revokes, deliberately:** a stray default grant must surface in the
post-arc diff as an unexplained delta (which blocks the commit); a revoke
would make it vanish. **Ownership VERIFIED 2026-09-22** — by Jas in the SQL
Editor, and by qa-0034 case 1a ("table exists and is owned by postgres").
**Suite `scripts/qa-0034-category-preferences.sql`: Section 1 12/12, Section 2
30/30, rollback confirmed** (run 2026-09-22 by Jas; result recorded in the
post-arc baseline). **Post-arc diff** against
`2026-09-22-pre-interests-blocks.md` → `2026-09-23-post-interests-blocks.md`
(committed `e2762fe`): deltas **exactly as predicted** — Section 1 114 → 118
(the four new grants), Section 2 13 → 14 (the new table), Section 8 29 → 33
(the four policies), Section 5 268 unchanged, **no `anon` row for the table
anywhere**. Checked 2026-09-28 by counting each section's table rows in both
files (header rows excluded). **ORDER, deliberate: 0034 was committed
(`4a8ec6a`) BEFORE the post-arc audit** — an applied migration must not sit
uncommitted, while the ARC commit still waited for the audit (now a CLAUDE.md
rule). **Client write-path premise SETTLED 2026-09-25:** PostgREST PATCH and
DELETE with `.select()` return the affected rows, and a PATCH matching no row
returns `[]` — which the provider treats as "stale: re-pull, don't revert"
(verified by fetch-wrapper capture, signed in, dev; `lib/interests.tsx:26-35`).

0035 `events.location_approximate` — the flag that a pin is a TOWN centre, not
the address (**APPLIED 2026-11-04**, `20261104000035_location_approximate.sql`,
committed `790fa6b` on apply; arc evidence `27311d0`). Column `boolean not null
default false`. **Grant surface: `authenticated` gains INSERT and UPDATE on the
column only** — the wizard draft insert, its checkout re-entry update, and the
Curbside insert; **no SELECT for anyone, `anon` gains nothing** (the flag is
read only through `event_detail`). `events` has no table-level client grant
that could expose a new column (only `authenticated DELETE`). `app.event_detail`
and `public.event_detail` were **dropped and recreated** with the column
appended — an OUT column is a return-type change — bodies otherwise verbatim
from 0030 / 0028 (hash-verified by the suite). **PUBLIC EXECUTE revoked on
both** (it had sat on `public.event_detail` since 0023's drop + create);
explicit EXECUTE to `anon` + `authenticated`. Pre-apply check: the live bodies'
md5 matched the committed definitions. Applied with the pinned Supabase CLI
2.109.1; `migration list`: all 35 rows `local == remote`. **Suite
`scripts/qa-0035-location-approximate.sql`: Section 1 16/16, Section 2 19/19,
rollback confirmed, 0 rows left** (run 2026-11-04 by Jas). **Post-arc diff**
`2026-11-04-pre-location-approximate.md` → `2026-11-04-post-location-approximate.md`:
**exactly as predicted** — Section 1 118 → 120 (the two column grants; post 1A
= 120), Section 4 `public.event_detail` loses `PUBLIC:EXECUTE`, Section 5 268
unchanged (5A = 268), every other section identical. The pre-arc file records
"1A/5A not captured at the time" with its real row counts.

0036 card read paths return `location_approximate` (**APPLIED 2026-11-06**,
`20261106000036_approx_cards.sql`, committed `b8c0d89` on apply; arc evidence
`07fd7b0`; UI `da300a3`). **Feed pair dropped and recreated** —
`app.events_within_radius` and its `public` wrapper (5-argument form) with
`location_approximate` appended as the 12th OUT column (a return-type change);
bodies otherwise verbatim from 0031 PARTs A/B (hash-verified by the suite).
**`app.organizer_profile` CREATE OR REPLACE**, adding the column to its
`visible` CTE — the `to_jsonb` objects gain the key, so the **return type is
unchanged** and its ACL is preserved; `public.organizer_profile` not touched.
**Grant surface: `authenticated` gains SELECT on `events.location_approximate`**
— consumed by Saved's direct read of `events` (`saved.tsx`); `anon` gains
nothing (Saved is signed-in only). This changes 0035's "no SELECT for anyone".
**No PUBLIC EXECUTE on any of the four functions**; explicit EXECUTE to
`anon` + `authenticated` on the recreated pair. Pre-apply check: the live
bodies' md5 matched the committed definitions. Applied with the pinned CLI
2.109.1; `migration list`: all 36 rows `local == remote`. **Suite
`scripts/qa-0036-approx-cards.sql`: Section 1 14/14, Section 2 20/20,
rollback confirmed, 0 rows left** (run 2026-11-06 by Jas) — feed as anon and
authenticated, profile as anon, Saved's three policy branches plus the host
branch, anon refused the column (42501) with a control. **Post-arc diff**
`2026-11-06-pre-approx-cards.md` → `2026-11-06-post-approx-cards.md`: **one
row added** — Section 1 `public | events | column | location_approximate |
authenticated | SELECT`; **1A 120 → 121, 5A 268 unchanged**; every other
section row-identical, Section 4 included.

0037 account deletion, server side (**APPLIED 2026-11-12**,
`20261112000037_account_deletion.sql`, committed `5185156` on apply; arc
evidence `665e4e6`). **`workspaces.created_by` nullable + FK ON DELETE SET
NULL** (it was NOT NULL / NO ACTION from 0001 and blocked deleting any
workspace creator). **`app.delete_account_workspaces(p_user_id)`** (definer)
+ **`public.delete_account_workspaces(user_id)`** (invoker wrapper): locks the
user's owned workspaces, raises `transfer_ownership_first` if any has another
member, else deletes them; returns (workspaces_deleted, events_deleted);
idempotent. **Grant surface: `service_role` gains EXECUTE on both and USAGE on
schema `app`** (consumed by the delete-account Edge Function); PUBLIC, anon,
authenticated get nothing. **DRIFT, recorded in the migration header:** the
pre-apply check found PART A already live — Jas had run its three ALTER TABLE
statements in the SQL Editor from the migration text in a report, stopping at
CREATE FUNCTION. Nothing else had run; the all-FK comparison (18 rows) showed
no other drift; PART A re-stated the live state on apply. Rule added to
CLAUDE.md: reports give migration PATHS, and migration code is applied only by
the CLI. Applied with the pinned CLI 2.109.1; `migration list`: 37 rows
`local == remote`. **Suite `scripts/qa-0037-account-deletion.sql`: Section 1
10/10, Section 2 33/33, `0 | 0`** (Jas, 2026-11-12). **Post-arc diff**
`2026-11-12-pre-account-deletion.md` → `2026-11-12-post-account-deletion.md`:
**Section 4 +2 rows** (41 → 43); 1A 121 / 5A 268 unchanged; the `app` USAGE
grant and the FK change are invisible to the audit (QA 1h / 1a–1b are their
evidence).

0038 data export (**APPLIED 2026-11-23**, `20261116000038_data_export.sql`,
committed `9825c40` on apply; arc evidence `d4403d0`; Privacy button
`dd2ed7c`). **`app.export_my_data()`** (definer, no arguments, auth.uid()
only; NULL uid raises `not_authenticated` 28000) + **`public.export_my_data()`**
(invoker wrapper) — one jsonb document; contents, column choices and
exclusions in the migration header. **Grant surface: `authenticated` gains
EXECUTE on both** (consumed by the Privacy screen's "Download my data"); PUBLIC
and anon revoked; no schema grant. Pre-apply check: both functions absent.
Applied with the pinned CLI 2.109.1; `migration list`: 38 rows, 0 mismatches.
**Suite `scripts/qa-0038-data-export.sql`: Section 1 5/5, Section 2 23/23,
`0 | 0`** (Jas, 2026-11-23). **Post-arc diff**
`2026-11-23-pre-data-export.md` → `2026-11-23-post-data-export.md`: **Section 4
+2 rows** (43 → 45); 1A 121 / 5A 268 unchanged; every other section
row-identical.

0039 daily hours (**APPLIED 2026-11-24**, `20261124000039_daily_hours.sql`,
committed `6edddd0` on apply; arc evidence `a2dad12`). **`events.hours jsonb`**
(NULL = open the whole span, no default) + **`app.validate_event_hours()`**
behind the BEFORE INSERT OR UPDATE OF hours, starts_at, ends_at trigger
`events_validate_hours`: seven named errors, all 23514, shape and rules in the
migration header. The feed pair and the `event_detail` pair were dropped and
recreated with an `hours` OUT column (an event with hours is in the feed only
if an open window overlaps the date window); `app.organizer_profile` and
`app.export_my_data` replaced in place, ACLs kept. Pricing, the Curbside span
trigger and all "ended" logic untouched. **Grant surface:** `authenticated`
gains SELECT / INSERT / UPDATE on `events.hours` (consumed by the Saved,
Workspace and Me direct reads; the wizard draft and Curbside post; the
wizard's draft re-entry); anon nothing; `app.validate_event_hours` revoked from
PUBLIC, anon and authenticated, `postgres` keeps EXECUTE; the recreated pairs
re-granted to anon + authenticated, PUBLIC revoked. Pre-apply check: **14
rows, all ok** (Jas, 2026-11-24; grid not pasted) — six replaced bodies
matched their committed hashes, five untouched functions matched, the
column, function and trigger absent. Applied with the pinned CLI 2.109.1;
`migration list` after apply: not recorded. **Suite
`scripts/qa-0039-daily-hours.sql`: Section 1 11/11, Section 2 62/62, `0 | 0`**
(Jas, 2026-11-24; Section 2's first run stopped on a fixture error in the
suite, fixed there — 0039 not touched). The suite settled the header's
UNVERIFIED premises: a CHECK cannot hold the cast — FALSE (2a); cannot hold
the subquery — TRUE (2b); a trigger fires without EXECUTE — TRUE (2q, 2aa);
JSON null → SQL NULL — TRUE inside Postgres (2c), through PostgREST not
verified there. **Post-arc diff** `2026-11-24-pre-daily-hours.md` →
`2026-11-24-post-daily-hours.md`: **Section 1 +3 rows** (1A 121 → 124),
**Section 4 +1 row** (45 → 46); 5A 268 unchanged; every other section
row-identical (pre-arc file: 504 data rows identical to
`2026-11-23-post-data-export.md`).

**Auth backend configured (2026-07-09, dashboard only — no app code):**
email confirmations ON; Google OAuth provider ENABLED (GCP web client,
callback `<project>.supabase.co/auth/v1/callback`; secret lives only in the
dashboard, never in repo/chat); redirect allowlist = `sparked://**` (app.json
scheme, standalone builds), `exp://127.0.0.1:8081/--/**` +
`exp://192.168.*.*:8081/--/**` (Expo Go dev), `http://localhost:8081/**`
(Expo web dev). Rate limits left at defaults — NOTE: built-in mailer caps at
2 emails/hr until custom SMTP lands with the email-provider pick.

**App-side auth built (2026-07-09):** tab shell (Explore + Me; Me = the only
auth entry, browsing fully anonymous), persisted sessions (AsyncStorage /
localStorage + AppState token refresh), Google OAuth (web redirect + native
in-app browser w/ deep-link session exchange), auth screen
(signup/login/forgot per design reference), reset-password route, logged-out
Me invitation + signed-in hub (profile name from DB, STATIC workspace
invitation — creation = stage 5). Verified live: Google end-to-end (profiles
trigger fired, 4 real users), persistence across reload, sign-out.
Gotcha for reuse: SVG gradient ids must be useId-generated — url(#id) is
document-global on web and screens stay mounted behind modals.
**Pending: email-confirmation in-app return test** (2/hr built-in mailer cap
hit during testing; retest when the window resets).

**Saves + RSVPs built (2026-07-09):** migration 0006 (saves + rsvps as two
independent tables per the lock, trigger-maintained events.rsvp_count in the
app schema, own-rows RLS — 13/13 behavioral checks PASS via `supabase db
query` role simulation; security advisor baseline intact 0/3). App: engagement
provider (focus-refresh, optimistic toggles), EventStub compact variant +
save/going card buttons, Saved tab (Tonight/This Weekend/Coming Up client-side
grouping), anonymous engagement taps gate to auth. Perf note for the
pre-launch advisor sweep: CLI flags auth_rls_initplan (bare auth.uid()) on
ALL own-rows policies, 0001 + 0006 alike — perf-only, fix in one batch
migration then.

## SCREENS ADDED SINCE THE TABLE ABOVE (all Design-proven)
- **Organizer Profile (public, workspace-owned):** logo/name/bio/location, website + social
  buttons (secondary outline, not gradient), upcoming events as bookmarkable compact EventStubs,
  past events collapsed. Anonymous-browse applies — THE backlink target. Entry: organizer name
  on Event Detail + "View public profile" in Workspace. Consumer-facing data only (no tier/fee).
  Editor lives IN WORKSPACE ("Public profile": logo/name/bio/website/socials + preview).
  Personal Edit Profile vs organizer page disambiguated via subtitles + a one-way cross-link on
  the personal side. Follow-organizer button + URL slugs = roadmap.
- **Privacy (rebuilt, compliance-lean):** Location toggle ("used live, never stored", default ON,
  mirrors OS permission at Code stage) + Usage analytics toggle (default OFF — GDPR opt-in).
  "Download my data" + "Delete account & data" (confirm dialog). ToS + Privacy Policy cards.
  No "cookies" language (native app). Delete cascade at MVP: solo workspace + its events die
  with the account; transfer-before-delete = roadmap. **BUILT in code so far (2026-11-23):**
  recent places, "Download my data" (web) and "Delete account" — see RECENT PLACES, DATA
  EXPORT and Architecture Decision 8 → ACCOUNT DELETION. The location and analytics toggles
  and the legal cards are still unbuilt (tracker).
- **Help & feedback:** FAQ accordion (shared content source w/ landing FAQ) above a
  Suggestion/Issue feedback form (backend = Code stage). "Rate Sparked" row removed — App Store
  rating happens via in-context OS prompt at happy moments (Code stage).
- **Appearance:** System / Dark / Light (default System). Light mode spec: base #f4f5f8, cards
  #ffffff, gradient unchanged, wordmark flat navy. Theme = CSS custom properties
  (APP_THEME_VARS cascading from PhoneFrame); all screens converted to var(--app-*) tokens in a
  3-pass sweep. Keep-rules: text ON photos/gradients stays light; #14213D as brand navy stays
  literal; semantic green becomes #16a34a in light mode.
- **Report event:** muted "Report this event" link at Event Detail bottom → 4-reason bottom
  sheet (Spam/Wrong info/Inappropriate/Other + details) → toast. App Store REQUIRES a visible
  report mechanism; moderation backend = Code stage.
- **Entry fork + Curbside mini form** (see pricing above).
- **Landing funnels (web):** 9 variants planned (/near-me, /tonight built; /host, /free,
  /weekend, /markets, /no-algorithm, /local, /whats-on pending) — ONE shared template, swapped
  copy/hero/filter preset. Shared 10-item FAQ accordion renders at ALL widths. /free + /markets
  CTAs must deep-link the correct fork lane.

## OPEN WORK (in order)

*Reordered 2026-08-19 to the agreed sequence. The previous order led with the
funnel variants, which are now explicitly a later phase, and buried the
cold-start empty state at 2 while it was already in flight.*

**ORDER AFTER THE ACCOUNT DELETION + DATA EXPORT ARC (Jas, 2026-11-23) — this
governs the numbering below where they differ:**
1. ~~**Daily hours** — per-day hours for ALL events (e.g. a swap meet with shorter
   Sunday hours). A schema change; its own SQL arc.~~ **✅ DONE 2026-12-10** —
   0039 + stages 3, 4a, 4b; see DAILY HOURS (LOCKED 2026-11-24 → 2026-12-10).
2. **Interests-first feed.**
3. **Timeline** (item 1.5 below).
4. **Map** (item 1.6).
5. **Notifications** (item 3).
6. **Onboarding** (item 4).
7. **Landing pages** (item 5).

1. **THE EXPLORE ARC** — the consumer surface, taken in order. Each step is its
   own pass; the map is its own arc at the end because it is the only one that
   needs a new dependency.
   1. ~~Lane stripe~~ **✅ DONE 2026-08-19** (also fixed a live WCAG 1.4.11
      failure across all ten previous stripe values — see `docs/ACCESSIBILITY.md`).
   2. ~~Cold-start empty state~~ **✅ DONE 2026-08-19** — feed with zero events
      in radius, the most common real screen at launch. Shipped together with
      event not-found (which previously spun forever on any id the caller
      could not see) because they are one problem and needed one accessibility
      pass — see `docs/ACCESSIBILITY.md` Entry 2. Carries the one-shot
      25→50mi widen and a secondary host path. **Two gaps recorded there, not
      closed:** the empty feed has never been seen rendering from a genuinely
      empty result, and the archived-event path was never rendered. The
      FUNNELS half of this work is still open — see the tracker.
   3. **Header controls — ~~STAGE 2A (typed)~~ ✅ DONE 2026-08-20, then STAGE
      2B (sensed).** The zip/radius inline-edit pattern.
      **2a SHIPPED.** The town half and the radius are both controls now, both
      persisted device-locally (`lib/origin.tsx`), seeded from Sahuarita as
      scaffolding until Onboarding asks properly. `TEST_ORIGIN` and
      `lib/devOrigin.ts` are DELETED; Explore and Event Detail both read the
      live origin, so they still cannot disagree on a distance.
      **A typed place must be CONFIRMED before it becomes the origin** —
      resolved candidates are listed and the user picks, including when there
      is only one hit. Measured reason, not a precaution: the live geocoder
      returns `85614` as Arizona, Bavaria and Poland with byte-identical
      importance scores, so the old `limit=1` was picking a country on an
      uncontrolled tie-break. `docs/ACCESSIBILITY.md` Entry 3.
      **2b** adds the device locator, which needs `expo-location`, permission
      config and reverse geocoding, none of which exist today. Onboarding,
      later, is the first FLOW that sets the initial value THROUGH the 2a
      control — one control, two callers, in that order. Privacy boundary: the
      location lock, AMENDED 2026-08-21 (typed vs sensed). Tracker carries the
      2a remainder and 2b.
   4. ~~Date picker~~ **✅ DONE 2026-09-17, `f204f32`** — Arc D, UI only,
      `components/DateControl.tsx` on its own line under LocationControl.
      Rulings locked, detail in **NAVIGATION & ENGAGEMENT SURFACES → EXPLORE
      DATE WINDOW (LOCKED 2026-09-17)**: `min` is today, past dates are
      unselectable on Explore; a picked start of TODAY keeps the `now` floor,
      which RETIRED the "a picked start always means local midnight" clause
      because the two rules collided precisely on today and midnight would
      resurrect this morning's ended events; session-only, not persisted — a
      radius is a preference, a date range is a query; NO presets, and if they
      ever ship they DERIVE from `SavedBucket` in `lib/eventTime.ts`, never
      from fresh definitions in the header; the empty state went from two
      cells to four, C and D suppress the radius widen (Entry 7's ruling
      extended to a second cause) and D clears pills and dates in one tap.
      `docs/ACCESSIBILITY.md` Entry 8. Two things it could not verify from
      live data and one prerequisite it surfaced are in the tracker under
      EXPLORE FILTERING.
   5. **Timeline** view — ~~**NEXT.**~~ third, after daily hours and the
      interests-first feed (order above, 2026-11-23). Two things already agreed and owed when it
      ships: (a) a user-chosen sort is not algorithmic re-ranking — **RULING
      NOW MADE, BY ARC F (2026-09-17): Explore itself orders by `starts_at`
      and became the first non-distance-ordered surface; Timeline INHERITS
      that ruling rather than introducing it** (see the amended brand promise
      under WHAT SPARKED IS); (b) its verification PREREQUISITE — the dev database holds NO
      future-dated events (probed 2026-09-17: 0 rows in the next 200 days at
      100 mi), and a surface that orders by `starts_at ASC` cannot be verified
      against an empty set. A future-dated fixture reseed comes first; the
      cheap path is re-dating existing fixtures, per the tracker's CURBSIDE
      FIXTURES procedure.
   6. **Map — ITS OWN ARC.** Needs a mapping dependency and a provider decision;
      does not ride along with the rest.
2. ~~**Interests persistence** — the "Interests & blocks" screen is a "Coming
   soon" stub today, and it is the first real consumer of
   `categories.show_in_onboarding` (schema lock 4).~~ **✅ DONE 2026-09-28** —
   migration 0034 (`4a8ec6a`), post-arc baseline (`e2762fe`), provider
   (`78a920d`), Settings screen (`400c931`), Explore feed + search honour
   blocks (`b3a7b1d`). Rulings in Architecture Decision 7, "AMENDED
   2026-09-23..28". **Correction to the struck text:** Settings shows the FULL
   list (AD 7 ruling), so it did NOT consume `show_in_onboarding` —
   Onboarding (item 4) remains that column's first consumer.
3. **Notifications** — channel/category/frequency + fit-gate (Architecture
   Decision 6). Depends on 2: the fit-gate locks until ≥1 interest exists.
4. **Onboarding** — the second consumer of `show_in_onboarding`, and where the
   initial zip/radius is set.
5. **Landing pages / funnel variants** (7 of 9) from the shared template —
   deliberately LAST. They are acquisition surfaces, and they should point at an
   app whose consumer arc is finished.

**PARALLEL TRACK, not a numbered step — Apple Developer enrollment.** Start it
WEEKS before App Store submission. Identity verification (and D-U-N-S if
enrolling as an organization) has multi-week lead time and gates TestFlight and
EAS iOS builds. **Unnumbered on purpose: it is lead-time-gated, not
sequence-gated** — nothing above waits on it and it should not wait on anything
above. Kick it off early and let it run alongside.

**Roadmap (NOT MVP):** teams/roles/task assignment + Backstage permissions (covers the
   multi-business social-manager persona); multi-workspace richness; account handoff;
   advertising content (distinct card anatomy, always "Sponsored"); consumer
   momentum/light-gamification (deferred — contradicts "no algorithm"; NO streaks);
   follow-organizer; text search; ticketing take-rate; third paid tier (feature-pulled).

---

## BUILD HABITS (these have been working — keep them)

- **Demo/mockup as spec of record:** hand the agent the actual proven visual, not just prose. Kills
  ambiguity. Every problem this project hit came from the agent resolving ambiguity on its own.
- **Scope fence in prompts:** explicitly list what NOT to add; "if something seems missing, it's
  intentionally out of scope." The agent over-builds when not fenced.
- **One-sentence confirm tripwire:** end build prompts with "Before coding, confirm in one
  sentence: [X]?" Catches misalignment before code is written.
- **Screen / element / problem anchoring** for UI fixes: name the screen, the element, the problem.
  Removes the agent's need to guess where you're looking.
- **One job per prompt:** don't stack a new feature onto a bug fix. Separate passes stay clean.
- **Verify, don't trust "done":** eyeball the actual screens; reconcile the "edited N files" count
  against the files named in the work log. The agent's edits sometimes partially fail and it
  retries — verification catches silent misses.
- **Answer-consistency check:** when the agent asks several related questions, verify your answers
  are consistent WITH EACH OTHER, not just individually reasonable.
- **Session limits:** when you hit one mid-task, start a NEW chat if the next step needs only the
  spec (most builds/fixes do). Continue-here only when the work needs nuanced back-and-forth.
  Files persist across the new chat. (Stale "Plan · N/4" boxes carrying old todos are just leftover
  context — ignore them.)
- **Git commits** belong in Cursor/Claude Code (production), not Claude Design (prototype). Commit
  after each verified screen once building for real.
- **Manifest habit:** keep the proven-vs-still-building list current (above). It's your handoff
  map — and it's not a tool action, just notes you maintain by judgment.

---

## KEY FILES

**Two different things, and the distinction is load-bearing.** The list below
used to name only the frozen reference, unpathed and untitled, which reads as
"the file map" to anyone opening this doc fresh. Both maps are now here, with
real paths.

### Production — what actually ships

| Path | Holds |
|---|---|
| `apps/mobile/src/app/(tabs)/` | Explore (`index.tsx`), Saved, Me, Workspace, `organizer/[id]`, `event/[id]` |
| `apps/mobile/src/app/create/` | entry fork, `curbside.tsx` mini form, `event.tsx` 5-step wizard, `checkout.tsx` |
| `apps/mobile/src/app/(tabs)/(me)/settings/`, `(me,explore)/settings/interests.tsx` | the five Me-hub rows. **Built:** Privacy (recent places, Download my data, Delete account) and Interests & blocks (`400c931`). **Stubs:** Notifications, Appearance, Help & feedback (checked 2026-12-10) |
| `apps/mobile/src/components/` | `EventStub`, `EventDetailView`, `SiteMap`, `MarkdownText`, `pickers`, `SparkedLogo` |
| `apps/mobile/src/lib/` | `auth`, `supabase`, `engagement`, `workspace`, `geocode`, `eventTime`, `moderation` |
| `apps/mobile/src/theme/` | `colors.ts` (the `Palette` token system), `categoryColors.ts` (lane resolver), `spacing`, `typography` |
| `supabase/migrations/` | `0001`–`0039`, applied in order |
| `supabase/audits/` | `privilege_audit.sql` + dated `baselines/` |
| `scripts/` | `qa-*.sql` behavioral suites, one per arc |
| `docs/` | `SCHEMA_PLAN.md`, `BUILD_PLAN.md`, `ACCESSIBILITY.md` |

### Frozen design reference — spec of record for VISUALS, never production source

Under `design-reference/`. Its bugs are deliberately ignored (see SCHEMA LOCKS);
cite it with the full path so nobody mistakes it for shipping code.

| Path | Holds |
|---|---|
| `ui_kits/mobile-app/AppScreens.jsx` | screen components (2578 lines) — the `isPlus &&` entry-fee bug lives at `:404` and `:1009` |
| `ui_kits/mobile-app/Screens.jsx` | screen components |
| `ui_kits/mobile-app/FilterFinder.jsx` | filter registry + matcher + highlight |
| `ui_kits/mobile-app/Components.jsx` | `APP_THEME_VARS` (the prototype's CSS-custom-property theming — production uses the `Palette` object instead) |
| `ui_kits/mobile-app/Onboarding.jsx` | onboarding flow |
| `Sparked App.html` | app shell / routing / state |
| `colors_and_type.css` | theme tokens |
| `components/EventStub/` | `.tsx` / `.html` / `.d.ts` |
| `mockups/landings/` | `faq.js`, `_partials.html`, `_shared.css` (near-me, tonight) |
| `preview/` | brand palette, card anatomy, pills/badges, type scale, surfaces |
| `source/SparkedLogo.tsx` | reference copy; the shipping one is under `apps/` |

**Canonical data still defined in the reference:** `PRICING_TIERS` (Pricing
screen + tier step + fork card), `SAMPLE_EVENTS` (the 13 illustrative demo
events, distances hardcoded from zip 85001 — **superseded in production by real
PostGIS distances, and the beachhead is Sahuarita/Green Valley, not Phoenix**),
filter presets (PRICE/WHEN/DIST), shared FAQ content.

**Screens the reference added late:** Settings (Interests & blocks,
Notifications editable fields + fit-gate, Quiet hours, Privacy, Feedback,
Appearance), entry fork + Curbside mini form, Organizer Profile (public view +
Workspace editor), Report sheet, landing funnels.
