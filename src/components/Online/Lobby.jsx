import React, { useState } from 'react'
import { Link } from 'gatsby'
import { Bot, Check, Copy, Crown, X } from 'lucide-react'
import { ChoiceGroup, EmptyState, Panel } from '../Page'
import { Alert, AlertDescription } from '../ui/alert'
import { Badge } from '../ui/badge'
import { Button, buttonVariants } from '../ui/button'
import { TABLE_SIZES } from '../Settings/table-size'
import { cn } from '../../lib/utils'

/**
 * The online lobby (docs/ONLINE_PLAY.md, milestone 1): your games, a new
 * table, an invite before you join, and a table waiting to start. Pure
 * presentation: data comes in as props, every change goes out through an
 * async callback that may throw an Error with a message for the player.
 *
 * A game: { id, invite_code, status, seats_max, host_id, seats: [{ seat, playerId, bot, name }] }
 */

const BOT_NAMES = { novice: 'Novice bot', solid: 'Solid bot' }
const STATUS = { lobby: 'Waiting to start', playing: 'Playing', finished: 'Finished' }
const seatName = (s) => s.name || BOT_NAMES[s.bot] || 'Player'

/** Runs a callback, tracking busy and the error to show */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const run = async (fn) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

const ErrorNote = ({ error }) =>
  error ? (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null

/** Start a table: how many seats, then `onCreate(seatsMax)` */
export function NewGame({ onCreate, defaultSize = 4 }) {
  const [size, setSize] = useState(defaultSize)
  const { busy, error, run } = useAction()
  return (
    <Panel tone="tool" title="Start a table" description="You get an invite link to send your friends. Fill empty seats with bots if you like.">
      <div className="space-y-4">
        <ChoiceGroup
          label="Seats at the table"
          value={size}
          onChange={setSize}
          options={TABLE_SIZES.map((n) => ({ value: n, label: n }))}
        />
        <ErrorNote error={error} />
        <Button disabled={busy} onClick={() => run(() => onCreate(size))}>
          {busy ? 'Starting…' : 'Start a table'}
        </Button>
      </div>
    </Panel>
  )
}

/** The games you sit in, each linking to its table (`pathOf(game)`) */
export function MyGames({ games, you, pathOf }) {
  if (!games.length)
    return (
      <EmptyState className="min-h-32">
        No games yet. Start a table, or open an invite link a friend sent you.
      </EmptyState>
    )
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {games.map((g) => {
        const host = g.seats.find((s) => s.playerId === g.host_id)
        const others = g.seats.filter((s) => s.playerId !== you).map(seatName)
        return (
          <li key={g.id}>
            <Link
              to={pathOf(g)}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>
                <span className="font-semibold">{g.host_id === you ? 'Your table' : `${host ? seatName(host) : 'A friend'}’s table`}</span>
                <span className="block text-sm text-muted-foreground">
                  {others.length ? `With ${others.join(', ')}` : 'Nobody else yet'} · {g.seats.length} of {g.seats_max} seats
                </span>
              </span>
              <Badge variant={g.status === 'lobby' ? 'secondary' : 'outline'}>{STATUS[g.status]}</Badge>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** An invite you haven't accepted: who's asking and how full the table is, then `onJoin()` */
export function JoinPreview({ preview, onJoin }) {
  const { busy, error, run } = useAction()
  if (!preview)
    return (
      <Panel title="That invite doesn’t work" className="max-w-lg">
        <p>No game has that invite code. Check the link with whoever sent it.</p>
      </Panel>
    )
  const open = preview.seatsMax - preview.seatsTaken
  const closed = preview.status !== 'lobby' ? 'That game has already started.' : open <= 0 ? 'That table is full.' : null
  return (
    <Panel title={`${preview.hostName} invited you to a game`} className="max-w-lg">
      <div className="space-y-4">
        <p>
          A table for {preview.seatsMax}: {preview.seatsTaken} {preview.seatsTaken === 1 ? 'seat is' : 'seats are'} taken
          {open > 0 ? `, ${open} open` : ''}.
        </p>
        {closed ? <p className="font-semibold">{closed}</p> : null}
        <ErrorNote error={error} />
        {!closed && (
          <Button disabled={busy} onClick={() => run(onJoin)}>
            {busy ? 'Joining…' : 'Take a seat'}
          </Button>
        )}
      </div>
    </Panel>
  )
}

/** The invite link with a copy button */
function InviteLink({ url }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // No clipboard access: the link is on screen to copy by hand
    }
  }
  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold">Invite link</span>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 break-all rounded-md border bg-muted/60 px-3 py-2 text-sm">{url}</code>
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check aria-hidden className="mr-1.5 h-4 w-4" /> : <Copy aria-hidden className="mr-1.5 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy link'}
        </Button>
        <span aria-live="polite" className="sr-only">
          {copied ? 'Invite link copied' : ''}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">Anyone with the link can take an open seat, so send it only to friends.</p>
    </div>
  )
}

/**
 * A table waiting to start. The host shares the link, sets the table size,
 * fills seats with bots and removes anyone; others can leave. Starting the
 * game comes with milestone 2 (`onStart` absent: the button says so).
 */
export function GameLobby({ game, you, inviteUrl, onAddBot, onRemove, onTableSize, onLeave, onCancel, onStart }) {
  const { busy, error, run } = useAction()
  const host = game.host_id === you
  const open = game.seats_max - game.seats.length
  const hostName = seatName(game.seats.find((s) => s.playerId === game.host_id) || {})

  return (
    <div className="space-y-6">
      <Panel
        title={host ? 'Your table' : `${hostName}’s table`}
        description={
          host
            ? 'Send the invite link to your friends. When everyone’s seated, start the game.'
            : `Waiting for ${hostName} to start the game.`
        }
      >
        <div className="space-y-6">
          <InviteLink url={inviteUrl} />
          {host && (
            <ChoiceGroup
              label="Seats at the table"
              value={game.seats_max}
              onChange={(n) => run(() => onTableSize(n))}
              options={TABLE_SIZES.map((n) => ({ value: n, label: n }))}
            />
          )}
        </div>
      </Panel>

      <Panel title={`Seated: ${game.seats.length} of ${game.seats_max}`}>
        <ul className="space-y-2">
          {game.seats.map((s) => (
            <li key={s.seat} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2', s.playerId === you && 'border-primary')}>
              {s.bot ? (
                <Bot aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : s.playerId === game.host_id ? (
                <Crown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : (
                <span aria-hidden className="h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 flex-1 truncate font-medium">{seatName(s)}</span>
              {s.playerId === game.host_id && <Badge variant="secondary">Host</Badge>}
              {s.playerId === you && <Badge variant="outline">You</Badge>}
              {host && s.playerId !== you && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={busy}
                  aria-label={`Remove ${seatName(s)}`}
                  onClick={() => run(() => onRemove(s.seat))}
                >
                  <X aria-hidden className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
          {Array.from({ length: open }, (_, i) => (
            <li key={`open-${i}`} className="rounded-lg border border-dashed px-3 py-2 text-muted-foreground">
              Open seat
            </li>
          ))}
        </ul>
        {host && open > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => onAddBot('solid'))}>
              Add a solid bot
            </Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => onAddBot('novice'))}>
              Add a novice bot
            </Button>
          </div>
        )}
      </Panel>

      <ErrorNote error={error} />

      <div className="flex flex-wrap items-center gap-3">
        {host && (
          <Button disabled={busy || !onStart || game.seats.length < 2} onClick={() => run(onStart)}>
            Start the game
          </Button>
        )}
        {host ? (
          <Button variant="outline" disabled={busy} onClick={() => run(onCancel)}>
            Cancel the game
          </Button>
        ) : (
          <Button variant="outline" disabled={busy} onClick={() => run(onLeave)}>
            Leave the table
          </Button>
        )}
        {host && !onStart && (
          <p className="text-sm text-muted-foreground">Starting a game online comes in the next update.</p>
        )}
      </div>
    </div>
  )
}

/** A link back to your games */
export const BackToGames = ({ to = '/online/' }) => (
  <Link to={to} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
    ← Your games
  </Link>
)
