# SPARKED — CODE-STAGE TRACKER
*The prototype proves CONTROLS. This tracks the BEHAVIOR that only exists for real in code.*
*Purpose: nothing built visually gets left behaviorally stubbed at rollout.*
*Read alongside SPARKED_STATE.md. This is the "what still has to actually work" list.*

---

## HOW TO READ THIS
Every item below is something the Design prototype SHOWS but does not DO. The
UI is proven; the wiring is not. Grouped by area. Check off as each is wired
and verified in Cursor/Claude Code.

---

## NOTIFICATIONS (highest-risk area — the re-engagement channel)

- [ ] **Push rate-limiting / throttling.** OS gives NO automatic rate limit.
      Enforce the user's `[#]•[unit]` frequency cap server-side. Over-notifying
      permanently kills the notification permission. This is the single most
      important behavioral guardrail in the app.
- [ ] **Push fires for user-requested events ONLY** (bookmarks/RSVPs). Never
      auto-push discovery/nearby as a firehose.
- [ ] **Fit-gate enforcement.** Push + Nearby must actually stay disabled until
      the user has ≥1 interest. Prototype shows the locked state; code must
      enforce that notifications don't send when no fit exists.
- [ ] **Nearby-events delivery** honors the editable radius and (ideally)
      batches rather than firing per-event. Prototype only stores the radius.
- [ ] **Weekly digest scheduling.** Actually send the digest on the user's
      chosen day. Digest is the fallback channel for no-interest users — must
      work independently of the fit-gate.
- [ ] **Quiet-hours suppression.** Hold notifications during the user's window
      (default 9PM–9AM). Prototype only stores the window.
- [ ] **Late-night override firing logic.** Implement the 8:59PM permission
      prompt for events in quiet hours, honoring Never / Ask each time / Always.
      Store the user's standing choice + any per-event temporary grants. Build
      the OFF-switch path (user can revoke "Always" later). Prototype has the
      control only, zero firing logic.
- [ ] **Quiet-hours time picker → NATIVE control.** Prototype uses a custom
      up/down stepper popover (throwaway proof-of-concept; had overflow +
      re-anchor bugs). Production MUST use the native time control already used
      elsewhere in the app, for consistency. Replacing it also removes the
      popover-positioning problems wholesale.

---

## EXPLORE FILTERING — gaps shipped knowingly with the pill row (2b-ii, 2026-08-25)

> Three items. The first two are RECORDED, NOT FIXED, by ruling — the arc ships
> with them and says so. The third is a verification gap, not a product one.

- [ ] **An event with ZERO categories disappears whenever any pill is active,
      and can never match one.** Categories are optional at publish: the wizard's
      `missing` list (`create/event.tsx:1053`) requires only a title and an
      address, so such events are creatable today. Under OR-filtering an event
      with no tags matches no pill by definition.
      **THE FIX IS UPSTREAM — require at least one category at publish — and it
      is a WIZARD arc, not a filtering one.** Deliberately NOT patched at the
      filter: a fallback, a guess, or a "no category" pseudo-pill would insert
      unmatched events into a filtered view, which contradicts what the filter
      tells the user it is doing. A filter that quietly includes things it says
      it excludes is worse than one that hides an untagged event.
      Note the blast radius is small today and grows silently: every untagged
      event already published stays invisible under any filter until someone
      edits it.
- [x] **Pill counts OMITTED rather than labelled — decided, not deferred.** An
      event with three categories increments three counts, so pill counts sum to
      more than the visible card count and read as a broken partition. Two ways
      out; this is the one taken, for three reasons: the existence rule already
      does the count's job (a pill only appears when it has at least one event,
      so there is no "is this worth tapping?" left to answer), 13 pills carrying
      numbers wrap to more header rows, and `Pill.tsx` has no count slot — adding
      one changes the component Saved and the wizard also render.
      **Search KEEPS its `N within X mi` sublines**, where the count is the whole
      reason to tap a suggestion for a filter that may have zero.
- [x] **The pill row with more than two pills — CLOSED by a reviewer device pass
      after a reseed, 2026-08-25.** Wrapping renders correctly at two rows, and
      OR across multiple topical categories works: Pop-Ups + Outdoors + Family
      active, header `Showing 2 of 6`, both rendered cards carrying those tags.
      Also closed in the same pass: `Pill.tsx`'s fill removal on Saved and the
      Create wizard — unselected pills read as tappable, layout unchanged, the
      4+ category warning still fires, selected pills still gradient.
- [ ] **STILL OPEN after that pass, and each for its own reason** — full detail
      in docs/ACCESSIBILITY.md Entry 7:
      - **A populated Curbside pill, and auto-join landing on one. STILL
        UNVERIFIED, BUT NO LONGER BLOCKED — the stated cause was wrong.** The
        auto-join MECHANISM is verified (it fired, Curbside rendered leftmost,
        the `curbsideDecided` negative case held), but only via the zero-count
        exception, with no Curbside event in radius.
        **CORRECTED 2026-09-02:** this item previously said `event 0003` was the
        only Curbside row and that no Curbside pill could appear on its own
        merits. **Both are false.** The database holds FIVE Curbside events
        across five distinct posters, and one of them —
        `2b643bef-8f81-4dc8-9024-ed7733a3051e` "Testing event" — is LIVE and
        **3.5 mi from Sahuarita**, so a populated Curbside pill renders on the
        Explore header today. See the fixture inventory in STANDING PROCEDURES.
        What remains owed is only the DRIVING: tap a topical pill while that
        Curbside pill is already lit from its own events, and confirm auto-join
        lands on a pill that was already there rather than conjuring one through
        the zero-count exception. That is a session at the app, not a fixture
        problem.
      - **The two- and three-plus filtered-empty headlines.** Needs a filtered
        set that empties with two or more pills lit.
      - **The wizard pill's measured contrast ratio** — promoted to its own task
        immediately below, because it is two minutes of work and it is currently
        the only thing standing between "we fixed 4.32:1" and "we fixed 4.32:1
        on one of the two screens that had it."

- [ ] **MEASURE THE WIZARD PILL'S CONTRAST — two minutes, next time that screen
      is driven for ANY reason.** Not worth a trip on its own; worth doing the
      moment someone is already there.
      **WHY IT MATTERS.** Ruling A removed the pill's own `iconChipBg` fill,
      which fixed the label from 4.32:1 to 4.55:1 **on Explore, where the pill
      sits on the bare page background**. It fixed the surface the pill SUPPLIES.
      It did nothing to the surface UNDERNEATH. If the wizard's category step
      renders its content on a card (`cardBg`), the label there composites
      against that card and `textMuted` is Entry 2's **4.32:1 all over again** —
      the same failure, on a screen we believe is fixed. The device pass on
      2026-08-25 confirmed the wizard pills LOOK right and behave right; nobody
      read a number.
      **EXACT METHOD.** Run the app (`npm run web --prefix apps/mobile`, or the
      `sparked-web` launch config), sign in, go to **`/create` → paid tier →
      the category step**. Open the browser devtools console on that page and
      paste this — it composites to the first opaque ancestor, which is the only
      way to get a true surface for a translucent token:

      ```js
      (() => {
        const parse=(c)=>{const m=c.match(/[\d.]+/g).map(Number);return{r:m[0],g:m[1],b:m[2],a:m.length>3?m[3]:1};};
        const over=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
        const lum=(c)=>{const f=(v)=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
        const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return Math.round(((Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05))*100)/100;};
        const surfaceOf=(el)=>{let st=[],n=el;while(n&&n!==document.documentElement){const bg=parse(getComputedStyle(n).backgroundColor);if(bg.a>0)st.push(bg);if(bg.a===1)break;n=n.parentElement;}st.reverse();let acc=st.length?st[0]:{r:255,g:255,b:255,a:1};for(let i=1;i<st.length;i++)acc=over(st[i],acc);return acc;};
        // An UNSELECTED pill — one whose aria-pressed is "false".
        const pill=[...document.querySelectorAll('button[aria-pressed="false"]')].pop();
        if(!pill) return 'no unselected pill on screen — deselect one first';
        const leaf=[...pill.querySelectorAll('*')].find(n=>n.children.length===0&&n.textContent.trim());
        const surf=surfaceOf(pill.parentElement);
        return {
          label: leaf.textContent,
          surface: `rgb(${Math.round(surf.r)},${Math.round(surf.g)},${Math.round(surf.b)})`,
          RATIO: ratio(over(parse(getComputedStyle(leaf).color), surf), surf),
        };
      })()
      ```

      **HOW TO READ IT.** `surface` `rgb(20,33,61)` = `#14213D`, the bare page →
      expect **4.55:1**, matching Explore, and the wizard is genuinely fixed.
      Any lighter surface (e.g. `rgb(29,42,69)` = `#1D2A45`) → expect **~4.32:1**
      and the wizard still carries the failure; that is then a `Pill.tsx` or
      wizard-surface ruling, with the same three-screen blast radius that made
      ruling A a stop-and-ask. Record the number in docs/ACCESSIBILITY.md
      Entry 7 either way — a pass is as worth recording as a fail, because the
      open item is the ABSENCE of a number, not a suspected defect.

- [ ] **POLISH, GATED BEHIND THE EXPLORE ARC COMPLETING (i.e. after the map) —
      cap the pill row at two rows, then scroll the block horizontally.**
      DECIDED 2026-08-25, deliberately not built.
      **RE-ANCHORED 2026-09-17.** This read "DEFERRED UNTIL AFTER ARC C"; Arc C
      closed with 0032 on 2026-09-16, so that gate LAPSED and the item was
      floating with no anchor — which is how a deferred item quietly becomes an
      overdue one. The new gate follows from the item's own reasoning below:
      it buys headroom for a denser feed, not relief from a present defect, so
      it belongs after the surface it decorates is finished, and the Explore
      arc's last step is the map. If the observed state ever reaches THREE rows
      before then, the reasoning changes and so should the gate.
      Beyond two rows the block scrolls as a unit: pills flow
      top-to-bottom then left-to-right, with a **clickable arrow affordance for
      desktop**, where there is no drag gesture — the discoverability problem
      that ruled out a plain hidden-scrollbar scroller in the first place.
      **This is a DIFFERENT LAYOUT, not a modification of `flexWrap`**, which is
      why it is a separate piece of work rather than a tweak: two-dimensional
      column-major flow plus a scroll container plus an arrow control replaces
      the wrap entirely.
      **Sizing the problem honestly:** 13 categories is the ceiling, pills appear
      only for categories that HAVE events, and the observed state today is two
      rows. So the worst case is three rows and the current case is already at
      the proposed cap — this buys headroom for a denser feed, not relief from a
      present defect. That is exactly why it sits behind the rest of the arc.

> **Arc D — the date window — shipped 2026-09-17.** Three items below: the
> shipped entry, a verification gap that shares a cause with a blocker for the
> next arc, and a question that was parked and is now answered.

- [x] **Explore date range picker — DONE 2026-09-17, `f204f32`.** UI only;
      `components/DateControl.tsx`, `(tabs)/index.tsx`; no SQL, no migration,
      `pickers.tsx` and `ExploreSearch.tsx` untouched. Rulings in SPARKED_STATE
      "EXPLORE DATE WINDOW (LOCKED 2026-09-17)"; measurements in
      `docs/ACCESSIBILITY.md` Entry 8. The detail lives there, not here.
- [ ] **TWO THINGS WITH ONE CAUSE: Arc D's verification gap, and the blocker it
      exposed for Arc E.**
      **THE GAP.** Explore's empty-state cells B and D, the non-empty status
      strings (`Showing 5 · Oct 2–6`, `Showing 2 of 5 · …`), and the 390 fold
      number were driven against an in-page `window.fetch` stub returning the
      11 real past rows re-dated forward — NOT against the database. Cells A
      and C are the only ones Arc D produced from live data. The component ran
      unmodified and the stub was removed by reload, but a stub is a stub. Full
      disclosure in Entry 8's "What this entry does NOT establish".
      **THE CAUSE, WHICH IS THE BLOCKER: THE DEV DATABASE HAS NO FUTURE
      EVENTS.** The RPC was probed directly on 2026-09-17 through the page's
      own anon headers: **11 rows in the past 120 days, 0 rows in the next 200
      days, both at 100 mi.** Every seeded fixture has aged out. So the live
      Explore feed is EMPTY for anyone testing today, under the default window
      and under any pickable one — past dates are unselectable by ruling.
      **CONSEQUENCE FOR ARC E, STATED PLAINLY:** Timeline orders by `starts_at
      ASC` and today has nothing to order. **A future-dated fixture reseed is a
      PREREQUISITE for Arc E, not a nice-to-have** — a surface whose whole
      point is ordering cannot be verified against an empty set, and "it
      compiles" is not a verification of a sort.
      **THE CHEAP PATH IS RE-DATING, NOT INSERTING.** See CURBSIDE FIXTURES
      under STANDING PROCEDURES: shifting an existing event's DATES consumes no
      credit, because `consume_curbside_credit`'s idempotency guard
      short-circuits the UPDATE. Move existing fixtures forward; do not insert
      new posts or touch the ledger. That procedure is the authority — this
      item points at it and does not restate it.
      **ADDED 2026-11-03: the reseed also seeds organizer socials** (on the
      fixture workspaces, never on events). *Why:* the public profile's
      website/social buttons have no fixture data to render against.
- [x] **The header-budget question at 390 wide — CLOSED, ANSWERED, NOT
      PARKED.** Arc D's brief parked "does DateControl push the first card
      below the fold at 390w" because no seeded event could populate a card.
      With the stub rows above, cards existed and it was measured at 390×844:
      **DateControl is 44px tall on ONE line; the first card lands at top 514 /
      bottom 613 — 231px above the fold — with a 7-pill row above it.** The
      stub does not filter by radius, so its pill row is WIDER than the live
      feed would give at 25 mi; the number is conservative in the safe
      direction. **The same-line fallback is dead on its own measurement:**
      `Sahuarita, AZ · within 25 mi · Now through Tomorrow` wraps at 390 and
      recovers nothing. Own-line stays. A device pass owns the FEEL; the
      geometry is settled.

> **Arc F — Explore orders by start time — shipped 2026-09-17 (`236bc09`).**
> Rulings under WHAT SPARKED IS in SPARKED_STATE; measurements in Entry 9.
> Two items it left behind, one an unknown and one a fixture fact.

- [ ] **THE INLINE RADIUS INPUT DID NOT COMMIT UNDER SYNTHETIC INPUT — CAUSE
      UNKNOWN, STAKES ASYMMETRIC.** During Arc F's device pass the radius
      `TextInput` in `components/LocationControl.tsx` did not commit: a
      synthetic `input` event plus `blur()`, and then the pane's `form_input`
      plus a Return keypress, both left the field open with `sparked.origin.v1`
      still reading 25. The pass worked around it by writing that key directly
      and reloading (Entry 9 records this).
      **MOST LIKELY A CDP HARNESS ARTIFACT.** `onBlur` is unreliable under
      synthetic input, and the pass itself diagnosed the blank "within · mi"
      as the still-open TextInput rather than a state bug — the region text
      went back to `within 100 mi` the moment the stored value changed.
      **BUT IT IS UNVERIFIED EITHER WAY, and the two outcomes are not equal.**
      LocationControl commits the radius on `onBlur` and `onSubmitEditing` and
      on nothing else. If blur genuinely fails to fire on some real platform,
      a SHIPPED control silently does not commit and the user's radius change
      is lost with no error — the silently-wrong class this project keeps
      finding. docs/ACCESSIBILITY.md Entry 3 verified this control by hand in
      Stage 2a, so a real failure would be a REGRESSION, not an original
      defect.
      **WHAT CLOSES IT, exactly:** on a real browser or device, at Explore,
      tap the radius number, type a new value, TAP AWAY (real blur) — confirm
      the header reads the new value and `sparked.origin.v1` holds it. Then
      tap it again, type another value, PRESS ENTER (real submit) — confirm
      the same. Two paths, two minutes, next time anyone is at that screen
      for any reason. Record the result on this item either way.
- [x] **`33333333-0009` (Phoenix First Friday) IS UNREACHABLE, BY GEOGRAPHY —
      recorded so nobody "fixes" it.** It is 121.8 mi from the Sahuarita
      origin and `MAX_RADIUS` is 100, so it can never render at any radius
      the app permits. **Widening the radius is not a route to it.** That idea
      was raised during Arc F and is dead; this line exists so it is not
      re-raised.
      **CONSEQUENCE FOR THE RESEED'S PASS CONDITION.**
      `scripts/reseed-fixture-dates.sql` phase 3b expects
      `published_non_curbside_future = 6`, and that count INCLUDES 0009. Five
      of the six are reachable from the seeded origin. The count is not wrong
      — it measures the database, not the feed — but it must not be read as
      "six visible events". The script says so beside the expectation.
      **LEFT WHERE IT IS, DELIBERATELY.** A far-away published row is a
      plausible negative control for the radius filter, and it is doing that
      job. Moving it to make some other check pass is the same mistake as
      moving 0003 would have been — see the reseed script's divergence
      section. The same-instant tie Arc F could not render (0006 + 0009 share
      an offset, but 0009 is past the cap) was closed by moving **0005**, not
      0009 — recorded in the reseed script header, 2026-09-18.

## INTERESTS & BLOCKS

- [x] **Persist interests/blocks** to real storage (currently app-state only).
      This is the source of truth the fit-gate + fit-based matching read from.
      **✅ DONE 2026-09-28** — `public.category_preferences` (migration 0034,
      `4a8ec6a`; QA 12/12 + 30/30; post-arc baseline `e2762fe`), provider
      `lib/interests.tsx` (`78a920d`), Settings screen (`400c931`), Explore
      feed + search (`b3a7b1d`). Rulings: SPARKED_STATE AD 7, "AMENDED
      2026-09-23..28".
- [x] **Interest taxonomy = canonical event-category list.** Enforce ONE shared
      vocabulary across onboarding, Settings interests, Create Event categories,
      and Explore filters. Divergence breaks fit-matching.
      **✅ DONE 2026-09-28 for every surface that reads categories** — Settings,
      the Explore filters and search all read `public.categories`, and stances
      key on its ids (FK). **ONE EXCEPTION, not hidden:** `EventStub`'s
      hardcoded `CATEGORY_LABELS` map still labels the card badges — see
      "Retire EventStub's hardcoded category map" below. Onboarding is unbuilt.
- [ ] **Custom interests decision** (PARKED — decide here). Per-user-private
      tags (safe) vs. joining the shared taxonomy (pollutes matching/filtering,
      needs moderation + blocklist). Same concern as Create Event custom
      categories. Not built until decided.
- [ ] **Fit-matching logic.** "Fit" = user interests ∩ event categories. Feeds
      nearby/push relevance. Needs the shared taxonomy above to function.
      **STAYS OPEN (2026-09-28) — moves with Notifications.** Stances are
      stored now; nothing reads "into" yet, by design ("I'm into" never changes
      feed order, AD 7). Its consumer is the Notifications fit-gate.
- [ ] **Blocking a PERSON — PARKED, post-MVP.** Today's blocks are CATEGORY
      blocks: a filter over a taxonomy this user controls. Blocking a person is
      a different kind of thing — a social graph — and it is a whole surface,
      not a toggle: a blocked-users list in Settings, enforcement across the
      feed, event detail AND the organizer profile, and an unblock flow. Every
      one of those is another read path that has to agree with the others, and
      read-path consistency is the thing this project has repeatedly had to
      repair.
      Design it alongside the moderation backend, and **build it only if abuse
      actually materializes.** At launch scale, in one town, with reporting
      already in place, a person-block is speculative infrastructure — and the
      wrong moment to add a fourth axis to event visibility is before there is
      anyone to hide from.
- [ ] **"Edit blocks" closes search before opening Interests (LOW PRIORITY).**
      `ExploreSearch.tsx` calls `onClose()` before navigating, so Back from
      Interests lands on Explore with search closed, not on the search.
      Found in `aaa8bca`. *Why:* the user loses the search they were in.

