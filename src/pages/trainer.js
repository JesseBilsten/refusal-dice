import React from 'react'
import Layout from '../components/layout'
import Page, { PageHeader, Term, TextLink } from '../components/Page'
import Trainer from '../components/Trainer'
import Seo from '../lib/seo'

const TrainerPage = () => (
  <Layout>
    <Page width="tool">
      <PageHeader
        title="Trainer"
        description={
          <>
            A real moment from a game against solid bots: what do you do? Then
            see every option’s chance of the <Term id="pencil">pencil</Term>,
            played out from that spot, and how your pick compares. Want to check
            the numbers yourself? Try the{' '}
            <TextLink to="/odds-lab">Odds Lab</TextLink>.
          </>
        }
      />
      <Trainer />
    </Page>
  </Layout>
)

export const Head = ({ location }) => (
  <Seo
    title="Trainer"
    description="Practise real Refusal decisions from games against solid bots: what to call, whether to refuse, what to keep. Then see every option’s chance of the pencil."
    path={location.pathname}
  />
)

export default TrainerPage
