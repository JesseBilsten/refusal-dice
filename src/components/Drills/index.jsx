import React, { useEffect, useMemo, useState } from 'react'
import { KICKER_GAMES, evaluateKickerHand, makesGame } from '../../engine'
import { getGameName } from '../../lib/games-config'
import { track } from '../../lib/analytics'
import { CallName } from '../GameLink'
import { Hand } from '../Dice'
import { Button } from '../ui/button'
import { Chip, ChoiceGroup, Panel, Term } from '../Page'
import { LOSER_PLAYERS, gradeGames, makeDrill } from './drills-model'

/**
 * Micro-drills: one quick question at a time, answered at once, from the
 * engine's rules (drills-model.ts). Four kinds: which games a roll makes,
 * who takes the pencil, whether a second call is legal, and whether a keep
 * is allowed. Your score is for this visit only.
 */

const KINDS = [
  { value: 'games', label: 'Which games?' },
  { value: 'loser', label: 'Who loses?' },
  { value: 'secondCall', label: 'Second calls' },
  { value: 'keep', label: 'What can I keep?' },
]

const callText = (call) =>
  `${getGameName(call.game)}${call.variant ? ` ${call.variant === 'high' ? 'High' : 'Low'}` : ''}`

/** Right or wrong, in words and a mark, never color alone */
function Verdict({ right, children }) {
  return (
    <div
      className={
        right
          ? 'rounded-md border border-odds-safe/50 bg-odds-safe/10 p-3 text-sm text-foreground'
          : 'rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground'
      }
      role="status"
    >
      <p className="font-semibold">{right ? '✓ Right.' : '✗ Not quite.'}</p>
      <div className="mt-1 space-y-1">{children}</div>
    </div>
  )
}

/* ── Which games does this roll make? ── */

function GamesQuestion({ drill, answered, onAnswer }) {
  const [picked, setPicked] = useState([])
  const toggle = (g) =>
    setPicked((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]))
  const right = answered && gradeGames(drill, picked)
  return (
    <div className="space-y-4">
      <p>Which kicker games does this roll make? Pick every one, or none.</p>
      <Hand dice={drill.dice} />
      <div className="flex flex-wrap gap-1.5" aria-label="Games">
        {KICKER_GAMES.map((g) => (
          <Chip
            key={g}
            active={picked.includes(g)}
            disabled={answered}
            onClick={() => toggle(g)}
          >
            {getGameName(g)}
          </Chip>
        ))}
      </div>
      {!answered ? (
        <Button onClick={() => onAnswer(gradeGames(drill, picked))}>
          Check
        </Button>
      ) : (
        <Verdict right={right}>
          <p>
            {drill.answer.length
              ? `It makes ${drill.answer.map(getGameName).join(', ')}.`
              : 'It makes none of them: every player would be rolling to make the game.'}
          </p>
          <ul className="space-y-2 pt-1">
            {drill.answer.map((g) => (
              <li key={g}>
                <Hand dice={drill.dice} game={g} size="sm" labels />
              </li>
            ))}
          </ul>
        </Verdict>
      )}
    </div>
  )
}

/* ── Who takes the pencil? ── */

function LoserQuestion({ drill, answered, onAnswer }) {
  const [pick, setPick] = useState(null)
  const { game, variant } = drill.call
  const missed = drill.hands
    .map((h, i) => (makesGame(h, game) ? null : LOSER_PLAYERS[i]))
    .filter(Boolean)
  const kickers = drill.hands.map((h) => evaluateKickerHand(h, game, variant))
  const why =
    drill.result.kind === 'cycle'
      ? `${missed.join(' and ')} missed the game. With two or more misses, everyone who made it is safe, and the players who missed replay the call with fresh dice.`
      : drill.result.kind === 'tie'
        ? `Everyone made it, and ${drill.result.players.map((p) => LOSER_PLAYERS[Number(p)]).join(' and ')} tie for the worst kicker, so they replay the call.`
        : missed.length === 1
          ? `${missed[0]} is the only one who missed the game, so ${missed[0]} loses, whatever the kickers.`
          : `Everyone made it, so the worst kicker loses: in ${variant === 'high' ? 'High the lowest' : 'Low the highest'} total, ${LOSER_PLAYERS[drill.answer]}'s ${kickers[drill.answer].made ? kickers[drill.answer].kickerTotal : ''}.`
  const choose = (a) => {
    setPick(a)
    onAnswer(a === drill.answer)
  }
  return (
    <div className="space-y-4">
      <p>
        The call is{' '}
        <strong>
          <CallName call={drill.call} />
        </strong>
        , and everyone has finished rolling. Who takes the{' '}
        <Term id="pencil">pencil</Term>?
      </p>
      <ul className="space-y-3">
        {drill.hands.map((h, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3">
            <span className="w-10 font-medium">{LOSER_PLAYERS[i]}</span>
            <Hand dice={h} game={game} variant={variant} size="sm" labels />
          </li>
        ))}
      </ul>
      {!answered ? (
        <div className="flex flex-wrap gap-2">
          {LOSER_PLAYERS.map((name, i) => (
            <Button key={name} variant="outline" onClick={() => choose(i)}>
              {name}
            </Button>
          ))}
          <Button variant="outline" onClick={() => choose('replay')}>
            Nobody yet: a replay
          </Button>
        </div>
      ) : (
        <Verdict right={pick === drill.answer}>
          <p>
            {drill.answer === 'replay'
              ? 'Nobody yet: a replay.'
              : `${LOSER_PLAYERS[drill.answer]} takes the pencil.`}{' '}
            {why}
          </p>
        </Verdict>
      )}
    </div>
  )
}

