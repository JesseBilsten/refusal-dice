import React from 'react'
import DocPage from '../design-system/DocPage'
import Seo from '../lib/seo'

/** /design/: the design system's introduction; every other page is /design/<id>/ (templates/design-doc.js) */
const DesignPage = () => <DocPage id="introduction" />

export const Head = ({ location }) => (
  <Seo title="Design system" path={location.pathname} noindex />
)

export default DesignPage
