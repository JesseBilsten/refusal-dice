import { bossHand, razzleScore } from '../../engine'
import { CALL_ODDS_PLAYERS, callLoss } from '../../strategy'
import { gradesFor } from '../Odds/grades'
import { aTable } from '../../lib/games-config'

/**
 * When to call a specialty game: how often the Hammer stays off the
 * pencil calling it, by the hand they start with. Every roll of five
 * (7,776, so each counts as often as it comes up), from call-odds.ts, so
 * it follows the rules and the bots whenever that table is regenerated.
 * Every function takes the table size (`players`, 2–8, default 3): an
 * even share, and so the hands worth calling, change with it.
 */

const count = (dice, test) => dice.filter(test).length
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five']
/** "No wilds", "One wild", "Two wilds" */
const counted = (n, one, many) => `${WORDS[n]} ${n === 1 ? one : many}`
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1)

const BOSS_ORDER = ['high-card', 'pair', 'two-pair', 'three-of-a-kind', 'full-house', 'four-of-a-kind', 'five-of-a-kind']
const BOSS_NAMES = {
  'high-card': 'High card',
  pair: 'A pair',
  'two-pair': 'Two pair',
  'three-of-a-kind': 'Three of a kind',
  'full-house': 'A full house',
  'four-of-a-kind': 'Four of a kind',
  'five-of-a-kind': 'Five of a kind',
}
const BOSS_SHORT = ['High card+', 'Pair+', 'Two pair+', 'Trips+', 'Full house+', 'Quads+', 'Five-kind']

/**
 * Per game: how a starting roll is grouped (`by`, an index into the
 * rows, best last), each group's label, "this or better" in words, and
 * (where the site grades hands by it) the game's call thresholds
 * (`thresholds`, as classifySpecialtyRoll in game-validation reads them) and filter labels
 * (`filter`) from a group. `orBetter(key, again)` is shorter on a second
 * mention; `also` is another hand worth calling, outside the groups.
 */
export const SPECIALTY_CALLS = {
  razzle: {
    by: (dice) => count(dice, (d) => d === 1 || d === 6),
    label: (n) => counted(n, 'wild', 'wilds'),
    orBetter: (n, again) => `${lower(WORDS[n])} or more${again ? '' : ' wild 6s (1s count as 6s)'}`,
    // Five of any number grades Strong whatever the wilds (checked in Jest)
    also: 'or five of any number',
    alsoMakes: (dice) => razzleScore(dice).count === 5,
    thresholds: (good, strong) => ({ wildSixesGood: good, wildSixesStrong: strong }),
    filter: (n, tier) => `${n}+ wilds${tier === 'strong' ? ' / 5-kind' : ''}`,
  },
  boss: {
    by: (dice) => BOSS_ORDER.indexOf(bossHand(dice).category),
    label: (i) => BOSS_NAMES[BOSS_ORDER[i]],
    orBetter: (i) => `${lower(BOSS_NAMES[BOSS_ORDER[i]])} or better`,
    // game-validation's Boss ranks start at 1 (high card)
    thresholds: (good, strong) => ({ rankGood: good + 1, rankStrong: strong + 1 }),
    filter: (i) => BOSS_SHORT[i],
  },
  'tres-away': {
    by: (dice) => count(dice, (d) => d === 3),
    label: (n) => counted(n, '3', '3s'),
    orBetter: (n, again) => (n === 1 ? 'a 3 or more' : `${n} or more 3s`) + (again ? '' : ' (3s count 0)'),
    thresholds: (good, strong) => ({ threesGood: good, threesStrong: strong }),
    filter: (n) => (n === 1 ? 'A 3+' : `${n}+ 3s`),
  },
}

/** A Strong call (gradesFor): the Hammer stays off the pencil at least this often */
const strongAt = (players) => 1 - gradesFor(players)[0].max

const CACHE = new Map()

/**
 * { players, even, rows: [{ key, label, rolls, safe }], good, strong,
 * firstAbove } for `game`: `safe` is the chance the Hammer stays off the
 * pencil calling it with a hand in that group (when everyone plays it);
 * `even` is an even share (1 − 1/players). `good` is the first group from
 * which every better one beats an even share, `strong` the first from
 * which every one grades Strong (the row's key, or null); `firstAbove` is
 * `good` in words. At `players` at the table.
 */
