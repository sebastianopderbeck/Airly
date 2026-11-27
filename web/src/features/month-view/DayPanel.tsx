import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Variants } from 'motion/react'
import { Button, Card, EmptyState } from '../../design-system'
import type { CurrencyCode, FxRates } from '../../domain/currency'
import { dayPanelKind, hiddenFlightCount, optionsSubtitle, visibleFlights } from '../../domain/dayPanel'
import { orderDayFlights } from '../../domain/fairness'
import { displayPrice } from '../../domain/flightPrice'
import { flightRowView, unpricedRowView } from '../../domain/flightRowView'
import { formatDayTitle } from '../../domain/flightText'
import type { DaySummary } from '../../domain/monthPrices'
import BagLegend from './BagLegend'
import styles from './DayPanel.module.css'
import FlightRow from './FlightRow'

export interface DayPanelProps {
  summary: DaySummary | null
  withBag: boolean
  currency: CurrencyCode
  rates: FxRates | null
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

const DayPanelBody = ({ summary, withBag, currency, rates }: DayPanelProps): React.JSX.Element => {
  const [isExpanded, setIsExpanded] = useState(false)
  const kind = dayPanelKind(summary)

  if (summary === null || kind === 'idle') {
    return <EmptyState icon="🛫" title="Elegí un día del calendario" />
  }

  const title = formatDayTitle(summary.date)

  const options = { currency, rates, withBag }
  const unpricedRows = withBag ? summary.unpricedFlights.map((flight) => ({ flight, ...unpricedRowView(flight, options) })) : []
  const unpricedSection =
    unpricedRows.length > 0 ? (
      <section>
        <h5 className={styles['unpriced-title']}>Sin dato de valija</h5>
        <motion.ul className={styles['list']} variants={LIST_VARIANTS} initial="hidden" animate="shown">
          {unpricedRows.map(({ flight, price, linkLabel, bag }) => (
            <FlightRow key={flight.id} flight={flight} price={price} linkLabel={linkLabel} bag={bag} />
          ))}
        </motion.ul>
      </section>
    ) : null

  if (kind === 'none') {
    return (
      <>
        <h4 className={styles['title']}>{title}</h4>
        <EmptyState
          icon="🛫"
          title="No hay vuelos con estos filtros este día."
          description="Probá con otro día o sacá un filtro."
        />
        {unpricedSection}
        {unpricedSection === null ? null : <BagLegend />}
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

  const ranked = orderDayFlights(summary.flights, (flight) => displayPrice(flight, options))
  const rows = visibleFlights(ranked, isExpanded).map(({ flight, highlights }) => ({
    flight,
    ...flightRowView(flight, options, highlights),
  }))
  const hiddenCount = hiddenFlightCount(summary.flights.length, isExpanded)

  return (
    <>
      <h4 className={styles['title']}>{title}</h4>
      <p className={styles['subtitle']}>{optionsSubtitle(summary.flights.length)}</p>
      <motion.ul className={styles['list']} variants={LIST_VARIANTS} initial="hidden" animate="shown">
        {rows.map(({ flight, price, linkLabel, bag, highlights }) => (
          <FlightRow
            key={flight.id}
            flight={flight}
            price={price}
            linkLabel={linkLabel}
            bag={bag}
            highlights={highlights}
          />
        ))}
      </motion.ul>
      {hiddenCount > 0 ? (
        <Button variant="secondary" size="sm" onClick={() => setIsExpanded(true)}>
          {`Ver más (${hiddenCount})`}
        </Button>
      ) : null}
      {unpricedSection}
      <BagLegend />
    </>
  )
}

const DayPanel = ({ summary, withBag, currency, rates }: DayPanelProps): React.JSX.Element => (
  <Card className={styles['panel']}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={summary?.date ?? IDLE_KEY}
        variants={PANEL_VARIANTS}
        initial="hidden"
        animate="shown"
        exit="leaving"
      >
        <DayPanelBody summary={summary} withBag={withBag} currency={currency} rates={rates} />
      </motion.div>
    </AnimatePresence>
  </Card>
)

export default DayPanel