#### Carried out of the Interests & blocks arc (2026-09-22..28)

- [x] **Screen focus on navigation — CLOSED 2026-10-14, `ac14fac`..`243d146`,
      `docs/ACCESSIBILITY.md` Entry 14.** Hidden screens are `inert`
      ("Outside" 13–39 → 0), `(tabs)` Back follows history, every screen has
      one level-1 heading, and focus follows navigation by the rules locked in
      SPARKED_STATE.md (NAVIGATION & ENGAGEMENT SURFACES → SCREEN FOCUS).
      **Explore card titles not reached by Tab was CAUSED BY the mount
      problem**: the titles were already links (Entry 11); after Event → Back
      the first 21 Tab stops were in hidden screens. Ruling 4 needed no code.
      Found by Jas with NVDA, 2026-09-23.

#### Carried out of the screen-focus arc (2026-09-28..10-14)

- [x] **PER-TAB STACKS arc — CLOSED 2026-10-20, `35db3e9` (prompt 1),
      `8f4ac39` (prompt 2), `8f08034` (prompt 3), `a1500f3` (prompts 5-6).**
      One Stack per tab; Back walks the tab's trail (Event A → Organizer →
      Event B → Back × 3 = Organizer → Event A → Explore). The open question
      was ruled **(b)**: a tab reopens where it was left, re-tapping the
      active tab returns to its main page. Locked in SPARKED_STATE.md → PER-TAB
      STACKS; focus in `docs/ACCESSIBILITY.md` Entry 15.
- [x] **Interests & blocks (and `settings/*`) hide the tab bar — CLOSED
      2026-10-20, `8f08034`.** All five moved into the tab Stacks (Interests
      shared by Me and Explore); URLs unchanged.
- [ ] **EDIT & DRAFTS arc** — editing for upcoming events, plus a "Save draft"
      button beside Back/Continue on the wizard AND Curbside, with drafts
      listed in Workspace. *Why:* a host cannot fix a published event or park
      a half-made one. Collides with: the workspace being created at publish,
      the Curbside quota, no image storage, and draft-row constraints — an SQL
      arc with the full privilege gate.
- [ ] **Saved / Workspace "Past" toggles lack `aria-expanded`.** *Why:* a
      screen reader cannot tell whether the section is open (WCAG 4.1.2).
- [ ] **Explore search scrim takes a Tab stop**
      (`components/ExploreSearch.tsx:692-696` as of `243d146`) — `aria-hidden`
      but RNW still gives the Pressable `tabindex="0"`. *Why:* a focusable
      element hidden from assistive tech, the shape this arc removed elsewhere.
- [x] **CLOSED 2026-11-03 — `5c704d4` + `a032951`.** Checkout opens
      `published` in Me over Me's main page inside the EXISTING `(tabs)` (no
      second navigator; Back → Me's main page; "View your listing" replaces
      it), and a one-time pass means only a just-completed publish shows it —
      Chrome ←/→, reload and cold links go to Me's main page. Measured by
      stand-in repro of checkout's call (no real publish), 2026-11-02/03.
      SPARKED_STATE.md → POLISH BATCH LOCKS. Original item:
      **Back from `published` untested under `backBehavior="history"`.** *Why:*
      reachable only by a real publish, so no run has covered it since
      `9376036`. **Likely also on a duplicate `(tabs)`:** checkout →
      `replace('/published')` is a root-Stack replace with `(tabs)` beneath,
      the shape that mounted a second `(tabs)` navigator in the per-tab
      stacks arc's prompt-1 console probe (2026-10-14, against `d2de327`:
      `replace('/(tabs)/me')` from `settings/*`). Verify in the restructure
      prompt. **CONFIRMED 2026-10-15 (per-tab prompt 2, console probe — K
      row, unchanged): checkout → `published` still mounts a second `(tabs)`,**
      with `published` in Explore's Stack and nothing beneath it; "Back to
      the feed" then leaves `[published, index]` over the old `(tabs)`. Still
      open.
- [ ] **Secondary-button border token fails WCAG 1.4.11:** `borderStrong`
      measured 1.90:1 dark / 1.28:1 light against the page (need 3:1),
      app-wide. *Why:* every secondary button's boundary is below the
      non-text contrast floor.
- [ ] **Wizard step label light-mode contrast 1.85:1** (`brand.brightOrange` on
      `#f4f5f8`). *Why:* the crumb colour it inherited fails 4.5:1 — pair with
      the SubHeader crumb item above.
- [x] **CLOSED 2026-11-13 — verified live.** On an account with an open free
      post, the Curbside form rendered; its Leave control opened LeaveConfirm,
      Tab / Shift+Tab stayed inside, Esc and the backdrop kept editing, and
      focus returned to Leave (`cbf4300` verification); a real test post
      ("Posting Curbside - Test") was published the same day. Original item:
      **Curbside form `FormExitHeader` + `LeaveConfirm` not verified live** —
      the test account is at its Curbside quota, so the form never rendered.
      *Why:* shipped on code inspection only.
      **ADD (2026-11-06):** the form CAN be rendered for UI checks with a
      temporary in-page override of the `curbside_posts_used` reply (used for
      the address arc; the database gate still refuses a real post). **A real
      post needs a second test account with no Curbside post** — and deleting
      a post does NOT refund the quota (the 0018 ledger counts consumption, not
      live rows), so every real test post spends that account's credit for
      100 days.
- [ ] **Chrome ← leaves the create forms without the confirmation.** *Why:*
      half-entered input can still be lost by the browser's own Back
      (no `beforeRemove` interception, by scope).
- [ ] **Event Detail's floating Back / Save chips are LAST in the Tab order**
      though first visually (WCAG 2.4.3). *Why:* a keyboard user meets the
      screen's top-left controls after everything else.
- [x] **Chrome ← back to Explore REMOUNTS Explore — CLOSED 2026-10-20,
      `a1500f3` (web).** Narrower than recorded: only Chrome ← to the
      COLD-LOAD history entry remounted, and it rebuilt the whole tab
      navigator, not just Explore. Cause: that entry held the keyless
      URL-parsed state (`docs/STACK_FACTS.md`, "first history entry").
      Fixed by `ColdEntryHistoryFix` (`app/_layout.tsx`); expo/expo#50317,
      #45588.
- [ ] **`workspace/edit` has no heading** (by ruling) — deferred to the
      SubHeader arc. *Why:* heading navigation finds nothing there; focus
      falls back to the screen container.
- [ ] **Branded focus-ring token.** *Why:* Chrome's default ring is used
      today; `theme.colors.focusRing` exists but only `pickers.tsx` reads it.
- [ ] **`workspace/edit` and checkout hold input but have no leave
      confirmation** — decide whether they get the create-form escape-hatch
      treatment (`FormExitHeader` + `LeaveConfirm`). *Why:* the escape-hatch
      rule is "confirm when there is input to lose", and both have input — a
      profile form and payment details. **Confirmed by Jas (polish close-out,
      2026-11-03): `workspace/edit` discards unsaved input with no warning.**
- [ ] **SubHeader back chip + crumb.** 36×36 back chip with no `role`; the
      `brightOrange` crumb is 1.85:1 in light mode; `components/SubHeader.tsx`
      is shared by 5 screens (as of `243d146`): the create fork, checkout,
      Curbside's quota screen, `workspace/edit`, `settings/interests`. The
      event wizard and the Curbside form left it for `FormExitHeader` in
      `f8ab34c` (previously 6: create ×4, `workspace/edit`,
      `settings/interests`).
      *Why:* below the 44×44 target and unnamed as a control, on every
      sub-screen at once.
      **ADD (2026-11-06): the Curbside upgrade screen's crumb** reads "New
      Curbside post" (`create/curbside.tsx:165`). **Jas's pick: blank** — no
      crumb, matching Event Detail. *Why:* the crumb repeats what the screen
      says; decide it with the rest of SubHeader.
      **Same defect in `SettingsStub`'s own back chip (added 2026-10-20)** —
      the four stub settings screens (Notifications, Privacy, Appearance,
      Help): announced as "clickable", no `role`. Fix with the SubHeader chip.
- [ ] **Category loader has no error signal.** `lib/categories.ts`
      `useCategories` returns `[]` on a failed read, indistinguishable from
      loading, so a consumer waiting on categories shows its placeholder
      forever. *Why:* a failed read should say so, not spin.
- [ ] **Retire EventStub's hardcoded category map** (`CATEGORY_LABELS`,
      `EventStub.tsx:177-191` as of `b3a7b1d`) — read labels from
      `public.categories`. *Why:* it is the second list schema lock 4 forbids;
      a relabel in the table never reaches the cards.
- [ ] **Commit real tests for `lib/eventFilters.ts`'s pure functions.** *Why:*
      the throwaway scripts drifted — `blocks-check.ts` reads 51/55 after two
      strikes removed the API four of its cases test — and it exits 0 on
      failure, so its exit code proves nothing (`check-blocked-copy.ts` does
      exit 1). Uncommitted scripts rot silently; committed tests fail loudly.
- [ ] **Screen-reader pass (none existed in this tracker; this item starts
      it).** First entry: **the reveal toggle is not announced when no filters
      are active** — the status line only changes when filters or a picked
      window are on (`docs/ACCESSIBILITY.md` Entry 13, "Revealing does not
      announce"). Also owed from Entry 13: whether search's panel row
      announces expanded/collapsed, and that the all-blocked sentence is read
      once. *Why:* none of this can be checked without a real screen reader.

#### Carried out of the per-tab stacks arc (2026-10-14..20)

- [x] **POLISH BATCH — CLOSED 2026-11-03.** Commits, in order:
      - `751ebc7` — Interests ✓ / − / ✕ fixed meanings (✓ I'm into,
        − Undecided, ✕ Not for me); each tile shows the two buckets it is NOT
        in; names "Move <Category> to <bucket>".
      - `aaa8bca` — "Edit blocks" opens the Not for me tab (`?tab=blocked`).
      - `066cc59` — tab bar opens each tab's main page (`popToTopOnBlur`,
        supersedes (b)).
      - `93b6936` — Saved's All empty state: "Explore events near you →".
      - `f45c4b0` — Enter activates every `role="link"` Pressable
        (`lib/linkKeyboard.ts`).
      - `e4d8fac` — `inert` only on tab screens (NVDA stale buffer after
        Back).
      - `5c704d4`, `a032951` — `published` opens in Me, once.
      - `7df6164` — 24h+ spans show Starts / Ends lines.
      - `9060ec2` — attendee going counts only at ≥ 10.
      - `0ef0867` — create fork crumb "Create · Choose a type".
      Locks: SPARKED_STATE.md → PER-TAB STACKS, SCREEN FOCUS, POLISH BATCH
      LOCKS; evidence: `docs/ACCESSIBILITY.md` Entries 12, 15, 16.
- [ ] **Me tab link depends on `(me)/me.tsx` sorting FIRST in its group** —
      don't add a file directly in `(me)/` that sorts ahead of it. *Why:* the
      tab's href falls back to the group's first screen by file order
      (`docs/STACK_FACTS.md`; documented in `(me)/_layout.tsx`).
- [ ] **Dead links persist in a tab's trail under (b)** — a not-found event
      opened from Saved stays in Saved's trail after "Back to Explore".
      *Why:* reopening Saved shows the dead page again.
      **Likely obsolete under `popToTopOnBlur` (`066cc59`), unverified.**
      Close it on the next sighting or non-sighting.
- [ ] **expo-router upgrade procedure:** re-run the cold-entry ← probe
      (cold `/` → navigate → Chrome ← to the first entry: route keys and DOM
      nodes unchanged), then bump the 57.0.x pin in `ColdEntryHistoryFix`.
      *Why:* the dev-only version warning stands in for a direct check of the
      history entry, which would mean reading expo-router internals.
- [x] **Intermittent NVDA Enter failure — CLOSED 2026-11-03, resolved by the
      inert fix `e4d8fac`** (verified by Jas with NVDA, reported 2026-11-03:
      Enter worked 3× on the organizer link without a refresh, from 3
      different feed cards, and after a tab switch; heading navigation never
      reached the hidden screen). Enter on
      an Explore card title (and once a Me settings row) did nothing in some
      sessions with a freshly started NVDA; NVDA's browse buffer going stale
      after a Stack pop flipped `inert` matches it. `docs/ACCESSIBILITY.md`
      Entries 15 and 16.

#### Carried out of the polish batch (2026-10-28..11-03)

- [ ] **NVDA after navigation — watch item.** NVDA once ignored Enter on an
      event's Back after a tab switch, and sometimes needs a refresh after
      navigating; not reproducible. If it recurs: note the steps, press
      Insert+F5, retry. *Why:* the stale-buffer fix (`e4d8fac`) may not cover
      every path, and one more data point decides whether it is a second
      cause.
- [ ] **NVDA checks still owed (Jas, human pass).** Test in browse mode with
      the Down arrow — Tab alone skips non-focusable text (`docs/ACCESSIBILITY.md`
      Entry 24).
      1. **Entry 17 — AddressConfirm's Find result announcement** in both create
         flows. *Why:* the announcement was built and DOM-checked, never heard.
      2. **Event Detail HOURS while an event is running — does NVDA read the
         "Today" pill on today's row?** Added 2026-12-10. *Why:* 4a's NVDA pass
         read the section correctly, but "Today" only renders while today is
         inside the event's span.
- [ ] **Hoist the duplicated `onPress` at the 4 Polish 4 sites into named
      handlers** the next time each is touched: `EventDetailView.tsx`
      (organizer row), `(me)/workspace.tsx` ("View public profile"),
      `(saved)/saved.tsx` (empty-state link), `organizer/[id].tsx` ("Edit
      public profile") — each repeats the same inline lambda in `onPress` and
      `enterActivates(...)`. *Why:* two copies of one action can drift.
- [ ] **FUTURE: in-app links as real `<a href>`** (expo-router `Link asChild`).
      *Why:* a real anchor gets Enter, middle-click and "open in new tab" from
      the browser, and would retire `enterActivates` at those sites.
- [ ] **Attendee compact cards say "N RSVPs"; use "going".** `EventStub`'s
      compact consumer line (Saved, Organizer) reads "12 RSVPs" where the photo
      card and Event Detail say "12 going". *Why:* one attendee concept, two
      words for it.

---

## CREATE EVENT (carried from prior Bucket 3 + this session)

> **ARC COMPLETE 2026-07-23.** Fork, Curbside + quota (0008/0009), the 5-step
> wizard, tier/band pricing, server-priced fees (0010–0012), mock checkout,
> publish, and the Plus site map + vendor pins + directory (0013) are all
> built and walked. Full inventory + the locks made along the way live in
> SPARKED_STATE "CREATE EVENT — ARC COMPLETE". The unchecked items below are
> what remains in this area — none of them block the arc.

- [x] **Date range editable** — DONE. Two independently-controlled Start/End
      `DateField`s in the wizard's When/Where step: Start bumps End when it
      passes it, End takes `min=Start` so earlier days render disabled. Closes
      the control that failed 3× in Design.
- [ ] **`FieldShell`'s EYEBROW IS A LIVE 1.4.3 FAILURE — ITS OWN ARC, WITH
      `defaultOpen` BUNDLED IN.** Found 2026-09-17 while Arc D consumed
      `DateField` on Explore.
      **THE NUMBER: 2.74:1.** The `FROM` / `THROUGH` eyebrow — `textFaint` at
      **9px** — measured on the chip surface (`iconChipBg` over a card). 9px is
      not large text, so the bar is **4.5:1**, not 3:1. It fails by nearly half.
      Measured off the painted element and composited to the first opaque
      ancestor; the figure and method are in `docs/ACCESSIBILITY.md` Entry 8 —
      read it there, do not re-derive it.
      **BLAST RADIUS: THREE SCREENS.** The shell lives in
      `components/pickers.tsx`, so it renders on the new Explore date panel,
      the paid wizard's When/Where step, and Curbside. **Measured on Explore
      only; COMPUTED, not measured, on the other two** — both are behind auth.
      What is OWED is those two remaining measurements, not a re-measure of
      Explore; if either sits on a different surface the number moves.
      **SAME SHAPE AS `Pill.tsx` RULING A**, and the same rule applies: a
      shared component with a three-screen blast radius is a stop-and-ask and
      its own arc, never a patch inside another arc's scope. The remedy
      candidates — lift the eyebrow to `textMuted` or `text`, or make it
      decorative and rely on the `aria-label` the shell already carries
      (`From, Sep 17, 2026`) — each change what the wizard and Curbside look
      like, and that is the ruling to make, not the fix to slip in.
      **BUNDLE `defaultOpen` INTO THE SAME ARC.** Consuming `DateField` as-is
      costs Explore a second tap: the segment opens the panel, then the shell
      must be tapped to open the grid. A `defaultOpen` prop on `DateField`
      removes it. Same file, same arc — shipping the contrast fix alone means
      opening `pickers.tsx` twice, and Entry 5's three ruled-not-fixed target
      failures (chevrons 24×26, day cells 77×30, AM/PM 37×21) are in the same
      file and can be decided in the same pass.
      ~~**ADD (2026-11-04): the TimeField AM/PM toggle runs 56px past the right
      edge at 390px** (its row's `right` measured 446 against a 390 viewport,
      wizard "When & Where"). Pre-existing, found while verifying the address
      arc, not touched. *Why:* clipped controls on the narrowest phones — same
      file, same arc.~~ **CLOSED 2026-12-10 — fixed in stage 3 (`76d1dcd`):**
      `minWidth: 0` on the TimeField input, which on web kept its default width
      and pushed AM/PM off-screen. The rest of this item stays open.
      **THIS ITEM EXISTS BECAUSE THE FENCE HELD.** Arc D's brief said: if
      `pickers.tsx` needs a change, stop and report instead of editing it. The
      build measured, reported, and did not edit. That is the item, not a gap.
- [ ] **Real image uploads** — cover, gallery, vendor logos (Supabase Storage).
      **Designs `event_photos` here, against real storage** (SCHEMA_PLAN §6.1,
      deliberately deferred at the 0013 site-map/vendors session): `kind` in
      ('gallery','site_map'), the Plus-only site-map insert trigger, and the
      storage buckets all land with actual uploads rather than as a placeholder
      row. Two loose ends to reconnect when it does: (1) the site-map IMAGE
      becomes a real `event_photos(kind='site_map')` row — the consumer section,
      currently gated on `tier=plus AND >=1 vendor`, can then also show a map
      with zero vendors; (2) `event_vendors.logo_path` (nullable placeholder in
      0013) starts carrying a real storage path for vendor logos. So the two
      stages find each other — this item OWNS `event_photos`; 0013 owns vendors.
      - **REQUIREMENT (2026-09-22): split the site-map gate.** Today ONE gate
        controls both the map surface and the vendor directory
        (`components/EventDetailView.tsx:504` — Plus AND `>= 1 vendor`, ruling
        2026-07-23). When a site-map image is representable: map surface only
        if an image exists, directory only if vendors exist, heading adapts.
        A Plus host who uploads no map sees no map surface — not an empty one.
        Source: SPARKED_STATE "Site map & vendors + create-flow chrome".
- [ ] **Entry-fee display: RESOLVED — ALL-TIER.** Any tier with paid entry on
      shows the fee. The prototype's `isPlus` gate is a known frozen-reference
      bug (`design-reference/ui_kits/mobile-app/AppScreens.jsx:404, :1009`) —
      production ignores it.
- [ ] **Share button** (device share sheet).
- [ ] **Gallery swipe + social links rendering** on Review.
- [x] **Published events appear in Workspace — DONE 2026-07-30.** The stub is
      replaced by the real host screen: stats tiles, "+ New event", the
      workspace's PUBLISHED listings (ended ones collapsed into "Past · N"
      through the newly shared `hasEnded()` util), per-event RSVP + Save chips
      (zero-suppressed, via `workspace_event_stats` in **0017** — saves are
      own-rows RLS so the count has to be a server read), an owner-only
      destructive delete, and the dormant multi-workspace picker.
      Listings need no read RPC — member RLS + 0011's column grants already
      cover them.
      **Still open, deliberately out of that scope:** drafts /
      `pending_payment` never appear on this screen; event editing and
      cancellation; the Organizer Profile EDITOR; stats drill-downs. (The
      public Organizer Profile itself shipped 2026-08-02, and Workspace now
      carries a "View public profile" row to it.)
