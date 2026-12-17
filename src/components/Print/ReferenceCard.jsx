import React, { useMemo } from 'react'
import QRCode from 'qrcode'
import { DieFace } from '../Dice'
import { getGameFullName } from '../../lib/games-config'
import { cn } from '../../lib/utils'

/**
 * The printed reference card: a 3.5 × 2 in business card that teaches a
 * round on the front and lists the games on the back, for the table.
 * Rules text follows docs/RULES.md under the site's default house rules.
 *
 * Print sizes are physical (inches and points), so the card's type and
 * box sizes live in global.css (`.ref-card…`), not the screen type scale.
 * `.print-light` keeps the card in the light theme whatever the site's
 * theme, since it's for paper.
 *
 * CardSheet lays ten cards out on a US Letter sheet for Avery 8371 (and
 * similar 10-up business-card sheets): 0.75 in side and 0.5 in top margins,
 * no gaps. The fronts and backs line up when printed double-sided, flipped
 * on the long edge.
 */

export const CARD_URL = 'https://refusaldice.com/learn'
const CARD_URL_TEXT = 'refusaldice.com'

/** A QR code as an SVG, drawn in the text color (sync, so it renders at build time) */
export function QrCode({ value = CARD_URL, label, className }) {
  const { size, cells } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' })
    const n = qr.modules.size
    const on = []
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (qr.modules.get(x, y)) on.push(`M${x + 4} ${y + 4}h1v1h-1z`)
    return { size: n + 8, cells: on.join('') }
  }, [value])
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label || `QR code: ${value}`}
      className={cn('block bg-card', className)}
      shapeRendering="crispEdges"
    >
      <path d={cells} fill="currentColor" />
    </svg>
  )
}

const STEPS = [
  <>
    <b>Piddle:</b> everyone rolls one die; the highest takes the <b>Hammer</b>.
  </>,
  <>Everyone rolls 5 dice and keeps them hidden.</>,
  <>
    The Hammer <b>calls</b> a game (High or Low) or <b>barks</b> (passes the
    Hammer left; everyone rolls again).
  </>,
  <>
    The <b>1st refusal</b> (Hammer’s left) accepts or refuses, then the{' '}
    <b>2nd refusal</b>. If both refuse, the Hammer calls a <b>different game</b>
    , and nobody can refuse it.
  </>,
  <>
    Everyone plays it, with up to 3 rolls in all. Keep only dice toward the
    game. The worst hand rolls first.
  </>,
  <>
    The worst hand takes a <b>pencil</b> and the Hammer. 3 pencils and you’re
    out; the last player standing wins the pot. <b>Parity</b> (everyone left has
    2 pencils): pencils go back, and the next loss is out.
  </>,
]

/** What makes each game and what's left as its kicker, in the site's game order */
const GAME_LINES = [
  ['10-2', '2 dice making 10', 'the other 3'],
  ['10-3', '3 dice making 10', 'the other 2'],
  ['10-4', '4 dice making 10', 'the last die'],
  ['ship-captain-crew', '1-2-3 or 4-5-6', 'the other 2'],
  ['monterey', '2-3-4 or 3-4-5', 'the other 2'],
  ['vegas', 'Two pairs, each making 7 or 11', 'the last die'],
  ['pairs', 'Two pairs', 'the last die'],
  ['razzle', 'The most of one number, 1s wild. The fewest loses.'],
  [
    'boss',
    'Poker hands. The best hand may roll once more in secret, then make everyone come up for one last roll.',
  ],
  ['tres-away', 'The lowest total wins; 3s count as 0.'],
]

function Brand({ className }) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <span aria-hidden className="ref-card-logo inline-flex -rotate-12">
        <DieFace value={5} size={13} />
      </span>
      <span className="ref-card-brand font-display font-extrabold tracking-tight">
        Refusal Dice
      </span>
    </div>
  )
}

/** A card's box: the exact printed size, light theme, with a trim line on screen */
function CardFace({ label, className, children }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'print-light ref-card bg-card text-card-foreground',
        className
      )}
    >
      {children}
    </div>
  )
}

