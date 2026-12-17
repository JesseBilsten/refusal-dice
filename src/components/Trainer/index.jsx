import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { ChoiceGroup, Panel, Stat } from '../Page'
import { Die, Hand } from '../Dice'
import {
  Branches,
  Disclosure,
  MathSteps,
  OddsDecision,
  Questions,
} from '../Odds'
import { refusalView } from '../RefusalDecision/odds'
import Seat from '../Table/Seat'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { useSimulation } from '../Odds/use-simulation'
import { useHouseRules } from '../Settings/house-rules'
import { formatCallLabel, GAMES_MAP } from '../../lib/games-config'
import { cn } from '../../lib/utils'
import { standings, viewFor } from '../../engine'
import { acceptOddsFor, acceptOddsOf, callLoss } from '../../strategy'
import { YOU, bossHandName, handText } from '../Play/play-model'
import {
  FOCUSES,
  addToTally,
  bossTable,
  describe,
  drawSituation,
  emptyTally,
  grade,
  orderQuestions,
  parseSituationCode,
  refusalQuestions,
  situationCode,
  tableSize,
} from './trainer-model'
import TrainerStats from './TrainerStats'
import { clearStats, loadStats, recordDecision, toRecord } from './trainer-stats'

/**
 * The decision trainer: a real moment from a game against solid bots, the
 * question "what do you do?", then the odds of every option, measured as
 * your chance of the pencil this round (trainer-model.ts). The Hammer's
 * decision (the Hammer's call and a bark included) is played out by solid
 * bots in a worker, starting as soon as the situation appears.
 */

// Rounds played out per decision, as in Play's hints: about ±1.5 points each
const DECISION_SAMPLES = 1000
// Refusals show where refusing leads (the 2nd refusal, each second call), so they play more
const REFUSAL_SAMPLES = 2000
// Call order compares two orders that differ by a few points, so it plays more rounds
const ORDER_SAMPLES = 3000
const samplesFor = (kind) =>
  kind === 'refusal'
    ? REFUSAL_SAMPLES
    : kind === 'order'
      ? ORDER_SAMPLES
      : DECISION_SAMPLES

/** "2 points" (percentage points, rounded; at least 1) */
const points = (p) => {
  const n = Math.max(1, Math.round(p * 100))
  return `${n} ${n === 1 ? 'point' : 'points'}`
}

/** "3 net pencils" per 100 rounds (rounded; at least 1) */
const netPencils = (v) => {
  const n = Math.max(1, Math.round(v * 100))
  return `${n} net ${n === 1 ? 'pencil' : 'pencils'}`
}

const gameName = (call) => GAMES_MAP[call.game]?.name || call.game

/** Names for hint-stats and the situation line, for this game state */
function namesFor(state) {
  const seatName = Object.fromEntries(state.seats.map((s) => [s.id, s.name]))
  const call = 'call' in state.phase ? state.phase.call : null
  return {
    call: formatCallLabel,
    player: (id) => seatName[id] || id,
    hand: (dice, kept = []) =>
      call ? handText(dice, call, kept, gameName) : dice.join('-'),
  }
}

