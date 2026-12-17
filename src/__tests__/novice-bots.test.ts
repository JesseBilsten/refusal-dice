/**
 * Novice bots (src/strategy/bots.ts noviceAction): legal moves, repeatable,
 * and clearly weaker than solid ones.
 */
import { GameState, applyAction, createGame, seeded } from '../engine'
import { BotLevel, actors, botActionFor, noviceChance } from '../strategy'

/** A full game: seat i plays at levels[i]; returns the winner's seat id */
function play(seed: number, levels: BotLevel[]): string {
  let state: GameState = createGame({
    players: levels.map((_, i) => ({ id: `p${i}`, name: `p${i}` })),
    source: seeded(seed),
  })
  const level = (id: string) => levels[Number(id.slice(1))]
  for (let step = 0; step < 20000; step++) {
    const phase = state.phase
    if (phase.kind === 'gameOver') return phase.winner
    if (phase.kind === 'roundOver') {
      state = applyAction(state, { type: 'nextRound' })
      continue
    }
    const id = actors(state)[0]
    state = applyAction(state, botActionFor(state, id, level(id)))
  }
  throw new Error(`game ${seed} didn't end`)
}

test('novice games play to the end with legal moves', () => {
  for (let seed = 1; seed <= 40; seed++) play(seed, ['novice', 'novice', 'novice', 'solid'])
})

test('a novice’s slips are repeatable', () => {
  expect(play(9, ['novice', 'novice', 'novice'])).toBe(play(9, ['novice', 'novice', 'novice']))
  const state = createGame({
    players: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }],
    source: seeded(1),
  })
  expect(noviceChance(state, 'a')).toBe(noviceChance(state, 'a'))
  expect(noviceChance(state, 'a')).not.toBe(noviceChance(state, 'b'))
})

test('a solid player beats two novices far more than a third of the time', () => {
  const games = 300
  let wins = 0
  for (let seed = 1; seed <= games; seed++)
    // Rotate the solid seat so seat order doesn't decide it
    if (play(seed, (['solid', 'novice', 'novice'] as BotLevel[]).map((_, i, a) => a[(i + seed) % 3])) === `p${(3 - (seed % 3)) % 3}`) wins++
  // An even share is 1 in 3 (100 of 300); expect well above it
  expect(wins / games).toBeGreaterThan(0.42)
})
