import { Action, GameState, applyAction } from '../../engine'
import { botAction } from '../../strategy'
import {
  Graded,
  Kind,
  Situation,
  emptyTally,
  addToTally,
  grade,
  kindOf,
  pickedOption,
  situationAt,
  Tally,
} from '../Trainer/trainer-model'
import { HintNames } from './hint-stats'
import { YOU, newTable } from './play-model'

/**
 * The post-game review's pure side. Play records each of your moves (the
 * game as it stood, and what you did); after the game, each one that was
 * a real choice becomes a trainer situation, its options are played out
 * by solid bots (in a worker, one decision at a time) and your pick is
 * graded the trainer's way: best, a toss-up, or what it cost you in
 * chance of the pencil.
 */

/** One of your moves: the game just before it, and the move */
export interface Decision {
  state: GameState
  action: Action
}

/** Moves kept per game (a long game has a few hundred; older ones drop off) */
export const MAX_DECISIONS = 400

/** Rounds played out per decision: fewer than the trainer's, so a whole game reviews in a minute or two */
export const REVIEW_SAMPLES = 500
export const REVIEW_REFUSAL_SAMPLES = 1000

/** Whether a move is worth recording: yours, at a decision the trainer knows */
export function isDecision(state: GameState, action: Action): boolean {
  return 'player' in action && action.player === YOU && kindOf(state) !== null
}

/** Add a move to the record (newest last, capped) */
export function record(decisions: Decision[], state: GameState, action: Action): Decision[] {
  if (!isDecision(state, action)) return decisions
  return [...decisions, { state, action }].slice(-MAX_DECISIONS)
}

export interface ReviewItem {
  /** Position in the game's decisions, from 1 */
  n: number
  round: number
  kind: Kind
  situation: Situation
  /** The option you picked */
  picked: string
}

/** The moves that were real choices, as situations with your pick */
export function reviewItems(
  decisions: Decision[],
  namesOf: (state: GameState) => HintNames
): ReviewItem[] {
  const items: ReviewItem[] = []
  decisions.forEach((d) => {
    const situation = situationAt(d.state, namesOf(d.state))
    const picked = situation && pickedOption(situation, d.action)
    if (situation && picked)
      items.push({
        n: items.length + 1,
        round: d.state.round,
        kind: situation.kind,
        situation,
        picked,
      })
  })
  return items
}

/** The worker request that plays an item's options out (the trainer's, with fewer rounds) */
export function reviewRequest(item: ReviewItem) {
  const s = item.situation
  if (s.kind === 'refusal')
    return {
      kind: 'refusal',
      options: { ...s.stats.refusal, samples: REVIEW_REFUSAL_SAMPLES },
    }
  return {
    kind: 'decision',
    options: {
      state: s.state,
      me: YOU,
      choices: s.options.map((o) => ({
        label: o.label,
        actions: o.actions,
        then: o.then,
      })),
      samples: REVIEW_SAMPLES,
    },
  }
}

interface Estimate {
  pencil: number
  error: number
  net?: number
  netError?: number
}

/**
 * Grade an item from its worker result: each option's chance of the
 * pencil (or net pencils for the Boss's own choices), with picks within
 * twice the simulation's error of the best counted as a toss-up. Null when
 * the result doesn't fit the item.
 */
export function gradeItem(item: ReviewItem, result: unknown): Graded | null {
  const s = item.situation
  const net = s.measure === 'net'
  let values: Record<string, number>
  let errors: number[]
  if (s.kind === 'refusal') {
    const r = result as { accept?: Estimate; refuse?: Estimate }
    if (!r?.accept || !r?.refuse) return null
    values = { accept: r.accept.pencil, refuse: r.refuse.pencil }
    errors = [r.accept.error, r.refuse.error]
  } else {
    const r = result as Estimate[]
    if (!Array.isArray(r) || r.length !== s.options.length) return null
    values = Object.fromEntries(
      s.options.map((o, i) => [o.id, net ? -(r[i].net ?? 0) : r[i].pencil])
    )
    errors = r.map((e) => (net ? e.netError ?? e.error : e.error))
  }
  return grade(s.options, values, item.picked, 2 * Math.max(...errors))
}

export interface ReviewSummary {
  tally: Tally
  /** Your costliest picks, worst first (up to 3) */
  costliest: { item: ReviewItem; graded: Graded }[]
  /** Each kind of decision you made: how many and how many were best or close */
  byKind: { kind: Kind; tally: Tally }[]
}

const KIND_ORDER: Kind[] = ['call', 'order', 'refusal', 'roll']

export function reviewSummary(
  items: ReviewItem[],
  graded: (Graded | null | undefined)[]
): ReviewSummary {
  let tally = emptyTally()
  const kinds = new Map<Kind, Tally>()
  const costly: { item: ReviewItem; graded: Graded }[] = []
  items.forEach((item, i) => {
    const g = graded[i]
    if (!g) return
    tally = addToTally(tally, g)
    kinds.set(item.kind, addToTally(kinds.get(item.kind) ?? emptyTally(), g))
    if (g.verdict === 'costly') costly.push({ item, graded: g })
  })
  return {
    tally,
    costliest: costly.sort((a, b) => b.graded.cost - a.graded.cost).slice(0, 3),
    byKind: KIND_ORDER.filter((k) => kinds.has(k)).map((kind) => ({
      kind,
      tally: kinds.get(kind)!,
    })),
  }
}

/**
 * A seeded game with solid bots in every seat, yours making a different
 * pick every `slip`th decision: the design system's example, and tests.
 */
export function sampleDecisions(
  seed: number,
  bots: number,
  slip: number,
  namesOf: (state: GameState) => HintNames
): Decision[] {
  let state = newTable(bots, seed)
  let decisions: Decision[] = []
  let mine = 0
  for (let step = 0; step < 6000 && state.phase.kind !== 'gameOver'; step++) {
    let action: Action =
      state.phase.kind === 'roundOver' ? { type: 'nextRound' } : botAction(state)
    if (isDecision(state, action) && ++mine % slip === 0) {
      const s = situationAt(state, namesOf(state))
      const other = s?.options.find((o) => o.id !== s.solid && o.actions)
      if (s?.kind === 'refusal')
        action = { type: action.type === 'accept' ? 'refuse' : 'accept', player: YOU }
      else if (other) action = other.actions![0]
    }
    decisions = record(decisions, state, action)
    try {
      state = applyAction(state, action)
    } catch {
      break
    }
  }
  return decisions
}
