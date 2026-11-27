import { Fragment, useCallback, useMemo } from 'react'
import type { CSSProperties } from 'react'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { DepartureBoard } from '../../design-system'
import { formatCellPrice } from '../../domain/cellPrice'
import { axisDayNumbers } from '../../domain/chartAxis'
import { chartTicks } from '../../domain/chartScale'
import { DAY_MARKS_LEGEND, statsSummary } from '../../domain/chartText'
import type { CurrencyCode } from '../../domain/currency'
import { buildDayViews } from '../../domain/dayView'
import type { PriceRange } from '../../domain/dayView'
import type { DaySummary } from '../../domain/monthPrices'
import { monthStats } from '../../domain/monthStats'
import { WEEKDAY_HEADERS, monthGrid, monthLabel } from '../../domain/monthRange'
import type { LevelThresholds } from '../../domain/priceLevel'
import type { ViewMode } from '../../domain/searchState'
import DayPrice from './DayPrice'
import { useCalendarKeyboard } from './useCalendarKeyboard'
import styles from './PriceStage.module.css'

export interface RouteCodes {
  from: string
  to: string
}

export interface PriceStageProps {
  month: string
  summaries: DaySummary[]
  thresholds: LevelThresholds | null
  range: PriceRange | null
  cheapestDate: string | null
  fairestDate: string | null
  selectedDate: string | null
  view: ViewMode
  currency: CurrencyCode
  routeCodes: RouteCodes
  isLoading: boolean
  direction: 1 | -1
  dataVersion: number
  onSelect: (date: string) => void
}

const SWIPE_OFFSET_PX = 36
const STANDARD_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1]
const SWIPE_TRANSITION: Transition = { duration: 0.35, ease: STANDARD_EASE }
const LOADER_TRANSITION: Transition = { duration: 0.25, ease: STANDARD_EASE }

const SWIPE_VARIANTS: Variants = {
  enter: (direction: number) => ({ x: direction * SWIPE_OFFSET_PX, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: -direction * SWIPE_OFFSET_PX, opacity: 0 }),
}

const PriceStage = ({
  month,
  summaries,
  thresholds,
  range,
  cheapestDate,
  fairestDate,
  selectedDate,
  view,
  currency,
  routeCodes,
  isLoading,
  direction,
  dataVersion,
  onSelect,
}: PriceStageProps): React.JSX.Element => {
  const cells = useMemo(() => monthGrid(month), [month])
  const keyboard = useCalendarKeyboard({ cells, summaries, selectedDate, view, onSelect })
  const formatAmount = useCallback((amount: number) => formatCellPrice(amount, currency), [currency])

  const days = useMemo(
    () => buildDayViews(cells, { summaries, thresholds, range, cheapestDate, fairestDate, currency, isLoading }),
    [cells, summaries, thresholds, range, cheapestDate, fairestDate, currency, isLoading],
  )
  const axisDays = useMemo(() => axisDayNumbers(cells.length), [cells])

  const ticks = useMemo(() => (range === null ? [] : chartTicks(range)), [range])
  const stats = useMemo(() => monthStats(summaries), [summaries])

  const isChart = view === 'chart'
  const summary =
    isChart && !isLoading && stats !== null ? <p className={styles['summary']}>{statsSummary(stats, currency)}</p> : null
  const legend = isLoading ? null : <p aria-hidden="true" className={styles['legend']}>{DAY_MARKS_LEGEND}</p>
  const axisColumns: CSSProperties = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }
  const loader = isLoading ? (
    <motion.div
      key="loader"
      className={styles['loader']}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={LOADER_TRANSITION}
    >
      <DepartureBoard from={routeCodes.from} to={routeCodes.to} />
    </motion.div>
  ) : null

  return (
    <div className={styles['stage']}>
      <div aria-hidden="true" className={clsx(styles['weekdays'], { [styles['faded'] ?? '']: isChart })}>
        {WEEKDAY_HEADERS.map((weekday) => (
          <span key={weekday.name}>{weekday.initial}</span>
        ))}
      </div>
      <div className={styles['viewport']}>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={month}
            className={styles['month']}
            custom={direction}
            variants={SWIPE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SWIPE_TRANSITION}
          >
            <div
              aria-hidden="true"
              className={clsx(styles['plot'], { [styles['plot-visible'] ?? '']: isChart && !isLoading })}
            >
              {ticks.map((tick) => (
                <Fragment key={tick.label}>
                  <span className={styles['guide']} style={{ bottom: `${tick.percent}%` }} />
                  <span className={styles['plot-label']} style={{ bottom: `${tick.percent}%` }}>
                    {tick.label}
                  </span>
                </Fragment>
              ))}
            </div>
            <div
              role="group"
              aria-label={`Precios de ${monthLabel(month)}`}
              aria-busy={isLoading}
              className={clsx(styles['days'], {
                [styles['calendar'] ?? '']: !isChart,
                [styles['chart'] ?? '']: isChart,
              })}
            >
              {days.map((day) => (
                <DayPrice
                  key={day.date}
                  day={day}
                  view={view}
                  isSelected={day.date === selectedDate}
                  isLoading={isLoading}
                  dataVersion={dataVersion}
                  tabIndex={keyboard.getTabIndex(day.date)}
                  formatAmount={formatAmount}
                  buttonRef={keyboard.registerRef(day.date)}
                  onSelect={onSelect}
                  onKeyDown={keyboard.onKeyDown}
                />
              ))}
            </div>
            <div
              aria-hidden="true"
              className={clsx(styles['axis'], { [styles['axis-visible'] ?? '']: isChart })}
              style={axisColumns}
            >
              {axisDays.map((dayNumber) => (
                <span key={dayNumber} className={styles['tick']} style={{ gridColumnStart: dayNumber }}>
                  {dayNumber}
                </span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>{loader}</AnimatePresence>
      </div>
      {legend}
      {summary}
    </div>
  )
}

export default PriceStage
