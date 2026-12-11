import React from 'react'
import Layout from '../components/layout'
import Page, { PageHeader, TextLink } from '../components/Page'
import Trainer from '../components/Trainer'

const TrainerPage = () => (
  <Layout>
    <Page width="tool">
      <PageHeader
        title="Trainer"
        description={
          <>
            A real moment from a game against solid bots: what do you do? Then
            see every option’s chance of the pencil, played out from that spot,
            and how your pick compares. Want to check the numbers yourself? Try
            the <TextLink to="/odds-lab">Odds Lab</TextLink>.
          </>
        }
      />
      <Trainer />
    </Page>
  </Layout>
)

export default TrainerPage
