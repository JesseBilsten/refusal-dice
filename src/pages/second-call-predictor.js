import React, { useEffect } from 'react'
import { navigate } from 'gatsby'
import Seo from '../lib/seo'

/** The Second Call Predictor is now a Strategy Assistant tab */
const SecondCallRedirect = () => {
  useEffect(() => {
    navigate('/strategy-assistant/?tab=second', { replace: true })
  }, [])
  return null
}

export const Head = ({ location }) => (
  <Seo
    title="Strategy Assistant"
    description="Moved to the Strategy Assistant."
    path={location.pathname}
    noindex
  />
)

export default SecondCallRedirect
