import { formatCallLabel, GAMES_MAP } from '../../lib/games-config'
import { handText } from '../Play/play-model'

const gameName = (call) => GAMES_MAP[call.game]?.name || call.game

/** Names for hint-stats and the situation line, for this game state (the trainer and Play's review) */
export function namesFor(state) {
  const seatName = Object.fromEntries(state.seats.map((s) => [s.id, s.name]))
  const call = 'call' in state.phase ? state.phase.call : null
  return {
    call: formatCallLabel,
    player: (id) => seatName[id] || id,
    hand: (dice, kept = []) =>
      call ? handText(dice, call, kept, gameName) : dice.join('-'),
  }
}
