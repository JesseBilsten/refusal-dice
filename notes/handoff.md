# Handoff (2026-12-17 11:55 PST)

Read by /session-start. Open work: `ROADMAP.md`. Decisions and rulings: `ROADMAP.md` "Decision log", `docs/RULES.md`. Rewritten at each /handoff.

## Next (task of the day, in order)
1. [refusal-dice] Phase 1 leftovers: a second `/learn` lesson (as a refuser) and a third (missing the game) in `src/components/Tutorial/script.ts` (tested against the engine by `tutorial-script.test.ts`); then micro-drills (new UI → proposed). Fresh branch from `master`, version bump, CHANGELOG.
2. [refusal-dice] Expert bots: a table-following expert was measured and dropped (ROADMAP Phase 3 item 2); a real one needs call-reading (decoys) and look-ahead. Agree the approach with the owner first.
3. [refusal-dice] Feedback on the post-game review (approved tentatively 2026-12-17) once the owner has played a few games.

## Waiting for the user
- Order the reference cards: `~/Downloads/refusal-reference-card-print-ready.pdf` (one card per page, 3.75 × 2.25 in with 1/8" bleed); recommended GotPrint or Vistaprint, or The UPS Store, 3940 Broad St, SLO.
- Submit `https://refusaldice.com/sitemap-index.xml` in Google Search Console.
- Open question: should Boss net-pencil choices count separately in the trainer's weak spots?

## Running in the background
| What | Unit / process | Ends | Check | Stop |
|---|---|---|---|---|
| Owner's `gatsby develop` | port 8000, started by the owner | when they stop it | `lsof -i :8000` | not ours, leave it |

## Last session (2026-12-11 → 2026-12-17)
- Done: all of #23–#34 merged by Claude at the owner's request (2026-12-17), tagged v1.13.0–v1.23.0, branches deleted. Trainer live (#24) and stats (#25); printed reference card (#26) and `/print/cards` (#27); owner approved TrainerStats, ReferenceCard, AcceptWithoutGame (2026-12-17, #27); titles/descriptions/share image/sitemap via Gatsby Head (#28; react-helmet never reached the HTML); Strategy Assistant 2–8 players + called-game highlight fix (#29); post-game review proposed (#30); novice bots (#31); home "What can my roll call?" (#32); npm audit 122 → 87, no criticals (#33); post-game review live in Play, approved tentatively (#34); Umami analytics, free tier (#35, 2026-12-19). Old merged branches on GitHub deleted.
- Unfinished: Carried from 2026-11-01, outside this repo: hh-companion skill-move edits uncommitted; `~/.claude/settings.json` drifted from chezmoi. Carried: a missed kicker game still can't take a tie while another miss can roll (ask if it comes up).
- Learned: in `notes/lessons.md` (npm audit --force; preview servers). Expert finding in ROADMAP. `git push --delete` over SSH hung this session; deleting branches with `gh api -X DELETE repos/JesseBilsten/refusal-dice/git/refs/heads/<branch>` worked.
