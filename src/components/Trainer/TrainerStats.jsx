import React, { useMemo, useState } from 'react'
import { Panel, Stat } from '../Page'
import { Button } from '../ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'
import { getGameName } from '../../lib/games-config'
import { RECENT, kindLabel, summarize } from './trainer-stats'

const pct = (good, played) =>
  played ? `${Math.round((100 * good) / played)}%` : '–'

/** Points of pencil chance given away per decision, e.g. "3.2 points" */
const perDecision = (given, played) => {
  const n = played ? (100 * given) / played : 0
  // One decimal under 10 points, dropping a trailing .0
  const text = String(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)
  return `${text} ${text === '1' ? 'point' : 'points'}`
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

const spotName = (spot) =>
  spot.game
    ? `${kindLabel(spot.kind)} · ${getGameName(spot.game)}`
    : kindLabel(spot.kind)

/** Lately against before, in words (only a change of 5 points or more counts) */
function trend(recent, earlier) {
  const now = recent.good / recent.played
  const then = earlier.good / earlier.played
  const before = pct(earlier.good, earlier.played)
  if (now - then >= 0.05) return `Up from ${before} before`
  if (then - now >= 0.05) return `Down from ${before} before`
  return `About the same as before (${before})`
}

/**
 * Your trainer stats, kept in this browser: how often your picks are best
 * or close, the pencils your other picks gave away, how you're doing
 * lately, each kind of decision, and the weak spots worth drilling (the
 * kind and game where you give away the most per decision).
 *
 * `records` come from `loadStats()` (trainer-stats.ts); `onDrill(kind)`
 * switches the trainer to that kind of decision; `onClear` forgets them.
 */
export default function TrainerStats({ records, onDrill, onClear, className }) {
  const s = useMemo(() => summarize(records || []), [records])
  const [confirming, setConfirming] = useState(false)

  if (!s.total.played)
    return (
      <Panel
        title="Your stats"
        description="Each decision you make here is graded and added to your stats, kept in this browser. Make your first pick to start them."
        className={className}
      />
    )

  return (
    <Panel
      title="Your stats"
      description={`Your last ${plural(s.total.played, 'graded decision', 'graded decisions')}, kept in this browser.`}
      className={className}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat
            plain
            label="Best or close"
            value={pct(s.total.good, s.total.played)}
            sub={`${s.total.good} of ${s.total.played}`}
          />
          <Stat
            plain
            label="Pencils given away"
            value={s.total.given.toFixed(2)}
            sub="The extra chance of the pencil your other picks cost, added up"
          />
          {s.recent && (
            <Stat
              plain
              label={`Your last ${RECENT}`}
              value={pct(s.recent.good, s.recent.played)}
              sub={trend(s.recent, s.earlier)}
            />
          )}
        </div>

        {s.weakSpots.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-subheading">Worth drilling</h3>
            <ul className="space-y-2">
              {s.weakSpots.map((spot) => (
                <li
                  key={`${spot.kind}|${spot.game}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border p-3"
                >
                  <div>
                    <div className="font-medium">{spotName(spot)}</div>
                    <div className="text-sm text-muted-foreground">
                      Your picks take the pencil{' '}
                      {perDecision(spot.given, spot.played)} more often than the
                      best, on average, over{' '}
                      {plural(spot.played, 'decision', 'decisions')}.
                    </div>
                  </div>
                  {onDrill && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDrill(spot.kind)}
                    >
                      Practise {kindLabel(spot.kind).toLowerCase()}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-3">
          <h3 className="text-subheading">By kind of decision</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Decision</TableHead>
                <TableHead className="text-right">Made</TableHead>
                <TableHead className="text-right">Best or close</TableHead>
                <TableHead className="text-right">
                  Given away per decision
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {s.byKind.map((k) => (
                <TableRow key={k.kind}>
                  <TableCell className="font-medium">{k.label}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {k.played}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {pct(k.good, k.played)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {perDecision(k.given, k.played)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {onClear && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {confirming ? (
              <>
                <span>
                  Forget all {plural(s.total.played, 'decision', 'decisions')}?
                </span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setConfirming(false)
                    onClear()
                  }}
                >
                  Clear my stats
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirming(false)}
                >
                  Keep them
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirming(true)}
              >
                Clear my stats…
              </Button>
            )}
          </div>
        )}
      </div>
    </Panel>
  )
}
