# Sparked — Accessibility record

**This file accumulates.** One entry per UI arc that changes color, contrast,
focus, motion, labelling or assistive-tech exposure. It is the record a reviewer
reads later, so each entry states **what was measured, against which surface, and
what the measurement does not establish** — the same discipline CLAUDE.md's
"Name the verification baseline" rule applies to schema work.

## Method, applied to every entry below

- **Ratios are WCAG 2.x relative-luminance contrast**, sRGB, computed from the
  hex values in `apps/mobile/src/theme/colors.ts`.
- **Non-text elements are held to WCAG 1.4.11 — 3:1.** Stripes, borders, icons,
  chips and focus rings are non-text. Body copy is held to 1.4.3 (4.5:1) and is
  measured separately when an entry touches it.
- **Translucent surfaces are COMPOSITED before measuring, never approximated.**
  Dark cards are `rgba(255,255,255,0.04)` over `#14213D`, which composites to
  **`#1d2a45`** — measuring against raw `#14213D` instead flatters every value by
  roughly 0.5–0.7 and is wrong. Light cards are opaque `#ffffff`.
- **Both the card surface and the page background are reported**, because cards
  and full-bleed surfaces both exist and a value has to clear the harder one.

### Reference surfaces

| Surface | Dark | Light |
| ------- | ---- | ----- |
| Page background | `#14213D` | `#f4f5f8` |
| Card (composited) | **`#1d2a45`** | `#ffffff` |

---

# Entry 1 — 2026-08-16 — EventStub / Event Detail stripe: category → lane

**The arc:** the card stripe stopped encoding CATEGORY (13 ids, 9 assigned hues)
and started encoding LANE — free community post (Curbside) vs paid listing
(Standard / Plus). Two values per mode instead of ten.

## THE HEADLINE: light mode was failing 1.4.11 on every card, and had been since the palette shipped

Not a footnote and not a side effect of this arc — a live defect the arc was
measured into finding. **All ten stripe values failed 3:1 against `#ffffff`
cards.** They passed comfortably in dark mode, which is why nobody caught it: the
palette was authored dark-first and light mode inherited the same hexes unchanged.

| Category | Hex | Dark vs `#1d2a45` | **Light vs `#ffffff`** |
| -------- | --- | ----------------- | ---------------------- |
| curbside | `#818cf8` | 4.79:1 ✅ | **2.98:1 ❌** |
| markets | `#2dd4bf` | 7.68:1 ✅ | **1.86:1 ❌** |
| music | `#f472b6` | 5.40:1 ✅ | **2.65:1 ❌** |
| art | `#a78bfa` | 5.25:1 ✅ | **2.72:1 ❌** |
| food | `#fbbf24` | 8.56:1 ✅ | **1.67:1 ❌** |
| community | `#fb923c` | 6.31:1 ✅ | **2.26:1 ❌** |
| pop-ups | `#38bdf8` | 6.67:1 ✅ | **2.14:1 ❌** |
| outdoors | `#84cc16` | 7.23:1 ✅ | **1.98:1 ❌** |
| family | `#fb7185` | 5.31:1 ✅ | **2.69:1 ❌** |
| *fallback* (wellness / nightlife / sports / tech) | `#FCA311` | 7.07:1 ✅ | **2.02:1 ❌** |

Worst case `#fbbf24` at **1.67:1** — less than half the required ratio.

**The generalisable lesson, recorded because it will recur:** these were Tailwind
`*-400` defaults, a scale tuned for use ON dark backgrounds. Dropping that family
into a light theme unchanged fails by construction. **A dark-first palette does
not become a light palette by reusing its hexes** — every non-text color needs
its own light value, which is exactly what the semantic-green precedent
(`#4ade80` → `#16a34a`) already established and what this map skipped.

## After — all four values pass

| Lane | Mode | Hex | vs card | vs page |
| ---- | ---- | --- | ------- | ------- |
| Free (Curbside) | dark | `#E8964A` | **6.05:1** ✅ | 6.76:1 ✅ |
| Paid (Standard/Plus) | dark | `#E86F52` | **4.65:1** ✅ | 5.19:1 ✅ |
| Free (Curbside) | light | `#C4762E` | **3.51:1** ✅ | 3.22:1 ✅ |
| Paid (Standard/Plus) | light | `#C4472C` | **4.90:1** ✅ | 4.50:1 ✅ |

No hex needed correcting — the proposed light pair cleared 3:1 as specified. The
tightest is light Curbside at **3.51:1**, still ahead of the semantic-green
precedent it was modelled on (`#16a34a` on white = 3.30:1).

Ten failing values in light mode became **zero**.

## The two stripes are 1.30:1 / 1.40:1 apart, and that is deliberate

**Dark `#E8964A` vs `#E86F52` = 1.30:1. Light `#C4762E` vs `#C4472C` = 1.40:1.**

Stated plainly rather than buried: **at that separation the two lanes are not
reliably distinguishable from each other** — not for a user with a colour-vision
deficiency, and not for anyone on a dim screen or in sunlight. The stripe is
subtle reinforcement, not a signal anyone is asked to decode.

**That is acceptable only because the stripe is never the sole carrier**, and
that property is structural rather than incidental:

1. A Curbside post is auto-tagged `curbside` by 0001's `auto_tag_curbside`
   trigger — the mini form has no category picker, so the tag cannot be omitted.
2. `curbside` is `sort_order = 0` in `public.categories`, and every read path
   orders categories by `sort_order`.
3. `CategoryBadges` caps at 2 with `+N` overflow — and because curbside sorts
   first, **it can never be the badge pushed into the overflow.**

So the CURBSIDE badge renders the lane **as text, always**, and colour adds
emphasis to a distinction already stated in words. If any of those three
properties changes, this justification lapses and the pair needs re-deciding.

**WCAG 1.4.1 (Use of Colour) is satisfied for the same reason** — no information
is conveyed by the stripe alone.

## Assistive technology

**Fixed this pass:** the stripe was a bare `<View>` with no role and no label, so
screen readers could surface it as an unlabelled element carrying nothing. It is
decorative — the lane is in the badge text — so it is now hidden rather than
described, at all three sites:

- `components/EventStub.tsx` — compact variant
- `components/EventStub.tsx` — photo / expanded variant
- `components/EventDetailView.tsx` — the animated ticket stripe

Each carries **three** props: `aria-hidden`, `accessibilityElementsHidden` (iOS)
and `importantForAccessibility="no"` (Android).

**The third one was added because a DOM check caught its absence, and that is
worth recording as a pattern.** The arc originally shipped only the two native
props — which typecheck cleanly, read correctly, and **do nothing on web.**
Querying the rendered page showed `aria-hidden` absent on all ten stripes: on
react-native-web, `accessibilityElementsHidden` is iOS-only and
`importantForAccessibility` is Android-only, so every stripe was still exposed to
assistive tech in the browser — which is also the surface used for review.

`aria-hidden` is a typed `View` prop in React Native 0.86
(`ViewAccessibility.d.ts`) and is forwarded by react-native-web 0.21
(`forwardedProps/index.js`), so one prop covers all three platforms.

**Standing rule for future entries: an accessibility prop is not verified by the
typechecker.** Both native props compiled, were spelled correctly, and were
inert on the platform being looked at. Assert the rendered output.

### Verified in the DOM, not just in source

| Check | Result |
| ----- | ------ |
| Distinct stripe colours rendered | **exactly 2** — `rgb(232,150,74)` and `rgb(232,111,82)` |
| Stripes with `aria-hidden="true"` | **10 of 10** |
| Free-lane stripes vs CURBSIDE badges | **4 = 4** |

The last row is the meaningful one: the number of free-lane stripes was compared
against an **independent** signal — the count of rendered CURBSIDE badges — so
the lane derivation is confirmed end to end (`tier_id` → `laneFor` → palette →
painted pixel) rather than merely confirmed to be self-consistent.

The Event Detail stripe also animates lane-colour → semantic green on RSVP. That
state change is announced by the Going chip and the CTA label, so hiding the
stripe removes no information.

## STATUS OF THE LIGHT PAIR: COMPUTED, NEVER RENDERED

**`#C4762E` and `#C4472C` have never been drawn on a screen.** Their ratios are
arithmetic from the hex values, and that arithmetic settles the contrast
question — but no human and no tool has seen these two colours in place.

**The reason is structural, not an oversight: light mode is unreachable through
the app today.** The Appearance screen (System / Dark / Light) is one of the five
Me-hub settings rows that currently open a "Coming soon" stub, so
`setPreference` has no caller and the theme preference is permanently `'system'`.
That leaves the OS-reported scheme as the only path in, and dark is the
dark-first default for anything the OS does not report as light.

Attempted during this arc and recorded as a negative result: forcing
`prefers-color-scheme: light` in the browser flipped the media query
(`matchMedia('(prefers-color-scheme: light)').matches === true`) while **all ten
stripes kept rendering the dark pair** — `useColorScheme()` did not propagate the
emulated change to the provider. So even the emulated route did not exercise the
light palette.

**What this owes, and when:** a real device check of both light values — and of
every other `lightPalette` token, since none of them have been rendered either —
**at the moment the Appearance screen is built.** That is the first point at
which light mode becomes reachable by a user, and it should not ship without one.
Until then, treat every light-mode ratio in this file as verified-by-computation
only.

## What this entry does NOT establish

- **Nothing about the category badges.** They remain flat `#FCA311` on
  `rgba(15,26,48,0.72)` regardless of category, and were explicitly out of scope.
  **Unmeasured — badge text is small (8.5px, weight 800) and is TEXT, so it owes
  4.5:1 under 1.4.3, not 3:1.** Next UI arc that touches them should measure
  first; it is the most likely place for the next failure of this class.
- **Nothing about SiteMap**, which carries **two open items**, both owing work
  this entry does not do:
  1. **SiteMap needs its own accent decision.** Its `tint` still resolves from
     the legacy category map (quarantined in `theme/categoryColors.ts`),
     deliberately unchanged this pass — pointing it at the lane would render
     every site map one colour, since site maps are Plus-only and Plus is never
     Curbside. The likely answer is a fixed brand colour, at which point the
     legacy map is deleted outright.
  2. **Those tints are UNMEASURED here and carry the same light-mode failure**
     documented in the table above — they are the identical nine hexes, so
     against `#ffffff` they land in the same 1.86:1–2.98:1 band. They were left
     in place knowingly. **Whichever colour the decision above picks owes a
     contrast measurement in both modes before it ships**, and it must not
     inherit a value from that table.
- **No rendered verification of the dark pair beyond the browser.** The DOM
  checks above confirm the correct hexes reach the painted element in Expo web.
  They do not establish appearance on real iOS/Android hardware, colour-profile
  behaviour, or how the pair reads in sunlight. Per CLAUDE.md's
  verification-budget rule that is a human feel-pass. **Dark mode passed that
  review on 2026-08-16; light mode has not had one and cannot yet have one — see
  the section above.**
- **No audit of focus rings, touch-target sizes, or reduced-motion behaviour**
  on the surfaces touched. Not regressed by this arc; simply not measured.

## Reproducing these numbers

The ratios come from a throwaway script, not a committed tool — a standard
WCAG 2.x relative-luminance implementation over the hexes in
`apps/mobile/src/theme/colors.ts`, compositing `rgba(255,255,255,0.04)` over
`#14213D` for the dark card surface. Any conforming contrast checker reproduces
them, provided it is given the **composited** `#1d2a45` rather than the raw navy.

---

# Entry 2 — 2026-08-19 — The two "nothing to show you" states

**The arc:** cold-start empty feed (Explore) and event-not-found (event detail).
They shipped together because they are one problem — a screen with no content
and no explanation — and they share one component, `components/EmptyState.tsx`,
which exists to own the ANNOUNCEMENT rather than to save duplicated markup.

Before: the empty feed rendered one muted sentence with no control and no
announcement; event detail **spun forever** on any id the caller could not see,
because a successful RPC returning zero rows left `event === null` and
`error === null`, and the only branch that could catch that was unreachable
(`!event && error !== null` is implied by the `error` test above it).

## THE HEADLINE: a live region that mounts with its text does not announce

`aria-live` announces content that changes **after** the region is already in
the tree. A region mounted together with its message is unreliable across
screen readers — the failure is silent, and it looks correct in source, in a
DOM snapshot, and to the typechecker. Both screens were restructured around it:

- **Explore** — `ListEmptyComponent` already mounts while `events === null`, so
  the region wraps that whole phase and only its children swap.
- **Event detail** — previously two separate `return`s (spinner, then content),
  which mount different subtrees. Now **one returned subtree spans loading and
  missing**, so the region node survives the transition. This is the reason the
  spinner moved inside `EmptyState` instead of staying a branch of its own.

`ListEmptyComponent` is passed as an **element**, never as an inline
`() => <…>`. An inline arrow is a new component type on every render, which
would remount the region and break the announcement it exists to make.

### Verified in the DOM, including node identity

Sampled every 50ms across the real transition (react-native-web 0.21.2, Expo
web dev server, dark mode, signed out):

| Check | Result |
| ----- | ------ |
| `[aria-live="polite"]` on the empty feed | **1** |
| `[role="status"]` on the empty feed | **1** |
| Region text == shipped copy, both screens | **exact match** |
| Event detail: distinct region nodes across loading to missing | **1** |
| Phase 1 (~1500ms, forced delay) | node 0, empty text — spinner inside the region |
| Phase 2 | node 0 — **same node**, text swapped in |
| Explore widen: same node before / after resolve | **true**, text changed |
| Regions left visible in the DOM after leaving a state | 0 |

**The node-identity row is the meaningful one.** Asserting only that
`aria-live="polite"` is present would have passed against a region that
re-mounts on every transition and therefore never announces. The attribute
check confirms the prop reaches the DOM; only node identity confirms the
mechanism works.

An independent positive check on the widen path: the recorded RPC payload was
`{ origin_lat: 31.9576, origin_lng: -110.9556, radius_miles: 50 }`, so the
control reaches the server rather than only repainting the header.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-08-19, against `main` @ `8ec6f4a` plus this arc's
working tree. Empty results were produced by intercepting `window.fetch` in the
page — no source and no database was modified. **This does not establish native
behaviour** (see the platform table below), nor appearance on real hardware.

### Platform coverage of the announcement, traced not assumed

| Platform | Mechanism | Evidence |
| -------- | --------- | -------- |
| web | `aria-live` forwarded to the DOM attribute | rnw 0.21.2 `forwardedProps/index.js:47`, `createDOMProps/index.js:460` |
| Android | RN maps `aria-live` to `accessibilityLiveRegion` | rn 0.86 `View.js:66-68` |
| iOS | **neither of the above does anything** — covered by `AccessibilityInfo.announceForAccessibility`, gated to iOS so Android does not announce twice | rnw compiles it to an explicit no-op on web (`AccessibilityInfo/index.js:79`) |

`aria-live` is a typed View prop in RN 0.86 (`ViewAccessibility.d.ts:255`) and
`role="status"` is a valid `Role` value (`:406`), so one spelling covers all
three platforms. **`accessibilityLiveRegion` and `accessibilityRole` both log
deprecation warnings in rnw 0.21.2** (`createDOMProps/index.js:456`, `:605`) —
prefer `aria-live` and `role`. Per Entry 1's standing rule the iOS path is
written but **NOT verified**; it is on the human list.

## A second inert-prop finding, same class as Entry 1's

**The two shared CTA components rendered as `div[tabindex="0"]` with no role.**
`GradientButton` and `SecondaryButton` (`components/AuthControls.tsx`) set no
role, so react-native-web emitted a bare focusable div and screen readers
announced focusable text, not a button — **WCAG 4.1.2**. Found by querying the
rendered DOM, not by reading source: it typechecks clean and looks correct in
JSX, because the defect is an ABSENCE.

Fixed by adding `role="button"` to both. **This is a shared-component change
beyond the arc's stated file list**, taken because shipping two new buttons that
screen readers do not announce as buttons is not defensible. It also repairs the
auth screen and the Me hub, which use the same two components. No visual change.

**Standing rule, restated because this is the second time: an accessibility prop
is not verified by the typechecker, and its ABSENCE is not caught by source
review either.** Assert the rendered output.

## Contrast — measured against the real composited surfaces

Body copy is held to **1.4.3 (4.5:1)**, not the 3:1 Entry 1's stripes were held
to. Dark mode is the rendered surface; light is computed-never-rendered.

### Dark — all pass

| Element | Colour | Surface | Ratio |
| ------- | ------ | ------- | ----- |
| Headline | `text` `#eef0ff` | bg `#14213D` | **14.11:1** |
| Body / subline | `textMuted` composites to `#81899e` | bg `#14213D` | **4.57:1** |
| Primary CTA label | `brand.navy` on spark gradient | worst stop `#ff5f4e` | **5.32:1** |
| Secondary CTA label | `text` `#eef0ff` | `cardBg` `#1d2a45` | **12.62:1** |

### BINDING CONSTRAINT: these states must stay on the bare page background

**`textMuted` clears 4.5:1 by 0.07 on the page background (4.57:1) and FAILS at
4.32:1 on a card surface (`#1d2a45`).** That is not just a measurement, it is a
constraint on future edits: moving either state into a card — the obvious
"make it feel less bare" change — silently drops the body copy below 1.4.3.
**Any future move onto a card requires a different body colour.** For the same
reason `textFaint` cannot carry any of this: 2.92:1 on the background and
2.85:1 on a card, below even the 3:1 non-text floor.

### Light — COMPUTED, NEVER RENDERED, and the body line FAILS

Same status as Entry 1's stripe pair, and unreachable for the same structural
reason (the Appearance screen is still a "Coming soon" stub, so the theme
preference is permanently `'system'`).

| Element | Colour | Surface | Ratio |
| ------- | ------ | ------- | ----- |
| Headline | `#1c2840` | bg `#f4f5f8` | 13.50:1 |
| **Body / subline** | `textMuted` `#7a849e` | bg `#f4f5f8` | **3.43:1 — FAILS** |
| Primary CTA label | `brand.navy` on gradient | `#ff5f4e` | 5.32:1 (mode-independent) |
| Secondary CTA label | `#1c2840` | `cardBg` `#ffffff` | 14.72:1 |

**The failure is the token, not this arc.** `lightPalette.textMuted` is used as
body copy on every screen in the app; at 3.43:1 it is below 1.4.3 everywhere it
appears in light mode. It could not be fixed inside this arc's "no new colours"
constraint. **Owner: the Appearance arc**, at the same moment Entry 1's light
stripe pair gets its first real render.

### STANDING RULE — the only two mode-safe label treatments

Discovered while computing the above, and recorded because it will recur:

> **Navy-on-spark-gradient and `colors.text`-on-card are the only two label
> treatments in the app that pass 4.5:1 in BOTH modes.** Accent-coloured text
> does not: `brightOrange` is **1.85:1** and `sparkOrange` **2.13:1** against the
> light background. Any new CTA uses one of the two, or owes a measurement.

Same root cause as Entry 1's headline finding — a dark-first palette whose
accents were never given light values.

## Touch targets — WCAG 2.5.5

Measured with `getBoundingClientRect()` rather than inferred from padding, at
both 1280x800 and 375x812:

| Control | Desktop | Mobile |
| ------- | ------- | ------ |
| Widen to 50 miles | 300 x **51** | 295 x **51** |
| Post something yourself | 300 x **48** | 295 x **48** |
| Back to Explore | 300 x **46** | 300 x **48** |

`minHeight: 44` is set explicitly on all three rather than left to padding
arithmetic. No horizontal overflow at 375px.

## The not-found message distinguishes NOTHING, and that is load-bearing

`app.event_detail` (0028 PART C) returns zero rows **and no error** for
archived, deleted, draft, `pending_payment`, never-existed, and
exists-but-not-entitled alike. The indistinguishability is enforced at the data
layer; the UI's only job is not to break it.

One neutral message covers all of them. The copy is deliberately disjunctive
("may have expired, or it may not be public") and deliberately incomplete. It
does not say archived, removed, deleted, private, "no longer", or "was" — each
would confirm a hidden row exists. **There is no "contact the organizer" line,
because that implies there is an organizer.** A `LoadState` comment in
`event/[id].tsx` states this so a future branch is not added casually.

Malformed ids route to the same state (shape-checked client-side, with a `22P02`
fallback), which also keeps a raw Postgres `invalid input syntax for type uuid`
off a stranger's screen.

**Verified:** rendered `innerText` for a malformed id and for a well-formed
nonexistent id is **byte-identical**, and a scan of the rendered page for
archiv / delet / remov / private / "no longer" / organizer / draft / cancel
returned **zero** hits. **Not verified: the archived case** — it needs a real
archived event id, which the test data no longer provides — the event was
un-archived before the check ran. Still on the human list.

## What this entry does NOT establish

- **No screenshots from the build session.** The Browser pane could not
  composite frames while the arc was being built, so layout and contrast were
  computed and DOM-measured only. **Partially closed since, on device, dark
  mode: the NOT-FOUND state was confirmed rendering correctly for a
  nonexistent uuid, and reads fine without the icon tile** (the element
  dropped by ruling — see the header note in `components/EmptyState.tsx`).
  That is the human feel-pass CLAUDE.md's verification budget calls for, and
  it covers ONE of the two states.
- ~~**The COLD-START EMPTY FEED has never been seen rendering from a genuinely
  empty result.**~~ **CLOSED 2026-08-20, on device.** Every check up to this
  point reached the empty state by intercepting `window.fetch` in the browser,
  which proves the component renders given an empty array but not that the
  empty array arrives the way production delivers it — that gap was the
  weakest link named at the time. **Closed by a real device pass against
  Phoenix, AZ**, an origin with no seeded events in radius, so the empty
  result came from the live RPC returning zero rows rather than from an
  intercepted response. Confirmed visually correct. This is the human
  feel-pass CLAUDE.md's verification budget calls for; it was performed by
  the reviewer on device, not reproduced in this session, so it establishes
  appearance and behavior on that device and run, not a repeatable DOM
  assertion this file can re-check on the next change.
- **Nothing about iOS.** The `announceForAccessibility` call is written and
  gated to iOS; it has never run.
- **Nothing about the archived-event path**, only never-existed and malformed.
  **Named because the reason matters: the test event was UN-ARCHIVED before
  that check ran**, so the archived case was never rendered. It rests on the
  RPC filter (`app.event_detail` returns zero rows for it, same as every other
  unreachable id) and on the QA suite — not on a rendered confirmation. The
  indistinguishability argument is structural and still holds; what is missing
  is the empirical leg.
- **`saved.tsx`'s empty state is a live 1.4.3 FAILURE and was left alone.** Its
  body sentence renders in `textFaint` at 12px — **2.92:1 against a 4.5:1
  requirement** — and its icon sits below the 3:1 non-text floor too. Out of
  scope this arc; **open item.**
- **`me.tsx:440` is a latent light-mode failure.** "Explore events near you →"
  is `brightOrange` text, **1.85:1** on the light background. Invisible today
  because light mode is unreachable; it fails the moment Appearance ships.
  **Open item**, and the reason the standing rule above is written down.
- **No audit of focus rings or reduced-motion** on these surfaces. This arc adds
  no motion. Not regressed; simply not measured.
- **Navigating event to event still shows the previous event's content while the
  next one loads** — the route component is reused, so the screen does not
  return to its loading phase. Pre-existing (the old code held the stale `event`
  the same way), unchanged here, and out of scope: this arc is about the empty
  result, not the wait.
- **Backgrounded screens were checked, not assumed:** a departed route's live
  region stays in the DOM, but its container carries `aria-hidden="true"`, so it
  is out of the accessibility tree. Confirmed, not inferred.

---

# Entry 3 — 2026-08-20 — Explore header: editable location + radius (Stage 2a)

**The arc:** the Explore header's `"Sahuarita, AZ · within 25 mi"` stopped being
a literal string and became two controls. Both values are user-set, both persist
device-locally (`lib/origin.tsx`), and a typed place must be **confirmed against
a resolved candidate list** before it becomes the feed's origin. The
`TEST_ORIGIN` constant and `lib/devOrigin.ts` are retired.

## THE HEADLINE: a 44px-tall target that was 29px wide

The radius control set `minHeight: TARGET` and no `minWidth`. Height passed at
exactly 44; the rendered box measured **29 wide** around a two-digit number — a
**WCAG 2.5.5 failure that a height-only assertion reports as green.**

Found by measuring `getBoundingClientRect()` on both axes. Entry 2 established
measuring rather than inferring from padding; this entry adds the narrower
lesson: **measure BOTH axes.** `44 x 29` and `44 x 44` are one property apart in
source and indistinguishable in a checklist that records only "minHeight set".

Fixed with `minWidth: TARGET` + `alignItems: 'center'`. Re-measured: 44 x 44.

| Control | Rendered | Pass |
| ------- | -------- | ---- |
| Change location | 94 x 44 | OK |
| Change search radius (before) | **29 x 44** | FAIL |
| Change search radius (after) | 44 x 44 | OK |
| Town/zip input | full-width x 44 | OK |
| Each candidate row | 490 x 44 | OK |

## The live region is REUSED, not reinvented — and it is the subline itself

Entry 2's mechanism, applied to a second surface. The subline `View` carries
`role="status"` + `aria-live="polite"`, is mounted from first paint **including
through the pre-load placeholder**, and only its children swap.

**Verified by node identity across a real location change**, which is the check
that separates a working region from a present attribute:

