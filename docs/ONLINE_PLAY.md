# Online play: the Phase 4 design

Status: **decided 2026-12-22; milestone 1 built** (1.34.0): the database, its security rules and tests
(`supabase/`), sign-in and the lobby (`src/components/Online`, `src/lib/online.js`, proposed at `/design/online/`),
and the keep-awake job. Nothing is live until the screens are approved and Supabase is set up ("Switching it on"
below).

## What version 1 is

- Private games among friends: you start a game, share an invite link, 2–8 players join, and the game starts when
  you say so.
- Turn-based and asynchronous. Everyone plays when they can. If it's your turn and you're not on the site, you get
  an email with a link straight back to the table.
- Live when several people are on at once: moves appear without a reload.
- Out of scope for version 1: matchmaking with strangers, chat, public profiles, ratings and real money (the pot
  stays play money, as in Play).

## Recommended stack (all free tiers to start)

| Piece | Choice | Free tier (checked 2026-12-19) | Why |
|---|---|---|---|
| Site | **Stay on Gatsby**, one client-only route `/online/*` | (Netlify, as now) | No framework migration; the static pages stay as they are. Gatsby supports client-only routes, so the signed-in app renders in the browser only. |
| Accounts, data, live updates | **Supabase**: magic-link sign-in, Postgres with row-level security, Realtime | 2 projects, 500 MB database, 50,000 monthly active users; **a free project pauses after 7 days with no activity** | One service for auth, data and live updates; the security rules live in the database. |
| Server moves | **Supabase Edge Functions** (Deno) running `src/engine` | About 500,000 calls a month | The engine is pure TypeScript with no dependencies, so the same code checks moves on the server. |
| Email | **Resend**, sending from refusaldice.com | 100 emails a day, 3,000 a month, 3 domains; sending pauses at the cap (no surprise bill) | Simple API, and it supports the one-click unsubscribe header. |

**The free-tier catch:** a Supabase project with no activity for 7 days pauses until someone restores it. A small
daily scheduled job (a Netlify scheduled function that reads one row) keeps it awake. Supabase Pro ($25/month) is the
fix if the site outgrows that.

## How a move works (the server decides everything)

1. A player's browser sends an **intent**, such as `{ game, action: { type: 'refuse' } }`, to the `act` Edge
   Function, with their sign-in token. It never sends state.
2. The function loads the game's full state, checks that it's this player's move, and applies it with the engine's
   `applyAction`. An illegal move is rejected with the engine's message.
3. **Dice are rolled on the server.** The engine's dice source is seeded from a cryptographically secure random
   number for each game, and the seed and source state stay in a table that no player can read.
4. The function saves the new state, plus one **view per player** (`viewFor`): their own dice, and only what they're
   allowed to see of everyone else's.
5. Realtime pushes each player's new view to their browser. Turn emails go out to whoever must act next and isn't on
   the site.

Bots keep working as now: a seat can be a bot, played by the same function with `botActionFor`.

## Data (Postgres, row-level security on every table)

- `profiles`: the display name and email settings (turn emails on or off, and how often).
- `games`: status (lobby, playing, finished), house rules, created by, created at.
- `seats`: game, player, seat number, whether it's a bot.
- `game_state`: the full engine state, including the dice source. **No player can read it**: only the Edge Function,
  using the service key.
- `player_views`: one row per game and player, holding `viewFor`'s output. **A player can read only their own row.**
- `moves`: the log of intents, for replays, debugging and disputes.
- `email_log`: what was sent and when, for debouncing and unsubscribe.

Hidden dice are protected by the database rules, not by the page hiding them. A player's browser never receives
another player's hidden dice.