/** The front: how a round goes, with the logo and a QR code to the site */
export function ReferenceCardFront({ className }) {
  return (
    <CardFace label="Reference card, front" className={className}>
      <div className="flex h-full gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <Brand />
            <span className="ref-card-eyebrow font-semibold uppercase tracking-wide text-primary">
              How a round goes
            </span>
          </div>
          <ol className="ref-card-steps mt-1 space-y-px">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-1">
                <span className="w-2 shrink-0 font-bold tabular-nums text-primary">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="ref-card-qr-col flex shrink-0 flex-col items-center justify-end text-center">
          <QrCode label={`QR code to ${CARD_URL_TEXT}`} className="w-full" />
          <span className="ref-card-small mt-0.5 leading-tight text-muted-foreground">
            Learn it and see the odds:
          </span>
          <span className="ref-card-small font-semibold leading-tight">
            {CARD_URL_TEXT}
          </span>
        </div>
      </div>
    </CardFace>
  )
}

/** The back: the ten games, what makes each, and its kicker */
export function ReferenceCardBack({ className }) {
  return (
    <CardFace
      label="Reference card, back"
      className={cn('ref-card-back', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="ref-card-eyebrow font-semibold uppercase tracking-wide text-primary">
          The games
        </span>
        <Brand className="ref-card-small" />
      </div>
      <p className="ref-card-small mt-0.5 text-muted-foreground">
        The <b className="text-card-foreground">kicker</b> is the dice left
        over, added up. <b className="text-card-foreground">High:</b> the
        biggest kicker wins. <b className="text-card-foreground">Low:</b> the
        smallest wins. Missing the game is the worst hand.
      </p>
      <dl className="ref-card-games mt-1 grid gap-x-1.5">
        {GAME_LINES.map(([id, needs, kicker]) => (
          <React.Fragment key={id}>
            <dt className="font-bold">{getGameFullName(id)}</dt>
            <dd>
              {needs}
              {kicker && (
                <span className="text-muted-foreground">
                  {' '}
                  · kicker: {kicker}
                </span>
              )}
            </dd>
          </React.Fragment>
        ))}
      </dl>
    </CardFace>
  )
}

/* The sheet's grid, in inches: where the cuts fall (Avery 8371: 2 × 5 cards of 3.5 × 2 in) */
const SHEET = { w: 8.5, h: 11, left: 0.75, top: 0.5, card: { w: 3.5, h: 2 } }
const CUTS_X = [0, 1, 2].map((i) => SHEET.left + i * SHEET.card.w)
const CUTS_Y = [0, 1, 2, 3, 4, 5].map((i) => SHEET.top + i * SHEET.card.h)
/** Crop marks start this far from the cards and run this long, all in the margins */
const MARK_GAP = 0.0625
const MARK_LEN = 0.25

/**
 * Crop marks: short lines in the sheet's margins, in line with every cut,
 * so the cards themselves carry no lines. Drawn in inches over the sheet.
 */
function CropMarks() {
  const lines = []
  const top = SHEET.top
  const bottom = SHEET.top + 5 * SHEET.card.h
  const left = SHEET.left
  const right = SHEET.left + 2 * SHEET.card.w
  CUTS_X.forEach((x) => {
    lines.push([x, top - MARK_GAP - MARK_LEN, x, top - MARK_GAP])
    lines.push([x, bottom + MARK_GAP, x, bottom + MARK_GAP + MARK_LEN])
  })
  CUTS_Y.forEach((y) => {
    lines.push([left - MARK_GAP - MARK_LEN, y, left - MARK_GAP, y])
    lines.push([right + MARK_GAP, y, right + MARK_GAP + MARK_LEN, y])
  })
  return (
    <svg
      aria-hidden
      className="card-sheet-marks text-card-foreground"
      viewBox={`0 0 ${SHEET.w} ${SHEET.h}`}
    >
      {lines.map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="currentColor"
          strokeWidth={0.5 / 72}
        />
      ))}
    </svg>
  )
}

/**
 * Ten fronts or ten backs on a US Letter sheet (Avery 8371 layout).
 * `marks`: crop marks in the margins, for cutting plain card stock;
 * `guides`: dashed trim lines on the cards themselves (screen previews).
 */
export function CardSheet({
  side = 'front',
  marks = false,
  guides = false,
  className,
}) {
  const Face = side === 'back' ? ReferenceCardBack : ReferenceCardFront
  return (
    <div
      className={cn(
        'print-light card-sheet bg-card',
        guides && 'card-sheet-guides',
        className
      )}
    >
      {Array.from({ length: 10 }, (_, i) => (
        <Face key={i} className="ref-card-on-sheet" />
      ))}
      {marks && <CropMarks />}
    </div>
  )
}

/** The card, both sides, at actual size */
export default function ReferenceCard({ className }) {
  return (
    <div className={cn('flex flex-wrap gap-4', className)}>
      <ReferenceCardFront className="ref-card-trim" />
      <ReferenceCardBack className="ref-card-trim" />
    </div>
  )
}
