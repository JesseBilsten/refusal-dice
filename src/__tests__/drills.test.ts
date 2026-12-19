/**
 * The micro-drills: every question is answerable, graded by the rules, and
 * the mix covers each kind of answer.
 */
import {
  KICKER_GAMES,
  isLegalKeep,
  makesGame,
  resolveKickerCycle,
} from '../engine'
import {
  DRILL_KINDS,
  KeepDrill,
  LoserDrill,
  SecondCallDrill,
  gamesDrill,
  gradeGames,
  keepDrill,
  loserDrill,
  makeDrill,
  secondCallDrill,
} from '../components/Drills/drills-model'

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1)

test('the same seed makes the same question', () => {
  for (const kind of DRILL_KINDS)
    expect(makeDrill(kind, 42)).toEqual(makeDrill(kind, 42))
})

test('which games: the answer is every kicker game the roll makes, and grading wants exactly those', () => {
  for (const seed of SEEDS) {
    const d = gamesDrill(seed)
    expect(d.answer).toEqual(KICKER_GAMES.filter((g) => makesGame(d.dice, g)))
    expect(gradeGames(d, [...d.answer].reverse())).toBe(true)
    if (d.answer.length) expect(gradeGames(d, d.answer.slice(1))).toBe(false)
    const extra = KICKER_GAMES.find((g) => !d.answer.includes(g))
    if (extra) expect(gradeGames(d, [...d.answer, extra])).toBe(false)
  }
  // Concrete: 1-3-6-5-5 makes 10-2 (5+5) and 10-3 (1+3+6), nothing else
  const ten = {
    kind: 'games' as const,
    dice: [1, 3, 6, 5, 5] as any,
    answer: ['10-2', '10-3'] as any,
  }
  expect(gradeGames(ten, ['10-3', '10-2'] as any)).toBe(true)
})

test('who loses: the answer follows the cycle rules, and the mix has losers, misses and replays', () => {
  const kinds = new Set<string>()
  let oneMiss = 0
  for (const seed of SEEDS) {
    const d: LoserDrill = loserDrill(seed)
    const result = resolveKickerCycle(
      Object.fromEntries(d.hands.map((h, i) => [String(i), h])),
      d.call.game,
      d.call.variant!
    )
    expect(d.result).toEqual(result)
    expect(d.answer).toBe(
      result.kind === 'loser' ? Number(result.loser) : 'replay'
    )
    kinds.add(result.kind)
    if (
      result.kind === 'loser' &&
      d.hands.filter((h) => !makesGame(h, d.call.game)).length === 1
    )
      oneMiss++
  }
  expect([...kinds].sort()).toEqual(['cycle', 'loser', 'tie'])
  expect(oneMiss).toBeGreaterThan(10)
})

test('second calls: legal exactly when the game differs; both answers come up, and the other-variant trap', () => {
  let legal = 0
  let trap = 0
  for (const seed of SEEDS) {
    const d: SecondCallDrill = secondCallDrill(seed)
    expect(d.legal).toBe(d.proposed.game !== d.refused.game)
    if (d.legal) legal++
    if (!d.legal && d.proposed.variant !== d.refused.variant) trap++
  }
  expect(legal).toBeGreaterThan(60)
  expect(SEEDS.length - legal).toBeGreaterThan(60)
  expect(trap).toBeGreaterThan(30)
})

test('keeps: the answer is the keep rules’ own, with a reason when not', () => {
  let legal = 0
  for (const seed of SEEDS) {
    const d: KeepDrill = keepDrill(seed)
    const values = d.keep.map((i) => d.dice[i])
    expect(isLegalKeep(values, d.game, { hand: d.dice })).toBe(d.legal)
    expect(d.problem === null).toBe(d.legal)
    expect(d.keep.length).toBeGreaterThan(0)
    if (d.legal) legal++
  }
  expect(legal).toBeGreaterThan(100)
  expect(SEEDS.length - legal).toBeGreaterThan(100)
})
