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

const FlightRow = ({ flight, price, bag, highlights = [] }: FlightRowProps): React.JSX.Element => {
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
    <motion.li className={styles['row']} variants={ROW_VARIANTS}>
      <div>
        <div className={styles['airline']}>
          <span>{airlinesLabel(flight)}</span>
          <BagIndicator bag={bag} />
        </div>
        <div className={styles['meta']}>{meta}</div>
        {chips}
        {selfTransferBadge}
      </div>
      <div className={styles['side']}>
        <div className={styles['price']}>{price}</div>
        <a className={styles['cta']} href={flight.bookingUrl} target="_blank" rel="noopener noreferrer">
          Ver ofertas ↗
        </a>
      </div>
    </motion.li>
  )
}

export default FlightRow
