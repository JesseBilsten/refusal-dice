/**
 * The trainer's personal stats (src/components/Trainer/trainer-stats.ts):
 * graded decisions kept in this browser and summed up by kind and game.
 */
import { Call } from '../engine'
import { YOU } from '../components/Play/play-model'
import {
  Focus,
  drawSituation,
  grade,
} from '../components/Trainer/trainer-model'
import {
  DecisionRecord,
  MAX_RECORDS,
  RECENT,
  STATS_KEY,
  Store,
  clearStats,
  gameOf,
  loadStats,
  parseStats,
  recordDecision,
  summarize,
  toRecord,
} from '../components/Trainer/trainer-stats'

const callName = (c: Call) => `${c.game}${c.variant ? ` ${c.variant}` : ''}`
const names = {
  call: callName,
  player: (id: string) => (id === YOU ? 'You' : id),
  hand: (dice: number[]) => dice.join(''),
}

const memoryStore = (): Store & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const rec = (
  k: DecisionRecord['k'],
  g: string | null,
  v: DecisionRecord['v'],
  c = 0
): DecisionRecord => ({ k, g, v, c })

test('a graded pick becomes a record with its kind, game and cost', () => {
  for (const focus of ['call', 'order', 'refusal', 'roll'] as Focus[]) {
    for (let seed = 1; seed <= 3; seed++) {
      const s = drawSituation(seed, focus, () => names)
      // The first option best, the last picked: costly by 5 points
      const values = Object.fromEntries(
        s.options.map((o, i) => [o.id, 0.3 + i * 0.05])
      )
      const last = s.options[s.options.length - 1].id
      const g = grade(s.options, values, last, 0.01)
      const r = toRecord(s, g)
      expect(r.k).toBe(s.kind)
      expect(r.v).toBe('c')
      expect(r.c).toBeCloseTo((s.options.length - 1) * 0.05, 4)
      const phase = s.state.phase as { kind: string; call?: { game: string } }
      if (phase.kind === 'tresAway') expect(r.g).toBe('tres-away')
      else if (phase.kind === 'boss') expect(r.g).toBe('boss')
      else if (phase.call) expect(r.g).toBe(phase.call.game)
      else expect(typeof r.g).toBe('string') // a call: the best call, or barking

      // Picking the best is free
      const best = toRecord(s, grade(s.options, values, s.options[0].id, 0.01))
      expect(best).toEqual({ k: s.kind, g: gameOf(s, g), v: 'b', c: 0 })
    }
  }
})

test('summarize: totals, by kind in the trainer’s order, recent vs earlier', () => {
  const records = [
    rec('refusal', '10-2', 'c', 0.04),
    rec('call', 'boss', 'b'),
    rec('refusal', '10-2', 't'),
  ]
  const s = summarize(records)
  expect(s.total).toEqual({ played: 3, good: 2, given: 0.04 })
  expect(s.byKind.map((k) => [k.kind, k.label, k.played])).toEqual([
    ['call', 'Calling', 1],
    ['refusal', 'Refusing', 2],
  ])
  expect(s.recent).toBeNull()
  expect(s.earlier).toBeNull()

  const many = [
    ...Array.from({ length: 10 }, () => rec('roll', 'pairs', 'c', 0.1)),
    ...Array.from({ length: RECENT }, () => rec('roll', 'pairs', 'b')),
  ]
  const t = summarize(many)
  expect(t.recent).toEqual({ played: RECENT, good: RECENT, given: 0 })
  expect(t.earlier!.played).toBe(10)
  expect(t.earlier!.given).toBeCloseTo(1, 6)
})

test('weak spots: most pencils given away per decision, with enough decisions, worst first', () => {
  const records = [
    // 3 Monterey refusals, 0.06 given: 0.02 each
    rec('refusal', 'monterey', 'c', 0.06),
    rec('refusal', 'monterey', 'b'),
    rec('refusal', 'monterey', 'b'),
    // 4 Boss rolls, 0.2 given: 0.05 each
    rec('roll', 'boss', 'c', 0.1),
    rec('roll', 'boss', 'c', 0.1),
    rec('roll', 'boss', 't'),
    rec('roll', 'boss', 'b'),
    // Only 2 decisions: not enough to call it a weak spot
    rec('call', '10-4', 'c', 0.3),
    rec('call', '10-4', 'c', 0.3),
    // Nothing given away: not a weak spot
    rec('order', null, 'b'),
    rec('order', null, 'b'),
    rec('order', null, 'b'),
  ]
  const spots = summarize(records).weakSpots
  expect(spots.map((s) => [s.kind, s.game])).toEqual([
    ['roll', 'boss'],
    ['refusal', 'monterey'],
  ])
  expect(spots[0].rate).toBeCloseTo(0.05, 6)
  expect(spots[1].rate).toBeCloseTo(0.02, 6)
})

test('storage: records persist, cap at the newest MAX_RECORDS, and clear', () => {
  const store = memoryStore()
  expect(loadStats(store)).toEqual([])
  recordDecision(rec('call', '10-2', 'b'), store)
  recordDecision(rec('roll', 'boss', 'c', 0.07), store)
  expect(loadStats(store)).toEqual([
    rec('call', '10-2', 'b'),
    rec('roll', 'boss', 'c', 0.07),
  ])

  for (let i = 0; i < MAX_RECORDS + 5; i++)
    recordDecision(rec('refusal', '10-3', 'b'), store)
  const kept = loadStats(store)
  expect(kept).toHaveLength(MAX_RECORDS)
  expect(kept.every((r) => r.k === 'refusal')).toBe(true)

  clearStats(store)
  expect(store.data.has(STATS_KEY)).toBe(false)
  expect(loadStats(store)).toEqual([])
})

test('storage: bad, old or missing data reads as no stats, and a broken store never throws', () => {
  expect(parseStats(null)).toEqual([])
  expect(parseStats('not json')).toEqual([])
  expect(parseStats(JSON.stringify({ v: 0, records: [] }))).toEqual([])
  expect(
    parseStats(
      JSON.stringify({
        v: 1,
        records: [
          rec('call', '10-2', 'b'),
          { k: 'dance', g: null, v: 'b', c: 0 },
          { k: 'roll', g: null, v: 'c', c: -1 },
          { k: 'roll', g: 5, v: 'b', c: 0 },
        ],
      })
    )
  ).toEqual([rec('call', '10-2', 'b')])

  const broken: Store = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('full')
    },
    removeItem: () => {
      throw new Error('blocked')
    },
  }
  expect(loadStats(broken)).toEqual([])
  expect(recordDecision(rec('call', '10-2', 'b'), broken)).toEqual([
    rec('call', '10-2', 'b'),
  ])
  expect(() => clearStats(broken)).not.toThrow()
  expect(loadStats(null)).toEqual([])
})
