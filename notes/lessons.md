# Lessons

Short rules every session needs. Merge, don't append; drop what no longer holds.

- **Odds are computed, never typed.** Any percentage shown comes from the engine, `strategy/` or a generated table, so it follows house rules and regenerated data. Every chance says how many rolls it covers (`RollsPct`, `rollsLeft`).
- **A question that assumes a house rule is answered under that rule** (`situationRules`), with a note naming the rule, whatever the reader's table uses.
- **Jest:** an ESM `.js` file imported by a test must be listed in `jest.config.js`'s babel transform regex.
- **Tailwind in `gatsby develop`:** a brand-new arbitrary class may not be generated until restart; reuse an existing one (e.g. `grid-cols-[minmax(0,9rem)_1fr_auto]`).
- **Gatsby dev overlay:** an ESLint `import/first` error (code above an import) opens a compile overlay that swallows clicks; keep code below the imports.
- **Playwright checks:** `require('playwright-core')` with the cached Chromium (`~/Library/Caches/ms-playwright/chromium-1169/...`), `waitUntil: 'load'` plus `waitForTimeout(2500)` (`networkidle` hangs on the dev server); write scripts with the Write tool, not a heredoc in a backgrounded shell (it hung).
- **Don't touch the owner's dev server** on :8000. Run previews and builds in an rsync copy in the scratchpad (`rsync -a --exclude node_modules --exclude .cache --exclude public --exclude .git`), never in the repo. The custom 404 only shows for real misses in a production build (`gatsby build` + `gatsby serve`); `gatsby develop` shows its own 404 list (its "Preview custom 404 page" button renders ours).
- **New pages from gatsby-node** (e.g. `/design/<id>/`) need a dev-server restart; tell the owner when a branch adds some.
- **Shell:** never `cat > file` without a heredoc or input: it waits on stdin and hangs the call. Commit messages go in a scratchpad file, passed with `git commit -F`. Archive a file before overwriting it. Bash parameter substitution (`${body/old/new}`) trips Claude Code's safety check: edit text in a scratchpad file (python) and pass it with `--body-file`.
- **Workflow:** branch per change, version bump + CHANGELOG per PR, the owner merges (CLAUDE.md "Git & workflow"). A feature that needs an unmerged one is a stacked PR (`--base feature/<previous>`). Merging a stack (with the owner's OK): bottom first, as merge commits (a squash leaves the next PR's commits duplicated), `gh pr edit <next> --base master` before each next merge, then tag each merge commit (`git tag v1.3.0 <sha>`) and delete the branches. Auto mode blocks `gh pr merge` (it deploys the site): give the owner `! gh pr merge <n> --merge` to run, then tag and clean up.
- **`ls` is aliased to `eza`,** which reads a name starting with `-` (like `~/.claude/projects/-Users-…`) as an option: use `/bin/ls --`.
- **zsh doesn't split unquoted variables:** `for p in "a b"; do set -- $p` gets one word. Use a function with explicit arguments.
- **Rule changes and the odds tables:** each engine rule change means regenerating call → seat → hammer odds (about 100 minutes in all; 9 worker processes on this 10-core Mac). Collect the pending rulings first and regenerate once; stop a run a newer rule change makes stale.
- **`npm audit fix --force` is never the fix here:** its "fixes" downgrade Gatsby and its plugins to 1.x–2.x. Use plain `npm audit fix`, then build, smoke-test the pages and start `gatsby develop` on a spare port in the scratchpad copy.
- **Stop your own preview servers** (`gatsby serve -p 9000`, `gatsby develop -p 8123` in the scratchpad) before a handoff; they are never the owner's :8000.
