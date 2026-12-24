import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'gatsby'
import {
  applyAction,
  evaluateKickerHand,
  keepProblem,
  refusalSeats,
  viewFor,
} from '../../engine'
import { acceptOddsOf } from '../../strategy/accept-without'
import { getGameFullName } from '../../lib/games-config'
import { track } from '../../lib/analytics'
import {
  KEEP_CHOICES,
  MISSED_AVA_FIRST,
  MISSED_AVA_REPLAY,
  MISSED_AVA_SECOND,
  MISSED_CALL,
  MISSED_OPENING,
  MISSED_PLAYERS,
  MISSED_REFUSED,
  REFUSER_AVA_ROLLS,
  REFUSER_BEN_ROLLS,
  REFUSER_CALL,
  REFUSER_PLAYERS,
  REFUSER_SECOND,
  YOUR_PAIR,
  newMissedGame,
  newRefuserGame,
} from './lessons-script'
import { Disclosure, OddsDecision, Questions, fmtPct } from '../Odds'
import { Button, buttonVariants } from '../ui/button'
import {
  DiceSettings,
  DieSlot,
  Hand,
  RollButton,
  playRollSound,
  useDicePrefs,
} from '../Dice'
import Seat from '../Table/Seat'
import { Panel, Term } from '../Page'

/**
 * Guided lessons 2 and 3, after the first round (Tutorial): your say as the
 * 1st refusal (refuse without the game; the second call), and missing the
 * game (keeping toward it, misses rolling on their own, a replay cycle).
 * Played on the engine with scripted dice (lessons-script.ts, tested in
 * tutorial-lessons.test.ts).
 */

const callName = (call) =>
  `${getGameFullName(call.game)} ${call.variant === 'low' ? 'Low' : 'High'}`

/** The dice that make the game and the kicker, in words, or a miss */
function handText(dice, call) {
  if (!dice || dice.some((d) => d == null)) return null
  const hand = evaluateKickerHand(dice, call.game, call.variant)
  if (!hand.made) return { made: false, text: 'Missed the game so far' }
  const game = hand.gameDice
    .map((i) => dice[i])
    .sort((x, y) => x - y)
    .join('-')
  const kick = hand.kickerDice.map((i) => dice[i])
  return {
    made: true,
    total: hand.kickerTotal,
    text: `${game} · kicker ${kick.join('+')}${kick.length > 1 ? ` = ${hand.kickerTotal}` : ''}`,
  }
}

const ZERO = [0, 0, 0, 0, 0]

/** A lesson's game on the engine, with dice animation and sound for every roll */
function useLessonGame(newGame, players) {
  const fresh = () => Object.fromEntries(players.map((p) => [p.id, [...ZERO]]))
  const [game, setGame] = useState(newGame)
  const [rollIds, setRollIds] = useState(fresh)
  const [prefs] = useDicePrefs()

  const bump = useCallback(
    (bumps) => {
      const rolled = Object.values(bumps).flat().length
      if (!rolled) return
      setRollIds((ids) => {
        const out = { ...ids }
        Object.entries(bumps).forEach(([id, idx]) => {
          out[id] = ids[id].map((n, i) => (idx.includes(i) ? n + 1 : n))
        })
        return out
      })
      if (prefs.sound) playRollSound(Math.min(rolled, 10))
    },
    [prefs.sound]
  )

  const act = (...actions) => {
    const next = actions.reduce(applyAction, game)
    setGame(next)
    const bumps = {}
    next.log.slice(game.log.length).forEach((e) => {
      if (e.type === 'rolled')
        bumps[e.player] = [0, 1, 2, 3, 4].filter((i) => !e.kept.includes(i))
      if (e.type === 'cycle')
        e.players.forEach((id) => (bumps[id] = [0, 1, 2, 3, 4]))
    })
    bump(bumps)
  }

  const reset = () => {
    setGame(newGame())
    setRollIds(fresh())
  }

  return { game, act, rollIds, bump, reset }
}