| Check | Result |
| ----- | ------ |
| `[role="status"]` on Explore | **1** (EmptyState's is absent while the feed has rows) |
| `aria-live` | `polite` |
| Text before | `Sahuarita, AZ · within 25 mi` |
| Text after picking Springfield MA | `Springfield, MA · within 25 mi` |
| **Same region node across the change** | **true** |
| Confirm panel inside the region | **false** |

**One deliberate departure from Entry 2**, recorded so it is not read as drift:
Entry 2 keeps CTAs *outside* the region because a region re-announces everything
it contains. Here the region's contents **are** the two control labels — and the
combined string is exactly the announcement wanted. There is no other chrome
inside it. The confirm panel, which is a form, stays outside.

## The text input has a real label, by both mechanisms

A placeholder is not a label: it vanishes on first keystroke and is not reliably
exposed. Asserted in the DOM, not in source:

| Check | Result |
| ----- | ------ |
| `aria-label` | `"Town or zip code"` |
| `aria-labelledby` | `sparked-place-label` |
| That id resolves to a real node | **true**, text `"Town or zip code"` |
| Placeholder (decorative only) | `"Green Valley, AZ"` |

## Contrast — measured off the PAINTED element, not the token

Read back with `getComputedStyle` and composited by walking to the first opaque
ancestor, which resolved to `#14213d`. Hand-computed values agreed to rounding
(8.98 / 4.04 predicted, 8.95 / 4.03 measured).

### Dark — rendered

| Element | Colour | Surface | Ratio | Held to |
| ------- | ------ | ------- | ----- | ------- |
| Editable value (`ignitionGold` `#F7B731`) | painted `rgb(247,183,49)` | `#14213D` | **8.95:1** OK | 4.5:1 |
| Dotted underline (`rgba(247,183,49,0.6)` composites `#9C7B36`) | composited | `#14213D` | **4.03:1** OK | 3:1 |
| Connective words (`within`, `·`, `mi`) | `textMuted` composites `#81899e` | `#14213D` | 4.57:1 OK | 4.5:1 |
| Confirm panel body + candidate rows | `text` `#eef0ff` | card `#1d2a45` | 12.62:1 OK | 4.5:1 |

### THE CARD CONSTRAINT WAS APPLIED, NOT REDISCOVERED

Entry 2 recorded that `textMuted` **fails at 4.32:1 on a card** while clearing
4.57:1 on the page background. The confirm panel **is** a card, so every text
line on it is `colors.text`. A comment in `LocationControl.tsx` states this at
the point of edit, because "soften that line to textMuted" is the obvious future
change and it is the one that breaks it.

### Light — COMPUTED, NEVER RENDERED, and the affordance FAILS

| Element | Colour | Surface | Ratio |
| ------- | ------ | ------- | ----- |
| **Editable value** | `ignitionGold` `#F7B731` | `#f4f5f8` | **1.64:1 — FAILS** |
| **Connective words** | `lightPalette.textMuted` `#7a849e` | `#f4f5f8` | **3.43:1 — FAILS** (pre-existing) |
| Confirm panel body | `#1c2840` | `#ffffff` | 14.72:1 OK |

**The gold failure is a KNOWN, RULED trade, not an oversight.** It was measured
and put to the reviewer before the code was written; the ruling (2026-08-20) was
to keep the frozen reference's affordance token
(`design-reference/ui_kits/mobile-app/Screens.jsx:190`) and log the failure. It
is **latent, not live**: light mode is unreachable while the Appearance screen is
a stub, so nothing fails for a user today.

**This is now the THIRD inherited light-mode failure owned by the Appearance
arc**, and they must be fixed together:

1. `lightPalette.textMuted` at 3.43:1 — body copy on every screen (Entry 2)
2. `me.tsx:440` `brightOrange` at 1.85:1 (Entry 2)
3. **`ignitionGold` inline-edit affordance at 1.64:1 — the worst of the three**

Same root cause all three times, and Entry 1 named it: **a dark-first palette
does not become a light palette by reusing its hexes.**

## Correctness findings, because each one is a path to a WRONG value shown confidently

Not contrast matters, but they belong in the same record.

- **Confirmation is enforced for a SINGLE hit, not only ambiguous ones.**
  Verified: with the confirm list open, storage still held the previous origin.
  Nothing moves until a pick. The 2026-07-21 incident (632 miles off, no error)
  *was* a single confident hit.
- **Ambiguity is surfaced, never resolved silently.** `85614` renders all three
  candidates — Arizona, Bavaria, Poland — which the live API returns with
  **byte-identical importance scores**, so `limit=1` was picking a country on an
  uncontrolled tie-break. Verified end to end: picking Massachusetts for
  `Springfield` stored Massachusetts, **not** Illinois, which ranked first.
- **Stored state is validated on READ.** On web this store is `localStorage` —
  writable by any script on the origin and by devtools. A poisoned blob
  (`lat: 999`, `lng: -99999`, `radius: 100000`, a `NaN` history entry) was
  written and the page reloaded: the app fell back to the seed, `"Pwned"` never
  rendered, and the out-of-range coordinate never reached an RPC. This matters
  because an invalid coordinate reaches Postgres as `null`, and
  `events_within_radius` answers a null origin with an **empty feed and no
  error** — indistinguishable from "nothing near you".
- **Place names are NOT run through `lib/moderation.ts`.** A decision, not an
  omission: it is a blunt substring blocklist and it rejects real US towns —
  *Killeen* contains "kill", *Gunnison* contains "gun", *Bombay Beach* contains
  "bomb". Length caps at the network boundary are the guard instead.
- **No XSS path**, stated so it is not re-litigated: `display_name` is
  third-party community-editable data, but it renders through `<Text>`, which
  sets text content and never markup, on every platform.

## What this entry does NOT establish

- **No screenshots. Again.** The Browser pane could not composite frames during
  this arc — the identical limitation Entry 2 recorded, now seen twice, so treat
  it as the normal condition of this environment rather than a one-off. Layout,
  contrast and targets were DOM-measured. **Visual feel is on the human list.**
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1 and 2.
- **Nothing about iOS.** This arc adds no `announceForAccessibility` call of its
  own; it relies on the `EmptyState` path Entry 2 wrote, which has still never
  run on an iOS device.
- **Nothing about native at all.** Every measurement is Expo web. The
  AsyncStorage path in particular is exercised here as `localStorage`; the native
  bridge implementation is untested by this pass.
- **THE PRE-LOAD PLACEHOLDER HAS NEVER RENDERED, and the reason matters.**
  `"Finding your area…"` exists to cover the async-storage gap. On web there is
  effectively no gap — `localStorage` resolves inside a microtask, and sampling
  the live region every 50ms from first paint caught the resolved text at
  **6ms** and the placeholder never once. So the branch is written, typechecked
  and **unexercised**. It is the NATIVE path that actually needs it (a real
  bridge call), and native is untested by this pass. Same weakest-link shape as
  Entry 2's cold-start empty feed.
- **"No flash of the seed town" is argued structurally and confirmed AFTER the
  fact, not captured sub-frame.** A `MutationObserver` cannot survive the
  reload it is meant to observe, so no frame-by-frame capture exists. What IS
  verified: a stored `Green Valley, AZ @ 40mi` survived a reload intact, the
  seed did not overwrite it, and the string `"Sahuarita, AZ ·"` appeared
  nowhere in the rendered page. The structural argument is that the seed is
  written ONLY when the read returns nothing, so it cannot be rendered as a
  pre-load default — but that is an argument, and the empirical leg is
  post-hoc.
- **The `focusout` caveat on radius commit.** Radius commit was verified by
  dispatching `focusout` (React's `onBlur`); a synthetic `blur` event and an
  element `.blur()` call both failed to reach the handler. The commit path is
  proven, but **a real keyboard/tap blur on device has not been exercised** —
  human list.
- **No focus-ring audit and no reduced-motion audit.** This arc adds no motion.
  Not regressed; simply not measured.
- **The 30 bare `div[tabindex="0"]` elements still in the feed** were counted and
  are NOT from this arc — every control it adds carries `role`. They are Entry
  1/2's defect class surviving elsewhere (`saved.tsx`'s `FilterPill` is one
  confirmed instance, with a sub-44px target as well). **Open item.**

---

# Entry 4 — 2026-08-21 — Explore drops ended events (feed ENDED filter)

**The arc:** `events_within_radius` has no date predicate, so every published
event stayed in Explore forever, sorted by distance, wearing an `ENDED`
countdown chip. Last month's concert was in the feed. This arc filters ended
events out client-side, at fetch time, in `app/(tabs)/index.tsx`.

**No new interactive elements.** This was an accessibility *light* pass by
design: the arc adds no control, no label, no target, no motion. Two things
needed checking — that the existing live region still announces when the filter
empties the feed, and that Entry 2's same-node property survives a transition
this arc makes common.

## THE HEADLINE: the filter turned a silent path into the likely one, so the path got fixed

Entry 2's finding is that `aria-live` announces content changing **after** the
region is in the tree; a region mounted together with its message is silent.
`ListEmptyComponent` is unmounted whenever cards are rendering, so **cards →
empty** mounts the region and its text together — silent.

That path was theoretical before: a refresh that returned zero rows after
returning some. The ENDED filter makes it ordinary — the feed can now empty
without the RPC returning anything different. `onWiden` already solved this by
calling `setEvents(null)` first, putting the region back into its pending phase
so the message lands as a *change* to a node that already exists. **`onRefresh`
now does the same.** The brief empty beneath the refresh spinner is what the
pull gesture means; silence at the moment the app has something to say is not.

## Verified in the DOM, including node identity

Sampled every 50ms across the real cards to empty transition, driving the
**shipped `onRefresh` handler** (pulled off the FlatList's `refreshControl`
prop via the React fiber, so this is the real callback, not a reimplementation):

| Check | Result |
| ----- | ------ |
| Pre-state: cards rendered, EmptyState region **absent** | `regionCount 1` (LocationControl only), cards present |
| Region mounts EMPTY first (spinner phase) | **true** |
| Same node every frame once mounted | **true** |
| Message lands in **that same node** | **true** |
| Mount to message | 559ms, 12 samples |
| `[aria-live="polite"]` after | **2** — LocationControl (Entry 3) + EmptyState |
| `[role="status"]` after | **2**, same two |
| `ENDED` chips in the feed, clean state | **0** (previously the common case) |
| `[tabindex]` nodes added by this arc | **0** |

**The node-identity row is again the meaningful one.** Asserting only that the
message appears would pass against a region that mounts with its text and never
announces — which is exactly what this path did before the fix.

An earlier run of this same test reported the region "never receiving text."
That was a **probe defect, not an app defect**: the selector excluded any region
containing the word "within", and the empty-state body copy is "…what's
actually **within** your radius…". Recorded because a wrong probe that
disproves a working fix is the same failure class as a wrong probe that
confirms a broken one.

## The filter was proven by what it KEEPS, not only by what it removes

At the seeded origin every row has ended (see counts below), so the feed empties
completely — and **an empty feed cannot distinguish a correct filter from
`filter(() => false)`**. A positive check was required rather than optional.

Five synthetic rows covering every branch of `hasEnded` were injected into the
RPC **response** (page-side `fetch` wrapper — no source edit, no database
write), then read back out of the rendered DOM:

| Case | `starts_at` / `ends_at` | Expected | Rendered |
| ---- | ----------------------- | -------- | -------- |
| 1 — future | +2d / +2d3h | keep | **kept**, chip `2 DAYS` |
| 2 — in progress | −1h / +6h | keep | **kept**, chip `NOW LIVE` |
| 3 — just ended | −5h / −1h | drop | **dropped** |
| 4 — null end, inside 3h grace | −1h / `null` | keep | **kept**, chip `NOW LIVE` |
| 5 — null end, past 3h grace | −5h / `null` | drop | **dropped** |

19 rows in, 3 rendered. Case 2 is the one the rule turns on: a live event is
the most useful thing a discovery feed can show, and `eventCountdown` reads an
in-progress event as `LIVE`, never `ENDED`.

## Survivor counts at the seeded origin — zero, at every radius

Read from the app's own RPC responses at 31.9576 / −110.9556, 2026-08-21
~19:00Z:

| Radius | RPC returned | Survived the filter |
| ------ | ------------ | ------------------- |
| 25 mi (default) | 13 | **0** |
| 50 mi | 14 | **0** |
| 100 mi (MAX) | 14 | **0** |

The latest `ends_at` anywhere in the set is `2026-08-20T05:00:00Z` — about 38
hours before the measurement. **Every seeded event has ended, so Explore is the
empty state at every radius.** That is the filter working and the 1b empty state
doing its job, not a regression.

Side effect worth recording: at 100 mi the widen CTA correctly disappears
(`canWiden` false at `MAX_RADIUS`). Entry 2 noted that branch had never been
seen render; it has now.

## What this entry does NOT establish

- **No screenshots. Third arc running.** The pattern from Entries 2 and 3 holds —
  treat it as the normal condition of this environment. Everything here is
  DOM-measured. **Visual feel is on the human list.**
- **The pull GESTURE is unproven, only the handler it calls.** `onRefresh` was
  invoked directly off the fiber. Whether react-native-web wires a real pull to
  it on a touch device, and whether the native `RefreshControl` does, is
  untested. Same class as Entry 3's `focusout` caveat.
- **The pre-state was captured in a separate observation**, immediately before
  the sampled series, not inside it — by the first 50ms sample `setEvents(null)`
  had already applied. So "cards were on screen" and "the region mounted empty"
  are two adjacent measurements, not one continuous capture.
- **Nothing about native or iOS.** Expo web only. This arc adds no
  `announceForAccessibility` call of its own; it relies on the `EmptyState` path
  Entry 2 wrote, which has still never run on an iOS device.
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1–3.
- **No contrast, target or focus measurements.** The arc paints nothing new and
  adds no control. Not regressed; deliberately not measured.
- **A never-empty feed was never observed**, because the seed data cannot produce
  one. Every "cards rendering" state in this entry was synthetic. The
  filter-keeps-things evidence is real but injected.
- **THE FOCUS-REFETCH PATH IS STILL SILENT ON cards to empty, and this arc did
  not close it.** `onWiden` and `onRefresh` blank to `null` first; the
  `useFocusEffect` refetch does not. Return to Explore from another tab after the
  last card ended and the region mounts with its text — silent, by Entry 2's own
  finding. Left open deliberately: blanking on every focus return would flash a
  spinner each time the user switches tabs back, which is a visible regression
  traded for a rare case. **Partly mitigated:** a location or radius change also
  routes through that effect, but LocationControl owns its own live region
  (Entry 3) and announces the change itself, so only the plain tab-return case
  is unannounced. **Open item.**
- **`[tabindex]` count is 7 here versus Entry 3's 30 — that is not progress.**
  The bare `div[tabindex="0"]` defect lives on the event cards, and this feed has
  no cards to render. Entry 1/2's defect class is unchanged and still open.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-08-21, against `main` @ `d9df9df` plus this arc's
working tree (`CLAUDE.md`, `app/(tabs)/index.tsx`). `npx tsc --noEmit` clean.
`npx expo lint` reports one error in `index.tsx` (`react/no-unescaped-entities`,
the `Couldn't load events` apostrophe) which is **pre-existing at `d9df9df`
line 205** and simply moved to line 244; this arc adds no new lint finding.
Synthetic rows were injected into the `fetch` response in the page — **no source
file and no database row was modified to produce any measurement here.**

---

# Entry 5 — 2026-08-25 — Date & time pickers: three shipped defects

**The arc:** `components/pickers.tsx` — the shared `DateField` / `TimeField`
used by the paid wizard and Curbside. Three defects found in the 2026-08-21
date-surface recon, fixed together because they are one file and one DOM
measurement. **No SQL, no schema, no migration, no RPC** — the privilege-audit
gate is N/A under CLAUDE.md's carve-out, stated rather than omitted, and the
grant surface is provably untouched because no file under `supabase/` was
written and no `GRANT` / `CREATE` / `ALTER` statement was executed.

## THE HEADLINE: the recurring live-region shape, and the rule that stops it

**This is the fourth consecutive arc in which the same defect has been
re-derived from scratch** — Entry 2 (both empty states), Entry 3 (Explore
header), Entry 4 (`onRefresh`), and now this arc's validation message. It was
re-discovered each time and the avoidance rule was never written down. Writing
it down is the point of this section.

**The shape.** `aria-live` announces content that changes *after* the region is
already in the accessibility tree. A region that mounts *together with* its
text announces nothing. The failure is silent, and it is invisible to the
typechecker, to source review, and to a DOM snapshot taken after the fact —
because at that moment the attribute IS present and the text IS in it.

**The rule, and it is mechanical:**

> **The live-region node is mounted unconditionally. Only its CHILDREN swap.**
> Never `{cond && <View role="status">…</View>}` — that is a conditional NODE.
> Write `<View role="status">{cond ? <Text>…</Text> : null}</View>`.
> **Style the absence, never unmount it:** conditional margin, conditional
> padding, conditional height — never a conditional node.

This arc's validation message was first written in the wrong shape and caught
in review before it shipped. That is the first time this defect has been caught
rather than re-discovered, and the rule above is why it should be the last.

**The corollary for the check:** asserting that the message *appears* proves
nothing — it passes against a region that remounts every time and therefore
never announces. **Assert node identity across the transition.** Every entry
since Entry 2 has done this; this one does it below.

## Defect 1 — the calendar opened on the wrong month

`DateField` seeded `viewYear` / `viewMonth` with `useState` from `value` and
never synced them again. When `value` changed from OUTSIDE — the wizard's Start
bumping End (`create/event.tsx`), or Curbside's `changeStart` clamp — the
calendar kept its MOUNT-time month.

**It typechecks, never throws, and reads to the host as "the date didn't
change."** Three attempts in Design failed to reproduce it, which is why this
entry carries a before/after rather than an assertion of success.

### Reproduced, then fixed, by the identical drive

`pickers.tsx` was reverted to `615a427` with `git stash`, the drive re-run
click-for-click, then the fix restored. Both runs: open Start, five real clicks
on the month chevron to Dec 2026, click `Dec 3, 2026`, then open **End's**
calendar and read the DOM.

| Assertion (End's calendar, after Start moved to Dec 3) | Pre-fix `615a427` | Post-fix |
| --- | --- | --- |
| Month header | **`Aug 2026`** | **`Dec 2026`** |
| `Dec 3, 2026` cell present | **false** | **true** |
| Day cells rendered | 31 | 31 |
| Cells DISABLED by `min` | **31 of 31** | **2 of 31** (Dec 1–2) |
| Cells ENABLED | **0** | **29** |
| Cells showing the selected treatment | **0** | **1** — `Dec 3, 2026` |

**The enabled-cell count is the discriminating number.** A December header
alone could come from something other than this fix; `0 enabled` → `29 enabled`
is the defect itself — a calendar on which every day was inert.

### Selection was asserted from the PAINTED element, and the reason matters

**`accessibilityState` is inert on web.** rnw 0.21.2 has no handler for it in
`forwardedProps/index.js`, `createDOMProps/index.js`, or
`exports/Pressable/index.js` — so `accessibilityState={{ selected }}` reaches
no DOM attribute at all. (`disabled` survives independently: `Pressable`
emits `aria-disabled` and `tabindex="-1"` at `Pressable/index.js:125`.) There
is therefore **no `aria-selected` to assert**, and selection was read off the
painted treatment instead:

| Treatment | Count | Meaning |
| --- | --- | --- |
| weight 900, `rgb(20,33,61)`, extra child node (`GradientFill`) | **1** | selected — `Dec 3, 2026` |
| weight 600, `rgb(238,240,255)` | **28** | enabled, unselected |
| weight 600, `rgba(238,240,255,0.25)`, `aria-disabled="true"` | **2** | disabled by `min` |

1 + 28 + 2 = 31. `Dec 4, 2026` was read as an explicit negative control.

This is **Entry 1's standing rule, third instance**: an accessibility prop is
not verified by the typechecker, and here it was not verified by the
platform either. **OPEN ITEM** — the durable fix is `role="gridcell"` +
`aria-selected` inside a `role="grid"`, which is calendar structure and was out
of scope for this arc.

### The mechanism, and what it deliberately does not do

Two mechanisms, because neither subsumes the other:

- **`toggleCalendar` re-derives the view on OPEN**, so a browse to November that
  was closed without picking does not persist into the next open.
- **A render-phase sync** (`syncedTo` state compared against `value` during
  render) catches `value` changing while the calendar is ALREADY open.

**Not a `useEffect`**: an effect runs after commit, so the wrong month paints
for a frame before correcting — and that frame is exactly what a screenshot
would capture. Adjusting state during render re-renders before paint.

**The guard is the VALUE, not the render.** An unrelated re-render — theme,
parent state, a sibling field — fails the `value !== syncedTo` comparison and
changes nothing, so a user who browsed to November stays on November. The only
re-syncs are their own pick (which closes the calendar in the same handler) and
a real external change, where jumping is the correct behaviour.

## Defect 2 — labels, verified as real DOM attributes

`TimeField` hardcoded `accessibilityLabel="Start time"`, so the wizard's **End**
time field announced itself as "Start time" — a live 4.1.2 defect on a shipped
control. `DateField`'s shell had no role, no label and no disclosure state.

| Element | Before | After (read from the DOM) |
| --- | --- | --- |
| Start time input | `aria-label="Start time"` | `aria-label="Start time"` |
| **End time input** | **`aria-label="Start time"`** | **`aria-label="End time"`** |
| Date shell (Starts) | no role, no label | `role="button"`, `aria-label="Starts, Aug 25, 2026"` |
| Date shell (Ends) | no role, no label | `role="button"`, `aria-label="Ends, Aug 26, 2026"` |
| Disclosure state | absent | `aria-expanded` `false` → **`true`** on open, on that field only |
| AM/PM pair | `"AM"` `"PM"` ×2 fields = 4 identical | `"Start time AM/PM"`, `"End time AM/PM"` |
| Month chevrons | `"Previous month"` ×2 = 4 identical | `"Previous month, Starts"` / `", Ends"` |
| Chevron role | **`generic`** (labelled div, not a button) | `role="button"` |

The chevrons' `generic` reading was found by the accessibility-tree read, not by
source — the label was present and correct while the element was not a button.
Entry 2's `div[tabindex="0"]` finding, same shape.

**All `accessibility*` spellings were converted to `aria-*` / `role`.** rnw
0.21.2 logs a deprecation for EVERY one of them, `accessibilityLabel`
included (`createDOMProps/index.js:417`, `:605`, `:339`) — not only the three
Entry 2 named. The `aria-` form is a typed View prop in RN 0.86
(`ViewAccessibility.d.ts:39, :58, :100`) and `TextInputProps extends ViewProps`,
so one spelling covers web, iOS and Android.

## Defect 3 — single-day events now require End time after Start time

7:00pm → 10:00am on one day produced `ends_at < starts_at`, passed every client
check, reached `.insert()`, and came back as the column check violation —
surfaced raw, so the host read a Postgres constraint string.

Blocked at **step 1**, where both offending fields are on screen, not only at
Review three steps later. `canPublish` carries the same guard so `.insert()`
stays unreachable either way.

**Deliberately stricter than the database.** The column check is
`ends_at is null or ends_at >= starts_at`
(`20260708000001_core_spine.sql:268`), which ACCEPTS a zero-length event. The
client blocks `<=`, so 7pm → 7pm is refused here. This is a client rule tighter
than the constraint, not a mirror of it.

### Verified by driving the real control

| Check | Result |
| --- | --- |
| Valid state (7:00 PM → 10:00 PM, same day) | region present, **text empty**; Continue `tabindex="0"` |
| Flip End to AM (7:00 PM → 10:00 AM, same day) | message renders; Continue **`aria-disabled="true"`, `tabindex="-1"`** |
| Click Continue while invalid | **still `STEP 2 OF 5`** — the `next()` guard, not just the attribute |
| **Same region node across valid → invalid → valid → invalid** | **true** |
| Region count on the step | 1 |
| Multi-day: End date → next day, times unchanged | message **cleared**, Continue re-enabled, **same node** |

The multi-day row is the one the rule turns on: 7:00 PM day 1 → 10:00 AM day 2
is inverted CLOCK time and a perfectly valid EVENT, and it stays allowed.

### CONTRAST: THE NEW MESSAGE FAILS 1.4.3, AND THE TOKEN IS THE CAUSE

Measured off the painted element per Entry 3's method, compositing to the first
opaque ancestor:

| Element | Painted | Surface | Ratio | Held to |
| --- | --- | --- | --- | --- |
| **Validation message** | `danger` `rgb(239,68,68)` | `#14213D` | **4.24:1 — FAILS** | 4.5:1 (12px / 400) |

**The failure is the token, not this message.** `darkPalette.danger` `#ef4444`
is **4.24:1 on the page background and 3.80:1 on a card**, and it is already
used at 12px for the wizard's existing `{error}` line (`create/event.tsx`) —
so this arc's message inherits a live failure rather than creating one.
Candidates computed against `#14213D` / `#1d2a45`:

| Token | hue | on `#14213D` | on card `#1d2a45` |
| --- | --- | --- | --- |
| `danger` `#ef4444` (current) | 0.0° | 4.24 ❌ | 3.80 ❌ |
| `brand.flameRed` `#ff6348` | 8.9° | 5.42 ✅ | 4.85 ✅ |
| `red-400` `#f87171` | 0.0° | **5.77** ✅ | **5.17** ✅ |

`lightPalette.danger` `#b91c1c` on `#f4f5f8` is **5.93:1** and passes, so this
is a dark-mode-only failure — the mirror image of Entries 1–3, where the
light palette was the broken one.

#### `flameRed` WAS PROPOSED, AUDITED, AND REJECTED — record the reason

`brand.flameRed` was the obvious swap because it clears 4.5:1 and adds no new
colour. **The audit that preceded the change killed it**, and the finding is
recorded here because "use the existing token" will be proposed again:

> **`flameRed` `#ff6348` and `sparkCoral` `#ff5f4e` are 3.1° apart in hue with a
> contrast ratio of 1.019:1 between them — they are the same colour.**

`sparkCoral` is **stop 0 of the spark gradient** (`colors.ts:31`), which
`colors.ts:24` reserves for "ACTIONABLE elements only (CTAs, host/monetization
actions…)". Painting `danger` with it would give every error message and every
destructive-action label the colour of the primary CTA — and
`(tabs)/workspace.tsx:423` states the opposing rule explicitly at the point of
edit: *"Destructive confirm — danger-tinted, NEVER gradient. The gradient is
reserved for actions a host wants to take."* The swap would have satisfied
1.4.3 by breaking 1.4.1's neighbour — the meaning carried by colour.

**`red-400` `#f87171` is the surviving candidate**: hue 0.0°, identical to
today's `danger`, so it stays red-red; 5.77:1 / 5.17:1, clearing 4.5:1 on both
surfaces; and 5.8° from `sparkCoral` on the far side, away from the gradient.
It does introduce a new hex.

#### The token is never a fill — but the same red WAS, hardcoded, 12 times

Audited before proposing any change. `theme.colors.danger` resolved only to
text `color`, `Ionicons` `color`, and `ActivityIndicator` `color` — **never a
`backgroundColor` and never a fill.** But **12 hardcoded `rgba(239,68,68, α)`
literals** (across 11 lines — `workspace.tsx:434` carried two in one ternary)
painted the same red as backgrounds and borders:

| Site | α | Use |
| --- | --- | --- |
| `create/event.tsx:428` | 0.55 | photo-cap slot border |
| `create/event.tsx:1373` | 0.08 | "Trim your photos" panel background |
| `create/event.tsx:1375` | 0.45 | that panel's border |
| `(tabs)/workspace.tsx:346` | 0.10 | delete-workspace panel background |
| `(tabs)/workspace.tsx:348` | 0.28 | that panel's border |
| `(tabs)/workspace.tsx:433` | 0.55 | **destructive confirm** border |
| `(tabs)/workspace.tsx:434` | 0.26 | **destructive confirm** fill, *pressed* |
| `(tabs)/workspace.tsx:434` | 0.16 | **destructive confirm** fill, idle |
| `(tabs)/workspace.tsx:1037` | 0.22 | delete-event row border |
| `(tabs)/workspace.tsx:1038` | 0.08 | delete-event row fill, pressed |
| `(tabs)/workspace.tsx:1154` | 0.55 | delete-event confirm border |
| `(tabs)/workspace.tsx:1155` | 0.16 | delete-event confirm fill |

Changing the token alone would have desynchronised these — the panel keeping a
red-red tint while its own label moved hue, on the two most safety-critical
surfaces in the app. **All 12 moved in the same commit**, converted to alpha
derivations via a new `withAlpha(hex, alpha)` helper in `theme/colors.ts`, so a
tint is computed from the same value its label reads instead of duplicated
beside it. Every α is preserved unchanged except the one noted below.

**Second effect, a fix rather than a side effect:** those literals were
dark-mode reds hardcoded into components that render in BOTH modes. Deriving
from `theme.colors.danger` makes the tints mode-aware for the first time.

#### THE HEADLINE OF THIS CHANGE: the label failed on its own panel, not on the page

The page-background number (4.24:1) understated the problem. The real surface
for a `danger` label is usually a `danger`-TINTED panel, and **all four tint
levels failed 4.5:1** before this change:

| Panel fill | label, old `#ef4444` | label, new `#f87171` |
| --- | --- | --- |
| α 0.08 | 3.97 ❌ | **5.24** ✅ |
| α 0.10 | 3.90 ❌ | **5.07** ✅ |
| α 0.16 | 3.67 ❌ | **4.62** ✅ |
| α 0.26 (pressed) | 3.25 ❌ | 3.87 ❌ → **removed, see below** |

#### The one alpha that changed, and why it is a destructive-control ruling

`workspace.tsx:434`'s pressed fill was **α 0.26**, which left that button's own
label at **3.87:1 at the instant of the press** — still a failure after the
token swap. Ruled 2026-08-25: **the pressed fill drops to 0.16, matching idle,
and press feedback moves to the border.** The reasoning is recorded because it
generalises: α 0.20 would have reached 4.16, and shipping a number that fails by
less is the worst of both. On a delete confirmation the press is the last moment
someone can change their mind, so the label has to stay readable through it. A
border-only press state is a smaller loss than a label that dims exactly when it
matters most.

The pressed border is `withAlpha(danger, 0.75)` against an idle `0.55` — a
**1.483:1 step**, chosen in this arc and open to revision. **Status: COMPUTED,
NOT RENDERED.** Exercising it means dispatching a pointer sequence at a button
labelled "Delete everything" on a real workspace with real events; the risk of
completing that gesture is not worth a contrast reading, and it is on the human
list instead. Idle border measures 2.71:1 composited; pressed computes to 4.01:1.

#### Verified off the painted element

Read back with `getComputedStyle` and composited by walking to the first opaque
ancestor, per Entry 3's method.

| Surface | Painted | Measured |
| --- | --- | --- |
| Wizard step-1 validation message | `rgb(248,113,113)` on `rgb(20,33,61)` | **5.77:1** ✅ |
| "Delete everything" confirm — label on its own α 0.16 tint | `rgb(248,113,113)` on composited `rgb(52,40,58)` | **5.03:1** ✅ |
| Delete-event row border (α 0.22) | `rgba(248,113,113,0.22)` | hue 0.0° |
| Delete-workspace panel (α 0.10 / 0.28) | `rgba(248,113,113,0.1 / 0.28)` | hue 0.0° |

**Tint, border and label all resolve to hue 0.0° from one token** — asserted
directly, and it is the check that proves the wash and its label can no longer
drift apart.

**One prediction was wrong in the safe direction and is corrected here rather
than quietly restated:** the α 0.16 confirm was predicted at 4.62:1 against
`#14213D`. It measures **5.03:1**, because the real surface under that sheet is
`deepNavy` `#0f1a30`, not the page navy. The prediction used the wrong base
surface. 4.62 remains the correct figure for an α 0.16 tint on `#14213D`.

#### The four borders improve but stay below 3:1 — deliberately

| α | old, composited on `#14213D` | new |
| --- | --- | --- |
| 0.22 | 1.24 | 1.39 |
| 0.28 | 1.34 | 1.54 |
| 0.45 | 1.75 | 2.15 |
| 0.55 | 2.04 | 2.60 |

All four rise; none reaches the 1.4.11 3:1 floor. **Held to be acceptable on
Entry 1's lane-stripe argument, applied to a second surface:** the border is
reinforcement and is never the sole carrier — every one of these panels states
its meaning in text ("Delete this workspace?", "Delete everything", "Trim your
photos to switch"), and each pairs the border with a `danger`-coloured label
that does clear 4.5:1. WCAG 1.4.1 is satisfied for the same reason. **If a
future panel drops its text and leans on the tint alone, this justification
lapses and the borders need re-deciding.**

#### Light mode — COMPUTED, NEVER RENDERED, and it improves

`lightPalette.danger` `#b91c1c` is **unchanged**: it already measures 5.93:1 on
`#f4f5f8`, and `#f87171` would fail there. This is a **dark-palette-only**
change.

The latent improvement is in the tints. Today's hardcoded literals would have
painted dark-mode reds onto a white page in light mode regardless of the light
token; derived, they become `#b91c1c`-based and a label on an α 0.08 light wash
computes to **5.21:1**. Unreachable and unverified for the same structural
reason as Entries 1–3 — the Appearance screen is still a stub — so it carries
the same status: **computed, never rendered**, and it belongs to the Appearance
arc's render pass alongside the three inherited failures listed there.

## Touch targets — WCAG 2.5.5, measured on both axes

`getBoundingClientRect()`, calendar open, per Entry 3's measure-both-axes rule:

| Control | Rendered | |
| --- | --- | --- |
| Date field shell | 592 x 56 | OK |
| Time field (padded container — the real target) | 592 x 48 | OK |
| `<input>` element inside it | 404 x 21 | — see note |
| **Month chevron** (×2 per calendar) | **24 x 26** | **FAIL** |
| **Calendar day cell** | **77 x 30** | **FAIL** |
| **AM/PM segment** | **37 x 21** | **FAIL** |

No horizontal overflow.

**The three failures are pre-existing, were RULED not-fixed on 2026-08-25, and
the reason is recorded so it is not re-litigated:** the day-cell fix reflows the
calendar grid, which is the visual-design change this arc was fenced against,
and doing it here would mean the demo gate tested a layout that changed
underneath it.

**`hitSlop` DOES NOT APPLY ON WEB, and this is the detail that gets "fixed"
twice.** The chevrons carry `hitSlop={8}`, which on native expands the touch
area to roughly 40 x 42 — still short of 44, and on react-native-web it does
nothing at all. A future pass that reads the source, sees `hitSlop`, and
concludes the target is already handled will have fixed nothing. **The fix is
`minWidth: 44` + `minHeight: 44` + centring**, which is Entry 3's 44x29 remedy.

The `<input>` row is listed for completeness, not as a failure: its target is
the 592 x 48 padded container that receives the tap, not the text box.

## What this entry does NOT establish

- **NOT MEASURED AT 375 OR 1280.** Every number above was taken at a viewport
  of **3822 x 1412** (`devicePixelRatio` 0.9, 3440px display). `resize_window`
  reported success but `outerWidth` stayed at 3440 — the window is maximised
  and the resize is a no-op, confirmed by re-measuring after requesting both
  1280x800 and 420x800. **What IS established:** the wizard column is
  `maxWidth: 640, width: '100%'` (`create/event.tsx:1248`) and step 1 contains
  no viewport branch — the only `breakpoints` use in the file is inside the
  vendor editor on the Details step — so the column renders at its 640 cap
  (measured 592 inside padding) at any viewport ≥ 688, and the desktop numbers
  are the 1280 numbers. **At 375 the column narrows to ~327 and the day-cell
  WIDTH changes; that is unmeasured and still owed.**
- **CURBSIDE'S `TimeField` LABEL IS UNVERIFIED IN THE DOM, and stays that way
  deliberately.** The `label="Start time"` prop is the same one-line change
  verified twice over in the wizard — where both `aria-label`s were read
  straight off the rendered inputs — but the Curbside instance itself was never
  rendered. The account is at its Curbside quota, so `/create/curbside` returns
  the conversion screen and the form, and therefore the `TimeField`, never
  mounts. **Clearing the quota means writing to the ledger, which is exactly
  what the reseed declined to do**, so this is left open rather than bought with
  a ledger edit. Per Entry 1's standing rule the wizard evidence does not
  transfer: an accessibility prop is verified where it renders, not where an
  identical call site renders. **Recorded as unverified — not as a pass.**
- **No screenshots. Fourth arc running.** `Page.captureScreenshot` timed out at
  30s on every attempt, in real Chrome this time rather than the Browser pane —
  so treat it as the environment, not the surface. Entries 2, 3 and 4 recorded
  the same. **Visual feel is on the human list**, and this arc's fence forbade
  visual change, so there should be none to feel.
- **Nothing about native or iOS.** Expo web only. `accessibilityState` is left
  in place on the day cells and AM/PM segments precisely because native honours
  it, and that native path has never run.
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1–4. The `danger` contrast finding above is dark-mode-only; the light
  value passes.
- **The `syncedTo` render-phase sync is unexercised under React StrictMode
  double-rendering.** It is idempotent by construction (the second pass finds
  `value === syncedTo`), but that is an argument, not a measurement.
- **No focus-ring audit, no reduced-motion audit.** This arc adds no motion.
- **Day cells and AM/PM segments are still role-less `generic` elements** with
  labels — 31 of them per open calendar. Only the shells and chevrons were given
  `role`. Entry 1/2's defect class, still open, and the biggest remaining item
  in this file.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-08-25, against `main` @ `615a427` plus this arc's
working tree (`components/pickers.tsx`, `app/create/event.tsx`,
`app/create/curbside.tsx`). Driven in Chrome under a real signed-in session.
`npx tsc --noEmit` exits 0. `npx expo lint` reports **64 problems (59 errors, 5
warnings)** both before and after — the baseline was taken by stashing the three
files back to `615a427`, re-running, and popping — so **this arc adds no lint
finding**; none of the 64 are in `pickers.tsx`. The pre-fix reproduction was
produced by `git stash` on `pickers.tsx` alone, and the fix restored and
re-confirmed by grep for its markers. **No source file was edited to produce a
measurement, and no database row was read or written by this arc.**

---

# Entry 6 — 2026-08-25 — Explore header search (Stage 2b-i)

**The arc:** a collapsed search icon in the Explore header expanding to a
two-tier finder — Tier 1 matches filter NAMES (the 13 `public.categories` rows
plus "Free"), Tier 2 matches event TITLES against the feed's already-loaded
array, with a "just past your radius" overflow band for Tier 2 only. New:
`components/ExploreSearch.tsx`, `components/Pill.tsx`, `lib/searchMatch.ts`,
`lib/categories.ts`. **No SQL, no schema, no migration, no RPC** — the
privilege-audit gate is N/A under CLAUDE.md's carve-out, stated rather than
omitted. The grant surface is provably untouched: no file under `supabase/` was
written and no `GRANT` / `REVOKE` / `CREATE` / `ALTER` statement was executed.
`lib/categories.ts` reads `public.categories`, which `anon` and `authenticated`
have held `select` on since 0002 — it CONSUMES an existing grant and adds none.
The widened read calls the existing `events_within_radius` with a different
`radius_miles`; no argument was added, so no DROP, so no ACL reset.

> **Corrected 2026-09-28:** the just-past band now also covers interest matches and applied filters (Explore-blocks arc). ("Tier 2 only" above is as of this entry.)

## THE HEADLINE: the live-region rule was APPLIED, not re-derived — first time

Entry 5 wrote the rule down after four consecutive arcs re-discovered the same
defect from scratch. **This arc is the first to consume it.** The region was
written in the correct shape at first draft — mounted unconditionally inside the
panel, only its children swapping, the absence styled with conditional padding —
and there was no defect to find, because the rule pre-empted it.

Two design consequences fell out of the rule rather than out of taste:

- **The result rows are OUTSIDE the region.** A live region re-announces
  everything it contains, so rows inside it would read the whole list aloud on
  every keystroke. Only the count summary lives in the region. That is Entry 2's
  CTA rule, applied to a list.
- **The announcement is HELD until the widened read settles.** A sparse search
  fires a second RPC; announcing the in-radius count and then correcting it a
  round trip later is two announcements for one user action. `overflowPending`
  is derived, not stored, and gates the string.

### Verified by node identity across FIVE transitions, not by presence

Asserting the text *appears* proves nothing — it passes against a region that
remounts every time and therefore never announces. The panel's region node was
captured on open and compared after every transition:

| Panel state | Region text | Same node |
| --- | --- | --- |
| Opened, nothing typed | *(empty)* | — captured here |
| `"mar"` | `1 filter` | **true** |
| `"can"` | `1 event` | **true** |
| `"zzzq"` | `No matches` | **true** |
| Markets applied | `1 event for Markets` | **true** |
| Filter cleared | *(empty)* | **true** |

`[role="status"]` count inside the panel: **1**. On the page while the panel is
open: **2** — this one plus LocationControl's (Entry 3), which is outside the
panel and carries the location string. On close the panel's region unmounts and
the page is back to 1. The trigger's `aria-expanded` tracks it: `true` on open,
`false` after Escape, after Cancel, and after a scrim tap.

## The input has a real, VISIBLE label — Entry 3's precedent, both mechanisms

| Check | Result |
| --- | --- |
| `aria-label` | `"Search filters and events"` |
| `aria-labelledby` | `sparked-explore-search-label` |
| That id resolves to a real node | **true**, text `"Search"` |
| That node is VISIBLE (a rendered eyebrow, not a hidden span) | **true** |
| Placeholder (decorative only) | `"Free, Music, or an event name"` |
| Trigger → panel association | `aria-controls="sparked-explore-search"`, resolves |

## Touch targets — `getBoundingClientRect()`, BOTH axes, both viewports

Entry 3's `44 x 29` is why no measurement here is height-only.

| Control | 1280 wide | 375 wide |
| --- | --- | --- |
| Search trigger (collapsed) | **44 x 44** | 44 x 44 |
| Search input | 406 x **44** | 168 x **44** |
| Clear search (`×`) | 44 x 44 | 44 x 44 |
| Cancel | 44+ x 44 | 44+ x 44 |
| Filter row (Markets / Free) | 518 x **47** | 333 x **47** |
| Clear applied filter | **44 x 44** | 44 x 44 |
| `Pill` — longest label ("Art") | 50 x **44** | — |
| `Pill` — SHORTEST label ("All") | **49 x 44** | — |

The `Pill` "All" row is the one that matters: at the old `paddingHorizontal: 16`
with no floor it is the narrowest case in the app, and `minWidth: TARGET` is
what keeps it above 44. Height was ~30 before this arc.

## A LAYOUT DEFECT FOUND BY MEASURING, invisible in source and at 1280

At 375x812 the panel measured **861pt tall in an 812pt viewport** — 49pt hanging
off the bottom, with the inner `ScrollView` unable to scroll to reach it.

The cause: the panel's `maxHeight: '100%'` had **no definite parent height to be
a percentage of**. Its container was `position: absolute` with `top/left/right`
and no `bottom`, so the box was auto-height and the cap resolved to nothing. It
reads as correct in source, and at 1280x720 the content was short enough that
nothing overflowed — the bug only existed where the content was taller than the
screen.

Fixed by giving the container `bottom: 0` (a definite height for the cap) plus
`pointerEvents="box-none"` — **the second half is not optional**: a full-screen
container swallows the taps meant for the scrim behind it, and tap-outside-to-
close would have silently stopped working. Both halves re-measured:

| Check, 375x812, query `"a"` (3 filters + 2 events) | Before | After |
| --- | --- | --- |
| Panel height | **861** | 763 |
| Panel bottom vs viewport (812) | **863 — off-screen** | 763 — fits |
| Inner scroller present and scrollable | — | **true** |
| Scrim element under a click at (60, 300) | — | the `aria-hidden="true"` scrim |
| Scrim tap closes the panel | — | **true** |
| `document.scrollWidth > innerWidth` (horizontal overflow) | false | **false** |

## `Pill` — one component, two live defects retired

`FilterPill` (`saved.tsx`) and the `CategoryPicker` pill (`create/event.tsx`)
were the same control written twice, and both carried the same two defects: no
`role`, so RNW rendered a bare `div[tabindex="0"]` (4.1.2 — Entry 2's finding),
and a height left to padding arithmetic (`paddingVertical: 7` around 12px text
≈ 30pt, failing 2.5.5). A third copy was about to be written for search. It was
written once instead.

| Property | Before (both copies) | After (`components/Pill.tsx`) |
| --- | --- | --- |
| Tag / role | `DIV`, `tabindex="0"`, no role | **`BUTTON`, `role="button"`** |
| Selected state | `accessibilityState={{selected}}` — **no DOM attribute** | **`aria-pressed="true"` / `"false"`, read from the DOM** |
| Height | ~30pt | **44** |
| Width floor | none | **`minWidth: 44`** (measured 49 at "All") |
| Selected fill | gradient | gradient — `svg` present only when pressed |

### `aria-pressed`, and why not the two obvious alternatives

- `accessibilityState={{selected}}` is **inert on web** (Entry 5) — it reaches
  no DOM attribute at all.
- `aria-selected` IS typed by RN 0.86, but it is not valid ARIA on
  `role="button"`; it belongs to option/tab/row.
- `aria-pressed` is correct for a toggle button, and **rnw 0.21.2 forwards it** —
  `dist/modules/forwardedProps/index.js` lists it in `accessibilityProps`. But
  **RN 0.86 does not TYPE it**: `ViewAccessibility.d.ts` declares `aria-busy`,
  `-checked`, `-disabled`, `-expanded`, `-selected` and no `pressed`. Hence the
  one-line spread shim in `Pill.tsx` rather than an inline prop, which does not
  compile. Verified in the DOM, not assumed from the forward list.

**OPEN ITEM:** RN maps no NATIVE trait for `aria-pressed`, so on iOS/Android the
pressed state is carried by the label and the gradient alone. Web is the
platform this arc could verify and the platform it is verified on.

## Contrast — measured off the PAINTED element, composited to the first opaque ancestor

The panel paints `bgDeep` `#0f1a30`; the field paints `cardBg` over it,
compositing to `rgb(25,35,56)`. Hand-computed values agreed with the measured
ones to rounding (8.64 / 4.74 predicted, 8.58 / 4.71 measured).

### Dark — rendered

| Element | Painted | Surface | Ratio | Held to |
| --- | --- | --- | --- | --- |
| `"Search"` label eyebrow (`brightOrange`) | `rgb(252,163,17)` | `#0f1a30` | **8.58:1** OK | 4.5:1 |
| **Match highlight span** (`brightOrange`, 14px/900) | `rgb(252,163,17)` | `#0f1a30` | **8.58:1** OK | 4.5:1 |
| Filter row subline (`textMuted`, 12px) | composited | `#0f1a30` | **4.71:1** OK | 4.5:1 |
| Live-region count (`textMuted`, 12px) | composited | `#0f1a30` | **4.71:1** OK | 4.5:1 |
| Cancel / Clear (`sparkGold`, 14px/800) | `rgb(255,202,58)` | `#0f1a30` | **11.37:1** OK | 4.5:1 |
| Applied filter name (`text`, 20px/900) | `#eef0ff` | `#0f1a30` | **15.32:1** OK | 4.5:1 |
| No-results headline (`text`, 15px/900) | `#eef0ff` | `#0f1a30` | **15.32:1** OK | 4.5:1 |
| No-results body (`textMuted`, 12.5px) | composited | `#0f1a30` | **4.71:1** OK | 4.5:1 |
| Search + clear glyphs (`textMuted`, non-text) | composited | `rgb(25,35,56)` | **4.52:1** OK | 3:1 |

### THE CARD CONSTRAINT WAS APPLIED, NOT REDISCOVERED

Entry 2 measured `textMuted` at **4.32:1 on a card** — a failure — while it
clears 4.5:1 on the bare page background. Two decisions here follow directly
from that, and neither would be visible as a fix if the constraint were not
named:

1. **Filter rows carry NO card fill.** The reference's rows have a
   `rgba(255,255,255,0.03)` background (`FilterFinder.jsx:80`). Porting it would
   have put every `textMuted` subline onto a card surface and into the same
   4.32:1 failure. The rows sit on the bare panel background instead, which is
   why the subline measures 4.71.
2. **The overflow note, which IS on a card, uses `text` rather than
   `textMuted`** — 12.62:1 on that surface instead of 4.32:1.

## 1.4.1 — the match highlight is colour plus a weak weight cue, and that is RECORDED, not designed around

The highlight is `brightOrange` at weight 900 against the label's 800 — the
reference's own treatment, ported as instructed. **The weight bump is a weak
non-colour channel at 14px.** As decoration this is fine; if the highlight is
ever asked to CARRY the reason a row matched, it needs a real second channel.
That is a design decision and it was not invented mid-arc. Open item.

## The matcher's ordering was verified against rendered output, not unit-asserted

Query `"a"` at the seeded origin rendered exactly three filter rows in this
order: **Art, Family, Markets**. `Art` matches at offset 0; `Family` and
`Markets` both match at offset 1 and tie-break on label length (6 before 7).
That is `matchLabels`' documented rule — offset, then length — observed end to
end rather than argued. Casing is preserved from the label: typing `mar`
highlights **`Mar`**, not `mar`.

The widened read was proven by instrumenting `window.fetch`: typing `"fair"`
produced **exactly one** call to `events_within_radius`, body
`{"origin_lat":31.9576,"origin_lng":-110.9556,"radius_miles":37.5}` — one call
per settled query, not one per keystroke (200ms debounce), at
`min(25 × 1.5, 25 + 15) = 37.5`. Applying a filter fired **no** call, which is
the Tier-1-is-not-location-bound rule holding.

**The `{cap}` claim in the no-results copy is asserted, not assumed.** It renders
`"…out to 37.5 mi"` only when the widened read completed; the failure and
never-ran branches fall back to copy that claims only the radius. Observed in
the completed branch; **the failure branch is unexercised.**

## What this entry does NOT establish

- **THE OVERFLOW BAND IS VERIFIED SINGLE-SIDED ONLY. THE BOTH-POPULATED DIVIDER
  CASE HAS NEVER BEEN DRAWN.** Reviewer verification, 2026-08-25, using the
  `scripts/seed-overflow-fixture.sql` row: the town and radius were moved so the
  fixture sat **in-radius**, **just outside** (inside the band) and **far
  outside** (past the cap), and all three branches behaved correctly — so the
  divider, the note, the stepped-back card, the `+X MI PAST` badge and the
  overflow announcement HAVE now rendered.

  What has not: **a divider with a non-empty group on BOTH sides.** With one
  far-out event, moving the origin shows the in-radius group or the overflow
  group, never both at once — the two are mutually exclusive by construction of
  the only available fixture. That matters specifically because **the zero-count
  copy bug ("Only 0 within 25 mi") lived in exactly that seam**, and its fixed
  form — the `titleMatches.length > 0` branch reading "Only N within X mi. Here
  is 1 more…" — is the string that has never been on screen. Cause: no seeded
  event besides the fixture occupies the 25–37.5 mi band, so there is nothing to
  populate the in-radius side while the fixture populates the overflow side.
  **Closing it needs a SECOND fixture row inside the radius whose title shares a
  substring with the first.** Recorded as owed.
- **`Pill`'s two host screens: VERIFIED by the reviewer**, 2026-08-25, under a
  signed-in session that this build session did not have. Saved's All/Going pair
  and the wizard's category grid both lay out correctly at the new 44pt height —
  which is the check the build session could not run and flagged as owed. The
  search panel was also confirmed to read correctly at desktop width. The
  COMPONENT's own contract (tag, role, `aria-pressed` both ways, both-axis
  target, gradient on selected) remains as measured in the table above.
- **A SOURCE FILE WAS EDITED TO PRODUCE THAT MEASUREMENT**, unlike Entry 5. Two
  `Pill`s were temporarily mounted in the search panel, measured, and removed;
  removal was confirmed by grep for both markers (`PillProbe`, `pill-probe`,
  zero hits) and by `tsc --noEmit` exiting 0 afterwards. Stated because the
  alternative — quietly reverting and reporting the number — would make the
  measurement unreproducible from the committed tree.
- **No screenshots. Fifth arc running.** The Browser pane was not displayed, so
  the page never composited frames and every capture timed out at 5s. Entries
  2–5 recorded the same failure from different causes. **Visual feel, the panel
  drop animation, and the stepped-back card treatment are all on the human
  list** — and per CLAUDE.md motion is never screenshot-verified anyway.
- **No focus trap, and Tab can leave the open panel.** The scrim is
  `aria-hidden` and pointer-only; the keyboard/AT exits are Escape (verified)
  and the Cancel button (verified). But nothing stops Tab from reaching the feed
  behind the panel, and the panel does not declare `role="dialog"` /
  `aria-modal` — declaring it without a trap would be worse than not declaring
  it. Open item, deliberately not invented mid-arc.
- **The overlay does not cover the tab bar.** It is mounted inside the Explore
  screen, so the bottom tabs stay above it and remain tappable with the panel
  open. Leaving the tab unmounts the panel, so there is no stale state — but the
  scrim is not a full-screen scrim, and at 375 the panel's own bottom edge
  overlaps the tab bar region.
- **EVENT CARDS IN THE RESULTS ARE STILL ROLE-LESS.** `EventStub`'s outer
  `Pressable` renders as `DIV[tabindex="0"]` with no `role` — Entry 1/2's defect
  class again. **Confirmed pre-existing, not introduced**: the card behind the
  panel on the feed and the card inside the panel were read in the same probe
  and are byte-identical in this respect. Fixing it changes every card on
  Explore, Saved, Workspace and the organizer profile, which is wider than this
  arc's fence — so it is named here and left. **This is now the largest open
  accessibility item in the app**, ahead of Entry 5's calendar day cells.
- **Nothing about native.** Expo web only. `aria-pressed` has no native mapping
  (above), and the panel has never mounted on iOS or Android.
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1–5: the Appearance screen is a stub. The panel paints `bgDeep`, which
  is `#ffffff` in the light palette, and `lightPalette.textMuted` `#7a849e` on
  `#ffffff` is **3.43:1 — the same token-level failure Entry 2 logged**, which
  this panel's sublines, count line and no-results body would inherit. Computed,
  **never rendered**. Owner: the Appearance arc, alongside its three existing
  inherited failures.
- **No reduced-motion audit.** This arc adds no animation — the reference's
  `ffPanelDrop` was not ported, so `lib/useReducedMotion.ts` had nothing to
  gate. If the drop animation is added later, it acquires that obligation.

## AN EMPTY FEED HERE IS THE PRODUCT WORKING, NOT A DEFECT — read this first

**The reviewer's persisted browsing location is PHOENIX, not Sahuarita.** The
six reseeded events sit ~100 mi south, so Explore correctly shows almost
nothing, and search correctly finds almost nothing to match Tier 2 against.

Recorded because it presents exactly as a broken feed to whoever opens the app
next, and the wrong repair — widening a radius cap, loosening a filter, blaming
the RPC — is easy to reach for. **The distance-pure feed refusing to show
Tucson-area events to a Phoenix origin IS the hyperlocal promise being kept.**
`lib/origin.tsx` persists the location device-locally, so it survives reloads
and differs per machine: the build session measured from Sahuarita and saw two
events, the reviewer measured from Phoenix and saw none, and **both readings are
correct**. Before treating a thin feed as a bug, read the header — it states the
origin and radius on every visit for this reason — or move the location and
watch the feed repopulate.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-08-25, against `main` @ `e96efa6` plus this arc's
working tree (4 new files; `(tabs)/index.tsx`, `(tabs)/saved.tsx`,
`create/event.tsx`, `components/EventStub.tsx` modified). Driven **signed out**,
in the in-app Browser pane, at the persisted Sahuarita origin with radius 25 —
two events in range (`San Xavier Craft Fair` 10.7 mi, `Madera Canyon
Stargazing` 16.6 mi). `npx tsc --noEmit` exits 0. `npx expo lint` reports **64
problems (59 errors, 5 warnings)** both before and after — the baseline was
taken by `git stash -u`, re-running, and popping — so **this arc adds no lint
finding**, and none of the 64 are in any of the four new files. Console: **no
errors and no rnw deprecation warnings**, which is the independent check that no
`accessibility*` spelling survived. **No database row was written by this arc**;
the only reads are the anonymous feed RPC and `public.categories`.

**Reviewer pass, 2026-08-25**, under a signed-in session from a Phoenix origin,
after running `scripts/seed-overflow-fixture.sql` by hand in the Supabase
Dashboard → SQL Editor. That run is the one write in this arc's vicinity, it was
made by the reviewer rather than by the build, and **the fixture row is left in
place** — so a future reader finding `Sabino Canyon Night Hike` in
`public.events` should know it is a deliberate verification fixture, not
production data. It closed the two items the build session recorded as owed
(overflow rendering, single-sided; the two `Pill` host screens) and left the
both-populated divider case open, above.

---

# Entry 7 — 2026-08-25 — Explore header interest pills (Stage 2b-ii)

**The arc:** a wrapped row of category pills in the Explore header filtering the
feed itself, multi-select with OR semantics. New: `components/InterestPills.tsx`,
`lib/eventFilters.ts`. **No SQL, no schema, no migration, no RPC** — the
privilege-audit gate is N/A under CLAUDE.md's carve-out, stated rather than
omitted, and the grant surface is provably untouched: nothing under `supabase/`
was written and no `GRANT` / `REVOKE` / `CREATE` / `ALTER` was executed. The only
reads are the ones Explore and search already made.

## THE HEADLINE: the fifth instance of the live-region shape, and the first the standing rule could not answer on its own

Entry 5 wrote the rule after four arcs re-derived the same defect:

> The live-region node is mounted unconditionally. Only its CHILDREN swap.

**This arc found the rule's unstated premise: it assumes a node exists to
change.** The obvious place to announce "your filter emptied the feed" is
`EmptyState` — but `EmptyState` is `ListEmptyComponent`, and a FlatList renders
that **only while the list is empty**. So the dangerous transition is not
empty→empty, which the rule covers; it is **cards → filtered-empty**, where
there is no region in the tree yet and the region therefore arrives already
holding its text. Silent, for the fifth time, by a different mechanism.

The brief for this arc aimed the requirement at the branch change and was
corrected on this point before code was written.

**The fix is structural, not a swap:** the filter announcement lives in the
**header**, which always renders, one level above the pill row — and above it
deliberately, because the row is gated on load and a region inside it would be
conditional for a second, independent reason. `EmptyState`'s own region keeps
doing its original job for the load-time case.

**The corollary the rule now needs:** *before applying "unconditional node,
children swap", check that the subtree containing the node is itself
unconditional.* A conditional node inside an unconditionally-mounted parent is
the defect; an unconditional node inside a conditionally-mounted parent is the
same defect wearing a disguise.

### Verified by node identity across SIX transitions

The header region node was captured on load and compared after every change:

| Transition | Region text | Same node |
| --- | --- | --- |
| Loaded, no pills selected | *(empty)* | — captured here |
| Tap **Outdoors** (auto-joins Curbside) | `Showing 1 of 1 · Curbside, Outdoors` | **true** |
| Untap **Outdoors** → filtered-empty | `No events match Curbside` | **true** |
| Untap **Curbside** → full feed | *(empty)* | **true** |
| Re-tap **Outdoors** | `Showing 1 of 1 · Outdoors` | **true** |
| Event detail → **Back** | `Showing 1 of 1 · Outdoors` | **true** |

`[role="status"]` count on Explore: **2** with cards present (LocationControl's
from Entry 3, plus this one), **3** when the list is empty (`EmptyState`'s
joins). The absence is styled with conditional padding, never unmounted.

## THE EMPTY STATE DOES NOT OFFER WIDENING WHEN A FILTER EMPTIED THE FEED

The named hazard for this arc: passing filtered data to `data=` while leaving
`pending={events === null}` renders *"Nothing nearby right now / **Widen to 50
miles**"* — proposing more distance as the remedy for a category filter, an
action that cannot work and that leaves the user further from what they wanted.

Driven and read out of the DOM:

| State | Headline | Action offered |
| --- | --- | --- |
| Feed genuinely empty | `Nothing nearby right now` | `Widen to 50 miles` |
| **Filtered to empty** | **`Nothing tagged Curbside right now`** | **`Clear filters`** |

Body in the filtered branch: *"Everything else within 50 mi is still here —
clearing your filters brings it back."* — it names the radius so the reader knows
which lever moved, and the action states exactly what will happen.

**ONE `EmptyState` ELEMENT, TWO BRANCHES.** Swapping in a different component for
the filtered case would swap its live-region node too. Same element, same
position, only props change.

## Pills — every one verified in the DOM, not trusted from the component

`Pill.tsx` already carried `role="button"`, `aria-pressed` and the 44 target
from Entry 6, but Entry 6 verified them on a **temporary probe mount**, never in
a real host. Re-verified here on the rendered row:

| Check | Result |
| --- | --- |
| Tag / role | `BUTTON`, `role="button"` |
| `aria-pressed`, unselected | **`"false"`** |
| `aria-pressed`, selected | **`"true"`** |
| Row container | `role="group"`, `aria-label="Filter the feed by interest"` |
| `flex-wrap` (computed, not source) | `wrap` |
| Pill rect @ 1280 | **88.2 × 44** |
| Pill rect @ 375 (`outerWidth` confirmed 375) | **88.2 × 44** |
| Horizontal overflow @ 375 | **false** (`scrollWidth` 375 = viewport) |

`role="group"` is typed by RN 0.86 (`ViewAccessibility.d.ts:375`) and forwarded
by rnw 0.21.2, which is why it is used rather than a visually-hidden heading.

## The Curbside auto-join, driven end to end

Curbside is not lit on open — a lit pill with no filter applied is phantom state
— and joins the user's FIRST topical selection so the free community lane
arrives with their choice instead of vanishing behind it.

| Step | Pills (`label:aria-pressed`) | Feed |
| --- | --- | --- |
| Loaded | `Outdoors:false` | 1 card |
| Tap Outdoors | **`Curbside:true`, `Outdoors:true`** — Curbside leftmost | 1 card |
| Untap Outdoors | `Curbside:true`, `Outdoors:false` | **0 cards** |
| Untap Curbside | `Outdoors:false` — Curbside pill gone | 1 card |
| **Re-tap Outdoors** | **`Outdoors:true` only — Curbside did NOT return** | 1 card |

The last row is the ruling holding: `curbsideDecided` means *"the user has an
opinion about Curbside"*, not *"auto-join has run"*, so a direct tap in either
direction settles it permanently. Curbside's leftmost position needs no code —
`sort_order` 0 and `useCategories()`'s `.order('sort_order')` already produce it.

**The second row also demonstrates the zero-count exception**: Curbside has no
events in radius, so it exists as a pill ONLY because it is selected. Without
that exception auto-join would add an invisible filter.

## Active pills survive a trip to an event, by not unmounting

Plain `useState` in `Explore()`, no context and no storage. Verified by the real
path — a card tap, `router.push`, then the Back control:

| Check | Result |
| --- | --- |
| Explore's pill row still in the DOM **while the event screen showed** | **true** |
| `aria-pressed` after Back | **`Outdoors:true`** — unchanged |
| Header region node across the round trip | **same node** |

`event/[id]` is a `Tabs.Screen` in the SAME navigator as `index`
(`(tabs)/_layout.tsx:85`), and this navigator keeps blurred screens mounted.

**A METHOD WARNING WORTH MORE THAN THE RESULT.** During recon the same question
was first tested with `history.pushState` + a synthetic `popstate`, which
reported the screen as **unmounted and the state as lost** — the opposite of the
truth. A synthetic popstate makes React Navigation rebuild its state from the
URL rather than push onto it. **Do not test navigation persistence with
`pushState`;** drive the real control.

## CONTRAST — A LIVE 1.4.3 FAILURE ON THE UNSELECTED PILL, FOUND AND FIXED IN THIS ARC

Measured off the painted element, composited to the first opaque ancestor.

| Element | Surface | Before | After | Held to |
| --- | --- | --- | --- | --- |
| **Unselected pill label** (`textMuted`, 12px) | `#1D2A45` → **`#14213D`** | **4.32:1 FAILS** | **4.55:1 OK** | 4.5:1 |
| Selected pill label (`navy` on the spark gradient) | `#ff5f4e` → `#ffca3a` | 5.32 → 10.47:1 OK | unchanged | 4.5:1 |
| Filter status region (`textMuted`, 12px) | `#14213D` | 4.55:1 OK | unchanged | 4.5:1 |

**4.32:1 was not a new number — it is the exact figure Entry 2 recorded for
`textMuted` on a card surface**, and `iconChipBg` composites to that same
surface. The token was the cause, as it was then.

**FIXED BY OPTION A, BY RULING: the unselected fill is gone and the pill is
border-only**, which puts the label back on the bare page background. Verified
after the change, not predicted: `backgroundColor` reads `rgba(0, 0, 0, 0)`, the
composited surface resolves to `rgb(20,33,61)`, and the label measures
**4.55:1** — the predicted value to the hundredth.

The rejected alternative is recorded because it will be proposed again: keeping
the fill and lifting the label to `text` `#eef0ff` measures **12.63:1**, which
is comfortable, and it was refused anyway. Its comfort comes from making
unselected pills read closer to selected ones, and on a multi-select row the
selected/unselected distinction is the one contrast the control exists to draw.
Satisfying 1.4.3 by eroding 1.4.1's neighbour — the same trade Entry 5 refused
when `flameRed` was proposed for `danger`.

### BINDING CONSTRAINT — 4.55:1 CLEARS THE FLOOR BY 0.05

**This is a constraint, not a measurement.** `textMuted` on the bare page
background has 0.05 of headroom against 1.4.3. Three changes re-break it, none
of which look like an accessibility change in review:

1. **Any fill behind the label.** That is precisely what broke it — 4.32:1 came
   from a `rgba(255,255,255,0.04)` chip, the lightest fill in the palette.
2. **Any darkening of the page beneath it**, including a future surface token
   or a card wrapper placed around the pill row.
3. **Any move of the label off `textMuted`** in the darker direction.

It is the same razor margin Entry 2 flagged for this token — "clears 4.5:1 by
0.07" on that surface — **and that margin has already decided one thing**:
`EmptyState`'s copy is pinned to the bare page background for exactly this
reason, recorded there as a BINDING CONSTRAINT in the same words. This is the
second surface pinned by the same 0.05–0.07 of headroom, and the real fix for
both is a `textMuted` with room in it, which belongs to the Appearance arc.
`Pill.tsx` carries this constraint in a comment at the property that enforces it.

### THE FINDING WORTH GENERALISING: extracting one component from two takes the more decorated one as the truth

The two pills `Pill.tsx` replaced were **not** identical, and the difference was
invisible at the call sites. `saved.tsx`'s `FilterPill` painted `iconChipBg`;
the wizard's `CategoryPicker` pill had **no `backgroundColor` at all**. The
extraction in Entry 6 kept the fill — the more decorated of the two — and in
doing so handed the wizard's pills a surface they never had.

**Why nothing caught it.** `tsc` cannot see it: both versions typecheck and the
merged one typechecks. A geometry probe cannot see it: width, height, `role` and
`aria-pressed` were all correct, and Entry 6 measured exactly those. Source
review reads "one component instead of two" as strictly an improvement. **The
only thing that catches it is measuring colour on the rendered element in each
host** — and Entry 6 could not, because both hosts are behind auth and the
component was proven on a temporary probe mount instead.

**The general rule this earns:** *when two similar components are merged, diff
their VISUAL properties explicitly and record which version won each one.*
Deduplication silently elects a winner per property, and the decorated version
tends to win because it is the one that "has" something. Same failure shape as
Entry 1's — a property that is correct in source, wrong on screen, and invisible
to every automated check the project runs.

**THE WIZARD'S RATIO IS STILL UNVERIFIED, AND OPTION A IS NOT PROOF THAT IT IS
FIXED.** That screen is behind auth and has never rendered in any of these
sessions. What is established: the wizard's pills no longer carry a fill they
did not originally have. What is NOT established: their measured ratio, because
the wizard's step content may sit on a card rather than the bare page — and on a
card, `textMuted` is Entry 2's 4.32:1 again, fill or no fill. **On the human
list, with the exact figure to read.**

### THE PILL'S BOUNDARY HAS NEVER MET 1.4.11, AND NO EXISTING TOKEN CLOSES IT

Checked because removing the fill removes a boundary cue, so the question is
whether option A weakened one. It did not, and the reason is worth having:

| Boundary cue | Against the page | 1.4.11 floor |
| --- | --- | --- |
| The fill that was removed (`iconChipBg` 0.04) | **1.12:1** | 3:1 |
| The border that remains (`cardBorder` 0.08) | **1.26:1** | 3:1 |
| Strongest available token (`borderStrong` 0.20) | **1.90:1** | 3:1 |

**The removed fill was the WEAKER of two already-failing cues** — 1.12:1, barely
distinguishable from the page — so option A took away almost nothing. The gap is
pre-existing, unchanged in kind by this arc, and **not closable with any border
token the palette currently has**: even the strongest reaches 1.90:1.

Whether 1.4.11 binds here is arguable — an unselected pill is a labelled control
whose label passes 4.5:1, and the selected state is unmistakable — but the
honest statement is that a user scanning the row for "what is tappable" is
relying on a 1.26:1 edge. **Recorded as an open finding for a ruling, not
attributed to this change and not fixed inside it.**

### A measurement artifact worth recording

The composite walker reported the selected pill label at **1:1** — a false
failure. Its gradient is an **SVG child**, not a CSS `background`, so the walker
found no opaque background on the element, fell through to the page, and
compared `#14213D` against `#14213D`. The real numbers above were obtained by
reading the three `<stop stop-color>` values out of the rendered SVG
(`#ff5f4e`, `#ff8c38`, `#ffca3a` — confirmed present, not assumed from the
palette) and computing navy against each. **Any future contrast pass over a
gradient control in this app hits the same artifact.**

## What this entry does NOT establish

- **ONE EVENT, ONE CATEGORY was the build session's ceiling** — the Sahuarita
  origin had exactly one published event in range at 50 mi (the `Sabino Canyon
  Night Hike` fixture, `OUTDOORS`), so the row never held more than **two** pills
  and only ever one that came from the feed. **A REVIEWER DEVICE PASS AFTER A
  RESEED CLOSED TWO OF THE THREE CONSEQUENCES:**
  - **WRAPPING: CLOSED.** Observed rendering correctly at **two rows**. The whole
    reason wrap was chosen over a horizontal scroller has now been *seen* rather
    than argued from `flex-wrap: wrap` being a computed style.
  - **OR ACROSS MULTIPLE TOPICAL CATEGORIES: CLOSED.** Pop-Ups + Outdoors +
    Family active, header reading `Showing 2 of 6`, and the two rendered cards
    carrying those tags. The OR path has now run with more than one matching
    side — previously it had only run as `[curbside, outdoors]` with one side
    matching, which does not exercise the semantics the operator exists for.
  - **The two- and three-plus filtered-empty headlines: STILL UNRENDERED.** Only
    `Nothing tagged Curbside right now` has ever been produced. `Nothing tagged X
    or Y right now` and `Nothing matches those filters right now` need a filtered
    set that empties with two or more pills lit, which the reseed does not
    produce.
- **THE CURBSIDE PILL AND ITS AUTO-JOIN — READ THE DISTINCTION, IT IS NOT ONE
  CLAIM BUT TWO.**
  - **The auto-join MECHANISM is verified**, end to end, in the table above:
    tapping Outdoors added Curbside, it rendered leftmost, `aria-pressed` went
    `true`, and `curbsideDecided` held on the negative case. That happened via
    the **zero-count exception** — Curbside had no events in radius, so the pill
    existed *only* because auto-join had selected it. That is the mechanism
    working, and it is also the exception working.
  - **Auto-join with a POPULATED Curbside pill is NOT verified**, and cannot be
    at present. `event 0003` is the only Curbside row and it was **excluded from
    the reseed statement** because it fires `app.consume_curbside_credit` and
    needs its own gated update; it has since ended, so no Curbside pill can
    appear on its own merits. **This is the reseed's shape, not a defect** — and
    not a gap in the feature. What remains unseen is the ordinary case where a
    user sees a Curbside pill *before* touching anything and the auto-join lands
    on a pill that was already there.
- **Two known gaps this arc SHIPS WITH, by ruling, recorded in the tracker:**
  an event with **zero categories** vanishes whenever any pill is active and can
  never match one (categories are optional at publish — `create/event.tsx:1053`
  requires only title and address; the fix is upstream in the wizard), and pill
  **counts are omitted entirely** rather than labelled, which is why the
  sum-exceeds-visible problem does not arise on this surface. Search keeps its
  count sublines, where a count is the reason to tap a suggestion.
- **No screenshots. Sixth arc running.** The Browser pane was not displayed, so
  nothing composited. Visual feel of the wrapped row went to the human list and
  **came back passing** — see the device pass above; it is the reason wrapping
  is no longer in the unverified column.
- **Nothing about native.** Expo web only. `aria-pressed` still has no native
  mapping (Entry 6), so on iOS/Android a pill's selected state is carried by the
  gradient and label alone.
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1–6. `lightPalette.textMuted` `#7a849e` is a **3.43:1** token-level
  failure Entry 2 already logged, and the pill label and filter status line both
  inherit it. Computed, **never rendered**. Owner: the Appearance arc.
- **The filtered-empty state was reached only via the zero-count Curbside pill**,
  not via the ordinary path of a feed changing underneath an active filter.
  Same state, same code, different route in.
- **`Pill.tsx`'s OTHER TWO HOSTS: CLOSED by the reviewer device pass.** The fill
  removal was measured on Explore only during the build, because Saved and the
  wizard are behind auth — the same gap that let the original regression through
  in Entry 6. Both have now been checked under a signed-in session and **verified
  correct after ruling A**: unselected pills read as tappable, layout unchanged
  at the 44 target, the wizard's 4+ category warning still fires, and selected
  pills still carry the gradient.
  **What that pass does NOT settle is the wizard's measured RATIO.** It was a
  visual and behavioural check; nobody read `getComputedStyle` off a wizard pill.
  If that screen's step content sits on a card rather than the bare page,
  `textMuted` there is Entry 2's **4.32:1** again — fill or no fill — because
  removing the fill fixed the surface the pill SUPPLIES, not the surface
  underneath it. **Carried into Arc C as a two-minute task with the exact
  console snippet and how to read its output** (SPARKED_CODE_STAGE_TRACKER.md,
  "MEASURE THE WIZARD PILL'S CONTRAST"), rather than left here as a note —
  the open item is the ABSENCE of a number, so a pass is as worth recording as
  a fail.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-08-25, against `main` @ `2fedf54` plus this arc's
working tree (2 new files; `(tabs)/index.tsx`, `components/ExploreSearch.tsx`
and `components/Pill.tsx` modified). Driven **signed out**, at the persisted
Sahuarita origin. The radius
was widened 25 → 50 to bring the single fixture event into range and **restored
to 25 afterwards** — `sparked.origin.v1` reads `radius: 25`, verified after the
fact, so the browser profile ends where it started. `npx tsc --noEmit` exits 0.
`npx expo lint` reports **64 problems (59 errors, 5 warnings)**, the same total
recorded in Entry 6, and **none of them are in `lib/eventFilters.ts`,
`components/InterestPills.tsx`, `(tabs)/index.tsx` or
`components/ExploreSearch.tsx`**. Console: **no errors and no rnw deprecation
warnings**, the independent check that no `accessibility*` spelling was
introduced. **No database row was read or written by this arc**, and no source
file was edited to produce a measurement.

---

# Entry 8 — 2026-09-17 — Explore header date range picker (Arc D)

**The arc:** a "Now through Tomorrow" control under LocationControl, both ends
editable, session-only, emitting instants to the 5-argument feed RPC that
already existed (0031). New: `components/DateControl.tsx`. Modified:
`(tabs)/index.tsx`. **No SQL, no schema, no migration, no RPC change** — the
privilege-audit gate is N/A under CLAUDE.md's carve-out, stated rather than
omitted, and the grant surface is provably untouched: nothing under `supabase/`
was written, no `GRANT` / `REVOKE` / `CREATE` / `ALTER` was executed, and the
RPC is called with the same five arguments both call sites already sent
(017c9c5). `components/pickers.tsx` and `components/ExploreSearch.tsx` were
**not edited** — the first by fence, the second because it needed nothing (see
below).

## THE HEADLINE: the sixth instance of the live-region shape, and the one where the node was right and the gate on its children was the defect

Entry 5's rule is *unconditional node, children swap*. Entry 7 found its
premise — a node must exist to change — and moved the filter announcement into
the always-rendered header. **This arc found the next layer down: the node was
unconditional, but its CHILDREN were gated on `selected.length > 0`.** A window
change under no pills went cards → cards with the region's children `null`
throughout, so a feed that emptied under the new window announced nothing at
all. The region existed; it was simply never asked to say anything.

The fix is the condition, not the node: `(pillsLit || windowNarrow) &&
visibleEvents`. The node itself is untouched — Entry 7's ruling stands. And
`onWindowChange` / `onWindowReset` clear `events` to `null` FIRST, the third
instance of the move `onRefresh` and `onWiden` make, so the message that lands
is a change to a node already in the tree (Entry 2).

**The corollary this adds to Entry 7's:** *after checking that the subtree is
unconditional, check that the CONDITION on the children names every cause of
change.* A region gated on one input is silent for every other input that
moves the same content.

### Verified by node identity across ELEVEN transitions

Three region nodes were captured on load — LocationControl's (`[0]`),
DateControl's (`[1]`), the filter-status region (`[2]`) — and compared after
every change. `EmptyState`'s (`[3]`) was captured when it first appeared.

| Transition | Date region | Status region | EmptyState | Same nodes |
| --- | --- | --- | --- | --- |
| Loaded, default window | `Now through Tomorrow` | *(empty)* | `Nothing nearby right now` | — captured |
| Start → Sep 20 | `Sep 20 through Sep 20 · Reset` | `No events on Sep 20` | `Nothing on Sep 20` | **true / true** |
| End → Sep 22 | `Sep 20 through Sep 22 · Reset` | `No events on Sep 20–22` | `Nothing on Sep 20–22` | **true / true** |
| Start → Sep 17 (today) | `Sep 17 through Sep 22 · Reset` | `No events on Sep 17–22` | — | **true / true** |
| Header **Reset** | `Now through Tomorrow` | *(empty)* | `Nothing nearby right now` | **true / true** |
| Window → Oct 2–6 *(stub, 5 rows)* | `Oct 2 through Oct 6 · Reset` | `Showing 5 · Oct 2–6` | *(unmounted — cards)* | **true / true** |
| Tap **Music** *(auto-joins Curbside)* | unchanged | `Showing 2 of 5 · Curbside, Music · Oct 2–6` | — | **true / true** |
| End → Oct 2 | `Oct 2 through Oct 2 · Reset` | `Showing 1 of 1 · Curbside, Music · Oct 2` | — | **true / true** |
| Start → Oct 5 *(Music lit, nothing matches)* | `Oct 5 through Oct 5 · Reset` | `No events on Oct 5 match Music` | `Nothing on Oct 5 matches your filters` | **true / true** — captured |
| **Show everything nearby** | `Now through Tomorrow` | *(empty)* | `Nothing nearby right now` | **true / true / true** |
| Music lit, header **Reset** *(stub row in default window)* | `Now through Tomorrow` | `No events match Music` | `Nothing tagged Music right now` | **true / true** |

`[role="status"]` count on Explore: **3** with cards present (Location, Date,
filter-status), **4** when the list is empty (`EmptyState`'s joins). One more
than Entry 7 on both counts — the new control's region.

**"of m" appears only when pills are lit**, read off the wire: `Showing 5 ·
Oct 2–6` under no pills, `Showing 2 of 5 · …` under Music. With no pills
`n === m` and "Showing 5 of 5" would read as a broken partition.

## THE EMPTY STATE — FOUR CELLS, ONE ELEMENT, ALL FOUR DRIVEN

Entry 7's *one element, two branches* constraint, taken to four. Same
`EmptyState`, same position, props only; the copy is composed in `emptyCopy()`
rather than a four-deep ternary. Every cell was rendered and its text read out
of the region node:

| Cell | Pills | Window | Headline | Body | Remedy offered | Widen? |
| --- | --- | --- | --- | --- | --- | --- |
| A | none | default | `Nothing nearby right now` | *(unchanged)* | `Widen to 50 miles` + `Post something yourself` | **yes** |
| B | Music | default | `Nothing tagged Music right now` | `…clearing your filters brings it back.` | `Clear filters` | no |
| **C** | none | **Sep 20–22** | **`Nothing on Sep 20–22`** | **`…the dates are what's narrowing this.`** | **`Reset dates`** | **no** |
| **D** | Music | **Oct 5** | **`Nothing on Oct 5 matches your filters`** | **`…both the dates and the filters are narrowing this.`** | **`Show everything nearby`** | **no** |

**Widening is suppressed in C and D** — Entry 7's ruling (a widen cannot fix a
filter) extended to a second cause, not re-derived. **D offers ONE button, not
two:** with both constraints active the user cannot tell which emptied the
feed, and making them guess hands them an action that may not help — the same
failure as offering a widen that cannot. One tap clears pills AND resets the
window; verified D → A on the **same EmptyState node**, `aria-pressed="true"`
count 0 afterwards, RPC re-sent with a fresh `now` floor.

**Cell-selection note, stated as an assumption rather than buried:** the brief
defined `filteredEmpty` for the new cells as "pills lit and nothing visible".
For C and D that is `selected.length > 0` — pills lit — rather than the
existing `events.length > 0 && visible.length === 0`, because a picked window
that returns zero rows from the server has `events.length === 0`, and under the
old definition D would collapse into C and offer `Reset dates` while a pill
still stood in the way. A and B keep the existing definition untouched.

## THE WINDOW ON THE WIRE — instants, local, half-open, and today keeps `now`

Read from the request body of every `events_within_radius` call, via a fetch
logger installed in the page, not inferred from the code:

| Pick | `window_from` | `window_to` |
| --- | --- | --- |
| Start Sep 20 | `2026-09-20T07:00:00.000Z` — Sep 20 00:00 MST | `2026-09-21T06:59:59.999Z` — Sep 20 23:59:59.999 MST |
| End Sep 22 | unchanged | `2026-09-23T06:59:59.999Z` |
| **Start Sep 17 (today)** | **`2026-09-17T22:16:58.830Z`** — the click instant, NOT `07:00:00Z` | unchanged |
| Header Reset | `2026-09-17T22:17:00.035Z` — fresh `now` at reset time, not the mount value | `2026-09-19T06:59:59.999Z` |

The today row is the ruling `index.tsx`'s `defaultWindow()` comment retires on
the record: a picked start of today keeps the `now` floor rather than local
midnight, because midnight would resurrect this morning's ended events through
the front door. **Past dates are unselectable** — read from the DOM, not the
prop: with the start calendar open on September, `Sep 1` through `Sep 16`
carry `aria-disabled="true"` and `Sep 17` is the first enabled cell. On the end
calendar with a Sep 20 start, `Sep 19` is disabled and `Sep 20` enabled —
`min` is the start, so the window cannot invert. A start moved past the end
drags the end with it (Oct 5 start under an Oct 2 end → `Oct 5 through Oct 5`).

## Touch targets — 2.5.5 on BOTH axes, from `getBoundingClientRect()`

Entry 3's 44 × 29 is why `minWidth` is set alongside `minHeight` on every
segment — `Now` is three characters and fails width without it.

| Control | @ pane width | @ 390 |
| --- | --- | --- |
| `Now` / `Sep 20` / `Oct 2` segment | **44 × 44** | **44 × 44** |
| `Tomorrow` segment | 72.8 × 44 | — |
| `Sep 22` / `Oct 6` segment | 44 × 44 | **44 × 44** |
| `Reset` segment | **44 × 44** | **44 × 44** |
| Panel `Cancel` | 75.2 × 44 | — |
| `Show everything nearby` (cell D) | 300 × 51 | — |
| DateField shell *(pickers.tsx, as-is)* | 490 × 56 | — |

Every Pressable this arc authored clears 44 on both axes. **The DateField's
own chevrons and day cells are Entry 5's three ruled-not-fixed failures**
(24 × 26, 77 × 30) and are consumed here unchanged — the fence on
`pickers.tsx` was absolute for this arc, and the fix is the one Entry 5 already
names (`minWidth` + `minHeight` + centring, NOT `hitSlop`).

## Contrast — measured off the painted element, composited to the first opaque ancestor

The walker composites every translucent layer from the root down. **A first
version walked only two ancestors and reported the panel lines against white
(1.13:1) — a false failure**, corrected before any number was recorded; noted
because the same shortcut will look correct on a page-background element and
only fail on a card.

| Element | Painted | Surface | Ratio | Held to |
| --- | --- | --- | --- | --- |
| Segment value (`ignitionGold`, 14px) | `rgb(247,183,49)` | `#14213D` page | **8.95:1** | 4.5:1 |
| `through` connective (`textMuted`, 14px) | `rgba(238,240,255,0.5)` | `#14213D` page | **4.57:1** | 4.5:1 |
| `Reset` segment (`ignitionGold`, 14px) | `rgb(247,183,49)` | `#14213D` page | **8.95:1** | 4.5:1 |
| **Panel `Cancel`** (`text`, 13px) | `rgb(238,240,255)` | **`rgb(29,42,69)` card** | **12.62:1** | 4.5:1 |
| DateField value (`text`, 14px) | `rgb(238,240,255)` | `rgb(38,51,76)` chip-on-card | **11.17:1** | 4.5:1 |
| Cell C/D headline (`text`, 15px) | `rgb(238,240,255)` | `#14213D` page | **14.11:1** | 4.5:1 |
| Cell C/D body (`textMuted`, 12.5px) | `rgba(238,240,255,0.5)` | `#14213D` page | **4.57:1** | 4.5:1 |
| **DateField eyebrow `FROM`** (`textFaint`, **9px**) | `rgba(238,240,255,0.35)` | `rgb(38,51,76)` | **2.74:1 FAILS** | 4.5:1 |

**Every line this arc authors on the card is `colors.text` and measures the
constraint's own figure, 12.62:1** — the number PlacePanel's comment states,
reproduced to the hundredth on a second panel.

**THE ONE FAILURE IS INHERITED AND IS NEW TO THIS FILE.** The `FROM` /
`THROUGH` eyebrow is `FieldShell`'s in `pickers.tsx` — `textFaint` at 9px —
and Entry 5 measured that component's targets but never this line's contrast.
2.74:1 is `textFaint` on the chip surface; Entry 2 recorded the same token at
2.92:1 on the bare page, so it fails everywhere it renders. **The same shell
renders on the wizard and on Curbside, where the number is COMPUTED, not
measured** — both are behind auth. Not fixed here: the file was fenced, three
other screens consume it, and the remedy (lift the eyebrow to `textMuted` or
`text`, or make it decorative and put the name in the `aria-label`, which the
shell already carries as `From, Sep 17, 2026`) is a `pickers.tsx` change with
its own pass. **Recorded for a ruling, attributed to Entry 5's component, not
to this arc.**

## ExploreSearch — verified, not edited

The brief named this a verification target: `ExploreSearch` already took
`dateWindow` (`:305`) and folded it into `overflowKey` (`:409`). Driven: search
open, `hike` typed (no in-radius match, so the overflow read fires), then the
window changed through the header control **with the panel still mounted**.
The wire showed the overflow RPC (`radius_miles: 37.5`, the cap) re-sent with
the new bounds, alongside the feed's own re-read at 25, and the panel kept its
query. **No edit was needed and none was made.**

| | `radius_miles` | `window_from` |
| --- | --- | --- |
| Before window change | 37.5 | `2026-09-17T22:20:29.677Z` |
| After (start → Sep 20) | **37.5** | **`2026-09-20T07:00:00.000Z`** |
| After (feed) | 25 | `2026-09-20T07:00:00.000Z` |

## The header at 390 — the parked fold question, answered with stub cards

The brief parked "is the first card below the fold at 390 wide" because the
seeded events had all aged out. With the stub rows below, cards existed:

| @ 390 × 844 | |
| --- | --- |
| LocationControl row | top 136, height 44 |
| **DateControl row** | **top 180, height 44 — ONE line, no wrap** |
| First card | **top 514, bottom 613** |
| Fold | 844 — **231px of headroom**, with a 7-pill row above the card |
| `scrollWidth` | 390 = viewport, no horizontal overflow |

The own-line layout costs 44px of header. The same-line fallback (date
segments appended to the location sentence) would recover that 44 only if the
combined sentence still fit one line at 390, which `Sahuarita, AZ · within 25
mi · Now through Tomorrow` would not — it would wrap and recover nothing.

## What this entry does NOT establish

- **CELLS B AND D, THE NON-EMPTY STATUS STRINGS, AND THE 390 FOLD NUMBER WERE
  DRIVEN AGAINST A FETCH STUB, NOT THE DATABASE.** Every seeded event has
  ended, and past dates are unselectable by design, so nothing in the database
  can populate a pickable window. The RPC was probed directly (**11 rows in
  the past 120 days, 0 rows in the next 200 days, both at 100 mi**), then
  `window.fetch` was replaced
  in the page with a stub returning the 11 real past rows re-dated to Oct 1–12
  local and filtered by the requested `window_from` / `window_to`, plus one
  synthetic `food` row inside the default window for cell B. The rows kept
  their real shape (`categories`, `tier_id`, `distance_miles`), the component
  ran unmodified, and the stub was removed by reload — but **A and C are the
  only cells this arc has produced from live data**. The stub does not filter
  by radius, so the pill row it produced (7 pills) is wider than the live feed
  would give at 25 mi; the fold number is therefore conservative in the safe
  direction. **No database row was written.**
- **The `now`-floor case was verified at the instant level once.** One pick of
  today produced one `window_from` equal to the click's `Date`. That is the
  mechanism working; it is not a statement about clock skew or a paused tab.
- **The `EmptyState` pending phase (spinner) was not observed** across the
  D → A transition: the stub resolves synchronously enough that the 150ms
  snapshot already held the resolved text. Node identity across the transition
  was true, which is the claim that matters; that the spinner painted between
  is Entry 2's already-established behaviour and was not re-seen here.
- **The 390 number is a viewport emulation** (`resize_window` 390 × 844,
  `innerWidth` confirmed 390), not a device, and a real phone's safe-area
  insets and browser chrome shift it. The human device pass owns the feel.
- **THIS ARC DOES NOT CLOSE THE WIZARD-PILL CONTRAST ITEM.** It remains open
  for the reason it has always been open — **the absence of a number, not a
  suspected failure**. Nothing here rendered the wizard, and the
  `FieldShell` eyebrow finding above is a different element on the same
  screen. The tracker's "MEASURE THE WIZARD PILL'S CONTRAST" item stands.
- **No screenshots.** One rendered on the initial load check; every attempt
  during the driven pass timed out at 5s (pane not drawing while hidden),
  consistent with Entries 2–7. Every number above is DOM-read. Visual feel of
  the sentence and the panel, and the animation-free open/close of the grid,
  are on the human list.
- **Nothing about native.** Expo web only. `aria-expanded` on the segments has
  no native mapping in RN 0.86's `ViewAccessibility` beyond web; on iOS/Android
  the open panel is carried by its presence alone.
- **Nothing about light mode**, unreachable for the same structural reason as
  Entries 1–7. The segment value inherits LocationControl's latent
  `ignitionGold` light failure (Entry 3, 1.64:1 on `#f4f5f8`) and the
  connective inherits `lightPalette.textMuted` (3.43:1). Computed, never
  rendered. Owner: the Appearance arc.
- **`DateField` was consumed as-is, and it costs a tap.** The field mounts
  with its calendar closed, so a segment tap opens the panel and a second tap
  on the shell opens the grid. A `defaultOpen` on `DateField` would remove
  the second tap; it is a `pickers.tsx` change and was not made.
- **PRESETS ARE NOT IN THIS ARC, AND THE CONSTRAINT ON THEM IS RECORDED
  HERE:** if Today / This weekend / Next 7 days ever ship, they MUST derive
  from `SavedBucket` in `lib/eventTime.ts`, never from fresh date definitions
  in the header. Two definitions of "weekend" in one app is how a section
  header and the chip inside it end up disagreeing.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-09-17, against `main` @ `ff9ce28` plus this arc's
working tree (`components/DateControl.tsx` new; `(tabs)/index.tsx` modified).
Driven **signed out**, at the persisted Sahuarita origin, radius 25 throughout
— `sparked.origin.v1` reads `radius: 25` after the pass, verified. `npx tsc
--noEmit` exits 0. `npx eslint` on the two source files reports **1 error**,
`react/no-unescaped-entities` at the `Couldn't load events` line, which is
**pre-existing** — confirmed by stashing the working tree, re-running against
`ff9ce28` (same error, line 599), and popping — so this arc adds no lint
finding; `DateControl.tsx` is clean. Console: **no errors and no rnw
deprecation warnings** across the whole pass. **No database row was written by
this arc.** The RPC was READ three times outside the app's own calls, via the
page's own anon headers, to establish that no future rows exist and to take
the 11 past rows the stub re-dated. **No source
file was edited to produce a measurement.**

---

# Entry 9 — 2026-09-17 — Explore orders by start time (Arc F)

**The arc:** one sort in `load` — the RPC's rows are ordered by `starts_at`
ascending before `setEvents` — and one string, the header eyebrow. **No SQL,
no migration, no RPC change**; the privilege gate is N/A under CLAUDE.md's
carve-out, stated rather than omitted, and the grant surface is provably
untouched: nothing under `supabase/` was written and the RPC is called with the
same five arguments. This entry is short because the change is; it says so
rather than padding.

## Reading order changed — DOM order now follows `starts_at`

Driven at Sahuarita / **100 mi**, window Sep 17–23, signed out. The server
response and the rendered DOM were captured on the same load:

| position | server (wire, `order by st_distance`) | DOM (after the client sort) |
| --- | --- | --- |
| 1 | Lakeside Songwriters Night · 1.2 mi | **Downtown Food Truck Round-Up · 18.3 mi · LIVE** |
| 2 | Green Valley Art Walk · 7.5 mi | Lakeside Songwriters Night · 1.2 mi · Sep 18 |
| 3 | San Xavier Craft Fair · 10.7 mi | Oro Valley Concert in the Park · 29.9 mi · Sep 19 |
| 4 | Madera Canyon Stargazing · 16.6 mi | Madera Canyon Stargazing · 16.6 mi · Sep 20 |
| 5 | Downtown Food Truck Round-Up · 18.3 mi | San Xavier Craft Fair · 10.7 mi · Sep 21 |
| 6 | Oro Valley Concert in the Park · 29.9 mi | Green Valley Art Walk · 7.5 mi · Sep 22 |

The pair the arc exists for: the LIVE event at 18.3 mi renders FIRST, above
the 1.2 mi event. Under the old order it was fifth here (fourth at 25 mi,
which is the observation that justified the arc). Card `getBoundingClientRect().top`
values ascend in that DOM order (526 → 773 → 1020 → 1267 → 1525 at 25 mi), so
a screen reader's reading order and the visual order are the same order, and
it is the time order. Also confirmed at the default 25 mi / "Now through
Tomorrow" window: Food Truck first, Songwriters second, nothing else — the two
cards a fresh visitor sees today.

**The server's ordering is still on the wire**, which is the point of the
stable sort: two rows with identical `starts_at` keep the server's distance
order. That case exists in the fixtures (`0006` Madera Canyon and `0009`
Phoenix First Friday share an offset) but Phoenix is 121.8 mi out and the
radius caps at 100, so the tie was NOT rendered — see below.

## Why no announcement is owed

The order changes only on a LOAD, never in place. Every load path — focus,
pull-to-refresh, `onWiden`, `onWindowChange`, `onWindowReset` — blanks the
list first with `setEvents(null)` (Entry 2's rule, restated at each site), so
the list region is in its pending phase before the newly ordered rows mount.
Nothing re-orders under a screen reader mid-read, and there is no transition
from one order to another for a live region to announce. This is the same
reason a pill toggle needs no announcement of the resulting card order: the
cards are a filtered view of an array whose order was fixed at load.

## The filter-status live region is UNAFFECTED — read from the DOM

| Transition | Region text | Same node |
| --- | --- | --- |
| 100 mi, Sep 17–23, no pills | `Showing 6 · Sep 17–23` | — captured |
| Tap **Music** (auto-joins Curbside) | `Showing 2 of 6 · Curbside, Music · Sep 17–23` | **true** |
| Untap Music, untap Curbside | `Showing 6 · Sep 17–23` | **true** |

The two filtered cards rendered in time order (Songwriters Sep 18 before Oro
Valley Sep 19), which is the `visibleEvents`-inherits-the-sort claim holding:
it filters `events` and re-orders nothing. Strings identical to Entry 8's
templates; only the counts differ because the feed is populated now.

## No new interactive element

No new Pressable, no new text style, no new surface. The eyebrow keeps its
typography, colour and tracking; only the string changed, from `Near you · by
distance, honestly` to `Soonest first · nothing from other cities`. No touch
target measurement is owed. The eyebrow's contrast was read anyway rather than
assumed, because the string got longer and a reader may wonder: `brightOrange`
`rgb(252,163,17)` at 10px uppercase on the page `#14213D`, **7.90:1**,
composited off the painted element. (Entry 6's 8.58:1 for the same token was
on `deepNavy` `#0f1a30`, a different surface — not the figure for this line.)

## What this entry does NOT establish

- **THE TIE CASE WAS NOT RENDERED.** The stable-sort-then-distance claim is
  argued from the spec (Array.prototype.sort stable since ES2019) and the wire
  (the server order was present in the response), not observed: the only two
  fixtures sharing a `starts_at` are 16.6 mi and 121.8 mi apart and the radius
  cap is 100. Seeing it needs either a second in-radius pair at one instant or
  the cap raised, and neither is this arc's to do.
- **Radius was set by writing `sparked.origin.v1` in `localStorage` and
  reloading, not through the header control.** The inline radius TextInput
  did not commit under synthetic `input` events or the pane's `form_input` +
  Return; that is a driving limitation of this session, not a finding about
  the control, which Entry 3 verified by hand. The stored value was restored
  to 25 afterwards and confirmed.
- **Nothing about native.** Expo web only. The sort is platform-neutral
  JavaScript, so there is no reason to expect a difference, but none was
  observed either.
- **Nothing about light mode**, same structural reason as Entries 1–8.
- **No screenshots.** DOM-read throughout. The eyebrow's rendered feel and the
  new first card being the live one are on the human list — the second is the
  thing a person will notice first and this entry can only report positions.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-09-17, against `main` @ `23b9a50` plus this arc's
working tree (`(tabs)/index.tsx` modified). Driven **signed out**, at the
persisted Sahuarita origin, radius 25 → 100 → 25. The dev database had been
re-anchored by `scripts/reseed-fixture-dates.sql` before this pass — the first
entry in this file driven against a populated live feed. `npx tsc --noEmit`
exits 0. `npx eslint` on `index.tsx` reports the one pre-existing
`react/no-unescaped-entities` error Entry 8 baselined and nothing new.
Console: no errors. **No database row was written by this arc.**

---

# Entry 10 — 2026-09-18 — Explore view switcher + timeline view (Arc E)

**The arc:** a three-segment list / map / timeline switcher beside the
filter-status line, a timeline body that groups the feed by LOCAL calendar day
under real headings, and a map position that discloses "Coming soon". New:
`components/ViewSwitcher.tsx`; two helpers in `lib/eventTime.ts`
(`localDayKey`, `dayLabel`); `(tabs)/index.tsx` modified. **No SQL, no
migration, no RPC change** — the privilege gate is N/A under CLAUDE.md's
carve-out, stated rather than omitted; nothing under `supabase/` was written
and the RPC is called with the same five arguments.

## THE SPECIFIC RISK: the live region was REPARENTED, and it still announces

The filter-status region — Entry 7's unconditional node, Entry 8's widened
gate — gained a `flexDirection: 'row'` parent so the switcher could sit beside
it as a SIBLING. Its node, props and children logic are untouched. Entry 2's
rule forbids the region remounting at RUNTIME; a wrapper added in source is a
build-time change, after which the region mounts with the screen and stays.
Argued in the code comment; **verified by node identity here**, the node
captured on first load and compared after every transition:

| Transition | Region text | Same node |
| --- | --- | --- |
| Loaded, default window | *(empty)* | — captured |
| End → +5 days | `Showing 5 · Sep 18–23` | **true** |
| List → **Timeline** | unchanged | **true** |
| Tap **Music** (auto-joins Curbside), in timeline | `Showing 1 of 5 · Curbside, Music · Sep 18–23` | **true** |
| Untap both | `Showing 5 · Sep 18–23` | **true** |
| Timeline → Map → List → Timeline | unchanged | **true** |
| Header Reset, then End → +5 again | `Showing 5 · Sep 18–23` | **true** |
| Card tap → event detail → **Back** | `Showing 5 · Sep 18–23` | **true** |

The pill announcement is the check that matters: the text CHANGED on a node
that was already in the tree, after the reparent, with the switcher beside it.
`[role="status"]` count stays **3** with cards present; the switcher is not a
region and the map panel is not one.

## The timeline — four headers, two gaps, and Arc F's tie rendered

Driven at Sahuarita / 25 mi, window through today+5 (Sep 18–23), signed out,
Phoenix time. DOM order, read by walking headings and card titles together:

```
TODAY        Downtown Food Truck Round-Up     (LIVE)
TOMORROW     Lakeside Songwriters Night
MONDAY       San Xavier Craft Fair
             Madera Canyon Stargazing
WEDNESDAY    Green Valley Art Walk
```

**Four headers. No header for Sep 20 or Sep 22** — the empty-day rule, twice
on one screen. Groups are built from the rows that exist; no calendar range is
generated.

**The headers are real headings**, attributes read off the DOM: `<h2
role="heading" aria-level="2">`. rnw maps `role="heading"` + `aria-level={2}`
to an `H2` element, so heading navigation works without a role override.

**LOCAL day grouping, exercised:** Lakeside Songwriters Night's `starts_at`
is `2026-09-20T02:xxZ` — UTC Sep 20 — and it rendered under **TOMORROW**
(Sep 19 local). A UTC key would have filed it under Monday with the tie pair.

**ARC F'S TIE CASE, RENDERED FOR THE FIRST TIME.** Entry 9 declared the
RPC's `order by st_distance` load-bearing for equal `starts_at` and could not
render one. The reseed put San Xavier (0005) and Madera Canyon (0006) at the
same instant; on the wire both read `2026-09-21T22:24:25.209454+00:00` —
identical to the microsecond — with the server returning San Xavier (10.73
mi) at index 2 and Madera (16.59 mi) at index 3. The DOM rendered **San
Xavier above Madera Canyon**, under one MONDAY header. The stable sort is
inheriting the server's distance order. Arc F's claim holds.

**Under a pill, the timeline collapses correctly:** Music lit left one
header (TOMORROW) and one card; the other three headers vanished with their
rows rather than standing empty.

## The switcher — `aria-pressed`, 44 on both axes, contrast

Three `role="button"`s inside a `role="group"` labelled "Explore view", not a
tablist — Pill.tsx's shipped pattern, for the reason its header gives.

| Segment | `aria-pressed` (list active) | after tap Timeline | rect |
| --- | --- | --- | --- |
| List view | `"true"` | `"false"` | **44 × 44** |
| Map view | `"false"` | `"false"` | **44 × 44** |
| Timeline view | `"false"` | `"true"` | **44 × 44** |

Icon-only segments are exactly the control that passes height and fails width
when the target is left to padding; `minWidth` is set explicitly and measured.

Contrast, off the painted glyph, composited to the first opaque ancestor:

| Element | Painted | Surface | Ratio | Held to |
| --- | --- | --- | --- | --- |
| Unselected icon (`textMuted`) | `rgba(238,240,255,0.5)` | `#14213D` page | **4.57:1** | 3:1 (non-text) / 4.5:1 |
| Selected icon (`navy`) on the spark gradient | `rgb(20,33,61)` | `#ff5f4e` / `#ff8c38` / `#ffca3a` | **5.32 / 6.89 / 10.47:1** | 3:1 |
| Day heading (`text`, 10px uppercase) | `rgb(238,240,255)` | `#14213D` page | **14.11:1** | 4.5:1 |
| Map panel "Map view" / "Coming soon" (`text`) | `rgb(238,240,255)` | **`rgb(29,42,69)` card** | **12.62:1** | 4.5:1 |

The gradient figures were taken by reading the three `<stop stop-color>`
values out of the rendered SVG, Entry 7's method — the composite walker
reports 1:1 on a gradient control and that is the artifact, not the number.
The unselected icon sits on the BARE page with no fill, which is Pill.tsx's
binding constraint carried over: 4.57:1 clears the text floor by 0.07 and any
fill behind it re-breaks it.

## The map position

Tap Map → header, LocationControl, DateControl, pill row and switcher all
still present; the list body replaced by one card reading "Map view" / "Coming
soon"; `aria-pressed` moved to Map. Tap List → five photo cards back,
`aria-pressed` back on List. The panel's `backgroundColor` reads
`rgba(255,255,255,0.04)` (`cardBg`) and it sits inside no `aria-live`
ancestor — it is not a region and was not given one.

## View state survives a trip to an event and back

Real card tap on San Xavier from the timeline → `/event/33333333-0005-…` →
the real Back control. On return: `Timeline view` still `aria-pressed="true"`,
the same four headers, the same status node. The Explore tree was in the DOM
throughout (the switcher was queryable while the event screen showed), which
is Entry 7's mechanism holding for a third piece of session state.

## FIFTH INSTANCE, RECORDED NOT FIXED: the card is a role-less `div[tabindex="0"]`

Walking up from a compact card's title: `DIV → DIV → DIV[tabindex="0"]` with
no `role` and no `aria-label`. That is `EventStub`'s Pressable, and it is
Entry 2's finding on a FIFTH surface — Explore list, Saved, Workspace, the
organizer profile, and now Explore timeline. Not fixed here, on purpose: the
fix is one `role="button"` + an accessible name in `EventStub`, and doing it
inside this arc would have made this arc's verification pass drive five
screens. **It is the NEXT arc**, and it closes the oldest open item in this
file.

## What this entry does NOT establish

- **`dayLabel`'s "beyond +6" branch (`Sat, Sep 26`) and its past-day
  fallthrough were NOT rendered.** The five-day window reaches Wednesday
  (+5). Both branches are unit-shaped and were read, not driven.
- **The photo-variant list view rendered ZERO `<img>` elements.** The seeded
  fixtures have no cover photo, so the list/timeline visual distinction was
  established by variant (compact drops the image and the "N going" line)
  rather than by an image appearing and disappearing. Not a defect; a fixture
  fact.
- **Compact cards carry no distance line**, so the "18.3 mi" annotations in
  the arc's expected output are the brief's notation for which fixture is
  which, not something a user sees in timeline view. List view still shows
  distance on every card.
- **No day header spacing was measured.** The separator is 14px between every
  row; the heading adds `paddingTop: 10` above itself. Whether that reads as
  grouped is a feel question, on the human list.
- **Nothing about native.** `accessibilityRole="header"` is in the JSX for
  iOS/Android and has no web effect; it was not exercised.
- **Nothing about light mode**, same structural reason as Entries 1–9.
- **No screenshots.** DOM-read throughout.
- **The pill-collapsed timeline was seen under ONE pill**, producing one
  group. A filter that leaves rows on two non-adjacent days — two headers with
  a suppressed one between — was not driven; the code path is the same loop.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-09-18, against `main` @ `e2f53e2` plus this arc's
working tree (`components/ViewSwitcher.tsx` new; `(tabs)/index.tsx`,
`lib/eventTime.ts` modified). Driven **signed out**, at the persisted
Sahuarita origin, radius 25 throughout. The dev database had been re-anchored
by `scripts/reseed-fixture-dates.sql` with the 0005 → +3 days amendment
applied. `npx tsc --noEmit` exits 0. `npx eslint` on the three source files
reports the one pre-existing `react/no-unescaped-entities` error Entry 8
baselined and nothing new. Console: no errors, no rnw deprecation warnings.
**No database row was written by this arc.**

---

# Entry 11 — 2026-09-18 — EventStub: the title is the link, the card is not a control (Arc G)

**The arc:** semantics only, in `components/EventStub.tsx`, plus one prop
opted into on Explore's shared card renderer. Zero pixels moved — verified,
not promised (see truncation below). **No SQL, no migration**; the privilege
gate is N/A under CLAUDE.md's carve-out, stated rather than omitted.

## THIS CLOSES THE OLDEST OPEN ITEM IN THIS FILE

The role-less card — a Pressable rendering as `div[tabindex="0"]` with no
role and no name — was recorded in **Entry 2** (the two CTA components, and
"the 30 bare `div[tabindex="0"]` elements still in the feed"), carried in
**Entry 6** (search results, "Entry 2's finding, same shape"), **Entry 7**
(the pill extraction inherited it), and named as the **fifth surface** in
**Entry 10** (timeline). Tracker: "EventStub role/aria-label fix — the next
arc." Closed here on every surface the component renders, by one change to
the component.

**And it was two defects, not one.** `StubButton` — Save and Going — carried
`accessibilityLabel` and `accessibilityState` but no role, so it announced its
NAME ("Save") and never that it was a button. Not previously named in any
entry; found while reading the file for this arc. Fixed in the same commit.

## WHY THE CARD DID NOT GET `role="button"`

Save and Going are buttons INSIDE the card. A card with `role="button"` is a
button containing two buttons — invalid ARIA — and some screen readers respond
by flattening the card to one control and swallowing the inner two, which
would remove working functionality from exactly the people the role was for.
So: the card shell stays a Pressable for touch and mouse (whole-surface tap
still navigates), but is `focusable={false}` / `tabIndex={-1}` with no role;
the **title** Text becomes the link. A screen-reader or keyboard user gets the
three actions a sighted user has — open, Save, Going — and no phantom fourth.

## Read from the DOM — Explore list (photo variant)

| Check | Value |
| --- | --- |
| Title element | `DIV role="link" tabindex="0"`, no `aria-label`, no `href` |
| Card shell | `DIV tabindex="-1"`, no role, `cursor: pointer` (still tap-navigates) |
| Save / Going | `role="button"`, `aria-label` "Save" / "I'm going" intact, `tabindex="0"` |
| Role-less tabbable cards on the page | **0** (was every card) |
| Title colour | `rgb(238,240,255)` — unchanged; `text-decoration: none` — rnw adds no link styling |

**TAB ORDER, OBSERVED with real Tab keypresses** from a focused title, reading
`document.activeElement` after each: **Save → I'm going → next card's title.**
So within one card: title → Save → Going. The shell is never landed on.

**Enter activates the title, and here is the finding this arc would have
shipped without:** rnw's `Text` maps `onPress` to `onClick` and nothing else
(`dist/exports/Text/index.js:93–111`). A `div[role=link][tabindex=0]` gets no
synthetic click from Enter the way a native `<a>` does. The brief's "the same
keyboard activation RN Web gives a pressable Text" is therefore **none** —
and a focusable link that does nothing on Enter is the focus-trap shape this
arc removes from the preview cards. Fixed with an explicit `onKeyDown` (Enter
only — link semantics; Space is for buttons), spread as an untyped prop
because rnw forwards `onKeyDown` on Text but RN 0.86 does not type it —
Pill.tsx's `aria-pressed` shim, same reason. **Verified:** a dispatched
`KeyboardEvent('keydown', {key:'Enter'})` on the focused title navigated to
`/event/…0007`; the React props on the element read `onKeyDown` and `onClick`.
The pane's own Return keypress did not reach the element — same harness
limitation Entry 9 recorded for the radius input — so the real-key path is on
the human list.

**Touch still works:** a real click on the venue line of the Lakeside card —
not the title, not a button — navigated to `/event/…0002`.

## Explore timeline (compact variant) — and the distance string

Same attributes, read on compact cards: title `role="link"` `tabindex="0"`,
shell `tabindex="-1"`, buttons `role="button"`.

**`showDistance` is wired on Explore's shared renderer only.** The compact
venue line now reads `Mission San Xavier del Bac · 10.7 mi`. The six venue
strings rendered in list view and the six in timeline view are **identical
sets** — same number, same rounding — because both variants call one
`distanceSuffix()` extracted from the photo variant's original expression,
not a second copy. Arc F sorts ties on that number; two roundings would have
put two numbers on one event and the on-screen order out of step with the
sort.

**On the organizer profile (compact, 7 cards, public, driven signed out):**
link titles, `-1` shells, `button` roles — and venue lines with **no
distance**, which is the default holding on a screen that passes no new prop.

## ZERO PIXELS — the regression watched for was truncation, and it held

`numberOfLines={1}` on a title inside a flex column is what breaks when a
Text gains a wrapper. No wrapper was added; the role props sit on the existing
element. Checked by swapping in a 100-character title on a rendered card,
measuring, and restoring:

| Variant | Height before → after | Width before → after | `white-space` / `text-overflow` | Overflowing |
| --- | --- | --- | --- | --- |
| Compact (16px) | **19 → 19** | 403 → 403 | `nowrap` / `ellipsis` | true (clipped, not wrapped) |
| Photo (17px) | **20 → 20** | 405 → 405 | `nowrap` / `ellipsis` | true (clipped, not wrapped) |

The line neither grew nor wrapped. No colour, weight, spacing or size on any
element changed; the title's computed colour is the value it had before.

## ExploreSearch results

Search open, `canyon` typed: the result card's title is `role="link"`
`tabindex="0"`, its shell `-1`, its buttons `button`. Search passes no new
prop and inherited the fix from the component.

## What this entry does NOT establish

- **SAVED, WORKSPACE AND THE CREATE WIZARD PREVIEW WERE NOT RENDERED.** All
  three are behind auth and no session existed in this pass; signing in is
  not something this harness does. What IS established: both VARIANTS were
  rendered (photo on Explore list and search, compact on Explore timeline and
  the organizer profile), and those three screens pass no prop this arc added
  — they inherit the same component paths already driven. What is NOT: the
  `onTap`-less branch. **The wizard preview cards (`create/event.tsx:138` and
  `:1496`) render a plain `View` with no focusable descendant BY CODE PATH,
  not by observation** — that is the two-focus-trap removal the brief named,
  and it is on the human list with the exact check: on `/create` → paid tier
  → Review, press Tab across the preview card and confirm focus never lands
  on it or anything inside it.
- **Real-key Enter on the title was not observed through the harness.** The
  handler is wired and a dispatched keydown navigates; a person pressing
  Enter is the remaining check.
- **Nothing about native.** `accessibilityRole="link"` / `"button"` are in the
  JSX for iOS/Android; `onKeyDown` is web-only and native ignores it.
- **No screen reader was run.** Roles and names are read from the DOM; the
  announcement itself is not.
- **The organizer profile showed 401s on `event_vendors` for the Plus event's
  detail screen**, signed out — `EventDetailView`, untouched by this arc and
  pre-existing. Recorded here so it is not attributed to the semantics
  change; it belongs in the tracker.
- **Nothing about light mode**, same structural reason as Entries 1–10.

**Baseline:** checked against the running Expo web dev server at
`localhost:8081` on 2026-09-18, against `main` @ `27d8ba2` plus this arc's
working tree (`components/EventStub.tsx`, `(tabs)/index.tsx` modified).
Driven **signed out**, at the persisted Sahuarita origin, radius 25, window
through +5 days. `npx tsc --noEmit` exits 0. `npx eslint` on the two files
reports five findings, **all pre-existing on `27d8ba2`** — four
`react-hooks/refs` in `StubButton` (baselined by stash/pop, shifted 21 lines
by this arc's header comment) and the one `react/no-unescaped-entities` Entry
8 recorded. Console: the two `event_vendors` 401s above and nothing else; no
rnw deprecation warnings. **No database row was written by this arc.**

---

# DEFERRED — `components/SiteMap.tsx` (noted 2026-09-22, not a numbered entry)

`components/SiteMap.tsx` rendered for the first time on 2026-09-22 and **has no
accessibility entry.** The audit is deferred until real media uploads exist,
because the map surface is a documented placeholder (SPARKED_STATE, "Site map &
vendors") — auditing it now means measuring it twice. This note is the record
that the gap is known and deliberate, not missed; the numbered entry lands with
the uploads arc.

---

# Entry 12 — 2026-09-23 — Settings → Interests & blocks

**The arc:** the `settings/interests.tsx` stub became the real screen — three
exclusive buckets over the 13-category taxonomy, backed by `lib/interests.tsx`
and `public.category_preferences` (0034), presented as TABS: Undecided (N) ·
I'm into (N) · Not for me (N), Undecided selected on every open, every tile
shown (no peek caps). First screen in this file built for BOTH themes from the
start rather than audited dark-only. Amended twice before commit — direct
moves, then sections → tabs; this entry describes the final state.

## THE HEADLINE: the reference's coral heading fails light mode, and so does `textMuted`

Measured by this file's method (WCAG 2.x relative luminance from the tokens in
`theme/colors.ts`; translucent dark tokens composited onto `#14213D`, dark card
composited to `#1d2a45`):

| Text colour | Dark page `#14213D` | Dark card `#1d2a45` | Light page `#f4f5f8` | Light card `#ffffff` |
| ----------- | ------------------- | ------------------- | -------------------- | -------------------- |
| Reference coral `#ff8a72` ("Not for me") | 6.94 ✅ | 6.21 ✅ | **2.11 ❌** | **2.30 ❌** |
| `brand.brightOrange` `#FCA311` (reference eyebrows) | 7.90 ✅ | 7.07 ✅ | **1.85 ❌** | **2.02 ❌** |
| `textMuted` (0.50 → composited / `#7a849e`) | 4.57 ✅ | 4.32 ❌ | **3.43 ❌** | **3.74 ❌** |
| `danger` (`#f87171` / `#b91c1c`) | 5.77 ✅ | 5.17 ✅ | 5.93 ✅ | 6.47 ✅ |
| **`text` (`#eef0ff` / `#1c2840`) — used for every line on this screen** | **14.11 ✅** | **12.62 ✅** | **13.50 ✅** | **14.72 ✅** |

- **Every heading, count, label, prompt and link on this screen is
  `colors.text`.** The coral was not swapped for `danger` even though `danger`
  passes: blocking a category is not a destructive or error state, and
  `danger` means exactly that everywhere else in the app.
- **LIGHT-MODE `textMuted` FAILS 1.4.3 ON THE PAGE (3.43:1).** Every entry
  before this one was dark-only and said so; this is the first light-mode
  measurement of that token, and it fails. Not fixed here — the token is used
  app-wide and changing it is its own arc. Recorded so it is known, not
  rediscovered.
- **Icons** (✓ / − / ✕ on the tile buttons) are `colors.text`: same ratios as
  the table's last row, well past 1.4.11's 3:1.
- **Tile and button outlines** are `borderStrong` (dark 1.89:1, light 1.28:1
  against the page). **They do not carry 1.4.11 on their own and are not
  asked to:** every control is identified by its icon at `colors.text` and by
  its accessible name. Same reasoning as `Pill`'s unselected border (Entry 7).
- No gradient on any tile (gradient = actionable only, `theme/colors.ts:44-48`);
  the signed-out "Create free account" CTA is the one gradient, as on Saved.
- **One symbol per destination, everywhere:** ✓ → I'm into, − → Undecided,
  ✕ → Not for me. Meaning is never carried by colour — every symbol is the same
  `colors.text`. **CORRECTED 2026-10-28, `751ebc7`:** the shipped mapping had
  − and ✕ reversed (− moved a category to Not for me, ✕ to Undecided); this
  line and the table under "Roles and names" now describe the fixed state.

### Tab labels — selected and unselected

| Tab state | Label colour | Dark page | Light page | Other cue |
| --------- | ------------ | --------- | ---------- | --------- |
| Selected | `colors.text`, weight 800 | **14.11 ✅** | **13.50 ✅** | 3px underline in `colors.text` — non-text, **14.11 / 13.50** vs page (1.4.11 needs 3:1) |
| Unselected | `colors.text`, weight 500 | **14.11 ✅** | **13.50 ✅** | transparent underline (keeps labels from shifting) |

- **Selection is NOT carried by colour** (1.4.1): both states use the same
  text colour; the difference is the underline and the weight. `textMuted`
  for unselected — the usual tab convention — was rejected: 3.43:1 on the
  light page.
- **The selected tab is not gradient.** A tab is navigation, not an action,
  and the gradient is reserved for actionable elements.
- The tablist's bottom rule is `divider` — decorative, not asked to carry
  anything.

## Targets — 2.5.5 on both axes

| Control | How the target is set | Measured |
| ------- | --------------------- | -------- |
| "Create free account" (signed out) | `minHeight: 44`, stretches | **320 × 51** in the DOM, localhost:8081, signed out |
| Tile buttons, all three buckets (✓ / − / ✕) | `width: 44`, `height: 44` | set in code — signed-in branch not rendered (below). The reference's are 26 × 26. |
| Tabs | `minHeight: 44`, `minWidth: 44`, one third of the row each | set in code — as above |
| Retry (read failed) | `minHeight: 44`, `minWidth: 120` | set in code — as above |
| **Back chip (shared `SubHeader`)** | **36 × 36, no `role`** — `div[tabindex="0"]` in the DOM | **36 × 36, measured. PRE-EXISTING, NOT FIXED:** `components/SubHeader.tsx` is shared by five create/workspace screens and was out of scope. |

## Roles and names

**DIRECT MOVES (amended in this arc, before commit — replaces the reference's
tap-a-chip-to-Undecided).** Every tile in every bucket is the category name
plus two `Pressable` buttons with `role="button"`, one per OTHER bucket, always
in ✓ − ✕ order, each with an `aria-label` "Move <Category> to <bucket>" built
from the same bucket names as the tab labels (no "Block X" / "Add X" wording).
As of `751ebc7` (verified signed in 2026-10-28: glyphs by Ionicons code point,
names read from the DOM on all three tabs, every button moved the tile where it
says):

| Tile in | First button | Second button |
| ------- | ------------ | ------------- |
| I'm into | − `"Move Music to Undecided"` | ✕ `"Move Music to Not for me"` |
| Undecided | ✓ `"Move Music to I’m into"` | ✕ `"Move Music to Not for me"` |
| Not for me | ✓ `"Move Music to I’m into"` | − `"Move Music to Undecided"` |

The tile itself is a plain `View` — only its two buttons are controls, so
there is no nested-control or double-tab-stop shape (Entry 11's lesson).
- Headings: the screen title is `role="heading"` `aria-level={1}`. The bucket
  names are now tab labels, not headings.

## Tabs — the WAI-ARIA tabs pattern

- `role="tablist"` (`aria-label="Interest buckets"`) holding three
  `role="tab"` Pressables, each with `id="interests-tab-<bucket>"`,
  `aria-selected`, and `aria-controls="interests-panel"`.
- ONE `role="tabpanel"` node, `id="interests-panel"`, whose `aria-labelledby`
  follows the selected tab. Its content swaps; the node stays.
- **Roving tabindex:** only the selected tab is `tabIndex={0}`; the others are
  `-1`. Tab moves from the tablist straight into the panel.
- **Keys:** ← / → move between tabs and wrap; Home / End jump to first / last.
  Automatic activation — the arrow selects as well as focuses, because the
  panel swap is instant. Enter and Space select the focused tab.

**THE UNVERIFIED PREMISE, SETTLED FROM SOURCE (rnw 0.21.2) — it split:**

- **Roles and attributes: YES.** `role="tab"`, `"tablist"` and `"tabpanel"`
  are not in `propsToAriaRole`'s remap table
  (`modules/AccessibilityUtil/propsToAriaRole.js`), so they pass through
  untouched. `aria-selected`, `aria-controls` and `aria-labelledby` are
  forwarded to the DOM (`modules/createDOMProps/index.js:271-273, 434-436,
  673-675`). `nativeID` is deprecated there (`:822-823`), so the panel uses
  `id`.
- **Keyboard: NO — partly.** Pressable activates on **Enter for any role**,
  but on **Space only for `role="button"` or a real `<button>`**
  (`modules/usePressEvents/PressResponder.js:70-71`). So on `role="tab"`,
  **Space and the arrow keys do nothing unless wired.** Both are wired by
  hand in an `onKeyDown` (forwarded by rnw, not typed by RN 0.86 on Pressable
  — hence an untyped spread, EventStub's and Pill's precedent).
- **Not confirmed in the DOM:** the tabs render only signed in. The DOM check
  is on the human list.

## The live region — Entry 2's rule, applied from the start

ONE `role="status"` `aria-live="polite"` node, visually hidden, mounted with
the signed-in screen **in every state** (loading, read-failed, ready) and
before any move. Only its child changes: each move sets
`"<Category> moved to <Bucket>"`. So every announcement is a change to a node
already in the tree — never a region that arrives holding its text.

**A REPEATED MESSAGE IS STILL ANNOUNCED.** Music → I'm into, → Undecided,
→ I'm into produces the identical string twice. The region's text is first
cleared, then set on the next animation frame (a pending frame is cancelled if
another move lands first), so the region sees a removal and then an addition —
never an unchanged string, which some screen readers skip. The node itself is
never unmounted.

It announces on TAP, together with the optimistic move — the same moment the
tile visibly changes bucket. `setStance` reports no outcome, so a write that
fails and is reverted is **not** announced; the tile visibly moves back.

## Focus after a move — the category leaves; focus stays in the tab

(Replaces the earlier focus-follows-the-category rule, which belonged to the
stacked-sections layout and was deleted with it.) A move takes the category
out of the visible tab, which on its own drops focus to the document. Instead,
in order:

1. the **next** tile's first button in the same tab;
2. if the moved tile was last, the **previous** tile's first button;
3. if the tab is now empty, **the selected tab itself**.

The target is chosen at the moment of the move, from the tab's list before it
changes. Each tile's first button and each tab register themselves in a map
(React 19 ref callbacks with cleanup — React 19.2.3 installed; a cleanup
deletes only an entry still pointing at its own node). An effect after the
next commit — so after the moved tile has unmounted — calls `.focus()` on the
target.

Example: Undecided holds Curbside, Markets, Music. "Block Markets" → focus on
Music's ✓ ("Add Music to I'm into"). Then "Block Music" (now last) → focus on
Curbside's ✓. Then "Block Curbside" (tab empty) → focus on the Undecided tab.

## What this entry does NOT establish

- **THE SIGNED-IN BRANCH WAS NOT RENDERED.** Signing in is not something this
  harness does. Everything under "Targets" marked "set in code" and all of
  "Roles and names" and "The live region" is read from the source, not the
  DOM. The human verification list for this arc covers it.
- **THE FOCUS RULE AND THE TABS WERE NOT OBSERVED IN THE DOM.** Both need the
  signed-in branch. The focus check, for a human: paste
  `document.addEventListener('focusin', e => console.log('focus →', e.target.getAttribute('aria-label') || e.target.getAttribute('role')))`
  into DevTools → Console once, click back into the page, then use only the
  keyboard and read the log. (Reading `document.activeElement` after clicking
  into DevTools is unreliable — DevTools itself takes focus.) The tabs check:
  Elements panel, confirm `role="tab"` and `aria-selected` on the DOM nodes.
- **No screen reader was run.** Specifically unobserved:
  - whether the announcement is read after each move;
  - whether the identical second announcement is read (the clear-then-set
    mechanism is in code; its effect on a real screen reader is not observed);
  - **whether the focus move and the announcement collide** — the newly
    focused button's name ("Add Curbside to I'm into, button") and the polite
    "Music moved to Not for me" may be read in either order, or the focus
    announcement may pre-empt the polite one;
  - how the tabs are announced ("Undecided (13), tab, 1 of 3, selected") and
    whether the count in the label reads naturally.
- **The loading skeleton** carries a visually hidden "Loading your interests"
  text but is not a live region; its announcement is unobserved.
- **Nothing about native.** `role` / `aria-*` are RN 0.86 props forwarded by
  rnw on web; native behaviour was not run.
- **Pre-existing, recorded not fixed:** `SubHeader`'s back chip (36 × 36, no
  role) and its `brightOrange` crumb (1.85:1 on the light page);
  `ActivityIndicator` in `brightOrange` while auth resolves (me.tsx's pattern,
  1.85:1 on light — non-text, below 3:1).

**Baseline:** contrast computed from `theme/colors.ts` at `main` @ `78a920d`
plus this arc's working tree. Signed-out branch driven at
`localhost:8081/settings/interests` on 2026-09-23, viewport 1024 (outerWidth
1024 — not maximised, so the measurement is the real viewport), and re-run
after each amendment (direct moves; tabs): invitation rendered with its headline
"Make your feed yours" as `role="heading"` `aria-level="1"`, no bucket content, **no request to any Supabase endpoint**
(resource timing list empty for `supabase`), console clean. `npx tsc
--noEmit` exits 0; `npx expo lint` 64 problems, unchanged from before this arc.

---

# Entry 13 — 2026-09-23 — Explore honours category blocks

**The arc:** a signed-in user's blocked categories now hide events from
Explore (list + timeline) and Explore search, including its overflow read.
Four new surfaces: the **Blocked pill** at the end of the filter row, the
**blocked card treatment** shown while blocked events are revealed, the
**status line's** redefined numbers, and the **filtered-empty headline**. Plus
one error line. Nothing on Saved, Organizer Profile or Event Detail changed.

Contrast by this file's method (tokens from `theme/colors.ts`, translucent dark
values composited; dark card `#1d2a45`).

## The Blocked pill — `Pill`'s new opt-in `outline` variant

| Part | Colour | Dark page `#14213D` | Light page `#f4f5f8` | Requirement |
| ---- | ------ | ------------------- | -------------------- | ----------- |
| Off: label ("Blocked (N)") | `textMuted`, weight 800 — IDENTICAL to an unselected sibling pill | **4.57 ✅** | **3.43 ❌** | 1.4.3, 4.5:1 |
| On: label ("Showing blocked (N)") | `colors.text` | **14.11 ✅** | **13.50 ✅** | 1.4.3, 4.5:1 |
| Off: dashed border, 1px | `cardBorder` — IDENTICAL to the siblings' border except the dashes | 1.26 | 1.16 | decorative — see below |
| On: solid border, 1.5px (renders 1px, below) | `colors.text` | **14.11 ✅** | **13.50 ✅** | 1.4.11, 3:1 |

- **THE OFF STATE IS THE SIBLINGS' EXACT PILL, DASHED (amended 2026-09-25,
  Jas: a 1.5px `textMuted` dash read as a thicker line).** Before: 1.5px
  dashed `textMuted` border. After: 1px dashed `cardBorder` — the unselected
  sibling's width and token, `borderStyle` the only difference. Measured in
  the DOM, signed in: `1px dashed rgba(255, 255, 255, 0.08)`, label
  `rgba(238, 240, 255, 0.5)` weight 800.
- **The boundary is NOT the sole identifier, so its 1.26 / 1.16:1 does not
  fail 1.4.11.** The label text ("Blocked (1)") carries the meaning, exactly
  as the sibling pills' labels do against the same decorative border. The
  dashes are a secondary cue.
- **1.5px renders as 1px.** Measured: the on-state border and the blocked
  card's dashed border both compute to `1px` in Chrome at device pixel ratio
  1 — Chrome floors border widths to whole device pixels. Widths are as
  specified in code; a 2× screen draws 1.5 as specified.

- **AT REST THE LABEL MATCHES ITS SIBLINGS EXACTLY (Jas's call, amended
  2026-09-23 before commit).** Same token and weight as an unselected
  category pill; only the dashed outline distinguishes it. It therefore
  **inherits the siblings' known light-mode shortfall — `textMuted` 3.43:1 on
  the light page (Entry 12) — parked for the light-mode sweep: consistency
  over a one-off exception.** The first draft used `colors.text` here; it
  passed, and it made the Blocked pill the one pill in the row that looked
  different at rest.
- **Never gradient** — revealing widens the feed, it is not a promoted action.
- **State is carried three ways, none of them colour:** the outline (dashed
  vs solid), the words ("Blocked (2)" vs "Showing blocked (2)"), and
  `aria-pressed` (inherited from `Pill`, Entry 6).
- **Accessible name starts with the visible label, then names the result:**
  `"Blocked (2), show 2 blocked categories"` / `"Showing blocked (2), hide 2
  blocked categories"`. The brief's example ("Show 2 blocked categories") was
  adjusted because a name that does not contain the visible text fails **WCAG
  2.5.3 Label in Name** — a voice-control user says "click Blocked" and nothing
  matches.
- **Target 44 × 44 is inherited** from `Pill`'s `minHeight` / `minWidth` —
  the reason the variant lives on `Pill` rather than as a new component.
- **Blast radius of the `Pill` change: three consumers** —
  `components/InterestPills.tsx` (Explore), `(tabs)/saved.tsx:338-339` (All /
  Going), `create/event.tsx:357` (category picker). None passes `outline`, and
  the variant is an early return, so their render path is the unchanged one.
  **Measured for Explore:** the signed-out pill row's `outerHTML` is
  byte-identical before and after this arc (below). Saved and the wizard are
  behind sign-in and were not rendered; identical by code path.
- The pill sits INSIDE the row's `role="group"` "Filter the feed by
  interest", at the end.

## The blocked card — dashed border + "Blocked · <Category>" chip

Shown only while blocked events are revealed. **NOT reduced opacity** —
dimming already means "deleted, inert" on Saved (0.55) and "stepped back" on
search overflow (0.82), and it pulls every line on the card down.

| Part | Colour | Against | Dark | Light | Requirement |
| ---- | ------ | ------- | ---- | ----- | ----------- |
| Dashed card border, 1.5px | `textMuted` | card | **4.32 ✅** | **3.74 ✅** | 1.4.11 |
| same | `textMuted` | page | **4.55 ✅** | **3.43 ✅** | 1.4.11 |
| Chip text, compact card | `colors.text` | card | **12.63 ✅** | **14.72 ✅** | 1.4.3 |
| Chip text, photo header | `#eef0ff` on the badge's dark backing | header's LIGHTEST point | **11.93 ✅** (free lane) / 12.61 (paid) | **12.79 ✅** / 13.63 | 1.4.3 |

- **The photo header is dark in BOTH themes** (deep navy → lane stripe at
  55%), so the photo-variant chip uses fixed light text on the existing
  badge backing rather than theme tokens. Worst case computed at the header's
  lightest point: stripe over `#0f1a30`, then the 0.72 badge backing.
- The chip text says it in words ("BLOCKED · MUSIC", "+1" when more than one
  category blocks it), so the dashed border is reinforcement, never the only
  carrier.
- **Card semantics unchanged** — the title is still the link (Entry 11), the
  shell still tap-navigates, Save / Going still work.
- **Byte-identical when absent:** the prop adds a style spread that is `null`
  when unset and a chip that renders `false`. Measured: the signed-out Explore
  card's `outerHTML` matches the pre-arc capture exactly except the countdown
  digits ("27m" → "19m", the minute tick).
- **UNVERIFIED: `borderStyle: 'dashed'` on iOS / Android.** Web renders it;
  native was not run. If native draws it solid, the chip still carries the
  state.

## The status line — same node, redefined numbers

`"Showing n of m · …"`: **m** = the feed after blocks (every event if
revealed), before pills; **n** = what is on screen. Revealing changes both.
**"No events on <range>" is said only when the server returned nothing**
(2026-09-25); when blocks and/or filters hid everything the line reads
**"Showing 0 · <range>"** — measured, signed in: "Showing 0 · Sep 27", then
"Showing 1 · Sep 27" after revealing.
The live region itself is untouched — same unconditional node, same children
logic (Entries 7, 9, 10). Its colour is unchanged `textMuted` (4.57 on the dark
page; **3.43 on the light page — the pre-existing light-mode failure recorded
in Entry 12, not introduced here**).

## The empty state — one element, new headlines

Still ONE `EmptyState` element (Entry 2); only props change. Priority:

1. **Server-empty** (the RPC returned nothing): headline **"Nothing within your
   radius or dates"**; each window cell keeps its buttons. The picked-window
   cell's body now names the dates and radius (PROVISIONAL): "No events
   between Dec 27 and Dec 31 within 25 mi. Try different dates." — US short
   dates, local time.
2. **Filtered-empty** (events exist; blocks and/or pills hid them all):
   headline **"Nothing matches your filters"**; body LOCKED by Jas
   2026-09-25:
   - the cause decides (amended 2026-09-26): if NOTHING survived blocks
     (the server returned events; the after-blocks list is empty) →
     "Everything nearby is in interests you've blocked." + **Show blocked
     events**, EVEN WITH filters on — clearing them could not help. Measured,
     signed in: it revealed Green Valley Art Walk with its dashed border and
     "BLOCKED · COMMUNITY" chip;
   - otherwise the filters emptied it → "Nothing nearby matches your
     filters." + **Clear filters**.
   **CTA hierarchy (locked 2026-09-26): every recovery button — Clear
   filters, Reset dates, Widen, Show everything nearby, Show blocked events —
   is a `SecondaryButton`; the gradient is for primary / host actions only,
   so "Post something yourself" is the one gradient in the empty state.**
   **Centred at every width:** the buttons are `width: '100%', maxWidth: 300`
   with no `alignSelf` (a leftover `alignSelf: 'stretch'` pinned them left on
   wide columns). Measured on localhost:8081: at 375, 768, 1024 and 1280 px
   wide, each button's centre equals the headline's, body's and caption's
   centre exactly (delta 0) — Widen + Post in the radius cell at all four
   widths, Reset dates in the picked-date cell at 1280.
   The Blocked pill stays in the row above in both cases (the row renders
   whenever the pill does, even with no category pills). The earlier body
   named "pills" — internal vocabulary, retired from user-facing copy.

## Search — blocks applied on every path, inside search

Search filters its OWN results through one predicate
(`lib/eventFilters.ts` `hiddenFromExplore`) on all three paths an event can
reach them by: in-radius title matches, applied-filter results, and the
overflow read. The first draft filtered only the overflow and trusted Explore
to pass an already-blocked list for the other two. A signed-in walk (Jas,
2026-09-23) saw a blocked event ("Lakeside Songwriters Night") under EVENTS
with "Blocked (1)" showing. That could not be reproduced here — forcing a
Music block signed out, search hid the blocked event both in radius (radius
50) and past it (radius 25) — so the fix removes the SHAPE rather than a
confirmed cause: search no longer depends on its caller remembering.

**Second report, 2026-09-25 — also not reproduced.** Jas's exact repro
(Community blocked, radius 5, reveal off, "green valley") was driven signed
in on the live build: the overflow read returned Green Valley Art Walk
(`["art","community"]`, 7.5 mi) and search showed "No matches" — no band.
Search now PARTITIONS every path into `shown` and `hidden`
(`lib/eventFilters.ts` `partitionHidden`), renders only `shown`, and keeps
`hidden` for a later change that says what was held back.

### Blocked matches in search — final behaviour (2026-09-28)

Shaped over prompts 6e–6i (2026-09-26..28); earlier designs — reveal-independent search, past-radius matches in the panel — were reversed by Jas during testing.

Search takes the feed's list BEFORE blocks and splits every path itself
(in-range matches, applied-filter results, the just-past read) with the
feed's own predicate, `hiddenFromExplore(blocked, reveal)` — so search and
the feed cannot disagree about what "revealed" means.

- **Reveal OFF — in-range blocked matches go to ONE panel** at the very
  bottom of search: a row reading "N match(es) hidden by your blocks" +
  chevron, **always collapsed by default**, even when it is the only thing
  on screen. Expanded, a top line (PROVISIONAL), then cards grouped under
  their first blocking interest (heading, e.g. COMMUNITY), up to 3 cards
  with "+N more" for the rest, then a small muted "Edit blocks" link — quiet
  on purpose: it makes the choice visible, it does not funnel anyone into
  Settings.
- **Reveal OFF — blocked AND past the radius appears NOWHERE ("two
  strikes").** The just-past band holds only unblocked events that miss on
  distance; the panel holds only blocked events inside the radius. So every
  card in the panel is in range: **no "+X MI PAST" cards in the panel.**
- **Reveal ON — no panel.** Blocked matches render inline in their normal
  place (in range, or in the just-past band) with the dashed border +
  "Blocked · <interest>" chip, exactly like revealed feed cards.
- **Top line is count-only:** "This matches your search, but it's in an
  interest you've blocked." (1) / "These match your search, but they're in
  interests you've blocked." (2+). No distance clause — under two strikes it
  could never be true.
- **Containment:** when open, the top line, group headings, cards and "Edit
  blocks" sit INSIDE the same bordered panel as the row, so the hidden set
  reads as one unit apart from the real results; 24 above it separates it
  from the last real result.

| Control | Role / state | Target | Measured (debug-forced block, signed out) |
| ------- | ------------ | ------ | -------- |
| The row | `role="button"`, `aria-expanded`, name = its visible text ("1 match hidden by your blocks") | `minHeight: 44` | 518 × 44, `tabindex="0"`, `aria-expanded="false"` → **Enter** opened it (`"true"`); on a fresh render **Space** opened it too |
| "+N more" | `role="button"`, name "Show N more hidden matches" | 44 × 44 min | set in code (the forced case had one match) |
| "Edit blocks" | `role="link"` (it navigates), name "Edit blocks in Settings" — contains the visible text (2.5.3) | 44 × 44 min | 60 × 44, `tabindex="0"` |
| Cards | ordinary tappable cards, dashed border + chip | — | dashed border, "BLOCKED · COMMUNITY" |

(The measurements predate the containment and two-strikes changes; the
controls' roles, names and target sizes were not changed by them.)

- All three controls are **Pressables**, never `Text` with `onPress` — rnw
  gives Text no keyboard activation (docs/STACK_FACTS.md).
- **Contrast:** only the ROW carries the card fill; the panel body sits on
  the bare panel background inside the border. The row's label, icon and
  chevron are `colors.text` (on a card, Entry 2: `textMuted` is 4.32:1
  there). The top line is `colors.text`. Group headings reuse search's
  `SectionHeading` (`textMuted` on the bare panel: 4.57 dark) — which is why
  the body is NOT filled: a filled body would drop them to 4.32:1. "Edit
  blocks" is `textMuted` by request ("small muted link") — 4.57:1 dark;
  **the known light-mode `textMuted` shortfall (3.43:1) applies, parked for
  the light-mode sweep.** No `overflow: hidden` on the panel: it would clip
  the row's focus ring; the row rounds its own corners instead.
- **The chip label is computed by search from its own blocked set** and passed
  to the card, so hiding a card and labelling it can never use two different
  sets. (Found in verification: an earlier draft computed the label in the
  feed from the feed's set; with the two sets different the card rendered
  unlabelled.)
- **Filter rows count what search can show**, not the feed's counts, and say
  what blocks hold back: "N events match within X mi · M hidden by your
  blocks" (the clause omitted when M = 0; always 0 with reveal on).

**Everything blocked — RESOLVED.** The earlier finding (every match blocked,
yet the main results read "No matches within 25 mi … Try a shorter word, or
widen your radius." — advice that cannot help) is resolved: the headline is
now "Nothing matches your criteria" with no body; the visible status line is
"No matches shown"; the explanation lives only in the panel. The live region
carries one extra clause for screen readers, who cannot glance down: "No
matches shown. N match(es) hidden by your blocks, below." — the visible text
is `aria-hidden` and the full sentence is visually-hidden text in the same
`role="status"` node, so it is read once.

**The distance hint is honest:** when at least one blocked match is inside
the radius, "Nothing within X mi" becomes "Nothing within X mi except what
you've blocked — but there's N just past it, so you don't miss something
good." (PROVISIONAL). Only IN-RANGE blocked matches feed that clause.

- **Not observed in a live DOM by the builder** (the build pane was signed
  out): reveal-on inline cards, two strikes, "+N more". Covered by the pure
  cases (throwaway `check-blocked-copy.ts`, 41/41 on 2026-09-28) and by Jas's
  signed-in re-test (14/14, 2026-09-28, as reported by Jas). No screen
  reader was run — whether "expanded / collapsed" is announced on toggle,
  and that the all-blocked sentence is read once, are for the SR pass.

## Read failed — a line, not a pill

When the blocks read fails, the feed shows UNFILTERED and the pill's slot
holds "Couldn't load your blocks · Retry" (PROVISIONAL): `colors.text`
(14.11 / 13.50), Retry a `role="button"` with a 44 × 44 target set in code and
the name "Retry loading your blocks".

## Loading

Signed in, the feed holds its pending state (the EmptyState spinner phase)
until the blocks have loaded, so blocked cards never render and then vanish.
Signed out nothing waits — measured: the feed rendered with no request to
`category_preferences`.

## What this entry does NOT establish

- **THE SIGNED-IN BRANCH WAS NOT RENDERED** — no Blocked pill, blocked card,
  filtered-empty headline or error line was observed in a DOM. Contrast is
  computed from tokens; targets and names are read from source. The human
  verification list covers them.
- **No screen reader was run** — the pill's name and pressed state, the
  chip's reading order on the card, and whether a reveal (which changes the
  card list) should announce.
- **Revealing does not announce.** The status line changes only when pills or
  a picked window are active; with neither, a reveal changes the feed with no
  announcement. Recorded for the screen-reader pass, not fixed.
- **The photo-variant badge row can overflow** a narrow card when an event has
  two category badges, a "+N", and the Blocked chip. Not observed; possible
  by arithmetic.
- **Nothing about native** beyond the dashed-border note above.

**Baseline:** `main` @ `400c931` plus this arc's working tree. Pre-arc
signed-out capture taken on `localhost:8081` at 1024 wide before any edit
(card `outerHTML` 5892 chars, pill row 1194), compared after: pill row
byte-identical; card identical but for the countdown digits; one card
("Lakeside Songwriters Night"); pills Music, Community; no Blocked pill; REST
requests `categories` and `rpc/events_within_radius` only; search ("lake")
returns the same card and "1 event"; fresh-tab console clean. `npx tsc
--noEmit` exits 0; `npx expo lint` 64, unchanged. Pure logic: 26 / 26 cases
pass (throwaway `npx tsx` script, not committed).

---

# Entry 14 — 2026-10-14 — Screen focus on navigation

**The arc:** on web, a screen you navigated away from stayed mounted, visible
to Tab and to screen readers, and kept focus. Every navigation in the app
carried the defect, not one screen. Closed across six commits; focus now
follows navigation by one set of rules (SPARKED_STATE.md → NAVIGATION &
ENGAGEMENT SURFACES → SCREEN FOCUS).

## Findings — Jas, NVDA + keyboard, 2026-09-23

- Old screens stayed mounted and kept focus; Chrome logged "Blocked
  aria-hidden"; NVDA read, and Tab walked, the PREVIOUS screens.
- Explore card titles were not reached by Tab.

## Recon evidence (prompt 0, against `6eb3da3`, 2026-09-28)

- **Why hidden tab screens stayed reachable (recon C).** On web the tabs
  navigator's `BottomTabView` renders inactive screens through a plain `View`
  — react-native-screens is disabled off-native, so its `display:none` branch
  never runs. Unfocused tab screens stayed `display:flex`, `z-index:-1`, with
  only `aria-hidden` (which hides nothing from Tab). The root Stack was already
  correct (`display:none`). Library facts and citations: `docs/STACK_FACTS.md`,
  the entries dated 2026-10-14.
- **Live matrix (recon D), signed out.** "Outside" = tabbable elements inside
  hidden screens: **13 on the first tab switch, rising to 39** after Event →
  Organizer → Back. After every in-content navigation, focus stayed on the
  activated element inside the now-hidden screen; Stack push and pop both
  dropped focus to `<body>`.
- **The card-title defect was CAUSED BY the mount problem.** The titles were
  already links with `tabindex=0` (Entry 11, 2026-09-18). After Event → Back,
  the first 21 Tab stops were in hidden screens, so Tab reached the cards only
  after wrapping. Ruling 4 needed no code.

## Before → after

| | Before | After |
|---|---|---|
| "Outside" (tabbable in hidden screens) | 13 → 39 | **0** on every driven row |
| Focus after content navigation | the activated element, inside the hidden screen | the new screen's level-1 heading |
| Focus after Back | `<body>` or the hidden screen | the element that opened the screen, else the heading |
| Focus after a tab-bar press | the tab | the tab (unchanged) |
| Back from an href:null tab screen | always Explore (`firstRoute`) | the previous screen (`history`) |
| Level-1 headings | 2 screens | every screen but `workspace/edit` (ruled) |

## Commits, in order

1. **`ac14fac`** — non-focused screens render inside an `inert` subtree
   (`components/ScreenFocus.tsx`, injected via the tabs navigator's
   `screenLayout`). Screens stay mounted: session state survives.
2. **`9376036`** — `(tabs)` `backBehavior="history"`: in-app Back returns to
   the screen you came from instead of Explore.
3. **`f8ab34c`** (detour A) — `FormExitHeader`: on the event wizard and the
   Curbside form the top-left control is an escape hatch, one borderless
   button (mirrored exit icon + "leave", accessible name "Leave", ≥44 tall);
   the wizard's step label moves centred above the progress bars.
4. **`b917475`** (detour B) — `LeaveConfirm`: leaving a create form with input
   asks first (custom Modal; Escape = Keep editing; focus trapped, restored).
5. **`8c870fe`** (prompt 3) — one level-1 heading per screen on its existing
   visible title; no visual change (computed styles and boxes identical
   before/after, `DIV` → `H1` only).
6. **`243d146`** (prompt 4) — the focus controller: content nav → heading,
   tab press → stays, Back → opener else heading, params change → heading,
   wizard step → step heading, cold load never moves focus, no ring on
   programmatically focused headings. Also fixes the stale-title defect below
   and tears down old controllers under Fast Refresh.

## The stale-title defect — found by Jas with NVDA, fixed before commit

Signed out, incognito: opening one event and then another, NVDA announced the
PREVIOUS event's title. Proven before fixing by sampling every frame: at the
new event's URL, the previous event's h1 rendered for ~550ms, the controller
focused it 5ms after it appeared, and the text then changed in place without
being re-announced. Root cause: `event/[id]` (and `organizer/[id]`) are ONE
tabs route reused with new params, and `load()` kept the previous item in state
until the new read landed. Both screens now track which id their data belongs
to and show their loading state until it matches, and drop late responses.
After: three events in a row (click and Enter) and Event → Organizer → Event
land on the activated title with **0 frames** of a previous event.

## Human verification — Jas, NVDA + keyboard (as reported, 2026-10-14)

- Heading navigation (NVDA `H`) finds one level-1 heading per screen.
- Content navigation lands on the new screen's heading.
- Back returns focus to the element that opened the screen.
- The tab bar keeps focus on the tab.
- Wizard step changes announce the new step's heading.
- Signed out, in incognito.
- The stale-title defect above was found in this pass and fixed before commit.

## What this entry does NOT establish

- **Nothing about native iOS / Android.** Every change is web-only;
  `ScreenFocus` renders its children unchanged off web.
- **Checkout, `published` and the Curbside form were not driven live.**
  Reaching them writes data (payment, publish) or needs an account under its
  Curbside quota; their headings and exit/confirm wiring are code-checked only.
- **Chrome → (forward) is treated like ←** — opener if recorded, else the
  heading. The browser does not tell the page which button was pressed.
- **Chrome ← and in-app Back disagree after Event A → Organizer → Event B**
  (one event route, so B replaced Organizer's history entry), and **Chrome ←
  back to Explore remounts Explore** — pre-existing, confirmed on `8c870fe`;
  focus falls back to the heading. Both are tracker items.
- **Rows not driven:** Saved card → event → Back (the test account's Saved list
  was empty, and saving is a data write); the signed-out auth row; Organizer
  A → B (the seed has one organizer).

## Privilege gate — N/A, stated

Every commit in this arc is client-only: no SQL, no migration, no schema
object, nothing reachable from PostgREST. The grant surface is provably
untouched — no file under `supabase/` changed in `ac14fac..243d146`.

**Baseline:** `main` @ `243d146`, driven on the Expo web dev server at
`localhost:8081` (in-app browser, 1024-wide and 390-wide), signed in and
signed out, 2026-09-28 → 2026-10-14. `npx tsc --noEmit` exits 0;
`npx expo lint` **63** (was 64; `b917475` removed one `no-unused-expressions`
warning by turning a bare ternary into an arrow body).

---

# Entry 15 — 2026-10-20 — Per-tab Stacks — focus regression

**The arc:** `(tabs)` became three Stacks — Explore, Saved, Me — so Back walks
the trail inside the tab you are in (`35db3e9..a1500f3`; SPARKED_STATE.md →
NAVIGATION & ENGAGEMENT SURFACES → PER-TAB STACKS). Every screen moved
navigator, so every focus rule from Entry 14 had to be re-proven. No focus
rule changed.

## What the restructure put at risk, and how it held

- **A Stack without `ScreenFocus` loses all focus handling, silently.** The
  controller looks up the container of the LEAF route it navigated to; a
  screen with no wrapper has none, and `settle()` gives up after 30 frames.
  Every tab Stack gets the wrapper from one place —
  `components/TabStack.tsx`'s `screenLayout`.
- **Screens covered inside a tab's Stack** get `display:none` from the Stack
  AND `inert` from their own wrapper. "Outside" (tabbable elements inside
  hidden screens) stayed **0** on every row driven in prompts 2, 3 and 5,
  including screens covered inside a Stack.
- **Re-tapping the active tab** now pops its Stack (a `POP_TO_TOP`, a Back
  action to the controller); focus still stays on the tab, because the
  "focus is inside `role=tablist`" check runs first.
- **AMENDED 2026-11-01, `066cc59` — `popToTopOnBlur` replaces ruling (b).**
  Tapping ANY tab opens its main page; the Stack of the tab you leave is
  popped to its main page as you leave. Verified signed in, 2026-11-01:
  Me → Appearance → Explore → Me = Me's main page (same route key); Explore
  filter + scroll → event → Saved → Explore = the feed with the same `h1`
  node, scroll and pills kept; Back inside a tab still walks the trail;
  re-tap of the active tab → main page with focus on the tab; content nav →
  `h1`, Back → opener, "Outside" 0. Recorded then: a tab switch replaces the
  history entry of the screen it pops, so Chrome ← from Saved lands on
  Explore's feed, not the popped event.

## Machine-driven rows (signed out, `localhost:8081`)

- Content navigation → the new screen's level-1 heading (event, organizer,
  each settings screen).
- Back → the element that opened the screen (Event A → Organizer → Event B →
  Back × 3 restored the organizer link, then the card).
- Tab press, click AND Enter → focus stays on the tab; re-tap → main page.
  (Under (b) a tab press reopened the tab where it was left; since
  `066cc59` it always opens the main page — see the amendment above.)
- Cold load and cold deep links → focus does not move.
- Cross-tab "main page" jumps (`useGoToMain`) → the target's heading.

## Human verification — Jas, NVDA + keyboard (as reported, 2026-10-20)

- Focus into events and back: lands on the heading, returns to the opener.
- The tab bar keeps focus on the tab.
- One level-1 heading per screen (NVDA `H`).
- Settings screens: heading on arrival, Back returns to the Me row; the
  Interests tile-move focus (Entry 12) still lands on the next tile.
- The event wizard's step headings and Leave flow.
- Cold links.
- Hidden screens unreachable by Tab and by the reading cursor.

## INTERMITTENT: Enter on a link sometimes did nothing under NVDA

**Observed by Jas:** Enter on an Explore card title — and once on a Me
settings row — failed to open the screen in some sessions with a freshly
started NVDA, and passed in other sessions. Not reproduced on demand; no
cause established. It is recorded, not diagnosed: the leading hypothesis
(NVDA in BROWSE mode intercepting Enter before the page sees a key event) is
UNVERIFIED.

**Data point — Jas, 2026-10-20:** a session of a few hours in the Sparked web
app, NVDA freshly relaunched; **Space** on the focused card did nothing.

**Capture procedure for next time:**
1. Note the NVDA mode when it fails — browse or focus (toggle with
   **Insert+Space**). Insert+Space plays NVDA's mode-change sound rather
   than speaking the mode by default. To hear it named, NVDA menu →
   Preferences → Settings → Browse Mode → uncheck "Audio indication of focus
   and browse modes".
2. Try **Space** on the same element, then Enter again after toggling the
   mode.
3. Note how long the NVDA session had been running, and whether it was
   started before or after the page loaded.
4. Note the element (card title, settings row) and the URL.

Tracker: "Intermittent NVDA Enter failure" (watch item). **CLOSED
2026-11-03 as resolved by the inert fix, `e4d8fac`** (verified by Jas with
NVDA — Entry 16): NVDA's browse-mode buffer went stale after a Stack pop
flipped `inert`, which matches "Enter did nothing in some sessions". See
Entry 16. Card titles were never the `role="link"` Enter defect
(`f45c4b0`) — they had their own Enter handler since Entry 11. A residual,
non-reproducible observation stays on the tracker as a new watch item.

## What this entry does NOT establish

- **Nothing about native iOS / Android.** The Stacks exist on native too, but
  every focus behaviour here is web-only, and the cold-entry fix
  (`ColdEntryHistoryFix`) is web-only by code. A native pass is on the
  tracker's real-device item.
- **The intermittent NVDA failure above** — neither its cause nor its
  frequency.
- **Checkout → `published`** was not driven live (a real publish writes
  data); it still mounts a second `(tabs)` — tracker. (Fixed since:
  `5c704d4` opens it in Me in the existing `(tabs)`, `a032951` makes it
  one-time — measured by stand-in repro, still no real publish.)

## Privilege gate — N/A, stated

Every commit in this arc is client-only: no SQL, no migration, no schema
object, nothing reachable from PostgREST. No file under `supabase/` changed in
`35db3e9..a1500f3`.

**Baseline:** `main` @ `a1500f3`, driven on the Expo web dev server at
`localhost:8081` (in-app browser, 1024-wide and 390-wide), signed out by
machine and signed in by Jas, 2026-10-14 → 2026-10-20. `npx tsc --noEmit`
exits 0 with typed routes regenerated against the current route tree;
`npx expo lint` 63.

---

# Entry 16 — 2026-11-03 — Enter on `role="link"`, and NVDA's stale buffer after Back

**The arc:** two keyboard defects found in the polish batch. Both made Enter
do nothing on a link that looked focusable — one in the page, one in NVDA's
copy of the page.

## Defect 1 — Enter was inert on every `role="link"` Pressable

**Cause, from source (react-native-web 0.21.2):** on key-up, rnw skips
`onPress` for an element whose role is `link`, expecting a real `<a href>`
whose browser default turns Enter into a click
(`dist/modules/usePressEvents/PressResponder.js:217-221`). A Pressable with
`role="link"` renders `<div role="link">` with no `href`, so it was focusable
and inert to Enter. Mouse clicks were unaffected — they reach `onPress`
through the native click path (`:302-315`), which Enter on a `<div>` never
produces.

**Found** 2026-11-01 building Saved's "Explore events near you →" link
(`93b6936`): a faithful copy of Me's link was inert to Enter (measured), and
so was Me's.

**Fix — `lib/linkKeyboard.ts`, `enterActivates(onPress)` (`f45c4b0`).**
Returns `{ onKeyDown }` that fires `onPress` on Enter only (links take Enter;
Space is for buttons); `{}` on native, or when the handler is null (an
inactive link gets nothing). It cannot double-fire: Enter on a `<div>`
produces no click. Applied to all 7 `role="link"` Pressables:

| Site | Link |
| ---- | ---- |
| `(me)/me.tsx` | "Explore events near you" (Saved preview, empty) |
| `(saved)/saved.tsx` | "Explore events near you →" (All empty state) |
| `EventDetailView.tsx` | the organizer row |
| `organizer/[id].tsx` | website / social links (disabled ones get no handler) |
| `organizer/[id].tsx` | "Edit public profile" |
| `(me)/workspace.tsx` | "View public profile" |
| `ExploreSearch.tsx` | "Edit blocks" |

EventStub's card titles were NOT part of this defect — `titleLinkProps` has
wired Enter by hand since Entry 11.

**Verified** (2026-11-01, `localhost:8081`): Enter on the event page's
organizer link opened the organizer once, no duplicate; Saved's new link by
click and Enter (`93b6936`). The other five sites were not driven live — the
same one-line spread.

## Defect 2 — NVDA's browse buffer went stale after in-app Back

**Observed by Jas** (NVDA, browse mode, Chrome): Enter on the event page's
organizer link worked once; after in-app Back, it and every other link went
dead until a mouse click or **Insert+F5** (NVDA's "refresh the document")
restored them.

**Cause (the suspected mechanism, consistent with every observation):** on a
Stack pop the revealed screen changed THREE things at once — `display:none` →
`flex`, `aria-hidden` true → false, and our `inert` removed — and the focus
controller focused into it immediately. NVDA's browse-mode buffer did not
catch up (cf. WICG/inert#120, the same sequence in the polyfill era).

**Proof `inert` was redundant on Stack screens** (2026-11-02, every `inert`
stripped from the page by script): react-navigation's web stack already hides
a covered screen with `display:none` (`native-stack/views/NativeStackView.js:
88-93`) AND `aria-hidden="true"` (`elements/Screen.js:62`). `.focus()` on a
covered card was refused, and 40 real Tab presses reached 0 elements in the
covered screen.

**Fix — `inert` only on TAB screens (`e4d8fac`).** `ScreenFocus` gained an
`inert` prop (default true). The root Stack (`app/_layout.tsx`) and every tab
Stack (`components/TabStack.tsx`) pass `inert={false}`; the `(tabs)`
navigator keeps the default, because tab screens stay `display:flex` at
`z-index:-1` and still need it.

**Verified by machine** (2026-11-02): a covered Stack screen has no `inert`
but is `aria-hidden` + `display:none`; content navigation → `h1`; Back →
opener; a tab switch keeps the hidden tab `inert` with focus on the tab;
"Outside" (tabbable elements in hidden screens) 0 throughout.

**Verified by Jas with NVDA + keyboard** (on `e4d8fac`, reported 2026-11-03):
- Enter worked 3× on the event page's organizer link with no refresh, on 3
  different feed cards' events.
- Enter still worked after a tab switch.
- Heading navigation never reached a hidden screen.

This resolves the intermittent Enter watch item (Entry 15). One residual
observation — Enter once ignored on an event's Back after a
tab switch, and a refresh sometimes needed after navigating — was not
reproducible and is a tracker watch item.

## What this entry does NOT establish

- **Nothing about native iOS / Android.** `enterActivates` returns `{}` off
  web, and `ScreenFocus` renders its children unchanged there.
- **That the stale-buffer mechanism is the root cause** — it is the suspected
  one, and removing it fixed the behaviour in Jas's NVDA verification; it was
  never isolated inside NVDA.
- **Screen readers other than NVDA** (JAWS, Narrator, VoiceOver) were not run.

## Privilege gate — N/A, stated

Both commits are client-only: no SQL, no migration, no schema object, nothing
reachable from PostgREST. No file under `supabase/` changed in `f45c4b0` or
`e4d8fac`.

**Baseline:** `main` @ `e4d8fac`, driven on the Expo web dev server at
`localhost:8081` (in-app browser), signed in, 2026-11-01 → 2026-11-02.
`npx tsc --noEmit` exits 0 with typed routes regenerated; `npx expo lint` 63.

---

# Entry 17 — 2026-11-06 — AddressConfirm: the create flows' address confirm step

**The arc:** both create flows — the event wizard's "When & Where" (`3fcb1bc`)
and the Curbside form (`bcdf103`) — replace the plain address field with
`components/AddressConfirm.tsx`: Find → a list of matches → tap one to
confirm, or "Confirm address anyway" → pick a town. Rules in SPARKED_STATE.md
→ ADDRESS CONFIRMATION. Built from Explore's place picker (`LocationControl`'s
`PlacePanel`, Entry 3) and Interests' announcer (Entry 12), not re-derived.

## The status region — Entry 2's rule, from the start

ONE `role="status"` `aria-live="polite"` node, **visually hidden** (Interests'
`srOnly`: absolute, 1×1, overflow hidden, opacity 0), **mounted from the
component's first render and never re-mounted** — only its child text changes.
Each message is cleared and set a frame later, so a repeated message is still
a change. Announced: "Looking that up", "N matches. Pick your event's
address.", the no-match sentence, "Pinned to <address>", "Address changed. Find
it again to confirm.", the town prompt and the town pin note.

**Read from the DOM** (2026-11-04, signed in): the region's text followed each
transition — e.g. "2 matches. Pick your event's address." after Find, "Pinned
to Walmart Supercenter, 18680, …" after a tap, "Address changed. Find it again
to confirm." after an edit. On the wizard step the page holds two status
regions: this one and the time-error region above it (both mounted
unconditionally).

## Targets — 2.5.5

| Control | How | Measured |
| ------- | --- | -------- |
| Find (address and town) | `minHeight` / `minWidth` 44 | **65 × 44**, DOM, 1280 wide |
| Each match / town row | `minHeight` 44, full-width | 115 tall at 390, 79 at 1280 |
| Change, Confirm address anyway, Cancel | `minHeight` 44 | set in code |

## Contrast — the card constraint applied, not rediscovered

The results, the confirmed pin and the town panel are CARD surfaces, where
`textMuted` composites to 4.32:1 and fails 1.4.3 (Entry 2). **Every line on
them is `colors.text`** (12.62:1 dark card). Event Detail's approximate note
also uses `colors.text`: `textMuted` is 3.43:1 on the light page (Entry 12).

## Names

Find is "Find this address on the map" / "Find this town". Each match row is
named "Use <full address>, N mi from <origin> (your Explore location)"
("Use near …" without a house number); each town row "Pin to <place>, …". The
town input is labelled "Town or zip code" by `aria-label` and
`aria-labelledby` (its visible prompt), PlacePanel's double mechanism.

## Human verification — Jas, keyboard (as reported, 2026-11-06)

- The confirm step is keyboard-reachable: **Tab** reaches its controls and
  **Enter** activates them. (Reported as a whole; which individual controls
  were driven was not itemised.)

## OWED — not yet confirmed

- **NVDA automatically announcing the result after Find (WCAG 4.1.3, Status
  Messages).** The region and its text changes are verified in the DOM above;
  that NVDA actually SPEAKS them without focus moving has NOT been confirmed
  by Jas. Until it is, 4.1.3 is unverified for this component.

## What this entry does NOT establish

- **Nothing about native iOS / Android** — driven on web only.
- **Light mode** — contrast above is the dark card; light-mode values follow
  the tokens (Entry 12's table) but were not rendered.
- **A real publish** — "Continue to payment" and "Post it" were never pressed
  (a real draft / a real post); the write path is covered by qa-0035's host
  insert and update.

## Privilege gate

The UI commits are SQL-free. The one schema change behind them, 0035, ran the
full gate (SPARKED_STATE.md, the 0035 entry).

**Baseline:** `main` @ `bcdf103`, driven on the Expo web dev server at
`localhost:8081` (in-app browser, 390 and 1280 wide), signed in,
2026-11-04 → 2026-11-06. `npx tsc --noEmit` exits 0 with typed routes
regenerated; lint unchanged on every edited file.

# Entry 18 — 2026-11-10 — Recent places: remove in the picker and on Privacy

**The arc (`c28d601`):** recent places become removable — a ✕ on each recent
row in Explore's location picker (`LocationControl`'s `PlacePanel`, Entry 3)
and a Remove per place plus "Clear all" on the Privacy screen, now a real
screen. Rules in SPARKED_STATE.md → RECENT PLACES (LOCKED 2026-11-10). Both
surfaces share ONE focus-and-status implementation, `lib/recentRemoval.ts`,
built from Interests' focus-after-move (Entry 12) and announcer.

## The ✕ is a SIBLING of the row, never nested

Each recent row is two Pressables side by side: "Use <place>" and the ✕.
Nesting the ✕ inside the row would make a press on it fire BOTH handlers on
React Native Web — pick the place and remove it. Read from the DOM: each ✕'s
previous sibling is its row, and no ✕ sits inside a "Use …" element. A
keyboard Enter on a ✕ removed the place and left the panel open (no pick).

## Targets — 2.5.5

| Control | How | Measured (DOM) |
| ------- | --- | -------------- |
| Picker ✕ | `width` / `minHeight` 44 | **44 × 44** at 390 and 1280 |
| Privacy Remove | `minWidth` / `minHeight` 44 | **86 × 44** at 390 and 1280 |
| Privacy Clear all | `minWidth` / `minHeight` 44 | **86 × 44** |

Privacy at 390: `scrollWidth` 390 — no horizontal scroll.

## Names

The ✕ and each Remove are named **"Remove <place> from recent places"**
(`aria-label` + `accessibilityLabel`). Remove's visible word starts the name
(2.5.3). Clear all is named by its text.

## Focus after a removal — 2.4.3

A removed row unmounts. After the commit, focus goes to:

1. the **next** row's ✕ / Remove;
2. if the removed row was the last, the **previous** row's;
3. if none are left, the surface's fallback — the picker's **search field**
   ("Town or zip code"), or on Privacy the **"Recent places" heading**
   (`tabIndex={-1}`: focusable from script, not a Tab stop).

"Clear all" always goes to the fallback. Each case was driven from the
keyboard (Tab to the control, Enter) and read from `document.activeElement`
on 2026-11-10: next (Green Valley → Tucson), previous (last row Tucson →
Sahuarita), empty (→ search field; → "Recent places" heading).

## The status region — Entry 2's rule

ONE `role="status"` `aria-live="polite"` node per surface, visually hidden,
mounted with the panel / screen and never re-mounted; text cleared then set a
frame later. Messages: **"Removed <place>"** and **"Cleared recent places"**.
Read from the DOM after each removal above.

## Headings — Privacy

One level-1 heading, **"Privacy"** (the shared settings header), then a
level-2 **"Recent places"**. The DOM also holds the Me hub's "Sparked" h1, but
in a `display:none`, `aria-hidden` subtree (the stack screen underneath) — not
exposed. The 36 × 36 back chip is the tracked SettingsStub defect, left as is.

## SettingsHeader extraction

`SettingsStub`'s header (back chip, "Settings" eyebrow, h1) is now an exported
`SettingsHeader`, used by the stub and by Privacy — the markup moved verbatim.
**Notifications, Appearance and Help checked unchanged** (DOM, 2026-11-10,
signed out, desktop width, after `c28d601`): each shows "SETTINGS", one
visible h1 with its title, the 36 × 36 Back chip and "Coming soon".

## Human verification — Jas, NVDA (as reported, 2026-11-10)

- **Removal announced as "Remove <next place>, Removed <place>"** — the newly
  focused control's name, then the status message: focus moved (2.4.3) and
  the status was spoken without focus on it (4.1.3).
- **Privacy:** one h1, then the "Recent places" h2; the hidden Me screen's
  heading is not reachable.

## What this entry does NOT establish

- **Nothing about native iOS / Android** — driven on web only.
- **Light mode** — not rendered. Every line on these surfaces is
  `colors.text` (cards, Entry 2), so the light `textMuted` failure (Entry 12)
  does not apply, but it was not measured.

## Privilege gate

N/A — SQL-free. Recent places are device-local (`sparked.origin.v1`); no
schema object, grant or RPC is touched.

**Baseline:** `main` @ `c28d601`, Expo web dev server at `localhost:8081`
(in-app browser, 390 and 1280 wide), signed out then signed in, 2026-11-10.
`npx tsc --noEmit` exits 0 with typed routes regenerated; lint unchanged on
every edited file (same 6 findings as HEAD).

# Entry 19 — 2026-11-12 — Delete account dialog (Privacy)

**The arc (`9d5cbdd`, on 0037 + the delete-account Edge Function `2ad6d60`):**
a "Delete account" row at the bottom of Privacy (signed in only) opens a custom
`Modal` — never `Alert.alert`, a no-op on react-native-web. Rules in
SPARKED_STATE.md → Architecture Decision 8 → ACCOUNT DELETION.

## Focus — 2.4.3

- **On open, focus moves to the dialog's heading**, "Delete your account?"
  (an `h2` with `tabIndex={-1}`), by click and by keyboard Enter on the row.
- **Esc, Cancel and a click on the backdrop close it and return focus to the
  "Delete account" row.** RN-web's Modal restores focus to the opener itself
  (`Modal/ModalFocusTrap.js:111-118`); Cancel also refocuses it explicitly.
- Tab and Shift+Tab stay inside the dialog (Entry 20).
- Read from `document.activeElement`, 2026-11-12/13, web.

## The typed confirmation

- A visible label, **"Type DELETE to confirm"**, tied to the field by
  `aria-labelledby` (the label's `nativeID` renders as its `id`). The pane's
  accessibility-tree tool showed the field with no name; the DOM relation was
  confirmed directly — recorded as a tool limitation, not verified with a
  screen reader.
- The confirm button stays disabled (`aria-disabled`, opacity 0.45) until the
  text matches. **As built (2026-11-12) the match was exact:** `delete`,
  `DELET`, `DELETE ` and `DELETEX` stayed disabled; `DELETE` enabled it, and
  removing a letter disabled it again (DOM). **Revised 2026-11-13 (Jas):** any
  capitalisation, surrounding spaces ignored — verified by evaluating the rule
  on 12 inputs, NOT re-checked in the dialog.
- The confirm button's name is fixed ("Delete account") because its label
  swaps to a spinner while busy; double-tap guarded.

## Targets — 2.5.5

Cancel, the field and the confirm button: **44 px tall** (DOM). The
"Delete account" row: **44 px tall**.

## Status

- **Errors** go to a `role="status"` region INSIDE the dialog, mounted with it:
  `aria-modal` hides everything outside the dialog, the screen's own region
  included.
- **Success** ("Your account has been deleted.") is announced AFTER the screen
  has navigated away, so it uses `lib/announce.ts`: one visually hidden
  `role="status"` node on `document.body`, created when the module first loads
  and never removed; cleared, then set a frame later. Native uses
  `AccessibilityInfo.announceForAccessibility`.

## Human verification — Jas, NVDA (as reported)

- **"Your account has been deleted." was announced** after a real deletion of
  a test account.

## What this entry does NOT establish

- **The 409 message** ("You own a workspace with other members…") has never
  rendered live — no account can own a multi-member workspace yet (tracker,
  teams arc).
- Native iOS / Android.

## Privilege gate

The UI is SQL-free; the server side is 0037's arc (pre/post baselines
2026-11-12, QA 0037).

**Baseline:** `main` @ `9d5cbdd`, Expo web dev server at `localhost:8081`,
in-app browser, 2026-11-12/13.

# Entry 20 — 2026-11-13 — Dialog backdrops can no longer take focus

**The arc (`9d5cbdd` Privacy, `cbf4300` Workspace delete + LeaveConfirm).**

## The defect

RN-web's Modal focus trap wraps Tab by calling `.focus()` on the dialog's
first (forward) or last (Shift+Tab) descendant until one takes it
(`Modal/ModalFocusTrap.js:33-61`). **Any element with a `tabindex` takes it —
even `-1`.** A `Pressable` always renders one, so a tap-to-close `Pressable`
backdrop received focus on the wrap: an invisible "Dismiss" control.

- Privacy, backdrop first: the forward wrap landed on it. Moving it after the
  card fixed forward Tab; **Shift+Tab then landed on it** (both measured
  2026-11-12).
- Workspace's delete-workspace dialog had it first; LeaveConfirm had it last
  (forward fixed by an earlier note, Shift+Tab still affected).

## The fix

The backdrop is a plain `View` with responder handlers
(`onStartShouldSetResponder` / `onResponderRelease`) and `aria-hidden` — no
`tabindex`, still closes on a tap. Keyboard users close with Esc or Cancel.

## Measured (DOM, `document.activeElement`, 2026-11-12/13)

| Dialog | Opens on | Tab past last → | Shift+Tab past first → |
| ------ | -------- | --------------- | ---------------------- |
| Privacy — Delete account | heading | heading | Cancel |
| Workspace — delete workspace | Cancel | Cancel | Delete everything |
| LeaveConfirm (Curbside form) | Keep editing | Keep editing | Leave |

In each: Esc and a backdrop click close it, and focus returns to the opener.
Workspace's event-delete dialog has no tap-to-close backdrop and was not
affected. No destructive button was pressed.

## Not established

Native iOS / Android; screen-reader behaviour of the wrap.

**Baseline:** `main` @ `cbf4300`, web, 2026-11-13.

# Entry 21 — 2026-11-13 — Confirmation dialog contrast

**The arc (`2fb7b7a`):** one shared surface, `components/dialogSurface.ts`
(SPARKED_STATE.md → CONFIRMATION DIALOGS).

## Before

- **Event-delete card was see-through**: `cardBg` = `rgba(255,255,255,0.04)` in
  dark mode, over a `rgba(0,0,0,0.5)` wrapper — the listing showed through.
- Its body text was `textFaint`: **2.97:1** (dark) on an opaque card.
- The other dialogs' body text was `textMuted`: **4.71:1 dark, 3.74:1 light** —
  a 1.4.3 failure in light mode, LeaveConfirm (the reference) included.

## After

All four dialogs (event-delete, delete-workspace, LeaveConfirm, Privacy's
Delete account) use an OPAQUE `bgDeep` card and the body text colour:

| Mode | Width | Body text on card |
| ---- | ----- | ----------------- |
| Dark | 1280 | **15.32:1** (event-delete, delete-workspace) |
| Light | 390 | **14.72:1** (all four) |

Measured from computed styles (card background opaque, text colour composited)
on 2026-11-13, after the change: dark at 1280 (the two Workspace dialogs),
light at 390 (all four). Before the change, both Workspace dialogs were also
measured opaque at 390 dark (4.71:1 on `textMuted`).

## Not established

The app-wide light-mode `textMuted` failure (Entry 12) is untouched — this
routes the dialogs around it (tracker, light-mode sweep).

**Baseline:** `main` @ `2fb7b7a`, web, 2026-11-13.

# Entry 22 — 2026-11-23 — "Download my data" status (Privacy)

**The arc (`dd2ed7c`, on 0038):** a "Your data" section (h2) above Delete
account, signed in, web only. Rules: SPARKED_STATE.md → DATA EXPORT.

- **Button:** a real `<button>`, `tabindex="0"`, **44 px tall**; keyboard Enter
  starts the download (driven 2026-11-23). Busy state + double-tap guard.
- **Announced once:** "Your data has downloaded." / "Couldn't prepare your
  data. Try again." go to the screen's existing `role="status"` region
  (cleared, then set a frame later).
- **Shown visibly** under the button as plain text — not a second live region,
  not a toast. The ✓ / ⚠ prefix is `aria-hidden`. The next tap clears it.

| Message | Dark (on `#14213D`) | Light (on `#f4f5f8`) |
| ------- | ------------------- | -------------------- |
| ✓ success, `colors.text` | 14.11:1 | 13.50:1 |
| ⚠ error, `colors.danger` | 5.77:1 | 5.93:1 |

Computed from the tokens; the DOM's computed colours in dark mode matched
(`rgb(238, 240, 255)` / `rgb(248, 113, 113)`). Light mode was not rendered.

## Not established

Screen-reader confirmation of either message; native (the section is hidden
there).

**Baseline:** `main` @ `dd2ed7c`, web, 2026-11-23.

# Entry 23 — 2026-11-13 — Session check: "You've been signed out."

**The arc (`87070be`):** when the server says a stored session's user no longer
exists, the app signs out locally and announces **"You've been signed out."**
through `lib/announce.ts` (Entry 19's page-level region — the screen in front
may be any screen). Rules: SPARKED_STATE.md → SESSION CHECK.

- **Verified in the DOM (2026-11-13):** a throwaway account deleted with its
  session left stored; a second tab opened, and the announcer node read
  "You've been signed out.", with the signed-out Me view and recent places
  cleared. One announcer node on the page.
- The first tab signed out through supabase-js's own cross-tab sync and did
  NOT announce.

## Not established

Screen-reader confirmation; native (`AccessibilityInfo` path) not driven.

**Baseline:** `main` @ `87070be`, web, 2026-11-13.

# Entry 24 — 2026-12-10 — Daily hours: HOURS section, status, picked-day line

**The arc:** stage 4a display (`7fb6d72`) and stage 4b ordering (`c3f619b`), on
0039. Rules: SPARKED_STATE.md → DAILY HOURS.

## What was built (4a)

- **Event Detail HOURS section:** a `role="list"` of `role="listitem"` rows,
  one per calendar day. Today's row carries an outlined **"Today"** pill as
  text — not a colour-only cue. Closed days read **"Closed"** in `textMuted`.
- **Times say which twelve:** "12:00pm (noon)", "12:00am (midnight)".
- **"OPENS TODAY" fits one line** in Event Detail's countdown column at 390:
  label letter-spacing drops from 1px to 0.4px for labels over 9 characters
  (measured 61px wide in a 68px column, 2026-11-27).

## Measured

| What | Result |
| ---- | ------ |
| "Closed" (`textMuted`) on `#14213D`, dark, composited | **4.57:1** (2026-11-27) |
| 4b picked-day line 2, e.g. "Sun, Dec 13 · 8:00am–12:00pm (noon)", List and Timeline | **not clipped** at 390 and 1280 (`scrollWidth` ≤ `clientWidth`, 2026-12-10) |

## Human verification — Jas, NVDA (as reported, 2026-12-10)

- **4a:** the HOURS section read correctly, row by row, with the Down arrow.
- **4b:** the picked-day line ("Sun, Dec 13 · 8:00am–1:00pm") read in full.
- **How to test:** browse mode, **Down arrow**. Tab alone moves only between
  focusable controls and **skips non-focusable text** like these rows and
  lines, so a Tab-only pass hears none of it and proves nothing.

## Not established

- Whether NVDA reads the **"Today"** pill on today's row: it renders only
  while today is inside the event's span (tracker, NVDA checks still owed).
- Light mode; native iOS / Android.

**Baseline:** `main` @ `c3f619b`, web, 2026-12-10.

---

**Still owed:** Entry 17 — AddressConfirm's Find result announcement (NVDA);
Entry 24 — NVDA reading "Today" in HOURS while an event is running.
