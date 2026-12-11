import { FOCUSES, Graded, Kind, Situation } from './trainer-model'

/**
 * Personal stats for the decision trainer (ROADMAP Phase 2, item 5): every
 * graded decision is kept in this browser, and summed up by kind of
 * decision and by game, to show how you're doing, whether you're getting
 * better, and where you give the most pencils away.
 *
 * Signed-out, per browser (like Play's saved game). Storage can be missing
 * or full: every access is wrapped, and the trainer works without it.
 * Accounts (Phase 4) will move these to the server.
 */

export const STATS_KEY = 'refusal-dice:trainer-stats'
/** Bump when the stored shape changes; older stats are then dropped */
export const STATS_VERSION = 1
/** The newest decisions kept; older ones fall off */
export const MAX_RECORDS = 1000
/** "Lately": the newest decisions, compared with everything before them */
export const RECENT = 25
/** A weak spot needs at least this many decisions of its kind and game */
export const MIN_SPOT = 3

/** One graded decision, kept short for storage */
export interface DecisionRecord {
  /** Kind of decision */
  k: Kind
  /** The game it was about (the call, the game being played, or the call that was best), or null */
  g: string | null
  /** Verdict: best, toss-up or costly */
  v: 'b' | 't' | 'c'
  /** How much more often your pick takes the pencil than the best option (0 unless costly) */
  c: number
}

export interface Line {
  played: number
  /** Best or toss-up picks */
  good: number
  /** Pencils given away: the costly picks' costs, added up */
  given: number
}

export interface KindLine extends Line {
  kind: Kind
  label: string
}

export interface WeakSpot extends Line {
  kind: Kind
  game: string | null
  /** Pencils given away per decision */
  rate: number
}

export interface Summary {
  total: Line
  /** The newest RECENT decisions, and every decision before them (null until there are more than RECENT) */
  recent: Line | null
  earlier: Line | null
  /** Each kind you've practised, in the trainer's order */
  byKind: KindLine[]
  /** The kind and game with the most pencils given away per decision, worst first (up to 3) */
  weakSpots: WeakSpot[]
}

const KIND_LABELS: Record<Kind, string> = Object.fromEntries(
  FOCUSES.filter((f) => f.id !== 'all').map((f) => [f.id, f.label])
) as Record<Kind, string>

export const kindLabel = (k: Kind) => KIND_LABELS[k]

/** The game a situation is about: the call being refused or played, Tres Away or Boss, or the call that was best */
export function gameOf(situation: Situation, graded: Graded): string | null {
  const phase = situation.state.phase as {
    kind: string
    call?: { game: string }
  }
  if (phase.kind === 'tresAway') return 'tres-away'
  if (phase.kind === 'boss') return 'boss'
  if (phase.call) return phase.call.game
  if (situation.kind === 'call' || situation.kind === 'order') {
    const best = situation.options.find((o) => o.id === graded.best.id)
    const action = best?.actions?.[0] as
      | { type: string; call?: { game: string } }
      | undefined
    if (action?.call) return action.call.game
    if (action?.type === 'bark') return 'barking'
  }
  return null
}

export function toRecord(situation: Situation, graded: Graded): DecisionRecord {
  return {
    k: situation.kind,
    g: gameOf(situation, graded),
    v:
      graded.verdict === 'best' ? 'b' : graded.verdict === 'tossup' ? 't' : 'c',
    // Four places is plenty (a hundredth of a point) and keeps storage small
    c: graded.verdict === 'costly' ? Math.round(graded.cost * 1e4) / 1e4 : 0,
  }
}

const emptyLine = (): Line => ({ played: 0, good: 0, given: 0 })

function add(line: Line, r: DecisionRecord): Line {
  return {
    played: line.played + 1,
    good: line.good + (r.v === 'c' ? 0 : 1),
    given: line.given + r.c,
  }
}

const sum = (records: DecisionRecord[]) => records.reduce(add, emptyLine())

/** Sum up decisions, oldest first */
export function summarize(records: DecisionRecord[]): Summary {
  const kinds = FOCUSES.map((f) => f.id).filter(
    (id): id is Kind => id !== 'all'
  )
  const byKind = kinds
    .map((kind) => ({
      kind,
      label: kindLabel(kind),
      ...sum(records.filter((r) => r.k === kind)),
    }))
    .filter((l) => l.played > 0)

  const spots = new Map<string, WeakSpot>()
  for (const r of records) {
    const key = `${r.k}|${r.g ?? ''}`
    const prev = spots.get(key) ?? {
      kind: r.k,
      game: r.g,
      rate: 0,
      ...emptyLine(),
    }
    spots.set(key, { ...prev, ...add(prev, r) })
  }
  const weakSpots = [...spots.values()]
    .filter((s) => s.played >= MIN_SPOT && s.given > 0)
    .map((s) => ({ ...s, rate: s.given / s.played }))
    .sort((a, b) => b.rate - a.rate || b.played - a.played)
    .slice(0, 3)

  const split = records.length > RECENT
  return {
    total: sum(records),
    recent: split ? sum(records.slice(-RECENT)) : null,
    earlier: split ? sum(records.slice(0, -RECENT)) : null,
    byKind,
    weakSpots,
  }
}

// Storage

export interface Store {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** The browser's localStorage, or null (server render, or storage blocked) */
const storage = (): Store | null => {
  try {
    return (globalThis as { localStorage?: Store }).localStorage ?? null
  } catch {
    return null
  }
}

const KINDS = new Set(['call', 'order', 'refusal', 'roll'])
const VERDICTS = new Set(['b', 't', 'c'])

const validRecord = (r: unknown): r is DecisionRecord => {
  const x = r as DecisionRecord
  return (
    !!x &&
    KINDS.has(x.k) &&
    VERDICTS.has(x.v) &&
    typeof x.c === 'number' &&
    Number.isFinite(x.c) &&
    x.c >= 0 &&
    (x.g === null || typeof x.g === 'string')
  )
}

/** Stored decisions, oldest first: the current version's well-formed ones, or none */
export function parseStats(raw: string | null): DecisionRecord[] {
  if (!raw) return []
  try {
    const s = JSON.parse(raw)
    if (s?.v !== STATS_VERSION || !Array.isArray(s.records)) return []
    return s.records.filter(validRecord).slice(-MAX_RECORDS)
  } catch {
    return []
  }
}

export function loadStats(store: Store | null = storage()): DecisionRecord[] {
  try {
    return parseStats(store ? store.getItem(STATS_KEY) : null)
  } catch {
    return []
  }
}

/** Add a decision and return the stored list (or just the list, when it can't be stored) */
export function recordDecision(
  record: DecisionRecord,
  store: Store | null = storage()
): DecisionRecord[] {
  const records = [...loadStats(store), record].slice(-MAX_RECORDS)
  try {
    store?.setItem(STATS_KEY, JSON.stringify({ v: STATS_VERSION, records }))
  } catch {
    // Storage full or blocked: the trainer goes on without stats
  }
  return records
}

export function clearStats(store: Store | null = storage()): void {
  try {
    store?.removeItem(STATS_KEY)
  } catch {
    // Nothing to do
  }
}
