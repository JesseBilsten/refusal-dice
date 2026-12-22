import React, { useCallback, useEffect, useState } from 'react'
import { navigate } from 'gatsby'
import { Panel } from '../Page'
import { Button } from '../ui/button'
import { ProfileForm, SignInForm } from './Account'
import { BackToGames, GameLobby, JoinPreview, MyGames, NewGame } from './Lobby'
import * as api from '../../lib/online'

/**
 * Online play (docs/ONLINE_PLAY.md): the signed-in part of the site, run in
 * the browser only. Signs you in by emailed link, asks your display name
 * once, then shows your games and a new table (`code` absent) or one table
 * by its invite code: its lobby if you sit there, the invite otherwise.
 * Without Supabase's settings it says online play isn't switched on.
 */
export default function Online({ code }) {
  const configured = api.onlineConfigured()
  const [session, setSession] = useState(undefined) // undefined: still checking
  const [profile, setProfile] = useState(undefined)
  const [editing, setEditing] = useState(false)
  const [sent, setSent] = useState(null)

  useEffect(() => {
    if (!configured) return undefined
    const sb = api.supabase()
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [configured])

  const userId = session?.user?.id
  useEffect(() => {
    if (!userId) return
    setProfile(undefined)
    api.getProfile(userId).then(setProfile, () => setProfile(null))
  }, [userId])

  if (!configured)
    return (
      <Panel title="Online play isn’t switched on yet" className="max-w-lg">
        <p>Games with friends online are on their way. Until then, play against bots on the Play page.</p>
      </Panel>
    )
  if (session === undefined || (session && profile === undefined)) return <p className="text-muted-foreground">Loading…</p>
  if (!session)
    return (
      <SignInForm
        sent={sent}
        intro={code ? 'Sign in to take your seat. New here? The same link makes your account.' : 'New here? The same link makes your account.'}
        onSend={async (email) => {
          await api.sendSignInLink(email, code ? api.gamePath(code) : '/online/')
          setSent(email.trim())
        }}
      />
    )
  if (!profile || editing)
    return (
      <ProfileForm
        first={!profile}
        name={profile?.display_name ?? api.suggestName(session.user.email)}
        turnEmails={profile?.turn_emails ?? true}
        onCancel={profile ? () => setEditing(false) : undefined}
        onSave={async (name, emails) => {
          setProfile(await api.saveProfile(name, emails))
          setEditing(false)
        }}
      />
    )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Signed in as <strong className="text-foreground">{profile.display_name}</strong>
        </span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            Name and emails
          </Button>
          <Button variant="ghost" size="sm" onClick={() => api.signOut()}>
            Sign out
          </Button>
        </span>
      </div>
      {code ? <Table code={code} you={userId} /> : <Games you={userId} />}
    </div>
  )
}

/** Your games and a new table */
function Games({ you }) {
  const [games, setGames] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    api.myGames().then(setGames, (e) => setError(e.message))
  }, [])
  return (
    <div className="space-y-6">
      <NewGame
        onCreate={async (size) => {
          const g = await api.createGame(size)
          navigate(api.gamePath(g.invite_code))
        }}
      />
      <section className="space-y-3">
        <h2 className="text-section">Your games</h2>
        {error ? <p>{error}</p> : games ? <MyGames games={games} you={you} pathOf={(g) => api.gamePath(g.invite_code)} /> : <p className="text-muted-foreground">Loading…</p>}
      </section>
    </div>
  )
}

/** One table by invite code: its lobby, kept live, or the invite */
function Table({ code, you }) {
  const [game, setGame] = useState(undefined)
  const [preview, setPreview] = useState(undefined)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    try {
      const g = await api.gameByCode(code)
      setGame(g)
      if (!g) setPreview(await api.previewGame(code))
    } catch (e) {
      setError(e.message)
    }
  }, [code])

  useEffect(() => {
    load()
  }, [load])
  const gameId = game?.id
  useEffect(() => (gameId ? api.watchGame(gameId, load) : undefined), [gameId, load])

  if (error) return <p>{error}</p>
  if (game === undefined || (!game && preview === undefined)) return <p className="text-muted-foreground">Loading…</p>
  if (!game)
    return (
      <div className="space-y-4">
        <BackToGames />
        <JoinPreview
          preview={preview}
          onJoin={async () => {
            await api.joinGame(code)
            await load()
          }}
        />
      </div>
    )

  const act = (fn) => async (...args) => {
    await fn(game.id, ...args)
    await load()
  }
  return (
    <div className="space-y-4">
      <BackToGames />
      <GameLobby
        game={game}
        you={you}
        inviteUrl={api.inviteUrl(game.invite_code)}
        onAddBot={act(api.addBot)}
        onRemove={act(api.removeSeat)}
        onTableSize={act(api.setTableSize)}
        onLeave={async () => {
          await api.leaveGame(game.id)
          navigate('/online/')
        }}
        onCancel={async () => {
          await api.cancelGame(game.id)
          navigate('/online/')
        }}
      />
    </div>
  )
}
