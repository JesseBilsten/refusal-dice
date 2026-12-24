# Changelog

Every release of refusaldice.com, newest first. Versions are
major.minor.patch ([docs/WORKFLOW.md](docs/WORKFLOW.md)): each pull request
bumps the version once and adds its entry here.

## 1.34.1

- **Learn: keep your place between lessons.** Next lesson puts keyboard
  focus on the new lesson's heading, instead of jumping back to lesson one
  on the next Tab. Direct links and lesson tab selections keep their
  existing focus behavior.

## 1.34.0

- **Online play, milestone 1: accounts and a lobby** (not live yet). The
  owner's decisions are recorded (Gatsby with a client-only `/online`,
  Supabase's free tier kept awake daily, Resend as turns@refusaldice.com,
  invite-only games). The database (`supabase/migrations`): profiles,
  games and seats, row-level security, and every change as a function that
  checks who's asking; `npm run test:db` (part of `npm test`) signs in as
  each player on PGlite and checks what they can see and do. Sign-in by
  emailed link, a display name, your games, a new table, invites and a
  table waiting to start are proposed at `/design/online/`,
  `/design/online-account/` and `/design/online-lobby/`. A daily Netlify
  function keeps the Supabase project awake. Setup steps:
  `docs/ONLINE_PLAY.md`.

## 1.33.0

- **Specialty games' call advice follows the table size.** When to call
  Razzle, Boss and Tres Away is worked out at the table size the visitor
  picked (2–8, remembered site-wide): on the Games page, each game page
  (whose picker sits at the top for these three) and the Odds Lab's
  "Every game's odds", which gains the picker; its barking count and the
  Barking guide follow it too. Heads-up, a pair is worth calling in Boss;
  from three players it takes two pair. "an 8-player table" reads right.

## 1.32.0

- **Three lessons on Learn, and a Drills page.** `/learn` now has the
  first round, refusing a call, and missing the game as tabs; each lesson's
  end leads to the next (`?tab=` links to one). `/drills` (in the nav, under
  Learn the game) has the four quick rule drills, linked from the end of
  each lesson. Both approved by the owner.

## 1.31.0

- **Strength grades follow your table's size.** The Games page's roll
  check and each game page's strength chart and sample rolls take "Players
  at the table" (2–8). Grades are now fractions of an even share of the
  pencil (Strong within 45% of it, Good within 75%, Fair up to an even
  share), which at 3 players is the old 15%, 25% and 33%. The pick is
  remembered and shared with the Strategy Assistant; a game page's
  "accepting without the game" section follows it at 3 or 6 players.

## 1.30.0

- **Bots, hints and the trainer read the table's size.** The call-odds table
  is now generated for 2–8 players (it was 3 only), so a bot picks its call,
  and decides to accept, for the table it's at, and the hints and trainer
  grade the same way. Nothing changes at 3 players (the figures are
  identical); elsewhere the Hammer does better, most at 2 players (its chance
  of the pencil, with random dice: 18.5% → 13.3%). Seat, accept and Hammer
  odds regenerated to match.

## 1.29.1

- **A test that hidden dice stay hidden**, ahead of online play: over
  seeded games, every phase, every viewer, a player's view never depends on
  dice they can't see. The audit found no leak
  ([docs/ONLINE_PLAY.md](docs/ONLINE_PLAY.md)).

## 1.29.0

- **Installable, with a proper icon.** The site's 5 die on the felt, drawn
  at 1024px and shaped for phones' icon masks, replaces the 120px emoji die
  as the app icon, favicon and home-screen icon. Added to a home screen, the
  site opens on its own, without the browser's bars, and the browser bar is
  tinted felt green. No offline mode yet.

## 1.28.0

- **Accessibility pass** ([docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)).
  In Play, focus stays at the table after each move (it used to drop to the
  page), and the "Just now" line is a steady live region, so screen readers
  read every move. Hands read as "1, 3, 6 make 10-3; High kicker 5 + 5 = 10",
  and hidden ones as "5 hidden dice". The five-dice roll input fits 320px
  screens. axe finds no violations on the nine main pages.

## 1.27.1

