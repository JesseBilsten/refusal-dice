/**
 * The post-game review (src/components/Play/review-model.ts): your moves in
 * a game become trainer situations, your pick is found among the options,
 * and the review grades and ranks them.
 */
import { Call, applyAction } from '../engine'
import { botAction } from '../strategy'
import { YOU, newTable } from '../components/Play/play-model'
import { pickedOption, situationAt } from '../components/Trainer/trainer-model'
import {
  Decision,
  MAX_DECISIONS,
  gradeItem,
  isDecision,
  record,
  reviewItems,
  reviewRequest,
  reviewSummary,
  sampleDecisions,
} from '../components/Play/review-model'

const callName = (c: Call) => `${c.game}${c.variant ? ` ${c.variant}` : ''}`
const names = {
  call: callName,
  player: (id: string) => (id === YOU ? 'You' : id),
  hand: (dice: number[]) => dice.join(''),
}

/** A whole game with solid bots in every seat, yours included, recording your moves */
function playedGame(seed: number, bots = 2) {
  let state = newTable(bots, seed)
  let decisions: Decision[] = []
  for (let step = 0; step < 6000 && state.phase.kind !== 'gameOver'; step++) {
    const action =
      state.phase.kind === 'roundOver' ? { type: 'nextRound' as const } : botAction(state)
    decisions = record(decisions, state, action)
    state = applyAction(state, action)
  }
  return { state, decisions }
}

test('only your moves at a decision are recorded', () => {
  const { state, decisions } = playedGame(7)
  expect(state.phase.kind).toBe('gameOver')
  expect(decisions.length).toBeGreaterThan(5)
  decisions.forEach((d) => {
    expect('player' in d.action && d.action.player).toBe(YOU)
    expect(isDecision(d.state, d.action)).toBe(true)
  })
})

test('a solid player’s moves are the solid pick, every time', () => {
  for (const seed of [3, 7, 12]) {
    const { decisions } = playedGame(seed, 3)
    const items = reviewItems(decisions, () => names)
    expect(items.length).toBeGreaterThan(0)
    items.forEach((item) => {
      expect(item.picked).toBe(item.situation.solid)
      expect(item.situation.options.length).toBeGreaterThanOrEqual(2)
    })
  }
})

test('a keep matches by dice values, whichever of two equal dice you keep', () => {
  // Find a kicker-game reroll of yours that keeps one die of a pair
  for (let seed = 1; seed < 200; seed++) {
    const { decisions } = playedGame(seed)
    for (const d of decisions) {
      if (d.action.type !== 'reroll') continue
      const dice = d.state.dice[YOU]
      const kept = d.action.keep
      const twin = dice.findIndex((v, i) => !kept.includes(i) && kept.some((k) => dice[k] === v))
      if (twin < 0) continue
      const s = situationAt(d.state, names)
      if (!s) continue
      const swapped = kept.map((k) => (dice[k] === dice[twin] ? twin : k))
      expect(pickedOption(s, { ...d.action, keep: swapped })).toBe(pickedOption(s, d.action))
      return
    }
  }
  throw new Error('no keep with an equal die left to roll')
})

test('the record is capped', () => {
  const { decisions } = playedGame(7)
  let many: Decision[] = []
  for (let i = 0; i * decisions.length < MAX_DECISIONS + 50; i++)
    decisions.forEach((d) => (many = record(many, d.state, d.action)))
  expect(many.length).toBe(MAX_DECISIONS)
})

test('grading and the summary rank your costliest picks', () => {
  const { decisions } = playedGame(12, 3)
  const items = reviewItems(decisions, () => names)
  const graded = items.map((item, i) => {
    const req = reviewRequest(item)
    expect(req.options.samples).toBeGreaterThan(0)
    const s = item.situation
    // Made-up results: the first option is always best by 5 points; every 3rd item you picked something else
    if (s.kind === 'refusal') {
      const r = { accept: { pencil: 0.3, error: 0.01 }, refuse: { pencil: 0.35, error: 0.01 } }
      return gradeItem(item, r)
    }
    const r = s.options.map((_, j) => ({ pencil: 0.2 + 0.05 * j + 0.01 * (i % 3), error: 0.01, net: -(0.2 + 0.05 * j), netError: 0.01 }))
    return gradeItem(item, r)
  })
  expect(graded.every(Boolean)).toBe(true)
  const summary = reviewSummary(items, graded)
  expect(summary.tally.played).toBe(items.length)
  expect(summary.costliest.length).toBeLessThanOrEqual(3)
  const costs = summary.costliest.map((c) => c.graded.cost)
  expect([...costs].sort((a, b) => b - a)).toEqual(costs)
  summary.costliest.forEach((c) => expect(c.graded.verdict).toBe('costly'))
  expect(summary.byKind.reduce((n, k) => n + k.tally.played, 0)).toBe(items.length)
  // A result that doesn't fit is no grade
  expect(gradeItem(items[0], null)).toBeNull()
})

test('the sample game slips on some decisions, and those are found as off the solid pick', () => {
  const decisions = sampleDecisions(5, 2, 3, () => names)
  const items = reviewItems(decisions, () => names)
  expect(items.some((i) => i.picked !== i.situation.solid)).toBe(true)
  expect(items.some((i) => i.picked === i.situation.solid)).toBe(true)
})
