import React from 'react'
import DocPage from '../design-system/DocPage'
import { DOCS } from '../design-system/registry'
import Seo from '../lib/seo'

/** /design/<id>/: one page of the design system (src/design-system/registry.js) */
const DesignDocTemplate = ({ pageContext }) => <DocPage id={pageContext.id} />

export const Head = ({ pageContext, location }) => (
  <Seo
    title={`${DOCS.find((d) => d.id === pageContext.id)?.title || 'Design system'} · Design system`}
    path={location.pathname}
    noindex
  />
)

export default DesignDocTemplate
