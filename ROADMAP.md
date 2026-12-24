# Refusal Dice — Product Roadmap

_Written 2026-10-14. This is a living document: update it as phases ship or decisions change._

## Goals

1. **New players learn the game as fast as possible.**
2. **Expert players hone their skills** by understanding the odds behind nuanced decisions (call, bark, accept, refuse, second call).
3. **Play against an AI.**
4. **Play against other people online** in a turn-based game that emails you when it's your turn if you're not signed in.

## Guiding principle: one engine, many surfaces

All four goals need the same foundation: **a pure, UI-free model of a full game of Refusal Dice.**

```
            ┌───────────────────────────────┐
            │  engine/ (pure JS/TS, no React) │
            │  rules · round state machine    │
            └───────────────┬───────────────┘
        ┌─────────┬─────────┼──────────┬──────────────┐
   Tutorial   Decision   Practice vs   Online server   Post-game
 (scripted    trainer    AI (bots use  (authoritative   review
   dice)    (set-up spots) strategy/)   referee)
```

- The tutorial drives the engine with scripted dice.
- The trainer drives it with hand-picked situations.
- Bots are policies that act inside it.
- The online server runs the same code as the referee.

Build it once and every later phase gets cheaper.

## State of the project at roadmap time

**Stack:** Gatsby 5 static site, React 18, Tailwind 3 + shadcn/ui (JS, not TSX), Jest. No backend.