- [x] **Workspace read path + stats RPC — DONE (0015, 2026-07-23).**
      Member-scoped `workspace_stats` (4 computed numbers,
      `app`-definer/`public`-invoker), `workspaces.created_by` column-privacy
      lockdown (closed an organizer→auth-user-id leak on the public Organizer
      Profile grant), `saves(event_id)` index. Consumed by `useMyWorkspace()` /
      `useWorkspaceStats()`.
- [x] **Workspace creation moved to PUBLISH time — DONE 2026-07-29.**
      No longer created on create-flow entry. Curbside creates inside `post()`;
      the paid wizard creates at the top of `toCheckout()` (the Review CTA
      "Continue to payment"). The Me hub invitation now navigates only — it
      previously created a workspace and threw the id away, so tap-and-abandon
      users became hosts with an empty 0/0 card.
- [ ] **Paid wizard writes the event row at the REVIEW CTA, not at checkout
      success** — `status='pending_payment'`, before the checkout screen
      renders; checkout only calls `publish_paid_event` on the existing row.
      `workspace_id` is immutable after insert (0011 withholds it from the
      UPDATE grant), so that insert is the last moment a workspace can be
      created. **Consequence:** abandoning AT checkout still leaves a host with
      an empty 0/0 card (`workspace_stats` counts only `published`).
      **Known possible rework if checkout abandonment materializes:** defer the
      draft insert until after payment — checkout would take the whole draft
      instead of an `eventId`, and `publish_paid_event`'s contract (takes an
      existing event id) would need reworking. Not worth doing on speculation.
- [ ] **Real Stripe checkout** — replace the mock Apple Pay / Google Pay / Link
      / Card screen. Payment marks in prototype are hand-drawn approximations;
      production uses real SDK-rendered buttons under brand guidelines.
      **Two decisions added 2026-11-23 (account deletion arc):** (a) decide
      delete-vs-refund for paid events — account deletion hard-deletes owned
      events, which must be squared with the 72-hour refund rule once money is
      real; (b) **keep financial records after account deletion** (charges,
      refunds, payouts) — the cascade must not take them. *Why:* 0037 and
      `delete_workspace` (0017) both note that settled payments should block or
      soft-delete rather than cascade; at MVP there are no financial rows.
      **Two requirements added 2026-11-03 (polish batch):**
      - **The server must refuse to publish an already-published event.**
        *Why:* Chrome → can reach stale wizard / checkout pages after a
        publish (measured with the `a032951` repro); a resubmitted checkout
        must not charge twice.
      - **Stale wizard / checkout history entries** stay reachable by Chrome →
        until then. *Why:* the one-time pass protects only the success screen.
- [ ] **Vendor/category type plurality collapsing — revisit with real host
      feedback.** Custom types now title-case on save and dedupe
      case-insensitively against the seed list + types already on the event, so
      "drink" reuses an existing "Drink". Plurality is deliberately NOT
      handled: "Drink" and "Drinks" remain two entries. Collapsing them needs a
      stemming rule, and a wrong one is worse than none ("Crafts"→"Craft" reads
      fine, but naive stemming mangles real words) — so wait for evidence that
      hosts actually create the duplicate pairs before picking a rule.
- [x] **Entry fork keeps the tab bar; the forms hide it — DONE 2026-08-02.**
      `create/index.tsx` moved to `(tabs)/create.tsx` with `href: null`, the same
      treatment as `published.tsx` and `workspace.tsx`. `(tabs)` is a route
      group, so the URL stays `/create` and all three callers were untouched.
      The rule held as written — chrome-less **once there is input to lose** —
      so the Curbside form, every wizard step and checkout stay in the root
      Stack and stay chrome-less.
      Two things the move surfaced, worth remembering for the next one: the root
      Stack's stale `create/index` declaration had to be removed (the identical
      omission during the `workspace.tsx` move produced a loud
      `No route named "workspace"` warning), and `SubHeader` — a shared
      component that lived as a named export of the fork's route file — broke all
      three wizard screens, so it was extracted to `components/SubHeader.tsx`.
      **A shared component living in a route file only works while every
      consumer sits in the same directory.**
- [x] **CHROME RULE AMENDED — public DESTINATION screens keep the tab bar too
      (2026-08-02).** `event/[id]` and `organizer/[id]` moved into `(tabs)` with
      `href: null`. This resolves the cold-arrival dead end that was parked when
      the fork ruling landed.
      **The rule is about unsaved INPUT, not depth.** Both are public content
      and backlink/share targets, so a first-time visitor can arrive with no
      history behind them; without the bar their only control was a Back button
      pointing nowhere. Nothing on either screen can be lost by leaving.
      **Unchanged: the create flow stays chrome-less** — Curbside form, every
      wizard step, checkout. Those hold input, and a stray tab tap losing a
      half-filled event is worse than one extra back-tap.
      Registration note that settles an earlier open question: **a nested
      dynamic route needs no `_layout.tsx` and no workaround.** A directory
      without a layout file is flattened into its parent navigator and addressed
      by slashed name — `<Tabs.Screen name="event/[id]" />` — exactly as the
      root Stack had always declared it, alongside nine other slashed routes.
      The mechanism is navigator-agnostic. Both stale root Stack declarations
      were removed; leaving them reproduced the same `No route named X` warning
      the workspace move hit, for both routes.
- [x] **Back-button alignment across the two public screens — DONE 2026-08-02.**
      Organizer Profile's chip moved to Event Detail's geometry (40×40 r12, top
      12, inset 20 inside an alignSelf-centred 640 container). Event Detail's
      could not move — it floats over the photo hero, paired with the Save chip.
      **Matching the inset alone was not enough**: measured on desktop the two
      still sat 320px apart (left 20 vs left 340), because Event Detail's header
      is centred in a 640 column and Organizer's was full-width. Aligned only on
      phones is not aligned. Chip STYLE stays different on purpose — Event
      Detail's is translucent dark for legibility over a photograph, which would
      be a dark blob on a plain background.
- [x] **Wizard exit affordance — CLOSED 2026-10-14, `f8ab34c` + `b917475`.**
      The event wizard and Curbside form carry a "Leave" escape hatch
      (`FormExitHeader`), and leaving with input confirms (`LeaveConfirm`);
      the footer Cancel on Basics confirms too. Checkout keeps SubHeader by
      ruling (nothing to lose). Open edges are carried in the screen-focus
      arc list (Chrome ← bypasses the confirm; Curbside not verified live).
      Original item: persistent X/close on all wizard + checkout
      steps with a discard-draft confirmation. Pairs with the in-tabs success
      screen restructure (round-2 walk): the create flow is a focused,
      chrome-less stack, so leaving it mid-way currently relies on Back/Cancel
      only — a clear, always-present exit (that warns before dropping an
      unsaved draft) closes the loop the success-screen redirect opened.

---

## PRICING & CURBSIDE (strategy RESOLVED in Design — see SPARKED_STATE.md; wiring below)

- [x] Canonical `PRICING_TIERS`, per-day killed, prices locked (Curbside free /
      Standard 5-12-20 / Plus 15-29-49), socials moved to Standard. DONE in prototype.
- [x] **Curbside quota — DONE (0008), RULES CHANGED 2026-07-29 (0016).**
      Now **1 free post per rolling 100-day window, spanning up to 3
      consecutive days** (was 3 single-day posts). The rolling window is
      computed on demand, never a stored integer. **What it counts was
      repointed 2026-07-30 (0018)** from live `events` rows keyed by workspace
      to an immutable user-keyed consumption ledger — see the Data Lifecycle
      section. Two triggers: consume on AFTER INSERT **OR UPDATE** (0018 — the
      `OR UPDATE` closes draft-promotion), span on BEFORE INSERT **OR UPDATE**
      (`starts_at`/`ends_at` are in 0011's UPDATE grant, so insert-only was
      bypassable). At quota the mini form renders the
      CONVERSION screen ("You've used your free post — Standard is $5"), an
      invitation, not an error. 6/6 behavioral PASS.
      **Accepted:** the span cap is a 72-HOUR duration, not a calendar-day
      count — a trigger has no client tz. A hand-crafted request could touch 4
      calendar days under 72h; the mini form cannot. Fix if it matters: pass tz
      through the insert path.
- [ ] **Curbside category enforcement server-side** — auto-tag on free posts,
      reject Curbside on paid events (prototype only hides the picker options).
- [ ] **Refund enforcement** off the event's `starts_at`: 100% at 72+ hrs, 50%
      under 72, none same-day. Note: Stripe keeps its processing fee on refunds.
- [ ] **Cancellation flow:** greyed "Cancelled" card state, advance cancellations
      drop from feed by event day, same-day stays visible greyed; PUSH/EMAIL
      notification to bookmarked/RSVP'd users on cancel.

---

## PRE-LAUNCH COMPLIANCE GATE (data-lifecycle promises we have not kept yet)

> Everything here is a promise the product or the schema already makes and the
> implementation does not yet honor. Each one is individually small; together
> they are the difference between a defensible retention story and a stated
> policy that is simply untrue. **None of it blocks development — all of it
> blocks real signups.**

- [ ] **DELETE THE `Sabino Canyon Night Hike` FIXTURE ROW before any demo or any
      real user.** Inserted by hand on 2026-08-25 to verify Explore search's
      overflow band (`scripts/seed-overflow-fixture.sql`), **deliberately
      retained** by ruling because it is the only published event in the
      25 → 37.5 mi band and deleting it makes that band unverifiable again.
      **It is `status = 'published'`, not a draft and not soft-deleted, so it is
      a live listing**: it will appear in the feed, in search, and on the
      Organizer Profile of whichever workspace it was attached to, for **anyone
      whose origin is within radius of 32.4087, -110.9556645** — that is the
      Tucson area, and it is reachable from a Sahuarita or Tucson origin at
      default radius. A fake yard-sale-adjacent listing in a stranger's feed is
      the kind of thing that is only funny until it isn't.
      **Not a production risk by the current strategy** — prod is a NEW EMPTY
      project built from `supabase/migrations/` with no data crossing over (see
      LAUNCH INFRASTRUCTURE), and this row is data, not schema. **The live risk
      is a demo, a screenshot, or a test account pointed at dev**, which is
      where every walkthrough currently happens.
      Removal is the commented-out hard delete at the end of
      `scripts/seed-overflow-fixture.sql`; `event_categories` cascades with it.
      **Before deleting, read the "still owed" note in that same file** — the
      both-populated divider case is still unverified and wants a SECOND fixture
      row inside the radius, so the likely sequence is add-one-more, verify,
      then delete both.

- [ ] **Pre-launch test-data cleanup — one pass, before launch (added
      2026-12-10).** QA events now stay in dev until launch and are rolled
      forward, not deleted per arc (SPARKED_STATE.md → QA TEST DATA). That
      leaves one cleanup owed: the QA-address events, **including the 12 old
      events `scripts/qa-roll-forward.sql` skipped** (Jas's count; the script
      skips cancelled, soft-deleted, and non-draft Curbside posts with no
      quota-ledger row), plus the Sabino fixture above. *Why:* dev is where
      demos and screenshots happen; prod starts empty either way (LAUNCH
      INFRASTRUCTURE).

- [ ] **BLOCKER — 90-day hard-purge job is UNBUILT.** AD 8 states a 90-day
      retention window on soft-deleted events, and nothing enforces it: today
      `deleted_at` rows live forever. **A stated retention window that isn't
      enforced is worse than none** — it is a claim we would have to defend
      without evidence, and it converts an honest "we keep this indefinitely for
      dispute resolution" into a false statement. Either build the job or change
      the stated window; do not ship the gap. Needs a scheduler decision
      (pg_cron vs. an edge function on a timer) and an explicit rule that the
      purge **must not** take the quota-ledger rows with it — the FK's
      `on delete set null` is what preserves consumption, and this is the path
      that actually exercises it.
- [ ] **BLOCKER — privacy policy must name what we actually retain.** Four
      things it has to cover, none of which are in any draft yet:
      1. **The Curbside quota ledger as a retained category**, held under
         **legitimate-interest fraud prevention** — that is the lawful basis
         that lets it survive an erasure request, and it only works if it is
         disclosed. Minimal by design (identifier + timestamp, no post content),
         which is what makes the interest proportionate.
      2. **The soft-delete retention window** — that a deleted listing is
         retained for up to 90 days before permanent removal, and why (dispute
         resolution, support recovery, ledger integrity).
      3. **Soft-deleted listings** as a category distinct from live ones: a host
         deleting a listing is not erasure, and the copy in-product must not
         imply it is.
      4. **The attendee-history exception** — that a listing you saved or RSVP'd
         to may remain in your own history after the host withdraws it.
      Goes to the pre-launch legal consult together with the retention windows.
      **ADDED 2026-11-23 (account deletion + export arc):** it must also
      disclose (5) that ledger rows SURVIVE account deletion, anonymised
      (`user_id` NULL); (6) what "Download my data" contains and that it is
      self-serve; (7) that deletion is immediate and hard-deletes owned
      workspaces and their events. Same consult: **check the status of Arizona
      SB 1815** and whether it applies. *Why:* the policy draft promises
      export and deletion in words; both now exist and must be described as
      built.
- [ ] **LAUNCH BLOCKER — Sign in with Apple** (App Store guideline 4.8).
      *Why:* the app offers Google sign-in, so iOS review requires an
      equivalent privacy-preserving login option. Deletion must then also
      revoke the user's Apple tokens through Apple's REST API.
- [ ] **Launch prep + legal consult — hashed-email free-post lock.** Keep a
      hash of the normalised email for 100 days after deletion so delete-and-
      re-sign-up cannot reset the Curbside free post. Extends the
      "Hashed-identifier ledger key" item under CURBSIDE, which this raises
      from low priority to launch prep. *Why:* the Privacy screen made deletion
      self-serve, so the quota-reset door is now one button away.
- [ ] **Edge Function CORS — add the production origin at launch.**
      `supabase/functions/delete-account` allows only `http://localhost:8081`.
      *Why:* the web app's real origin will be refused until it is listed, and
      a wildcard is never acceptable on an endpoint that deletes accounts.
- [ ] **Native share sheet for "Download my data"** (`expo-sharing`), in the
      device pass. The Privacy section is web-only and hidden on native until
      then. *Why:* the export downloads a file through the browser; iOS and
      Android need a share sheet, which needs a new package.
- [ ] **Google re-sign-up quietly creates a NEW account (low priority).**
      After deletion, "Continue with Google" with the same email silently
      makes a fresh empty account (seen 2026-11-12). *Why:* nothing tells the
      user it is a new account; standard Supabase behaviour, so a copy or
      onboarding cue at most.
- [x] **CLOSED 2026-12-10 — daily hours are BUILT.** 0039 (`6edddd0`,
      evidence `a2dad12`: QA suite + pre/post baselines 2026-11-24), stage 3
      create forms (`76d1dcd`), stage 4a display (`7fb6d72`), QA roll-forward
      script (`bc075dc`), stage 4b ordering (`c3f619b`). Rules:
      SPARKED_STATE.md → DAILY HOURS; a11y Entry 24. **Merges two items:**
      "Daily hours arc — PLANNED NEXT" (here: per-day hours for ALL events, e.g.
      a swap meet with shorter Sunday hours — events stored one continuous
      span) and "Daily hours / recurring events" (POST-LAUNCH POLISH: the form
      could imply "nightly" while ONE span was stored; a 30-day market open
      7–10pm read as one continuous event). **Recurring events (a series of
      separate events) are NOT covered** — daily hours are windows inside one
      event.
      Left open, elsewhere: pricing for closed days and past-midnight windows
      (POST-LAUNCH POLISH → Pricing revisit); minimum window length; the Me
      "Next up" re-pick (ME HUB & SAVED); two NVDA checks.
- [ ] **End-to-end test of "transfer ownership first" → the teams arc.** The
      409 refusal is proven in SQL (QA 0037 steps 2f–2j) but never driven
      through the Edge Function and the Privacy dialog. *Why:* no account can
      own a multi-member workspace until the teams arc adds members, so the UI
      path cannot be reached before then. Teams-arc principles: SPARKED_STATE.md
      → Architecture Decision 8.
- [x] **CLOSED 2026-11-23 — "Download my data" (web) and in-app account
      deletion are BUILT.** Export: 0038 (`9825c40`, evidence `d4403d0`) +
      Privacy button (`dd2ed7c`). Deletion (App Store 5.1.1(v)): 0037
      (`5185156`, evidence `665e4e6`) + delete-account Edge Function
      (`2ad6d60`) + Privacy screen (`9d5cbdd`). Rules: SPARKED_STATE.md → DATA
      EXPORT and Architecture Decision 8 → ACCOUNT DELETION. Native share sheet
      for the export is its own item below. Original item:
      **"Download my data" export — UNBUILT.** No self-serve export exists.
      Needs to cover profile, saves, RSVPs, workspaces, events, the quota
      ledger, and category preferences (interests/blocks). Pairs with the erasure path, which IS specced (real cascade) but
      has no UI either.
- [ ] **Re-enable "Confirm email" + real SMTP** — see the detailed item in
      LAUNCH INFRASTRUCTURE below. Listed here too because it is the same gate:
      a signup flow that cannot verify an address is a compliance problem, not
      just a deliverability one.

#### Supply-chain security (added 2026-10-28)

- [x] **Security check 2026-10-28: clean** — no worm indicators (no Bun, no
      planted hooks, no malicious lockfile versions, no secrets in repo or
      history); recorded in the install-hygiene commit
      (`apps/mobile/.npmrc` `ignore-scripts=true`, `engines` / `packageManager`
      pins, `npm ci`).
- [ ] **npm audit: 26 findings** (1 critical `shell-quote`, 13 high), **none
      malware**, mostly the Expo toolchain. Triage with the next Expo SDK
      upgrade — **never `npm audit fix --force`**. *Why:* forced fixes jump
      Expo-pinned majors and break the build; the SDK upgrade moves them
      together.
- [ ] **Pre-launch security audit: add a lockfile-vs-malware-advisory scan and
      a key inventory** (which keys exist, where, who holds them). **Rotate keys
      only after confirming no worm is present.** *Why:* some current npm worms
      wipe the home directory when a stolen token is revoked, so rotation is
      the last step, not the first.
- [ ] **⚠️ VERIFY AT FIRST EAS BUILD: the committed `.npmrc` applies on EAS
      build servers too** — confirm native builds don't need an install
      script. *Why:* `ignore-scripts=true` is verified on web only (lint 63,
      tsc clean, Explore loads, 2026-10-28); a native dependency that relies
      on a postinstall would fail there first.
- [ ] **Supabase CLI v3 upgrade — a deliberate task, later.** The CLI is
      pinned to 2.109.1 at the repo root (`878154b`) after a bare `npx
      supabase` fetched 3.0.0 on 2026-11-04. v3 labels the dev project
      (`kzynvvdggooqgtnprhrm`) "production" and refuses an agent-run
      `db push` without `--yes`. *Why:* a major CLI version applying
      immutable migrations should be adopted on purpose — read its changelog,
      dry-run against dev, then bump the pin — never picked up by `npx`
      mid-arc.

---

## ARC: Privilege hardening (migrations 1-3 — the arc the Curbside anonymity arc waits on)

> **Why this arc exists:** four privilege incidents in this build traced to one
> root cause — a grant written once at object creation and never re-read as the
> features changed around it. All four were found incidentally. The per-arc
> audit gate (CLAUDE.md) is the process fix; these three migrations are the
> backlog that gate surfaced.
>
> **STATUS 2026-08-15: all three migrations are applied, audited and green.**
> The Curbside anonymity arc below, which waited on that, is unblocked. The
> 0023/0024 log backfill remains open under this heading and does not gate it.

