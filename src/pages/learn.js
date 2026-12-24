import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'gatsby'
import Layout from '../components/layout'
import Page, {
  PageHeader,
  PageTabs,
  NextStep,
  tabFromUrl,
} from '../components/Page'
import Tutorial from '../components/Tutorial'
import { MissedLesson, RefuserLesson } from '../components/Tutorial/Lessons'
import Seo from '../lib/seo'

/** Three short lessons, in order; each one's end leads to the next */
const TABS = [
  { id: 'round', label: '1. A first round' },
  { id: 'refuser', label: '2. Refusing' },
  { id: 'missed', label: '3. Missing the game' },
]

const LearnPage = () => {
  const [tab, setTab] = useState(TABS[0].id)
  const tabsRef = useRef(null)
  const headingRef = useRef(null)
  const focusLesson = useRef(null)
  useEffect(() => setTab(tabFromUrl(TABS)), [])
  useEffect(() => {
    // Only Next (not a direct link or tab selection) requests a focus handoff.
    if (focusLesson.current !== tab) return
    focusLesson.current = null
    tabsRef.current?.scrollIntoView({ block: 'start' })
    headingRef.current?.focus()
  }, [tab])
  const chooseTab = (id, { focus } = {}) => {
    focusLesson.current = focus ? id : null
    window.history.replaceState(
      null,
      '',
      id === TABS[0].id
        ? window.location.pathname
        : `${window.location.pathname}?tab=${id}`
    )
    setTab(id)
  }
  const next = (id) => () => chooseTab(id, { focus: true })

  return (
    <Layout>
      <Page width="tool">
        <PageHeader
          title="Learn by playing"
          description={
            <>
              Three short guided lessons against Ava and Ben, about two minutes
              each. Prefer reading?{' '}
              <Link to="/rules" className="text-primary hover:underline">
                Here are the rules
              </Link>
              .
            </>
          }
        />
        <div ref={tabsRef} className="scroll-mt-20">
          <PageTabs
            label="Lessons"
            tabs={TABS}
            value={tab}
            onChange={chooseTab}
          />
        </div>
        {tab === 'round' && <Tutorial onNext={next('refuser')} />}
        {tab === 'refuser' && (
          <RefuserLesson onNext={next('missed')} headingRef={headingRef} />
        )}
        {tab === 'missed' && <MissedLesson headingRef={headingRef} />}
        <NextStep
          to="/drills"
          title="Quick drills"
          text="Check the rules in a minute: which games a roll makes, who loses, legal second calls and keeps."
        />
      </Page>
    </Layout>
  )
}

export const Head = ({ location }) => (
  <Seo
    title="Learn by playing"
    description="Learn Refusal by playing three short guided lessons against two friendly players: a first round, refusing a call, and missing the game. About two minutes each."
    path={location.pathname}
  />
)

export default LearnPage
