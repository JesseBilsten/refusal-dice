/**
 * Lessons 2 and 3 play out on the engine as their narration says.
 */
import {
  Action,
  GameState,
  applyAction,
  bottomTurn,
  evaluateKickerHand,
  keepProblem,
  refusalSeats,
  rollers,
} from '../engine'
import { acceptOddsOf } from '../strategy/accept-without'
import {
  KEEP_CHOICES,
  MISSED_AVA_FIRST,
  MISSED_AVA_REPLAY,
  MISSED_AVA_SECOND,
  MISSED_CALL,
  MISSED_OPENING,
  REFUSER_AVA_ROLLS,
  REFUSER_BEN_ROLLS,
  REFUSER_CALL,
  REFUSER_SECOND,
  YOUR_PAIR,
  newMissedGame,
  newRefuserGame,
} from '../components/Tutorial/lessons-script'

const play = (g: GameState, ...actions: Action[]) =>
  actions.reduce(applyAction, g)
const kicker = (g: GameState, id: string, game: any, variant: any = 'high') => {
  const hand = evaluateKickerHand(g.dice[id], game, variant)
  return hand.made ? hand.kickerTotal : null
}

describe('lesson 2: your say as the 1st refusal', () => {
  test('you are 1st refusal and Ben 2nd, on Ava’s Hammer', () => {
    const g = newRefuserGame()
    expect(refusalSeats(g)).toEqual({ first: 'you', second: 'ben' })
    expect(g.dice.you).toEqual([1, 2, 3, 5, 6])
  })

  test('no pair at all: the odds say refuse, and by a wide margin', () => {
    const g = newRefuserGame()
    const r = acceptOddsOf(g.dice.you, REFUSER_CALL, 1, 3)!
    expect(r.holding.kind).toBe('nothing')
    expect(r.odds!.verdict).toBe('refuse')
    expect(r.odds!.accept - r.odds!.refuse).toBeGreaterThan(0.08)
    // Two pairs made would be a clear accept
    const made = acceptOddsOf([3, 3, 5, 5, 6], REFUSER_CALL, 1, 3)!
    expect(made.odds!.verdict).toBe('accept')
  })

  test('both refuse; the second call is a different game nobody can refuse; Ava takes the pencil', () => {
    let g = play(
      newRefuserGame(),
      { type: 'call', player: 'ava', call: REFUSER_CALL },
      { type: 'refuse', player: 'you' },
      { type: 'refuse', player: 'ben' }
    )
    expect(g.phase.kind).toBe('secondCall')
    // Not just another variant of the refused game
    expect(() =>
      applyAction(g, {
        type: 'call',
        player: 'ava',
        call: { game: 'pairs', variant: 'low' },
      })
    ).toThrow()
    g = play(g, { type: 'call', player: 'ava', call: REFUSER_SECOND })
    expect(g.phase.kind).toBe('play')
    const scc = 'ship-captain-crew'
    expect([
      kicker(g, 'ava', scc),
      kicker(g, 'you', scc),
      kicker(g, 'ben', scc),
    ]).toEqual([10, 11, 7])
    expect(bottomTurn(g)).toBe('ben')
    g = play(g, REFUSER_BEN_ROLLS[0])
    expect(kicker(g, 'ben', scc)).toBe(8)
    expect(bottomTurn(g)).toBe('ben')
    g = play(g, REFUSER_BEN_ROLLS[1])
    expect(kicker(g, 'ben', scc)).toBe(12)
    expect(bottomTurn(g)).toBe('ava')
    g = play(g, REFUSER_AVA_ROLLS[0])
    expect(kicker(g, 'ava', scc)).toBe(5)
    g = play(g, REFUSER_AVA_ROLLS[1])
    expect(kicker(g, 'ava', scc)).toBe(9)
    expect(g.phase.kind).toBe('roundOver')
    expect((g.phase as any).loser).toBe('ava')
  })
})

describe('lesson 3: missing the game', () => {
  const opened = () => play(newMissedGame(), ...MISSED_OPENING)

  test('Ben’s second call: Pairs High; you and Ava miss, Ben made it', () => {
    const g = opened()
    expect(refusalSeats(g)).toEqual({ first: 'you', second: 'ava' })
    expect(g.phase.kind).toBe('play')
    expect(kicker(g, 'ben', 'pairs')).toBe(6)
    expect(kicker(g, 'you', 'pairs')).toBeNull()
    expect(kicker(g, 'ava', 'pairs')).toBeNull()
    // Everyone who missed rolls; Ben, who made it, waits
    expect(rollers(g).sort()).toEqual(['ava', 'you'])
  })

  test('the keep choices: one pair is legal, a kicker die is not, all five is legal', () => {
    const g = opened()
    const values = (keep: number[]) => keep.map((i) => g.dice.you[i])
    const [pair, pairHigh, none] = KEEP_CHOICES
    expect(keepProblem(values(pair.keep), 'pairs')).toBeNull()
    expect(keepProblem(values(pairHigh.keep), 'pairs')).toMatch(/one pair/)
    expect(() =>
      applyAction(g, { type: 'reroll', player: 'you', keep: pairHigh.keep })
    ).toThrow()
    expect(keepProblem(values(none.keep), 'pairs')).toBeNull()
  })

  test('both miss after three rolls, replay with fresh dice, and Ava misses again and takes the pencil', () => {
    let g = opened()
    g = play(g, { type: 'reroll', player: 'you', keep: YOUR_PAIR })
    expect(g.dice.you).toEqual([6, 2, 6, 5, 1])
    g = play(g, MISSED_AVA_FIRST)
    expect(g.dice.ava).toEqual([2, 2, 3, 5, 6])
    g = play(g, { type: 'reroll', player: 'you', keep: YOUR_PAIR })
    expect(kicker(g, 'you', 'pairs')).toBeNull()
    g = play(g, MISSED_AVA_SECOND)
    // Two missed: a cycle for you and Ava; Ben is safe
    const cycle = g.log.find((e) => e.type === 'cycle') as any
    expect(cycle.players.sort()).toEqual(['ava', 'you'])
    expect(cycle.reason).toBe('missed')
    expect(g.dice.you).toEqual([4, 4, 2, 2, 6])
    expect(kicker(g, 'you', 'pairs')).toBe(6)
    expect(g.dice.ava).toEqual([5, 5, 1, 3, 2])
    expect(rollers(g)).toEqual(['ava'])
    g = play(g, ...MISSED_AVA_REPLAY)
    expect(g.phase.kind).toBe('roundOver')
    expect((g.phase as any).loser).toBe('ava')
  })

  test('the call is Pairs High', () => {
    expect(MISSED_CALL).toEqual({ game: 'pairs', variant: 'high' })
  })
})
