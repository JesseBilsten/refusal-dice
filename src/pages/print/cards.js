import React from 'react'
import { track } from '../../lib/analytics'
import { Printer } from 'lucide-react'
import Layout from '../../components/layout'
import Page, { PageHeader, Panel } from '../../components/Page'
import ReferenceCard, { CardSheet } from '../../components/Print/ReferenceCard'
import { Button } from '../../components/ui/button'
import Seo from '../../lib/seo'

const STEPS = [
  'Load a sheet of 10-up business cards (3.5 × 2 in, like Avery 8371), or plain card stock to cut by hand.',
  'In the print dialog, set the scale to 100% (Actual size) and the margins to None.',
  'Print two-sided, flipping on the long edge. No duplex? Print page 1, put the sheet back in face down with the same edge first, and print page 2.',
  'Snap the cards apart, or cut plain stock at the marks in the margins.',
]

/** The printable reference card: ten to a sheet, fronts then backs */
const PrintCardsPage = () => (
  <Layout>
    <Page width="reading" className="print:hidden">
      <PageHeader
        title="Printable reference card"
        description="A business card for the table: how a round goes on the front, every game and its kicker on the back, and a code that brings new players to the Learn page."
      >
        <Button
          onClick={() => {
            track('cards-printed')
            window.print()
          }}
          className="gap-2"
        >
          <Printer aria-hidden className="h-4 w-4" />
          Print the cards
        </Button>
      </PageHeader>

      <Panel title="The card, actual size" className="mb-6">
        <div className="overflow-x-auto">
          <ReferenceCard />
        </div>
      </Panel>

      <Panel title="How to print it">
        <ol className="list-decimal space-y-2 pl-5">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          The games follow the site’s default house rules.
        </p>
      </Panel>
    </Page>

    {/* What prints: a sheet of fronts, then a sheet of backs */}
    <div className="hidden print:block">
      <CardSheet side="front" marks />
      <CardSheet side="back" marks />
    </div>
  </Layout>
)

export const Head = ({ location }) => (
  <Seo
    title="Printable reference card"
    description="A business card for the table: how a round of Refusal goes on the front, every game and its kicker on the back. Prints ten to a sheet."
    path={location.pathname}
  />
)

export default PrintCardsPage
