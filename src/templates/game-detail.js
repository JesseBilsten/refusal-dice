import React, { useState, useMemo } from 'react'
import { Link } from 'gatsby'
import Layout from '../components/layout'
import Page, { ChoiceGroup, NextStep, PageHeader, Panel, Stat } from '../components/Page'
import { BarkGuide, ProbabilityBar, fmtPct } from '../components/Odds'
import SituationCard from '../components/OddsLab/SituationCard'
import { SITUATIONS, situationPath, situationsFor } from '../components/OddsLab/situations-catalog'
import { bossName, keepOdds } from '../components/OddsLab/keep-model'
import { callAdvice, callThresholds } from '../components/OddsLab/specialty-calls'
import { freshMakeChance } from '../strategy'
import { isKickerGame } from '../engine'
import { useHouseRules } from '../components/Settings/house-rules'
import { TABLE_SIZES, useTableSize } from '../components/Settings/table-size'
import { Badge } from '../components/ui/badge'
import { buttonVariants } from '../components/ui/button'
import VariantSelector from '../components/VariantSelector'
import { ArrowRight } from 'lucide-react'
import { analyzeRoll, isCompetitiveSpecialtyHand } from '../lib/game-validation'
import { aTable, GAMES_MAP, getGameFullName, isSpecialtyGame } from '../lib/games-config'
import SecondCallDistribution from '../components/SecondCallDistribution'
import rollGameMatrix from '../data/roll-game-matrix.json'
import { PairedGames, SampleRolls, StrengthChart } from '../components/GameDetail'
import AcceptWithoutGame from '../components/GameDetail/AcceptWithout'
import Seo from '../lib/seo'

/* ────────────────────────────────────────────────────────────── */
/*  Game metadata — enriches shared GAMES_MAP with page content  */
/* ────────────────────────────────────────────────────────────── */
const GAME_CONTENT = {
  '10-2': {
    subtitle: 'high or low',
    description: '2 dice add up to 10 and the remaining 3 dice are either high or low.',
    partialKeep: 'There’s nothing to keep until you have it: 10-2 has to come in one roll, so roll all five each time. Once you have it, keep the two dice that make 10 (they can’t be re-rolled) and re-roll the kicker whole (all three dice at once), or stand. With a three-dice kicker, totals near the top or bottom of the range are very hard to beat.',
  },
  '10-3': {
    subtitle: 'high or low',
    description: '3 dice add up to 10 and the remaining 2 dice are either high or low.',
    aka: 'Frankie',
    partialKeep: 'There’s nothing to keep until you have it: 10-3 has to come in one roll, so roll all five each time. Once you have it, keep the three dice that make 10 (they can’t be re-rolled) and re-roll the kicker whole (both dice at once), or stand.',
  },
  '10-4': {
    subtitle: 'high or low',
    description: '4 dice add up to 10 and the remaining die is either high or low.',
    aka: 'Shotgun',
    partialKeep: 'There’s nothing to keep until you have it: 10-4 has to come in one roll, so roll all five each time, which makes it the hardest game to make. Once you have it, keep the four dice that make 10 (they can’t be re-rolled); the kicker is the one die left.',
  },
  'ship-captain-crew': {
    subtitle: 'high or low',
    description: '3 dice make up an outside straight (4-5-6 or 1-2-3) and the remaining 2 dice are either high or low.',
    aka: 'Outside straight, Crew',
    partialKeep: 'Keep 1-2 or 5-6 and roll the other three for the missing 3 or 4: it has to come from those three, since your kept dice are part of the straight. Pick one: you can’t hold both, and once kept you’re committed to it. You can only keep the connector or the made straight, nothing else. Once you have it, the other two dice are your kicker, re-rolled together.',
  },
  monterey: {
    subtitle: 'high or low',
    description: '3 dice make up an inside straight (2-3-4 or 3-4-5) and the remaining 2 dice are either high or low.',
    aka: 'Inside straight',
    partialKeep: 'Keep a connector: 3-4 if you have it, since a 2 or a 5 finishes a straight; 2-3 or 4-5 need exactly one number. Once kept, you’re committed to it. Some tables also let you keep a lone 3 or 4; turn that on under House rules in Settings and the odds follow.',
  },
  vegas: {
    subtitle: 'high or low',
    description: '2 sets of 2 dice add up to 7 and/or 11 and the remaining die is either high or low.',
    aka: '7-11, 7 and/or 11\'s, Vegas',
    partialKeep: 'Keep one pair that sums to 7 or 11 (1-6, 2-5, 3-4 or 5-6) and roll the other three for a second. The kept pair stays a pair, so the second has to come from those three (a kept 5 can’t pair with a rolled 2), and any pair is as good to keep as another. Only that pair: no third die toward the next pair, and once kept you’re committed to it. Once you have both pairs, the last die is your kicker.',
  },
  pairs: {
    subtitle: 'high or low',
    description: '2 sets of 2 dice are matching pairs and the remaining die is either high or low.',
    partialKeep: 'Keep one pair and roll the other three for a second. Never keep a kicker die: you can only keep the pairs. Once you have two pairs, the last die is your kicker, re-rolled on its own.',
  },
  razzle: {
    description: 'Most amount of any one number with aces being wild. Equal counts go to the higher face: four 6s beat four 4s.',
    // Worked out from the call odds (specialty-calls.js)
    strategy: (players) => `${callAdvice('razzle', fmtPct, players)} Equal counts go to the higher number, so 6s are the ones to chase.`,
  },
  boss: {
    description: 'Poker-style hands without straights or flushes. All players reveal their dice, and the highest hand becomes the "Boss." A tie for the best hand means no Boss: no loser, and the Hammer passes left.',
    strategy: (players) => `${callAdvice('boss', fmtPct, players)} If you’re the Boss you get one more roll in secret: pick up any dice, as long as what you keep still beats everyone, then decide whether to call everyone up.`,
    // Computed from the Boss question (situations-catalog.js), so the odds follow the rules
    partialKeep: () => {
      const { s } = SITUATIONS.boss
      const odds = keepOdds(s, {})
      const pct = (keep) => fmtPct(odds(keep).win)
      return (
        `On your last roll after “come up”, you only need to beat the worst hand showing. From ` +
        `${s.roll.split('').join('-')} against ${bossName(s.beat.split('').map(Number))}, holding the 6 wins ` +
        `${pct('6')}, holding 5-6 ${pct('56')}, and rolling all five ${pct('')}: see the question below.`
      )
    },
  },
  'tres-away': {
    description: 'Just like golf, lowest score wins. Each die is worth its face value except for 3\'s which are worth 0 points.',
    // Worked out from the call odds (specialty-calls.js)
    strategy: (players) => `${callAdvice('tres-away', fmtPct, players)} 3s are gold.`,
    partialKeep: 'After each roll put out at least one die. Put out every 3; a 1 joins them only beside three 3s. With no 3s, put out just your lowest die and roll the rest.',
  },
  barking: {
    description: 'Barking is passing instead of calling: the Hammer moves to the player on your left and everyone rolls again.',
    isStrategy: true,
  },
}

