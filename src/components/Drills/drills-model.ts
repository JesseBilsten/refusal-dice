import {
  Call,
  CycleResult,
  Dice,
  KICKER_GAMES,
  KickerGameId,
  SPECIALTY_GAMES,
  evaluateKickerHand,
  keepProblem,
  makesGame,
  resolveKickerCycle,
  rollDice,
  seeded,
} from '../../engine'

/**
 * Micro-drills (ROADMAP Phase 1): quick questions with instant answers,
 * made and graded by the engine's rules, never typed in. Each question comes
 * from a seed, so a drill is reproducible and tests can sweep many.
 *
 * - games:      which kicker games does this roll make?
 * - loser:      three finished hands and a call: who takes the pencil?
 * - secondCall: after a refused call, is this second call legal?
 * - keep:       before the game is made, may you keep these dice?
 */
export type DrillKind = 'games' | 'loser' | 'secondCall' | 'keep'
export const DRILL_KINDS: DrillKind[] = ['games', 'loser', 'secondCall', 'keep']

/** A tiny seeded stream of whole numbers, from the engine's dice source */
function stream(seed: number) {
  let source = seeded(seed * 7919 + 17)
  const die = (): number => {
    const [[d], next] = rollDice(source, 1)
    source = next
    return d
  }
  const dice = (n: number): Dice => {
    const [d, next] = rollDice(source, n)
    source = next
    return d
  }
  /** A whole number in [0, n), from two dice (36 outcomes; fine for small n) */
  const below = (n: number): number => ((die() - 1) * 6 + (die() - 1)) % n
  return { die, dice, below }
}

/** The dice making a kicker game and the kicker, by position, or null for a miss */
export function madeWith(dice: Dice, game: KickerGameId) {
  const hand = evaluateKickerHand(dice, game, 'high')
  return hand.made ? { game: hand.gameDice, kicker: hand.kickerDice } : null
}

/* ── Which games does this roll make? ── */

export interface GamesDrill {
  kind: 'games'
  dice: Dice
  /** Every kicker game the roll makes, in the site's order */
  answer: KickerGameId[]
}

export function gamesDrill(seed: number): GamesDrill {
  const r = stream(seed)
  // Prefer rolls that make two or more games: more to think about
  let dice = r.dice(5)
  for (
    let i = 0;
    i < 4 && KICKER_GAMES.filter((g) => makesGame(dice, g)).length < 2;
    i++
  )
    dice = r.dice(5)
  return {
    kind: 'games',
    dice,
    answer: KICKER_GAMES.filter((g) => makesGame(dice, g)),
  }
}

/** Right when the picked games are exactly the ones the roll makes */
export const gradeGames = (
  drill: GamesDrill,
  picked: KickerGameId[]
): boolean =>
  picked.length === drill.answer.length &&
  drill.answer.every((g) => picked.includes(g))

/* ── Who takes the pencil? ── */

export const LOSER_PLAYERS = ['Ava', 'Ben', 'Cal']

export interface LoserDrill {
  kind: 'loser'
  call: Call & { game: KickerGameId }
  /** Each player's final hand, in seat order */
  hands: Dice[]
  result: CycleResult
  /** The right answer: a player's index, or 'replay' (two or more missed, or a tie) */
  answer: number | 'replay'
}

export function loserDrill(seed: number): LoserDrill {
  const r = stream(seed)
  const game = KICKER_GAMES[r.below(KICKER_GAMES.length)]
  const call = {
    game,
    variant: r.below(2) ? 'high' : 'low',
  } as LoserDrill['call']
  // Aim for a mix: mostly one loser, sometimes a miss or a replay
  const want = r.below(6) // 0–3 one loser, 4 a replay of misses, 5 a tie
  let hands: Dice[] = []
  let result: CycleResult = { kind: 'loser', loser: '0' }
  for (let tries = 0; tries < 400; tries++) {
    hands = [r.dice(5), r.dice(5), r.dice(5)]
    result = resolveKickerCycle(
      Object.fromEntries(hands.map((h, i) => [String(i), h])),
      game,
      call.variant!
    )
    const missed = hands.filter((h) => !makesGame(h, game)).length
    const fits =
      want <= 3
        ? result.kind === 'loser' && (want === 3 ? missed === 1 : missed === 0)
        : want === 4
          ? result.kind === 'cycle'
          : result.kind === 'tie'
    if (fits) break
  }
  return {
    kind: 'loser',
    call,
    hands,
    result,
    answer: result.kind === 'loser' ? Number(result.loser) : 'replay',
  }
}

/* ── Is this second call legal? ── */

export interface SecondCallDrill {
  kind: 'secondCall'
  refused: Call
  proposed: Call
  /** A second call must be a different game: not the refused game in its other variant */
  legal: boolean
}

const CALLS: Call[] = [
  ...KICKER_GAMES.flatMap((game) => [
    { game, variant: 'high' } as Call,
    { game, variant: 'low' } as Call,
  ]),
  ...SPECIALTY_GAMES.map((game) => ({ game }) as Call),
]

export function secondCallDrill(seed: number): SecondCallDrill {
  const r = stream(seed)
  const kicker = CALLS.filter((c) => c.variant)
  // Half the time, the refused kicker game in its other variant: the trap
  const refused = r.below(4)
    ? kicker[r.below(kicker.length)]
    : CALLS[r.below(CALLS.length)]
  let proposed: Call
  if (refused.variant && r.below(2)) {
    proposed = {
      game: refused.game,
      variant: refused.variant === 'high' ? 'low' : 'high',
    }
  } else {
    const others = CALLS.filter((c) => c.game !== refused.game)
    proposed = r.below(5) ? others[r.below(others.length)] : refused
  }
  return {
    kind: 'secondCall',
    refused,
    proposed,
    legal: proposed.game !== refused.game,
  }
}

/* ── May you keep these dice? ── */

export interface KeepDrill {
  kind: 'keep'
  game: KickerGameId
  dice: Dice
  /** The positions the question proposes keeping */
  keep: number[]
  legal: boolean
  /** Why not, in the rules' words (null when legal) */
  problem: string | null
}

/** Every set of positions of five dice, as bit masks */
const SUBSETS = Array.from({ length: 31 }, (_, m) => m + 1).map((m) =>
  [0, 1, 2, 3, 4].filter((i) => m & (1 << i))
)

export function keepDrill(seed: number): KeepDrill {
  const r = stream(seed)
  const wantLegal = r.below(2) === 0
  for (let tries = 0; tries < 400; tries++) {
    const game = KICKER_GAMES[r.below(KICKER_GAMES.length)]
    const dice = r.dice(5)
    const check = (keep: number[]) =>
      keepProblem(
        keep.map((i) => dice[i]),
        game,
        { hand: dice }
      )
    const legal = SUBSETS.filter((k) => check(k) === null)
    const illegal = SUBSETS.filter((k) => check(k) !== null && k.length <= 4)
    const pool = wantLegal ? legal : illegal
    if (!pool.length) continue
    const keep = pool[r.below(pool.length)]
    return {
      kind: 'keep',
      game,
      dice,
      keep,
      legal: wantLegal,
      problem: check(keep),
    }
  }
  throw new Error('No keep drill found')
}

export type Drill = GamesDrill | LoserDrill | SecondCallDrill | KeepDrill

export function makeDrill(kind: DrillKind, seed: number): Drill {
  switch (kind) {
    case 'games':
      return gamesDrill(seed)
    case 'loser':
      return loserDrill(seed)
    case 'secondCall':
      return secondCallDrill(seed)
    case 'keep':
      return keepDrill(seed)
  }
}
