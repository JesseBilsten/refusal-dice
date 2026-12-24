# CLAUDE.md

Guidance for Claude (and humans) working in this repo. Product direction lives in **[ROADMAP.md](ROADMAP.md)**. Read it before starting feature work, and update it when a phase ships or a decision changes.

## What this is

**Refusal Dice** is a site that teaches the bar dice game Refusal and helps players improve, by explaining the rules and the odds behind each decision. Planned additions: a game against AI opponents, and online turn-based play with email turn alerts.

## Commands

```bash
npm ci            # install from the lockfile (preferred over npm install)
npm run develop   # dev server at http://localhost:8000 (GraphiQL at /___graphql)
npm run build     # production build into /public
npm test          # Jest, then npm run test:db (the database rules on PGlite)
npm run typecheck # tsc over the TypeScript engine
npm run format    # Prettier
```

Run `npm run typecheck`, `npm test` and `npm run build` before calling work done. A change isn't verified until the build passes. Branching, versions and pull requests: [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Stack

- **Gatsby 5** (static site generation), **React 18**
- **Tailwind CSS 3** + **shadcn/ui** (JavaScript variant, `components.json`; generated components live in `src/components/ui/`)
- **Radix UI** primitives, **lucide-react** icons, **framer-motion** for animation
- **Jest** for tests
- Hosting: **Netlify**, configured by `netlify.toml` (build `npm run build`, publish `public`; Gatsby's Netlify adapter is installed automatically).
- Node: `.nvmrc` pins **24** (LTS). Gatsby 5 supports Node 18–25.
- CI: GitHub Actions (`.github/workflows/ci.yml`) runs `npm test`, `npm run build` and checks that regenerated `src/data` is committed, on every push to `master` and every PR.

## Layout

```
src/
  pages/            Gatsby file-based routes (one file = one URL)
  templates/        game-detail.js → /games/<id>; design-doc.js → /design/<id> (both created in gatsby-node.js)
  components/       App components; ui/ = shadcn primitives; nav-items.js = site navigation
                    Page/ = the page kit: Page (reading | tool | wide), PageHeader, Panel, Stat, PageTabs, Chip, ChoiceGroup,
                            StepPanel, Field, EmptyState, TextLink, Term
                    Table/ = Seat, one player at the table (tutorial and Play); Standings, the ranking pattern; SeatRing, the table from above
                    Settings/ = site-wide settings (theme, 3D dice, sound, house rules): Settings block, SettingsMenu (header gear);
                                useHouseRules() feeds the visitor's house rules to every odds figure that depends on them;
                                useTableSize() is their table's size (2–8), shared by the Games page, game pages, the Odds Lab's game odds, the Barking guide and the Strategy Assistant
                    Trainer/ = the decision trainer (trainer-model.ts: situations from seeded bot games, grading)
                    Play/ = full games against bots (play-model.ts is the pure side; saved-game.ts keeps the game in progress in
                            localStorage): TableControls, CallPlacard, Setup, HintCard
                    Games/ = the Games page's GameCard; GameDetail/ = a game page's analysis sections
                    Home/ = the home page's animated round (RoundStory)
                    OddsLab/ = the Odds Lab tools: KeepAdvisor, GameOdds, EveryPossibility, the roll builder; situations-catalog.js
                    Dice/ = the dice kit: Die, Hand (game + kicker groups), DiceGroup, RollInput; opt-in 3D and sound
                    Tutorial/ = the /learn guided round (script.ts holds its scripted dice)
                    Odds/ = the odds-decision pattern (verdict, comparison bars, outcome grid, math, questions)
                    Online/ = online play (proposed): Account (sign-in, display name), Lobby (games, invites, a table
                              waiting to start), index (the signed-in app, talking to Supabase through lib/online.js)
  design-system/     The live design system (/design): registry.js (every component and its status), examples.jsx,
                    guides.jsx (Overview, Foundations), ThemePlayground.jsx + theme-draft.js, DesignLayout, DocPage
  lib/
    games-config.js     SINGLE SOURCE OF TRUTH for the game list and metadata (CommonJS; also used by gatsby-node.js and generators)
    game-validation.js  Rules facts for the Odds Lab and game pages: game matching, kickers, High/Low variants (analyzeRoll), specialty scoring; no strategy
    roll-query.js       Odds Lab query engine: exact odds for any dice requirement, plus share-link encoding/oddsLabPath (pure, CommonJS)
    utils.js            cn() class merger
    analytics.js        track(name, data): Umami events (cookieless; the script tag is in gatsby-ssr.js, live domain only);
                        never send dice, picks' details or anything personal
    seo.js              Seo: each page's <head> (title, description, canonical, share preview); every page and template
                        exports `export const Head = ({ location }) => <Seo title=… description=… path={location.pathname} />`
  data/             Generated JSON + the generator scripts
  __tests__/        Jest tests
  styles/global.css Tailwind layers + CSS color tokens (light/dark)
```

### Game engine (`src/engine/`, TypeScript)

```
src/engine/
  types.ts         Die, Call, HouseRules (incl. montereyLoneKeep), EngineError
  dice-source.ts   Seeded (mulberry32) or scripted dice; pure
  rules/           Kicker games (making the game, kicker totals, legal keeps: keepProblem / isLegalKeep, a cycle's loser) and
                   specialty-games.ts (Tres Away score, Razzle score, Boss poker hands)
  round/game.ts    Full game: createGame / applyAction (reducer) / viewFor (hidden info)
  round/standings.ts  The table ranked from public info: bottom, all day (out of rolls), in the cup (safe)
  index.ts         Public API; import from '../engine'
```

All ten games are playable. Kicker games and Razzle use the `play` phase, played from the bottom: only the worst hand rolls (`bottomTurn`) until it climbs off or runs out of rolls; Tres Away (`tresAway` phase: `putOut`/`roll`, caller-paced) and Boss (`boss` phase: hidden Boss roll, `comeUp`/`dontComeUp`) have their own phases. `viewFor` hides what a player mustn't see, including redacting other players' hidden rolls from the log.

### Strategy (`src/strategy/`, TypeScript)

```
src/strategy/
  make-odds.ts   Exact chance of making a kicker game with the best legal keeps (situations.ts's solver)
  situations.ts  Exact keep-or-roll odds for any goal (make a game, beat a kicker, Razzle and Boss hands);
                 only legal keeps, tracking the dice already kept (locked), under the house rules given
  tres-away.ts   Exact best Tres Away put-out (lowest expected score)
  bots.ts        "Solid" bot: call, refuse and play decisions for every game (botAction); calls and refusals read call-odds.ts
  call-odds.ts   GENERATED (npm run generate:call-odds): per table size (2–8), roll and call, the Hammer's chance of the pencil when
                 everyone plays it (CALL_ODDS_BY_SIZE; callLoss/callOddsSize read it, tableSize(state) gives the size);
                 Monterey again under the lone 3 or 4 house rule (CALL_ODDS_LONE_KEEP)
  seat-odds.ts   GENERATED (npm run generate:seat-odds): each seat's chance of the pencil with random dice, 2–8 players (a bark = the last seat),
                 for both rule sets
  hammer-odds.ts GENERATED (npm run generate:hammer-odds): per roll and table size (2–8), the recommended call's (chooseCall's)
                 chance of the pencil, refusals played out; also without 10-4, and the call that does best against the bots
                 (often a decoy, called to be refused), for both rule sets (HAMMER_TABLES); bark.ts reads it (hammerCall,
                 barkTable) to set calling against a bark
  simulate.ts    Seeded Monte Carlo through the engine: your chance of the pencil per decision
                 (simulateHammer, simulateRefusal); common random numbers across options
  holdings.ts    What a roll holds toward a kicker game (made, a partial match and its keep, nothing) and its exact make chance
  accept-odds.ts GENERATED (npm run generate:accept-odds, about half an hour): per kicker call, refusal seat (1st, 2nd) and table
                 size (3, 6), each holding's chance of the pencil accepting and refusing, for both rule sets; read by
                 accept-without.ts (acceptOddsFor, acceptOddsOf) for the trainer and the game pages
  comebacks.ts   Exact second calls over every roll: the recommended call, then its best call once that game is refused
                 (comebackTable, comebacksAfter, comebackOf); feeds the comeback tables on game pages and the Strategy Assistant
```

Simulated odds mean "against (and as) solid bots". Show the sample size and that assumption wherever they appear. Strategy code may only read what its player could see.

## Design system

**The live design system is `/design`** (`src/design-system/`), modelled on Ant Design and Material: Overview, Foundations (color, typography, layout, shape, motion, icons, writing style, accessibility, the theme playground), Components in groups, and Patterns. Rules in prose: **[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)** (the `design-system` skill).

- `src/design-system/registry.js` lists every component file with its status (approved, proposed, deprecated); it drives the site's sidebar and pages (gatsby-node.js) and the tests.
- `src/__tests__/design-system.test.ts` fails when: a component file isn't registered; code outside the design system imports a proposed or deprecated component; a component has no live example (`examples.jsx`) or `liveAt` page; a page or template defines its own component or renders a raw button, input, select or table; a color isn't a token; a text size is arbitrary or above 2xl; a heading lacks a type role; copy says "click" or misspells a game.
- Build UI from the shared kits so updating a component updates it everywhere:
  - dice: `Hand`, `RollInput` and `Die`; never render a roll as text;
  - odds: the `explain-odds` skill;
  - `ui/` primitives and color tokens; headings use a type role (`text-title`, `text-section`, `text-heading`, `text-subheading`, `text-display`) or `eyebrow`.
- When a pattern repeats, extract it into a kit instead of copying it, and register it as proposed for the owner to approve.
- Try theme changes in the playground (`/design/theming/`), not by editing tokens blind.

## Code style

- **Prettier:** no semicolons, single quotes, ES5 trailing commas (`.prettierrc`). Some older files (`game-validation.js`, `gatsby-node.js`) still use semicolons. Follow the file you're in, and format files you substantially rewrite.
- **Components:** function components + hooks; `.jsx` for components, `.js` for pages (existing convention). PascalCase component files or `Component/index.js` folders.
- **Imports:** use relative imports. `jsconfig.json` declares an `@/` alias for editors, but Gatsby's webpack isn't configured for it, so `@/` imports fail the build.
- **Styling:**
  - Tailwind utilities only.
  - Use the semantic color tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `border-border`, …) from `tailwind.config.js`/`global.css`, never raw hex values.
  - Dark mode is class-based (`darkMode: 'class'`); check that every new UI works in both themes.
  - Merge classes with `cn()` from `src/lib/utils.js`.