- **Online play, designed:** `docs/ONLINE_PLAY.md` drafts Phase 4 (Gatsby
  plus Supabase and Resend on free tiers, the server deciding every move and
  rolling every die, per-player views behind row-level security, debounced
  turn emails, milestones) and lists the owner's decisions. ROADMAP's open
  questions ask for those, the approach for Expert bots, and approval of
  the new lessons and drills.

## 1.27.0

- **Micro-drills, proposed** at `/design/drills/`: quick questions answered
  at once. Which kicker games does a roll make; who takes the pencil from
  three finished hands; is this second call allowed; may you keep these
  dice. Every question comes from a seed and is graded by the engine's
  rules, checked over 300 seeds per kind. Once approved, a `/drills` page.

## 1.26.0

- **Game terms link to the Glossary** with `Term` on the home page, Rules,
  Games, Play, the trainer and the Strategy Assistant (Hammer, kicker,
  pencil, refuse, keep, second call, take the tie). The Rules page's glossary
  links now use `Term` too, and a test keeps every glossary link going
  through it.

## 1.25.0

- **Two more lessons, proposed** at `/design/lessons/`. **Your say as a
  refuser:** you're the 1st refusal facing Pairs High with no pair; the odds
  of accepting and refusing come from the accept-odds table, then both
  refusals refuse and the Hammer makes a second call nobody can refuse.
  **Missing the game:** you choose what to keep toward Pairs, everyone who
  missed rolls on their own, two misses replay, and the only miss takes the
  pencil. Both play on the engine with scripted dice, tested end to end.
  Once approved, `/learn` offers all three lessons.

## 1.24.0

- **Analytics, free and cookieless.** Umami Cloud's free tier counts visits
  on refusaldice.com (not dev servers or deploy previews), plus four events:
  a finished `/learn` lesson, a trainer pick (its kind and verdict), a
  finished game in Play (table size, bot level, won or not) and a printed
  card sheet. No cookies and nothing personal, so no consent banner; the
  footer says what's counted. `src/lib/analytics.js` has `track()`.

## 1.23.0

- **Play: your game, reviewed.** When a game ends, the review appears
  under the table: each of your decisions played out by solid bots from
  where you stood, how often your pick was best or close, the pencils the
  others gave away, your weakest kind of decision, your three costliest
  picks with every option's odds, and a link to practise that kind in the
  trainer. Approved tentatively (2026-12-17); real games will tell.

## 1.22.1