- [x] **1 — `0025_grant_hardening_revokes`** (file
      `supabase/migrations/20260810000025_grant_hardening_revokes.sql`, APPLIED
      2026-08-10, audited and committed 2026-08-13). Nine revokes, zero grants.
      Post-arc diff clean — nine deltas, all nine named, zero additions:
      `supabase/audits/baselines/2026-08-13-post-grant-hardening.md`.
- [x] **2 — `0026_default_privilege_revokes`** (file
      `supabase/migrations/20260813000026_default_privilege_revokes.sql`,
      APPLIED 2026-08-13, behaviorally verified and committed 2026-08-15).
      Revokes only, in two parts: PART A stops NEW tables inheriting the
      residue (`alter default privileges for role postgres`), PART B clears
      what the twelve existing tables carry. Post-arc diff clean — section 1
      211 → 115 (−96), section 5 276 → 268 (−8), zero additions, sections
      2/3/4/6/7/8 byte-identical:
      `supabase/audits/baselines/2026-08-13-post-default-privileges.md`.
      Section 9 signed-out + host-side sweep passed 2026-08-15, no behavior
      change. **The source is NOT closed.** "Automatically expose new tables
      and functions" is still ON, a migration cannot turn it off, and while it
      is on this residue can return — PART A is a repair, not a seal, and
      section 5 of the per-arc audit is what catches a reappearance. Turning
      it off stays a FOUNDER-OWNED step. Also still open by design: the
      `supabase_admin` default-privilege entry, which needs membership in that
      role to alter and would fail 42501 from a migration (reasoning in the
      0026 header and the SPARKED_STATE.md entry).
- [x] **3 — `0027_wrapper_search_path_pins`** (file
      `supabase/migrations/20260815000027_wrapper_search_path_pins.sql`,
      APPLIED 2026-08-15, verified and committed the same day). Pinned
      `search_path = public, app` on `public.delete_event`,
      `public.archive_event` and `public.unarchive_event` — the three 0019
      wrappers, and the last three functions in the database whose `config`
      read `(NONE - INHERITS CALLER)`. Bodies reproduced from 0019 verbatim; the
      pin is the only difference. Post-arc diff clean — three `config` cells
      changed, zero rows added or removed, sections 1/2/3/5/6/7/8
      byte-identical: `supabase/audits/baselines/2026-08-15-post-wrapper-search-path.md`.
      **Advisor 6 → 3**, the direct behavioral verification, leaving only the
      two `rls_auto_enable` platform entries and the Pro-gated leaked-password
      protection. **The ACL question came back PRESERVED** — `create or replace`
      kept 0025's PUBLIC revoke on all three, verified in section 4 and in
      `proacl`; no defensive revokes were written into 0027 precisely so the
      diff could answer it. Unlike 0025 and 0026 this one replaced definitions
      rather than only removing privileges, so it got a real host-side pass:
      archive → unarchive → delete, all three working, no behavior change.
- [ ] **Backfill the 0023 and 0024 migration-log entries in SPARKED_STATE.md.**
      Both are APPLIED — 0023 organizer profile read path (2026-08-02), 0024
      update_workspace_profile (2026-08-03) — and neither has a log entry; the
      log jumps 0022 → 0025. Noticed 2026-08-13 while adding the 0025 entry. A
      marker line sits in SPARKED_STATE.md so the gap stays visible in place;
      this is the tracked job to close it. Wants whoever built those two arcs
      rather than a reconstruction from the diffs — the log records INTENT and
      the reasoning behind each ruling, which the SQL does not carry.
- [ ] **PRE-LAUNCH AUDIT: two functions still carry `PUBLIC:EXECUTE` —
      `app.is_member` and `public.event_detail`.** Surfaced 2026-09-17 by the
      0032 post-arc diff, which removed the THIRD such grant (the 3-arg feed
      wrapper) and left these two visible as the only `PUBLIC:EXECUTE` entries
      in Section 4. Pre-existing, identical across every baseline since
      2026-08-10, and not in any arc's delta — which is exactly why they need a
      tracked item: nothing about the per-arc gate will ever surface a grant
      that never changes. Layer 3 of the CLAUDE.md scheme is where they belong.
      **THE LINEAGE IS THE SAME SHAPE 0032 JUST REMOVED.** Both were created
      before 0025 (2026-08-10) made revoke-from-public house practice, and every
      `CREATE OR REPLACE` since has preserved what was minted then:
        * `app.is_member(uuid, text[])` — created 0001 with an explicit grant to
          anon + authenticated and no revoke, so the implicit PUBLIC stayed.
          Called from RLS policies, so the CALLER (anon/authenticated) genuinely
          needs EXECUTE; PUBLIC adds nothing they lack.
        * `public.event_detail(uuid, double precision, double precision)` —
          created 0007, then **DROPPED AND RECREATED by 0023** (`drop function
          if exists` + `create function`, 2026-08-02), which reset the ACL,
          re-minted PUBLIC, and re-granted anon + authenticated without a
          revoke. 0028 converted it to an invoker wrapper via `CREATE OR
          REPLACE` and preserved it. Its definer body `app.event_detail` was
          created by 0028 WITH the revoke and is clean — so the wrapper is
          looser than the body it fronts, the exact asymmetry 7012350 recorded
          for the feed pair.
      **UPDATE 2026-11-04 — the `event_detail` HALF IS CLOSED by 0035
      (`790fa6b`):** its drop + create revoked PUBLIC on both
      `public.event_detail` and `app.event_detail` and re-granted anon +
      authenticated explicitly; the post-arc Section 4 diff shows
      `PUBLIC:EXECUTE` gone. **`app.is_member` REMAINS** — the only
      `PUBLIC:EXECUTE` left, still open here.
      **WHAT PUBLIC BUYS THAT anon + authenticated DO NOT:** every role in the
      cluster, including any created later, executes both. Small today; the
      class is the point, not the exploit. Four privilege incidents in this
      build traced to a grant written once and never re-read.
      **THE FIX IS TWO REVOKES, NOT A DROP.** `revoke execute on function ...
      from public` on each; anon + authenticated keep their explicit grants and
      nothing observable changes — which is also why a behavioral test cannot
      verify it (PUBLIC includes anon, so the signed-out paths work either way).
      Only the catalog can, per qa-0031's 1c/1f pattern. Its own migration, its
      own pre/post audit: expected delta is two `execute_grants` cells changed,
      zero rows added or removed, sections 1/2/3/5/6/7/8 identical — 0027's
      shape. **Not bundled into another arc**, so the diff answers one question.

**Numbering:** 0026 and 0027 are the expected next file numbers. If another
migration lands between, the NAME is the anchor, not the number.

---

## ARC: Curbside anonymity — column-level privacy (COMPLETE for anon, 2026-08-16)

> **The intent this serves:** a Curbside poster who selects "Post without my name"
> must be anonymous to the public **including over the REST API**, remain identified
> in our records for moderation and lawful request, and stay anonymous against
> someone querying PostgREST with the anon key.
>
> **STATUS 2026-08-16: both migrations applied, verified end to end, committed.**
> The intent above is met **against the anon key**. It is NOT met against a
> signed-in caller — see the deferred item at the bottom of this section, which is
> the honest remainder and is tracked rather than closed.
>
> **AMENDED 2026-09-02 — 0029 HAD A SIDE EFFECT NOBODY TESTED. Anon can no
> longer read `public.event_categories` AT ALL.** Found by the 0030 suite, which
> is the first thing ever to read that table as anon. Details in the item
> immediately below; it is a 0029 defect, not a 0030 one, and it does not
> qualify the anonymity claim above — it is collateral, in the opposite
> direction from a leak.

