/**
 * Keeps online play's free Supabase project awake: a free project pauses
 * after 7 days without activity (docs/ONLINE_PLAY.md), so once a day this
 * calls the database's public `ping` function. It uses only the public URL
 * and anon key (Netlify environment settings) and does nothing without them.
 */
export default async () => {
  const url = process.env.GATSBY_SUPABASE_URL
  const key = process.env.GATSBY_SUPABASE_ANON_KEY
  if (!url || !key) return new Response('Online play is not configured', { status: 200 })
  const res = await fetch(`${url}/rest/v1/rpc/ping`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: '{}',
  })
  return new Response(`Supabase ping: ${res.status}`, { status: res.ok ? 200 : 502 })
}

export const config = { schedule: '@daily' }