/* ── Is this second call legal? ── */

function SecondCallQuestion({ drill, answered, onAnswer }) {
  const [pick, setPick] = useState(null)
  const choose = (yes) => {
    setPick(yes)
    onAnswer(yes === drill.legal)
  }
  return (
    <div className="space-y-4">
      <p>
        Both refusals refused <strong>{callText(drill.refused)}</strong>. For
        the <Term id="second-call">second call</Term>, the Hammer says{' '}
        <strong>{callText(drill.proposed)}</strong>. Is that allowed?
      </p>
      {!answered ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => choose(true)}>
            Yes, it's allowed
          </Button>
          <Button variant="outline" onClick={() => choose(false)}>
            No
          </Button>
        </div>
      ) : (
        <Verdict right={pick === drill.legal}>
          <p>
            {drill.legal
              ? `Yes: ${getGameName(drill.proposed.game)} is a different game from ${getGameName(drill.refused.game)}, and nobody can refuse it.`
              : drill.proposed.variant &&
                  drill.proposed.variant !== drill.refused.variant
                ? `No: the second call has to be a different game. ${callText(drill.proposed)} is the same game as ${callText(drill.refused)}, just the other variant.`
                : 'No: the Hammer can’t call the refused game again. The second call has to be a different game.'}
          </p>
        </Verdict>
      )}
    </div>
  )
}

/* ── May you keep these dice? ── */

function KeepQuestion({ drill, answered, onAnswer }) {
  const [pick, setPick] = useState(null)
  const choose = (yes) => {
    setPick(yes)
    onAnswer(yes === drill.legal)
  }
  return (
    <div className="space-y-4">
      <p>
        The call is <strong>{getGameName(drill.game)}</strong> and this is your
        first roll. May you <Term id="keep">keep</Term> the marked dice and roll
        the rest?
      </p>
      <Hand dice={drill.dice} kept={drill.keep} />
      {!answered ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => choose(true)}>
            Yes, that's a legal keep
          </Button>
          <Button variant="outline" onClick={() => choose(false)}>
            No
          </Button>
        </div>
      ) : (
        <Verdict right={pick === drill.legal}>
          <p>
            {drill.legal
              ? makesGame(
                  drill.keep.map((i) => drill.dice[i]),
                  drill.game
                )
                ? 'Yes: those dice make the game, so you keep them and roll the kicker.'
                : 'Yes: that’s a start toward the game, and it stays kept from now on.'
              : `No. ${drill.problem}.`}
          </p>
        </Verdict>
      )}
    </div>
  )
}

const QUESTIONS = {
  games: GamesQuestion,
  loser: LoserQuestion,
  secondCall: SecondCallQuestion,
  keep: KeepQuestion,
}

export default function Drills({ initialKind = 'games' }) {
  const [kind, setKind] = useState(initialKind)
  // A fixed first seed for the build, a fresh one in the browser
  const [seed, setSeed] = useState(1)
  useEffect(() => setSeed(Math.floor(Math.random() * 2 ** 31)), [])
  const [answered, setAnswered] = useState(false)
  const [score, setScore] = useState({ right: 0, asked: 0, streak: 0 })
  const drill = useMemo(() => makeDrill(kind, seed), [kind, seed])
  const Question = QUESTIONS[kind]

  const answer = (right) => {
    setAnswered(true)
    setScore((s) => ({
      right: s.right + (right ? 1 : 0),
      asked: s.asked + 1,
      streak: right ? s.streak + 1 : 0,
    }))
    track('drill-answer', { kind, right })
  }
  const next = () => {
    setAnswered(false)
    setSeed((s) => (s * 48271 + 11) % 2147483647)
  }
  const pick = (k) => {
    setKind(k)
    next()
  }

  return (
    <div className="space-y-4">
      <ChoiceGroup label="Drill" options={KINDS} value={kind} onChange={pick} />
      <Panel
        tone="tool"
        as="section"
        title={KINDS.find((k) => k.value === kind).label}
      >
        <div className="text-sm leading-relaxed">
          <Question
            key={`${kind}:${seed}`}
            drill={drill}
            answered={answered}
            onAnswer={answer}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {score.asked
              ? `${score.right} of ${score.asked} right${score.streak > 1 ? ` · ${score.streak} in a row` : ''}`
              : 'Answer as many as you like.'}
          </p>
          {answered && <Button onClick={next}>Next question</Button>}
        </div>
      </Panel>
    </div>
  )
}
