import React from 'react'
import { Link } from 'gatsby'
import Layout from '../components/layout'
import Page, { PageHeader, Term } from '../components/Page'
import Play from '../components/Play'
import Seo from '../lib/seo'

const PlayPage = () => (
  <Layout>
    <Page width="tool">
      <Play
        intro={
          <PageHeader
            title="Play"
            description={
              <>
                Play full games against novice or solid bots: call,{' '}
                <Term id="refuse">refuse</Term>, roll and{' '}
                <Term id="keep">keep</Term>. Hints show what a solid player
                would do. New to the game?{' '}
                <Link to="/learn" className="text-primary hover:underline">
                  Learn by playing one guided round first
                </Link>
                .
              </>
            }
          />
        }
      />
    </Page>
  </Layout>
)

export const Head = ({ location }) => (
  <Seo
    title="Play"
    description="Play full games of Refusal against 1–7 novice or solid bots in your browser: call, refuse, roll and keep, with hints that show your chance of the pencil."
    path={location.pathname}
  />
)

export default PlayPage