/* ────────────────────────────────────────────────────────────── */
/*  Helpers                                                      */
/* ────────────────────────────────────────────────────────────── */

const TOTAL_ROLLS = 7776

/** Max rolls for probability table per game */

const calcSingleRollProb = (gameId, players) => {
  let count = 0
  if (isSpecialtyGame(gameId)) {
    Object.values(rollGameMatrix).forEach(rd => {
      if (isCompetitiveSpecialtyHand(rd.roll, gameId, callThresholds(players))) count += rd.count || 0
    })
  } else {
    Object.values(rollGameMatrix).forEach(rd => {
      if (rd.games?.includes(gameId)) count += rd.count || 0
    })
  }
  return (count / TOTAL_ROLLS) * 100
}

const getRollsForGame = (gameId, players) => {
  const rolls = []
  const add = (rd) => rolls.push({ roll: rd.roll, count: rd.count, analysis: analyzeRoll(rd.roll) })
  if (isSpecialtyGame(gameId)) {
    Object.values(rollGameMatrix).forEach(rd => {
      if (isCompetitiveSpecialtyHand(rd.roll, gameId, callThresholds(players))) add(rd)
    })
  } else {
    Object.values(rollGameMatrix).forEach(rd => {
      if (rd.games?.includes(gameId)) add(rd)
    })
  }
  return rolls
}

