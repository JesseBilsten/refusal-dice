import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'gatsby'
import { ArrowRight } from 'lucide-react'
import { Panel, Stat } from '../Page'
import { Hand } from '../Dice'
import { Disclosure } from '../Odds'
import { Badge } from '../ui/badge'
import { buttonVariants } from '../ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import { useSimulation } from '../Odds/use-simulation'
import { describe } from '../Trainer/trainer-model'
import { kindLabel } from '../Trainer/trainer-stats'
import { namesFor } from '../Trainer/names'
import { YOU } from './play-model'
import {
  REVIEW_REFUSAL_SAMPLES,
  REVIEW_SAMPLES,
  gradeItem,
  reviewItems,
  reviewRequest,
  reviewSummary,
} from './review-model'

/** "4 points" of pencil chance (at least 1) */
const points = (p) => {
  const n = Math.max(1, Math.round(p * 100))
  return `${n} ${n === 1 ? 'point' : 'points'}`
}
const pct = (p) => `${Math.round(p * 100)}%`
const VERDICT = {
  best: { text: 'Best', variant: 'default' },
  tossup: { text: 'Toss-up', variant: 'outline' },
  costly: { text: 'Costly', variant: 'secondary' },
}

/**
 * After a game: each of your decisions, played out by solid bots the way
 * the trainer does it, one at a time in a worker. How often you made the
 * best pick (or one too close to call), the chance of the pencil your other
 * picks gave away, your three costliest picks with every option's odds,
 * and a link to practise that kind of decision in the trainer.
 *
 * `decisions` come from Play (review-model.ts `record`): the game before
 * each of your moves, and the move.
 */
export default function GameReview({ decisions, className }) {
  const items = useMemo(
    () => reviewItems(decisions || [], namesFor),
    [decisions]
  )
  const [graded, setGraded] = useState([])
  useEffect(() => setGraded([]), [items])

  // Grade one decision at a time: the next ungraded one
  const next = graded.length < items.length ? items[graded.length] : null
  const sim = useSimulation(next ? reviewRequest(next) : null)
  useEffect(() => {
    if (!next || !sim.result || sim.running) return
    const g = gradeItem(next, sim.result)
    // A result left over from the previous decision doesn't fit: wait for this one's
    if (g)
      setGraded((done) => (done.length === next.n - 1 ? [...done, g] : done))
  }, [sim.result, sim.running]) // eslint-disable-line react-hooks/exhaustive-deps

  const summary = useMemo(() => reviewSummary(items, graded), [items, graded])
  const done = graded.length === items.length

  if (!items.length)
    return (
      <Panel
        className={className}
        title="Your game, reviewed"
        description="None of your moves this game was a real choice (or the game was resumed from a save), so there's nothing to review."
      />
    )

  const { tally } = summary
  return (
    <Panel
      className={className}
      title="Your game, reviewed"
      description={
        done
          ? `Each of your ${items.length} decisions, played out from where you stood by solid bots.`
          : `Playing out your decisions from where you stood: ${graded.length} of ${items.length} done.`
      }
    >
      <div aria-live="polite" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat
          plain
          label="Best or close"
          value={tally.played ? pct(tally.good / tally.played) : '–'}
          sub={`${tally.good} of ${tally.played}`}
        />
        <Stat
          plain
          label="Pencils given away"
          value={tally.given.toFixed(2)}
          sub="The extra chance of the pencil your other picks cost, added up"
        />
        {done && summary.byKind.length > 0 && (
          <Stat
            plain
            label="Your weakest kind"
            value={kindLabel(weakest(summary.byKind).kind)}
            sub={`${weakest(summary.byKind).tally.good} of ${weakest(summary.byKind).tally.played} best or close`}
          />
        )}
      </div>

      {summary.costliest.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className="text-heading">
            {done ? 'Your costliest picks' : 'Costliest so far'}
          </h3>
          {summary.costliest.map(({ item, graded: g }) => (
            <Mistake key={item.n} item={item} graded={g} />
          ))}
        </div>
      )}
      {done && !summary.costliest.length && (
        <p className="mt-6">
          No costly picks: every decision was the best one or too close to call.
        </p>
      )}

      {graded.length > 0 && (
        <div className="mt-6">
          <Disclosure title="Every decision">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Round</TableHead>
                  <TableHead>Decision</TableHead>
                  <TableHead>Your pick</TableHead>
                  <TableHead className="text-right">Verdict</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {graded.map((g, i) => (
                  <TableRow key={items[i].n}>
                    <TableCell>{items[i].round}</TableCell>
                    <TableCell>{kindLabel(items[i].kind)}</TableCell>
                    <TableCell>{g.mine.label}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={VERDICT[g.verdict].variant}>
                        {VERDICT[g.verdict].text}
                      </Badge>
                      {g.verdict === 'costly' && (
                        <span className="ml-2 text-sm text-muted-foreground">
                          +{points(g.cost)}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Disclosure>
        </div>
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        {REVIEW_SAMPLES.toLocaleString()} rounds per option (
        {REVIEW_REFUSAL_SAMPLES.toLocaleString()} for refusals) against solid
        bots, not perfect ones, so picks within a few points of the best count
        as a toss-up. Other players' dice are dealt at random from what you
        could see.
      </p>
    </Panel>
  )
}

/** The kind with the lowest share of best-or-close picks (ties: the one with more decisions) */
function weakest(byKind) {
  return [...byKind].sort(
    (a, b) =>
      a.tally.good / a.tally.played - b.tally.good / b.tally.played ||
      b.tally.played - a.tally.played
  )[0]
}

/** One costly pick: the moment, your hand, every option's odds and a way to practise it */
function Mistake({ item, graded }) {
  const s = item.situation
  const names = namesFor(s.state)
  const text = describe(s, names)
  const net = s.measure === 'net'
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">
          Round {item.round}: {text.heading}
        </p>
        <span className="text-sm text-muted-foreground">
          Cost you {net ? `${points(graded.cost)} net` : points(graded.cost)}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{text.detail}</p>
      <div className="mt-3">
        <Hand dice={s.state.dice[YOU]} size="sm" />
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {graded.ranked.map((o) => (
          <li key={o.id} className="flex justify-between gap-4">
            <span>
              {o.label}
              {o.id === graded.mine.id && (
                <Badge variant="secondary" className="ml-2">
                  Your pick
                </Badge>
              )}
              {o.id === graded.best.id && <Badge className="ml-2">Best</Badge>}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {net ? `${(-o.p).toFixed(2)} net` : pct(o.p)}
            </span>
          </li>
        ))}
      </ul>
      <Link
        to={`/trainer/?focus=${item.kind}`}
        className={buttonVariants({
          variant: 'outline',
          size: 'sm',
          className: 'mt-4 gap-2',
        })}
      >
        Practise {kindLabel(item.kind).toLowerCase()} in the trainer
        <ArrowRight aria-hidden className="h-4 w-4" />
      </Link>
    </div>
  )
}
