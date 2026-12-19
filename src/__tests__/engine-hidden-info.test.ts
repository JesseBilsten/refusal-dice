/**
 * Hidden information (CLAUDE.md, Phase 4: "hidden dice must never be readable
 * by other players"). Online play will send each player viewFor(state, them),
 * so a view must not depend on any die its viewer can't see.
 *
 * Over seeded bot games (some rounds forced to Tres Away and Boss, the games
 * with secret rolls), at every step and for every viewer: scrambling every
 * die the viewer can't see, in the dice and in the secret rolls in the log,
 * leaves the view unchanged. A whitelist of each phase's fields makes any new
 * field (which could carry dice) fail here until it's checked.
 */
import {
  Action,
  GameState,
  Phase,
  applyAction,
  createGame,
  seeded,
  viewFor,
} from '../engine'
import { actors, botActionFor } from '../strategy'

const scramble = (face: number) => (face % 6) + 1

/** The state with every die `viewer` can't see changed */
function scrambled(state: GameState, viewer: string): GameState {
  const view = viewFor(state, viewer)
  const dice = Object.fromEntries(
    Object.entries(state.dice).map(([id, d]) => [
      id,
      d.map((face, i) => (view.dice[id]?.[i] == null ? scramble(face) : face)),
    ])
  ) as GameState['dice']
  const log = state.log.map((e) =>
    e.type === 'rolled' && e.hidden && e.player !== viewer
      ? { ...e, dice: e.dice.map(scramble) as typeof e.dice }
      : e
  )
  return { ...state, dice, log }
}

const PHASE_FIELDS: Record<Phase['kind'], string[]> = {
  call: ['kind'],
  refusal: ['kind', 'seat', 'call'],
  secondCall: ['kind', 'refused'],
  play: ['kind', 'call', 'cycle', 'rolling'],
  // hands: positions put out and roll counts, never values
  tresAway: ['kind', 'call', 'cycle', 'pacer', 'order', 'hands', 'turn'],
  // bossDice and hidden are positions; bossRoll is the roll everyone saw, before the secret one
  boss: [
    'kind',
    'call',
    'cycle',
    'players',
    'boss',
    'stage',
    'bossDice',
    'bossRoll',
    'hidden',
    'waiting',
  ],
  roundOver: ['kind', 'call', 'loser'],
  gameOver: ['kind', 'winner'],
}
const VIEW_FIELDS = [
  'viewer',
  'seats',
  'parity',
  'pot',
  'hammer',
  'round',
  'phase',
  'dice',
  'log',
]

/** Every few rounds the Hammer calls Tres Away or Boss, whatever the dice */
function act(state: GameState, id: string): Action {
  const action = botActionFor(state, id)
  if (action.type === 'call' && state.phase.kind === 'call') {
    const forced = ['tres-away', 'boss', null][state.round % 3]
    if (forced)
      return { ...action, call: { game: forced } as typeof action.call }
  }
  return action
}

test('a player’s view never depends on dice they can’t see', () => {
  const seen = new Set<string>()
  for (let seed = 1; seed <= 24; seed++) {
    const size = 2 + (seed % 5)
    let state = createGame({
      players: Array.from({ length: size }, (_, i) => ({
        id: `p${i}`,
        name: `p${i}`,
      })),
      source: seeded(seed),
    })
    for (let step = 0; step < 4000 && state.phase.kind !== 'gameOver'; step++) {
      const kind = state.phase.kind
      seen.add(kind === 'boss' ? `boss:${state.phase.stage}` : kind)
      for (const key of Object.keys(state.phase))
        expect(PHASE_FIELDS[kind]).toContain(key)
      for (const seat of state.seats) {
        const view = viewFor(state, seat.id)
        expect(Object.keys(view).sort()).toEqual([...VIEW_FIELDS].sort())
        expect(view.dice[seat.id]).toEqual(state.dice[seat.id])
        expect(viewFor(scrambled(state, seat.id), seat.id)).toEqual(view)
      }
      state =
        kind === 'roundOver'
          ? applyAction(state, { type: 'nextRound' })
          : applyAction(state, act(state, actors(state)[0]))
    }
  }
  // The secret rolls were exercised
  expect([...seen]).toEqual(
    expect.arrayContaining([
      'refusal',
      'play',
      'tresAway',
      'boss:decide',
      'boss:comeUp',
    ])
  )
})