**Pages** (as of 2026-10-15, in story order): Learn, Rules, Games (10 games + Barking, with `/games/<id>` detail pages), Odds Lab (*What should I keep?*, *Every game's odds*, *Build any roll*), Strategy Assistant (with *Predict the second call*), Play (full games vs bots), Glossary, and `/design` (the design system, unlisted). `/odds`, `/second-call-predictor` and `/practice` redirect.

**Core logic:** `src/lib/game-validation.js` (~2,600 lines) handles game matching (`checkGame`), kicker strength, Boss rank, Tres Away score, Razzle, Hammer call recommendations, refuser advice and second-call prediction. 148 Jest tests pass.

**Known gaps and problems:**

- **Strategy is heuristic, not computed.** Accept/refuse uses percentile cutoffs (e.g. ">70th percentile, accept") and tuning factors. It's fine for orienting a newcomer but not trustworthy for experts.
- **The Strategy Assistant is fixed at 3 players.**
- **No full-game model.** We can evaluate a single roll, but nothing models a round: piddle → Hammer → call/bark → 1st and 2nd refusal → second call → reveal → ties → pencils → elimination.
- **Broken or duplicate navigation.** The mobile nav links to `/strategies` (doesn't exist) and lists "Odds" twice.
- **Old content left in the page.** `games.js` contains a hidden (`display: none`) "OLD Tres away" section.
- **Full page reloads.** Some buttons use `window.location.href` instead of Gatsby `<Link>`/`navigate`.
- **Dead code.** `rolls-explorer`, `rolls-hybrid` and `rolls-original` are three parallel pages; `src/ideas/` holds about 12 abandoned prototypes; `src/pages/rolls.js.archive` is unused.
- **Starter leftovers.** The manifest is still named "gatsby-starter-default" and the README is Gatsby boilerplate.
- ✅ ~~**The game list is defined in several places:**~~ (fixed) `gatsby-node.js`, `second-call-predictor.js`, `generate-roll-game-matrix.js`, `game-validation.js` (`predictHammerSecondCalls`) and `games-config.js`.
- ✅ ~~**The Practice page's email signup only does `console.log`.**~~ Practice became Play (2026-10-15).
- **`npm audit` reports 128 vulnerabilities,** mostly transitive through Gatsby 5.
- ✅ ~~**Wrong odds feeding strategy.**~~ Fixed 2026-10-14: 10-3 was hardcoded at 53.43% (exact: 63.85%) in the odds table behind Hammer/refuser advice. Odds are now computed from the rules.
- ✅ ~~**Node version mismatch.**~~ `.nvmrc` now pins Node 24 (LTS).

---

## Phase 0 — Foundation & cleanup (≈1–2 weeks)

**Goal:** a clean base and a reusable engine.

1. **Cleanup** ✅ _done 2026-10-14. The roll-explorer variants were all deleted because Odds + Odds Lab supersede them; they're recoverable from git history (before commit `3ad9409`)._
   - Delete `src/ideas/`, `rolls.js.archive` and the roll-explorer variants we don't keep (pick one; fold anything good into `/odds`).
   - Remove the "OLD Tres away" section.
   - Fix the mobile nav (`/strategies`, duplicate Odds entry).
   - Replace `window.location.href` with `<Link>`/`navigate`.
   - Fix the manifest name and colors; replace the README with a project README.
2. **One game list.** ✅ _done 2026-10-14. `games-config.js` is now CommonJS so `gatsby-node.js` and the generators share it. `game-validation.js` still has an inline copy until step 3 moves the rules into `engine/`._
3. **Extract the engine** from `game-validation.js`: 🟡 _in progress. The engine (`src/engine/`) plays all ten games as of 2026-10-14: full round flow, cycles, ties, elimination, hidden-info views (Tres Away hands, the Boss's secret roll), seeded and scripted dice. Tests check it against `checkGame` on all 7,776 rolls and run 2,000 random full games across every game. `src/strategy/` (2026-10-14) adds exact make-the-game odds, solid bot policies for every decision, and a seeded Monte Carlo of your chance of the pencil that plays rounds through the engine. The Strategy Assistant's refusal advice and Hammer pencil odds use it. Next: move the remaining heuristics (`generateHammerStrategy`, odds-page classifiers) once the computed odds cover them. `game-validation.js` stays for the plain-Node generators, which can't import TypeScript._
   - `src/engine/rules`: playable-game checks, kicker/hand comparison, tie rules. Pure functions.
   - `src/engine/round`: an explicit state machine (states + actions + reducer) for a full game, implementing **[docs/RULES.md](docs/RULES.md)** exactly. That's the authoritative rules spec, and engine tests are written against it. Note the per-game play procedures: kicker games use 3 simultaneous rolls; Tres Away uses caller-paced put-out cycles; Boss uses a hidden Boss re-roll then "come up" / "don't come up".
   - `src/strategy/`: the current recommendation logic, moved as-is for now.
   - Engine code has **no React, no DOM, no Gatsby** so a server can import it later. Use TypeScript for the engine (see `CLAUDE.md`).
   - Seedable RNG passed in (never `Math.random()` inside the engine) so games are replayable and testable.
4. **Node version.** ✅ _`.nvmrc` → 24 (LTS), verified in CI._
5. **Deploys.** ✅ _`netlify.toml` added. Still to confirm in the Netlify dashboard: the site builds from `master` with deploy previews on PRs._
6. **CI.** ✅ _GitHub Actions: tests, build, and generated-data check on every push/PR._

**Done when:** the engine can play a full scripted game in a Jest test, every page still works, and nav has no dead links.

### House rules system (after the engine; before Phase 2's odds tables)

✅ _Started 2026-10-19: the first rule, Monterey's lone 3 or 4 keep (`montereyLoneKeep`), is a switch under House rules in Settings (`useHouseRules`). The engine, bots, exact keep odds, simulations and every generated table follow it; the tables are generated for both settings. Parity is built (a loss is out by default, or buy in again, picked at Set the table), and Play tracks a $5-a-game pot (1.8.0). A running total across games waits for accounts, where it becomes fake internet points (decided 2026-11-04)._

- **Owner requirement:** house rules are selectable site-wide (header or user preferences), and changing them recalculates every probability on the site. See `docs/RULES.md` section 5.
- **Engine and data:** the engine takes a `HouseRules` object; every rule and odds function is parameterized by it. Precomputed tables are generated for the default rules, and other rule sets are computed on demand (or a small set of common presets is precomputed).
- **Game detail pages** explain common variations and show the odds for each, e.g. a Monterey table that only requires keeping a 3 or 4.

## Phase 1 — Learn fast (new players)

**Goal:** someone who has never played can play a round with friends after ~5 minutes on the site.

0. ✅ _Done 2026-10-14: the Rules page now has "Play the game" (3 rolls, keepers, visible dice, the three games with their own procedures) and "Find the loser" steps; glossary and Games-page errors fixed._ **Teach re-rolling (highest priority).** The Rules page currently goes from the call straight to "everyone reveals their dice" and never explains the up-to-3 rolls with keepers, or the different procedures for Tres Away and Boss (see `docs/RULES.md` section 3). New players can't learn the game from it as written.
1. ✅ _Done 2026-10-14: `/learn` (homepage "Learn to Play" and the first nav item). One scripted 3-player round on the engine: call, refusals, keepers, a tie to break, the pencil. Its script is tested against the engine (`tutorial-script.test.ts`). Lessons 2 (as a refuser) and 3 (missing the game) added 2026-12-19 (1.25.0, `Tutorial/Lessons.jsx`), approved 2026-12-20: `/learn` has the three as tabs (1.32.0)._ **Interactive first round.** A guided tutorial on the engine with scripted dice, explaining each step in context instead of asking people to read the rules first.
2. 🟡 _On the home page 2026-12-17 (1.22.0); the full view is the Games page's "Which games does my roll play?" (`/games?roll=12456`)._ **"What can I call?" as the centerpiece.** Tap your five dice and see the playable games and hand strength. The logic exists in `games.js` and the Strategy Assistant; give it a fast, mobile-first screen and make it prominent on the homepage.
3. ✅ _Done 2026-12-19 (1.26.0): `Term` on the main pages' first mentions; a design-system test sends every glossary link through it._ **Inline jargon.** Use the existing `Term` component everywhere: Hammer, kicker, pencil, bark, piddle, parity, refusal.
   - ✅ _Done 2026-10-14 (`src/components/Dice`: CSS 3D cube, Web Audio rattle, settings in the tutorial; in the header's Settings menu since 2026-10-16)._ **3D dice with sound (optional).** Rolling 3D dice and dice sounds for the tutorial and game table. Both start **off and muted**; players turn them on in preferences (remembered per browser). Respect `prefers-reduced-motion`, and keep the flat dice as the default and the fallback. Owner request, 2026-10-14.
   - 🟡 _Proposed 2026-12-16 (1.16.0, `components/Print/ReferenceCard.jsx`, `/design/reference-card/`)._ **Printed reference card.** A business card for the table (a round on the front, the games on the back, a QR code to Learn), printed on Avery 8371 sheets to leave at the owner's country club. Owner request. Next: a home test print, then a `/print/cards` page once approved.
4. ✅ _Done 2026-12-20 (1.32.0, `components/Drills`, approved 2026-12-20): `/drills`, in the nav under Learn the game; four kinds, generated and graded by the engine._ **Micro-drills.** Quick quizzes with instant feedback: "Which games does this roll make?", "Who takes the pencil?", "Is this second call legal?"
5. ✅ _Done 2026-10-15: navigation follows the story (Learn, Rules, Games, Odds Lab, Strategy, Play, Glossary); Odds folded into the Odds Lab and the Second Call Predictor into the Strategy Assistant; one design system (`docs/DESIGN_SYSTEM.md`, `/design`, guarded by a test)._ **Simpler information architecture.**

**Measure:** time from landing to finishing the tutorial; tutorial completion rate.

## Phase 2 — Hone skills (experts)

**Goal:** the odds behind every decision are exact (or tightly simulated), explained, and practicable.

1. **A real odds engine.** There are only 252 distinct sorted rolls (7,776 ordered), so exact enumeration or tight Monte Carlo is cheap. Compute the **probability of taking the pencil** for each option by:
   - decision (call X / bark / accept / refuse / second call)
   - roll
   - called game and variant
   - seat (Hammer, 1st refusal, 2nd refusal, other)
   - player count (2–8)
   - opponent policy assumption

   Precompute the tables at build time, as `roll-game-matrix.json` is today (hash-based regeneration in `gatsby-node.js`).
2. **Odds Lab — shipped 2026-10-14** (`/odds-lab`, `src/lib/roll-query.js`).
   - **What it does:** users build any roll query from 1–5 dice and see exact odds live, as every outcome lights up or fades.
     - Requirement types: specific dice, runs, of-a-kinds, sums, per-die limits and counts.
     - Combining: requirements within a pattern use their own dice (AND); multiple patterns are alternatives (OR); "remaining dice" means the kickers.
   - **Checks the site:** queries can be compared with the site's own game definitions (`checkGame`), and differing rolls are outlined. The game presets are verified against `checkGame` on all 7,776 rolls in Jest.
   - **Follow-ups:**
     - Specialty-game scoring rules (Razzle wilds as a "count toward" rule, Boss rank, Tres Away score).
     - Conditional odds ("given I hold X, chance my re-roll makes Y"), which leads into the trainer.
     - "Beat a hand" queries, comparing against N opponents.
3. 🟡 _Built 2026-11-04 (1.10.0, `components/Trainer`). Real situations from seeded games against solid bots, every option's chance of the pencil (call odds, or rounds played out), a verdict and a session tally. Call order practice added 2026-11-06 (1.11.0): which of two strong games to call first, played out with the planned second call, with the accepted and refused paths. Accepting without the game added 2026-11-09 (1.13.0): partial matches explained from `accept-odds.ts`; the game-page section waits at `/design/accept-without/`. Live at `/trainer` since 1.14.0 (approved 2026-12-11). Personal stats (item 5) are recorded; their panel awaits approval._ **Decision trainer.** Show a situation, take the player's decision, then reveal the odds of every option and the trade-off in plain words. Example: "Refusing costs you 4% now but dodges a 30% second-call risk."
4. ✅ _Strategy Assistant done 2026-12-17 (1.19.0): pick 2–8 players. Call odds per table size 2026-12-19 (1.30.0): bots, hints and the trainer read the real table size. Strength grades per table size 2026-12-20 (1.31.0): the Games page and game pages pick 2–8 players, remembered site-wide. The specialty games' "worth calling" advice, the Odds Lab's game odds and the Barking guide follow it too (1.33.0)._ **Player-count aware everywhere** (2–8), especially the Strategy Assistant.
5. 🟡 _Built 2026-12-11 (1.15.0, `Trainer/trainer-stats.ts`): the trainer keeps every graded decision in this browser; the `TrainerStats` panel (accuracy by kind, recent vs earlier, weak spots by kind and game with a practise button) is proposed at `/design/trainer-stats/` and goes under the trainer once approved._ **Personal stats** in `localStorage`: accuracy by decision type, and weak spots to drill.
6. ✅ _Done 2026-10-14._ **Fix the refuser model's assumption.** The old model (`evaluateRefuserPosition`, `REFUSER_STRATEGY.md`) assumed a refuser re-rolls. It's deleted; refusal advice is now simulated on the engine, where refusers keep their dice (`simulateRefusal` in `src/strategy/simulate.ts`).
7. ✅ _Done 2026-11-04._ **Retire the heuristic thresholds.** The only heuristics left are the solid bots' play policies (`strategy/bots.ts`), as planned; their calls and refusals read the computed call odds.
8. ✅ _Done 2026-11-04._ **Finish the odds audit.** The Odds Lab's barking card reads the computed bark odds (it used a strength rule of thumb with sliders); the games page and game pages pick High or Low by the computed call odds (the old strength score picked them); Tres Away's "worth calling" hands are worked out from the call odds by its 3s (typed score cut-offs before); the strength, tie-estimate and Hammer-strategy heuristics in `lib/game-validation.js` and the docs about them are deleted, so it holds the rules only; RULES.md's worked example quotes exact figures a test checks.

**Measure:** trainer sessions per returning user; accuracy improvement over time.

## Phase 3 — Play vs AI

1. ✅ _Shipped 2026-10-15 (`/play`, `src/components/Play`): 1–7 solid bots, every game, hints, Odds Lab links for your exact situation. 2026-10-21: readable pacing (each bot move held by kind; Slow/Normal/Fast; pause and step), every seat labeled with its latest move, an announcer for the newest one, the last round kept in the log, fixed seats, the whole table on one screen. 2026-10-21 (later): a piddle that plays out on the table; the order of play, fixed, with the Hammer token passing left; video-player controls (Very slow by default, Realistic thinking times, Instant); the call in a placard; a turn outline that glides between seats; players who missed the game roll at once; dice picked up into the cup; Boss can come up or pick 'em up without rolling; your dice wait in the cup until the call; hard mode (show your own game; 2026-10-22: a pick is checked as it's made, fix it or roll all five); 2026-10-23: your seat sits under the call instead of docking (it covered the table on phones); error pages (404/400) with cocked and stacked dice; every hint gives your chance of the pencil per option (played out by solid bots). 2026-11-04: the pot, parity picked per game, and saved games. Next: difficulty levels, post-game review._ **Full game table UI** on the engine, 2–7 bots. Show dice animations, whose turn it is, pencils and Hammer position clearly.
2. 🟡 _Novice built 2026-12-17 (1.21.0, `noviceAction` in `strategy/bots.ts`, picked at Set the table). Owner's order (2026-12-17): Novice, then Expert._ **Bot difficulty levels:**
   - **Novice:** simple rules of thumb, some randomness.
   - **Solid:** today's heuristics.
   - **Expert:** the Phase 2 odds engine.
   - **What "better" needs** (found 2026-10-16 while testing bark vs. call): bots that bark when it pays, refuse knowing the Hammer may be calling a decoy (a game they don't hold, to get their real game as an unrefusable second call). Read the call itself, as players do: most players save a real 10-4 for their second call, so a first-call 10-4 looks like a bluff and gets accepted to deny the second call; and a weak first call like 10-3 reads as a weak hand with no good second call, so it gets refused (owner, 2026-10-16). Bots should also and read the table (who's all day, pencils, player count). Today's bots choose calls and refusals from `strategy/call-odds.ts` (each call's chance of losing when everyone plays it, at the table's size since 1.30.0) and never bark.
   - _Tried 2026-12-17, not shipped: an "expert" that calls, decoys and barks by the per-table-size Hammer tables and refuses by the accept-odds tables won 32.1–32.3% of 3-player games against two solid bots (even share 33.3%; 1,500 games) and refused worse at 5 players. The tables were played by solid bots, so following them gains nothing against solid bots. A stronger bot needs to read what a call signals (decoys) and search ahead against how opponents really play._
   - **Then re-run the strategy findings** against the better bots: bark vs. call (today: never bark; a bark gives 41.5% at 3 players vs. 33.9% for the weakest hand's best call), decoy calls (12445: 10-4 Low, refused 45%, then 10-3 Low; if always accepted as a bluff it's 33.8%; 10-3 Low first, if always refused, means a 10-4 Low second call at ~32–34%: an even share whichever way the table reads it), and the owner's Tres Away rules of thumb (total under 6: ~10% to lose; one 3: 29.5%; a 1 and no 3: 38.2%). Owner request, 2026-10-16. Rewrite the bark copy (glossary, Rules, Barking page) once the results hold.

   Bots see only their own dice (the engine enforces information hiding through per-player views).
3. 🟡 _Live 2026-12-17 (1.23.0, `Play/GameReview.jsx`, `Play/review-model.ts`): under the table when a game ends; approved tentatively, feedback pending. Links into the trainer by kind (`?focus=`), not the exact situation._ **Post-game review.** Annotate each human decision, highlight the costliest mistakes, and deep-link into the Phase 2 trainer for that situation.
4. ✅ _Done 2026-11-04 (1.9.0, `Play/saved-game.ts`): an unfinished game is saved after every move and offered at Set the table._ Works signed-out; games saved in `localStorage`.

## Phase 4 — Online async multiplayer with email turn alerts

_Design drafted 2026-12-19, decided 2026-12-22: [docs/ONLINE_PLAY.md](docs/ONLINE_PLAY.md). Milestone 1 (accounts and a lobby) built 2026-12-22 (1.34.0): the database and its security rules, tested; sign-in and the lobby screens, proposed at `/design/online/`; waiting on their approval and the Supabase and Resend setup (the doc's "Switching it on")._

1. **Backend (recommended):** **Supabase**, which covers:
   - sign-in by emailed magic link
   - a Postgres database
   - real-time updates for players who are online
   - presence (who's online)
   - Edge Functions for server logic

   Plus **Resend** (or Postmark) for transactional email. Site hosting stays on Netlify.
2. **The server is authoritative:**
   - The server rolls the dice with a cryptographically secure RNG and runs the shared engine to validate every action.
   - Hidden hands **never** reach other clients; Supabase row-level security enforces it, with per-player game views.
   - Clients send intents ("accept", "call 10-2 high"), never state.
3. **Turn flow:**
   - Rolls happen simultaneously; decisions are sequential.
   - Email only when it's your turn **and** you're not online (presence check), with a short delay so quick back-and-forths don't spam.
   - Each email has a one-click, signed link straight back into the game.
   - Nudges, then a configurable turn timeout (auto-action or forfeit) so one player can't stall a game.
   - Invite links; per-user notification preferences; a one-click unsubscribe link (List-Unsubscribe header) in every email.
4. **Framework decision point** (decide at the start of this phase, not before). Gatsby is fine for content but awkward for an authenticated app. Options:
   - Keep Gatsby for content and add a client-only `/play/*` app section.
   - Migrate to Next.js or Vite + React.

   The engine being framework-free keeps either path cheap.

## Phase 5 — Ongoing polish

- Installable app (PWA) with offline support for Learn/Practice/Analyze. _Installable 2026-12-19 (1.29.0): a proper app icon, standalone display. Offline (a service worker) is held back: a stale cache after a deploy is the usual risk, so it waits for the owner's call._
- Accessibility pass (WCAG 2.2 AA): keyboard play, screen-reader dice announcements, color-independent indicators. _Done 2026-12-19 (1.28.0, [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)); a VoiceOver pass is still owed._
- Privacy-friendly analytics to track time-to-first-round and trainer engagement. _Umami Cloud's free tier (2026-12-17, 1.24.0): cookieless page views on the live domain, plus events for a finished lesson, trainer picks, finished games and printed cards (`src/lib/analytics.js`). Netlify Analytics was dropped as too expensive for the traffic. Time-to-first-round isn't measured yet._
- Dependency hygiene: reduce the `npm audit` backlog; revisit Gatsby's long-term viability. _2026-12-17 (1.22.1): non-breaking fixes, 122 → 87 advisories, no criticals; the rest wait on Gatsby (or the Phase 4 framework decision)._

---

## Open questions

- **Expert bots: which approach?** (2026-12-19) Following the generated tables made no stronger bot (Phase 3 item 2). Recommended: an Expert that, at each call, refusal and keep, plays out a few hundred rounds per option against solid bots in a web worker and picks the best, as the hints do. It would think for a second or so per move and should beat Solid by playing to Solid's habits. The alternatives: teaching bots to read what a call signals (decoys), which needs a model of how real players call; or parking Expert.

## Decision log

| Date | Decision | Notes |
|---|---|---|
| 2026-12-22 | Online play: stay on Gatsby (client-only `/online`); Supabase free tier with a daily keep-awake job; Resend as `turns@refusaldice.com`; invite-only games for version 1 | Owner picked the recommended answer to each; display names picked at sign-up (the default) |
| 2026-12-20 | Owner approved `Lessons` and `Drills` | Owner: "approve the lessons and drills"; `/learn` has three lesson tabs, `/drills` joins the nav (1.32.0) |
| 2026-12-17 | Owner approved `TrainerStats`, `ReferenceCard`, `AcceptWithoutGame`; `GameReview` tentatively | Registry `approved: '2026-12-17'`; GameReview may change with feedback from real games |
| 2026-12-17 | Analytics: Umami Cloud free tier, not Netlify Analytics (~$9/month) | Owner: "$9/mo seems pretty expensive for a site that may not be getting much traffic"; free first, pay if it proves worth it |
| 2026-12-17 | Bots: Novice first, then Expert | Novice shipped (1.21.0); a table-following Expert measured no stronger than Solid, not shipped |
| 2026-11-04 | A running total of winnings across games waits for accounts (no browser-only tally) | Owner: "wait for accounts". It becomes the fake internet points in Phase 4 |
| 2026-11-04 | Pot: everyone antes $5 at the start (again at a buy-in parity) and the last player standing takes it; parity's rule is picked per game in Play's Set the table | docs/RULES.md §1, §5; engine `ante`/`pot`, 1.8.0. No running total across games yet |
| 2026-11-04 | Barking is always allowed; no house rule for it | Owner: "I have no knowledge of any tables that ban barking." Dropped from docs/RULES.md §5, and the engine's unused `barking` switch removed |
| 2026-11-04 | Parity (everyone left has 2 pencils): pencils go back and a loss is out, by default; other parity rules (start over and buy in again) are options picked when starting a game | docs/RULES.md §1, §5; engine `parity` rule, 1.7.0. Owner: "Most tables play where parity just means everyone puts their pencils back and now a loss is out." Buy-in-again waits for the pot |
| 2026-11-04 | Tres Away replay: the tied player closest to the original caller's left goes first (the caller, when tied); everyone, the first player included, puts out one die at a time | docs/RULES.md §3.2, §6 question 1; the engine already did this. Owner confirmed the caller goes first when tied |
| 2026-11-04 | Support 2–8 players everywhere | Owner: "Yes." Play already seats 1–7 bots |
| 2026-11-04 | AI play works signed-out; accounts only for online play (for now) | Owner: "AI play can be used without signing in for now." |
| 2026-11-04 | Track the pot and pencils: $5 per game, later converted to fake internet points | Owner: "Track the pot and pencils. $5 per game. We'll convert this to fake internet points later." The pot in Play is built (1.8.0) |
| 2026-10-31 | Tied at the bottom with equal rolls: start at the Hammer and go clockwise, so a tied Hammer decides first | docs/RULES.md §4, §6 question 4; the engine already did this |
| 2026-10-30 | Tres Away replay: nobody sets the pace; each player puts out one die at a time (main game unchanged) | docs/RULES.md §3.2, §6 question 1; engine changed (the tied player nearest the caller used to set the pace), 1.5.0 |
| 2026-10-29 | Taking a tie is an offer: a tied player may take it while another can still roll; it holds only if every tied player takes it, and one who rolls instead and ends up worst loses | docs/RULES.md §4, §6 question 4; engine changed (it blocked taking a tie while another tied player could roll), 1.5.0 |
| 2026-10-29 | Boss replay: a tie for the best hand means no Boss, no loser, the Hammer passes left (as in the main game) | docs/RULES.md §3.3, §6 question 2; engine changed (it used to start the replay over), 1.5.0 |
| 2026-10-29 | Boss: players come up in a fixed order from the Boss's left, like Tres Away | docs/RULES.md §3.3, §6 question 5; the engine already enforced it |
| 2026-10-29 | Making the game has no fixed order: each player who missed rolls when they like | docs/RULES.md §3.1, §6 question 6; the engine already allowed any order |
| 2026-10-23 | Your seat in Play sits right under the call, never docked over the table | The dock hid the other seats on phones, tablets and short windows (1.4.1) |
| 2026-10-23 | Stacked PRs merge bottom first as merge commits, then each release is tagged | #8–#11 merged and tagged v1.2.0–v1.4.1; squash would break the next PR's base. docs/WORKFLOW.md |
| 2026-10-23 | Closed stale PRs #5 and #6 (`tailwind-migration`) | Superseded by #7; the branch itself is still on GitHub |
| 2026-10-22 | Branch per change, semver (major.minor.patch) in package.json and CHANGELOG.md, pull requests merged by the owner into `master` | docs/WORKFLOW.md; CI checks the version bump. Replaces committing straight to master |
| 2026-10-22 | Owner approves every new component; Claude never flips a status | src/design-system/registry.js, docs/WORKFLOW.md |
| 2026-10-22 | Darken coral (`pop`) to meet WCAG AA | Light 8 86% 46%; dark keeps the coral with ink text on it |
| 2026-10-22 | Owner approved `TableFault` and `DiceMishap` (error pages) | registry `approved: '2026-10-22'` |
| 2026-10-22 | Hard mode: a shown pick is checked live; "not a valid game" → fix it or roll all five | docs/RULES.md §3.1 "Showing the game" |
| 2026-10-22 | Keep `master` as the default branch (no rename to `main`) | Netlify's production branch stays as it is |
| 2026-10-22 | The owner approved the 11 components proposed in 1.2.0 | Registry entries carry `approved: '2026-10-22'` |
| 2026-10-22 | New UI is registered as proposed on the design system site (/design) and approved by the owner before use | Enforced by src/__tests__/design-system.test.ts |
| 2026-10-14 | Build a pure, shared game engine before any new feature surfaces | Powers the tutorial, trainer, AI and online server |
| 2026-10-14 | Defer the framework choice (Gatsby vs Next/Vite) to the start of Phase 4 | Engine is framework-free either way |
| 2026-10-14 | Supabase + Resend as the default plan for online play | Revisit at Phase 4 |
| 2026-10-14 | Commit directly to `master` while there's a single developer | Switch to PRs when collaborators join |
| 2026-10-14 | `docs/RULES.md` is the authoritative rules spec | Engine tests are written against it; player-facing pages must agree with it |
| 2026-10-14 | House rules are a site-wide setting that recalculates all odds | Owner requirement |
| 2026-10-14 | 3D dice and sounds are opt-in, off and muted by default | Owner request |
| 2026-10-14 | Decision advice = simulated chance of the pencil, through the engine with bot players | Accounts for refusals, second calls and play; labeled with sample size and the bot assumption |
| 2026-10-21 | Missed players roll at once; Boss may skip its roll; non-refusers roll after the call; hard mode's wrong dice are picked up (docs/RULES.md) | Generated odds tables (call, seat, hammer odds) weren't regenerated: the order missed players roll in doesn't change their chances; regenerate with the next bot change |
| 2026-10-15 | The site tells one story: Learn → Games → Odds Lab → Play; the home page shows a round as an animation | Owner direction: new players learn fast, experts answer their own questions |
| 2026-10-15 | Keep-or-roll advice is exact (`strategy/situations.ts`), not simulated | Every keep can be enumerated; simulation is kept for decisions involving other players |
| 2026-10-16 | Bots choose calls and refusals from a generated table of each call's chance of losing (`strategy/call-odds.ts`), not hand-tuned scores | The hand-tuned scores weren't comparable across games (33356 called Razzle over Boss) |
| 2026-10-16 | Re-run the bark, decoy-call and Tres Away findings once the bots play like strong players | Owner request; today's findings are against "solid" bots |
| 2026-10-19 | Only dice toward the game may be kept, and kept dice stay kept (`docs/RULES.md` §3.1) | Owner ruling: the 10s come in one roll; Ship Captain Crew keeps 1-2 or 5-6; Monterey a connector; 7's and Pairs one pair |
| 2026-10-20 | Kept dice are part of the game, a made game can't be re-rolled, and the Boss may pick up dice that still leave them the Boss (`docs/RULES.md` §3.1, §3.3) | Owner ruling: a kept 7's pair stays one of the pairs; 10-2's 5-5 can't be rolled again; only Razzle and Boss let you pick up a made hand |
| 2026-10-19 | House-rule odds are generated for each setting, not computed on demand | Simulated tables take minutes to hours; one rule doubles them, which is affordable |
| 2026-10-14 | Odds Lab ships ahead of Phase 0 | Self-contained (`roll-query.js` is pure and tested), so it doesn't block or depend on the engine split |
