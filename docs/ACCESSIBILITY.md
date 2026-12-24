# Accessibility audit (2026-12-19)

Target: WCAG 2.2 AA (the site's own standard, CLAUDE.md). Method: automated (axe-core through the a11y-scan script,
light and dark, reflow at 320 px, text spacing, Tab walk) on a production build, plus a keyboard-only game of Play and
the accessibility tree of the Play table. **No screen reader was used:** a VoiceOver pass is still owed (below).

Scope: `/`, `/learn`, `/rules`, `/games`, `/play`, `/trainer`, `/odds-lab`, `/strategy-assistant`, `/glossary`, and
the main flow (a full game of Play from the table setup to the end).

## Summary

No axe violations on any page, in either theme. Four problems found and fixed in 1.28.0:

1. **Focus lost after every move in Play** (2.4.3 Focus Order, A). A move's button disappears once pressed, which
   dropped focus to the page, so keyboard and screen-reader users lost their place every turn. Focus now moves to your
   move when it's yours, otherwise to the announcer, and follows to your move when your turn comes. A keyboard-only
   game now needs 1–2 Tabs per move.
2. **Moves weren't reliably announced** (4.1.3 Status Messages, AA). The "Just now" line was a live region re-created
   for each move, which screen readers often don't read. The live region now stays put and only its line changes.
3. **Hidden hands read as "for 10-3"** (1.1.1 Non-text Content, A). They now read "5 hidden dice". A made hand reads
   which dice make the game and the kicker, e.g. "1, 3, 6 make 10-3; High kicker 5 + 5 = 10". Specialty hands read the
   whole hand and what it is.
4. **The five-dice roll input overflowed 320 px screens by 5 px** (1.4.10 Reflow, AA), on the home page, Games and
   Strategy. The gap between the dice is tighter below 360 px.

## Checked and passing

- Colour is never the only signal: verdicts say "Best", "✓ Right" or "✗ Not quite", the loser's seat says "takes a
  pencil", odds bars print their percentages and stripe the coin flips, and game and kicker outlines carry text labels.
  The design-system test keeps strength colours paired with words.
- Every control has a name; the speed and choice rows are radio groups; switches are labelled.
- The skip link works. (The scan's "text spacing" flags were the skip link and the "Step" prefixes, which are visually
  hidden on purpose.)
- Contrast "needs review" items are text on the felt, emoji and SVG labels, which axe can't measure. They were
  checked by eye in both themes.

## Still to do

- **A VoiceOver pass** (Safari on iPhone and macOS): play a round, the tutorial and a trainer question, and confirm
  each move is read once, and in order.
- Reduced motion and 200% zoom, checked by hand on Play and the tutorial.

## Learn lesson handoff regression (1.34.1)

Run the optional Chromium smoke test against the production build. It uses
only the keyboard to finish lessons one and two and checks the next heading
receives focus, the next Tab stays in the new lesson, and direct links and
tab selection do not move focus to a heading. It repeats at desktop light
and phone-width dark sizes.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
# One terminal:
npx gatsby serve
# Another terminal:
node scripts/check-learn-focus.cjs
```

This does not replace the outstanding Safari VoiceOver check.
