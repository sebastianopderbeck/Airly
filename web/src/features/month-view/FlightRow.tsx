import { motion } from 'motion/react'
import type { Variants } from 'motion/react'
import type { Flight } from '../../api/types'
import clsx from 'clsx'
import { Badge } from '../../design-system'
import type { BagIndicatorView } from '../../domain/bagIndicator'
import { HIGHLIGHT_CHIPS } from '../../domain/dayPanel'
import type { Highlight } from '../../domain/fairness'
import { airlinesLabel, formatDuration, formatSchedule, formatStops } from '../../domain/flightText'
import BagIndicator from './BagIndicator'
import styles from './FlightRow.module.css'

export interface FlightRowProps {
  flight: Flight
  price: string
  linkLabel: string
  bag: BagIndicatorView
  highlights?: Highlight[]
}

const ROW_SECONDS = 0.4
const ROW_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
const ROW_OFFSET_PX = 8

const ROW_VARIANTS: Variants = {
  hidden: { opacity: 0, y: ROW_OFFSET_PX },
  shown: { opacity: 1, y: 0, transition: { duration: ROW_SECONDS, ease: ROW_EASE } },
}

const FlightRow = ({ flight, price, linkLabel, bag, highlights = [] }: FlightRowProps): React.JSX.Element => {
  const meta = [formatSchedule(flight), formatDuration(flight.durationMinutes), formatStops(flight)].join(' · ')
  const chips =
    highlights.length > 0 ? (
      <div className={styles['chips']}>
        {highlights.map((highlight) => (
          <span
            key={highlight}
            className={clsx(styles['chip'], {
              [styles['chip-fair'] ?? '']: highlight === 'fair',
              [styles['chip-cheap'] ?? '']: highlight === 'cheap',
              [styles['chip-fast'] ?? '']: highlight === 'fast',
            })}
          >
            {HIGHLIGHT_CHIPS[highlight]}
          </span>
        ))}
      </div>
    ) : null
  const selfTransferBadge = flight.selfTransfer ? (
    <div className={styles['badges']}>
      <Badge tone="warning">Autotransferencia</Badge>
    </div>
  ) : null

  return (
    <motion.li className={clsx(styles['row'], styles['flight-row'])} variants={ROW_VARIANTS}>
      <div>
        <div className={styles['airline']}>
          <a className={styles['link']} href={flight.bookingUrl} target="_blank" rel="noopener noreferrer" aria-label={linkLabel}>
            {airlinesLabel(flight)}
          </a>
          <BagIndicator bag={bag} />
        </div>
        <div className={styles['meta']}>{meta}</div>
        {chips}
        {selfTransferBadge}
      </div>
      <div className={styles['side']}>
        <div className={styles['price']}>{price}</div>
        <svg className={styles['arrow']} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </motion.li>
  )
}

export default FlightRow