export function specialtyCalls(game, players = CALL_ODDS_PLAYERS) {
  const id = `${game}:${players}`
  if (CACHE.has(id)) return CACHE.get(id)
  const spec = SPECIALTY_CALLS[game]
  if (!spec) return null
  const groups = new Map()
  const rec = (dice) => {
    if (dice.length === 5) {
      const k = spec.by(dice)
      const g = groups.get(k) ?? { rolls: 0, safe: 0 }
      g.rolls += 1
      g.safe += 1 - callLoss(dice, { game }, undefined, players)
      groups.set(k, g)
      return
    }
    for (let v = 1; v <= 6; v++) rec([...dice, v])
  }
  rec([])
  const rows = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([key, g]) => ({ key, label: spec.label(key), rolls: g.rolls, safe: g.safe / g.rolls }))
  const even = 1 - 1 / players
  const from = (min) => rows.find((r, i) => rows.slice(i).every((x) => x.safe >= min))?.key ?? null
  const good = rows.find((r, i) => rows.slice(i).every((x) => x.safe > even))?.key ?? null
  const strong = from(strongAt(players))
  const out = {
    players,
    even,
    rows,
    good,
    strong: strong == null || good == null ? strong : Math.max(good, strong),
    firstAbove: good == null ? null : spec.orBetter(good),
  }
  CACHE.set(id, out)
  return out
}

/**
 * The advice for calling `game`, worked out from the table above: "Call
 * with three of a kind or better. Two pair stays off the pencil 66% of
 * the time, short of an even share (67%)." `pct` formats a chance. When
 * no hand beats an even share at this table size, says so.
 */
export function callAdvice(game, pct, players = CALL_ODDS_PLAYERS) {
  const c = specialtyCalls(game, players)
  const spec = SPECIALTY_CALLS[game]
  if (!c) return null
  if (c.good == null) {
    const best = c.rows[c.rows.length - 1]
    return (
      `At ${aTable(c.players)} no starting hand beats an even share calling it: even ${lower(best.label)} ` +
      `stays off the pencil ${pct(best.safe)} of the time, short of ${pct(c.even)}. Call something else if you can.`
    )
  }
  const parts = [`Call with ${spec.orBetter(c.good)}${spec.also ? `, ${spec.also}` : ''}`]
  if (c.strong != null && c.strong > c.good) parts[0] += `; ${spec.orBetter(c.strong, true)} is a strong call`
  const below = c.rows[c.rows.findIndex((r) => r.key === c.good) - 1]
  if (below)
    parts.push(
      `${below.label} stays off the pencil ${pct(below.safe)} of the time, short of an even share ` +
        `(${pct(c.even)} at ${aTable(c.players)})`
    )
  return parts.join('. ') + '.'
}

/** Whether `dice` are worth calling `game` with, by callAdvice() */
export function worthCalling(game, dice, players = CALL_ODDS_PLAYERS) {
  const spec = SPECIALTY_CALLS[game]
  const { good } = specialtyCalls(game, players)
  return (good != null && spec.by(dice) >= good) || Boolean(spec.alsoMakes?.(dice))
}

/** A group no hand reaches: nothing is worth calling (or strong) at this table size */
const NONE = 99

/**
 * Each specialty game's call thresholds at `players`, worked out from the
 * call odds (classifySpecialtyRoll reads them)
 */
export function callThresholds(players = CALL_ODDS_PLAYERS) {
  const id = `callThresholds:${players}`
  if (CACHE.has(id)) return CACHE.get(id)
  const out = {}
  Object.entries(SPECIALTY_CALLS).forEach(([game, spec]) => {
    if (!spec.thresholds) return
    const { good, strong } = specialtyCalls(game, players)
    out[game] = spec.thresholds(good ?? NONE, strong ?? good ?? NONE)
  })
  CACHE.set(id, out)
  return out
}

/**
 * Each specialty game's Odds Lab filters at `players`, labeled to match
 * callThresholds(); just the one when a hand worth calling is already a
 * strong call, and none when no hand is worth calling
 */
export function callFilters(players = CALL_ODDS_PLAYERS) {
  const id = `callFilters:${players}`
  if (CACHE.has(id)) return CACHE.get(id)
  const out = {}
  Object.entries(SPECIALTY_CALLS).forEach(([game, spec]) => {
    if (!spec.filter) return
    const { good, strong } = specialtyCalls(game, players)
    if (good == null) return
    out[game] = [
      { id: 'competitive', label: spec.filter(good, 'competitive') },
      ...(strong != null && strong > good ? [{ id: 'strong', label: spec.filter(strong, 'strong') }] : []),
    ]
  })
  CACHE.set(id, out)
  return out
}
