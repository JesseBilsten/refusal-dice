import React from 'react'
import Layout from '../components/layout'
import Page, { PageHeader, NextStep } from '../components/Page'
import Drills from '../components/Drills'
import Seo from '../lib/seo'

const DrillsPage = () => (
  <Layout>
    <Page width="tool">
      <PageHeader
        title="Drills"
        description="One quick question at a time, answered at once: which games a roll makes, who takes the pencil, which second calls and keeps are allowed."
      />
      <Drills />
      <NextStep
        to="/trainer"
        title="The trainer"
        text="Rules down? Practise the decisions: calls, refusals and keeps, with the odds of every option."
      />
    </Page>
  </Layout>
)

export const Head = ({ location }) => (
  <Seo
    title="Drills"
    description="Quick Refusal rule drills with instant answers: which games a roll makes, who takes the pencil, legal second calls and legal keeps."
    path={location.pathname}
  />
)

export default DrillsPage