/* ────────────────────────────────────────────────────────────── */
/*  Main Template                                                */
/* ────────────────────────────────────────────────────────────── */
const GameDetailTemplate = ({ pageContext }) => {
  const { gameId } = pageContext
  const content = GAME_CONTENT[gameId]
  const gameMeta = GAMES_MAP[gameId] || { name: gameId, emoji: '🎲' }

  const [variant, setVariant] = useState('all')
  const [houseRules] = useHouseRules()
  const [players, setPlayers] = useTableSize()
  const specialty = isSpecialtyGame(gameId)
  const tablePicker = (
    <ChoiceGroup
      label="Players at the table"
      value={players}
      onChange={setPlayers}
      options={TABLE_SIZES.map((n) => ({ value: n, label: n }))}
    />
  )

  const singleRollProb = useMemo(() => calcSingleRollProb(gameId, players), [gameId, players])
  const gameRolls = useMemo(() => getRollsForGame(gameId, players), [gameId, players])
  const totalMatching = useMemo(() => gameRolls.reduce((s, r) => s + r.count, 0), [gameRolls])


  if (!content) {
    return (
      <Layout>
        <Page>
          <PageHeader title="Game not found" breadcrumbs={[{ to: '/games', label: 'Games' }, { label: 'Not found' }]} />
        </Page>
      </Layout>
    )
  }


  return (
    <Layout>
      <Page>
        <PageHeader
          breadcrumbs={[{ to: '/games', label: 'Games' }, { label: gameMeta.name }]}
          title={
            <>
              <span aria-hidden>{gameMeta.emoji}</span> {gameMeta.name}
              {content.subtitle && (
                <span className="ml-2 text-xl font-normal text-muted-foreground">{content.subtitle}</span>
              )}
            </>
          }
          badge={content.isStrategy && <Badge variant="secondary">Strategy</Badge>}
          description={content.description}
        >
          {content.aka && (
            <p className="text-muted-foreground">Also known as: {content.aka}</p>
          )}
        </PageHeader>

        {/* ────────────────────────────── */}
        {/*  Layer 1: At-a-Glance Stats   */}
        {/* ────────────────────────────── */}
        {specialty && <div className="mb-4">{tablePicker}</div>}
        {gameId !== 'barking' && (
          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <Stat
              value={`${singleRollProb.toFixed(1)}%`}
              label={specialty ? 'Worth calling' : 'Made on one roll'}
              sub={specialty ? `on one roll, at ${players} players` : undefined}
            />
            <Stat
              value={totalMatching.toLocaleString()}
              label={specialty ? 'Rolls worth calling' : 'Rolls that make it'}
              sub={`of ${TOTAL_ROLLS.toLocaleString()}`}
            />
            <Stat value={gameRolls.length} label="Unique patterns" sub="order ignored" className="col-span-2 sm:col-span-1" />
          </div>
        )}

        {(content.strategy || content.partialKeep) && (
          <div className={`mb-8 grid gap-3 sm:gap-4 ${content.strategy && content.partialKeep ? 'sm:grid-cols-2' : ''}`}>
            {content.strategy && (
              <Panel tone="note" title="When to call it">
                <p className="text-sm">{typeof content.strategy === 'function' ? content.strategy(players) : content.strategy}</p>
              </Panel>
            )}
            {content.partialKeep && (
              <Panel tone="note" title="What to keep">
                <p className="text-sm">
                  {typeof content.partialKeep === 'function' ? content.partialKeep() : content.partialKeep}
                </p>
              </Panel>
            )}
          </div>
        )}

        {/* ──────────────────────────────── */}
        {/*  Barking-specific content        */}
        {/* ──────────────────────────────── */}
        {gameId === 'barking' && (
          <Panel className="mb-8" title="Should you bark?">
            <BarkGuide />
          </Panel>
        )}

        {/* ──────────────────────────────── */}
        {/*  Regular game content            */}
        {/* ──────────────────────────────── */}
        {gameId !== 'barking' && (
          <>
            {/* ─────────────────────────────────────── */}
            {/*  Layer 2: Probability Table (always open) */}
            {/* ─────────────────────────────────────── */}
            {situationsFor(gameId).map((q) => (
              <SituationCard key={q.label} situation={q} className="mb-6" />
            ))}

            {isKickerGame(gameId) ? (
              <Panel
                className="mb-6"
                title={`Chance of making ${gameMeta.name}`}
                description={
                  gameId.startsWith('10-')
                    ? 'It has to come in one roll, so each roll is a fresh try at all five dice. Exact over every roll.'
                    : 'Keeping only dice toward the game, as the rules allow. Exact over every roll.'
                }
              >
                <div className="max-w-xl space-y-3">
                  {[1, 2, 3].map((n) => (
                    <ProbabilityBar
                      key={n}
                      label={`${n} roll${n > 1 ? 's' : ''}`}
                      p={freshMakeChance(gameId, n, houseRules)}
                    />
                  ))}
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  {gameId.startsWith('10-') ? 'Made it, and wondering whether to re-roll the kicker?' : 'Not sure what to keep from a roll?'}{' '}
                  <Link to={`/odds-lab/?tab=keep&game=${gameId}`} className="font-medium text-primary hover:underline">
                    Ask the Odds Lab
                  </Link>
                  .
                </p>
              </Panel>
            ) : (
              <Panel
                className="mb-6"
                title={`A competitive ${gameMeta.name} hand`}
                description={`How often one roll of five gives a hand worth calling on at ${aTable(players)}.`}
              >
                <div className="max-w-xl">
                  <ProbabilityBar label="1 roll" p={singleRollProb / 100} />
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  After that it depends on what you keep and what you're up against.{' '}
                  <Link to={`/odds-lab/?tab=keep&game=${gameId}`} className="font-medium text-primary hover:underline">
                    Work out a situation in the Odds Lab
                  </Link>
                  .
                </p>
              </Panel>
            )}

            {/* ── Co-playable games (quick summary) ── */}
            <Panel
              className="mb-6"
              title="Often paired with"
              description={`The games most often made by the same rolls as ${gameMeta.name}.`}
            >
              <PairedGames rolls={gameRolls} gameId={gameId} />
            </Panel>

            {/* ─────────────────────────────────── */}
            {/*  Layer 3: Detailed Analysis          */}
            {/* ─────────────────────────────────── */}

            {/* Refusing: is a partial match worth accepting? (kicker games, from accept-odds.ts) */}
            {isKickerGame(gameId) && <AcceptWithoutGame gameId={gameId} className="mb-6" />}

            {/* The comeback: second calls, exact (shared with the Strategy Assistant) */}
            <div className="mb-6">
              <SecondCallDistribution
                gameId={gameId}
                showTabs={gameMeta.hasVariants}
                title="The comeback"
                description={`If both refusals turn down ${gameMeta.name}, what does the Hammer call instead?`}
              />
            </div>

            {/* The table and the variant: the two sections right below (the table size is remembered site-wide;
                a specialty game picks it at the top, since its hands worth calling depend on it) */}
            <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
              {!specialty && tablePicker}
              {gameMeta.hasVariants && (
                <div className="space-y-2">
                  <span className="block text-sm font-semibold">Variant</span>
                  <VariantSelector
                    selectedVariant={variant}
                    onChange={v => v && setVariant(v)}
                  />
                </div>
              )}
            </div>

            {/* Strength Distribution */}
            <Panel collapsible className="mb-6"
              title="Strength distribution"
              description={`How strong are ${gameMeta.name} hands? Every roll that makes it, graded by the Hammer’s chance of the pencil calling it at ${aTable(players)} (from rounds played by solid bots).`}
            >
              <StrengthChart
                rolls={gameRolls}
                gameId={gameId}
                variant={gameMeta.hasVariants ? variant : null}
                rules={houseRules}
                players={players}
              />
            </Panel>

            {/* Sample Rolls */}
            <Panel collapsible className="mb-6"
              title="Sample rolls"
              description={`${gameRolls.length} unique roll patterns for ${gameMeta.name}, strongest first: the Hammer’s chance of the pencil calling it at ${aTable(players)}.`}
              badge={<Badge variant="outline" className="text-xs">{gameRolls.length}</Badge>}
            >
              <SampleRolls
                rolls={gameRolls}
                gameId={gameId}
                variant={variant}
                hasVariants={gameMeta.hasVariants}
                rules={houseRules}
                players={players}
              />
            </Panel>

            {/* Deep-link to Rolls page */}
            <Link
              to={`/odds-lab/?tab=games&game=${gameId}`}
              className={buttonVariants({ variant: 'outline', className: 'mt-2 gap-2' })}
            >
              See every {gameMeta.name} roll in the Odds Lab <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </>
        )}
        {gameId !== 'barking' && (
          <NextStep
            to={situationsFor(gameId).length ? situationPath(situationsFor(gameId)[0].s) : `/odds-lab/?tab=keep&game=${gameId}`}
            title="Work out your own situations"
            text={`Enter any ${gameMeta.name} roll in the Odds Lab and see exactly what to keep.`}
          />
        )}
      </Page>
    </Layout>
  )
}

export const Head = ({ pageContext, location }) => {
  const { gameId } = pageContext
  const content = GAME_CONTENT[gameId]
  const name = getGameFullName(gameId)
  const about =
    gameId === 'barking'
      ? ' When it pays to bark, and what it costs.'
      : ' The odds of making it, what to keep, and when to call it.'
  return (
    <Seo
      title={content ? name : 'Game not found'}
      description={content ? content.description + about : undefined}
      path={location.pathname}
      noindex={!content}
    />
  )
}

export default GameDetailTemplate
