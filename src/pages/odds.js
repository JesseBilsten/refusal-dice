import React, { useEffect } from 'react'
import { navigate } from 'gatsby'
import Seo from '../lib/seo'

/** Game odds now live in the Odds Lab ("Every game's odds" tab) */
const OddsRedirect = () => {
  useEffect(() => {
    const game = new URLSearchParams(window.location.search).get('game')
    navigate(`/odds-lab/?tab=games${game ? `&game=${game}` : ''}`, { replace: true })
  }, [])
  return null
}

export const Head = ({ location }) => (
  <Seo
    title="Odds Lab"
    description="Moved to the Odds Lab."
    path={location.pathname}
    noindex
  />
)

export default OddsRedirect
