import { createClient } from '@supabase/supabase-js'

/**
 * Online play's connection to Supabase (docs/ONLINE_PLAY.md): sign-in by
 * emailed link, and the lobby functions in supabase/migrations. Clients only
 * read what row-level security allows and change things through those
 * functions; nothing secret lives here. The project URL and anon key are
 * public by design and come from Netlify's environment settings
 * (GATSBY_SUPABASE_URL, GATSBY_SUPABASE_ANON_KEY); without them online play
 * says it isn't switched on.
 */

const URL = process.env.GATSBY_SUPABASE_URL
const KEY = process.env.GATSBY_SUPABASE_ANON_KEY

export const onlineConfigured = () => Boolean(URL && KEY)

let client = null

/** The Supabase client, in the browser only (Gatsby renders pages in Node too) */
export function supabase() {
  if (typeof window === 'undefined' || !onlineConfigured()) return null
  if (!client)
    client = createClient(URL, KEY, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  return client
}

/** The path of a game's table, shared as its invite link */
export const gamePath = (code) => `/online/${encodeURIComponent(code)}`
export const inviteUrl = (code) =>
  typeof window === 'undefined' ? gamePath(code) : `${window.location.origin}${gamePath(code)}`

/** An invite code as typed or pasted: letters and digits only, upper case */
export const cleanCode = (code) => String(code || '').replace(/[^0-9a-z]/gi, '').toUpperCase()

// Errors raised by the database functions are written for players; anything else gets a plain message
const fail = (error) => {
  const message = error?.message && !/^(JWT|fetch|Failed to fetch)/.test(error.message) ? error.message : null
  throw new Error(message || 'Something went wrong reaching the server. Try again in a moment.')
}
const rpc = async (name, args) => {
  const { data, error } = await supabase().rpc(name, args)
  if (error) fail(error)
  return data
}

/* ── Accounts ── */

/** Email a sign-in link that comes back to `path` (the table you were opening, or /online) */
export async function sendSignInLink(email, path = '/online/') {
  const { error } = await supabase().auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: `${window.location.origin}${path}` },
  })
  if (error) fail(error)
}

export const signOut = () => supabase().auth.signOut()

/** Your profile, or null before you've picked a name */
export async function getProfile(userId) {
  const { data, error } = await supabase().from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) fail(error)
  return data
}

export const saveProfile = (displayName, turnEmails = true) =>
  rpc('set_profile', { p_display_name: displayName, p_turn_emails: turnEmails })

/** "ann.lee@example.com" → "Ann Lee": a starting suggestion for the display name */
export function suggestName(email) {
  const local = String(email || '').split('@')[0].replace(/[._+-]+/g, ' ').replace(/\d+/g, ' ').trim()
  const name = local.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 24).trim()
  return name || ''
}

/* ── Games ── */

const GAME_FIELDS = 'id, invite_code, status, seats_max, host_id, rules, created_at, seats(seat, player_id, bot, profiles(display_name))'

/** A game row with its seats in order, each with a `name` */
const shape = (g) => ({
  ...g,
  seats: [...(g.seats || [])]
    .sort((a, b) => a.seat - b.seat)
    .map((s) => ({ seat: s.seat, playerId: s.player_id, bot: s.bot, name: s.profiles?.display_name ?? null })),
})

/** Every game you sit in, newest first */
export async function myGames() {
  const { data, error } = await supabase().from('games').select(GAME_FIELDS).order('created_at', { ascending: false })
  if (error) fail(error)
  return data.map(shape)
}

/** The game with this invite code, if you sit in it (null otherwise) */
export async function gameByCode(code) {
  const { data, error } = await supabase().from('games').select(GAME_FIELDS).eq('invite_code', cleanCode(code)).maybeSingle()
  if (error) fail(error)
  return data && shape(data)
}

/** What an invite shows before you join: { gameId, hostName, status, seatsTaken, seatsMax }, or null */
export async function previewGame(code) {
  const [row] = (await rpc('game_preview', { p_code: cleanCode(code) })) || []
  return row
    ? { gameId: row.game_id, hostName: row.host_name, status: row.status, seatsTaken: row.seats_taken, seatsMax: row.seats_max }
    : null
}

export const createGame = (seatsMax, rules = {}) => rpc('create_game', { p_seats_max: seatsMax, p_rules: rules })
export const joinGame = (code) => rpc('join_game', { p_code: cleanCode(code) })
export const addBot = (gameId, bot) => rpc('add_bot', { p_game: gameId, p_bot: bot })
export const removeSeat = (gameId, seat) => rpc('remove_seat', { p_game: gameId, p_seat: seat })
export const leaveGame = (gameId) => rpc('leave_game', { p_game: gameId })
export const cancelGame = (gameId) => rpc('cancel_game', { p_game: gameId })
export const setTableSize = (gameId, seatsMax) => rpc('update_game', { p_game: gameId, p_seats_max: seatsMax, p_rules: null })

/**
 * Calls `onChange` whenever the game or its seats change, through Realtime
 * (a change to its seats touches the game's row); returns the unsubscribe
 */
export function watchGame(gameId, onChange) {
  const channel = supabase()
    .channel(`game:${gameId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` }, onChange)
    .subscribe()
  return () => supabase().removeChannel(channel)
}
