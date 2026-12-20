import { useEffect, useState } from 'react'

/**
 * How many usually play at your table (2–8), per browser, so the odds pages
 * that depend on it (the Games page, game pages, the Strategy Assistant)
 * start from your table and stay in step. Stored like the house rules.
 */

const KEY = 'refusal-dice:table-size'
const EVENT = 'refusal-dice:table-size'

export const TABLE_SIZES = [2, 3, 4, 5, 6, 7, 8]
export const DEFAULT_TABLE_SIZE = 3

export function readTableSize() {
  if (typeof window === 'undefined') return DEFAULT_TABLE_SIZE
  try {
    const saved = Number(window.localStorage.getItem(KEY))
    return TABLE_SIZES.includes(saved) ? saved : DEFAULT_TABLE_SIZE
  } catch {
    return DEFAULT_TABLE_SIZE
  }
}

export function writeTableSize(players) {
  try {
    window.localStorage.setItem(KEY, String(players))
  } catch {
    // Storage unavailable: the choice lasts for this page only
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: players }))
}

/** [players, set(players)]. The default until mounted, so the server render matches */
export function useTableSize() {
  const [players, setPlayers] = useState(DEFAULT_TABLE_SIZE)
  useEffect(() => {
    setPlayers(readTableSize())
    const onChange = (e) => setPlayers(e.detail)
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])
  return [players, writeTableSize]
}
