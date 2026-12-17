import React from 'react'
import { Link } from 'gatsby'
import Layout from '../components/layout'
import Page, { PageHeader, NextStep } from '../components/Page'
import Tutorial from '../components/Tutorial'
import Seo from '../lib/seo'

const LearnPage = () => (
  <Layout>
    <Page width="tool">
      <PageHeader
        title="Learn by playing"
        description={
          <>
            Play one guided round against Ava and Ben. It takes about two
            minutes. Prefer reading?{' '}
            <Link to="/rules" className="text-primary hover:underline">
              Here are the rules
            </Link>
            .
          </>
        }
      />
      <Tutorial />
      <NextStep to="/rules" title="The rules, in one page" text="Everything the round covered, plus barking, second calls and the specialty games." />
    </Page>
  </Layout>
)

export const Head = ({ location }) => (
  <Seo
    title="Learn by playing"
    description="Learn Refusal by playing one guided round against two friendly players: the call, the refusals, keeping dice, a tie and who takes the pencil. About two minutes."
    path={location.pathname}
  />
)

export default LearnPage
