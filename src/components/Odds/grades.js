/**
 * How strong a roll is for a call, by `loss` (the Hammer's chance of the
 * pencil calling it) against an even share of the table (1 ÷ players):
 * Strong within 45% of an even share, Good within 75%, Fair within an even
 * share, Weak above it. At 3 players that's 15%, 25% and 33%. Plain JS so
 * odds code (and Jest) can read it without React.
 */
const GRADES = [
  { share: 0.45, label: 'Strong', tone: 'border-odds-safe/50 bg-odds-safe/15' },
  { share: 0.75, label: 'Good', tone: 'border-odds-safe/40 bg-odds-safe/10' },
  { share: 1, label: 'Fair', tone: 'border-odds-coin/60 bg-odds-coin/15' },
  { share: Infinity, label: 'Weak', tone: 'border-odds-lose/50 bg-odds-lose/15' },
]

/** The grades at a table of `players`, each with `max`, its highest chance of the pencil */
export const gradesFor = (players = 3) =>
  GRADES.map(({ share, ...g }) => ({ ...g, max: share === Infinity ? Infinity : share * (1 / players) }))

/** At 3 players */
export const STRENGTH_GRADES = gradesFor(3)

export const strengthGrade = (loss, players = 3) => {
  const grades = players === 3 ? STRENGTH_GRADES : gradesFor(players)
  return grades.find((g) => loss <= g.max)
}
