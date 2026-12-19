# Handoff archive

Earlier `notes/handoff.md` files, newest first, word for word. Not read at session start; search it when needed.

# Handoff (2026-11-01 08:45 PST)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] **This handoff is on `chore/handoff-2026-11-01` (1.5.1, docs only): LOCAL ONLY until the owner OKs the push.** Then `git push -u origin chore/handoff-2026-11-01` and `gh pr create` (base `master`). The owner merges (`! gh pr merge <n> --merge`), then tag `v1.5.1` and delete the branch.
2. [refusal-dice] Check that CI on `master` for v1.5.0 (run 41327216523, the #13 merge) went green: `gh run list -L 1 --branch master`. It was still running at 08:38 PST.
3. [refusal-dice] `ROADMAP.md` Phase 2 item 8 (the rest of the odds audit), unless the owner picks a new feature. Fresh branch from `master`, version bump, CHANGELOG entry.

## Waiting for the user
- Push OK for this handoff branch (project handoff rule).
- Old branches on GitHub (`codex/find-and-fix-an-important-bug`, `codex/update-npm-packages-to-latest-versions`, `feature/bootstrap-to-tailwind-shadcn` (merged in #7), `feature/unified-components`, `upgrade/gatsby-5-and-deps`, `gatsby` (Netlify's branch before 2026-10-17)): offered to check each against `master` and delete the merged or replaced ones; no answer yet.
- `docs/RULES.md` §6 has no open questions. One [inferred] detail remains: in a Tres Away replay, the tied player nearest the caller puts out first (§3.2).

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` (not running at 08:38 PST) | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-10-29 → 2026-11-01)
- Done:
  - Rulings (docs/RULES.md, ROADMAP decision log): Boss replay tie for the best hand = no Boss; taking a tie is an offer every tied player must take (one who rolls instead and ends worst loses; one who climbs off sends the offerers back to rolling, `reopenTie`); Tres Away replay goes one die at a time; tied with equal rolls, start at the Hammer, clockwise (engine already did). Making the game in any order; Boss comes up in fixed order (both already enforced).
  - PR #12 merged (v1.4.2) and PR #13 merged (v1.5.0, the three engine rule changes + three table regenerations); both branches deleted, both tagged.
  - Comeback test adjusted: since tie offers, 7's Low edges out 10-4 Low after Monterey Low (10-4 Low still first after 10-3 Low).
- Unfinished:
  - A missed kicker game still can't take a tie while another miss can roll (kept as before; the owner's ruling was about tied hands). Ask if it comes up.
  - One build ran in the repo by mistake (2026-10-29); if `npm run develop` misbehaves, `npx gatsby clean`.
  - Outside this repo (carried from 2026-10-21): hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: in `notes/lessons.md` (auto mode blocks `gh pr merge`; batch rulings before regenerating tables; `${var/…}` trips the safety check).

# Handoff (2026-10-29 07:40 PDT)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] **PR #12 (`chore/handoff-2026-10-23`, 1.4.2, docs only, CI green) waits for the owner to merge.** After the merge: `git checkout master && git pull`, `git tag v1.4.2 && git push origin v1.4.2`, delete the branch (`git push origin --delete chore/handoff-2026-10-23`, `git branch -d chore/handoff-2026-10-23`). The next handoff goes on the next working branch.
2. [refusal-dice] `ROADMAP.md` Phase 2 item 8 (the rest of the odds audit), unless the owner picks a new feature. Fresh branch from `master`, version bump, CHANGELOG entry.

## Waiting for the user
- Old branches on GitHub (`codex/find-and-fix-an-important-bug`, `codex/update-npm-packages-to-latest-versions`, `feature/bootstrap-to-tailwind-shadcn` (merged in #7), `feature/unified-components`, `upgrade/gatsby-5-and-deps`, `gatsby` (Netlify's branch before 2026-10-17)): offered to check each against `master` and delete the merged or replaced ones; no answer yet.

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-10-23 → 2026-10-29)
- Done:
  - Deleted the `tailwind-migration` branch on GitHub (last commit `42e626c`, restorable with `git push origin 42e626c:refs/heads/tailwind-migration`); opened PR #12 for the 2026-10-23 handoff.
  - Ruled 2026-10-29 (RULES §3.1, §6 question 6): making the game has no fixed order; each player rolls when they like. No engine change (`rollers` already allowed it). Also ruled: Boss players come up in a fixed order from the Boss's left, like Tres Away (§3.3, question 5); the engine already enforced it.
  - Moved the refusal-dice conversations (`31bcb671`, `216403c4`) and memories (Netlify deploy, better bots; git accounts copied) from `~/.claude/projects/-Users-jessebilsten-Projects-Code/` to `~/.claude/projects/-Users-jessebilsten-Projects-Code-refusal-dice/`, so `claude` started in this repo lists them. The stale copy left in the old folder was deleted 2026-10-29 with the owner's OK.
- Unfinished:
  - Outside this repo (carried from 2026-10-21): hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: in `notes/lessons.md` (`ls` is `eza`: use `/bin/ls --` for names starting with `-`).

# Handoff (2026-10-28 17:40 PDT)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] **PR #12 (`chore/handoff-2026-10-23`, 1.4.2, docs only, CI green) waits for the owner to merge.** After the merge: `git checkout master && git pull`, `git tag v1.4.2 && git push origin v1.4.2`, delete the branch (`git push origin --delete chore/handoff-2026-10-23`, `git branch -d chore/handoff-2026-10-23`). The next handoff goes on the next working branch.
2. [refusal-dice] `ROADMAP.md` Phase 2 item 8 (the rest of the odds audit), unless the owner picks a new feature. Fresh branch from `master`, version bump, CHANGELOG entry.

## Waiting for the user
- RULES §6 question 6 (missed players make the game all at once, or one at a time from the Hammer's left): the owner is asking players. Nothing is blocked; the engine rolls them at once.
- Old branches on GitHub (`codex/find-and-fix-an-important-bug`, `codex/update-npm-packages-to-latest-versions`, `feature/bootstrap-to-tailwind-shadcn` (merged in #7), `feature/unified-components`, `upgrade/gatsby-5-and-deps`, `gatsby` (Netlify's branch before 2026-10-17)): offered to check each against `master` and delete the merged or replaced ones; no answer yet.

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-10-23 → 2026-10-28)
- Done:
  - Deleted the `tailwind-migration` branch on GitHub (last commit `42e626c`, restorable with `git push origin 42e626c:refs/heads/tailwind-migration`); opened PR #12 for the 2026-10-23 handoff.
  - Moved the refusal-dice conversations (`31bcb671`, `216403c4`) and memories (Netlify deploy, better bots; git accounts copied) from `~/.claude/projects/-Users-jessebilsten-Projects-Code/` to `~/.claude/projects/-Users-jessebilsten-Projects-Code-refusal-dice/`, so `claude` started in this repo lists them.
- Unfinished:
  - Outside this repo: `~/.claude/projects/-Users-jessebilsten-Projects-Code/216403c4-….jsonl` (and its folder) is a stale copy of this conversation, kept because its last 29 lines (the end of the 2026-10-28 17:15 exchange) aren't in the refusal-dice copy, which has since grown on its own. Delete it once the owner is happy with the move.
  - Outside this repo (carried from 2026-10-21): hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: in `notes/lessons.md` (`ls` is `eza`: use `/bin/ls --` for names starting with `-`).

# Handoff (2026-10-23 17:05 PDT)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] **This handoff is on `chore/handoff-2026-10-23` (1.4.2, LOCAL ONLY until the owner OKs a push).** It carries the handoff, lessons, ROADMAP rows, the stacked-PR merge rule in `docs/WORKFLOW.md` and the CHANGELOG release dates. Once OK'd: push, `gh pr create`, the owner merges, then `git tag v1.4.2` and delete the branch.
2. [refusal-dice] `ROADMAP.md` Phase 2 item 8 (the rest of the odds audit), unless the owner picks a new feature. Fresh branch from `master`, version bump, CHANGELOG entry.

## Waiting for the user
- RULES §6 question 6 (missed players make the game all at once, or one at a time from the Hammer's left): the owner is asking players. Nothing is blocked; the engine rolls them at once.
- Whether to delete the `tailwind-migration` branch on GitHub (its PRs #5/#6 are closed).

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-10-22 → 2026-10-23)
- Done:
  - Merged with the owner's OK, as merge commits in stack order, and tagged: #8 design system, UX audit and workflow (v1.2.0); #9 404/400 error pages (v1.3.0); #10 hard mode checks a pick as it's made (v1.4.0); #11 your seat no longer docks over the table in Play (v1.4.1). Live on refusaldice.com; `master` CI green at d72383b.
  - #9 fix: the 404 page suggests a page by its name alone (`/1o-2` → `/games/10-2/`) in `src/lib/page-match.js`.
  - Closed PRs #5/#6; deleted the four merged branches; stopped the :9100 preview server.
- Unfinished:
  - refusal-dice: `chore/handoff-2026-10-23`, LOCAL ONLY (see Next 1).
  - Outside this repo (carried from 2026-10-21): hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: now in `notes/lessons.md` (merging a stack of PRs, previewing the 404 on the dev server, zsh word splitting).

# Handoff (2026-10-22 21:00 PDT)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] **PRs #8, #9 and #10 wait for the owner to merge, in that order**: #8 (design system, audit, workflow, darker coral; 1.2.0), #9 (404/400 error pages; 1.3.0, stacked on #8), #10 (hard mode checks a pick as it's made; 1.4.0, stacked on #9). Every component is approved and both should be green. If a base is squash-merged, rebase the next one onto `origin/master` (`git rebase --onto origin/master <old base> <branch>`), then force-push with lease.
2. [refusal-dice] Then `ROADMAP.md` Phase 2 item 8 (rest of the odds audit), unless the owner picks a new feature (fresh branch from `master`, version bump).

## Waiting for the user
- §6 question 6 (making the game in order): the owner is asking players.

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it (needs a restart to show the new `/design` pages) |
| `gatsby serve` of #9's production build | port 9100, from the scratchpad `build/` copy | when the session ends | `curl -sI http://127.0.0.1:9100/rulez` | `lsof -ti :9100 \| xargs kill` |

## Last session (2026-10-22)
- Done:
  - Play speed picker, cup text ("Kicker is higher than…"), Boss stall fix; pushed to `master` (ee28856, live, CI green).
  - UX audit and design system site with theme playground and approval gate: PR #8.
  - Workflow docs: `docs/WORKFLOW.md`, `CHANGELOG.md`, CI version check.
  - The owner approved the 11 proposed components and kept `master` (no rename).
  - 404/400 error pages with cocked/stacked dice, page matching (`src/lib/page-match.js`), and glossary entries (Cocked Die, Stacked Dice, Off the Table): PR #9. The owner approved `TableFault`/`DiceMishap`, ruled cocked/stacked/off-table dice are re-rolled, and approved darkening the coral (`pop`) for AA.
  - Hard-mode showing revised (2026-10-22): a pick is checked live; "Not a valid game" offers Roll all five; PR #10 (`showCheck` in play-model).
  - Seen, not fixed: at 390px in Play, your seat overlaps the seat above it (covers Ava's tags). Pre-existing; worth a look.
- Unfinished:
  - Stale PRs #5/#6 (`tailwind-migration`, CI green) are still open; ask the owner whether to close them.
  - Outside this repo (carried from 2026-10-21): hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: now in `notes/lessons.md` (scratch builds, 404 testing, gatsby-node restarts, stacked PRs, `cat >` hang).

# Handoff (2026-10-21 08:20 PDT)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] Rest of the odds audit, `ROADMAP.md` Phase 2 item 8 (barking rule of thumb, dead code). Optional: Tres Away's "score of 10 or less" advice could come from the call odds too (any single 3 beats an even share); ask Jesse first.

## Waiting for the user
- Nothing blocking.

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Jesse's `gatsby develop` | port 8000, started by Jesse | when Jesse stops it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-10-20 to 2026-10-21)
- Done (pushed, CI green on 674ca0c): fine-line Odds Lab questions with flip tables (10-2 tie vs roll, SCC kicker, Boss two pair); "Come Back" glossary entry; Monterey question answered under its house rule; `RollsPct` (tap a chance to compare 1 and 2 rolls left) and "with N rolls left" wording.
- Done (pushed, CI green on 7906a63): every figure computed (`c3bc03d`); Boss/Razzle call thresholds from the call odds (`7906a63`: Boss three of a kind, Razzle two wilds). Computed when-to-call callouts, call-odds strength grades on game pages, computed Boss tip, Games-page note and design samples; `roll-strength.js` deleted. 344 tests pass.
- Unfinished: open PRs #5/#6 on `tailwind-migration` (CI green, stale). Outside this repo: hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi.
- Learned: now in `notes/lessons.md`.