- **Dependencies:** `npm audit fix` (no breaking changes): 122 advisories
  down to 87, criticals 3 → 0, highs 52 → 27. Lockfile only; nearly all
  are in Gatsby's build and dev-server toolchain. The rest need Gatsby
  itself to move (npm's suggested "fixes" are downgrades to Gatsby 1–2).

## 1.22.0

- **Home: "What can my roll call?"** Enter five dice (or tap Roll) in the
  home page's games section and see every game the roll plays, strongest
  first (the call of each that loses least, High or Low, under your house
  rules), each linking to its game page, and a link to the Games page with
  the roll filled in. The home page's source is now Prettier-formatted.

## 1.21.0

- **Novice bots.** Set the table has "The bots play: Novice or Solid".
  Novices play by rules of thumb: they call a game they hold, accept only
  a game they have, never take a tie, always come up as the Boss, and
  keep the wrong dice about 3 times in 10. A solid player wins 46% of
  3-player games against two novices (an even share is 33%). The level is
  saved with the game. Your hints, the trainer and every odds figure on
  the site still play against solid bots. Novices' slips are repeatable,
  not `Math.random()`: they come from a hash of the moment in the game.

## 1.20.0

- **Post-game review (proposed, `/design/game-review/`).** After a game in
  Play, each of your decisions is played out by solid bots from where you
  stood (500 rounds per option, 1,000 for refusals, one decision at a
  time in a worker) and graded the trainer's way: how often your pick was
  best or too close to call, the chance of the pencil the others gave
  away, your weakest kind of decision, your three costliest picks with
  every option's odds, and a link to practise that kind in the trainer.
  Play now records your moves for it (in memory; a resumed game starts
  afresh); the review goes under the game-over message once approved.
- **Trainer links by kind:** `/trainer/?focus=refusal` (or `call`,
  `order`, `roll`) opens the trainer on that kind of decision.
- Under the hood: `situationAt` and `pickedOption` (trainer-model.ts) turn
  any moment where it's your move into a trainer situation and find your
  pick among its options (keeps match by dice values).

## 1.19.0

- **Strategy Assistant: any table, 2–8 players.** Pick how many are
  playing; the Hammer's calls, the bark and both refusals are simulated at
  that table size. At 2 players there's only one refusal, and refusing
  goes straight to the second call.
- Fixed: the game the Hammer called never showed as picked. The seat, call
  and High/Low pickers are now radio groups (`ChoiceGroup`), so screen
  readers say which one is chosen.
- Copy: "an 8-player table", not "a 8-player table".

## 1.18.0

- **Titles, descriptions and share previews on every page.** The site set
  them with `react-helmet` without its Gatsby plugin, so they only
  appeared after JavaScript ran: search engines and link previews saw no
  title at all. Every page and template now exports a Gatsby `Head`
  (`src/lib/seo.js`) with its own title, description, canonical link and
  Open Graph and Twitter tags, and a share image (`static/og-image.png`,
  1200 × 630). The design system, the 404 page and the old redirects are
  marked `noindex`. A test checks every page has one.
- **`/sitemap-index.xml` and `/robots.txt`** (`gatsby-plugin-sitemap`, MIT),
  leaving out the design system, error pages and redirects.
- `react-helmet` removed; `<html lang="en">` is set at build time.

## 1.17.0

- **Approved and in use (2026-12-17):** the trainer stats, the printed
  reference card and accepting without the game.
  - **Trainer:** your stats sit under the trainer and update with each
    pick; a weak spot's Practise button switches the trainer to that kind
    of decision and scrolls back up to it.
  - **`/print/cards`:** the card at actual size, how to print it, and a
    Print button that prints a sheet of fronts and a sheet of backs, edge
    to edge, with crop marks. Linked from the footer ("Printable card").
    The site header and footer no longer print on any page.
  - **Kicker game pages:** the "Accepting without the game" section,
    before the comeback.

## 1.16.0

- **A printed reference card (proposed, `/design/reference-card/`).** A
  3.5 × 2 in business card for the table: how a round goes on the front,
  with the logo and a QR code to Learn; the ten games and their kickers on
  the back, under the default house rules. Print sheets put ten cards on
  US Letter for Avery 8371-style perforated sheets, fronts and backs lined
  up for double-sided printing, with crop marks in the margins for
  cutting plain card stock. A `/print/cards` page follows approval.
  New dependency: `qrcode` (MIT), drawn as SVG at build time.

## 1.15.0

- **Trainer: your stats.** Every decision the trainer grades is now kept
  in this browser (the newest 1,000), ready for a stats panel: how often
  your picks are best or close, the pencils your other picks gave away,
  your last 25 against the ones before, each kind of decision, and up to
  three weak spots (the kind and game where you give away the most per
  decision) with a button to practise that kind.
- **TrainerStats (proposed, `/design/trainer-stats/`).** The panel shows
  sample stats there; it goes under the trainer once approved.

## 1.14.0

- **The decision trainer is live at `/trainer`** (Get better → Trainer).
  It deals a real moment from a game against solid bots, asks what you'd
  do, then shows every option's chance of the pencil with a verdict and a
  running tally. Practise calling, call order, refusing or rolling, or
  everything mixed. Approved 2026-12-11; feedback welcome through
  Report a problem.

## 1.13.0

- **Trainer: accepting without the game.** When you're a refusal and
  haven't made the game, "Why accept or refuse" now says what your roll
  holds toward it (a partial match like 1-2 in Ship Captain Crew, or
  nothing), your exact chance of making it with 2 rolls left, and how
  every roll holding the same does accepting and refusing from your seat.
  It also compares the game's other partial matches (e.g. Monterey's 3-4,
  with two ways to finish, is worth accepting; most single-out starts
  aren't).
- **Accepting without the game (proposed, `/design/accept-without/`).** A
  game-page section with the same figures for every holding: from either
  refusal seat, at 3 or 6 players, with a verdict. New generated table
  `src/strategy/accept-odds.ts` (`npm run generate:accept-odds`: every
  roll played 200 rounds each way against solid bots, for both Monterey
  rule sets).
- **Trainer: Boss, after the Boss comes up.** The situation now names the
  call, the Boss's roll as the table saw it, what still shows after the
  secret roll ("at least three 4s"), who has already taken their last
  roll and who rolls after you, and the worst final hand so far (beat it
  and you're safe). Each seat says whether that player stood or rolled,
  or still has their last roll to come.
- **Boss hands name their faces** everywhere they're described: "two
  pair, 6s and 2s", "a full house, 6s over 1s". The engine keeps the
  Boss's opening roll on record (`bossRoll`).

## 1.12.0

- **Trainer: why accept or refuse.** A refusal's result now shows where
  refusing leads: how often the 2nd refusal accepts and your chance then,
  and each second call the Hammer makes with your chance in it. A "Why
  accept or refuse" section answers from that situation's playouts: the
  Hammer called it, so they probably have it; the 2nd refusal only accepts
  with a good hand; the Hammer picks the second call for their own roll;
  and the sum. Refusals now play 2,000 rounds (was 600).
- **Trainer: situation codes.** Every situation shows a short code (e.g.
  `R-AMCY54`) and a "Copy link" button; the link opens that exact
  situation, so a screenshot is enough to find it again.

## 1.11.0

- **Trainer: call order.** A new practice for when your roll plays two
  games well (each 10% or less to take the pencil at 3 players): call one
  first, and the other if it's refused. Which goes first? Each order is
  played out 3,000 times at a 2–4 player table with your planned second
  call, and the result shows how often the first call is accepted or
  refused and your chance in each case, with questions on why the order
  matters.

## 1.10.1

- **Fix: calling vs barking at bigger tables.** The Hammer's options in the
  trainer and in Play's hint compared each call's chance of the pencil at a
  3-player table with a bark at the real table size, so at 5 players a bark
  (27%) could look better than calling (30%) when the call was really about
  16%. Every option, the bark included, is now played out by solid bots at
  the real table, refusals and second calls included.
- **Trainer audit** (450 situations checked against the exact and generated
  odds, plus a rules review):
  - **Sudden death showed 0% for everything.** After parity a pencil ends
    the game, and the playouts counted that as "no loser". They now count
    the player who took it, in the trainer and in Play's hints.
  - **Missing options:** "Take the tie" when you're tied at the bottom
    (Razzle could leave it out); the call that does best against the bots;
    Boss keeps other than the whole hand (one pair of two pair, three of a
    kind from a full house, or the exact best keep).
  - **Duplicate options:** keeps worth the same are shown once (in Razzle,
    1-1-6 and 1-6-6 are both three 6s), and a full house coming up no
    longer offers "roll 0" next to Stand.
  - **Wording:** hands count the dice already kept (7's, Pairs); a 2-player
    second call names the one refusal; "missed it too: make the game and
    you're safe" instead of "beat: no game"; tied at the bottom says so.
  - **Rolls left:** playing from the bottom, every seat shows its hand and
    how many rolls it has left (or "all day", or in the cup), and the hand
    you have to beat says how many rolls it has to answer with.
  - **The Boss's secret dice** in the playouts are now ones a Boss would
    come up with, not any roll.

## 1.10.0

- **Decision trainer (proposed, on the design system for now):** a real
  moment from a game against solid bots, "What do you do?", then every
  option's chance of the pencil, with your pick marked and a verdict: the
  best move, a toss-up, or how many points it cost. Practise everything, or
  just calling, refusing or rolling; a running tally counts your best picks
  and the pencils given away. It gets its own page once approved.
- **Fix: no standing on a missed game.** A player who hasn't made the game
  rolls until they make it or run out of rolls. The engine let you stand on
  a miss once every other miss was out of rolls, so Play, its hints and the
  trainer offered "Stand" with rolls left (e.g. 10-4 with 2 rolls left).
- **"Roll the kicker":** once your dice make the game, the only roll left is
  the kicker, so hints and the trainer now say "Roll the kicker" instead of
  "Keep 2-3-5".
- **Boss: roll, then decide.** The Boss always takes the secret roll first
  (keeping all five rolls nothing) and decides whether everyone comes up
  after seeing it. Play no longer offers "Come up" or "Pick 'em up" before
  the roll, and its hint weighs the keeps: your hand alone, your hand and its
  highest die, or all five. Solid bots keep only their hand and roll the rest
  (three 4s and a 6: roll two dice, since two dice improve trips 16 times in
  36 and one die only 12).
- **Boss: net pencils.** Picking 'em up never costs a pencil, but coming up
  hands one to someone else, so the Boss's choices (the secret roll, then
  come up or pick 'em up) are scored in net pencils: the pencils that go to
  someone else, minus yours, per 100 rounds. The trainer deals them that
  way, Play's hint shows it, and solid bots come up when their exact chance
  of taking the pencil is under 50% (it was "two pair or better").

## 1.9.0 (unreleased)

- **Your game is saved:** a game at [Play](/play) is kept in this browser
  after every move, so a refresh, a closed tab or leaving the table doesn't
  lose it. Set the table offers to pick it up where you left off (round,
  players still in, the pot and your pencils); a new game replaces it, and a
  finished one is cleared.
- **Screen readers:** the Hammer in the order of play is announced again.

## 1.8.0 (2026-11-04)

- **The pot:** in [Play](/play), everyone puts $5 in the pot to start, the
  pot shows beside the round number, and the last player standing takes it.
  At the end you see how much you're up or down.
- **Parity, your way:** when you set the table, pick what happens when
  everyone left has 2 pencils: **a loss is out** (pencils go back, and the
  next pencil puts a player out; most tables play this way) or **buy in
  again** (pencils go back, everyone puts another $5 in, and the game
  starts over).
- **Fix:** the game log's last line now names the winner (it read
  " wins the pot!").

## 1.7.0 (2026-11-04)

- **Parity:** when everyone still in has 2 pencils, everyone puts their
  pencils back, and from then on a loss is out. Play follows it, and the
  pencils by each seat show one to lose after parity. The [Rules](/rules)
  and [Glossary](/glossary) say so too.
- **Barking in the Odds Lab:** the barking card now counts the rolls that
  really do better barking than calling, from rounds played out (as on the
  [Barking](/games/barking) page). It used a rule of thumb with two sliders.
- **High or Low:** the [Games](/games) page and each game's page now score
  your roll's call in the variant less likely to take the pencil. A rough
  strength score used to pick it.
- **Tres Away:** the hands worth calling are now the ones the odds say:
  a 3 or more, and four 3s for a strong call. The Odds Lab, the Games page
  and the Tres Away page used fixed score cut-offs (10 or less) that didn't
  match the advice.
- **Easier to read:** on the Games page with a roll entered, the games your
  roll doesn't play were faded so much the text was hard to read; now only
  their dice go grey. The same for the rolls that don't match in the Odds
  Lab's every-roll grid. Links in text are underlined everywhere, not only
  in paragraphs.
- **Rules:** a Tres Away replay starts with the tied player nearest the
  caller's left (the caller, when tied), and everyone puts out one die at a
  time
  time. Barking is always allowed, so it's no longer listed as a house rule.
- **Behind the scenes:** old guesswork code and notes removed; the dice
  data files are a third of the size.

## 1.6.0 (2026-11-04)

- **What’s new:** a page listing every release of the site, newest first,
  read from this changelog at build time (`/changelog`, in the footer).
- **Report a problem:** a short form (`/report`, in the footer) for a bug, a
  rule or number that looks wrong, or an idea. It opens a GitHub issue with
  everything filled in, including the page, version, browser and house
  rules; you check it and submit it there.
- **Design system:** Textarea, ReleaseNotes and ReportForm, approved
  2026-11-04. Field can now tie its label to its control (`htmlFor`).

## 1.5.1 (unreleased)

- **Nothing changes on the site:** release dates in this changelog and the
  project's notes.

## 1.5.0 (2026-11-01)

- **Boss replays end like Boss games** (ruled 2026-10-29): when tied worst
  hands replay Boss and two of them tie for the best hand, there's no Boss:
  nobody takes a pencil and the Hammer passes left. Before, the replay
  started over.
- **Taking a tie is an offer** (ruled 2026-10-29): tied for the worst hand,
  you can take the tie on your turn even while the others tied with you can
  still roll. It's a replay only if they all take it too. If one rolls
  instead and climbs off the bottom, you roll on with the rolls you have
  left; if they end up the worst hand, they lose. Play, Rules and the
  Glossary say so, and the bots play it.
- **Tres Away replays go one die at a time** (ruled 2026-10-30): when tied
  highest scores replay, nobody sets the pace; everyone puts out one die
  per turn. The main game keeps the caller's pace.

## 1.4.2 (2026-11-01)

- **Nothing changes on the site:** release dates in this changelog, the
  rule for merging stacked pull requests, and the project's notes.

## 1.4.1 (2026-10-23)

- **Your seat no longer covers the table:** in Play your seat sits right
  under the call and the latest move, with the others below it. It used to
  dock to the bottom of the screen on your turn, which on a phone, a tablet
  or a short window hid the seats behind it.

## 1.4.0 (2026-10-23)

- **Hard mode checks your pick as you make it** (ruled 2026-10-22): pick dice
  that aren't the game (or too many, like 5-3-2 for 10-2) and it says "Not a
  valid game", with Roll all five; fix the pick and Show turns on, then roll
  the kicker. Saying you missed means rolling all five, as before.

## 1.3.0 (2026-10-23)

- **A 404 page that plays along:** a cocked die and a stacked pair, an
  apology that names the address you asked for, and a way out: the page
  you most likely meant (a typo like `/rulez` or `/game/10-2`, or a page
  name without its section, like `/1o-2`), a re-roll
  to a random page, or Home.
- **Unknown games get a 400:** `/games/yahtzee` says "Nobody plays that
  game" and points to the games list (or the game you nearly typed).
- **Error pages as table mishaps:** `TableFault` and its catalog (404 cocked,
  400 unknown game, 500 dice off the table) and `DiceMishap` for the
  pictures; approved by the owner 2026-10-22.
- **Glossary:** Cocked Die, Stacked Dice and Off the Table: each is
  re-rolled (ruled 2026-10-22, docs/RULES.md §1).

## 1.2.0 (2026-10-23)

- **Design system site** at `/design`: every foundation, component and
  pattern, live, with a sidebar organized like Ant Design and Material
  (Overview, Foundations, Components in nine groups, Patterns), a filter, a
  status for each piece (approved, proposed, deprecated) and a page per piece.
- **Theme playground** (`/design/theming/`): try colors, fonts, heading sizes
  and corner radius live, with presets, a live contrast check, a switch to
  preview the draft on the whole site, and Copy CSS.
- **Approval before use:** new patterns are registered as proposed and the
  tests block them outside the design system until they're approved.
- **Type roles:** every heading uses one of five roles (display, title,
  section, heading, subheading); eyebrows are one style; no arbitrary sizes.
- **Navigation in three groups** (Learn the game, Get better, Play) in the
  header, the mobile menu and a new footer site map; the path's Next links
  now pass through the Strategy Assistant.
- **Consistency fixes:** one primary button per view on the Games page;
  short rolls-left choices in the Odds Lab; percentages always through
  fmtPct (no more "29%" beside "49.1%"); "Ship, Captain, Crew" spelled one
  way; legible 12px card details; dice colors and every badge or alert
  color from tokens; the game page's variant filter sits by the sections it
  filters; sample rolls no longer print a kicker as text.
- **Approved** (2026-10-22): ChoiceGroup, TextLink and Term, StepPanel,
  Field and EmptyState, NativeSelect, Transport and SpeedPicker,
  CallPlacard, Setup, GameCard, the game page sections and RollBuilder.
- **Coral meets AA:** `pop` is darker in light mode (white on it 4.8:1, it
  on the page 4.7:1, up from 3.55:1); in dark mode text on it is ink (6.2:1).
- Removed unused components (`RollAnalysis`, the empty `Term`).

## 1.1.0 (2026-10-22)

Play, rebuilt to feel like a real table (committed straight to master,
before this workflow):

- The piddle plays out on the felt, roll by roll; the order of play fills in
  beside it and the Hammer token moves down it.
- Video-player controls: pause, step and every speed in view, from Very slow
  to Instant, with Realistic thinking time.
- The call in its own placard; a turn outline that glides from seat to seat.
- Players who missed the game roll on their own, together; safe players'
  dice go in the cup, with the hand they beat.
- The Boss can roll, say "Come up" or "Pick 'em up"; hard mode has you show
  your own game; hints show your chance of the pencil for every option.
- Fixed: a Boss who skipped the extra roll could stall the table.

## 1.0.0

The site before versioning: Learn, Rules, Games, the Odds Lab, the Strategy
Assistant and Play.