- [x] **ANON CANNOT READ `public.event_categories` — 42501, pre-existing since
      0029 — CLOSED 2026-09-21 BY MIGRATION 0033.** History kept below as
      written; this paragraph is the close.
      **Both halves fixed by the one migration.** `app.is_event_member(uuid,
      text[])`, SECURITY DEFINER, resolves the event's workspace inside its
      own body and delegates to `app.is_member`; `alter policy` on
      `event_categories_select_public` AND `event_vendors_select_public`
      substitutes exactly one call each (`is_member(e.workspace_id, …)` →
      `is_event_member(e.id, …)`), everything else verbatim, no visibility
      semantics changed. The `event_categories` half — this item's original
      subject, open since 2026-09-02, nineteen days before the arc — is fixed
      by the same two statements, not by a follow-up.
      **Evidence:** applied via `npx supabase db push --linked`;
      `scripts/qa-0033-event-member-predicate.sql` Section 1 **12/12**,
      Section 2 **18/18** — 2b/2c anon reads both tables on a published Plus
      event `n=2` (was `ERR 42501`), 2d/2e anon on a draft `n=0` with NO
      ERROR (the member branch evaluated for anon; also the world-readable
      control), 2j/2k the host sees the draft through the helper, 2a proved
      `auth.uid()` resolved first. Post-arc baseline
      `supabase/audits/baselines/2026-09-21-post-event-member-predicate.md`
      diffed against `2026-09-17-post-drop-3arg.md`: Section 4 +1
      (`app.is_event_member`, definer, `search_path=public, app`, `postgres,
      anon, authenticated`, no PUBLIC); Section 8 exactly two `using_md5`
      changes (categories f6ff7b47→a51a4139, vendors 2d84b95f→0c5031e1), 27/29
      policies byte-identical including all six `_members`; Sections 1–3,
      5–7 identical. Full entry in SPARKED_STATE's applied-migrations
      paragraph. Grant surface: one new function, two grants, no PUBLIC.
      **Still open, split out below:** the six `_members` siblings (latent),
      and the fixture that is the only way to SEE vendor pins render.

      **AMENDED 2026-09-21 — THE SAME DEFECT IS LIVE ON `public.event_vendors`,
      AND IT HAS BEEN USER-VISIBLE SINCE 0029 (2026-08-16).** This item was
      written on 2026-09-02 for `event_categories` and said "no app path reads
      it as anon". True of categories; not of vendors. `event_vendors_select_
      public` has the identical shape — `exists (select 1 from public.events e
      where … app.is_member(e.workspace_id, …))` — and `(tabs)/event/[id].tsx`
      reads the table directly on the consumer path. Confirmed 2026-09-21 by
      two discriminating queries as `anon` (`select e.id, e.status,
      e.archived_at from events` succeeds; `select e.workspace_id from events`
      raises 42501): **the Plus tier's vendor pins and site map are invisible
      to every signed-out visitor, and have been for five weeks.** Over the API
      it presents as **401**, not 403 — PostgREST maps `42501` to 401 for an
      unauthenticated request — which is how it was misread as an auth problem
      when Arc G first saw it. Cause, evidence, blast radius and the
      same-table exemption that spares `events_select_public`:
      `docs/STACK_FACTS.md` entries 1 and 8, which supersede the mechanism
      paragraph below where they differ (they do not; the paragraph was right).
      **The fix is migration 0033** (written 2026-09-21 as
      `app.is_event_member`, applied and verified the same day — see the close
      at the top of this item; the rest of this paragraph is the plan as it
      stood before it was written): the definer predicate
      helper described under "THE FIX SHAPE" — e.g.
      `app.event_is_publicly_readable(p_event_id uuid)` — called by BOTH
      `event_categories_select_public` and `event_vendors_select_public`, so
      neither names the revoked column. Granting anon `events.workspace_id` is
      still NOT the fix, for the reason below, and Postgres's own error hint
      (`GRANT SELECT ON public.events TO anon`) proposes a still-wider version
      of the same mistake. **The false comment at `(tabs)/event/[id].tsx:105`**
      ("event_vendors RLS lets anon read rows of any publicly-visible event, so
      no RPC is needed") **goes with 0033**, replaced by one that cites 0033 and
      its verification date, per CLAUDE.md "A comment asserting a privilege
      property cites its evidence". 0033 owes one behavioural check per role
      AND per policy branch — anon storefront, signed-in stranger, signed-in
      member — per the tightened gate.

      **The mechanism.** `event_categories_select_public` is a policy on
      `event_categories` whose body is
      `exists (select 1 from public.events e where …)`. 0021's exemption —
      "an RLS policy expression is evaluated internally and can reference any
      column regardless of what the caller may read" — covers a policy
      referencing columns of **the table the policy is on**. This one reads a
      **different table**, and a cross-table subquery inside a policy is an
      ordinary read, privilege-checked against the caller. Branch 1 passes
      `e.workspace_id` to `app.is_member`, and 0029 revoked exactly that column
      from anon. Every anon read of the table therefore raises
      `42501 permission denied for table events`.

      **Confirmed by discriminating query, not inferred.** As `anon`:
      `select 1 from public.events e where app.is_member(e.workspace_id, array['owner'])`
      → **42501**. The control,
      `select 1 from public.events e where app.curbside_expired(e.tier_id, e.starts_at, e.ends_at)`
      → **success**. So it is `workspace_id`, and 0030's guard is clean —
      `tier_id`, `starts_at` and `ends_at` are all in anon's 0011 grant list.
      A third piece of evidence points the same way: assertion 1a of the 0030
      suite reads `public.events` as anon **through the new guard** and passes,
      which is why "function arguments are privilege-checked differently" is
      ruled out rather than merely doubted.

      **Why it was never caught.** `qa-0028-0029` never touches
      `event_categories` (zero hits), and no app path reads it as anon:
      `saved.tsx` returns early on `if (!userId)`, `workspace.tsx` resolves its
      workspace through `memberships` under `using (user_id = auth.uid())` so
      anon gets none and the read never fires, and the organizer profile goes
      through a `SECURITY DEFINER` RPC that builds its categories internally.

      **NO APP PATH IS NOT UNREACHABLE.** The table is exposed through
      PostgREST, so an anon request to it fails today, and it breaks the moment
      any signed-out surface wants category chips — which the Explore feed's
      cards already show, sourced from the RPC rather than the table only by
      accident of how that read was written.

      **THE FIX SHAPE — and the wrong fix, named so it is not proposed again.**
      **Re-granting `workspace_id` to anon is explicitly wrong: it undoes the
      entire arc above.** The right shape follows `app.has_attendance`: a
      `SECURITY DEFINER` helper taking the **event id** and performing the
      cross-table visibility check as owner, so the caller never reads an
      ungranted column. Note `app.is_member` is *already* definer — the leak is
      that its ARGUMENT is evaluated by the caller, which is the same
      "definer body, invoker argument" seam this arc should now expect to find
      elsewhere.

      **Needs its own pre/post privilege audit and its own suite**, per the
      0020→0021 lesson quoted at the bottom of this section: several read paths
      changed at once, one checked nothing, and the storefront went down for
      anon.

- [ ] **THE SIX `_members` POLICIES ARE ONE REVOKE FROM THE SAME FAILURE —
      KNOWN-LATENT, NOT BROKEN, NOT CHANGED BY 0033.** Recorded 2026-09-21.
      `event_categories_{insert,update,delete}_members` and
      `event_vendors_{insert,update,delete}_members` read `e.workspace_id`
      through the same cross-table subquery, for `authenticated`. They work
      today only because `authenticated` still holds SELECT on that column
      (0029 revoked it from anon alone). The item immediately above this
      section's "The gap" — revoking `workspace_id` from `authenticated` to
      close correlation by account holders — is exactly the revoke that would
      break all six at once, and every audit would read clean while they were
      broken. 0033's header states the ordering: **that revoke lands AFTER
      the six are moved onto `app.is_event_member` (or a sibling helper),
      never before.** The 2026-09-21 post-arc baseline shows all six hashes
      unchanged (Section 8, `8d73d16e` ×3 categories, `41c8ed7d` ×3 vendors),
      which is the state this item guards. Do not fold into 0033; it is the
      authenticated-revoke arc's first step.

- [x] **VENDOR PINS HAVE A SEEDED FIXTURE — two `event_vendors` rows on
      `33333333-0002` (Lakeside Songwriters Night: Plus, published, 1.2 mi).**
      Added to `supabase/seed.sql` 2026-09-21 with fixed ids
      `44444444-0001-…` / `44444444-0002-…`, and inserted into the current
      database by `scripts/seed-vendor-fixture.sql` (hand-run, idempotent,
      `on conflict do nothing`). They survive a `db reset` by construction,
      and `qa-cleanup.sql` cannot reach them: it deletes events by QA address
      prefix and excludes `33333333-%`, and these rows cascade only from their
      seeded parent. **The cleanup hazard this item was written for is gone.**
      **WHY THE ITEM EXISTED, kept as history.** As first written on
      2026-09-21 it said `2adc4e91-3e76-411a-b8f3-37fdc071d947` ("TEST
      EVENT") was the only event with vendor rows and warned a cleanup could
      destroy it. That was half right: it IS the only other event with vendor
      rows, and it was never going to render — it carries
      `deleted_at = 2026-08-15 22:37:55`, soft-deleted, refused by every read
      path for every role, permanently. So from 2026-08-15 the feature had NO
      fixture at all, which is part of why 0029's breakage of the read the next
      day (anon 42501 on `event_vendors`, fixed by 0033) went unnoticed for
      five weeks: nothing in dev could have shown pins even if the read had
      worked. A feature with no fixture is a feature nobody looks at. TEST
      EVENT is left exactly as it is — not undeleted, not touched.
      **What the seeded rows give:** the first VISUAL confirmation path for
      0033 (the suite proved it in SQL only) — signed out, open Lakeside
      Songwriters Night, expect two pins and the directory. No ACCESSIBILITY
      entry covers the site map yet; whatever that first render shows is a
      new finding, not a regression.

- [x] **The gap.** `events.workspace_id` carried an anon SELECT grant, so
      `/rest/v1/events?select=workspace_id,curbside_anonymous` resolved an anonymous
      poster to their workspace, and `workspaces_select_public` (USING true) plus
      anon's SELECT on `workspaces.name` completed the deanonymization. The RPCs mask
      the name and 0023 nulls `workspace_id` in RPC output; **the direct table read was
      the uncovered path.** CLOSED by `0029_revoke_anon_workspace_id`
      (`supabase/migrations/20260816000029_revoke_anon_workspace_id.sql`).
      **It closed more than the flagged case:** the flag was never needed to run the
      attack — grouping any two events by `workspace_id` links them to one poster and
      any non-anonymous one carries the name — so the whole correlation class went
      with it, not just anonymous posts.
- [x] **Required order — NON-NEGOTIABLE.** Convert `public.events_within_radius` and
      `public.event_detail` to the `app`-definer / `public`-invoker convention FIRST,
      verify the signed-out storefront, THEN revoke anon SELECT on
      `events.workspace_id`. Reversed, this reproduces the 0020 → 0021 outage: an RLS
      policy expression needs no caller column privilege, but a SECURITY INVOKER
      function body privilege-checks every column it touches, including ones that
      appear only in a WHERE clause.
      **Followed exactly:** `0028_read_paths_to_definer` applied and verified first,
      `0029` second. **0028 also turned up something the brief had not anticipated** —
      SECURITY DEFINER bypasses RLS, so moving `event_detail`'s body verbatim would
      have un-hidden drafts, `pending_payment` rows and archived events to anyone
      holding an id. `events_select_public`'s three branches are transcribed into the
      body as a result; `events_within_radius` needed no such transcription because
      its own filters are strictly narrower than any policy branch that could admit
      its rows.
- [x] **Mini-form toggle copy ships in THIS arc, not after.** Today "Your post will
      show 'Local host' instead of your name" is display-true and API-false. The
      schema change and the copy must land together or we are making a claim we do not
      back — the same reasoning that removed "verified neighbor."
      **RESOLVED WITH NO COPY CHANGE, and that is the finding.** The copy was always
      accurate about DISPLAY; what was missing sat behind it at the API layer, so
      closing the gap made the existing words true at every layer rather than
      requiring different words. **This item was a sequencing guard — stop a claim
      shipping AHEAD of the fix that backs it — not a rewrite request.** Recorded here
      and in SPARKED_STATE.md so nobody later hunts for a copy change that was never
      needed.
- [ ] **DEFERRED, and the honest remainder of this arc: `authenticated` still holds
      SELECT on `events.workspace_id`.** State it plainly — **an anonymous Curbside
      post is protected against anyone holding the anon key, and remains correlatable
      by anyone holding an account. Accounts are free.** This is a real limit, not a
      closed hole, and it is deliberately not papered over in the 0029 header or the
      state log.
      **Why it was not done in the same arc:** revoking it requires converting every
      host-side read that filters or embeds on that column onto definers FIRST, or
      each one 42501s the moment the grant goes — the 0021 failure, repeated four
      times. The call sites, named so this starts from code rather than a
      re-investigation:
      - `apps/mobile/src/app/(tabs)/saved.tsx:187` — the `workspaces(name)` embed.
        PostgREST resolves the embed through the FK, so the caller needs the column.
      - `apps/mobile/src/app/(tabs)/workspace.tsx:501` — `.eq('workspace_id', …)` on
        the listings read. **A WHERE-clause reference needs SELECT just as much as a
        selected column does**; the column is not in that query's select list at all,
        which is exactly how 0021 hid.
      - the **Me hub** (`me.tsx`) and **checkout** (`create/checkout.tsx`) reads
        alongside them — neither names the column today, both are on the same table
        and want re-checking at conversion time rather than assuming.
      Bundling four conversions into an arc that already carried one is how the 0020
      sequence happened: several read paths changed at once, one of them checked
      nothing, and the storefront went down for anon. **Do this as its own arc, with
      its own pre/post audit.**

---

## LAUNCH INFRASTRUCTURE (new — from the pre-launch gate list)

- [ ] **Report backend.** Report sheet exists in UI (App Store gate); wire a
      reports table + review path + auto-hide threshold decision.
- [ ] **Report reasons — Curbside expansion.** The existing 4-reason sheet
      (Spam / Wrong info / Inappropriate / Other, spec in SPARKED_STATE) gains
      two Curbside-specific options: **"Not as advertised"** and **"No longer
      available."** An ADDITION to the existing design, not a new feature — the
      sheet, the link and the toast all stay as they are. It matters because the
      generic four have nowhere to put the two things that actually go wrong
      with a curbside post: the items were not what the photo showed, or they
      were gone before you arrived. Backend still unbuilt either way, so this
      lands with the report backend above rather than ahead of it.
- [ ] **Notify the poster when their listing is reported — PARKED, needs abuse
      thresholds first.** Superficially kind and genuinely useful: a poster
      whose listing has a wrong address wants to know. But wiring reports
      straight through to poster notifications is an abuse vector in both
      directions — one spiteful stranger can nag a poster repeatedly by
      re-reporting, and a live listing can be pressured off the feed by someone
      who simply does not want it there. Needs **report thresholds, dedup per
      reporter, and rate limits** before any notification fires, which means it
      is a piece of the moderation backend, not a precursor to it. Design the
      two together; do not ship the notification half early.
- [ ] **Email service** (Resend/Postmark or similar): weekly digest, payment
      receipts (Stripe receipts OK if configured — deliberate), auth emails,
      cancellation notices. Pick early — digest is a core retention channel.
- [ ] **PRE-LAUNCH BLOCKER — re-enable "Confirm email" + configure real SMTP.**
      Two halves of one gate, both required before real signups:
      1. **Confirm email is currently OFF** in Supabase Auth (turned off for
         dev convenience so test accounts don't need a round-trip). It must go
         back ON — without it anyone can register an address they don't own.
      2. **The built-in mailer caps at 2 emails/hour** and is explicitly not
         for production. It cannot carry live signups, let alone the weekly
         digest. Custom SMTP (Resend/Postmark, same pick as above) has to be
         configured on the **new PROD project** before the confirm toggle is
         worth flipping — otherwise confirmations silently rate-limit and
         signups appear broken.
      Sequence: pick provider → configure SMTP on prod → enable confirm email →
      verify a real signup round-trip on a release build.
- [ ] **Pricing screen isn't built yet.** BUILD_PLAN stage 5 item 9. When it
      lands, its Curbside description MUST read the new rule — **1 free post
      per rolling 100 days, up to 3 consecutive days** — not the original
      3-single-day copy that still lives in the frozen `design-reference`
      `PRICING_TIERS`. There is no `description` column on `tiers`, so this
      copy has no production home yet and can't drift until it does.
- [ ] **PRICING COUPLING — do not sell Plus before media uploads ship (LOCKED
      2026-09-22).** The Plus tier promises "Interactive site map with vendor
      pins" (`design-reference/ui_kits/mobile-app/AppScreens.jsx:195`). Until
      "Real image uploads" lands, the map image is an ephemeral placeholder and
      that promise cannot be kept. **Plus must not be sold before uploads
      exist, or the Plus copy changes first.** Source: SPARKED_STATE PRICING
      MODEL lock.
- [x] **Lint setup — LANDED 2026-07-30.** `eslint ^9.39.5` +
      `eslint-config-expo ^57.0.0` are declared in `apps/mobile` devDependencies,
      `package-lock.json` is synced, and `eslint.config.js` is committed. The
      2026-07-29 "Cannot find module 'eslint'" failure was the half-finished
      bootstrap, not a broken config — `npx expo lint` runs fine now and
      survives a fresh `npm install`.
- [ ] **Work the lint baseline down: 58 problems (55 errors, 3 warnings).**
      NOT a regression — this is the first time the repo could see its own lint
      output. Standing baseline as of 2026-07-30, by rule:
      **24 `react-hooks/refs`** (reading/writing `Animated.Value` refs during
      render — `EventDetailView` 16, `SiteMap` 4, `EventStub` 4; these are the
      animation paths, so changes here need the human feel-pass, never a
      screenshot check);
      **21 `react/no-unescaped-entities`** (raw apostrophes in JSX copy — the
      codebase does this deliberately and everywhere, so the honest fix is
      probably to disable the rule, not to escape 21 strings);
      **5 `react-hooks/set-state-in-effect`** (the data-fetch hooks in
      `lib/workspace.ts`, `lib/engagement.tsx`, `me.tsx`);
      3 `react-hooks/static-components`, 2 `react-hooks/immutability`,
      2 `react-hooks/exhaustive-deps`.
      Do this as its own pass — mixing it into a feature session would bury
      real changes under formatting churn. **Start by disabling
      `react/no-unescaped-entities`, which is very likely the right call and
      clears 21 of the 55 errors in one line.** The codebase writes raw
      apostrophes deliberately and everywhere; escaping 21 strings to satisfy a
      rule nobody wants makes the copy harder to read for no gain. Re-baseline
      after that and the remaining ~34 become a tractable list.
      Confirmed still accurate 2026-08-02: lint runs, 55 errors, none introduced
      by the 0018–0022 work.
      **BASELINE NOW 64 problems (59 errors, 5 warnings)** — `npx expo lint`,
      2026-09-27, after `b3a7b1d`; unchanged across the Interests & blocks arc
      (64 → 64). The by-rule breakdown above is the 2026-07-30 figure and has
      not been re-counted.
      **BASELINE NOW 63 problems (59 errors, 4 warnings)** — `npx expo lint`,
      2026-10-14, at `243d146`. The one removed finding is a
      `no-unused-expressions` warning in `create/event.tsx` `back()`, whose
      bare ternary became an arrow body in `b917475`. Unchanged through the
      rest of the screen-focus arc.
- [ ] **`useWorkspaceStats` double-fetches on Workspace open.** The hook has its
      own mount effect AND the screen's focus effect calls `refresh`, so opening
      Workspace fires two `workspace_stats` calls back to back. Harmless — it is
      a cheap member-scoped read and the second overwrites identical state — and
      deliberately not fixed inside a feature session, since the hook is shared
      with the Me hub. Collapse it during a cleanup pass: either drop the hook's
      internal effect and let callers own the trigger, or have the focus effect
      skip the first fire.
- [ ] **In-context App Store rating prompt** (OS API, fire at happy moments,
      e.g. after an RSVP). The Settings "Rate Sparked" row was removed on purpose.
- [ ] **Privacy wiring:** Location toggle MIRRORS the OS permission (deep-link to
      system settings when OS says no); analytics opt-in enforced; "Download my
      data" export; "Delete account & data" cascade (MVP: solo workspace + its
      events die with the account).
      **RECENT-LOCATIONS CONTROL — DONE 2026-11-10 (`c28d601`).** Per-place
      removal inline in Explore's picker and on the Privacy screen, plus Clear
      all; sign-out clears the history; the current town never changes. Rules:
      SPARKED_STATE.md → RECENT PLACES (LOCKED 2026-11-10); a11y Entry 18.
      **"DOWNLOAD MY DATA" (web) — DONE 2026-11-23 (`dd2ed7c`, on 0038).
      "DELETE ACCOUNT & DATA" — DONE 2026-11-12 (`9d5cbdd`, on 0037 +
      `2ad6d60`).** Both on the Privacy screen, signed in only.
      **Still OPEN in this item:** the OS location toggle and analytics
      opt-in. ~~"Download my data" export, "Delete account & data".~~ The Privacy screen
      deliberately shows ONLY working controls — none of these appear on it
      as placeholders; each lands there when it is built.
      History of the recent-locations part, kept for the record:
      **Also required, added 2026-08-21 per the
      amended location lock (SPARKED_STATE.md, Refunds & Cancellation section):
      a control to clear the recent-locations history.** History is
      device-local (AsyncStorage, caps at 5 — see GEO/MAPS below) and has no
      other delete path, so this screen is a hard dependency for it, not an
      optional nicety.
      **NO LONGER HYPOTHETICAL AS OF 2026-08-20 — the history is now being
      WRITTEN.** Stage 2a shipped it: `lib/origin.tsx` stores up to 5 confirmed
      places under `sparked.origin.v1` and the Explore control reads them back
      as tap-to-reuse rows. **So there is live user data on the device with no
      user-reachable way to clear it, and that is a gap, not a deferral.** The
      data is low-sensitivity (self-declared towns, device-local, never sent
      anywhere) which is why it was allowed to ship ahead of the control — but
      the ordering is backwards and this item is what corrects it. A comment in
      `components/LocationControl.tsx` points here so nobody adds a delete
      button in the wrong place instead.
      **SHAPE OF THE CONTROL, DECIDED 2026-08-20: PER-ENTRY REMOVAL, NOT ONLY A
      CLEAR-ALL.** A "clear everything" action is not the same feature as
      "remove this one" — the 5-entry cap already ages old rows out on its
      own, so a full clear answers a question nobody asked (the list tidies
      itself) while leaving no way to do the thing a user actually wants:
      drop one specific place they typed by mistake, or don't want sitting in
      history, right now, without losing the other four. Build a swipe-to-
      delete or per-row delete affordance on each history row; a bulk "Clear
      history" action can sit alongside it but must not be the only option.
- [ ] **Real ToS + Privacy Policy documents** (App Store gate — links exist,
      documents don't).
- [ ] **Feedback form backend** (Supabase table).
- [ ] **Light-mode QA sweep** on real devices — token conversion was 3-pass;
      expect stragglers.
      **ADDED 2026-09-28 — `textMuted` is 3.43:1 on the light background, an
      APP-WIDE 1.4.3 failure (needs 4.5:1).** Every muted caption, hint and
      eyebrow in light mode inherits it; Entries 12 and 13 recorded it and
      parked it here rather than fixing one screen at a time. Fix the TOKEN,
      then re-measure.
      **UPDATE 2026-11-23: dialogs fixed, the token still open.** The four
      confirmation dialogs moved their body text to the body colour
      (`dialogBodyColor`, `2fb7b7a`: 3.74:1 → 14.72:1 light / 15.32:1 dark) —
      a per-surface fix. The app-wide `textMuted` token is unchanged and still
      fails in light mode everywhere else. *Why kept open:* the dialog fix
      routed around the token rather than fixing it.
- [ ] **Cold-start empty state — FEED HALF DONE 2026-08-19, FUNNELS HALF
      OPEN.** Deliberately left unticked: this item always covered two
      surfaces and only one shipped.
      **Done — the app feed.** Both "nothing to show you" states landed in one
      arc with one accessibility pass: the cold-start empty feed (plain
      message, one-shot 25→50mi widen, secondary host path) and event
      not-found, which previously spun forever on any id the caller could not
      see. Full record in `docs/ACCESSIBILITY.md` Entry 2, including what was
      NOT verified — the empty feed has still never been seen rendering from a
      genuinely empty result (every check intercepted `fetch`), and the
      archived-event path was never rendered because the test event was
      un-archived first.
      **Open — the funnels.** The landing variants under
      `design-reference/mockups/landings/` have no empty-state handling and
      are not deployed at all (see "Web funnels deploy" above). Nothing in
      this arc touched them.
- [x] **STAGE 2A — Explore typed location + radius — DONE 2026-08-20.**
      The header's "Sahuarita, AZ · within {N} mi" is now two controls, both
      persisted device-locally in `lib/origin.tsx`. `TEST_ORIGIN` and
      `lib/devOrigin.ts` are DELETED — both call sites (Explore feed, Event
      Detail distance) read the live origin, so they still cannot disagree.
      Full accessibility record in `docs/ACCESSIBILITY.md` Entry 3.
      - **Geocode confirmation is enforced HERE, and only here.** A typed place
        resolves to a candidate list the user picks from; nothing becomes the
        origin unconfirmed, including a single confident hit. This does NOT
        close the separate "Geocode confirmation step in both create flows"
        item below — the create flows still trust `geocode()` silently, and
        that is where the 632-mile publish happened.
      - **Radius persistence REVERSES the 1b session-only ruling**, per the
        location lock amended 2026-08-21 (a radius is a declared preference).
        The empty state's one-shot 25→50 widen became a shortcut that doubles
        the current radius, capped at 100 — a fixed 50 target would have
        NARROWED the feed for anyone above it.
      - **STILL OPEN, deliberately: the history has no delete control.** See
        the Privacy screen item above — that screen is a hard dependency.
      - **Nominatim usage-policy gap NOT closed:** the requests still carry no
        `User-Agent` and no `email=` identification, for the place lookup and
        the two create flows alike. `User-Agent` is a forbidden `fetch` header
        on web, so `email=` is the only lever and it was left to the founder
        rather than added silently. Pairs with the paid-geocoder swap below.
- [ ] **STAGE 2A REMAINDER — Onboarding sets the initial value.** Stage 2a
      built the control and seeds it from Sahuarita
      (`SEED_PLACE` in `lib/origin.tsx`, commented as scaffolding). Onboarding
      is the first FLOW that sets the initial value THROUGH that same control,
      so a new user is ASKED rather than finding Arizona pre-filled and having
      to notice it. One control, two callers, in that order.
      **Sequencing, resolved 2026-08-21 — this does not contradict
      SPARKED_STATE's OPEN WORK 1.3 (header controls listed before
      Onboarding):** both are true, in this order. Stage 2a BUILDS the
      typed town/zip + radius control and seeds it from a default
      (`TEST_ORIGIN`/Sahuarita, unchanged) — it does not need Onboarding to
      exist first. Onboarding, later, is the first FLOW that sets the
      initial value THROUGH that same control, rather than a new user
      finding Sahuarita pre-filled and having to notice and change it
      unprompted. One control, two callers, in that order.
- [ ] **Web funnels deploy (Vercel) — launch prep.** The landing variants under
      `design-reference/mockups/landings/` are static HTML and need a real
      host + domain. Blocked on the app-store link, which the CTAs point at,
      so sequence it after store submission is underway.
- [ ] **Pre-launch: full Security Advisor sweep**, resolve or document every
      warning (baseline: 0 errors / 3 accepted, see SCHEMA_PLAN §10.7).
- [ ] **Create the PRODUCTION Supabase project at launch prep — STRATEGY
      DECIDED 2026-07-23.** The current project (`Sparked-App`,
      `kzynvvdggooqgtnprhrm`) is **dev/staging PERMANENTLY** — it keeps the
      seeded demo events, the QA walk-throughs, and every experiment. It never
      becomes production.
      **Production is a NEW, EMPTY project**, stood up at launch prep by
      running `supabase/migrations/` **0001 → N fresh** against it. There is
      **no data migration and no dump/restore**: nothing from dev crosses over,
      so none of the QA cruft, test listings, throwaway accounts, or
      hand-applied drift can land in front of real users. The migration files
      are the contract — if the schema can't be rebuilt from them alone, that's
      the bug to fix before launch, and this is the moment it gets proven.
      At cutover:
      - **App env vars repoint.** `EXPO_PUBLIC_SUPABASE_URL` /
        `EXPO_PUBLIC_SUPABASE_ANON_KEY` swap to the prod project, scoped per
        EAS build profile so dev builds keep pointing at dev. Verify a release
        build actually reads the prod values before shipping.
      - **Auth is reconfigured on prod, not inherited:** Google OAuth client +
        callback, the redirect allowlist, and email confirmations all have to
        be set up again on the new project.
      - **These all attach to the NEW prod project, not this one:** the Pro
        upgrade, custom SMTP (replacing the 2 emails/hr built-in mailer), and
        leaked-password protection (the third accepted advisor warning — see
        below; enabling it there is what returns the baseline to 0 errors /
        2 accepted **on prod**).
      - **Seed data stays dev-only.** `supabase/seed.sql`,
        `scripts/qa-cleanup.sql` and `scripts/qa-roll-forward.sql` must never
        run against prod.
      **CHECKLIST, restated 2026-12-10 (when launch prep starts):** (1) every
      migration applied via the CLI, fresh; (2) the `delete-account` Edge
      Function deployed; (3) auth providers configured (above); (4) the
      production origin added to the Edge Function's CORS list (PRE-LAUNCH
      COMPLIANCE GATE); (5) production keys in the app's env (above).
      Consequence worth stating: until this exists, there is exactly one
      database and every destructive query is one typo from mattering. That's
      acceptable now precisely BECAUSE there are no real users — it stops being
      acceptable the day there are.
- [ ] **Business-email Supabase org — CREATE PROD INSIDE IT** (billing attaches
      to the org, not the project). **Superseded in shape by the dev/prod
      strategy above:** since production is a NEW project, it should simply be
      *created in* the business-email org — no transfer of the existing project
      is needed, and the dev project can stay where it is. Prep: create the
      business-email Supabase account/org anytime; do it before launch prep so
      prod is born in the right org and the Pro upgrade bills correctly.
- [ ] **Google Cloud cleanup:** delete the Firebase browser key +
      firebase-adminsdk service account from `sparked-dedd9` (old-rendition
      residue) — after confirming the old build is fully dead. Store accounts
      (Apple / Google Play) register under the business identity — decide
      business structure before enrollment.
- [x] **Leaked-password protection: DECIDED — deferred to launch prep.**
      Confirmed Pro-gated (2026-07-09: toggle save silently rejected on Free;
      advisor badge stays DISABLED). Documented as the third accepted advisor
      warning. Enable it with the launch-prep Pro upgrade (folds into the
      pre-launch advisor sweep above), restoring baseline to 0 / 2 accepted.
      **Applies to the NEW PROD project** (see the dev/prod strategy above) —
      dev/staging stays on Free and keeps this warning permanently, which is
      fine and expected. "0 / 2 accepted" is a PROD statement.

## ORGANIZER PROFILE (public surface — built 2026-08-02/03)

- [x] **Read path — DONE (migration 0023).** `organizer_profile(workspace_id)`,
      definer body in `app` + thin invoker wrapper, executable by **anon**
      because this is the anonymous-browse backlink target. Returns the
      workspace's public fields as scalars plus `upcoming`/`past` as jsonb
      arrays — a returns-table of events would yield zero rows for an organizer
      with nothing published, leaving the client unable to tell "new organizer"
      from "no such workspace". One row means found; zero means 404.
      **Lifecycle filters are EXPLICIT, not inherited** — the second surface to
      need this, after `events_within_radius` in 0020, and the migration states
      it as a pattern. `events_select_public` is wrong for a public page twice
      over: its member branch would show a host their own archived events on
      their own public page, and its 0022 attendee-history branch would
      resurface an archived event to a visitor who happened to have saved it.
      Also added `workspace_id` to `event_detail` (drop + create — adding an OUT
      column is a return-type change), **nulled for `curbside_anonymous` rows**:
      a masked name beside a usable id is not a mask.
      Suite: `scripts/qa-0023-organizer-profile.sql`.
- [x] **Anonymous Curbside excluded from the profile — DONE (0023), not in the
      brief.** The same bypass running the other way: listing an anonymous post
      under the organizer's name and logo deanonymizes it as completely as
      leaking the id would. 0009 says the row stays "fully attributed to the
      workspace INTERNALLY" — internally being the operative word. Reversing
      this means accepting that "post without my name" does not survive someone
      opening the poster's profile.
- [x] **Public profile screen + both entry points — DONE 2026-08-02.**
      `app/(tabs)/organizer/[id].tsx`: gradient-initials header (logo is a
      placeholder always — `logo_path` has no bucket behind it), bio, location,
      website/socials as secondary outline buttons, upcoming as compact
      EventStubs, past collapsed behind "Past · N". The screen sorts and filters
      NOTHING — 0023 already did it, and re-deriving would be a second copy of a
      rule that must not drift.
      Entry points: the Event Detail organizer block taps through (gated on
      `workspace_id === null`, never on a client-side re-derivation of
      anonymity), and Workspace gained a secondary "View public profile" row.
- [x] **Organizer Profile EDITOR — BUILT (corrected 2026-11-03; this item
      said "not built").** `app/workspace/edit.tsx` (`b7c3813`, migration
      0024 `update_workspace_profile`; inline validation, edit-on-profile and
      social-link test buttons `f0caf6e`) edits **name, bio, location,
      website and socials**, server-capped. Entry: "Edit public profile" ON
      the public profile itself (`organizer/[id].tsx`), not a Workspace row;
      save returns to Workspace, whose "View public profile" row is the
      preview.
- [ ] **Organizer logo upload — NOT BUILT.** The editor shows the
      initials fallback with no edit affordance ("image uploads are coming").
      *Why:* needs Supabase Storage, which does not exist (no bucket, no picker
      dependency, no upload path anywhere in the app).
- [ ] **`events.socials` is an orphan column — drop it or document it.**
      `jsonb not null default '{}'` on `public.events` (core spine), granted
      to anon (select) and authenticated (select/insert/update) in 0011's
      column grants — later baselines not re-checked for this note — and read
      or written by nothing under `apps/mobile/src` (grep, 2026-11-03); socials
      live on the WORKSPACE only (SPARKED_STATE.md → POLISH BATCH LOCKS).
      *Why:* a column nobody uses still sits in the grant surface and invites
      a second source of truth. Dropping it is an SQL arc with the full gate.
- [ ] **Verify the Workspace "View public profile" row against a signed-in
      host.** It typechecks and routes correctly, but every verification pass so
      far has run signed out, so the row itself is unexercised. Part of the
      standing signed-in walk backlog.

---

## GEO / MAPS (carried from prior state doc)

- [x] **Replace hardcoded `mi` distances with PostGIS-computed distance** from
      real user location. All demo distances (Art Walk 1.2mi, etc.) are
      illustrative. Feed = strict in-radius; search = radius-overflow rules.
      **DONE.** `events_within_radius` computes `st_distance(...) / 1609.344`
      and orders by distance only; the feed renders real values (0.4 / 1.2 /
      3.38 mi, verified 2026-08-16 during the 0028 pass). Origin is still the
      dev constant `TEST_ORIGIN` — **real user location is the separate
      "Explore zip/radius inline-edit + onboarding" item below, now split into
      Stage 2a (typed) and Stage 2b (sensed)**, which is what
      replaces it. The hardcoded `mi` field now exists only in the frozen
      reference. Radius-overflow SEARCH rules remain unbuilt.
- [ ] **STAGE 2B (QUEUED) — device locator: expo-location install, permission
      config, reverse geocoding, denied-permission path.** None of this
      exists today — verified in the 2026-08-21 recon: `expo-location` is
      absent from both `package.json` and `node_modules`; no location plugin
      or permission block in `app.json`; no code anywhere has ever called a
      permission-request API; `lib/geocode.ts` is forward-only
      (address → point) with no reverse-geocode function (point → town
      name). Builds on Stage 2a's typed control above, not a replacement for
      it: a user taps a locator affordance, device position is read ONCE,
      resolved to a town name via reverse geocoding, and the coordinate is
      discarded immediately — never written to storage. See the amended
      location lock, SPARKED_STATE.md's Refunds & Cancellation section
      (AMENDED 2026-08-21), for the privacy boundary this must hold to.
      Needs: the `expo-location` install + config, a reverse-geocode call
      (provider TBD — `lib/geocode.ts`'s Nominatim swap-point note applies
      here too), and an explicit denied-permission path — the Privacy
      screen's toggle mirrors OS state (see Privacy wiring above), but this
      is the in-context prompt/fallback for a user tapping the locator with
      permission off.
- [ ] **Geocoder: Nominatim → paid provider at scale.** Curbside address
      geocoding uses OpenStreetMap Nominatim (no key, ~1 req/s usage policy,
      identify via User-Agent) — fine for dev/MVP volume. Swap to a paid
      geocoder (Google/Mapbox) before real traffic; `lib/geocode.ts` is the
      single swap point (updated 2026-11-06: the old `geocode()` helper is
      gone; `geocodeAddresses` and `geocodePlaces` are what swap). **Still
      open with it:** the requests carry no app identification of our own
      (browser fetch cannot set User-Agent), which Nominatim's policy asks for.
      **Also with the swap (added 2026-11-23): typo-tolerant address search.**
      *Why:* Nominatim matches literally, so a small typo returns no candidate;
      paid geocoders fuzzy-match, so do it in the same change rather than
      building tolerance on a provider that is being replaced.
- [x] **CLOSED 2026-11-06 — `3fcb1bc` (event wizard) + `bcdf103` (Curbside),
      on migration 0035 (`790fa6b`).** Both create flows confirm the address
      through `components/AddressConfirm.tsx`: Find → pick a match (full
      address + "N mi from <origin> (your Explore location)"), blocked until
      confirmed, or "Confirm address anyway" → a US town, stored with
      `events.location_approximate = true`. The silent `geocode()` is removed.
      Rules: SPARKED_STATE.md → ADDRESS CONFIRMATION; a11y Entry 17.
      Original item:
      **Geocode confirmation step in both create flows — PRE-LAUNCH.** Show the
      host the RESOLVED location and make them confirm or correct it before
      publish. Today the geocode is silent and trusted: a typo'd or fictional
      address still returns a confident match, and the event publishes pinned
      wherever that landed. Observed 2026-07-21 during Create session-3 QA —
      "123 Rainbow Road" resolved to Colorado and published **632 miles** from
      the intended Sahuarita location, invisible in the feed with no error and
      no clue why. A host would read that as "publishing is broken." Affects
      the paid wizard and the Curbside mini form equally (one shared
      `lib/geocode.ts`). Pairs naturally with the paid-geocoder swap below.
- [x] **CLOSED 2026-11-09 — migration 0036 (`b8c0d89`, evidence `07fd7b0`)
      + cards UI (`da300a3`).** "(approx.)" follows the distance on Explore
      feed and search cards; Saved and organizer-profile cards show no
      distance, so no suffix (Jas's ruling). Rules: SPARKED_STATE.md →
      ADDRESS CONFIRMATION; migration entry 0036. **Note:** Saved now holds
      `authenticated` SELECT on `location_approximate` and reads the flag but
      never displays it — ready if compact cards ever show a distance there.
      Original item:
      **NEXT ARC — "(approx.)" on cards.** A town-pinned event shows its
      distance as exact everywhere but Event Detail. Cards get a muted
      suffix, e.g. "0.0 mi (approx.)". **Three read paths must return the
      flag**, each an SQL change with the full gate:
      `events_within_radius` (the feed AND search), `organizer_profile`, and
      Saved's direct read of `events` — which needs a deliberate SELECT grant
      on `location_approximate` (0035 granted none). *Why:* a "0.0 mi" card
      for an event pinned to a town centre reads as exact, which is the
      precision claim 0035 exists to qualify.
- [ ] **Check-in / geofence (ROADMAP).** On-site check-in / proximity arrival
      confirmation for events. Not MVP — parked as a distinct capability that
      builds on the PostGIS point already stored per event.

---

## DATA LIFECYCLE — soft delete / archive / quota ledger (LOCKED 2026-07-30)

> Rulings live in SPARKED_STATE "Architecture Decision 8" (amended 2026-08-02 by
> the attendee-history rule). **Most of this section is now BUILT** — 0019
> (columns, RPC trio, RLS rewrite), 0020 (read-path repair), 0021 (anon grants),
> 0022 (attendee-history exception). What remains unbuilt is the 90-day purge,
> the hashed-identifier fallback, and Cancel.

- [x] **Soft-delete read-path enforcement — DONE (0019 + 0020 + 0022).** The
      item that made soft delete real. **The docs said eight read paths; the code
      had twelve** — re-enumerating instead of trusting the count was the whole
      job, and three of the extras were the ones that mattered.
      Client table reads: `saved.tsx`, `me.tsx` next-saved preview,
      `workspace.tsx` listings, and **`checkout.tsx`** (missed by the doc list).
      Functions: `public.events_within_radius` (0009 — **INVOKER**, not the
      `app.events_feed` the old list named), `public.event_detail` (0009 —
      INVOKER, and it has NO status filter of its own, so it is the path most
      dependent on the policy), `app.workspace_stats`, `app.workspace_event_stats`,
      and **`app.event_publish_fee_cents` + `app.publish_paid_event`** (both
      missed by the doc list; the second would have published a deleted event).
      Policies: `event_categories_select_public`, `event_vendors_select_public`.
      Organizer Profile was a future path when this was written; it shipped
      2026-08-02 as a THIRTEENTH read path and is covered — see its own item
      below. There is no separate search path (search is client-side over the
      feed).
      **The structural defence was taken**, as this item hoped: the rewritten
      `events_select_public` is the chokepoint, so a NEW direct read or invoker
      function is safe without remembering. Only the four DEFINER functions,
      which bypass RLS, carry hand-written filters — and getting those wrong is
      exactly what 0020 had to repair.
- [x] **Per-event delete / archive / un-archive — DONE (0019, UI + RPCs).**
      Workspace rows carry a `⋯` overflow menu offering Archive (immediate,
      reversible) or Delete (confirm dialog, no undo offered — the recovery
      window is ours, not the host's). Archived events collapse into an
      "Archived · N" section below Past with un-archive on each row; deleted
      events vanish from the host's view entirely. `archived_at` is a TIMESTAMP,
      not a status flag — see AD 8 for the four reasons.
- [x] **Attendee-history exception — DONE (0022).** What already happened stays
      in the attendee's record; what hasn't yet is the host's to withdraw. Third
      branch on `events_select_public` gated on ended + `app.has_attendance`,
      plus a client-side guard that forces any lifecycle-flagged row into Past
      regardless of countdown math (server decides admission, client decides
      section, and the two clocks can disagree). Deleted-ended rows render inert;
      archived rows keep their tap. Full table in AD 8.
      **AMENDED 2026-08-25 — PAID TIERS ONLY. Curbside is carved out, and the
      carve-out is BUILT (migration 0030, 2026-09-02):** an ended Curbside post
      leaves the feed, search, the detail page by direct link AND the attendee's
      Saved → Past, with the host retaining it in Workspace. What ships above
      still describes what 0022 APPLIED and is accurate as history — but for
      `curbside` rows the third branch now REFUSES what it was built to admit.
      Reasoning in AD 8, "Curbside history does not survive."
- [x] **Curbside history does not survive — DONE (migration 0030, 2026-09-02).**
      Five objects, eight call sites, one definition (`app.curbside_expired`);
      branch 1 of both policies untouched, which is what preserves the host's
      Workspace retention. The full privilege gate ran — pre-arc baseline
      (`fd7be58`) → build → suite → post-arc → diff, every delta explained.
      **QA suite 45/45** (`scripts/qa-0030-curbside-history.sql`), built on
      qa-0028-0029's equivalence harness; half of it is negative controls,
      because "hide ended Curbside" is trivially satisfied by hiding everything.
      **Grant delta: one new function and its two grants.** No `public.*` wrapper
      touched, no signature changed, therefore no `notify pgrst`.
      **NO CLIENT FILE CHANGED**, and that is the enforcement rule holding: the
      policy refuses the row before any client query sees it, and the three
      definers carry the same guard — including `ExploreSearch.tsx`'s widened
      overflow read, the second RPC call at a larger radius that would otherwise
      have re-admitted exactly what the feed excluded.
      **VERIFIED AT THE SURFACE 2026-09-02, signed in, not only in the
      database:** `event 0003`'s ledger row was present before the update so
      `consume_curbside_credit`'s idempotency guard short-circuited both UPDATEs
      and no quota was consumed; made live → found in Explore → marked Going →
      confirmed in Saved; shifted to ended → gone from Saved → Past, gone from
      the feed, direct link does not render. **The `rsvps` row still exists** —
      only visibility changed, as designed. `event 0003` is left ENDED, where it
      started.
      Note the trigger is TIME (the event ending), not a host action — a new
      class of visibility change in this schema, and the reason the surface pass
      above mattered more than usual.
      **Arc C PART 1 (date bounds) landed as 0031 on 2026-09-09** and did NOT
      drop-and-recreate: counting the call sites found two still sending three
      arguments, so the 5-argument pair was created ALONGSIDE and the ACL
      question was deferred rather than faced. The client moved in 017c9c5 and
      **0032 (next item) did the drop** — the ACL consequence is recorded there.
      **NAMING, CORRECTED 2026-09-02 — READ THIS BEFORE WRITING 0031's HEADER.**
      The date bounds are **PART 1**; Curbside history (this item, migration
      0030) is **PART 2**, and it was sequenced FIRST because predicate-only
      work is lower risk than a drop-and-recreate. Landing order and part number
      therefore disagree on purpose, which is exactly why the labels got
      inverted in the first place.
      **0030's own header carries the inverted labels at lines 87 and 233
      ("Arc C Part 2 — the date bounds") and CANNOT BE FIXED**: it is applied,
      and CLAUDE.md's immutability rule covers comments. Its line 2, "Migration
      1 of 2 in Arc C", is accurate — that is landing order, not part number.
      **This note is the current one.** Do not let 0031 inherit the error.
- [x] **3-argument feed RPC dropped — DONE (migration 0032, 2026-09-16). Arc C
      closing step.** `public.events_within_radius(3)` and
      `app.events_within_radius(3)` are gone; the 5-argument pair from 0031 is
      the only form. Drop-only — nothing created, nothing granted, no body
      changed, nothing ported: 0031 PART C had already made the 3-arg definer a
      delegation to the 5-arg with ±infinity, so this removed a wrapper around
      a wrapper.
      **WHY IT WAITED.** 0031 kept the pair alive because both client call
      sites still sent three arguments and the client change was sequenced
      after the migration. 017c9c5 (2026-09-11) moved both to five. A census by
      ARGUMENT SET on 2026-09-16 — not by name, because PostgREST routes on the
      exact set of names in the body — found zero PostgREST callers sending
      three, zero views/policies/bodies depending on either object, and zero
      mentions in design-reference/ (171 files). The only 3-arg calls left were
      15 in the historical QA suites (qa-0019, 0028-0029, 0030, 0031); each now
      carries a banner naming 0032 and stating those calls are retired, not
      broken.
      **DROP ORDER IS A CONVENTION WE HOLD, NOT ONE THE ENGINE HOLDS.** Wrapper
      first, then definer — the reverse of 0031's create order. There is no
      pg_depend edge between them: the bodies are `as $$ ... $$`, not
      `BEGIN ATOMIC`, and Postgres records no dependency from a string-bodied
      function to what it calls. So nothing could block the drop (no CASCADE),
      and nothing enforced the order — Postgres would have dropped the definer
      first and left a callable public wrapper failing at call time. 0032's
      header says so, for whoever reorders it innocently.
      **GRANT SURFACE — ONE REMOVED `PUBLIC:EXECUTE`, DELIBERATE.** The 3-arg
      public wrapper carried PUBLIC:EXECUTE since 0005 minted it implicitly and
      never revoked it; 0009/0020/0028 were CREATE OR REPLACE and preserved it.
      It was the ONLY PUBLIC execute on any `events_within_radius` (0031 revoked
      PUBLIC from both 5-arg functions at creation). It went with its object.
      Net: PUBLIC loses its last execute on the feed RPC; anon and authenticated
      lose nothing. The post-arc diff shows it as a removed grant — hardening,
      exactly as 0031's commit message said it would be.
      **Post-arc delta vs `2026-09-15-pre-drop-3arg.md`, confirmed 2026-09-17
      (`2026-09-17-post-drop-3arg.md`, normalized and sorted per section):**
      Section 4 42 → 40 data rows, the two 3-arg functions and nothing else;
      Sections 1–3 and 5–8 identical. Suite 23/23; PostgREST returns 404
      PGRST202 on the 3-name call with a hint naming the 5-arg signature.
      **Suite:** `scripts/qa-0032-drop-3arg.sql` — Section 1 absence via
      pg_proc counts and to_regprocedure (never has_function_privilege on a
      dropped signature, which raises and takes the grid down), Section 2 the
      survivors' exact grantee set vs the baseline, Section 3 both roles through
      the 5-arg path plus 42883 asserted on both 3-arg forms, Section 4 the
      PostgREST 404 PGRST202 probe that proves the notify took.
- [x] **Behavioral suite — DONE, 27 assertions** (`scripts/qa-0019-delete-archive.sql`).
      Covers delete/archive/un-archive across every read path, ledger immunity to
      both host verbs AND to a hard delete, non-member authorization, and the
      attendee-history matrix including the stranger case that keeps the
      exception an exception. **Ran 24/25 on first execution**; the one failure
      was a stale assertion, not a product bug (it asserted 0018's hard-delete
      orphaning against 0019's soft delete). Worth knowing for the next suite:
      three separate faults in this file surfaced only at paste time, because
      nothing here can execute SQL against the project — see the dev-connection
      note in Standing Procedures.
- [ ] **90-day hard-purge trailing job (ROADMAP).** Permanently removes rows
      past `deleted_at + 90 days`. Deliberately a trailing job and not a
      cascade-on-delete: the 90 days ARE the dispute-resolution and
      fat-finger window. Needs a scheduler decision (pg_cron vs. an edge
      function on a timer) and a rule for what happens to a purged event's
      ledger rows and any financial records pointing at it — the ledger is
      immutable and must SURVIVE the purge.
- [x] **Curbside quota ledger — DONE (migration 0018, 2026-07-30).**
      `public.curbside_quota_ledger` (`user_id` + `consumed_at` + a nullable
      `event_id`, no content columns), written only by a definer trigger, read
      by `app.curbside_credits_used(user)` which now backs BOTH the gate and the
      UI. `public.curbside_posts_used()` is zero-argument; the workspace-keyed
      1-arg forms are dropped so a stale caller 404s rather than silently
      getting 0. Client repointed (`lib/workspace.ts`, `create/curbside.tsx`) —
      including the `no workspace ⇒ used = 0` shortcut, which was half the
      exploit on its own. Backfilled every existing non-draft Curbside post at
      its own `created_at`.
      **Closed a live exploit**: 0008/0016 counted live `events` rows by
      workspace, so deleting the post refunded the free lane and deleting the
      workspace refunded it again. Soft delete would NOT have closed it — a
      soft-deleted row still counts, but only until the 90-day purge, at which
      point the quota silently returns. Only the ledger makes consumption
      permanent.
      **Two things went beyond the literal repoint, both deliberate:** the gate
      moved to `AFTER INSERT OR UPDATE` (a BEFORE trigger can't satisfy the
      ledger's FK, and in a multi-row insert every BEFORE fires before any
      AFTER), and `OR UPDATE` closes draft-promotion — `status` is in the
      authenticated UPDATE grant, so insert-as-draft → update-to-published used
      to consume nothing. A per-user advisory lock closes the concurrent
      double-tap race that existed under 0008 too.
      GDPR posture: minimal data under legitimate-interest fraud prevention;
      `user_id` is `on delete set null`, which IS the anonymization AD 8
      describes. **Residual accepted:** delete the account, sign up again, get a
      new `auth.users.id` and a fresh quota — closing that needs a hashed-email
      identifier, tracked below. Retention window → pre-launch legal consult.
- [ ] **Hashed-identifier ledger key (ROADMAP, low priority).** The one quota
      door still open: account deletion + re-signup mints a new `auth.users.id`,
      so consumption doesn't follow the person across accounts. Needs a stable
      hashed identifier (email, normalized) stored alongside `user_id` and
      counted as a fallback. Far higher friction than the doors 0018 closed, and
      it collides with erasure semantics — do not build on speculation.
- [x] **RESOLVED — "Delete event(s) & Workspace" STAYS a hard cascade**
      (ruled 2026-07-30). Workspace teardown is the business ending, not
      housekeeping, so it sits with account erasure rather than with per-event
      soft delete. `delete_workspace` is unchanged and now documented as a
      deliberate exception rather than an inherited one. The ledger side is moot
      — consumption survives via `on delete set null` — and this is the single
      path where an attendee's history row does disappear, because the event row
      itself is gone. Accepted.
- [ ] **Cancel — the third verb, NOT BUILT.** Distinct from both: the event was
      going to happen and isn't, so the card stays VISIBLE, greyed and stamped,
      and everyone holding a save or RSVP gets told. Needs the notification
      channel, so it is gated behind the email/push work in LAUNCH
      INFRASTRUCTURE. `cancelled_at` already exists and `event_detail` already
      returns it; nothing writes it yet.

---

## DATA MODEL GUARDRAILS (protect these at schema time)

- [x] **Workspace-owns-events.** Events belong to a workspace, not a user.
      Membership table links users→workspaces with a role. Enables teams +
      account handoff with no migration. Do NOT shortcut to user-owned events.
      ✅ Schema applied (migration 0001: workspaces, memberships,
      events.workspace_id FK, RLS by role).
      **Teams / roles (ROADMAP) — the architecture is already there; what's
      left is UI.** `memberships` carries owner/editor/viewer, `app.is_member`
      takes a role array, and every events policy plus every definer RPC
      already gates on it (0017's `delete_workspace` is owner-only precisely
      because the check was available). Remaining work is therefore
      interface-side: invites, role assignment, and owner-gating the actions
      an editor shouldn't see. **No schema change anticipated** — which is the
      payoff this guardrail was bought for. Two things to expect at build time
      anyway: an invite/pending-membership representation (memberships has no
      client write path at MVP — owner rows come from a definer trigger), and
      a decision on what `viewer` actually sees, since nothing reads that role
      today.
- [x] **Anonymous browse.** Explore/detail/share open to guests; saving,
      persisting prefs, creating events are account-gated.
      ✅ DB layer applied (0001–0002: anon SELECT on published events/
      workspaces/categories, writes auth-gated by policy + grants). App-side
      UX lands at stages 3–4.
- [x] **Client-side time.** Countdowns/grouping computed on-device from a single
      UTC `starts_at`. No polling/subscriptions to keep time current. No
      Realtime in MVP; RSVP counts refresh on screen focus.
      ✅ Schema applied (0001: single `starts_at`/`ends_at` timestamptz, no
      stored display strings). On-device rendering rules land with the app.
- [ ] **Notification prefs stored structured** (category, channel, frequency),
      NOT as loose booleans — anticipates the channel×category grid without a
      later migration.

---

## CREATE EVENT — SESSION 1 (applied 2026-07-15)

- [x] **Curbside quota gate — migration 0008.** SCHEMA_PLAN §6.4; the plan
      batched this under `0003_host_content`, which was NEVER applied, so
      Create session 1 pulled it forward as 0008. Computed rolling-100-day
      count (never a stored counter), before-insert trigger, member-scoped
      UI-count RPC. Behavioral suite **9/9 PASS**. At quota the form shows the
      CONVERSION screen (invitation, not an error).
      *Two things on this line are now historical, not current:* it rejected
      the **4th** post (0016 retargeted that to the 2nd), and it counts live
      `events` rows (2026-07-30 locks a user-keyed ledger — Data Lifecycle
      section). Left as a record of what 0008 shipped.
- [x] **Curbside attribution — migration 0009.** `events.curbside_anonymous`
      display-only flag; feed + detail RPCs mask `organizer_name` server-side.
      Full model in SPARKED_STATE "CREATE EVENT — CURBSIDE" lock.
- [x] **Entry fork + Curbside mini-form + typeable pickers built** (Event
      lane = next-build stub). Silent workspace creation on first post.

## CREATE EVENT — SESSION 2 (wizard structure, 2026-07-16)

- [x] **Paid wizard structure built** — 4 steps, both-direction persistence,
      working date range (Start/End independently controlled, End ≥ Start),
      live EventStub preview, Review CTA = checkout placeholder. No tier
      selection / checkout / publish yet.
- [x] **Review renders the formatted description** via shared
      `components/MarkdownText.tsx` (locked subset only).
- [x] **Review "Preview full listing" action — DONE.** Renders the draft
      through the REAL `EventDetailView` in `preview` mode (formatted
      description, photos, fee line, site map for Plus), every consumer action
      inert, persistent PREVIEW bar (`create/event.tsx`, `showPreview`). Reuses
      the real component, so preview drift is structurally impossible.
- [x] **Category soft-cap warning — confirmed live (2026-07-22).** The gentle
      "Most events use 2–3 categories" nudge fires at the 4th selection
      (uncapped) as specified. Verified in the round-2 walk.
- [x] **Live markdown preview in description editor — SHIPPED (round-2 walk,
      2026-07-22).** A labelled **Preview** under the field renders the typed
      markdown through the SAME `components/MarkdownText.tsx` as Review + the
      live listing, so the host sees the formatted outcome (marker layer
      absorbed) and the preview can't drift from what publishes. Literal
      `**markers**` stay in the input by design — markdown is saved as typed.
- [ ] **Rich text editor (WYSIWYG) — host-experience polish, replaces the
      marker input.** Web `contentEditable` per the design reference
      (`design-reference/ui_kits/mobile-app/AppScreens.jsx` `_RichText`: live
      B / I / •, no visible markers);
      native later — RN `TextInput` can't render inline formatting while
      editing, so native needs a webview-based editor or a later solution.
      Storage stays the locked markdown subset: the editor serializes down to
      the same bold/italic/bullets, so `MarkdownText` and the DB are unchanged.
      Supersedes the live-preview above once it lands.

## MEDIA & REAL-DEVICE (pre-store)

- [ ] **Real-device test pass (Expo Go) before store prep.** Exercise the
      touch/native paths automation can't reach: gallery swipe + edge-peek +
      dots + thumbnails, the RSVP stamp motion, and the Google auth
      deep-link return — on a PHYSICAL device. Web preview + machine checks
      do not cover these; they are the standing human feel-list carried
      across sessions. **Site map adds to this list:** tap-to-place pin
      accuracy under a finger (not a mouse), the selected-pin breath (2 slow
      cycles, ~1.1s, must SETTLE — never loop), the unselected-pin dim level,
      and callout placement at real phone widths, where the surface is far
      narrower than desktop and collisions get tighter.
      **Blocks add to this list (2026-09-28): `borderStyle: 'dashed'` on iOS
      and Android is UNVERIFIED** — the Blocked filter's off state and every
      revealed card's border. Web renders it; native was never run
      (`EventStub.tsx`, `blockedBy` note). If native draws it solid, the
      "Blocked · <Interest>" chip still carries the state in words, and the
      filter's off/on states differ only by label ("Blocked" / "Showing
      blocked").
      **Per-tab stacks adds (2026-10-20): native check of the cold-entry
      nudge gate.** `ColdEntryHistoryFix` (`app/_layout.tsx`) is web-only by
      code — rendered only when `Platform.OS === 'web'`, body gated again.
      Cold launch, tap through the tabs, open an event, native Back:
      behaviour identical, no new console output. Not driven: no Expo Go
      session was connected.
- [ ] **Gallery counter ↔ bookmark collision check at ALL scroll offsets.**
      Event Detail floats the back/bookmark chips ABSOLUTELY over the hero
      gallery, which also carries its own "1/3" counter and dot indicators.
      Verify they never overlap or obscure each other — at every scroll offset
      (the header does not scroll away), every photo count (1 vs 3 vs the Plus
      10-photo gallery), and every width from small phone to desktop, in both
      themes. Suspect combination: a wide counter + the bookmark chip at the
      same top-right corner on a narrow screen. Machine checks miss it because
      both elements exist and only their RECTS conflict — compare bounding
      boxes, or eyeball on device.
- [ ] **Site-map directory scroll-into-view on NATIVE.** Tapping a pin selects
      its directory row on every platform, but the "scroll that row into view"
      half is **web-only** today (`Platform.OS === 'web'` → `scrollIntoView`).
      React Native has no DOM equivalent: revealing it needs a handle on the
      PARENT scroll view (Event Detail's `ScrollView`), which the shared
      `SiteMap` component deliberately doesn't own. Fix shape: measure the row
      (`onLayout` / `measureLayout`) and expose an `onRevealRow` callback the
      parent screen wires to its `scrollTo` — or pass a scroll ref down.
      Until then, on a phone a pin tap highlights a row that may be off-screen
      (selection is still CORRECT, just not revealed). Verify during the
      real-device pass above.
- [ ] **Image-delivery egress strategy.** Real event photos (Code-stage
      uploads) pull image bytes on every feed scroll — decide the delivery
      path (Supabase Storage CDN vs. a transform/resize layer vs. external
      CDN) and its egress cost model BEFORE uploads ship. Feed is
      read-heavy; unbounded full-size delivery is the cost risk.

---

## ME HUB & SAVED (built 2026-07-29)

- [x] **Me hub layout — DONE.** Signed-in Me is logo → profile header →
      workspace slot (3 states) → Saved preview card → five settings rows →
      Sign out. **No settings gear anywhere — the rows ARE settings**
      (Interests & blocks · Notifications · Privacy · Appearance · Help &
      feedback), each opening a STUB at `settings/*`. Signed-out Me untouched.
- [x] **Workspace stats card trimmed to ACTIVE + UPCOMING — DONE.** RSVPs /
      Saves removed; they move to per-event display on the Workspace screen
      (tracked above). Skeleton silhouette updated to match so the slot
      doesn't reflow when stats land.
- [x] **Saved preview card on the Me hub — DONE.** Workspace-card anatomy
      (bookmark chip + SAVED eyebrow + chevron) over a ticket-fragment body:
      title | perforation | countdown, through the shared `Perforation` +
      `eventCountdown` so it can't drift from the EventStub. Previews the next
      upcoming-**or-live** saved event. Empty state forks its two
      destinations — header → Saved tab, "Explore events near you →" →
      Explore — as SIBLING Pressables, not nested (nested behaves differently
      on RN vs web: web bubbles and fires both).
- [x] **Saved tab "Past" grouping — DONE.** Ended events collapse into
      "Past · N" at the bottom, chevron to expand, **collapse state
      session-only**, sorted most-recent-first. "Ended" derives from
      `eventCountdown` — the same util the card's chip renders — so the split
      and the chip can never disagree; live/in-progress events are NOT past.
      Fixed a real bug: 7 of the 10 events under "Coming Up" had already ended,
      because `savedBucket` only ever looked forward from `starts_at`.
      Subtitle now counts upcoming only.
- [ ] **Me "Next up" card can show an ENDED event until a save changes
      (found 2026-12-10, stage 4b testing).** The pick runs on mount and when
      the saved set changes, not on tab focus or as time passes. Fix: re-pick
      on tab focus (focus refetch, as Saved does — no polling). *Why:* the card
      exists to say what's next, and it can name something that is over.
- [x] **Anonymous Curbside identity copy — DONE (see PRICING & CURBSIDE).**
      "Verified neighbor" is gone from every surface; anonymous posts render
      the standard Organizer section reading **"Local host"**. **Standing
      rule: no "verified" language in the product until something is actually
      verified** — claiming a check we don't perform is a
      consumer-representation risk that sits outside Section 230, which covers
      what USERS post, not claims WE make about them.

---

## RESPONSIVE BATCH (one pass, at the end — per SPARKED_STATE §5)

> Screens are built mobile-first with their desktop decision TAGGED, not taken.
> This is where the tags get cashed in. Nothing here is a bug on a phone.

- [ ] **Organizer Profile — back chip sits in a 640 column beside 560 content.**
      On desktop the chip lands ~40px left of where the content column starts.
      Not an accident: aligning it to Event Detail's floating back chip was the
      explicit instruction, and Event Detail's header is centred at 640 while
      the profile's content is 560. Widening the profile's content column to 640
      resolves it and would also close the gap with the recorded desktop target
      (SPARKED_STATE §5 specifies ~720px with a 2-across event grid, which the
      built screen does not yet do). Invisible below 1024px — the chip and the
      content share an edge on a phone. Defer to this batch rather than
      hand-tuning one screen.

- [ ] **Explore — header is left-aligned across the full content width while the
      empty state is a 300px centred block inside it.** Same category as the
      Organizer Profile deferral above: correct per the mobile-first rule,
      visually odd at desktop width.
      **Not a defect, and the first read of it was wrong.** There is ONE wrapper
      and everything inherits it — `contentContainerStyle` on the feed FlatList
      (`app/(tabs)/index.tsx:231`) is `maxWidth: 560 · width: '100%' ·
      alignSelf: 'center' · paddingHorizontal: 20`, and the header, the cards and
      the empty state all sit inside it. Nothing centres against the viewport.
      Measured in the DOM at 1280×800: container `360→920`; header title box and
      card shell BOTH `380→900` (520 wide, left-aligned); empty-state block
      `490→790` (300 wide, centred on 640). Verified at 420 / 899 / 1280 / 1440 —
      the rule is `container = min(viewport, 560) centred`, `header/card =
      container.left + 20`, `empty = viewport / 2`.
      So the mismatch is two things stacked, neither of them a bug: the header
      is left-aligned where the empty state is centre-aligned
      (`alignItems: 'center'`, `components/EmptyState.tsx:58`), and the empty
      state additionally caps itself at 300 (`EmptyState.tsx:93`, plus the CTAs
      at `index.tsx:265, 275, 286`) — a 220px width difference on top of the
      alignment difference. Invisible on a phone, where 520 and 300 are close
      enough that both read as centred.
      **This became much more visible on 2026-08-21** when the ENDED filter
      landed: the empty state went from a rare cold-start screen to the normal
      state of Explore at every radius. That is why it surfaced now.

- [ ] **Column width is 19 literals across 13 files with no shared token — the
      batch must introduce the token, not just adjust the numbers.** Otherwise
      every fix aligns one screen against a value the others disagree about,
      which is exactly how the Organizer back chip above ended up 40px off.
      - **560:** `(tabs)/index.tsx:231` (Explore) · `(tabs)/saved.tsx:310` ·
        `(tabs)/me.tsx:73, 670` · `(tabs)/organizer/[id].tsx:558` (content) ·
        `(tabs)/workspace.tsx:787` (mobile branch), `:1242` · `auth.tsx:134` ·
        `create/checkout.tsx:213` · `reset-password.tsx:53` ·
        `workspace/edit.tsx:224`
      - **640:** `components/EventDetailView.tsx:242, 672, 713` ·
        `(tabs)/create.tsx:133` (fork) · `create/curbside.tsx:160, 353` ·
        `create/event.tsx:1210` (wizard) · `(tabs)/organizer/[id].tsx:480`
        (back chip, over 560 content — the item above)
      - **880:** `(tabs)/workspace.tsx:787` desktop branch, the only
        breakpoint-driven width in the app.
      **Note the create flow disagrees with itself:** fork 640 → Curbside 640 →
      wizard 640 → **checkout 560**. SPARKED_STATE §5's recorded desktop pass
      specifies "checkout + Curbside mini form centred ~560px", so Curbside's
      640 and checkout's 560 are BOTH divergences from the same sentence, in
      opposite directions.
      **`breakpoints.desktop = 1024` already exists** (`theme/spacing.ts:32`) and
      only two files import it — `workspace.tsx` and `create/event.tsx`, both
      coordinator surfaces, exactly as §5 requires. The token belongs beside it.

- [x] **PREREQUISITE to the token above — 560-vs-640 spec conflict: RULED
      2026-08-21. The create flow is ~640px end to end.** Checkout and the
      Curbside mini form move from 560 to 640, and **§5 was amended rather than
      the code changed back** — the flow is fork → Curbside → wizard → checkout,
      three of the four were already 640, and a host should not watch the column
      narrow at the final step. 640 also matches Event Detail, the other
      content-heavy reading surface. §5's ~560 predates the flow existing as four
      connected screens, so the built value reflects something the spec did not
      yet know. Full reasoning and the superseded text: SPARKED_STATE §5,
      "AMENDED 2026-08-21".
      **Kept as a record rather than deleted, because the mechanism is the
      lesson:** Curbside at 640 and checkout at 560 were two independent
      judgment calls made against one sentence, in opposite directions, and
      neither was recorded — found only while inventorying line numbers for the
      item above. The resolution was Jas's ruling, NOT a majority vote among the
      19 literals: a token encodes a rule, so it hardens whichever number it is
      given, and picking by count would let two undocumented decisions overwrite
      a written spec. The count is evidence about what was built, never about
      what was intended.
      **Remaining order: token written from the amended §5 → the 19 literals
      migrated to it.** `create/checkout.tsx:213` still reads 560 and moves with
      that migration, not before — the ruling settles what the token encodes, it
      does not itself change code. **The token is unblocked and stays queued.**

---

## DOC RECONCILIATION — SECOND PASS (queued 2026-08-19)

> **Why this exists as a tracked item rather than a memory.** The first pass
> (2026-08-19) fixed what was actively misleading: five statements of the retired
> stripe rule, a stale pricing table sitting four lines above the lock that
> supersedes it, an unpathed file map, and two done-but-unticked PostGIS items.
> Everything below was FOUND in that pass and deliberately left, so it is written
> down with line numbers rather than rediscovered. **Line numbers are as of
> 2026-08-19 and will drift — the quoted text is the anchor.**

- [ ] **EXTRACT `app.event_end_instant(starts_at, ends_at) returns timestamptz`
      — AND LAND IT BEFORE A SEVENTH OCCURRENCE, NOT AFTER.** Proposed
      2026-09-09 while writing 0031.
      **THE COUNT IS THE ARGUMENT.** `coalesce(ends_at, starts_at + interval '3
      hours')` — the 3-hour grace for a missing end time — now appears in SIX
      places: `events_select_public` and `event_categories_select_public`
      (0022), `app.event_detail` (0028), `app.organizer_profile` (0023),
      `app.curbside_expired` (0030), and 0031's new date floor. Plus two client
      copies (`eventCountdown`, and `me.tsx:576`'s `graceISO`). 0028's header
      already warned that a change to the grace window "has to land in all four
      at once, or a row will read ENDED in one and not another"; it is six now,
      and the warning has not become less true.
      **WHY 0031 INLINED IT ANYWAY:** the extraction only pays if
      `app.curbside_expired` also calls it, and replacing that function was
      outside Arc C Part 1's fence. Inlining was the in-fence choice and it is
      recorded as such in 0031's header rather than hidden.
      **SHAPE:** `language sql / immutable / security invoker`, one expression.
      IMMUTABLE, unlike `curbside_expired` — it takes no `now()`, it only
      resolves the end instant, which is what makes it reusable by a predicate
      comparing against a PARAMETER (0031's floor) as well as one comparing
      against now() (`curbside_expired`). That difference is exactly why
      `curbside_expired` could not carry 0031's bound.
      **GRANT SURFACE when it lands:** one new function, `revoke all from
      public` plus `grant execute to anon, authenticated` — policies call it, so
      the CALLER needs EXECUTE, same as `app.is_member` and
      `app.has_attendance`.
      **It replaces objects in five migrations' worth of definitions**, so it is
      its own arc with its own pre/post audit, and the equivalence harness from
      qa-0028-0029 is the right template: the returned set must not move.

- [ ] **ADD A "CORRECTIONS TO APPLIED MIGRATIONS" SECTION TO SPARKED_STATE.**
      Proposed 2026-09-02, **scheduled after Arc C** — recorded now, not built.
      **THE PROBLEM.** Applied migrations are immutable, comments included
      (CLAUDE.md). So when a comment in one turns out to be wrong, the correction
      has to live somewhere else — and it has landed somewhere different each
      time. **Three instances already, and the third is what turned this from an
      annoyance into a pattern:**
      | file | line | says | true |
      | --- | --- | --- | --- |
      | `20260815000028_read_paths_to_definer.sql` | ~216 | the ENDED expression lives in FOUR places | **FIVE** — `me.tsx:576`'s client-built `graceISO` is the fifth |
      | `20260902000030_curbside_history_does_not_survive.sql` | 87 | "Arc C Part 2 — the date bounds" | date bounds are **PART 1** |
      | `20260902000030_curbside_history_does_not_survive.sql` | 233 | "changes in Arc C Part 2" | changes in **PART 1** |
      | `20260816000029_revoke_anon_workspace_id.sql` | 89–90 | "Nothing granted, no object created or replaced, no policy or function touched." | Accurate about OBJECTS; misleading about CONSEQUENCES. Two cross-table PUBLIC policies (`event_categories_select_public`, `event_vendors_select_public`) read the revoked column and broke for `anon` the moment it applied — added 2026-09-21, see `docs/STACK_FACTS.md` entries 1 and 8 |
      0028's correction went into 0030's header; 0030's went into SPARKED_STATE
      and this tracker. **One place to check beats hoping the correction sits in
      whichever doc you happened to open** — and a reader of an applied migration
      currently has no way to know a correction exists at all.
      **THE SHAPE:** one section in SPARKED_STATE, one line per instance, four
      columns — file, line, what it says, what is true. Nothing more; it is an
      index, not an explanation. The explanation stays where it already is.
      **NOT a licence to edit migrations**, and the section should say so in its
      own header: it exists precisely because they cannot be edited.
      **Watch for:** line numbers drift if a migration is ever reformatted — it
      cannot be, so they are stable here, which is the one place in these docs
      where a line number is a safe anchor. Note `0030` line 2, "Migration 1 of 2
      in Arc C", is CORRECT (landing order, not part number) and must not be
      listed, or the section starts teaching that the whole header is suspect.

- [ ] **`SPARKED_STATE.md:867` — "PROVEN SCREENS (Design-verified, ready for
      Claude Code handoff)".** The handoff completed 29 migrations ago. The table
      is still useful as a record of what was visually proven; the heading is
      what is wrong.
- [ ] **`SPARKED_STATE.md:913` — Bucket 3 is partly done.** "Published events
      appearing in Workspace" shipped 2026-07-30 with the Workspace screen
      (0017). The rest of that list (real image uploads, Share button, gallery
      swipe + social links on Review) is genuinely still open.
- [ ] **`SPARKED_STATE.md:903` — "Create Event — OPEN fixes (Bucket 1 + 2, next
      Design prompt)".** These are PROTOTYPE bugs, and several are already moot
      in production: the date range is editable via the shared `DateField` with
      min/max, and Review renders the price. **Mark reference-only, do not
      delete** — the "THIRD failed fix" note on the date range is the reason the
      shared picker exists.
- [ ] **`SPARKED_CODE_STAGE_TRACKER.md:8-11` — this file's own framing is
      outdated.** "Every item below is something the Design prototype SHOWS but
      does not DO. The UI is proven; the wiring is not." That stopped being true
      some arcs ago: this tracker now carries migration arcs, privilege audits,
      an accessibility backlog, backburner UI defects and doc debt — none of
      which the prototype ever showed. Rewrite the header to describe what it
      actually holds.
- [ ] **`SPARKED_STATE.md:16-19` — Design-stage builder context.** "building in
      Claude Design (proving screens visually) before handing to Claude Code /
      Cursor (production build)" describes a transition that has happened.
      Same class: `:573` ("failed 3× in Design"), `:1685` (git commits belong in
      Cursor, not Claude Design), and Architecture Decision 5's "Claude
      Code/Design preview only has a mobile toggle; verify desktop by resizing a
      real browser".
- [ ] **`SPARKED_STATE.md:3` — "Read this first before working on Sparked".**
      CLAUDE.md is read first in practice and carries the binding process rules.
      Reword so the two do not compete for the same slot.
- [ ] **FILING ERROR — the location privacy lock lives under "REFUNDS &
      CANCELLATION" (found 2026-08-21).** The lock — "location is used live,
      never stored", AMENDED 2026-08-21 to the typed-vs-sensed boundary — sits
      inside the refunds section because it arrived as a sub-point of the
      travel-notifications ruling, which was itself about cancellation
      notices. It has since become a standing privacy rule that governs Stage
      2a/2b, the Privacy screen, and any future location feature. **A location
      rule filed under refunds is a rule nobody looking for it will find.**
      **The symptom is in this file:** the 2026-08-21 amendment had to cite it
      by section name TWICE — once in the Privacy wiring item, once in the
      Stage 2b item — precisely because "SPARKED_STATE.md's location lock" is
      not a findable address. **Proposal: move it to ARCHITECTURE DECISIONS**,
      leaving the travel-notifications reasoning where it is (it genuinely is
      a cancellation-notice ruling) with a pointer to the relocated lock.
      **When it moves, both citations above need updating** — search
      `Refunds & Cancellation section` in this file. It returns three hits:
      the two real citations (Privacy wiring, Stage 2b) and this line, which
      is the instruction, not a citation. Update the first two only.

- [ ] **SPLIT THE MIGRATION LOG into `docs/MIGRATION_LOG.md` — AGREED, its own
      commit, touching nothing else.** The log is `SPARKED_STATE.md:1025-1584`
      (~560 lines) sitting inside a section headed "SCHEMA LOCKS" whose actual
      locks are nine items; the whole section is 984-1617. **Two lifecycles in
      one heading:** the log is chronological and append-only, the locks are
      current-state and get amended.
      **Leave a stub in place** — the nine locks, a pointer to the new file, and
      the last 2-3 entries — because the value of "read SPARKED_STATE.md first"
      is largely the log, and a bare pointer makes that habit quietly return
      less. **Three cross-references must move in the same commit**, all naming
      "the SPARKED_STATE.md entry" for migration detail:
      - `SPARKED_CODE_STAGE_TRACKER.md:315` (0026's `supabase_admin` reasoning)
      - `SPARKED_CODE_STAGE_TRACKER.md:334` (the open 0023/0024 backfill item —
        this one would otherwise point at the wrong file while asking someone to
        write INTO it)
      - `SPARKED_CODE_STAGE_TRACKER.md:338` (the in-place marker line)
      Also check `docs/SCHEMA_PLAN.md:3` and `docs/BUILD_PLAN.md:11`, which both
      enumerate the root docs as spec of record.

---

## POST-LAUNCH POLISH (not blockers — revisit once real usage exists)

- [ ] **Saved preview card on the Me hub — more festive / engaging visual
      treatment.** The card is correct and consistent with the workspace card,
      but it is restrained where it could carry some delight: this is the surface
      that tells someone their weekend has something in it. Deliberately not
      designed further pre-launch — worth doing once there's real saved-event
      behavior to design against.
- [ ] **`Delete ""?` empty-title flash.** Cancelling the per-event delete dialog
      clears `eventToDelete` before the modal finishes its fade, so the title
      renders `Delete ""?` for a frame on the way out. Cosmetic and brief, but
      it looks like a bug. Fix by holding the last title through the exit
      animation (a ref, or keep the object and drive visibility off a separate
      boolean) rather than by shortening the animation.
- [ ] **"Removed by host" chip on inert deleted rows in Saved.** Deleted-and-ended
      events stay in an attendee's Past (0022) rendered dimmed with no tap
      target. That reads as "history" but does not say WHY it can't be opened.
      A small chip would close the gap. Deliberately not invented during the
      0022 build — the dimming is the minimal honest treatment and the label is
      a copy/design decision, not an implementation detail.
- [ ] **Event Detail has no not-found empty state — an expired share link is a
      permanent spinner.** `app/event/[id].tsx` loads over
      `components/EventDetailView.tsx`; when `event_detail` returns zero rows the
      screen holds its loading state forever instead of resolving to "this event
      isn't available." Noticed during the 0028 behavioral pass, verified
      signed-out against a real archived event id.
      **The data layer is behaving correctly and must not change** — withholding
      an archived or deleted event from a stranger is the whole point of the
      three-branch predicate (0022 policy, transcribed into `app.event_detail` by
      0028). This is purely the missing client-side terminal state for a legitimate
      empty result.
      **Why it matters more than it looks:** share links outlive listings. Every
      path a host takes to withdraw an event — archive, delete, or an event that
      simply ended and was tidied away — leaves live URLs in messages, posts and
      bookmarks, and every one of them currently dead-ends on a spinner rather
      than an explanation plus a way back to Explore. Distinct from the "Removed
      by host" chip above, which covers the in-app Saved list for someone who
      attended; this is the EXTERNAL visitor with no relationship to the event.
      Copy must not leak why the row is withheld (archived vs. deleted vs. never
      existed are indistinguishable to a stranger by design, and should stay that
      way) — one neutral message covers all three.
- [ ] **"List an event" on Explore — signed-in only, straight into Create
      Event.** *Why:* a host browsing the feed has no direct way to post.
- [ ] **Positive social signals — a "New" badge now; "friends going" later.**
      *Why:* with counts hidden below 10 (`9060ec2`), a new event has no
      positive signal at all.
- [ ] **Pricing revisit — Plus is advertised at $49 but charged $15 (1-day)
      up to $49 (30+ days).** *Why:* the advertised price and the charged
      price disagree for every Plus event under 30 days.
      **ADDED 2026-12-10 (daily hours):**
      - **Billing for closed days and past-midnight windows.** The fee is
        quoted on the stored span's calendar days, so a closed middle day is
        billed, and a last window closing past midnight adds a day (as
        checkout does). *Why:* whether a host pays for a day they are shut, or
        for a day touched only by last night's closing, is a pricing call
        nobody has made.
      - **The "4 days" label doesn't match the open days** once a day is
        closed (Jas, 2026-12-10). *Why:* the duration a host is shown and the
        days the event is actually open disagree.
- [ ] **Minimum daily-window length — anti-gaming idea (2026-12-10).** Nothing
      stops a window of a few minutes (0039 caps a window at 24h, with no
      minimum). *Why:* raised by Jas as an anti-gaming idea. An idea, not a
      ruling; what it guards against and the threshold are the decision.

---

## STANDING PROCEDURES (not TODOs — how this project operates)

- [x] **WEB DEV SERVER — how to start it, and what "refused to connect"
      means (recorded 2026-09-28).** Start it from `apps/mobile` with
      `npm run web` (Expo, port 8081 → `http://localhost:8081`). **"localhost
      refused to connect" means the server has STOPPED** — not a code or
      network fault; restart it. **Keep that terminal open** for the whole
      session: closing it stops the server.

- [x] **CURBSIDE FIXTURES — THE QUOTA QUESTION IS CLOSED. No new ledger write is
      needed, now or in any future arc.** Recorded 2026-09-02 so nobody
      re-derives it, because two separate arcs have now spent effort on the
      belief that a second Curbside fixture costs a credit.
      **It never did.** The database already holds **five Curbside events across
      five distinct posters**, each with its own honest ledger row and each
      poster at 1 credit used. Earlier multi-account testing produced them. The
      quota is per POSTER, so five posters is five legitimate free posts — no
      exhaustion, nothing to clear, nothing to fake.
      Current state:
      - `2b643bef-8f81-4dc8-9024-ed7733a3051e` **"Testing event" — LIVE**
        (+2 days), `curbside_anonymous = TRUE`, **3.5 mi** from Sahuarita,
        poster Tester Testington. **The live ANONYMOUS-Curbside fixture**: it
        renders "Local host" and the amber lane stripe on a real card, which is
        the 0009 mask and the lane rule visible on one row at once.
      - `33333333-0003-…0003` **"Neighborhood Yard Sale — Quail Creek" — ENDED**,
        named (not anonymous), 4.1 mi. **The Curbside-HISTORY fixture**, left
        ended where it started after 0030's behavioural pass.
      - **Three spares**, each with its own poster and ledger row.
      **THE MECHANISM, WHICH IS THE PART THAT MAKES THIS REUSABLE: shifting an
      existing Curbside event's DATES consumes no credit.** Its ledger row
      already exists, so `consume_curbside_credit`'s idempotency guard
      (`if exists (select 1 from curbside_quota_ledger where event_id = new.id)
      then return null`) short-circuits the UPDATE before the quota check.
      **Proven by driving it during 0030's behavioural pass, not by reading the
      function** — the same guard, same evidence, that proves a real RSVP on a
      real Curbside post does not raise `curbside_quota_exhausted`.
      **So the way to get any Curbside state a test needs is to move an existing
      fixture's dates**, never to insert a new post or touch the ledger. The
      ledger deletion in `scripts/qa-0030-curbside-history.sql` predates this
      finding and is only there because that suite builds throwaway rows inside
      a rolled-back transaction; it is not a pattern to copy.

- [ ] **THE 2026-09-02 PRE-ARC BASELINE HAS TWO EXPORT DEFECTS. Left as-is by
      ruling; recorded here instead.** `fd7be58` committed
      `supabase/audits/baselines/2026-09-02-pre-curbside-history.md`, and the
      0030 post-arc diff surfaced two flaws in it. **Neither is a privilege
      change**, and both were mistaken for one until traced:
      1. **A truncated row.** Line 104,
         `| public | workspaces | column | id | authenticated |` — the line ends
         there, with no `privilege_type`. It is the ONLY incomplete row in that
         file's section 1 (the post-arc file has none), so it reads in a diff as
         `authenticated` losing SELECT on `workspaces.id`. It did not.
      2. **Section 7 appears TWICE.** Once at line 464 prefixed with a TAB
         (`\t## Section 7 — Schema`, so it does not register as a heading) and
         again cleanly at 487. A section-aware diff attributes the tab-prefixed
         copy's 20 rows to section 6, which then reads as 20 role-inheritance
         rows vanishing.
      **CAUSE: the two-pass assembly recorded in `fd7be58`'s own commit
      message.** Section 7 was missing from the first capture, was re-run
      separately, and was pasted in twice — once in the wrong place.
      **NOT AMENDED, DELIBERATELY.** A baseline is a record of what the database
      said at a moment. Silently rewriting one is the same class of mistake as
      editing an applied migration: the file would then describe a capture that
      never happened. The remedy if it ever matters is a NEW dated export that
      supersedes it, never an edit in place.
      **What this costs:** that file is usable as a diff reference for sections
      1-5 and 8, and is unreliable for sections 6 and 7 and for the one
      `workspaces.id` row. Any future diff against it must know that.
      **Baseline comparison procedure and the data-row counting convention now live in `supabase/audits/baselines/README.md`** (added 2026-09-17); this item stays the record of the defect itself.

- [x] **Migrations apply FROM FILES via the CLI — never pasted.** The repo's
      `supabase/migrations/` is the source of truth; the remote's
      `schema_migrations` history must always match it.
      Workflow: write the file → `npx supabase db push --linked` → confirm with
      `npx supabase migration list --linked` (every row `local == remote`).
      The CLI is not on PATH; `npx supabase` resolves it (v2.109.1), the
      project is linked (`supabase/.temp/linked-project.json` → ref
      `kzynvvdggooqgtnprhrm`) and authenticated.
      *History:* 0013 was pasted into the dashboard, so its SQL ran but the
      history never recorded it — repaired 2026-07-23 with
      `supabase migration repair --status applied 20260723000013`. That is the
      remedy for a pasted migration; **never** `db push` a migration whose
      objects already exist — it re-runs and fails. 0011/0012 were fine.
      **Applied through 0022** (0019 soft delete + archive, 0020 read-path
      repair, 0021 anon lifecycle-column grants, 0022 attendee-history
      exception). Full per-migration detail lives in SPARKED_STATE's
      "Applied migrations" paragraph — that list is the authoritative one; keep
      it current rather than duplicating it here.
      **NEVER edit an applied migration** — see CLAUDE.md. This is not
      theoretical: six read-path filters were "fixed" by editing 0009/0010/0012/
      0015/0017 after they had run, so none of them reached the database and the
      repo described a schema no database had. `migration list` compares VERSION
      NUMBERS, never file contents, and reported a clean all-green the entire
      time. Repaired by 0020.
- [ ] **No way to execute SQL against the dev project from a session.** There is
      no `psql`, no `pg` client, no service-role key, and `supabase/.temp/pooler-url`
      carries no password; `db push` is the only SQL channel, and abusing it as a
      test harness would violate the migration-history rule above. The
      consequence is real and repeated: **every QA suite is written blind and
      first executes when Jas pastes it into the dashboard.** The 0019/0022 suite
      took three round-trips that way — a wrong function arity, then identity
      drift across sections, then a stale assertion. Worth deciding whether a
      dev-only connection string is cheaper than the loop. Dev project only,
      never prod.
- [x] **AMENDED 2026-12-10 — QA events now STAY until launch.** Claude Code
      may publish real test events only at the QA address below, never with
      Jas's main account's free Curbside post; Jas's pass is the second QA.
      Ended QA events are rolled forward with `scripts/qa-roll-forward.sql`
      (Supabase Dashboard → SQL Editor). **Running `qa-cleanup.sql` to end an
      arc is RETIRED**; the one remaining cleanup is the pre-launch item in
      PRE-LAUNCH COMPLIANCE GATE. Rules: SPARKED_STATE.md → QA TEST DATA;
      CLAUDE.md. The item below is kept as the record of the script itself.
- [x] **QA cleanup runs from `scripts/qa-cleanup.sql`** — not ad-hoc DELETEs.
      The standing QA address is **`18680 S Nogales Hwy`**; use it for every
      test listing. The script previews, deletes (prefix-matched, because the
      geocoder rewrites the address — the same test event has appeared as both
      the bare street and the full `…, Green Valley, AZ 85614` form), then
      verifies. Seeded demo events are excluded explicitly. Deletes cascade to
      categories / vendors / saves / rsvps. DEV ONLY — never against prod.
      **Exempt from the soft-delete lock, deliberately:** this is a
      service-role maintenance tool for removing QA cruft, not a host action.
      It hard-deletes on purpose and should keep doing so — a soft-deleted test
      listing is still a row in the way.
      **Clears the quota ledger too, as of 2026-07-30 (ruled with 0018).** New
      section 2a deletes `curbside_quota_ledger` rows for the matched events
      **before** the events themselves — once they're gone their `event_id` is
      already NULL (SET NULL, not cascade, on purpose) and there is no way left
      to identify them. Without this, every QA Curbside post would burn its
      poster's one free post for 100 days and the next walk would meet the
      conversion screen instead of the form. Dev-only exemption; nothing in the
      app may ever delete a ledger row.

---

## VERIFICATION REMINDER
For each item: wire it, then VERIFY behavior directly (don't trust "done").
Reconcile edited-file counts against the work log. Commit to git after each
verified change (production = Cursor/Claude Code, so commits belong there).
