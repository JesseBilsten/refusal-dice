import { Action, Call, createGame, scripted } from '../../engine'

/**
 * The scripted dice for lessons 2 and 3 (lesson 1 is script.ts). Fixed dice
 * so every player gets the same lesson; src/__tests__/tutorial-lessons.test.ts
 * plays both through the engine so a rules change can't silently break them.
 */

/* ── Lesson 2: your say as the 1st refusal ── */

/** Ava holds the Hammer; you sit on her left (1st refusal), then Ben (2nd) */
export const REFUSER_PLAYERS = [
  { id: 'ava', name: 'Ava' },
  { id: 'you', name: 'You' },
  { id: 'ben', name: 'Ben' },
]

// Deal (seat order): Ava 6-4-5-4-6 · you 1-2-3-5-6 · Ben 2-2-3-5-1
const REFUSER_DEAL = [6, 4, 5, 4, 6, 1, 2, 3, 5, 6, 2, 2, 3, 5, 1]
// Ship Captain Crew High: Ben (1-2-3, kicker 2+5 = 7) is the worst hand and
// re-rolls his kicker: 4+4 = 8, still worst, then 6+6 = 12. Then Ava
// (4-5-6, kicker 6+4 = 10) is worst: 3+2 = 5, then 4+5 = 9, out of rolls
const REFUSER_LATER = [4, 4, 6, 6, 3, 2, 4, 5]

/** Ava's first call, the one you get a say on */
export const REFUSER_CALL: Call = { game: 'pairs', variant: 'high' }
/** Her second call, after you and Ben both refuse: a different game, and nobody can refuse it */
export const REFUSER_SECOND: Call = {
  game: 'ship-captain-crew',
  variant: 'high',
}

export const newRefuserGame = () =>
  createGame({
    players: REFUSER_PLAYERS,
    hammer: 'ava',
    source: scripted([...REFUSER_DEAL, ...REFUSER_LATER]),
  })

/** Ben keeps 1-2-3 (positions 4, 0, 2) and re-rolls his kicker, twice */
export const REFUSER_BEN_ROLLS: Action[] = [
  { type: 'reroll', player: 'ben', keep: [0, 2, 4] },
  { type: 'reroll', player: 'ben', keep: [0, 2, 4] },
]
/** Ava keeps 4-5-6 (positions 1, 2, 0) and re-rolls her kicker, twice */
export const REFUSER_AVA_ROLLS: Action[] = [
  { type: 'reroll', player: 'ava', keep: [0, 1, 2] },
  { type: 'reroll', player: 'ava', keep: [0, 1, 2] },
]

/* ── Lesson 3: missing the game ── */

/** Ben holds the Hammer; you're 1st refusal, Ava 2nd */
export const MISSED_PLAYERS = [
  { id: 'you', name: 'You' },
  { id: 'ava', name: 'Ava' },
  { id: 'ben', name: 'Ben' },
]

// Deal (seat order): you 6-1-6-3-4 · Ava 1-2-3-4-6 · Ben 3-5-3-5-6
const MISSED_DEAL = [6, 1, 6, 3, 4, 1, 2, 3, 4, 6, 3, 5, 3, 5, 6]
// You keep 6-6 and roll three: 2-5-1, no second pair. Ava rolls all five:
// 2-2-3-5-6, a pair. You roll three again: 4-1-3. Ava keeps 2-2: 1-4-6.
// Both of you missed, so you replay Pairs High with fresh dice (Ben is safe):
// you 4-4-2-2-6, made with a kicker of 6; Ava 5-5-1-3-2, then keeps 5-5:
// 1-2-6, then 4-3-2, and misses
const MISSED_LATER = [
  2, 5, 1, 2, 2, 3, 5, 6, 4, 1, 3, 1, 4, 6, 4, 4, 2, 2, 6, 5, 5, 1, 3, 2, 1, 2,
  6, 4, 3, 2,
]

/** The first call, which you and Ava both refused */
export const MISSED_REFUSED: Call = { game: '10-4', variant: 'low' }
/** Ben's second call: nobody can refuse it */
export const MISSED_CALL: Call = { game: 'pairs', variant: 'high' }

export const newMissedGame = () =>
  createGame({
    players: MISSED_PLAYERS,
    hammer: 'ben',
    source: scripted([...MISSED_DEAL, ...MISSED_LATER]),
  })

/** Up to Ben's second call: his first call, refused by you and Ava */
export const MISSED_OPENING: Action[] = [
  { type: 'call', player: 'ben', call: MISSED_REFUSED },
  { type: 'refuse', player: 'you' },
  { type: 'refuse', player: 'ava' },
  { type: 'call', player: 'ben', call: MISSED_CALL },
]

/** Your pair of 6s, at positions 0 and 2 */
export const YOUR_PAIR = [0, 2]
/** The keeps the lesson offers you, and whether each is the one to make */
export const KEEP_CHOICES = [
  { id: 'pair', label: 'Keep 6-6, roll three', keep: YOUR_PAIR },
  { id: 'pairHigh', label: 'Keep 6-6-4, roll two', keep: [0, 2, 4] },
  { id: 'none', label: 'Roll all five', keep: [] as number[] },
]

/** Ava's rolls in the round (nothing to keep, then her 2-2) */
export const MISSED_AVA_FIRST: Action = {
  type: 'reroll',
  player: 'ava',
  keep: [],
}
export const MISSED_AVA_SECOND: Action = {
  type: 'reroll',
  player: 'ava',
  keep: [0, 1],
}
/** In the replay Ava keeps 5-5 and rolls three, twice */
export const MISSED_AVA_REPLAY: Action[] = [
  { type: 'reroll', player: 'ava', keep: [0, 1] },
  { type: 'reroll', player: 'ava', keep: [0, 1] },
]
