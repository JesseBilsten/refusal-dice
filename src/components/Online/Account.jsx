import React, { useId, useState } from 'react'
import { MailCheck } from 'lucide-react'
import { Field, Panel } from '../Page'
import { Alert, AlertDescription } from '../ui/alert'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Switch } from '../ui/switch'

/**
 * Signing in to play online (docs/ONLINE_PLAY.md): no passwords. You give
 * your email, we send a link, and the link signs you in on this device.
 * `onSend(email)` resolves once sent (or throws an Error to show); `sent` is
 * the address it went to.
 */
export function SignInForm({ onSend, sent, intro }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (sent)
    return (
      <Panel title="Check your email" className="max-w-lg">
        <div className="flex gap-3">
          <MailCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p>
            We sent a sign-in link to <strong>{sent}</strong>. Open it on this device to come back here signed in. It
            can take a minute to arrive; check your spam folder if it doesn’t.
          </p>
        </div>
      </Panel>
    )

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSend(email)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Sign in to play online" description={intro} className="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Your email" htmlFor={`${id}-email`} hint="We’ll email you a link that signs you in. No password.">
          <Input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={`${id}-email-hint`}
          />
        </Field>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={busy || !email.includes('@')}>
          {busy ? 'Sending…' : 'Email me a sign-in link'}
        </Button>
      </form>
    </Panel>
  )
}

/**
 * Your name at the table and whether you get turn emails: asked once after
 * the first sign-in (`first`), changeable later. `onSave(name, turnEmails)`
 * resolves when saved or throws an Error to show; `onCancel` (when changing)
 * closes it.
 */
export function ProfileForm({ name = '', turnEmails = true, onSave, onCancel, first }) {
  const id = useId()
  const [value, setValue] = useState(name)
  const [emails, setEmails] = useState(turnEmails)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const trimmed = value.trim()

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSave(trimmed, emails)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Panel
      title={first ? 'What should the table call you?' : 'Your name and emails'}
      description={first ? 'Other players at your games see this name. You can change it later.' : undefined}
      className="max-w-lg"
    >
      <form onSubmit={submit} className="space-y-5">
        <Field label="Display name" htmlFor={`${id}-name`} hint="Up to 24 characters.">
          <Input
            id={`${id}-name`}
            autoComplete="nickname"
            maxLength={24}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-describedby={`${id}-name-hint`}
          />
        </Field>
        <div className="flex items-start gap-3">
          <Switch id={`${id}-emails`} checked={emails} onCheckedChange={setEmails} aria-describedby={`${id}-emails-hint`} />
          <div>
            <label htmlFor={`${id}-emails`} className="block text-sm font-semibold">
              Email me when it’s my turn
            </label>
            <p id={`${id}-emails-hint`} className="text-xs text-muted-foreground">
              Only when you’re not on the site, at most every 15 minutes per game. Every email has an unsubscribe link.
            </p>
          </div>
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || !trimmed}>
            {busy ? 'Saving…' : first ? 'Continue' : 'Save'}
          </Button>
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Panel>
  )
}