- **UI primitives:** reuse `src/components/ui/*` before writing new ones; add new shadcn components with the shadcn CLI (JS, not TSX) so they match.
- **Navigation:** always use Gatsby `<Link>` or `navigate()`. Never `window.location.href` for internal routes. For a link that looks like a button, use `<Link className={buttonVariants({ variant, size })}>`. Add new pages to `src/components/nav-items.js`, which feeds both the header and the mobile menu.
- **Game metadata:** import from `src/lib/games-config.js` (`GAMES`, `CALLABLE_GAMES`, `KICKER_GAME_IDS`, `GAMES_MAP`, `getGameName`, `getGameFullName`, `formatCallLabel`, `fmtPct`). Never redefine a local `GAMES` array. (The one exception left is inside `game-validation.js`, which can't import it until the engine split.)
- **SSR safety:** Gatsby renders pages in Node at build time. Guard `window`, `document` and `localStorage` access (`typeof window !== 'undefined'` or inside `useEffect`), and wrap storage access in try/catch.
- **Accessibility:**
  - Interactive elements are real buttons/links with labels.
  - Information isn't conveyed by color alone (pair strength colors with text).
  - Keep the skip-link and focus rings.
  - Mobile-first; test at phone width.

## Engine & strategy rules (important)

- **The engine is pure.** No React, DOM, Gatsby, network or `Math.random()`. Randomness comes from an injected, seedable RNG so games are reproducible in tests and replays. The same engine will run on the server for online play.
- **The engine is TypeScript** (`.ts`, `strict`). Gatsby compiles it natively. Jest compiles it with `babel-jest` using an **inline** config in `jest.config.js`. Don't add a project-level `babel.config.js` or `.babelrc`, because Gatsby would pick it up and change how the site builds. Engine tests are `src/__tests__/engine-*.test.ts`.
- **Model the game as an explicit state machine:** `(state, action) → state`, with per-player views that hide other players' dice. UI, bots and the server all go through the same action interface.
- **House rules reach every figure.** Strategy functions that depend on a house rule take it as an argument (`rules`); UI reads it with `useHouseRules()`, the engine from `state.rules`. A rule that changes generated odds needs those tables generated for each setting (see `RULE_SETS` in `generate-hammer-odds.ts`).
- **Rules changes need tests.** Any change to game matching, kicker comparison, tie handling or round flow gets a Jest test with concrete dice. Add the test first if you can.
- **Present decision odds with the odds-decision pattern** (`src/components/Odds`). Follow the `explain-odds` skill (`.claude/skills/explain-odds/SKILL.md`). Improve the pattern there rather than building a one-off. Link to the Odds Lab (`OddsLabLink`, prefilled through `oddsLabPath` in `roll-query.js`) wherever the odds are more involved than the screen shows.
- **Odds shown to users must be computed, not guessed.** Prefer exact enumeration (252 sorted rolls / 7,776 ordered) or seeded Monte Carlo with stated sample size. Label anything heuristic as such in the UI.
- `roll-query.js` is CommonJS (`module.exports`) so Jest can load it without a Babel config; Gatsby/webpack imports it fine with named imports. Its game presets must keep matching `checkGame`; the Jest suite enforces this on all 7,776 rolls.
- **Game odds are computed, never typed in.** `SINGLE_ROLL_ODDS` in `game-validation.js` counts each kicker game with `checkGame` over all 7,776 rolls. A hardcoded copy once left 10-3 at 53.43% instead of 63.85%.
- **Data generators must be deterministic.** Use a seeded PRNG (see `src/engine/dice-source.ts`), never `Math.random()`, and no timestamps in the output, so regenerating only changes what the logic change caused.
- `game-validation.js` is loaded both as ESM (Gatsby) and CJS (Node generators, Jest via `jest-strip-esm-export.js`). Keep both export styles working until it's split into `engine/` + `strategy/`.

## Generated data

- `src/data/unique-rolls.json` (252 unique rolls and the games each plays) and `src/data/roll-game-matrix.json` are **generated** (`npm run generate:unique-rolls` makes both). **Don't hand-edit them.**
- `gatsby-node.js` `onPreBootstrap` regenerates the matrix when the MD5 hash of `generate-roll-game-matrix.js`, `game-validation.js` or `unique-rolls.json` changes (metadata in `src/data/.cache-metadata/`, which is gitignored).
- Commit regenerated JSON together with the logic change that caused it.
- Precomputed odds tables (Phase 2) follow the same pattern: generator script + hash check + committed output.
- `src/strategy/call-odds.ts` is generated by `src/data/generate-call-odds.ts` (`npm run generate:call-odds`, about 3 hours on all cores for the 7 table sizes; too slow for the build). Regenerate and commit it whenever the engine's rules or the bots' **play** change. A test checks it covers every roll and call.
- `src/strategy/seat-odds.ts` likewise (`npm run generate:seat-odds`, about a minute); it also depends on the bots' **calls and refusals**, so regenerate it after `call-odds.ts`.
- `src/strategy/accept-odds.ts` likewise (`npm run generate:accept-odds`, about half an hour); it depends on the bots' calls, refusals and play, so regenerate it after `call-odds.ts`.
- `src/strategy/hammer-odds.ts` likewise (`npm run generate:hammer-odds`, about 80 minutes on all cores, both rule sets); it depends on everything the bots do, so regenerate it last, after `seat-odds.ts`.

## Game domain cheat sheet

**Authoritative rules: [`docs/RULES.md`](docs/RULES.md)** (the engine and its tests follow it; player-facing pages must agree with it). Player-facing copy: `src/pages/rules.js`, `src/pages/games.js`, `src/pages/glossary.js`.

- **Players and setup:** 2–8 players, 5 dice each.
- **Piddle:** everyone rolls one die; the highest roll gets the **Hammer**.
- **Each round:**
  1. Everyone rolls and hides their dice.
  2. The Hammer **calls** a game, or **barks** (passes the Hammer left without playing).
  3. The **1st refusal** (Hammer's left) accepts or refuses. If they refuse, the **2nd refusal** (two seats left) accepts or refuses.
  4. If either accepts, everyone plays the call. If both refuse, the Hammer makes a **second call**: a *different game* (not just another variant), with no refusals.
  5. Reveal. The worst hand/**kickers** takes a **pencil** and gets the Hammer next.
- **Kicker** (singular): all the dice left after making the game, as one total. It's re-rolled whole, never in part. Write "a kicker of 6+1", not "kickers".
- **Keeping:** only dice toward the game, and kept dice stay kept (RULES.md §3.1). The 10s come in one roll (nothing to keep until made); Ship Captain Crew keeps 1-2 or 5-6; Monterey 2-3, 3-4 or 4-5 (a lone 3 or 4 under the house rule); 7's and Pairs one pair. Kept dice are part of the game (a kept pair stays a pair: pass the kept positions to `evaluateKickerHand`/`makesGame`, `keptAt` reads them back), and a made game's dice can't be re-rolled. Boss may pick up any dice that still leave a hand beating the table (`bossKeepProblem`, §3.3).
- **Ties:** with 3+ players, the tied losers replay; with 2 players, no pencil is taken and the Hammer passes.
- **End:** 3 pencils = out; last player standing wins the pot. **Parity** (everyone left has 2 pencils): pencils go back and a loss is out (`rules.parity`, default `'sudden-death'`; or `'buy-in'`: everyone antes again). **Pot:** everyone antes `rules.ante` ($5) at the start; the winner takes `state.pot`.
- **Games** (ids from `games-config.js`):
  - `10-2`, `10-3`, `10-4`, `ship-captain-crew`, `monterey`, `vegas` (7's) and `pairs` have high/low variants.
  - `razzle` (1s wild; most of one number, higher face breaks equal counts), `boss` (poker hands) and `tres-away` (lowest total, 3s = 0) are specialty games with no variant.
  - `barking` is a non-game entry used for the bark option.

## Git & workflow

**Follow [docs/WORKFLOW.md](docs/WORKFLOW.md) for every change.** In short:

- Remote: `git@github-jessebilsten:JesseBilsten/refusal-dice.git`. Always use the `github-jessebilsten` SSH alias; commits must be authored as `jessebilsten <jesse@bilsten.net>`.
- **Never commit to `master`** (the default branch, and the live site: Netlify deploys every push). Every change gets a branch: `feature/…`, `fix/…`, `chore/…`.
- **Every pull request bumps the version** in `package.json` (major.minor.patch: breaking / new / fix) and adds its entry to `CHANGELOG.md`. CI fails a pull request that doesn't.
- Commit messages: Conventional Commits, matching history (`feat:`, `fix:`, `refactor:`, `chore(deps):`, …).
- Push the branch and open the pull request with `gh pr create`. **The owner merges**: never merge, and never push to `master`, without their OK in the conversation.
- **New UI needs approval before it's used:** register it as `proposed` in `src/design-system/registry.js` with a live example; only the owner approves it (then set `status: 'approved'`). The tests block proposed components outside the design system.
- Don't commit `/public`, `.cache` or `node_modules`.
- **Sessions:** start with `/session-start`, end with `/handoff` (personal skills in `~/.claude/skills`, synced by chezmoi; the ground-truth script is configured in `.claude/ground-truth.conf`). This project's settings for them:
  - **Trackers:** open work is `ROADMAP.md` (in place of `BACKLOG.md`). Questions for the user go in its "Open questions", game-rule questions in `docs/RULES.md` §6 (in place of `questions.md`); rulings go in its "Decision log", game-rule rulings into `docs/RULES.md` itself, with the date.
  - **Handoff rule:** commit the handoff on the working branch; push only with the user's OK.
  - **Extra check:** `master` is the live site, so the latest CI run on it should be green (`gh run list -L 1 --branch master`).
  - **Handoff and lessons:** `notes/handoff.md` (live), `notes/handoff-archive.md`, and @notes/lessons.md.

## Online play (Phase 4, in progress)

- **Backend:** Supabase (magic-link auth, Postgres with row-level security, Realtime, presence, Edge Functions).
- **Email:** Resend, sending as `turns@refusaldice.com` (also Supabase Auth's SMTP for sign-in links).
- **Site hosting:** stays on Netlify.
- **Server authority:**
  - Dice are rolled server-side with a cryptographically secure RNG.
  - Clients send intents, never state.
  - Hidden dice must never be readable by other players, enforced by row-level security and per-player views, not by UI hiding.
- **Turn emails:**
  - Send only when it's your turn and you're not present.
  - Debounce, include a signed deep link, honor notification preferences, and include a one-click unsubscribe link (List-Unsubscribe header).
- **Secrets:** go in Netlify/Supabase environment settings, never in the repo. Only public keys (e.g. the Supabase anon key) may be exposed to the client.
- **Framework (decided 2026-12-22):** the site stays on Gatsby; online play is a client-only `/online` section.
- **Built:** `supabase/migrations/` (tables, row-level security, every change as a checked function), tested by
  `supabase/tests/` (`npm run test:db`, PGlite on Node's test runner, part of `npm test`); `src/lib/online.js` (the
  client, reading `GATSBY_SUPABASE_URL` and `GATSBY_SUPABASE_ANON_KEY`); `netlify/functions/keep-awake.mjs`. A schema
  change is a new migration file plus tests that sign in as each player. Design and setup: `docs/ONLINE_PLAY.md`.
