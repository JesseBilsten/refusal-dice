import React, { useEffect } from 'react'
import { navigate } from 'gatsby'
import Seo from '../lib/seo'

/** Practice mode shipped as Play */
const PracticeRedirect = () => {
  useEffect(() => {
    navigate('/play/', { replace: true })
  }, [])
  return null
}

export const Head = ({ location }) => (
  <Seo
    title="Play"
    description="Moved to Play."
    path={location.pathname}
    noindex
  />
)

export default PracticeRedirect