**Audited 2026-12-19 (1.29.1):** `viewFor` passes the `phase` through whole, but phases hold only dice *positions*
and counts (Tres Away hands, the Boss's `bossDice` and `hidden`), and `bossRoll` is the roll everyone saw before the
secret one. The secret rolls are logged as `hidden` and redacted. `engine-hidden-info.test.ts` checks it over seeded
games with every phase: scrambling the dice a viewer can't see never changes their view, and a whitelist of each
phase's fields fails on any new field until it's checked.

## Turn emails

- Sent only when it's your move and you haven't been on the site for a few minutes (Realtime presence).
- Debounced: at most one email per game every 15 minutes or so, and none while you're active.
- The link is a signed magic link that drops you at the table, signed in.
- Every email has a one-click unsubscribe (the `List-Unsubscribe` header) and honours your settings.
- At 100 emails a day on the free tier, that's plenty for friends' games. The site should show a notice if the cap
  is ever hit.

## Games that stall

- Each turn has a generous clock, say 48 hours. After it runs out, a reminder email goes out. After a second, the
  table can vote to let a bot play that seat.
- A finished game stays readable, as a history, along with the post-game review.

## Milestones

1. **Accounts and a lobby:** sign in by email, start a game, invite by link, take seats. _Built 2026-12-22 (1.34.0);
   starting a game moves to milestone 2, which creates its engine state on the server._
2. **Play a game online:** the `act` function, the redacted views, live updates, and the table UI reused from Play.
3. **Turn emails:** presence, debouncing, signed links, unsubscribe.
4. **Polish:** turn clocks, bot replacement, rematch, finished-game history, the post-game review.

Each milestone is its own pull request, with tests. The security rules get tests that sign in as one player and try
to read another's dice.

## Decisions (owner, 2026-12-22)

1. **Framework:** stay on Gatsby, with a client-only `/online` section.
2. **Supabase:** the free tier, kept awake by a daily scheduled function (`netlify/functions/keep-awake.mjs`); Pro
   only when needed.
3. **Email:** Resend, sending as `turns@refusaldice.com`.
4. **Who can play:** invite-only games among friends for version 1.
5. **Names:** a display name picked at sign-up, suggested from the email's first part (the default; not asked).

## Built so far

- `supabase/migrations/`: the tables (`profiles`, `games`, `seats`), row-level security (you read your own
  profile, the games you sit in and your tablemates' names; signed-out visitors read nothing), and every change as a
  function that checks who's asking: `set_profile`, `create_game`, `game_preview`, `join_game`, `add_bot`,
  `remove_seat`, `leave_game`, `cancel_game`, `update_game`, `ping`. A change to a game's seats touches the game's
  row, which players watch through Realtime (Realtime can't filter deletes).
- `supabase/tests/`: `npm run test:db` (part of `npm test`) loads the migrations into PGlite, a Postgres that runs
  in Node, with a stand-in for Supabase's auth, then signs in as each player and checks what they can and can't see
  and do. Jest can't load PGlite's WebAssembly, so it runs on Node's own test runner.
- `src/lib/online.js`: the Supabase client and the calls; `src/components/Online/`: the screens (proposed).

## Switching it on (owner's steps)

1. **Supabase:** create a free project (any region near your players). In its SQL editor, run
   `supabase/migrations/20261222000000_lobby.sql` (or link the folder with the Supabase CLI and `supabase db push`).
2. **Supabase Auth → URL configuration:** Site URL `https://refusaldice.com`; redirect URLs
   `https://refusaldice.com/online/**` and `http://localhost:8000/online/**`.
3. **Resend:** add the domain refusaldice.com and the DNS records it lists where the domain's DNS lives; create an
   API key. **Supabase Auth → SMTP settings:** host `smtp.resend.com`, port 465, user `resend`, the API key as the
   password, sender `turns@refusaldice.com`. (Supabase's built-in email only sends a few sign-in emails an hour.)
4. **Netlify → Site configuration → Environment variables:** `GATSBY_SUPABASE_URL` and
   `GATSBY_SUPABASE_ANON_KEY` (Supabase → Project settings → API: the project URL and the anon public key). Never the
   service-role key. Redeploy.
5. Approve the online screens at `/design/online/`; the `/online` page then goes in.
