import React, { useEffect, useState } from 'react'
import Layout from '../components/layout'
import Page, {
  ChoiceGroup,
  NextStep,
  PageHeader,
  PageTabs,
  Panel,
  tabFromUrl,
  Term,
} from '../components/Page'
import SecondCallPredictor from '../components/SecondCallPredictor'
import { RollInput } from '../components/Dice'
import { useSimulation } from '../components/Odds/use-simulation'
import HammerDecision from '../components/HammerDecision'
import RefusalDecision from '../components/RefusalDecision'
import { SEAT_ODDS_SAMPLES, barkOdds } from '../strategy'
import { useHouseRules } from '../components/Settings/house-rules'
import { TABLE_SIZES, useTableSize } from '../components/Settings/table-size'
import { GAMES } from '../lib/games-config'
import Seo from '../lib/seo'

const TABS = [
  { id: 'roll', label: 'Your roll' },
  { id: 'second', label: 'Predict the second call' },
]

/** Table sizes the assistant covers (2–8, like the game) */
/** Rounds simulated per call; the Hammer's estimate shows as it goes */
const HAMMER_SAMPLES = 2000
const REFUSAL_SAMPLES = 800

const POSITION_TIPS = {
  hammer: (
    <>
      <p className="font-medium text-sm">You're the Hammer</p>
      <p className="text-xs text-muted-foreground">
        You choose which game to call. We'll simulate your chance of the pencil
        for every call, including refusals and{' '}
        <Term id="second-call">second calls</Term>.
      </p>
    </>
  ),
  'first-refusal': (
    <>
      <p className="font-medium text-sm">You're First Refusal</p>
      <p className="text-xs text-muted-foreground">
        The <Term id="hammer">Hammer</Term> has called a game. Pick it below,
        and we'll simulate your chance of the pencil if you{' '}
        <strong>accept</strong> or
        <strong> refuse</strong>. You keep your dice either way.
      </p>
    </>
  ),
  // At 2 players there's only a 1st refusal, and a refusal goes straight to the second call
  'heads-up': (
    <>
      <p className="font-medium text-sm">You're the only refusal</p>
      <p className="text-xs text-muted-foreground">
        With 2 players there's no 2nd refusal: if you refuse, the Hammer
        <em> must</em> make a <Term id="second-call">second call</Term>, a
        different game, and you both play it. Pick the call below, and we'll
        simulate both choices.
      </p>
    </>
  ),
  'second-refusal': (
    <>
      <p className="font-medium text-sm">You're Second Refusal</p>
      <p className="text-xs text-muted-foreground">
        The <Term id="first-refusal">1st refusal</Term> already said no. If you
        refuse too, the Hammer <em>must</em> make a{' '}
        <Term id="second-call">second call</Term>, a different game, and
        everyone plays it. We'll simulate both choices.
      </p>
    </>
  ),
}