/** The table and the narration: the shell every lesson shares */
function LessonTable({
  players,
  game,
  call,
  rollIds,
  step,
  steps,
  feedback,
  onRestart,
  unrolled,
  headingRef,
}) {
  const view = useMemo(() => viewFor(game, 'you'), [game])
  const current = steps[step]
  const playing = game.phase.kind === 'play' || game.phase.kind === 'roundOver'
  const seats = refusalSeats(game)
  const role =
    game.phase.kind === 'roundOver'
      ? { [game.hammer]: '🔨 Next Hammer' }
      : {
          [game.hammer]: '🔨 Hammer',
          [seats.first]: '1st refusal',
          ...(seats.second ? { [seats.second]: '2nd refusal' } : {}),
        }
  const decisions = {}
  let replaying = null
  game.log.forEach((e) => {
    if (e.type === 'refused') decisions[e.player] = 'Refused'
    if (e.type === 'accepted') decisions[e.player] = 'Accepted'
    if (e.type === 'cycle') {
      replaying = e.players
      e.players.forEach((id) => (decisions[id] = 'Replaying'))
    }
  })
  if (replaying)
    players.forEach((p) => {
      if (!replaying.includes(p.id)) decisions[p.id] = 'Safe'
    })

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {players.map((p) => {
          const seat = game.seats.find((s) => s.id === p.id)
          const blank = unrolled && p.id === 'you'
          const dice = view.dice[p.id] || [null, null, null, null, null]
          const status =
            playing && call ? handText(game.dice[p.id], call) : null
          const loser =
            game.phase.kind === 'roundOver' && game.phase.loser === p.id
          return (
            <Seat
              key={p.id}
              name={p.name}
              you={p.id === 'you'}
              loser={loser}
              badges={role[p.id] ? [role[p.id]] : []}
              decision={decisions[p.id]}
              pencils={seat.pencils}
              status={
                <>
                  {status && <p>{status.text}</p>}
                  {loser && (
                    <p className="mt-1 font-semibold text-destructive">
                      Weakest hand: takes a pencil
                    </p>
                  )}
                </>
              }
            >
              {blank ? (
                <span
                  className="flex gap-2"
                  role="img"
                  aria-label="Not rolled yet"
                >
                  {dice.map((_, i) => (
                    <DieSlot key={i} />
                  ))}
                </span>
              ) : (
                <Hand
                  dice={dice}
                  game={playing && call ? call.game : null}
                  variant={call?.variant}
                  rollIds={rollIds[p.id]}
                />
              )}
            </Seat>
          )
        })}
      </div>

      <Panel
        tone="tool"
        as="div"
        title={current.title}
        headingRef={headingRef}
        aria-live="polite"
      >
        <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          {current.body}
        </div>
        {feedback && (
          <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-foreground">
            {feedback}
          </p>
        )}
        <div className="mt-4">{current.action}</div>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <DiceSettings />
        {step !== 'welcome' && (
          <button
            type="button"
            onClick={onRestart}
            className="underline-offset-2 hover:underline"
          >
            Start over
          </button>
        )}
      </div>
    </div>
  )
}

/** The links at the end of a lesson */
function WhatNext({ next, onAgain }) {
  return (
    <div className="flex flex-wrap gap-2">
      {next}
      <Link to="/drills" className={buttonVariants({ variant: 'outline' })}>
        Quick drills on the rules
      </Link>
      <Link to="/trainer" className={buttonVariants({ variant: 'outline' })}>
        Practise decisions in the trainer
      </Link>
      <Button variant="ghost" onClick={onAgain}>
        Play the lesson again
      </Button>
    </div>
  )
}

/** Accepting or refusing, from the generated accept-odds table: a holding's rounds against solid bots */
function acceptOptions(odds) {
  const note = `${odds.rounds.toLocaleString()} rounds each way, ${odds.players} players`
  return [
    {
      id: 'accept',
      label: 'Accept',
      error: odds.error,
      segments: [
        { p: odds.accept, label: `take the pencil (${note})`, kind: 'lose' },
      ],
    },
    {
      id: 'refuse',
      label: 'Refuse',
      error: odds.error,
      segments: [
        { p: odds.refuse, label: `take the pencil (${note})`, kind: 'lose' },
      ],
    },
  ]
}

/* ── Lesson 2: your say as the 1st refusal ── */

