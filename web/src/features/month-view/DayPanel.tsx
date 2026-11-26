import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Variants } from 'motion/react'
import type { Flight } from '../../api/types'
import { Button, Card, EmptyState } from '../../design-system'
import { estimateBaggage } from '../../domain/baggageEstimate'
import type { CurrencyCode } from '../../domain/currency'
import { formatPrice } from '../../domain/currency'
import { dayPanelKind, hiddenFlightCount, optionsSubtitle, visibleFlights } from '../../domain/dayPanel'
import { formatDayTitle } from '../../domain/flightText'
import type { DaySummary } from '../../domain/monthPrices'
import styles from './DayPanel.module.css'
import FlightRow from './FlightRow'

export interface DayPanelProps {
  summary: DaySummary | null
  toPrice: (flight: Flight) => number
  currency: CurrencyCode
}

const PANEL_SECONDS = 0.4
const PANEL_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
const PANEL_OFFSET_PX = 18
const ROW_STAGGER_SECONDS = 0.07
const ROW_DELAY_SECONDS = 0.08
const IDLE_KEY = 'idle'

const PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0, x: PANEL_OFFSET_PX },
  shown: { opacity: 1, x: 0, transition: { duration: PANEL_SECONDS, ease: PANEL_EASE } },
  leaving: { opacity: 0, transition: { duration: PANEL_SECONDS / 2 } },
}

const LIST_VARIANTS: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: ROW_STAGGER_SECONDS, delayChildren: ROW_DELAY_SECONDS } },
}

const DayPanelBody = ({ summary, toPrice, currency }: DayPanelProps): React.JSX.Element => {
  const [isExpanded, setIsExpanded] = useState(false)
  const kind = dayPanelKind(summary)

  if (summary === null || kind === 'idle') {
    return <EmptyState icon="🛫" title="Elegí un día del calendario" />
  }

  const title = formatDayTitle(summary.date)

  if (kind === 'none') {
    return (
      <>
        <h4 className={styles['title']}>{title}</h4>
        <EmptyState
          icon="🛫"
          title="No hay vuelos con estos filtros este día."
          description="Probá con otro día o sacá un filtro."
        />
      </>
    )
  }

  if (kind === 'error') {
    return (
      <>
        <h4 className={styles['title']}>{title}</h4>
        <EmptyState icon="⚠️" title="No se pudo consultar este día." />
      </>
    )
  }

  const rows = visibleFlights(summary.flights, isExpanded)
  const hiddenCount = hiddenFlightCount(summary.flights.length, isExpanded)

  return (
    <>
      <h4 className={styles['title']}>{title}</h4>
      <p className={styles['subtitle']}>{optionsSubtitle(summary.flights.length)}</p>
      <motion.ul className={styles['list']} variants={LIST_VARIANTS} initial="hidden" animate="shown">
        {rows.map((flight) => (
          <FlightRow
            key={flight.id}
            flight={flight}
            price={formatPrice(toPrice(flight), currency)}
            baggage={estimateBaggage(flight)}
          />
        ))}
      </motion.ul>
      {hiddenCount > 0 ? (
        <Button variant="secondary" size="sm" onClick={() => setIsExpanded(true)}>
          {`Ver más (${hiddenCount})`}
        </Button>
      ) : null}
    </>
  )
}

const DayPanel = ({ summary, toPrice, currency }: DayPanelProps): React.JSX.Element => (
  <Card className={styles['panel']}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={summary?.date ?? IDLE_KEY}
        variants={PANEL_VARIANTS}
        initial="hidden"
        animate="shown"
        exit="leaving"
      >
        <DayPanelBody summary={summary} toPrice={toPrice} currency={currency} />
      </motion.div>
    </AnimatePresence>
  </Card>
)

export default DayPanel