const StrategyAssistantPage = () => {
  const [tab, setTab] = useState(null)
  useEffect(() => setTab(tabFromUrl(TABS)), [])
  const chooseTab = (id) => {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?tab=${id}`
    )
    setTab(id)
  }

  const [diceValues, setDiceValues] = useState(['', '', '', '', ''])
  const [position, setPosition] = useState('hammer')
  // Your table's size, remembered site-wide (the Games page and game pages read it too)
  const [players, setPlayers] = useTableSize()
  /** A 2-player table has no 2nd refusal */
  const chooseTable = (n) => {
    setPlayers(n)
    if (n < 3 && position === 'second-refusal') setPosition('first-refusal')
  }
  const [game, setGame] = useState(null)
  const [variant, setVariant] = useState(null)

  const roll = diceValues.every((v) => v >= '1' && v <= '6')
    ? diceValues.map(Number)
    : null
  const rollIsComplete = !!roll
  const hasVariants = GAMES.find((g) => g.id === game)?.hasVariants
  // A refuser needs the exact call, including High or Low
  const call =
    game && (!hasVariants || variant)
      ? hasVariants
        ? { game, variant }
        : { game }
      : null

  /** Clear the variant when switching to a game without variants */
  const chooseGame = (id) => {
    setGame(id)
    if (!GAMES.find((g) => g.id === id)?.hasVariants) setVariant(null)
  }

  // The simulations run in a worker, so the page never freezes
  const request = !roll
    ? null
    : position === 'hammer'
      ? {
          kind: 'hammer',
          options: { dice: roll, players, samples: HAMMER_SAMPLES },
        }
      : call
        ? {
            kind: 'refusal',
            options: {
              dice: roll,
              call,
              position: position === 'first-refusal' ? 1 : 2,
              players,
              samples: REFUSAL_SAMPLES,
            },
          }
        : null
  const sim = useSimulation(request)
  const [houseRules] = useHouseRules()

  // Barking doesn't depend on your dice, only the table (seat-odds.ts)
  const barkPencil = barkOdds(players, houseRules)
  const bark = {
    pencil: barkPencil,
    error: Math.sqrt((barkPencil * (1 - barkPencil)) / SEAT_ODDS_SAMPLES),
    samples: SEAT_ODDS_SAMPLES,
  }

  return (
    <Layout>
      <Page width="tool">
        <PageHeader
          title="Strategy Assistant"
          description="Enter your roll, your seat and how many are playing to see what to call, or whether to accept or refuse."
        />
        {tab && (
          <PageTabs
            tabs={TABS}
            value={tab}
            onChange={chooseTab}
            label="Strategy tools"
          />
        )}
        {tab === 'second' && <SecondCallPredictor />}
        {tab === 'roll' && (
          <>
            <Panel
              tone="tool"
              title="Your roll and seat"
              as="div"
              className="mb-6"
            >
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="text-sm font-semibold">Your dice</div>
                    <RollInput
                      diceValues={diceValues}
                      onDiceChange={setDiceValues}
                    />
                  </div>

                  <ChoiceGroup
                    label="Players at the table"
                    value={players}
                    onChange={chooseTable}
                    options={TABLE_SIZES.map((n) => ({ value: n, label: n }))}
                  />

                  <ChoiceGroup
                    label="Your seat"
                    value={position}
                    onChange={setPosition}
                    options={[
                      { value: 'hammer', label: '🔨 Hammer' },
                      { value: 'first-refusal', label: '1st refusal' },
                      ...(players >= 3
                        ? [{ value: 'second-refusal', label: '2nd refusal' }]
                        : []),
                    ]}
                  />

                  {position !== 'hammer' && (
                    <div className="space-y-2">
                      <ChoiceGroup
                        label="The Hammer called"
                        value={game}
                        onChange={chooseGame}
                        options={GAMES.filter((g) => g.id !== 'barking').map(
                          (g) => ({
                            value: g.id,
                            label: (
                              <>
                                <span aria-hidden>{g.emoji}</span> {g.name}
                              </>
                            ),
                          })
                        )}
                      />
                      {hasVariants && (
                        <ChoiceGroup
                          label="High or Low"
                          hideLabel
                          value={variant}
                          onChange={setVariant}
                          options={[
                            { value: 'high', label: 'High' },
                            { value: 'low', label: 'Low' },
                          ]}
                        />
                      )}
                    </div>
                  )}

                  {position !== 'hammer' &&
                    game &&
                    GAMES.find((g) => g.id === game)?.hasVariants &&
                    variant !== 'high' &&
                    variant !== 'low' &&
                    rollIsComplete && (
                      <p className="text-sm font-medium text-primary">
                        Pick High or Low: the call decides which kicker wins.
                      </p>
                    )}
                  {position !== 'hammer' && !game && rollIsComplete && (
                    <p className="text-sm font-medium text-primary">
                      Pick the game the Hammer called to see your odds.
                    </p>
                  )}
                </div>

                <div className="space-y-1 rounded-lg bg-background/70 p-4 text-sm">
                  {
                    POSITION_TIPS[
                      position === 'first-refusal' && players < 3
                        ? 'heads-up'
                        : position
                    ]
                  }
                </div>
              </div>
            </Panel>

            {request && (
              <section aria-live="polite">
                {position === 'hammer' ? (
                  <Panel title="What to call">
                    {sim.result ? (
                      <HammerDecision
                        calls={sim.result}
                        bark={bark}
                        dice={roll}
                        players={players}
                        samples={sim.samples}
                        total={HAMMER_SAMPLES}
                        running={sim.running}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Simulating your calls…
                      </p>
                    )}
                  </Panel>
                ) : (
                  <Panel
                    title={
                      position === 'first-refusal'
                        ? players < 3
                          ? 'You’re the only refusal'
                          : 'You’re the 1st refusal'
                        : 'You’re the 2nd refusal'
                    }
                  >
                    {sim.result && !sim.running ? (
                      <RefusalDecision
                        estimate={sim.result}
                        dice={roll}
                        call={call}
                        position={position === 'first-refusal' ? 1 : 2}
                        players={players}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Simulating accept and refuse…
                      </p>
                    )}
                  </Panel>
                )}
              </section>
            )}
          </>
        )}
        <NextStep
          to="/play"
          title="Play the bots"
          text="Try your calls and refusals in full games."
        />
      </Page>
    </Layout>
  )
}

export const Head = ({ location }) => (
  <Seo
    title="Strategy Assistant"
    description="Enter your roll, your seat and the table size (2–8 players) to see what to call as the Hammer, whether to accept or refuse, and what the second call will be."
    path={location.pathname}
  />
)

export default StrategyAssistantPage