export function RefuserLesson({ onNext, headingRef }) {
  const { game, act, rollIds, bump, reset } = useLessonGame(
    newRefuserGame,
    REFUSER_PLAYERS
  )
  const [step, setStep] = useState('welcome')
  const [feedback, setFeedback] = useState(null)
  useEffect(() => {
    if (step === 'done') track('tutorial-finished', { lesson: 'refuser' })
  }, [step])

  const yours = acceptOddsOf(game.dice.you, REFUSER_CALL, 1, 3)?.odds
  const ifMade = acceptOddsOf([3, 3, 5, 5, 6], REFUSER_CALL, 1, 3)?.odds
  const first = callName(REFUSER_CALL)
  const second = callName(REFUSER_SECOND)
  const call =
    game.phase.kind === 'play' || game.phase.kind === 'roundOver'
      ? REFUSER_SECOND
      : null
  const hand = (id) => handText(game.dice[id], REFUSER_SECOND)

  const restart = () => {
    reset()
    setStep('welcome')
    setFeedback(null)
  }

  const steps = {
    welcome: {
      title: 'Your say as a refuser',
      body: (
        <>
          <p>
            This time Ava holds the <Term id="hammer">Hammer</Term>. You sit on
            her left, so you're the <Term id="first-refusal">1st refusal</Term>:
            when she calls a game, you're first to accept or refuse it. Ben, on
            your left, is the <Term id="second-refusal">2nd refusal</Term>.
          </p>
          <p>Everyone rolls and hides their dice, as before.</p>
        </>
      ),
      action: (
        <RollButton
          onClick={() => {
            bump({ you: [0, 1, 2, 3, 4] })
            act({ type: 'call', player: 'ava', call: REFUSER_CALL })
            setStep('call')
          }}
        >
          Roll the dice
        </RollButton>
      ),
    },
    call: {
      title: `Ava calls ${first}`,
      body: (
        <>
          <p>
            Pairs is made with <strong>two pairs</strong>; the fifth die is the{' '}
            <Term id="kicker">kicker</Term>, and in High the biggest wins. Your
            1-2-3-5-6 has no pair at all: you'd have to roll two pairs from
            scratch, while Ava called a game she likes.
          </p>
          <p>
            Refusing doesn't give you new dice. It only asks for a different
            game. Accept, and everyone plays Pairs High.
          </p>
          {yours && (
            <OddsDecision
              outcome="take the pencil"
              options={acceptOptions(yours)}
              when="Holding no pair as the 1st refusal"
            />
          )}
          {yours && (
            <p className="text-xs">
              From the rounds played out with every roll that holds no pair, by
              solid bots at a 3-player table: not your exact dice, but rolls
              like them.
            </p>
          )}
          <Disclosure title="Questions">
            <Questions
              items={[
                {
                  q: 'Why is refusing still above 50%?',
                  a: 'You hold nothing toward Pairs and Ava called it on purpose. Refusing gets a different game, but she picks that one too, and nobody can refuse it. It’s the better of two poor choices.',
                },
                ifMade && {
                  q: 'What if I’d held two pairs?',
                  a: `Then accept: ${fmtPct(ifMade.accept)} accepting against ${fmtPct(ifMade.refuse)} refusing. Made the game, accept it.`,
                },
                {
                  q: 'And a single pair?',
                  a: 'Close either way, and it depends on the pair. Each game’s page has the table for every holding, under “Accepting without the game”.',
                },
              ].filter(Boolean)}
            />
          </Disclosure>
        </>
      ),
      action: (
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setFeedback(null)
              act({ type: 'refuse', player: 'you' })
              setStep('refused')
            }}
          >
            Refuse
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              setFeedback(
                yours
                  ? `Accepting with no pair takes the pencil ${fmtPct(yours.accept)} of the time, against ${fmtPct(yours.refuse)} refusing. Try refusing.`
                  : 'With no pair, refusing is better. Try refusing.'
              )
            }
          >
            Accept
          </Button>
        </div>
      ),
    },
    refused: {
      title: 'You refuse',
      body: (
        <p>
          Now Ben, the 2nd refusal, gets his say. If he accepts, everyone plays
          Pairs High after all, you included.
        </p>
      ),
      action: (
        <Button
          onClick={() => {
            act({ type: 'refuse', player: 'ben' })
            setStep('secondCall')
          }}
        >
          Next: Ben decides
        </Button>
      ),
    },
    secondCall: {
      title: 'Ben refuses too: Ava calls again',
      body: (
        <>
          <p>
            When both refusals refuse, the Hammer makes a{' '}
            <Term id="second-call">second call</Term>. It has to be a{' '}
            <strong>different game</strong>, not just Pairs Low, and{' '}
            <strong>nobody can refuse it</strong>.
          </p>
          <p>
            That's the risk in refusing: players often save their best game for
            the second call, knowing it can't be refused.
          </p>
        </>
      ),
      action: (
        <Button
          onClick={() => {
            act({ type: 'call', player: 'ava', call: REFUSER_SECOND })
            setStep('play')
          }}
        >
          Next: Ava's second call
        </Button>
      ),
    },
    play: {
      title: `Ava calls ${second}`,
      body: (
        <>
          <p>
            Ship Captain Crew is made with 1-2-3 or 4-5-6, and the other two
            dice are the kicker. Your first roll counts, and you've made it:{' '}
            {hand('you')?.text}, close to the best kicker there is. Refusing
            paid off.
          </p>
          <p>
            Ava has {hand('ava')?.text}. Ben has {hand('ben')?.text}: the worst
            hand, so Ben rolls first.
          </p>
        </>
      ),
      action: (
        <Button
          onClick={() => {
            act(...REFUSER_BEN_ROLLS)
            setStep('ben')
          }}
        >
          Next: Ben rolls
        </Button>
      ),
    },
    ben: {
      title: 'Ben climbs off the bottom',
      body: (
        <p>
          Ben keeps 1-2-3 and re-rolls his kicker: 4+4 = 8, still the worst, so
          he rolls again and gets 6+6 = 12. Now Ava's kicker of 10 is the worst
          hand, and she has two rolls left.
        </p>
      ),
      action: (
        <Button
          onClick={() => {
            act(...REFUSER_AVA_ROLLS)
            setStep('done')
          }}
        >
          Next: Ava rolls
        </Button>
      ),
    },
    done: {
      title: 'Ava takes a pencil',
      body: (
        <>
          <p>
            Ava re-rolls her kicker: 3+2 = 5, then 4+5 = 9. Still the worst, and
            out of rolls, so she takes the pencil and holds the Hammer again
            next round. You never had to roll.
          </p>
          <p>What to take from this lesson:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Made the game?</strong> Accept.
            </li>
            <li>
              <strong>Nothing toward it?</strong> Refuse.
            </li>
            <li>
              A <strong>start</strong> toward it (one pair in Pairs, 5-6 in Ship
              Captain Crew) is close: each game's page shows the odds.
            </li>
            <li>
              If both refuse, the Hammer's second call is a different game, and
              nobody can refuse it.
            </li>
          </ul>
        </>
      ),
      action: (
        <WhatNext
          onAgain={restart}
          next={
            onNext ? (
              <Button onClick={onNext}>Next lesson: missing the game</Button>
            ) : null
          }
        />
      ),
    },
  }

  return (
    <LessonTable
      players={REFUSER_PLAYERS}
      game={game}
      call={call}
      rollIds={rollIds}
      step={step}
      steps={steps}
      feedback={feedback}
      onRestart={restart}
      unrolled={step === 'welcome'}
      headingRef={headingRef}
    />
  )
}