const cap = (t) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`

/**
 * The line under a seat while playing from the bottom: the hand, and how
 * many rolls that player has left (or that they're safe). Boss has its own.
 */
function seatDetail(state, id, names) {
  const phase = state.phase
  if (phase.kind === 'boss') return bossSeatDetail(state, id, names)
  if (phase.kind !== 'play') return undefined
  const st = standings(state).find((s) => s.player === id)
  if (!st) return undefined
  if (st.status === 'safe') return 'In the cup: safe this round'
  const hand = names.hand(state.dice[id], phase.rolling[id]?.kept ?? [])
  return `${cap(hand)} · ${st.allDay ? 'all day' : `${st.rollsLeft} ${st.rollsLeft === 1 ? 'roll' : 'rolls'} left`}`
}

/** Boss: who's the Boss, who has taken their last roll (stood or rolled), who's still to roll */
function bossSeatDetail(state, id, names) {
  const phase = state.phase
  const t = bossTable(state)
  if (id === phase.boss)
    return t
      ? t.hidden
        ? `The Boss · came up · at least ${bossHandName(t.showing)}, ${t.hidden} rolled in secret`
        : `The Boss · came up · ${bossHandName(t.showing)}`
      : 'The Boss · rolling in secret'
  const hand = cap(names.hand(state.dice[id]))
  if (!t) return hand
  if (id === YOU) return `${hand} · your last roll`
  if (!t.done.includes(id)) return `${hand} · last roll still to come`
  const from = state.log.map((e) => e.type).lastIndexOf('comeUp')
  const stood = state.log
    .slice(from)
    .some((e) => e.type === 'stood' && e.player === id)
  return `${hand} · ${stood ? 'stood' : 'rolled'}, all day`
}

/** The dice to show for a seat: your own whole, others as the table sees them */
function SeatDice({ state, id, view }) {
  const phase = state.phase
  const call = 'call' in phase ? phase.call : null
  const dice = id === YOU ? state.dice[id] : view.dice[id]
  if (!dice) return <p className="text-sm text-muted-foreground">Dice hidden</p>
  const hidden = dice.filter((d) => d == null).length
  if (hidden)
    return (
      <div className="flex flex-wrap items-center gap-1">
        {dice.map((d, i) =>
          d == null ? null : <Die key={i} value={d} size="xs" />
        )}
        <span className="text-sm text-muted-foreground">{hidden} hidden</span>
      </div>
    )
  if (!call || phase.kind === 'refusal') return <Hand dice={dice} size="sm" />
  const putOut = phase.kind === 'tresAway' ? phase.hands[id]?.out : undefined
  const committed = phase.kind === 'play' ? phase.rolling[id]?.kept : undefined
  return (
    <Hand
      dice={dice}
      game={call.game}
      variant={call.variant}
      putOut={putOut}
      committed={committed}
      size="sm"
    />
  )
}

export default function Trainer({ className }) {
  const [rules] = useHouseRules()
  const [focus, setFocus] = useState('all')
  const [seed, setSeed] = useState(null)
  const [picked, setPicked] = useState(null)
  const [tally, setTally] = useState(emptyTally)

  const [copied, setCopied] = useState(false)
  // Your stats, kept in this browser (read after mount: the server render has none)
  const [records, setRecords] = useState([])
  const top = useRef(null)
  useEffect(() => setRecords(loadStats()), [])

  // The first situation, after mount (the server render stays empty): the one
  // a link names (?s=CODE), or a random one
  useEffect(() => {
    let linked = null
    try {
      const code = new URLSearchParams(window.location.search).get('s')
      linked = code && parseSituationCode(code)
    } catch (e) {
      linked = null
    }
    if (linked) {
      setFocus(linked.focus)
      setSeed(linked.seed)
    } else setSeed(Math.floor(Math.random() * 2 ** 31))
  }, [])

  const code =
    seed == null
      ? null
      : situationCode(seed, focus, Boolean(rules.montereyLoneKeep))
  const copyLink = () => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('s', code)
      navigator.clipboard.writeText(url.toString()).then(
        () => setCopied(true),
        () => setCopied(false)
      )
    } catch (e) {
      setCopied(false)
    }
  }
  useEffect(() => setCopied(false), [code])

  const situation = useMemo(() => {
    if (seed == null) return null
    return drawSituation(seed, focus, namesFor, rules)
  }, [seed, focus, rules.montereyLoneKeep]) // eslint-disable-line react-hooks/exhaustive-deps

  const names = useMemo(
    () => situation && namesFor(situation.state),
    [situation]
  )
  const view = useMemo(
    () => situation && viewFor(situation.state, YOU),
    [situation]
  )

  // Play the options out as soon as the situation appears, so the answer is ready when you pick
  const request = useMemo(() => {
    if (!situation) return null
    if (situation.kind === 'refusal')
      return {
        kind: 'refusal',
        options: { ...situation.stats.refusal, samples: REFUSAL_SAMPLES },
      }
    return {
      kind: 'decision',
      options: {
        state: situation.state,
        me: YOU,
        choices: situation.options.map((o) => ({
          label: o.label,
          actions: o.actions,
          then: o.then,
        })),
        samples: samplesFor(situation.kind),
      },
    }
  }, [situation])
  const sim = useSimulation(request)

  // Each option's chance of the pencil (and its error, when played out)
  const odds = useMemo(() => {
    if (!situation) return null
    if (!sim.result || sim.running) return null
    // For one render after a new situation, the hook still holds the last one's result: skip it
    // (it's reset before you can pick, since picking clears with each new situation)
    const fits =
      situation.kind === 'refusal'
        ? Boolean(sim.result.accept)
        : Array.isArray(sim.result) &&
          sim.result.length === situation.options.length
    if (!fits) return null
    if (situation.kind === 'refusal')
      return {
        accept: { p: sim.result.accept.pencil, error: sim.result.accept.error },
        refuse: { p: sim.result.refuse.pencil, error: sim.result.refuse.error },
      }
    return Object.fromEntries(
      situation.options.map((o, i) => [
        o.id,
        {
          p: sim.result[i].pencil,
          error: sim.result[i].error,
          other: sim.result[i].other,
          net: sim.result[i].net,
          netError: sim.result[i].netError,
          paths: sim.result[i].orderPaths,
        },
      ])
    )
  }, [situation, sim.result, sim.running])

  // A refusal's breakdown: where refusing leads, and the questions it raises
  const refusal = useMemo(() => {
    if (situation?.kind !== 'refusal' || !odds) return null
    const { dice, call, position, players } = situation.stats.refusal
    const estimate = sim.result
    return {
      view: refusalView({
        estimate,
        dice,
        call,
        position,
        players,
        name: formatCallLabel,
        rules,
      }),
      questions: refusalQuestions(
        estimate,
        {
          call,
          position,
          players,
          callOdds: callLoss(dice, call, rules),
          holding: acceptOddsOf(dice, call, position, players, rules),
          holdings: acceptOddsFor(call, position, players, rules),
        },
        names
      ),
    }
  }, [situation, odds]) // eslint-disable-line react-hooks/exhaustive-deps

  // The Boss's own choices are scored in net pencils (higher is better)
  const net = situation?.measure === 'net'
  const margin = odds
    ? 2 *
      Math.max(...Object.values(odds).map((o) => (net ? o.netError : o.error)))
    : 0
  const graded = useMemo(
    () =>
      picked && odds
        ? grade(
            situation.options,
            Object.fromEntries(
              Object.entries(odds).map(([k, v]) => [k, net ? -v.net : v.p])
            ),
            picked,
            margin
          )
        : null,
    [picked, odds] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // Count each decision once its odds are in, and add it to your stats (kept in this browser)
  useEffect(() => {
    if (!graded) return
    setTally((t) => addToTally(t, graded))
    setRecords(recordDecision(toRecord(situation, graded)))
  }, [graded]) // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    setPicked(null)
    setSeed((s) => (s * 1103515245 + 12345) % 2 ** 31)
  }
  const changeFocus = (f) => {
    setFocus(f)
    setPicked(null)
  }
  // A weak spot's Practise button: switch to that kind and go back up to it
  const drill = (kind) => {
    changeFocus(kind)
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const forget = () => {
    clearStats()
    setRecords([])
  }

  const about = FOCUSES.find((f) => f.id === focus).about
  const text = situation && describe(situation, names)
  const state = situation?.state
  const players = state ? state.seats.filter((s) => !s.out) : []
  const others = players.filter((s) => s.id !== YOU)
  const me = state?.seats.find((s) => s.id === YOU)

  return (
    <div className={cn('space-y-6', className)}>
      <div ref={top} className="scroll-mt-20 space-y-2">
        <ChoiceGroup
          label="Practise"
          value={focus}
          onChange={changeFocus}
          options={FOCUSES.map(({ id, label }) => ({ value: id, label }))}
        />
        <p className="text-sm text-muted-foreground">{about}</p>
      </div>

      {tally.played > 0 && (
        <div className="grid grid-cols-2 gap-4">
          <Stat
            plain
            label="Best or close"
            value={`${tally.good} of ${tally.played}`}
          />
          <Stat
            plain
            label="Pencils given away"
            value={tally.given.toFixed(2)}
            sub="The extra chance of the pencil your other picks cost, added up"
          />
        </div>
      )}

      {!situation ? (
        <Panel title="Dealing a situation…" />
      ) : (
        <Panel title={text.heading} description={text.detail} tone="tool">
          <div className="space-y-4">
            <Seat
              name="You"
              you
              pencils={me.pencils}
              maxPencils={state.rules.pencilsToLose}
              badges={state.hammer === YOU ? ['🔨 Hammer'] : []}
              detail={seatDetail(state, YOU, names)}
            >
              <SeatDice state={state} id={YOU} view={view} />
            </Seat>
            {situation.kind === 'roll' && others.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {others.map((s) => (
                  <Seat
                    key={s.id}
                    name={s.name}
                    compact
                    pencils={s.pencils}
                    maxPencils={state.rules.pencilsToLose}
                    badges={state.hammer === s.id ? ['🔨 Hammer'] : []}
                    detail={seatDetail(state, s.id, names)}
                  >
                    <SeatDice state={state} id={s.id} view={view} />
                  </Seat>
                ))}
              </div>
            )}

            <div>
              <h3 className="text-subheading mb-2">What do you do?</h3>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {situation.options.map((o) => (
                  <Button
                    key={o.id}
                    size="lg"
                    variant={picked === o.id ? 'default' : 'outline'}
                    disabled={Boolean(picked)}
                    aria-pressed={picked === o.id}
                    onClick={() => setPicked(o.id)}
                    className="justify-start sm:justify-center"
                  >
                    {o.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                Situation <span className="font-mono">{code}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={copyLink}>
                {copied ? 'Link copied' : 'Copy link'}
              </Button>
            </div>
          </div>
        </Panel>
      )}

      <div aria-live="polite">
        {picked && !graded && (
          <Panel title="Playing it out…">
            <p className="text-sm text-muted-foreground">
              {samplesFor(situation.kind).toLocaleString()} rounds with solid
              bots, from this exact spot.
            </p>
          </Panel>
        )}

        {graded && (
          <Panel
            as="section"
            title={
              graded.verdict === 'best'
                ? '✓ The best move'
                : graded.verdict === 'tossup'
                  ? '≈ A toss-up'
                  : `✗ ${graded.best.label} was better`
            }
            description={
              net
                ? graded.verdict === 'best'
                  ? 'Your pick sends the most pencils to the others, net.'
                  : graded.verdict === 'tossup'
                    ? `Your pick is within ${netPencils(margin)} per 100 rounds of the best: too close to call.`
                    : `Your pick costs ${netPencils(graded.cost)} per 100 rounds.`
                : graded.verdict === 'best'
                  ? 'Your pick takes the pencil least often.'
                  : graded.verdict === 'tossup'
                    ? `Your pick is within ${points(margin)} of the best: too close to call.`
                    : `Your pick takes the pencil ${points(graded.cost)} more often.`
            }
          >
            <div className="space-y-4">
              <OddsDecision
                outcome="take the pencil"
                tieMargin={margin}
                net={net}
                options={graded.ranked.map((o) => ({
                  id: o.id,
                  label: o.label,
                  title: (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {o.label}
                      {o.id === picked && (
                        <Badge variant="outline">Your pick</Badge>
                      )}
                    </span>
                  ),
                  error:
                    (net ? odds[o.id].netError : odds[o.id].error) || undefined,
                  ...(net
                    ? {
                        value: odds[o.id].net,
                        segments: [
                          {
                            p: odds[o.id].other,
                            label: 'Someone else takes the pencil',
                            kind: 'safe',
                          },
                          {
                            p: odds[o.id].p,
                            label: 'You take the pencil',
                            kind: 'lose',
                          },
                        ],
                      }
                    : {
                        segments: [
                          {
                            p: o.p,
                            label: 'You take the pencil',
                            kind: 'lose',
                          },
                        ],
                      }),
                }))}
              />
              {situation.kind === 'refusal' && refusal && (
                <>
                  {refusal.view.branches.length > 0 && (
                    <Branches
                      title="If you refuse: what happens next"
                      outcome="take the pencil"
                      rows={refusal.view.branches.slice(0, 6)}
                      note={
                        refusal.view.branches.length > 6
                          ? `Plus ${refusal.view.branches.length - 6} rarer second calls.`
                          : undefined
                      }
                    />
                  )}
                  <Disclosure title="Why accept or refuse">
                    <div className="space-y-3 p-3 pt-0 text-sm">
                      <Questions items={refusal.questions} />
                      <MathSteps
                        title="Refuse"
                        steps={refusal.view.refuseSteps}
                      />
                    </div>
                  </Disclosure>
                </>
              )}
              {situation.kind === 'order' && (
                <>
                  {graded.ranked.map((o) => {
                    const opt = situation.options.find((x) => x.id === o.id)
                    const paths = odds[o.id].paths
                    const first = opt.actions[0].call
                    return (
                      paths && (
                        <Branches
                          key={o.id}
                          title={`If you call ${names.call(first)} first`}
                          outcome="take the pencil"
                          rows={[
                            {
                              id: 'accepted',
                              label: `${tableSize(state) === 2 ? 'Accepted' : 'A refusal accepts'}: everyone plays ${names.call(first)}`,
                              share: paths.accepted.share,
                              p: paths.accepted.pencil,
                            },
                            {
                              id: 'refused',
                              label: `${tableSize(state) === 2 ? 'Refused' : 'Both refuse'}: you call ${names.call(opt.then)}`,
                              share: paths.refused.share,
                              p: paths.refused.pencil,
                            },
                          ]}
                        />
                      )
                    )
                  })}
                  <Disclosure title="Why the order matters">
                    <div className="p-3 pt-0 text-sm">
                      <Questions
                        items={orderQuestions(
                          situation,
                          Object.fromEntries(
                            situation.options.map((x) => [
                              x.id,
                              odds[x.id].paths,
                            ])
                          ),
                          names
                        )}
                      />
                    </div>
                  </Disclosure>
                </>
              )}
              <Disclosure title="How these odds are worked out">
                <div className="space-y-2 p-3 pt-0 text-sm">
                  <p>{situation.stats.why}</p>
                  <p className="text-muted-foreground">
                    {net
                      ? `${DECISION_SAMPLES.toLocaleString()} rounds played out by solid bots from this spot. As the Boss, picking ’em up never costs you a pencil, but coming up hands one to someone else, so each option is scored in net pencils: the pencils that go to someone else, minus yours, per 100 rounds (good to about ${netPencils(margin / 2)}). Picks within ${netPencils(margin)} of the best count as a toss-up.`
                      : `${samplesFor(situation.kind).toLocaleString()} rounds played out by solid bots from this spot, so each chance is good to about ${points(margin / 2)}. Picks within ${points(margin)} of the best count as a toss-up.`}
                    {situation.solid !== graded.best.id &&
                      ` The solid bots would have picked: ${situation.options.find((o) => o.id === situation.solid)?.label}.`}
                  </p>
                </div>
              </Disclosure>
              <Button size="lg" onClick={next}>
                Next situation <ArrowRight aria-hidden className="h-4 w-4" />
              </Button>
            </div>
          </Panel>
        )}
      </div>

      <TrainerStats records={records} onDrill={drill} onClear={forget} />
    </div>
  )
}