/* ── Lesson 3: missing the game ── */

export function MissedLesson({ onNext, headingRef }) {
  const { game, act, rollIds, bump, reset } = useLessonGame(
    newMissedGame,
    MISSED_PLAYERS
  )
  const [step, setStep] = useState('welcome')
  const [feedback, setFeedback] = useState(null)
  useEffect(() => {
    if (step === 'done') track('tutorial-finished', { lesson: 'missed' })
  }, [step])

  const playing = game.phase.kind === 'play' || game.phase.kind === 'roundOver'
  const call = playing ? MISSED_CALL : null
  const hand = (id) => handText(game.dice[id], MISSED_CALL)

  const restart = () => {
    reset()
    setStep('welcome')
    setFeedback(null)
  }

  const keep = (choice) => {
    if (choice.id === 'pair') {
      setFeedback(null)
      act({ type: 'reroll', player: 'you', keep: YOUR_PAIR }, MISSED_AVA_FIRST)
      setStep('second')
      return
    }
    const values = choice.keep.map((i) => game.dice.you[i])
    setFeedback(
      choice.id === 'none'
        ? 'That’s allowed, but it throws away your pair. Keep 6-6 and you only need one more pair from three dice.'
        : `${keepProblem(values, 'pairs')}. Your 4 would be the kicker, and the kicker only counts once you’ve made the game.`
    )
  }

  const steps = {
    welcome: {
      title: 'Missing the game',
      body: (
        <>
          <p>
            Ben holds the Hammer and called {callName(MISSED_REFUSED)}. You (1st
            refusal) and Ava (2nd) both refused it, so Ben makes a{' '}
            <Term id="second-call">second call</Term>, and nobody can refuse
            that one.
          </p>
          <p>Roll your dice and see what he calls.</p>
        </>
      ),
      action: (
        <RollButton
          onClick={() => {
            bump({ you: [0, 1, 2, 3, 4] })
            act(...MISSED_OPENING)
            setStep('missed')
          }}
        >
          Roll the dice
        </RollButton>
      ),
    },
    missed: {
      title: `Ben calls ${callName(MISSED_CALL)}`,
      body: (
        <>
          <p>
            Pairs needs two pairs. Ben has 3-3 and 5-5, with a kicker of 6. You
            have one pair, 6-6, and Ava none: you've both{' '}
            <strong>missed the game</strong> so far.
          </p>
          <p>
            Missing is the <Term id="worst-hand">worst hand</Term>, worse than
            any kicker. So everyone who missed rolls, on their own, until they
            make it or run out of rolls, while Ben, who made it, waits.
          </p>
          <p>
            You have two rolls left. You may only <Term id="keep">keep</Term>{' '}
            dice toward the game: in Pairs, one pair until you have two. What do
            you keep?
          </p>
        </>
      ),
      action: (
        <div className="flex flex-wrap gap-2">
          {KEEP_CHOICES.map((c) => (
            <Button key={c.id} variant="outline" onClick={() => keep(c)}>
              {c.label}
            </Button>
          ))}
        </div>
      ),
    },
    second: {
      title: 'Still one pair',
      body: (
        <>
          <p>
            You keep 6-6 and roll three dice: 2-5-1. No second pair, so you
            still miss, with one roll left.
          </p>
          <p>
            Ava had nothing to keep, so she rolled all five: 2-2-3-5-6. A pair
            of 2s, which she keeps.
          </p>
        </>
      ),
      action: (
        <Button
          onClick={() => {
            act(
              { type: 'reroll', player: 'you', keep: YOUR_PAIR },
              MISSED_AVA_SECOND
            )
            setStep('cycle')
          }}
        >
          Keep 6-6 and roll your last roll
        </Button>
      ),
    },
    cycle: {
      title: 'You both missed: a replay',
      body: (
        <>
          <p>You rolled 4-1-3 and Ava 1-4-6. Neither of you made Pairs.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              If <strong>exactly one</strong> player misses, they take the
              pencil, however good everyone else's kicker is.
            </li>
            <li>
              If <strong>two or more</strong> miss, everyone who made it is safe
              (Ben), and the players who missed replay the same call, Pairs
              High, with fresh dice and three rolls each.
            </li>
          </ul>
          <p>
            Your fresh roll: {hand('you')?.text}. Made, with the best kicker
            there is. Ava has a pair of 5s and needs a second pair.
          </p>
        </>
      ),
      action: (
        <Button
          onClick={() => {
            act(...MISSED_AVA_REPLAY)
            setStep('done')
          }}
        >
          Next: Ava rolls
        </Button>
      ),
    },
    done: {
      title: 'Ava takes a pencil',
      body: (
        <>
          <p>
            Ava keeps 5-5 and rolls three, twice: 1-2-6, then 4-3-2. No second
            pair. She's the only one who missed, so she takes the pencil. (Had
            you both made it, the worse kicker would have lost.)
          </p>
          <p>What to take from this lesson:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Missing the game is the worst hand.</li>
            <li>Everyone who missed rolls on their own; the rest wait.</li>
            <li>
              Exactly one miss loses. Two or more replay until one loser is
              left.
            </li>
            <li>
              Keep only dice toward the game. In the 10s, that's nothing until
              you've made it: they come in one roll.
            </li>
          </ul>
        </>
      ),
      action: (
        <WhatNext
          onAgain={restart}
          next={
            onNext ? (
              <Button onClick={onNext}>Play a full game against bots</Button>
            ) : (
              <Link to="/play" className={buttonVariants()}>
                Play a full game against bots
              </Link>
            )
          }
        />
      ),
    },
  }

  return (
    <LessonTable
      players={MISSED_PLAYERS}
      game={game}
      call={call}
      rollIds={rollIds}
      step={step}
      steps={steps}
      feedback={feedback}
      onRestart={restart}
      unrolled={step === 'welcome'}
      headingRef={headingRef}
    />
  )
}
